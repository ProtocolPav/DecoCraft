import { describe, expect, test } from "bun:test";
import { BlockPermutation, component, handlers, setup, timers } from "./minecraft";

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

describe("the wreath", () => {
    test("lies down on top of a block, and hangs on its sides", () => {
        for (const [face, id] of [["up", "decocraft:candle_wreath"], ["north", "decocraft:wreath"]]) {
            const event = { permutationToPlace: BlockPermutation.resolve("decocraft:wreath", { "minecraft:block_face": face }) };
            component.beforeOnPlayerPlace(event);
            expect(event.permutationToPlace.type.id).toBe(id);
        }
    });
    test("is laid down after all if the game placed the hanging one", () => {
        const s = setup("decocraft:wreath", { "minecraft:block_face": "up" });
        handlers.placed({ block: s.block, player: s.player });
        expect(s.block.typeId).toBe("decocraft:candle_wreath");
    });
    test("takes up to 4 candles in any mix, and gives the same ones back", () => {
        const s = setup("decocraft:candle_wreath");
        s.player.hold("minecraft:flint_and_steel");
        s.click(); // nothing to light
        expect(s.state("lit")).toBe(false);
        for (const c of ["red_candle", "candle", "red_candle", "green_candle", "white_candle"]) { s.player.hold(`minecraft:${c}`); s.click(); }
        expect([1, 2, 3, 4].map((i) => s.state(`candle_${i}`))).toEqual(["red", "plain", "red", "green"]);
        s.player.hold("minecraft:flint_and_steel");
        s.click();
        expect(s.state("lit")).toBe(true);
        expect(s.smash()).toEqual({ "decocraft:wreath": 1, "minecraft:red_candle": 2, "minecraft:candle": 1, "minecraft:green_candle": 1 });
        s.player.hold();
        s.click(); // only puts them out
        expect([s.state("lit"), s.state("candle_4")]).toEqual([false, "green"]);
        for (let i = 0; i < 5; i++) s.click();
        expect(s.player.count("minecraft:red_candle")).toBe(2);
        expect(s.state("candle_1")).toBe("none");
    });
    test("doesn't take other candles", () => {
        const s = setup("decocraft:candle_wreath");
        s.player.hold("minecraft:cyan_candle");
        s.click();
        expect(s.player.count("minecraft:cyan_candle")).toBe(1);
    });
});
