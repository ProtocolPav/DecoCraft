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
        expect([0, 6000, 12000, 18000].map(dial)).toEqual([12, 0, 4, 8]);
        expect([5249, 5250, 6749, 6750, 23999].map(dial)).toEqual([15, 0, 0, 1, 12]);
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
