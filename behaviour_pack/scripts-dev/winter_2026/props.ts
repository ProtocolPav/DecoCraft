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
};
