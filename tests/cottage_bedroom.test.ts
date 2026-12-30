import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { CANDLES } from "../behaviour_pack/scripts-dev/ornaments/kinds";
import { components, setup, timers } from "./minecraft";
import { LULLABY } from "../behaviour_pack/scripts-dev/cottage_bedroom/lullaby";

const ID = "decocraft:chamberstick";
const lit = { "decocraft:holds": "candle", "decocraft:lit": true };
const FLINT = "minecraft:flint_and_steel";

describe("chamberstick", () => {
    test("holds every candle there is, and gives the same one back", () => {
        expect(CANDLES).toHaveLength(17);
        for (const candle of CANDLES) {
            const s = setup(ID);
            s.player.hold(candle);
            s.click();
            expect([candle, s.state("holds")]).toEqual([candle, candle === "minecraft:candle" ? "candle" : "dyed_candle"]);
            expect(s.player.count(candle)).toBe(0);
            expect(s.smash()).toEqual({ [candle]: 1 });
            s.player.hold();
            s.click();
            expect([s.state("holds"), s.player.count(candle)]).toEqual(["empty", 1]);
        }
    });
    test("another candle swaps with the one that's in it, but not while it burns", () => {
        const s = setup(ID, { "decocraft:holds": "candle" });
        s.player.hold("minecraft:red_candle", 2);
        s.click();
        expect([s.state("colour"), s.player.count("minecraft:red_candle"), s.player.count("minecraft:candle")]).toEqual(["red", 1, 1]);
        s.click(); // the same one again
        expect(s.player.count("minecraft:red_candle")).toBe(1);
        const burning = setup(ID, lit);
        burning.player.hold("minecraft:red_candle");
        burning.click();
        expect([burning.state("holds"), burning.player.count("minecraft:red_candle")]).toEqual(["candle", 1]);
    });
    test("flint and steel lights it, then an empty hand puts it out before taking it", () => {
        const s = setup(ID);
        s.player.hold(FLINT);
        s.click();
        expect(s.state("lit")).toBe(false); // nothing to light
        s.player.hold("minecraft:light_blue_candle"); s.click();
        const flint = s.player.hold(FLINT).items[0]!;
        s.click();
        expect([s.state("lit"), flint.wear.damage]).toEqual([true, 1]);
        s.click(); // it's lit already
        expect(flint.wear.damage).toBe(1);
        s.player.hold();
        s.click();
        expect([s.state("lit"), s.state("holds")]).toEqual([false, "dyed_candle"]);
        s.click();
        expect([s.state("holds"), s.player.count("minecraft:light_blue_candle")]).toEqual(["empty", 1]);
    });
    test("a worn out flint and steel breaks, and a fire charge is used up", () => {
        const s = setup(ID, { "decocraft:holds": "candle" });
        s.player.hold(FLINT).items[0]!.wear.damage = 64;
        // The player hears it break
        s.click();
        expect([s.state("lit"), s.player.count(FLINT), s.dimension.sounds.includes("random.break")]).toEqual([true, 0, true]);
        const charge = setup(ID, { "decocraft:holds": "candle" });
        charge.player.hold("minecraft:fire_charge", 3);
        charge.click();
        expect([charge.state("lit"), charge.player.count("minecraft:fire_charge")]).toEqual([true, 2]);
    });
    test("nothing is used up in Creative", () => {
        const s = setup(ID, {}, "Creative");
        s.player.hold("minecraft:red_candle"); s.click();
        expect(s.player.count("minecraft:red_candle")).toBe(1);
        const flint = s.player.hold(FLINT).items[0]!;
        s.click();
        expect([s.state("lit"), flint.wear.damage]).toEqual([true, 0]);
    });
    test("burns just above the wick, and water puts it out", () => {
        const { height } = JSON.parse(readFileSync("behaviour_pack/blocks/cottage_bedroom/chamberstick.json", "utf8"))["minecraft:block"].components["decocraft:candle_flame"];
        const tick = (s: ReturnType<typeof setup>) => components["decocraft:candle_flame"].onTick({ block: s.block, dimension: s.dimension }, { params: { height } });
        const s = setup(ID, lit);
        tick(s);
        expect(s.dimension.particles).toEqual([{ id: "decocraft:candle_flame", at: { x: 0.5, y: 11 / 16, z: 0.5 } }]);
        s.block.isWaterlogged = true;
        tick(s);
        expect([s.state("lit"), s.dimension.particles.length]).toEqual([false, 1]);
        s.player.hold(FLINT); s.click();
        expect(s.state("lit")).toBe(false);
    });
});

describe("allay music box", () => {
    const tick = () => timers.splice(0).forEach((run) => run());
    test("the lullaby fits on note blocks, and turns the allay all the way around", () => {
        for (const { notes, wait } of LULLABY) {
            expect(wait).toBeGreaterThan(0);
            for (const { sound, pitch, volume } of notes) expect([sound, pitch >= 0.5 && pitch <= 2, volume > 0 && volume <= 1]).toEqual([sound, true, true]);
        }
        expect(LULLABY.filter((m) => m.turns).length % 8).toBe(1); // back at the front on the last beat
    });
    test("an empty hand winds it up, and it faces you again when the tune is over", () => {
        const s = setup("decocraft:allay_music_box");
        s.player.hold("minecraft:apple");
        s.click();
        expect(s.dimension.sounds).toHaveLength(0);
        s.player.hold();
        s.click();
        const seen = new Set([s.state("turn")]);
        for (const _ of LULLABY) { tick(); seen.add(s.state("turn")); }
        expect([seen.size, s.state("turn"), timers.length]).toEqual([8, 0, 0]);
        expect(s.dimension.sounds).toHaveLength(LULLABY.reduce((n, m) => n + m.notes.length, 0));
    });
});

test("glow squid night light: an empty hand goes through dim, bright and off, and only the lit ones give light", () => {
    const ID = "decocraft:glow_squid_night_light";
    const { description, permutations } = JSON.parse(readFileSync("behaviour_pack/blocks/cottage_bedroom/glow_squid_night_light.json", "utf8"))["minecraft:block"];
    const s = setup(ID, { "decocraft:mode": description.states["decocraft:mode"][0] });
    const seen = [s.state("mode")];
    s.player.hold("minecraft:apple"); s.click();
    expect(s.state("mode")).toBe("dim"); // only an empty hand
    s.player.hold();
    for (let i = 0; i < 3; i++) { s.click(); seen.push(s.state("mode")); }
    expect(seen).toEqual(["dim", "bright", "off", "dim"]);
    const light = (mode: string) => permutations.find((p: any) => p.condition.endsWith(`== '${mode}'`))?.components["minecraft:light_emission"] ?? 0;
    expect(["dim", "bright", "off"].map(light)).toEqual([4, 9, 0]);
});
