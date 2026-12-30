import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { CANDLES } from "../behaviour_pack/scripts-dev/ornaments/kinds";
import { components, setup } from "./minecraft";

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
