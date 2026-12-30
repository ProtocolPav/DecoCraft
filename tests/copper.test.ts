import { afterEach, describe, expect, spyOn, test } from "bun:test";
import { readFileSync } from "node:fs";
import { blocks, component, components, setup } from "./minecraft";
import { COPPER, copperOf } from "../behaviour_pack/scripts-dev/ornaments/stages";

const STAGES = ["", "exposed_", "weathered_", "oxidized_"];
const candle = { "decocraft:holds": "dyed_candle", "decocraft:colour": "red", "decocraft:lit": true, "minecraft:cardinal_direction": "west" };
const random = spyOn(Math, "random");
afterEach(() => { random.mockReset(); });
/** Lets a random tick get through, unless the copper around it stops it. */
const tick = (s: ReturnType<typeof setup>, roll = 0) => {
    random.mockReturnValueOnce(0).mockReturnValueOnce(roll);
    components["decocraft:oxidizes"].onRandomTick({ block: s.block, dimension: s.dimension });
    random.mockReset();
};
const near = (s: ReturnType<typeof setup>, ...ids: string[]) => ids.forEach((typeId, i) => s.dimension.blocks.set(`${i - 2} 1 0`, { typeId }));

test("every stage is a block of its own, waxed and not, and only the ones that can still change oxidize", () => {
    for (const name of COPPER) for (const waxed of ["", "waxed_"]) for (const [i, stage] of STAGES.entries()) {
        const id = `decocraft:${waxed}${stage}${name}`;
        expect([id, blocks.has(id), copperOf(id)]).toEqual([id, true, { name, stage: i, waxed: !!waxed }]);
        const { components: c } = JSON.parse(readFileSync(`behaviour_pack/blocks/cottage_bedroom/${waxed || stage ? "copper/" : ""}${waxed}${stage}${name}.json`, "utf8"))["minecraft:block"];
        expect([id, "decocraft:oxidizes" in c]).toEqual([id, !waxed && i < 3]);
    }
    expect(copperOf("decocraft:allay_music_box")).toBeUndefined();
});

describe("oxidizing", () => {
    test("goes one stage at a time, and changes nothing but the copper", () => {
        const s = setup("decocraft:chamberstick", candle);
        s.block.isWaterlogged = true;
        for (const stage of ["exposed_", "weathered_", "oxidized_", "oxidized_"]) {
            tick(s);
            expect([s.block.typeId, s.block.permutation.getAllStates(), s.block.isWaterlogged]).toEqual([`decocraft:${stage}chamberstick`, candle, true]);
        }
        expect(s.smash()).toEqual({ "minecraft:red_candle": 1 });
    });
    test("most random ticks do nothing", () => {
        const s = setup("decocraft:chamberstick");
        random.mockReturnValueOnce(0.06);
        components["decocraft:oxidizes"].onRandomTick({ block: s.block, dimension: s.dimension });
        expect(s.block.typeId).toBe("decocraft:chamberstick");
    });
    test("waits for copper nearby that's behind, but not for waxed copper or anything else", () => {
        for (const id of ["minecraft:copper_block", "minecraft:lightning_rod", "decocraft:glow_squid_night_light"]) {
            const s = setup("decocraft:exposed_chamberstick");
            near(s, id);
            tick(s);
            expect([id, s.block.typeId]).toEqual([id, "decocraft:exposed_chamberstick"]);
        }
        const s = setup("decocraft:exposed_chamberstick");
        near(s, "minecraft:waxed_copper_block", "decocraft:waxed_chamberstick", "minecraft:copper_ore", "minecraft:raw_copper_block", "minecraft:dirt");
        tick(s, 0.99);
        expect(s.block.typeId).toBe("decocraft:weathered_chamberstick");
    });
    test("is likelier next to copper that's further along", () => {
        const after = (...ids: string[]) => {
            const s = setup("decocraft:chamberstick");
            near(s, ...ids);
            tick(s, 0.5);
            return s.block.typeId;
        };
        expect(after()).toBe("decocraft:exposed_chamberstick"); // 75%
        expect(after("minecraft:cut_copper", "minecraft:copper_grate")).toBe("decocraft:chamberstick"); // 8%
        expect(after("minecraft:exposed_cut_copper", "minecraft:oxidized_copper_grate")).toBe("decocraft:exposed_chamberstick"); // 75%
    });
});

describe("waxing and scraping", () => {
    test("honeycomb waxes it once, and an axe takes the wax off before the green", () => {
        const s = setup("decocraft:weathered_chamberstick", candle);
        s.player.hold("minecraft:honeycomb", 3);
        s.click(); s.click();
        expect([s.block.typeId, s.player.count("minecraft:honeycomb"), s.dimension.sounds]).toEqual(["decocraft:waxed_weathered_chamberstick", 2, ["copper.wax.on"]]);
        const axe = s.player.hold("minecraft:iron_axe").items[0]!;
        const seen = [];
        for (let i = 0; i < 4; i++) { s.click(); seen.push(s.block.typeId); }
        expect(seen).toEqual(["weathered_", "exposed_", "", ""].map((stage) => `decocraft:${stage}chamberstick`));
        expect([axe.wear.damage, s.dimension.sounds.slice(1)]).toEqual([3, ["copper.wax.off", "scrape", "scrape"]]);
        expect(s.block.permutation.getAllStates()).toEqual(candle);
    });
    test("they do nothing to blocks that aren't copper, and a pickaxe isn't an axe", () => {
        const s = setup("decocraft:allay_music_box");
        s.player.hold("minecraft:honeycomb"); s.click();
        expect([s.block.typeId, s.player.count("minecraft:honeycomb")]).toEqual(["decocraft:allay_music_box", 1]);
        const green = setup("decocraft:oxidized_chamberstick");
        green.player.hold("minecraft:iron_pickaxe"); green.click();
        expect(green.block.typeId).toBe("decocraft:oxidized_chamberstick");
    });
    test("changing the copper doesn't drop the candle", () => {
        const s = setup("decocraft:exposed_chamberstick", candle);
        // In case the game counts it as breaking the old block
        component.onBreak({ block: s.block, dimension: s.dimension, brokenBlockPermutation: setup("decocraft:chamberstick", candle).block.permutation });
        expect(s.dimension.dropped).toEqual({});
    });
    test("the oxidized ones still work", () => {
        const s = setup("decocraft:waxed_oxidized_glow_squid_night_light");
        s.click();
        expect([s.block.typeId, s.state("mode")]).toEqual(["decocraft:waxed_oxidized_glow_squid_night_light", "bright"]);
    });
});
