/** The sets he can bring. Each has an outfit, a price list and an event called decocraft:set_<name> in peddler.json. */
export const SETS = ["winter_2026", "sleepy_time"] as const;
export type SetName = (typeof SETS)[number];

/** The sets that are always on sale. Without any, he only comes in a season. */
export const PERMANENT: SetName[] = ["sleepy_time"];

interface Season {
    set: SetName;
    /** The last day it's on sale, by the date on the computer that runs the world (in UTC). */
    until: string;
    /** How many of his visits are with this set while it's on. All of them if there's no permanent set to take turns with. */
    chance: number;
}

/** A season starts with the update that adds it here, and ends by itself. */
export const SEASONS: Season[] = [{ set: "winter_2026", until: "2027-02-28", chance: 2 / 3 }];

const DAY = 24 * 60 * 60 * 1000;

const running = ({ until }: Season, now: number) => now < Date.parse(`${until}T00:00:00Z`) + DAY;

/** Everything that's on sale right now, newest set first. */
export const setsOnSale = (now = Date.now()) =>
    SETS.filter((set) => PERMANENT.includes(set) || SEASONS.some((s) => s.set === set && running(s, now))).reverse();

/** The last day a set is on sale, or undefined if it always is. */
export const lastDay = (set: SetName) => PERMANENT.includes(set) ? undefined : SEASONS.find((s) => s.set === set)?.until;

/** What he brings on this visit, or undefined if nothing is on sale. */
export function pickSet(now = Date.now(), permanent = PERMANENT): SetName | undefined {
    const season = SEASONS.find((s) => running(s, now));
    if (season && (permanent.length === 0 || Math.random() < season.chance)) return season.set;
    return permanent[Math.floor(Math.random() * permanent.length)];
}
