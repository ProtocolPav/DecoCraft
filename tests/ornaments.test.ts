import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { blocks, components, setup } from "./minecraft";

const { places } = await import("../behaviour_pack/scripts-dev/ornaments");

describe("nothing can be placed on them", () => {
    test("whatever it is, and sneaking or not", () => {
        for (const id of blocks.keys())
            for (const item of ["minecraft:dirt", "minecraft:torch", "minecraft:redstone", "minecraft:oak_sign", "minecraft:lava_bucket", "decocraft:mugs"]) {
                const s = setup(id);
                s.player.hold(item, 2);
                for (const sneaking of [false, true]) {
                    s.player.isSneaking = sneaking;
                    expect(s.click().cancel).toBe(true);
                }
                if (id !== item) expect(s.player.count(item)).toBe(2);
            }
    });
    test("a block that belongs on one still goes on, once", () => {
        const wreath = setup("decocraft:wreath");
        wreath.player.hold("minecraft:red_wool", 3);
        expect(wreath.click().cancel).toBe(true);
        expect([wreath.state("bow"), wreath.player.count("minecraft:red_wool")]).toEqual([true, 2]);
        const presents = setup("decocraft:presents");
        presents.player.hold("decocraft:presents", 5);
        presents.click();
        expect([presents.state("count"), presents.player.count("decocraft:presents")]).toEqual([2, 4]);
    });
    test("food, tools and water are left to the game", () => {
        for (const item of ["minecraft:apple", "minecraft:diamond_axe", "minecraft:water_bucket", "minecraft:bucket"]) {
            const s = setup("decocraft:snow_globe_2026");
            s.player.hold(item);
            expect(s.click().cancel).toBe(false);
        }
        expect(places("minecraft:sweet_berries")).toBe(false);
    });
    test("other blocks are left alone", () => {
        const s = setup("minecraft:dirt");
        s.player.hold("minecraft:torch");
        expect(s.click().cancel).toBe(false);
    });
    test("sneaking with water fills the block, not the pot", () => {
        const s = setup("decocraft:cooking_pot");
        s.player.hold("minecraft:water_bucket");
        s.player.isSneaking = true;
        expect(s.click().cancel).toBe(false);
    });
});

test("standing blocks need something under them", () => {
    const place = (goes: string, below: object | undefined) => {
        const event = { block: { below: () => below }, cancel: false };
        components["decocraft:ornament"].beforeOnPlayerPlace(event, { params: { goes } });
        return !event.cancel;
    };
    const on = (typeId: string, more = {}) => ({ typeId, isAir: false, isLiquid: false, ...more });
    expect(place("standing", on("minecraft:oak_planks"))).toBe(true);
    expect(place("standing", on("minecraft:air", { isAir: true }))).toBe(false);
    expect(place("standing", on("minecraft:water", { isLiquid: true }))).toBe(false);
    expect(place("standing", on("decocraft:mugs"))).toBe(false);
    expect(place("wall", on("minecraft:air", { isAir: true }))).toBe(true);
});

test("every block says where it goes", () => {
    for (const file of readdirSync("behaviour_pack/blocks", { recursive: true }) as string[]) {
        if (!file.endsWith(".json")) continue;
        const { components: c } = JSON.parse(readFileSync(`behaviour_pack/blocks/${file}`, "utf8"))["minecraft:block"];
        expect(["standing", "wall", "wall_or_floor", "ceiling", "planted"]).toContain(c["decocraft:ornament"].goes);
    }
});
