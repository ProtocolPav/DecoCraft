// Catches the mistakes Minecraft only reports in its content log, as an invisible block or a missing texture.
import { isDeepStrictEqual } from "node:util";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";

const BP = "behaviour_pack", RP = "resource_pack";
const problems = [];
const need = (ok, message) => ok || problems.push(message);
const json = (path) => JSON.parse(readFileSync(path, "utf8"));
const files = (dir) => !existsSync(dir) ? [] : readdirSync(dir, { recursive: true }).filter((f) => f.endsWith(".json")).map((f) => join(dir, f));

const texts = new Map(readFileSync(`${RP}/texts/en_US.lang`, "utf8").split("\n").map((l) => l.split("=")));
const lang = new Set(texts.keys());
const terrain = json(`${RP}/textures/terrain_texture.json`).texture_data;
const icons = json(`${RP}/textures/item_texture.json`).texture_data;
const sounds = json(`${RP}/blocks.json`);
const catalog = json(`${BP}/item_catalog/crafting_item_catalog.json`)["minecraft:crafting_items_catalog"].categories
    .flatMap((c) => c.groups).flatMap((g) => g.items);
const geometry = new Map(files(`${RP}/models`).flatMap((f) => json(f)["minecraft:geometry"]).map((g) => [g.description.identifier, g]));

// Pictures of Minecraft's own that it has no name for on a block, so we have one: candles, where its names cover the lit and
// unlit ones at once, and the allay, which is a mob
const VANILLA_FILES = /^textures\/entity\/allay\/allay$|^textures\/blocks\/candles\/((white|light_gray|gray|black|brown|red|orange|yellow|lime|green|cyan|light_blue|blue|purple|magenta|pink)_)?candle(_lit)?$/;

for (const [name, { textures }] of [...Object.entries(terrain), ...Object.entries(icons)])
    need(existsSync(`${RP}/${textures}.png`) || VANILLA_FILES.test(textures), `${name}: no texture at ${textures}.png`);

for (const { flipbook_texture, atlas_tile } of json(`${RP}/textures/flipbook_textures.json`))
    need(terrain[atlas_tile]?.textures === flipbook_texture, `${atlas_tile}: its animation and its texture don't match`);

// The names Minecraft has for the textures of its own that we use, from the vanilla terrain_texture.json
const VANILLA = new Set(["copper_block", "exposed_copper", "flattened_dirt", "flower_pot", "gold_block", "jukebox_side", "jukebox_top", "oak_planks", "oxidized_copper", "quartz_slab_top", "snow", "spruce_log_side", "spruce_planks",
    "stripped_spruce_log_side", "wool_colored_green", "wool_colored_red", "wool_colored_white", "wool_colored_yellow", "weathered_copper"]);

// The rules in docs/rules.md: everything is an ornament, which the world around it takes no notice of
const ORNAMENT = {
    "minecraft:precipitation_interactions": { precipitation_behavior: "none" },
    "minecraft:liquid_detection": { detection_rules: [{ liquid_type: "water", can_contain_liquid: true, on_liquid_touches: "no_reaction" }] },
    "minecraft:connection_rule": { accepts_connections_from: "none" },
    "minecraft:chest_obstruction": { obstruction_rule: "never" },
    "minecraft:movable": { movement_type: "popped" },
    "minecraft:light_dampening": 0,
};
const NOT_FOR_ORNAMENTS = ["minecraft:flammable", "minecraft:replaceable", "minecraft:redstone_conductivity", "minecraft:crafting_table"];
const WALLS = ["east", "north", "south", "west"];
/** The faces a block can be placed on for each value of "goes". A standing block has no filter: the script checks it. */
const GOES = { standing: undefined, wall: WALLS, wall_or_floor: [...WALLS, "up"].sort(), ceiling: ["down"], planted: ["up"] };

/** Where the block that holds it up can be, for the ones that pop off through the script. */
const WATCHES = { standing: undefined, wall: WALLS, wall_or_floor: [...WALLS, "down"].sort(), ceiling: ["up"] };

/** Blocks that can be clicked, but don't need a tooltip: you'd try it without one. */
const MAKES_SENSE = /^decocraft:(presents|fairy_lights|pillow|counting_sheep|picture_book|candlestick|allay_music_box|(waxed_)?((exposed|weathered|oxidized)_)?glow_squid_night_light)$/;

/** Blocks with a flat icon in the inventory, which is an item with the same ID. */
const flat = new Set(files(`${BP}/items`).map((f) => json(f)["minecraft:item"])
    .filter((i) => i.components["minecraft:block_placer"]?.replace_block_item).map((i) => i.description.identifier));
/** How big the other ones are in the hand and so on. Blockbench's Display mode sets it. */
const SHOWN = ["gui", "firstperson_righthand", "firstperson_lefthand", "thirdperson_righthand", "thirdperson_lefthand", "ground", "fixed"];

let permutations = 0;
const ids = new Set();
for (const file of files(`${BP}/blocks`)) {
    const { description, components, permutations: variants = [] } = json(file)["minecraft:block"];
    const id = description.identifier;
    ids.add(id);
    const states = { ...description.states };
    for (const trait of Object.values(description.traits ?? {}))
        for (const s of trait.enabled_states)
            states[s] = s.endsWith("block_face") ? ["down", "up", "north", "south", "east", "west"] : ["north", "south", "east", "west"];
    permutations += Object.values(states).reduce((n, values) => n * values.length, 1);
    for (const [s, values] of Object.entries(states)) need(values.length <= 16, `${id}: ${s} has more than 16 values`);

    // Mojang's documentation also lists "side" and "all", but the tea towel went missing in 26.70 when it used "side"
    for (const { allowed_faces = [] } of components["minecraft:placement_filter"]?.conditions ?? [])
        for (const face of allowed_faces)
            need(["up", "down", "north", "south", "east", "west"].includes(face), `${id}: can't be placed on "${face}", name each face instead`);

    for (const [name, value] of Object.entries(ORNAMENT))
        need(isDeepStrictEqual(components[name], value), `${id}: ${name} has to be ${JSON.stringify(value)}, see docs/rules.md`);
    for (const name of NOT_FOR_ORNAMENTS) need(!components[name], `${id}: an ornament can't have ${name}, see docs/rules.md`);
    // The game doesn't list `origin` and `size` for this one, only for the selection box
    const solid = components["minecraft:collision_box"];
    need(solid === undefined || typeof solid === "boolean" || (Array.isArray(solid) && solid.length && solid.every(({ min, max }) => min && max && min.every((v, i) => v >= 0 && v < max[i] && max[i] <= [16, 24, 16][i]))),
        `${id}: collision_box has to be true, false or a list of boxes with min and max, from 0 to 16`);
    const goes = components["decocraft:ornament"]?.goes;
    need(goes in GOES, `${id}: decocraft:ornament has to say where it goes: ${Object.keys(GOES).join(", ")}`);
    const filter = components["minecraft:placement_filter"]?.conditions;
    need((filter?.length ?? 0) <= 1 && isDeepStrictEqual(filter?.[0].allowed_faces?.toSorted(), GOES[goes]), `${id}: its placement filter doesn't match "${goes}"`);
    // The filter alone doesn't notice when a wall or ceiling is gone
    // The ones that join with those next to them watch above and below as well
    // And the ones that can lie on a bed watch whether it's still there
    const { on_beds: bed, on_lecterns: lectern } = components["decocraft:ornament"] ?? {};
    const watches = components["decocraft:joins"] ? [...WATCHES[goes], "down", "up"].sort() : bed || lectern ? ["down"] : WATCHES[goes];
    need(!bed || (goes === "standing" && states["decocraft:on_bed"]), `${id}: only a standing block with an on_bed state can lie on a bed`);
    need(!lectern || (goes === "standing" && states["decocraft:on_lectern"]), `${id}: only a standing block with an on_lectern state can lie on a lectern`);
    need(isDeepStrictEqual(components["minecraft:neighbor_change"]?.neighbor_directions?.toSorted(), watches), `${id}: neighbor_change has to watch ${watches ?? "nothing"}`);
    need(!!filter?.[0].block_filter === (goes === "planted"), `${id}: only planted blocks are picky about the block they're on`);
    need(!goes?.startsWith("wall") || description.traits?.["minecraft:placement_position"], `${id}: needs the placement_position trait to face away from its wall`);

    // A block that remembers which way it was placed also has to turn that way
    need(goes !== "standing" || states["minecraft:cardinal_direction"], `${id}: a standing block faces the player, so it needs the placement_direction trait`);
    const facing = ["minecraft:block_face", "minecraft:cardinal_direction"].find((s) => states[s]);
    if (facing) {
        const turned = WALLS.map((way) => variants.find((v) => v.condition.includes(`q.block_state('${facing}') == '${way}'`) && v.components["minecraft:transformation"])?.components["minecraft:transformation"].rotation?.[1]);
        need(!turned.includes(undefined) && new Set(turned).size === 4, `${id}: doesn't turn to face all four ways, it needs a transformation for each ${facing}`);
    }

    // The inventory shows the state it starts with. On a wall, that's one it never has in the world, so it isn't one of the four
    if (facing === "minecraft:block_face" || states["minecraft:block_face"])
        need(components["minecraft:transformation"]?.rotation?.[1] === 180, `${id}: shows its back in the inventory, the block itself needs a transformation of 180 degrees`);

    // It can have another model for some of its states, like the quilt has one for each pattern
    const looks = [components, ...variants.map((v) => v.components)].filter((c) => c["minecraft:geometry"]);
    const models = new Set();
    const conditions = variants.map((v) => v.condition);
    // The game doesn't load a block that has just one of the two, and that goes for each of its permutations as well
    for (const { condition, components: c } of variants)
        need(!c["minecraft:geometry"] === !c["minecraft:material_instances"], `${id}: "${condition}" needs both a geometry and material instances, or neither`);
    for (const { "minecraft:geometry": geo, "minecraft:material_instances": materials = {} } of looks) {
        const model = geometry.get(geo.identifier), shown = Object.entries(geo.bone_visibility ?? {});
        need(model, `${id}: no geometry called ${geo.identifier}`);
        const its = model?.bones.flatMap((b) => b.cubes) ?? [];
        if (model) models.add(model);
        // These replace all of the block's materials, so each needs every one its model uses
        for (const name of new Set(["*", ...its.flatMap((c) => Object.values(c.uv)).map((f) => f.material_instance).filter(Boolean)]))
            need(materials[name], `${id}: no material called ${name} for ${geo.identifier}`);
        for (const { texture } of Object.values(materials)) need(terrain[texture] || VANILLA.has(texture), `${id}: no texture called ${texture}`);
        // "Too many input elements": the game threw out the quilt when it had 69, and 34 is the most we know it takes
        need(shown.length <= 34, `${id}: bone_visibility of ${geo.identifier} has ${shown.length} parts, and the game doesn't load a block with too many. Give some of its states a model of their own`);
        for (const [bone, when] of shown) {
            need(model?.bones.some((b) => b.name === bone), `${id}: no bone called ${bone} in ${geo.identifier}`);
            if (typeof when === "string") conditions.push(when);
        }
    }
    // The game wants this for the whole block, not just for some of its states
    for (const name of ["decocraft:candle_flame", "decocraft:shows_time"]) need(!components[name] || components["minecraft:tick"], `${id}: ${name} needs minecraft:tick outside of its permutations`);
    for (const c of conditions)
        for (const [, state, , text, bare] of c.matchAll(/q\.block_state\('([^']+)'\)(?: (?:==|!=|>=) ('([^']*)'|(\d+)))?/g)) {
            need(states[state], `${id}: ${state} isn't one of its states`);
            const value = text ?? (bare && Number(bare));
            if (value !== undefined) need(states[state]?.includes(value), `${id}: ${state} is never ${value}`);
        }
    // The game wants a number from 0 to 10 here, and doesn't load the block at all if it's true or false
    for (const set of [components, { "minecraft:material_instances": components["minecraft:embedded_visual"]?.material_instances }, ...variants.map((v) => v.components)])
        for (const [name, { ambient_occlusion: shade }] of Object.entries(set["minecraft:material_instances"] ?? {}))
            need(shade === undefined || (typeof shade === "number" && shade >= 0 && shade <= 10), `${id}: ambient_occlusion of "${name}" has to be a number from 0 to 10`);
    // How it looks in a flower pot
    const potted = components["minecraft:embedded_visual"];
    if (potted) {
        need(geometry.has(potted.geometry), `${id}: no geometry called ${potted.geometry}`);
        for (const { texture } of Object.values(potted.material_instances)) need(terrain[texture] || VANILLA.has(texture), `${id}: no texture called ${texture}`);
    }
    need(sounds[id], `${id}: no sound in blocks.json`);
    need(lang.has(`tile.${id}.name`), `${id}: no name in en_US.lang`);
    if (components["decocraft:prop"] && description.menu_category.category !== "none")
        need(lang.has(`tile.${id}.tooltip`) !== MAKES_SENSE.test(id), `${id}: can be clicked, so it needs a tooltip in en_US.lang, or a place in MAKES_SENSE if you'd try that anyway`);
    if (description.menu_category.category !== "none") need(catalog.includes(id), `${id}: missing from the item catalog`);

    for (const { item_display_transforms: shown = {}, description: { identifier } } of flat.has(id) ? [] : models) {
        const missing = SHOWN.filter((s) => !shown[s]);
        need(!missing.length, `${id}: ${identifier} has no display settings for ${missing.join(", ")}`);
        // With settings of its own, the game shows a model from the other side than Blockbench does: at 0 degrees, you'd see its back
        const turn = shown.gui?.rotation[1];
        need(turn === undefined || (turn > 90 && turn < 270), `${id}: ${identifier} shows its back in the inventory, turn it by half a circle in its display settings`);
    }
    // The game shows each side of a part from behind as well, so with two in one place they flicker, like the wings of the first bee
    for (const { bones, description: { identifier } } of models)
        for (const { size, uv, origin } of bones.flatMap((b) => b.cubes))
            for (const [axis, a, b] of [[0, "east", "west"], [1, "up", "down"], [2, "north", "south"]])
                need(size[axis] || !uv[a] || !uv[b], `${id}: a flat part at ${origin} in ${identifier} has two sides in the same place`);

    // Past the edge of its texture, the game shows a bit of whichever one is next to it
    for (const { bones, description: { texture_width: width, texture_height: height } } of models)
        for (const cube of bones.flatMap((b) => b.cubes)) for (const [side, { uv: [u, v], uv_size: [w, h] }] of Object.entries(cube.uv))
            need(Math.min(u, u + w, v, v + h) >= 0 && Math.max(u, u + w) <= width && Math.max(v, v + h) <= height,
                `${id}: the ${side} side of a cube at ${cube.origin} is painted from outside its texture`);

    // "Schematic is not included within the unit cube": the game doesn't load a block that has a model moved right out of it. A tilted
    // cube counts as straight here, which is close enough
    for (const { condition, components: { "minecraft:transformation": moved } } of variants) {
        const y = (moved?.translation?.[1] ?? 0) * 16;
        for (const { bones, description } of y ? models : []) {
            const all = bones.flatMap((b) => b.cubes), top = Math.max(...all.map((c) => c.origin[1] + c.size[1])) + y, bottom = Math.min(...all.map((c) => c.origin[1])) + y;
            need(top >= 1 && bottom <= 15, `${id}: "${condition}" moves ${description.identifier} out of its block, at least one pixel has to stay in`);
        }
    }

    // The 30x30x30 pixel limit for custom models
    for (const cube of [...models].flatMap((m) => m.bones).flatMap((b) => b.cubes))
        for (let i = 0; i < 3; i++) need(Math.abs(cube.origin[i]) <= 30 && cube.size[i] <= 30, `${id}: a cube is outside the size limit`);
}
for (const file of files(`${BP}/items`)) {
    const { description, components } = json(file)["minecraft:item"];
    ids.add(description.identifier);
    need(icons[components["minecraft:icon"]], `${description.identifier}: no icon`);
    need(lang.has(`item.${description.identifier}`), `${description.identifier}: no name in en_US.lang`);
    const { block } = components["minecraft:block_placer"] ?? {};
    if (block) need(ids.has(block), `${description.identifier}: places ${block}, which doesn't exist`);
    // The item has names of its own, which have to say the same as the block's
    if (flat.has(description.identifier)) {
        const id = description.identifier;
        need(block === id, `${id}: has to place the block with the same ID`);
        need(texts.get(`item.${id}`) === texts.get(`tile.${id}.name`) && texts.get(`item.${id}.tooltip`) === texts.get(`tile.${id}.tooltip`), `${id}: its name or tooltip in en_US.lang isn't the same for the block and the item`);
        need(existsSync(`${RP}/${icons[id]?.textures}.texture_set.json`), `${id}: its icon has no maps for Vibrant Visuals`);
    }
}
for (const key of lang) {
    const id = key.match(/^(?:tile|item)\.(decocraft:[a-z0-9_]+)\.(?:name|tooltip)$/)?.[1];
    if (id) need(ids.has(id), `en_US.lang: ${key} is for something that doesn't exist`);
}
for (const file of files(`${BP}/trading`))
    for (const { trades } of json(file).tiers.flatMap((t) => t.groups))
        for (const { gives, wants } of trades) {
            for (const { item } of gives) need(ids.has(item), `${file}: sells ${item}, which doesn't exist`);
            for (const { item } of wants) if (item?.startsWith("decocraft:")) need(ids.has(item), `${file}: wants ${item}, which doesn't exist`);
        }
for (const file of files(`${BP}/entities`)) {
    const { description, component_groups } = json(file)["minecraft:entity"];
    const name = description.identifier.split(":")[1];
    const client = json(`${RP}/entity/${name}.entity.json`)["minecraft:client_entity"].description;
    need(client.identifier === description.identifier, `${file}: no matching entity in the resource pack`);
    for (const g of Object.values(client.geometry)) need(geometry.has(g), `${name}: no geometry called ${g}`);
    for (const t of Object.values(client.textures)) need(existsSync(`${RP}/${t}.png`), `${name}: no texture at ${t}.png`);
    need(lang.has(`entity.${description.identifier}.name`), `${name}: no name in en_US.lang`);
    for (const g of Object.values(component_groups)) {
        const table = g["minecraft:economy_trade_table"]?.table;
        if (table) need(existsSync(`${BP}/${table}`), `${name}: no trade table at ${table}`);
    }
}
for (const id of catalog) need(ids.has(id), `item catalog: ${id} doesn't exist`);
need(permutations < 65536 / 2, `${permutations} permutations, over half of what a world should have`);

// Every texture says what it's made of for Vibrant Visuals. These are from before that rule and still need it: take a name out
// once it has its maps, and don't add any
const NO_MAPS_YET = new Set(["fairy_lights", "gingerbread_castle", "little_spruce", "potted_little_spruce", "presents", "snow_globe_2026", "snow_swirl", "stocking",
    "twinkle_a", "twinkle_b", "wreath"]);
for (const file of readdirSync(`${RP}/textures/blocks`, { recursive: true }).filter((f) => f.endsWith(".png"))) {
    const name = basename(file, ".png"), path = `${RP}/textures/blocks/${file.slice(0, -4)}`;
    const mapped = existsSync(`${path}.texture_set.json`);
    need(mapped || NO_MAPS_YET.has(name), `${name}: has no Vibrant Visuals maps, see docs/rules.md`);
    need(!mapped || !NO_MAPS_YET.has(name), `${name}: has its Vibrant Visuals maps, so take it out of NO_MAPS_YET`);
    if (!mapped) continue;
    const { color, metalness_emissive_roughness_subsurface: map } = json(`${path}.texture_set.json`)["minecraft:texture_set"];
    need(color === name, `${name}: its texture set is for ${color}`);
    need(existsSync(`${path.slice(0, -name.length)}${map}.tga`), `${name}: no map called ${map}.tga`);
}

// The colour of the light a block gives in Vibrant Visuals. How far it reaches is up to the block
for (const id of Object.keys(json(`${RP}/local_lighting/local_lighting.json`)["minecraft:local_light_settings"]))
    need(ids.has(id), `local_lighting.json: there's no block called ${id}`);

need(json(`${RP}/manifest.json`).capabilities?.includes("pbr"), "the resource pack needs the pbr capability, or the game turns Vibrant Visuals off");

if (problems.length) {
    console.error(problems.map((p) => `  ✘  ${p}`).join("\n"));
    process.exit(1);
}
console.log(`✅  Packs are consistent: ${ids.size} blocks and items, ${permutations} block permutations`);
