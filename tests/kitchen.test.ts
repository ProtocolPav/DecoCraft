import { describe, expect, test } from "bun:test";
import { BlockPermutation, blocks, component, setup, system } from "./minecraft";
import { HERBS, PROPS } from "../behaviour_pack/scripts-dev/kitchen/props";

describe("every prop", () => {
    test("only uses states and values its block has", () => {
        for (const [id, prop] of Object.entries(PROPS)) {
            const states = blocks.get(id)!;
            expect(states).toBeDefined();
            if (prop.kind === "counter") expect(states[prop.state]).toEqual(Array.from({ length: prop.max - prop.min + 1 }, (_, i) => i + prop.min));
            if (prop.kind === "holder") {
                expect([...states[prop.state]].sort()).toEqual(["empty", ...prop.contents.map((c) => c.value)].sort());
                if (prop.lid) expect(states[prop.lid]).toEqual([false, true]);
            }
            if (prop.kind === "decorate") for (const s of [...prop.parts.map((p) => p.state), ...(prop.lights ? [prop.lights.lit] : [])]) expect(states[s]).toEqual([false, true]);
            if (prop.kind === "build") expect(states[prop.state]).toEqual([...prop.steps.keys(), prop.steps.length]);
            if (prop.kind === "candles") for (const s of prop.spots) expect(states[s]).toEqual(["none", ...Object.values(prop.candles)]);
            if (prop.kind === "cycle") expect([...states[prop.state]].sort()).toEqual([...prop.values].sort());
            if (prop.kind === "slots") for (const s of prop.slots) expect(states[s.state]).toHaveLength(2);
        }
    });
    test("ignores unrelated items", () => {
        for (const id of Object.keys(PROPS)) {
            const s = setup(id);
            const before = s.block.permutation;
            s.player.hold("minecraft:dirt", 5);
            s.click();
            expect(s.block.permutation).toBe(before);
            expect(s.player.count("minecraft:dirt")).toBe(5);
        }
    });
});

for (const id of ["mugs", "plate_stack", "spice_jars", "milk_bottles", "presents"].map((n) => `decocraft:${n}`))
    test(`${id} stacks to 4 and comes apart again`, () => {
        const s = setup(id);
        s.player.hold(id, 10);
        for (let i = 0; i < 6; i++) s.click();
        expect(s.state("count")).toBe(4);
        expect(s.player.count(id)).toBe(7);
        expect(s.smash()).toEqual({ [id]: 3 }); // the block itself is the fourth
        s.player.hold();
        for (let i = 0; i < 6; i++) s.click();
        expect(s.state("count")).toBe(1);
        expect(s.player.count(id)).toBe(3);
    });

test("eggs and cookies go in one by one", () => {
    for (const [id, state, item, max] of [["egg_basket", "eggs", "minecraft:egg", 9], ["cookie_jar", "cookies", "minecraft:cookie", 6]] as const) {
        const s = setup(`decocraft:${id}`);
        s.player.hold(item, 12);
        for (let i = 0; i < 12; i++) s.click();
        expect(s.state(state)).toBe(max);
        expect(s.player.count(item)).toBe(12 - max);
        expect(s.smash()).toEqual({ [item]: max });
    }
});

describe("food", () => {
    test("goes on, swaps and comes off without gaining or losing any", () => {
        for (const [id, prop] of Object.entries(PROPS)) {
            if (prop.kind !== "holder" || prop.spills) continue;
            for (const a of prop.contents) for (const b of prop.contents) {
                const s = setup(id);
                s.player.hold(a.item); s.click();
                expect(s.block.permutation.getState(prop.state)).toBe(a.value);
                expect(s.player.count(a.item)).toBe(0);
                s.player.hold(b.item); s.click();
                expect(s.block.permutation.getState(prop.state)).toBe(b.value);
                expect(s.player.count(a.item)).toBe(1);
                expect(s.smash()).toEqual({ [b.item]: 1 });
            }
        }
    });
    test("an empty hand takes it off", () => {
        const s = setup("decocraft:chopping_board", { "decocraft:food": "salmon" });
        s.click();
        expect(s.state("food")).toBe("empty");
        expect(s.player.count("minecraft:salmon")).toBe(1);
    });
    test("the cake stand's dome has to be open", () => {
        const s = setup("decocraft:cake_stand");
        s.click();
        expect(s.state("dome")).toBe(true);
        s.player.hold("minecraft:cake"); s.click();
        expect(s.state("food")).toBe("empty");
        s.player.hold(); s.click();
        s.player.hold("minecraft:cake"); s.click();
        expect(s.state("food")).toBe("cake");
        s.player.isSneaking = true; s.click();
        expect(s.state("food")).toBe("empty");
        expect(s.player.count("minecraft:cake")).toBe(1);
    });
});

describe("cooking pot", () => {
    test("water goes in from a bucket and back out", () => {
        const s = setup("decocraft:cooking_pot");
        s.player.hold("minecraft:water_bucket"); s.click();
        expect(s.state("contents")).toBe("water");
        expect(s.player.items[0]?.typeId).toBe("minecraft:bucket");
        s.click();
        expect(s.state("contents")).toBe("empty");
        expect(s.player.items[0]?.typeId).toBe("minecraft:water_bucket");
    });
    test("stew needs a bowl, and which stew is remembered", () => {
        const s = setup("decocraft:cooking_pot");
        s.player.hold("minecraft:rabbit_stew"); s.click();
        expect(s.player.items[0]?.typeId).toBe("minecraft:bowl");
        s.player.hold(); s.player.isSneaking = true; s.click();
        expect(s.state("contents")).toBe("rabbit_stew");
        s.player.isSneaking = false; s.player.hold("minecraft:bowl", 3); s.click();
        expect(s.state("contents")).toBe("empty");
        expect(s.player.count("minecraft:bowl")).toBe(2);
        expect(s.player.count("minecraft:rabbit_stew")).toBe(1);
    });
    test("nothing gets in or out through the lid", () => {
        const s = setup("decocraft:cooking_pot", { "decocraft:contents": "water" });
        s.click();
        expect(s.state("lid")).toBe(true);
        s.player.hold("minecraft:bucket"); s.click();
        expect(s.state("contents")).toBe("water");
        expect(s.smash()).toEqual({});
    });
});

describe("hanging herbs", () => {
    test("any mix fits, and every herb comes back", () => {
        const s = setup("decocraft:hanging_herbs", { "decocraft:spot_1": "garlic" });
        for (const herb of ["thyme", "garlic", "onions", "lavender"]) { s.player.hold(`decocraft:${herb}`); s.click(); }
        expect([1, 2, 3, 4].map((n) => s.state(`spot_${n}`))).toEqual(["garlic", "thyme", "garlic", "onions"]);
        expect(s.player.count("decocraft:lavender")).toBe(1);
        expect(s.smash()).toEqual({ "decocraft:garlic": 2, "decocraft:thyme": 1, "decocraft:onions": 1 });
        s.player.hold();
        for (let i = 0; i < 4; i++) s.click();
        expect(s.block.typeId).toBe("minecraft:air");
        expect(s.player.count("decocraft:garlic")).toBe(2);
    });
    test("placing one hangs up the herb in hand", () => {
        for (const herb of HERBS) {
            const { player } = setup("decocraft:hanging_herbs");
            const event = { player: player.hold(`decocraft:${herb}`), permutationToPlace: BlockPermutation.resolve("decocraft:hanging_herbs") };
            component.beforeOnPlayerPlace(event);
            expect(event.permutationToPlace.getState("decocraft:spot_1")).toBe(herb);
        }
    });
});

test("bottles go where you click, whichever way the rack faces", () => {
    // The same corner of the rack (slot 4: top, model +x), seen from each direction
    const corner = { north: { x: 0.75, z: 0.2 }, south: { x: 0.25, z: 0.8 }, west: { x: 0.2, z: 0.25 }, east: { x: 0.8, z: 0.75 } };
    for (const [facing, { x, z }] of Object.entries(corner)) {
        const s = setup("decocraft:bottle_rack", { "minecraft:cardinal_direction": facing });
        s.player.hold("minecraft:glass_bottle", 8);
        s.click({ x, y: 0.47, z });
        expect([1, 2, 3, 4, 5, 6].filter((n) => s.state(`slot_${n}`))).toEqual([4]);
        for (let i = 0; i < 7; i++) s.click({ x, y: 0.47, z });
        expect(s.player.count("minecraft:glass_bottle")).toBe(2);
        expect(s.smash()).toEqual({ "minecraft:glass_bottle": 6 });
    }
});

test("lamp, cookbook, place setting and pot rack change with an empty hand", () => {
    const lamp = setup("decocraft:oil_lamp"); lamp.click(); expect(lamp.state("lit")).toBe(false); lamp.click(); expect(lamp.state("lit")).toBe(true);
    const book = setup("decocraft:cookbook"); book.click(); expect(book.state("open")).toBe(true);
    const table = setup("decocraft:place_setting");
    expect([0, 0, 0, 0].map(() => (table.click(), table.state("stage")))).toEqual([1, 2, 3, 4]);
    const rack = setup("decocraft:pot_rack"); rack.click({ x: 0.25, y: 0.3, z: 0.15 });
    expect(rack.state("fry_pan")).toBe(false); expect(rack.state("ladle")).toBe(true);
});

test("holding the button down only clicks once", () => {
    const s = setup("decocraft:cookbook");
    system.currentTick += 10;
    for (let i = 0; i < 3; i++) component.onPlayerInteract({ block: s.block, player: s.player });
    expect(s.state("open")).toBe(true);
});

test("Creative uses nothing up and gives nothing back", () => {
    const s = setup("decocraft:mugs", {}, "Creative");
    s.player.hold("decocraft:mugs"); s.click(); s.click();
    expect(s.state("count")).toBe(3);
    expect(s.player.count("decocraft:mugs")).toBe(1);
    s.player.hold(); s.click();
    expect(s.player.count("decocraft:mugs")).toBe(0);
    expect(s.smash()).toEqual({});
});
