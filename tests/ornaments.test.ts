import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { COLOURS } from "../behaviour_pack/scripts-dev/ornaments/kinds";
import { PROPS } from "../behaviour_pack/scripts-dev/props";
import { blocks, components, handlers, setup } from "./minecraft";

const { places } = await import("../behaviour_pack/scripts-dev/ornaments");

describe("nothing can be placed on them", () => {
    test("whatever it is, and sneaking or not", () => {
        for (const id of blocks.keys())
            for (const item of ["minecraft:dirt", "minecraft:torch", "minecraft:redstone", "minecraft:oak_sign", "minecraft:lava_bucket", "decocraft:wreath"]) {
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
    test("water is left to the game", () => {
        for (const id of blocks.keys())
            for (const item of ["minecraft:water_bucket", "minecraft:bucket", "minecraft:axolotl_bucket"]) {
                const s = setup(id), before = s.block.permutation;
                s.player.hold(item);
                expect(s.click().cancel).toBe(false);
                expect(s.block.permutation).toBe(before);
            }
    });
    test("other items only click on blocks that are for clicking", () => {
        for (const item of ["minecraft:apple", "minecraft:ender_pearl", "minecraft:diamond_sword"])
            for (const [id, clicks] of [["decocraft:snow_globe_2026", true], ["decocraft:cuddly_fox", false]] as const) {
                const s = setup(id);
                s.player.hold(item);
                expect(s.click().cancel).toBe(clicks);
            }
        expect(places("minecraft:sweet_berries")).toBe(false);
    });
    test("other blocks are left alone", () => {
        const s = setup("minecraft:dirt");
        s.player.hold("minecraft:torch");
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
    expect(place("standing", on("decocraft:presents"))).toBe(false);
    expect(place("wall", on("minecraft:air", { isAir: true }))).toBe(true);
});

describe("hanging blocks pop off when what they hang on is gone", () => {
    const OPPOSITE: Record<string, string> = { north: "south", south: "north", east: "west", west: "east", up: "below", down: "above" };
    const change = (goes: string, face: string | undefined, gone: string, more = {}) => {
        const commands: string[] = [];
        const wall = { isAir: false, isLiquid: false }, air = { isAir: true, isLiquid: false };
        const side = (name: string) => () => (name === gone ? air : wall);
        const block = {
            x: 1, y: 2, z: 3, isAir: false, isWaterlogged: false, permutation: { getState: () => face }, type: "",
            ...Object.fromEntries(Object.values(OPPOSITE).map((name) => [name, side(name)])),
            setType(id: string) { this.type = id; }, ...more,
        };
        const dimension = { runCommand: (c: string) => { commands.push(c); block.isAir = true; } };
        components["decocraft:ornament"].onNeighborChanged({ block, dimension }, { params: { goes } });
        return { commands, block };
    };
    const POPPED = ["setblock 1 2 3 air destroy"];
    test("only when it's that block, whichever way they face", () => {
        for (const face of ["north", "south", "east", "west"])
            for (const gone of Object.values(OPPOSITE))
                expect(change("wall", face, gone).commands).toEqual(gone === OPPOSITE[face] ? POPPED : []);
        expect(change("wall_or_floor", "up", "below").commands).toEqual(POPPED);
        expect(change("wall_or_floor", "up", "south").commands).toEqual([]);
        expect(change("ceiling", undefined, "above").commands).toEqual(POPPED);
        expect(change("ceiling", undefined, "below").commands).toEqual([]);
    });
    test("and leave their water behind", () => {
        expect(change("wall", "north", "south", { isWaterlogged: true }).block.type).toBe("minecraft:water");
        expect(change("wall", "north", "south").block.type).toBe("");
    });
});

test("every block says where it goes", () => {
    for (const file of readdirSync("behaviour_pack/blocks", { recursive: true }) as string[]) {
        if (!file.endsWith(".json")) continue;
        const { components: c } = JSON.parse(readFileSync(`behaviour_pack/blocks/${file}`, "utf8"))["minecraft:block"];
        expect(["standing", "wall", "wall_or_floor", "ceiling", "planted"]).toContain(c["decocraft:ornament"].goes);
    }
});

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
            if (prop.kind === "cycle") expect([...states[prop.state]].sort()).toEqual([...prop.values].sort());
            if (prop.kind === "candlestick") {
                expect(states[prop.state]).toEqual(["empty", "candle", "dyed_candle"]);
                expect(states[prop.colour]).toEqual(COLOURS);
                expect(states[prop.lit]).toEqual([false, true]);
            }
            if (prop.kind === "slots") for (const s of prop.slots) expect(states[s.state]).toHaveLength(2);
        }
    });
    test("does the same for an item it doesn't use as for an empty hand", () => {
        let changed = 0;
        for (const id of Object.keys(PROPS)) {
            const states = blocks.get(id)!;
            // Every value of each of its states, with the others full
            const full = Object.fromEntries(Object.entries(states).map(([k, v]) => [k, v.at(-1)!]));
            for (const [name, values] of Object.entries(states)) for (const value of values) for (const sneaking of [false, true]) {
                const result = (item?: string) => {
                    const s = setup(id, { ...full, [name]: value });
                    const before = s.block.permutation;
                    s.player.isSneaking = sneaking;
                    s.player.hold(item, 5);
                    s.click();
                    if (item) expect([s.player.items[0]?.typeId, s.player.items[0]?.amount]).toEqual([item, 5]);
                    if (s.block.permutation !== before) changed++;
                    return [s.block.permutation.getAllStates(), s.player.items.slice(1).map((i) => i && [i.typeId, i.amount]), s.dimension.sounds];
                };
                const empty = result();
                for (const item of ["minecraft:dirt", "minecraft:apple", "minecraft:emerald", "minecraft:iron_pickaxe"]) expect(result(item)).toEqual(empty);
            }
        }
        expect(changed).toBeGreaterThan(100);
    });
    test("doesn't give anything back for an item it uses, but has no room for", () => {
        for (const [id, item, states] of [
            ["pillow", "decocraft:pillow", { "decocraft:count": 4 }], ["slippers", "minecraft:leather", { "decocraft:animal": "cow" }],
            ["dream_charm", "minecraft:feather", { "decocraft:feathers": true }], ["gingerbread_castle", "minecraft:cookie", { "decocraft:stage": 6 }],
        ] as const) {
            const s = setup(`decocraft:${id}`, states), before = s.block.permutation;
            s.player.hold(item, 3);
            s.click();
            expect([s.block.permutation, s.player.count(item)]).toEqual([before, 3]);
        }
    });
    test("counts holding the button down as one click", () => {
        const s = setup("decocraft:picture_book"), before = s.block.permutation;
        s.player.hold("minecraft:apple");
        const event = { block: s.block, player: s.player, itemStack: s.player.items[0], isFirstEvent: false, cancel: false };
        handlers.interact(event);
        expect([event.cancel, s.block.permutation]).toEqual([true, before]);
    });
});
