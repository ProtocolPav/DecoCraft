import type { Decorate, Prop } from "../kitchen/props";

const LITTLE_SPRUCE: Decorate = {
    kind: "decorate",
    parts: [
        { state: "decocraft:red_baubles", item: "minecraft:sweet_berries" },
        { state: "decocraft:gold_baubles", item: "minecraft:gold_nugget" },
        { state: "decocraft:lights", item: "minecraft:glow_berries" },
        { state: "decocraft:star", item: "minecraft:gold_ingot" },
    ],
    lights: { on: "decocraft:lights", lit: "decocraft:lit" },
};

/** Winter 2026: cosy at home. */
export const WINTER_2026: Record<string, Prop> = {
    "decocraft:snow_globe_2026": { kind: "shake", state: "decocraft:shaken", ticks: 100 },
    "decocraft:little_spruce": { ...LITTLE_SPRUCE, pot: "decocraft:potted_little_spruce" },
    "decocraft:potted_little_spruce": { ...LITTLE_SPRUCE, potted: "decocraft:little_spruce" },
    "decocraft:presents": { kind: "counter", state: "decocraft:count", min: 1, max: 4, item: "decocraft:presents", sound: "random.pop" },
    "decocraft:stocking": {
        kind: "holder",
        state: "decocraft:contents",
        contents: [{ value: "stuffed", item: "minecraft:cookie" }, { value: "coal", item: "minecraft:coal" }],
        dyes: { state: "decocraft:colour", colours: { "minecraft:red_dye": "red", "minecraft:green_dye": "green" } },
    },
    "decocraft:wreath": {
        kind: "decorate",
        parts: [
            { state: "decocraft:berries", item: "minecraft:sweet_berries" },
            { state: "decocraft:bow", item: "minecraft:red_wool" },
        ],
    },
    "decocraft:candle_wreath": {
        kind: "candles",
        spots: ["decocraft:candle_1", "decocraft:candle_2", "decocraft:candle_3", "decocraft:candle_4"],
        lit: "decocraft:lit",
        candles: { "minecraft:candle": "plain", "minecraft:red_candle": "red", "minecraft:white_candle": "white", "minecraft:green_candle": "green" },
        base: "decocraft:wreath",
    },
    "decocraft:gingerbread_castle": {
        kind: "build",
        state: "decocraft:stage",
        // The towers, the keep, icing, sweets, lit windows and the flag
        steps: ["minecraft:cookie", "minecraft:cookie", "minecraft:sugar", "minecraft:sweet_berries", "minecraft:glowstone_dust", "minecraft:stick"],
    },
    "decocraft:fairy_lights": { kind: "cycle", state: "decocraft:mode", values: ["warm", "coloured", "twinkle", "off"], sound: "random.click" },
};
