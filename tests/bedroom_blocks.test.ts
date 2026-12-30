import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { Block, BlockPermutation, clock, component, components, Dimension, Player, setup, system } from "./minecraft";

test("pillows and sheep stack up to 4, and come apart again", () => {
    for (const id of ["decocraft:pillow", "decocraft:counting_sheep"]) {
        const s = setup(id);
        s.player.hold(id, 5);
        for (let i = 0; i < 5; i++) s.click();
        expect([id, s.state("count"), s.player.count(id)]).toEqual([id, 4, 2]);
        expect(s.smash()).toEqual({ [id]: 3 }); // and the block itself
        s.player.hold(); s.click();
        expect([s.state("count"), s.player.count(id)]).toEqual([3, 1]);
    }
});

test("midnight snack: up to 2 cookies, and none to start with", () => {
    const s = setup("decocraft:midnight_snack");
    expect([s.state("cookies"), s.smash()]).toEqual([0, {}]);
    s.player.hold("minecraft:cookie", 3);
    for (let i = 0; i < 3; i++) s.click();
    expect([s.state("cookies"), s.player.count("minecraft:cookie")]).toEqual([2, 1]);
    expect(s.smash()).toEqual({ "minecraft:cookie": 2 });
});

test("picture book: turns its pages and closes again", () => {
    const s = setup("decocraft:picture_book"), seen = [s.state("page")];
    for (let i = 0; i < 4; i++) { s.click(); seen.push(s.state("page")); }
    expect(seen).toEqual(["closed", "creeper", "dragon", "end", "closed"]);
    expect(new Set(s.dimension.sounds)).toEqual(new Set(["item.book.page_turn"]));
});

test("slippers: one animal swaps for the other", () => {
    const s = setup("decocraft:slippers");
    s.player.hold("minecraft:rabbit_hide"); s.click();
    expect(s.state("animal")).toBe("bunny");
    s.player.hold("minecraft:leather"); s.click();
    expect([s.state("animal"), s.player.count("minecraft:rabbit_hide"), s.player.count("minecraft:leather")]).toEqual(["cow", 1, 0]);
    expect(s.smash()).toEqual({ "minecraft:leather": 1 });
    s.player.hold(); s.click();
    expect([s.state("animal"), s.player.count("minecraft:leather")]).toEqual(["empty", 1]);
});

test("dream charm: each part goes on once, in any order", () => {
    const s = setup("decocraft:dream_charm");
    for (const item of ["amethyst_shard", "feather", "feather", "phantom_membrane"]) { s.player.hold(`minecraft:${item}`); s.click(); }
    expect(s.smash()).toEqual({ "minecraft:feather": 1, "minecraft:phantom_membrane": 1, "minecraft:amethyst_shard": 1 });
});

describe("bedside clock", () => {
    const params = { params: { state: "decocraft:time" } };
    const dial = (time: number) => {
        clock.time = time;
        const s = setup("decocraft:bedside_clock");
        components["decocraft:shows_time"].onTick({ block: s.block }, params);
        return s.state("time");
    };
    test("shows the time in the world", () => {
        // Sunrise, noon, sunset, midnight
        expect([0, 6000, 12000, 18000].map(dial)).toEqual([13, 0, 3, 8]);
        // Like Minecraft's own clock, the day takes longer than the night: the sun is up for more than half of the dial's steps
        expect([5000, 7000, 9000, 13000, 15000, 21000, 23999].map(dial)).toEqual([0, 0, 2, 4, 6, 10, 13]);
        const all = Array.from({ length: 24000 }, (_, i) => dial((i + 6000) % 24000) as number);
        expect(all.every((n, i) => i === 0 || n === all[i - 1] || n === (all[i - 1] + 1) % 16)).toBe(true);
    });
    test("is right as soon as it's placed, and nothing happens when it's clicked", () => {
        clock.time = 18000;
        const event = { permutationToPlace: BlockPermutation.resolve("decocraft:bedside_clock") };
        components["decocraft:shows_time"].beforeOnPlayerPlace(event, params);
        expect(event.permutationToPlace.getState("decocraft:time")).toBe(8);
        const { components: c } = JSON.parse(readFileSync("behaviour_pack/blocks/cottage_bedroom/bedside_clock.json", "utf8"))["minecraft:block"];
        expect([c["decocraft:prop"], c["decocraft:shows_time"]]).toEqual([undefined, params.params]);
    });
});

describe("things on a bed", () => {
    const ornament = components["decocraft:ornament"], params = { params: { goes: "standing", on_beds: true } };
    const ON_BEDS = ["pillow", "counting_sheep", "picture_book", ...["panda", "fox", "axolotl", "creeper", "bee", "warden", "cheeky_bugger"].map((n) => `cuddly_${n}`)];
    const over = (typeId: string, id = "decocraft:pillow", states = {}) => {
        const s = setup(id, states);
        const put = (below?: string) => below ? s.dimension.blocks.set("0 -1 0", { typeId: below }) : s.dimension.blocks.delete("0 -1 0");
        put(typeId);
        return { ...s, put };
    };
    test("are lower as soon as they're placed, and only there", () => {
        for (const [below, lower] of [["minecraft:bed", true], ["minecraft:oak_planks", false]] as const) {
            const { block } = over(below), event = { block, permutationToPlace: block.permutation, cancel: false };
            ornament.beforeOnPlayerPlace(event, params);
            expect([below, event.cancel, event.permutationToPlace.getState("decocraft:on_bed")]).toEqual([below, false, lower]);
        }
    });
    test("stay when the bed is gone, but move back up, with everything else about them the same", () => {
        const s = over("minecraft:bed", "decocraft:pillow", { "decocraft:count": 3, "decocraft:on_bed": true });
        s.put("minecraft:air");
        ornament.onNeighborChanged({ block: s.block, dimension: s.dimension }, params);
        expect([s.block.typeId, s.state("on_bed"), s.state("count")]).toEqual(["decocraft:pillow", false, 3]);
        s.put("minecraft:bed");
        ornament.onNeighborChanged({ block: s.block, dimension: s.dimension }, params);
        expect(s.state("on_bed")).toBe(true);
        // A chunk that isn't loaded says nothing
        s.put();
        ornament.onNeighborChanged({ block: s.block, dimension: s.dimension }, params);
        expect(s.state("on_bed")).toBe(true);
    });
    test("are the ones that belong there, 7 pixels lower whichever way they face", () => {
        for (const id of ON_BEDS) {
            const { components: c, permutations } = JSON.parse(readFileSync(`behaviour_pack/blocks/cottage_bedroom/${id}.json`, "utf8"))["minecraft:block"];
            expect([id, c["decocraft:ornament"]]).toEqual([id, { ...params.params, ...(id === "picture_book" && { on_lecterns: true }) }]);
            const turned = (on: boolean) => permutations.filter((p: any) => p.components["minecraft:transformation"] && p.condition.includes("on_bed") === on).map((p: any) => p.components["minecraft:transformation"]);
            expect(turned(true)).toEqual(turned(false).map((t: any) => ({ ...t, translation: [0, -7 / 16, 0] })));
            expect(turned(true)).toHaveLength(4);
        }
    });
});

describe("the picture book on a lectern", () => {
    const ornament = components["decocraft:ornament"], params = { params: { goes: "standing", on_beds: true, on_lecterns: true } };
    const on = (typeId: string, facing = "north", states = {}) => {
        const s = setup("decocraft:picture_book", states);
        const put = (id: string, way = facing) => s.dimension.blocks.set("0 -1 0", { typeId: id, permutation: { getState: (n: string) => id === "minecraft:lectern" && n === "minecraft:cardinal_direction" ? way : undefined } } as never);
        put(typeId);
        return { ...s, put, look: () => ["decocraft:on_lectern", "decocraft:on_bed", "minecraft:cardinal_direction", "decocraft:page"].map((n) => s.block.permutation.getState(n)) };
    };
    test("faces whoever reads at the lectern, not whoever placed it", () => {
        for (const facing of ["north", "east", "south", "west"]) {
            const { block } = on("minecraft:lectern", facing, { "minecraft:cardinal_direction": "south" }), event = { block, permutationToPlace: block.permutation, cancel: false };
            ornament.beforeOnPlayerPlace(event, params);
            expect([event.cancel, event.permutationToPlace.getState("decocraft:on_lectern"), event.permutationToPlace.getState("minecraft:cardinal_direction")]).toEqual([false, true, facing]);
        }
    });
    test("lies flat again when the lectern is gone, on the same page and facing the same way", () => {
        const s = on("minecraft:lectern", "west", { "minecraft:cardinal_direction": "west", "decocraft:on_lectern": true, "decocraft:page": "dragon" });
        const changed = () => ornament.onNeighborChanged({ block: s.block, dimension: s.dimension }, params);
        // Turning a page of the lectern's own book sets this off as well
        const before = s.block.permutation;
        changed();
        expect(s.block.permutation).toBe(before);
        s.put("minecraft:air"); changed();
        expect(s.look()).toEqual([false, false, "west", "dragon"]);
        s.put("minecraft:lectern", "east"); changed();
        expect(s.look()).toEqual([true, false, "east", "dragon"]);
        s.put("minecraft:bed"); changed();
        expect(s.look()).toEqual([false, true, "east", "dragon"]);
    });
    test("shows the same parts as anywhere else, but tilted like the lectern's top", () => {
        const { components: c } = JSON.parse(readFileSync("behaviour_pack/blocks/cottage_bedroom/picture_book.json", "utf8"))["minecraft:block"];
        const { bones } = JSON.parse(readFileSync("resource_pack/models/blocks/cottage_bedroom/picture_book.geo.json", "utf8"))["minecraft:geometry"][0];
        const cubes = (name: string) => bones.find((b: any) => b.name === name).cubes;
        for (const name of ["closed", "open", "creeper", "dragon", "end"]) {
            expect(c["minecraft:geometry"].bone_visibility[name].replace("&& !", "&& ")).toBe(c["minecraft:geometry"].bone_visibility[`lectern_${name}`]);
            const flat = cubes(name), tilted = cubes(`lectern_${name}`);
            expect(tilted.map((t: any) => [t.uv, t.size.map(Math.round)])).toEqual(flat.map((f: any) => [f.uv, f.size.map(Math.round)]));
            expect(tilted.every((t: any) => t.rotation)).toBe(true);
        }
        expect(cubes("lectern_closed").every((t: any) => t.rotation[0] === 22.5)).toBe(true);
    });
});

describe("quilts", () => {
    const ID = "decocraft:quilt", joins = components["decocraft:joins"];
    const AIR = BlockPermutation.resolve("minecraft:air");
    /** A wall to hang quilts on. `across` goes to the right as you look at it. */
    const wall = (face = "north") => {
        const dimension = new Dimension(), player = new Player(dimension);
        const [dx, dz] = ({ north: [-1, 0], south: [1, 0], east: [0, -1], west: [0, 1] } as Record<string, number[]>)[face];
        const at = (across: number, up: number, y = up, x = across * dx, z = across * dz) => ({ x, y, z, key: `${x} ${y} ${z}` });
        const get = (across: number, up: number) => dimension.blocks.get(at(across, up).key) as unknown as Block;
        const hang = (across: number, up: number, pattern?: string, facing = face) => {
            const { x, y, z, key } = at(across, up);
            const block = Object.assign(new Block(dimension, AIR), { x, y, z });
            const event = { block, permutationToPlace: BlockPermutation.resolve(ID, { "minecraft:block_face": facing }) };
            joins.beforeOnPlayerPlace(event);
            block.permutation = event.permutationToPlace;
            dimension.blocks.set(key, block);
            joins.onPlace({ block, previousBlock: AIR });
            if (pattern) while (block.permutation.getState("decocraft:pattern") !== pattern) click(across, up, true);
            return block;
        };
        const click = (across: number, up: number, sneaking = false) => {
            system.currentTick += 10;
            player.isSneaking = sneaking;
            component.onPlayerInteract({ block: get(across, up), player });
        };
        const take = (across: number, up: number) => {
            const block = get(across, up), brokenBlockPermutation = block.permutation;
            // It leaves air behind. Nothing at all would be a chunk that isn't loaded
            block.permutation = AIR;
            joins.onBreak({ block, brokenBlockPermutation });
        };
        const look = (across: number, up: number) => get(across, up).permutation.getState("decocraft:joined");
        const pattern = (across: number, up: number) => get(across, up).permutation.getState("decocraft:pattern");
        return { hang, click, take, look, pattern, dimension };
    };
    const LEFT = 1, RIGHT = 2, TOP = 4, BOTTOM = 8;

    test("join on all four sides, on every wall", () => {
        for (const face of ["north", "south", "east", "west"]) {
            const w = wall(face);
            for (const [a, u] of [[0, 1], [1, 1], [0, 0], [1, 0]]) w.hang(a, u);
            expect([face, w.look(0, 1), w.look(1, 1), w.look(0, 0), w.look(1, 0)]).toEqual([face, RIGHT + BOTTOM, LEFT + BOTTOM, RIGHT + TOP, LEFT + TOP]);
            w.take(1, 1);
            expect([w.look(0, 1), w.look(1, 0)]).toEqual([BOTTOM, LEFT]);
        }
    });
    test("a new one takes the pattern of the one it's next to", () => {
        const w = wall();
        w.hang(0, 0, "stars");
        w.hang(1, 0);
        expect([w.pattern(1, 0), w.look(0, 0), w.look(1, 0)]).toEqual(["stars", RIGHT, LEFT]);
    });
    test("a click changes the whole quilt, and only one when you sneak", () => {
        const w = wall();
        for (let i = 0; i < 4; i++) w.hang(i, 0);
        w.click(2, 0);
        expect([0, 1, 2, 3].map((i) => w.pattern(i, 0))).toEqual(Array(4).fill("stripes"));
        expect([0, 1, 2, 3].map((i) => w.look(i, 0))).toEqual([RIGHT, LEFT + RIGHT, LEFT + RIGHT, LEFT]);
        w.click(3, 0, true);
        expect([w.pattern(2, 0), w.pattern(3, 0), w.look(2, 0), w.look(3, 0)]).toEqual(["stripes", "stars", LEFT, 0]);
        // The three on the left catch up with it, so they join again
        w.click(0, 0);
        expect([0, 1, 2, 3].map((i) => w.look(i, 0))).toEqual([RIGHT, LEFT + RIGHT, LEFT + RIGHT, LEFT]);
    });
    test("don't join with one on another wall", () => {
        const w = wall();
        w.hang(0, 0);
        w.hang(1, 0, undefined, "east");
        expect([w.look(0, 0), w.look(1, 0)]).toEqual([0, 0]);
    });
    test("a click stops at 64, and leaves none half joined", () => {
        const w = wall();
        for (let i = 0; i < 70; i++) w.hang(i, 0);
        w.click(0, 0);
        const all = Array.from({ length: 70 }, (_, i) => i);
        expect(all.filter((i) => w.pattern(i, 0) === "stripes")).toHaveLength(64);
        expect([w.look(63, 0), w.look(64, 0)]).toEqual([LEFT, RIGHT]);
    });
    test("one that goes away without breaking is noticed, and a chunk that isn't loaded isn't", () => {
        const w = wall(), left = w.hang(0, 0);
        w.hang(1, 0);
        w.dimension.blocks.set("-1 0 0", new Block(w.dimension, AIR) as any);
        joins.onNeighborChanged({ block: left });
        expect(w.look(0, 0)).toBe(0);
        const far = wall(), edge = far.hang(0, 0);
        far.hang(1, 0);
        far.dimension.blocks.delete("-1 0 0");
        joins.onNeighborChanged({ block: edge });
        expect(far.look(0, 0)).toBe(RIGHT);
    });
});
