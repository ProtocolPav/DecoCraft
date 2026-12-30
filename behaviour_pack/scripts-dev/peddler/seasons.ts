/** The sets he can bring. Each has an outfit, a price list and an event called decocraft:set_<name> in peddler.json. */
export const SETS = ["kitchen", "winter_2026"] as const;
export type SetName = (typeof SETS)[number];

interface Season {
    set: SetName;
    /** The last day it's on sale, by the date on the computer that runs the world (in UTC). */
    until: string;
    /** How many of his visits are with this set while it's on. */
    chance: number;
}

/** A season starts with the update that adds it here, and ends by itself. */
export const SEASONS: Season[] = [{ set: "winter_2026", until: "2027-02-28", chance: 2 / 3 }];

const DAY = 24 * 60 * 60 * 1000;

/** What he brings on this visit. */
export function pickSet(now = Date.now()): SetName {
    const season = SEASONS.find(({ until }) => now < Date.parse(`${until}T00:00:00Z`) + DAY);
    return season && Math.random() < season.chance ? season.set : "kitchen";
}
