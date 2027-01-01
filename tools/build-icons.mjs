// Draws the pictures in the Collector's menu: everything he sells and the Token, the way the inventory shows them.
// A menu can't show a block by itself. Run it after changing a model or a price list: `bun run icons`. With --check it only
// reports pictures that are out of date (used by CI).
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { pixels, png } from "./png.mjs";

const MODELS = "behaviour_pack/blockbench", BLOCKS = "behaviour_pack/blocks", ITEMS = "resource_pack/textures/items";
const OUT = "resource_pack/textures/ui/collector";
const SIZE = 64, MARGIN = 2, SAMPLES = 4; // samples in each direction, for smooth edges
const check = process.argv.includes("--check");

const json = (path) => JSON.parse(readFileSync(path, "utf8"));
const files = (folder) => new Map(readdirSync(folder, { recursive: true }).filter((f) => /\.\w+$/.test(f)).map((f) => [basename(f), join(folder, f)]));
const models = files(MODELS), blocks = files(BLOCKS), items = files(ITEMS);

const multiply = (a, b) => a.map((row) => b[0].map((_, j) => row.reduce((n, v, k) => n + v * b[k][j], 0)));
const apply = (m, v) => m.map((row) => row.reduce((n, a, k) => n + a * v[k], 0));
/** Blockbench turns the parts of a model around Z first, and the whole model in the inventory around X first. */
function turn([x, y, z], order) {
    const [[a, b], [c, d], [e, f]] = [x, y, z].map((deg) => [Math.cos(deg * Math.PI / 180), Math.sin(deg * Math.PI / 180)]);
    const around = { x: [[1, 0, 0], [0, a, -b], [0, b, a]], y: [[c, 0, d], [0, 1, 0], [-d, 0, c]], z: [[e, -f, 0], [f, e, 0], [0, 0, 1]] };
    return [...order].map((axis) => around[axis]).reduce(multiply);
}

/** The groups that are hidden while the block is an item, because that's its first state. */
function hidden({ description, components, permutations = [] }) {
    const states = { "minecraft:block_face": "down", "minecraft:cardinal_direction": "south" };
    for (const [name, values] of Object.entries(description.states ?? {})) states[name] = Array.isArray(values) ? values[0] : values.values.min;
    const is = (molang) => typeof molang === "boolean" ? molang
        : !!new Function("state", `return ${molang.replace(/q(?:uery)?\.block_state\(/g, "state(")}`)((name) => states[name]);
    let geometry = components["minecraft:geometry"];
    for (const { condition, components: changed } of permutations) if (changed["minecraft:geometry"] && is(condition)) geometry = changed["minecraft:geometry"];
    return new Set(Object.entries(geometry.bone_visibility ?? {}).filter(([, shown]) => !is(shown)).map(([group]) => group));
}

// For each side: where the corner at the top left of its texture is, and where the texture goes from there. 1 is the far end of an axis
const SIDES = {
    north: [[1, 1, 0], [-1, 0, 0], [0, -1, 0]], south: [[0, 1, 1], [1, 0, 0], [0, -1, 0]],
    east: [[1, 1, 1], [0, 0, -1], [0, -1, 0]], west: [[0, 1, 0], [0, 0, 1], [0, -1, 0]],
    up: [[0, 1, 0], [1, 0, 0], [0, 0, 1]], down: [[0, 0, 1], [1, 0, 0], [0, 0, -1]],
};
const LIGHT = [0.7, 1, 0.88]; // on sides that face along X, Y and Z

function draw(name) {
    const block = json(blocks.get(`${name}.json`))["minecraft:block"];
    const shape = block.components["minecraft:geometry"].identifier.split(".").pop();
    const model = json(models.get(`${shape}.bbmodel`)), hide = hidden(block);
    const textures = model.textures.map((t) => ({ ...t, ...pixels(Buffer.from(t.source.split(",")[1], "base64")) }));
    const parts = new Map(model.elements.map((e) => [e.uuid, e]));
    const shown = model.outliner.filter((node) => !hide.has(model.groups.find((g) => g.uuid === node.uuid).name)).flatMap((node) => node.children.map((id) => parts.get(id)));
    const view = turn(model.display.gui.rotation, "xyz");

    const faces = shown.flatMap(({ from, to, origin = [0, 0, 0], rotation = [0, 0, 0], inflate = 0, faces }) => {
        const own = turn(rotation, "zyx"), all = multiply(view, own), size = to.map((n, i) => n - from[i] + 2 * inflate);
        const place = (corner) => apply(view, apply(own, corner.map((c, i) => from[i] - inflate + c * size[i] - origin[i])).map((n, i) => n + origin[i]));
        return Object.entries(faces).filter(([side, { texture }]) => {
            // Like in the game, a flat part only has one of its two sides
            const twin = { west: "east", down: "up", south: "north" }[side];
            return texture !== null && texture !== undefined && !(twin && size[["west", "down", "south"].indexOf(side)] === 0 && faces[twin]?.texture != null);
        }).map(([side, { uv, texture, rotation: turned }]) => {
            if (turned) throw new Error(`${name}: a side with a turned texture can't be drawn yet`);
            const [corner, right, down] = SIDES[side];
            const normal = apply(own, [right[1] * down[2] - right[2] * down[1], right[2] * down[0] - right[0] * down[2], right[0] * down[1] - right[1] * down[0]]);
            return {
                at: place(corner), right: apply(all, right.map((n, i) => n * size[i])), down: apply(all, down.map((n, i) => n * size[i])),
                uv, texture: textures[texture], light: normal.reduce((n, v, i) => n + v * v * LIGHT[i], 0),
            };
        });
    });

    // As big as it fits, in the middle. The see-through edges of a texture don't count, and where those are only shows once it's drawn
    const corners = faces.flatMap(({ at, right, down }) => [0, 1, 2, 3].map((n) => [0, 1].map((i) => at[i] + (n & 1) * right[i] + (n >> 1) * down[i])));
    const first = render(faces, [0, 1].map((i) => Math.min(...corners.map((c) => c[i]))), [0, 1].map((i) => Math.max(...corners.map((c) => c[i]))));
    return shrink(render(faces, first.low, first.high).hits);
}

/** What's in front at every sample, with the part of the view between `low` and `high` as big as it fits. */
function render(faces, low, high) {
    const wide = SIZE * SAMPLES, scale = (SIZE - 2 * MARGIN) * SAMPLES / Math.max(high[0] - low[0], high[1] - low[1]);
    const middle = [0, 1].map((i) => (low[i] + high[i]) / 2), X = (x) => wide / 2 + (x - middle[0]) * scale, Y = (y) => wide / 2 - (y - middle[1]) * scale;
    const hits = Array.from({ length: wide * wide }, () => []);
    for (const { at, right, down, uv, texture, light } of faces) {
        const [x, y] = [X(at[0]), Y(at[1])], [ax, ay, bx, by] = [right[0] * scale, -right[1] * scale, down[0] * scale, -down[1] * scale];
        const area = ax * by - ay * bx;
        if (Math.abs(area) < 1e-6) continue; // seen from the side
        const xs = [x, x + ax, x + bx, x + ax + bx], ys = [y, y + ay, y + by, y + ay + by];
        // An animated texture has its pictures below each other, and the first one is enough
        const tall = texture.height > texture.width && texture.height % texture.width === 0 && texture.uv_height === texture.uv_width ? texture.width : texture.height;
        for (let py = Math.max(0, Math.floor(Math.min(...ys))); py < Math.min(wide, Math.ceil(Math.max(...ys))); py++)
            for (let px = Math.max(0, Math.floor(Math.min(...xs))); px < Math.min(wide, Math.ceil(Math.max(...xs))); px++) {
                const dx = px + 0.5 - x, dy = py + 0.5 - y, s = (dx * by - dy * bx) / area, t = (dy * ax - dx * ay) / area;
                if (s < 0 || s >= 1 || t < 0 || t >= 1) continue;
                const pick = (from, to, n, pixels, units) => Math.min(pixels - 1, Math.max(0, Math.floor((from + (to - from) * n) * pixels / units)));
                const u = pick(uv[0], uv[2], s, texture.width, texture.uv_width), v = pick(uv[1], uv[3], t, tall, texture.uv_height);
                const [r, g, b, a] = texture.data.subarray((v * texture.width + u) * 4);
                if (a) hits[py * wide + px].push({ depth: at[2] + s * right[2] + t * down[2], colour: [r * light, g * light, b * light], alpha: a / 255 });
            }
    }

    const seen = hits.flatMap((h, i) => h.length ? [[i % wide, Math.floor(i / wide)]] : []), xs = seen.map(([x]) => x), ys = seen.map(([, y]) => y);
    const ends = (list) => list.reduce(([a, b], n) => [Math.min(a, n), Math.max(b, n + 1)], [Infinity, -Infinity]);
    const [[left, right], [top, bottom]] = [ends(xs), ends(ys)];
    return { hits, low: [middle[0] + (left - wide / 2) / scale, middle[1] - (bottom - wide / 2) / scale], high: [middle[0] + (right - wide / 2) / scale, middle[1] - (top - wide / 2) / scale] };
}

/** Puts the samples together into pixels. */
function shrink(hits) {
    const wide = SIZE * SAMPLES, data = Buffer.alloc(SIZE * SIZE * 4);
    for (let i = 0; i < SIZE * SIZE; i++) {
        const sum = [0, 0, 0, 0];
        for (let n = 0; n < SAMPLES * SAMPLES; n++) {
            let over = [0, 0, 0, 0];
            const at = (Math.floor(i / SIZE) * SAMPLES + Math.floor(n / SAMPLES)) * wide + (i % SIZE) * SAMPLES + n % SAMPLES;
            for (const { colour, alpha } of hits[at].sort((a, b) => a.depth - b.depth)) over = over.map((c, k) => c * (1 - alpha) + (k < 3 ? colour[k] : 1) * alpha);
            over.forEach((c, k) => { sum[k] += c; });
        }
        if (sum[3]) data.set([...sum.slice(0, 3).map((c) => Math.round(c / sum[3])), Math.round(sum[3] / SAMPLES ** 2 * 255)], i * 4);
    }
    return { width: SIZE, height: SIZE, data };
}

/** Flat icons are already there, and only have to be as big as the others. */
function enlarge(path) {
    const { width, height, data } = pixels(readFileSync(path)), out = Buffer.alloc(SIZE * SIZE * 4);
    for (let y = 0; y < SIZE; y++)
        for (let x = 0; x < SIZE; x++) data.copy(out, (y * SIZE + x) * 4, (Math.floor(y * height / SIZE) * width + Math.floor(x * width / SIZE)) * 4, (Math.floor(y * height / SIZE) * width + Math.floor(x * width / SIZE)) * 4 + 4);
    return { width: SIZE, height: SIZE, data: out };
}

/** Another computer can round the edge of a part differently, so a few pixels may be slightly off. */
function same(path, { data }) {
    if (!existsSync(path)) return false;
    const old = pixels(readFileSync(path)).data;
    return old.length === data.length && old.reduce((n, v, i) => n + (Math.abs(v - data[i]) > 2), 0) < 40;
}

const shop = json("behaviour_pack/scripts-dev/collector/shop.json");
const names = ["token", ...Object.values(shop).flat().map(({ item }) => item.split(":")[1])];
let stale = 0;
for (const name of names) {
    const picture = items.has(`${name}.png`) ? enlarge(items.get(`${name}.png`)) : draw(name), path = join(OUT, `${name}.png`);
    if (same(path, picture)) continue;
    stale++;
    if (check) { console.error(`  ✘  ${path} doesn't match its model`); continue; }
    mkdirSync(OUT, { recursive: true });
    writeFileSync(path, png(picture));
    console.log(`  ✔  ${path}`);
}
for (const file of existsSync(OUT) ? readdirSync(OUT) : []) {
    if (names.includes(basename(file, ".png"))) continue;
    stale++;
    if (check) console.error(`  ✘  ${join(OUT, file)} isn't in his shop any more`);
    else rmSync(join(OUT, file));
}
if (check && stale) {
    console.error("\n❌  Run `bun run icons` and commit the result");
    process.exit(1);
}
console.log(check ? "✅  The Collector's pictures are up to date" : `✅  ${stale} picture(s) written`);
