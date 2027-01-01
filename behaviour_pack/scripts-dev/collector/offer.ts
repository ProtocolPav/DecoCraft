/** The last day he takes old blocks, and the last day he takes Tokens, by the date on the computer that runs the world (in UTC). */
export const HAND_IN_UNTIL = "2027-02-01";
export const SPEND_UNTIL = "2027-08-01";

/** How many old blocks make a Token. Any of them count, mixed however you like. */
export const OLD_PER_TOKEN = 16;
export const TOKEN = "decocraft:token";

/** Minicraft's mini blocks (fmb) and mob heads (fmh) are entities, so what players carry is their spawn eggs. Its two traders are fmb too. */
export const isOld = (typeId: string) => /^fm[bh]:(?!(?:lumberjack|frosty)_)\w+_spawn_egg$/.test(typeId);
export const isToken = (typeId: string) => typeId === TOKEN;

const DAY = 24 * 60 * 60 * 1000;
const over = (day: string, now: number) => now >= Date.parse(`${day}T00:00:00Z`) + DAY;
export const canHandIn = (now = Date.now()) => !over(HAND_IN_UNTIL, now);
export const canSpend = (now = Date.now()) => !over(SPEND_UNTIL, now);

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** "2027-02-01" as "1 February 2027" */
export const spoken = (day: string) => `${+day.slice(8)} ${MONTHS[+day.slice(5, 7) - 1]} ${day.slice(0, 4)}`;

/** A last day with how long it still is, for his menu, and short enough for one line there: green while there's plenty of time, gold in the last two months and red in the last two weeks. */
export function deadline(day: string, now = Date.now()) {
    const left = Math.ceil((Date.parse(`${day}T00:00:00Z`) - now) / DAY);
    const colour = left > 60 ? "§a" : left > 14 ? "§6" : "§c";
    return `Until ${colour}${spoken(day).slice(0, -5)}§r (${left < 1 ? "today" : left === 1 ? "tomorrow" : `${left} days left`})`;
}
export const tokens = (amount: number) => `${amount} Token${amount === 1 ? "" : "s"}`;
