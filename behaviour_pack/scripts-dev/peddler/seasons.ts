/** The sets he can bring. Each has an outfit, a price list and an event called decocraft:set_<name> in peddler.json. */
export const SETS = ["winter_2026", "cottage_bedroom"] as const;
export type SetName = (typeof SETS)[number];

/** The sets that are always on sale. Without any, he only comes in a season. */
export const PERMANENT: SetName[] = ["cottage_bedroom"];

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

/** What he brings on this visit, or undefined if nothing is on sale. */
export function pickSet(now = Date.now(), permanent = PERMANENT): SetName | undefined {
    const season = SEASONS.find(({ until }) => now < Date.parse(`${until}T00:00:00Z`) + DAY);
    if (season && (permanent.length === 0 || Math.random() < season.chance)) return season.set;
    return permanent[Math.floor(Math.random() * permanent.length)];
}
