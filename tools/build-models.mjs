// Turns the Blockbench models in behaviour_pack/blockbench into the geometry and textures the resource pack uses.
// Run it after changing a model: `bun run models`. With --check it only reports files that are out of date (used by CI).
import { mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { basename, dirname, join } from "node:path";

const SOURCE = "behaviour_pack/blockbench";
const GEOMETRY = "resource_pack/models";
const TEXTURES = "resource_pack/textures";
const check = process.argv.includes("--check");

// Cubes matching these patterns each get a bone of their own, so that scripts can show them one at a time
const SPLIT = { egg_basket: /^egg_\d+$/, cookie_jar: /^cookie_\d+$/ };

// Cubes that use another material of their block, such as see-through glass. With `tile`, the material has a texture of its
// own that is that many pixels wide (an animated one, for example), and every cube shows a different part of it.
const MATERIALS = { snow_globe_2026: [{ name: "glass", cubes: /^glass/ }, { name: "snow_swirl", cubes: /^swirl/, tile: 16 }] };

const round = (n) => Math.round(n * 10000) / 10000 + 0; // + 0 turns -0 into 0
const vec = (...v) => v.map(round);

function convertCube(cube) {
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
    }
    return out;
}

function useMaterial(name, model, cube, index) {
    const out = convertCube(cube);
    const material = MATERIALS[name]?.find((m) => m.cubes.test(cube.name));
    if (!material) return out;
    // Flat cubes are seen from both sides anyway, and flicker when both have a texture
    if (material.tile && out.size[2] === 0) delete out.uv.south;
    if (material.tile && out.size[0] === 0) delete out.uv.west;
    for (const face of Object.values(out.uv)) {
        face.material_instance = material.name;
        if (!material.tile) continue;
        const scale = model.resolution.width / material.tile;
        const width = Math.round(Math.max(out.size[0], out.size[2]));
        face.uv = vec(((index * 5) % (material.tile - width + 1)) * scale, 0);
        face.uv_size = vec(width * scale, Math.round(out.size[1]) * scale);
    }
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
        if (together.length) bones.push({ name: group.name, pivot: [0, 0, 0], cubes: together.map((c, i) => useMaterial(name, model, c, i)) });
        for (const c of alone) bones.push({ name: c.name, pivot: [0, 0, 0], cubes: [convertCube(c)] });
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
        }],
    };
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
    if (model.textures.length !== 1) throw new Error(`${name}: expected exactly one texture`);
    output(join(GEOMETRY, "blocks", set, `${name}.geo.json`), JSON.stringify(convert(name, model), null, "\t") + "\n");
    output(join(TEXTURES, "blocks", set, `${name}.png`), decode(model.textures[0]));
}

if (check && stale) {
    console.error("\n❌  Run `bun run models` and commit the result");
    process.exit(1);
}
console.log(check ? "✅  Models are up to date" : `✅  ${stale} file(s) written`);
