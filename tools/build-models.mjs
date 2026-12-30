// Turns the Blockbench models in behaviour_pack/blockbench into the geometry and textures the resource pack uses.
// Run it after changing a model: `bun run models`. With --check it only reports files that are out of date (used by CI).
import { mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { inflateSync } from "node:zlib";

const SOURCE = "behaviour_pack/blockbench";
const GEOMETRY = "resource_pack/models";
const TEXTURES = "resource_pack/textures";
const check = process.argv.includes("--check");

// Cubes matching these patterns each get a bone of their own, so that scripts can show them one at a time
const SPLIT = { egg_basket: /^egg_\d+$/, cookie_jar: /^cookie_\d+$/ };

const round = (n) => Math.round(n * 10000) / 10000 + 0; // + 0 turns -0 into 0
const vec = (...v) => v.map(round);

// A texture called "minecraft:snow" in Blockbench is only there to be looked at: in the game, those faces use the block's
// material called "snow". That's how blocks use Minecraft's own textures, or an animated one, next to their own.
const sharedTexture = (texture) => texture?.name.match(/^[a-z]+:([a-z0-9_]+)$/)?.[1];

/** The pixels of a PNG like Blockbench saves them, as rows of RGBA: 8 bits for each channel, and not interlaced. */
function pixels(png) {
    const width = png.readUInt32BE(16), height = png.readUInt32BE(20);
    if (png[24] !== 8 || png[25] !== 6 || png[28] !== 0) throw new Error("expected a PNG with 8 bits for each of red, green, blue and alpha");
    const parts = [];
    for (let i = 8; i < png.length; i += png.readUInt32BE(i) + 12)
        if (png.toString("latin1", i + 4, i + 8) === "IDAT") parts.push(png.subarray(i + 8, i + 8 + png.readUInt32BE(i)));
    const raw = inflateSync(Buffer.concat(parts)), row = width * 4, out = Buffer.alloc(row * height);
    for (let y = 0; y < height; y++) {
        const filter = raw[y * (row + 1)];
        for (let x = 0; x < row; x++) {
            const left = x < 4 ? 0 : out[y * row + x - 4], up = y ? out[(y - 1) * row + x] : 0, corner = x < 4 || !y ? 0 : out[(y - 1) * row + x - 4];
            const [a, b, c] = [left, up, corner].map((n) => Math.abs(left + up - corner - n));
            const guess = [0, left, up, (left + up) >> 1, a <= b && a <= c ? left : b <= c ? up : corner][filter];
            out[y * row + x] = raw[y * (row + 1) + 1 + x] + guess;
        }
    }
    return { width, height, data: out };
}

/**
 * The map Vibrant Visuals uses: red is metal, green is glow, blue is roughness and alpha is how much light shines through.
 * It's a TGA like Minecraft's own, because a PNG editor throws away the colour of pixels with an alpha of 0. That's also why
 * the model keeps the last one in a picture of its own.
 */
function materialMap(name, colour, mer, subsurface) {
    const [c, m, s] = [colour, mer, subsurface].map((png) => png && pixels(png));
    for (const p of [m, s]) if (p && (p.width !== c.width || p.height !== c.height)) throw new Error(`${name}: its maps have to be as big as its texture`);
    const header = Buffer.alloc(18);
    header[2] = 2;
    header.writeUInt16LE(m.width, 12);
    header.writeUInt16LE(m.height, 14);
    header[16] = 32;
    header[17] = 0x28; // 8 bits of alpha, starting at the top
    const data = Buffer.alloc(m.data.length);
    for (let i = 0; i < data.length; i += 4) {
        data[i] = m.data[i + 2];
        data[i + 1] = m.data[i + 1];
        data[i + 2] = m.data[i];
        data[i + 3] = s ? s.data[i] : 0;
    }
    return Buffer.concat([header, data]);
}

function convertCube(cube, textures = []) {
    const { from, to, origin = [0, 0, 0], rotation = [0, 0, 0] } = cube;
    // Bedrock geometry counts X the other way round from Blockbench
    const out = { origin: vec(-to[0], from[1], from[2]), size: vec(to[0] - from[0], to[1] - from[1], to[2] - from[2]) };
    if (rotation.some((r) => r)) {
        out.pivot = vec(-origin[0], origin[1], origin[2]);
        out.rotation = vec(-rotation[0], -rotation[1], rotation[2]);
    }
    if (cube.inflate) out.inflate = cube.inflate;
    if (cube.box_uv) {
        out.uv = cube.uv_offset ?? [0, 0];
        if (cube.mirror_uv) out.mirror = true;
        return out;
    }
    out.uv = {};
    for (const [face, { uv, texture }] of Object.entries(cube.faces)) {
        if (texture === null || texture === undefined) continue;
        const [u1, v1, u2, v2] = uv;
        out.uv[face] = face === "up" || face === "down"
            ? { uv: vec(u2, v2), uv_size: vec(u1 - u2, v1 - v2) }
            : { uv: vec(u1, v1), uv_size: vec(u2 - u1, v2 - v1) };
        const shared = sharedTexture(textures[texture]);
        if (shared) out.uv[face].material_instance = shared;
    }
    // The game shows each side of a part from behind as well, so two sides in the same place would flicker
    for (const [axis, side, other] of [[0, "east", "west"], [1, "up", "down"], [2, "north", "south"]])
        if (out.size[axis] === 0 && out.uv[side] && out.uv[other]) delete out.uv[other];
    return out;
}

function convert(name, model) {
    const elements = new Map(model.elements.map((e) => [e.uuid, e]));
    const groups = new Map(model.groups.map((g) => [g.uuid, g]));
    const bones = [];
    for (const node of model.outliner) {
        const group = groups.get(node.uuid);
        if (!group) throw new Error(`${name}: every cube has to be in a group`);
        const cubes = node.children.map((id) => {
            if (typeof id !== "string") throw new Error(`${name}: groups inside groups aren't supported (${group.name})`);
            return elements.get(id);
        });
        const alone = cubes.filter((c) => SPLIT[name]?.test(c.name));
        const together = cubes.filter((c) => !alone.includes(c));
        if (together.length) bones.push({ name: group.name, pivot: [0, 0, 0], cubes: together.map((c) => convertCube(c, model.textures)) });
        for (const c of alone) bones.push({ name: c.name, pivot: [0, 0, 0], cubes: [convertCube(c, model.textures)] });
    }
    return {
        format_version: "1.21.0",
        "minecraft:geometry": [{
            description: {
                identifier: `geometry.decocraft.${name}`,
                texture_width: model.resolution.width,
                texture_height: model.resolution.height,
                visible_bounds_width: 2,
                visible_bounds_height: 2,
                visible_bounds_offset: [0, 0.5, 0],
            },
            bones,
            ...(Object.keys(model.display ?? {}).length && { item_display_transforms: display(model.display) }),
        }],
    };
}

/** How it looks as an item, from Blockbench's Display mode: in the inventory, in each hand, on the ground and in an item frame. */
function display(slots) {
    const out = {};
    for (const [slot, { rotation = [0, 0, 0], translation = [0, 0, 0], scale = [1, 1, 1], fit_to_frame }] of Object.entries(slots))
        out[slot === "on_shelf" ? "shelf" : slot] = { rotation: vec(...rotation), translation: vec(...translation), scale: vec(...scale), ...(slot === "gui" && { fit_to_frame: fit_to_frame ?? true }) };
    return out;
}

/** Mobs have bones inside bones, which blocks don't need. */
function convertMob(name, model) {
    const elements = new Map(model.elements.map((e) => [e.uuid, e]));
    const groups = new Map(model.groups.map((g) => [g.uuid, g]));
    const bones = [];
    const walk = (node, parent) => {
        const { name, origin, rotation = [0, 0, 0] } = groups.get(node.uuid);
        const bone = { name, ...(parent && { parent }), pivot: vec(-origin[0], origin[1], origin[2]) };
        if (rotation.some((r) => r)) bone.rotation = vec(-rotation[0], -rotation[1], rotation[2]);
        const cubes = node.children.filter((c) => typeof c === "string").map((id) => convertCube(elements.get(id)));
        bones.push(cubes.length ? { ...bone, cubes } : bone);
        for (const child of node.children) if (typeof child !== "string") walk(child, name);
    };
    model.outliner.forEach((node) => walk(node));
    return {
        format_version: "1.12.0",
        "minecraft:geometry": [{
            description: {
                identifier: `geometry.decocraft.${name}`,
                texture_width: model.resolution.width,
                texture_height: model.resolution.height,
                visible_bounds_width: 2,
                visible_bounds_height: 3.5,
                visible_bounds_offset: [0, 1.5, 0],
            },
            bones,
        }],
    };
}

const textureSet = (name) => JSON.stringify({
    format_version: "1.21.30",
    "minecraft:texture_set": { color: name, metalness_emissive_roughness_subsurface: `${name}_mers` },
}, null, "\t") + "\n";

let stale = 0;
function output(path, content) {
    const data = Buffer.from(content);
    if (existsSync(path) && readFileSync(path).equals(data)) return;
    stale++;
    if (check) return console.error(`  ✘  ${path} doesn't match its Blockbench model`);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, data);
    console.log(`  ✔  ${path}`);
}

for (const file of readdirSync(SOURCE, { recursive: true }).filter((f) => f.endsWith(".bbmodel")).sort()) {
    const name = basename(file, ".bbmodel");
    const set = dirname(file);
    const model = JSON.parse(readFileSync(join(SOURCE, file), "utf8"));
    const decode = (t) => Buffer.from(t.source.split(",")[1], "base64");
    if (set === "entity") {
        output(join(GEOMETRY, set, `${name}.geo.json`), JSON.stringify(convertMob(name, model), null, "\t") + "\n");
        // Every texture in the model is one of its outfits
        for (const t of model.textures) output(join(TEXTURES, set, name, t.name), decode(t));
        continue;
    }
    // Pictures called <block>_icon are flat icons for the inventory, and have maps of their own
    for (const icon of model.textures.filter((t) => t.name.endsWith("_icon.png"))) {
        const block = icon.name.slice(0, -"_icon.png".length), at = (end) => join(TEXTURES, "items", set, block + end);
        const [mer, subsurface] = ["mer", "subsurface"].map((kind) => model.textures.find((t) => t.name === `${block}_icon_${kind}.png`));
        if (!mer) throw new Error(`${name}: ${icon.name} has no map called ${block}_icon_mer.png`);
        output(at(".png"), decode(icon));
        output(at("_mers.tga"), materialMap(block, decode(icon), decode(mer), subsurface && decode(subsurface)));
        output(at(".texture_set.json"), textureSet(block));
    }
    // Pictures called <name>_mer and <name>_subsurface aren't on the model, they say what its texture is made of
    const map = (kind) => model.textures.find((t) => t.name === `${name}_${kind}.png`);
    const mer = map("mer"), subsurface = map("subsurface");
    const own = model.textures.filter((t) => !sharedTexture(t) && t !== mer && t !== subsurface && !/_icon(_mer|_subsurface)?\.png$/.test(t.name));
    if (own.length > 1) throw new Error(`${name}: expected at most one texture of its own`);
    output(join(GEOMETRY, "blocks", set, `${name}.geo.json`), JSON.stringify(convert(name, model), null, "\t") + "\n");
    if (own.length) output(join(TEXTURES, "blocks", set, `${name}.png`), decode(own[0]));
    if (own.length && mer) {
        output(join(TEXTURES, "blocks", set, `${name}_mers.tga`), materialMap(name, decode(own[0]), decode(mer), subsurface && decode(subsurface)));
        output(join(TEXTURES, "blocks", set, `${name}.texture_set.json`), textureSet(name));
    }
}

if (check && stale) {
    console.error("\n❌  Run `bun run models` and commit the result");
    process.exit(1);
}
console.log(check ? "✅  Models are up to date" : `✅  ${stale} file(s) written`);
