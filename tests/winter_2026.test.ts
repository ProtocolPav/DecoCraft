import { expect, test } from "bun:test";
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
