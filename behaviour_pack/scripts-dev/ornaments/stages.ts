import type { Prop } from "./kinds";

// Copper ornaments work like Minecraft's own copper: each stage is a block of its own, and so is each waxed one.
// tools/build-copper.mjs makes them all from the normal one. What they do is in copper.ts.

/** The ornaments made of copper, by the name of the normal one. */
export const COPPER = ["chamberstick", "glow_squid_night_light"];
export const STAGES = ["", "exposed_", "weathered_", "oxidized_"];
const VERSION = /^decocraft:(waxed_)?(exposed_|weathered_|oxidized_)?(\w+)$/;

export interface Copper { name: string; stage: number; waxed: boolean }

export const idOf = ({ name, stage, waxed }: Copper) => `decocraft:${waxed ? "waxed_" : ""}${STAGES[stage]}${name}`;

/** Which copper ornament this is, if it's one at all. */
export function copperOf(typeId: string): Copper | undefined {
    const [, waxed, stage = "", name] = typeId.match(VERSION) ?? [];
    return COPPER.includes(name) ? { name, stage: STAGES.indexOf(stage), waxed: !!waxed } : undefined;
}

/** Whether one copper block has turned into another version of itself, which isn't the same as breaking. */
export function turnedInto(before: string, now: string) {
    return before !== now && copperOf(before) !== undefined && copperOf(before)?.name === copperOf(now)?.name;
}

/** The same behaviour for every version of a copper block. */
export const copper = (name: string, prop: Prop): Record<string, Prop> =>
    Object.fromEntries([false, true].flatMap((waxed) => STAGES.map((_, stage) => [idOf({ name, stage, waxed }), prop])));
