import { expect, test } from "bun:test";
import { component, setup, system, timers } from "./minecraft";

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

test("presents stack to 4 and come apart again", () => {
    const id = "decocraft:presents";
    const s = setup(id);
    s.player.hold(id, 10);
    for (let i = 0; i < 6; i++) s.click();
    expect([s.state("count"), s.player.count(id)]).toEqual([4, 7]);
    s.player.hold();
    for (let i = 0; i < 6; i++) s.click();
    expect([s.state("count"), s.player.count(id)]).toEqual([1, 3]);
});

test("holding the button down only clicks once", () => {
    const s = setup("decocraft:fairy_lights");
    system.currentTick += 10;
    for (let i = 0; i < 3; i++) component.onPlayerInteract({ block: s.block, player: s.player });
    expect(s.state("mode")).toBe("coloured");
});

test("Creative uses nothing up and gives nothing back", () => {
    const s = setup("decocraft:presents", {}, "Creative");
    s.player.hold("decocraft:presents"); s.click(); s.click();
    expect(s.state("count")).toBe(3);
    expect(s.player.count("decocraft:presents")).toBe(1);
    s.player.hold(); s.click();
    expect(s.player.count("decocraft:presents")).toBe(0);
    expect(s.smash()).toEqual({});
});
