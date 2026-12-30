import { copper } from "../ornaments/stages";
import type { Prop } from "../ornaments/kinds";
import { LULLABY } from "./lullaby";

/** Cottage Bedroom: the last ten minutes before you sleep. */
export const COTTAGE_BEDROOM: Record<string, Prop> = {
    ...copper("chamberstick", { kind: "candlestick", state: "decocraft:holds", colour: "decocraft:colour", lit: "decocraft:lit" }),
    ...copper("glow_squid_night_light", { kind: "cycle", state: "decocraft:mode", values: ["dim", "bright", "off"], sound: "random.click" }),
    "decocraft:allay_music_box": { kind: "tune", state: "decocraft:turn", steps: 8, tune: LULLABY },
};
