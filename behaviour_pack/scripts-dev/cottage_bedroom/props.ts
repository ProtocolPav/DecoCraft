import { copper } from "../ornaments/stages";
import type { Prop } from "../ornaments/kinds";
import { LULLABY } from "./lullaby";

/** Cottage Bedroom: the last ten minutes before you sleep. */
export const COTTAGE_BEDROOM: Record<string, Prop> = {
    "decocraft:quilt": { kind: "cycle", state: "decocraft:pattern", values: ["patchwork", "stripes", "stars", "flowers"], sound: "block.itemframe.add_item", joins: "decocraft:joined" },
    "decocraft:pillow": { kind: "counter", state: "decocraft:count", min: 1, max: 4, item: "decocraft:pillow" },
    "decocraft:counting_sheep": { kind: "counter", state: "decocraft:count", min: 1, max: 4, item: "decocraft:counting_sheep" },
    "decocraft:picture_book": { kind: "cycle", state: "decocraft:page", values: ["closed", "creeper", "dragon", "end"], sound: "item.book.page_turn" },
    "decocraft:chamberstick": { kind: "candlestick", state: "decocraft:holds", colour: "decocraft:colour", lit: "decocraft:lit" },
    ...copper("glow_squid_night_light", { kind: "cycle", state: "decocraft:mode", values: ["dim", "bright", "off"], sound: "random.click" }),
    "decocraft:midnight_snack": { kind: "counter", state: "decocraft:cookies", min: 0, max: 2, item: "minecraft:cookie" },
    "decocraft:allay_music_box": { kind: "tune", state: "decocraft:turn", steps: 8, tune: LULLABY },
    "decocraft:slippers": {
        kind: "holder",
        state: "decocraft:animal",
        contents: [{ value: "bunny", item: "minecraft:rabbit_hide" }, { value: "cow", item: "minecraft:leather" }],
    },
    "decocraft:dream_charm": {
        kind: "decorate",
        parts: [
            { state: "decocraft:feathers", item: "minecraft:feather" },
            { state: "decocraft:membrane", item: "minecraft:phantom_membrane" },
            { state: "decocraft:amethyst", item: "minecraft:amethyst_shard" },
        ],
    },
};
