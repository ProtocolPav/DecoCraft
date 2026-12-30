import { describe, expect, test } from "bun:test";
import { setup, timers } from "./minecraft";

const PARTS = [["red_baubles", "sweet_berries"], ["gold_baubles", "gold_nugget"], ["lights", "glow_berries"], ["star", "gold_ingot"]];

test("the tree takes each decoration once and gives them all back", () => {
    const s = setup("decocraft:little_spruce");
    for (const [state, item] of PARTS) {
        s.player.hold(`minecraft:${item}`, 3);
        s.click(); s.click();
        expect(s.state(state)).toBe(true);
        expect(s.player.count(`minecraft:${item}`)).toBe(2);
    }
    expect(s.state("lit")).toBe(true);
    s.player.hold();
    s.click();
    expect([s.state("lit"), s.state("star")]).toEqual([false, true]); // only the lights
    s.player.isSneaking = true;
    for (const [state, item] of [...PARTS].reverse()) {
        s.click();
        expect(s.state(state)).toBe(false);
        expect(s.player.count(`minecraft:${item}`)).toBe(1);
    }
    s.click(); // nothing left, nothing happens
    expect(s.smash()).toEqual({});
});

test("a decorated tree drops its decorations", () => {
    const states = Object.fromEntries(PARTS.map(([state]) => [`decocraft:${state}`, true]));
    expect(setup("decocraft:little_spruce", states).smash()).toEqual(Object.fromEntries(PARTS.map(([, item]) => [`minecraft:${item}`, 1])));
});

test("the snow globe settles again, even if it was broken in the meantime", () => {
    const s = setup("decocraft:snow_globe_2026");
    s.click();
    expect(s.state("shaken")).toBe(true);
    timers.splice(0).forEach((run) => run());
    expect(s.state("shaken")).toBe(false);
    s.click();
    s.block.isValid = false;
    timers.splice(0).forEach((run) => run());
});

describe("flower pots", () => {
    const TREE = "decocraft:little_spruce", POTTED = "decocraft:potted_little_spruce", POT = "minecraft:flower_pot";
    const onGround = (s: ReturnType<typeof setup>) => s.dimension.items.map((i) => i.getComponent().itemStack.typeId);

    test("the tree goes in one, and comes back out", () => {
        const s = setup(POT);
        s.dimension.drop(POT); // one that was already lying there stays
        s.player.hold(TREE, 2);
        s.click();
        expect(s.block.typeId).toBe(POTTED);
        expect(s.player.count(TREE)).toBe(1);
        expect(onGround(s)).toEqual([POT]);
        s.player.hold();
        s.click();
        expect(s.block.typeId).toBe(POT);
        expect(s.player.count(TREE)).toBe(1);
    });
    test("a plant that was in there isn't lost", () => {
        const s = setup(POT);
        s.dimension.inPot = "minecraft:poppy";
        s.player.hold(TREE);
        s.click();
        expect(onGround(s)).toEqual(["minecraft:poppy"]);
    });
    test("potting a decorated tree keeps its decorations, and breaking it gives everything back", () => {
        const s = setup(TREE, { "decocraft:star": true, "decocraft:lights": true });
        s.player.hold(POT);
        s.click();
        expect([s.block.typeId, s.state("star"), s.state("lights"), s.player.count(POT)]).toEqual([POTTED, true, true, 0]);
        expect(s.smash()).toEqual({ [TREE]: 1, [POT]: 1, "minecraft:gold_ingot": 1, "minecraft:glow_berries": 1 });
    });
    test("other items are left to the game", () => {
        const s = setup(POT);
        s.player.hold("minecraft:poppy");
        s.click();
        expect(s.block.typeId).toBe(POT);
    });
});

test("the castle is built in order, and comes apart in reverse", () => {
    const steps = ["cookie", "cookie", "sugar", "sweet_berries", "glowstone_dust", "stick"].map((i) => `minecraft:${i}`);
    const s = setup("decocraft:gingerbread_castle");
    s.player.hold("minecraft:sugar");
    s.click(); // not yet
    expect(s.state("stage")).toBe(0);
    for (const item of steps) { s.player.hold(item); s.click(); }
    expect(s.state("stage")).toBe(6);
    expect(s.smash()).toEqual({ "minecraft:cookie": 2, "minecraft:sugar": 1, "minecraft:sweet_berries": 1, "minecraft:glowstone_dust": 1, "minecraft:stick": 1 });
    s.player.hold();
    for (let i = 0; i < 8; i++) s.click();
    expect(s.state("stage")).toBe(0);
    expect(s.player.count("minecraft:cookie")).toBe(2);
});

test("the stocking can be filled and dyed", () => {
    const s = setup("decocraft:stocking");
    s.player.hold("minecraft:coal", 2);
    s.click();
    s.player.hold("minecraft:green_dye", 3);
    s.click(); s.click(); // already green
    expect([s.state("contents"), s.state("colour"), s.player.count("minecraft:green_dye")]).toEqual(["coal", "green", 2]);
    expect(s.smash()).toEqual({ "minecraft:coal": 1 });
});

test("the wreath takes berries and a bow", () => {
    const s = setup("decocraft:wreath");
    for (const [state, item] of [["berries", "minecraft:sweet_berries"], ["bow", "minecraft:red_wool"]]) {
        s.player.hold(item);
        s.click();
        expect(s.state(state)).toBe(true);
    }
    expect(s.smash()).toEqual({ "minecraft:sweet_berries": 1, "minecraft:red_wool": 1 });
});
