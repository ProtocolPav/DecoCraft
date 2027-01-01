/** The last day he takes old blocks, and the last day he takes Tokens, by the date on the computer that runs the world (in UTC). */
export const HAND_IN_UNTIL = "2027-03-31";
export const SPEND_UNTIL = "2027-04-30";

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
/** "2027-03-31" as "31 March" */
export const spoken = (day: string) => `${+day.slice(8)} ${MONTHS[+day.slice(5, 7) - 1]}`;
export const tokens = (amount: number) => `${amount} Token${amount === 1 ? "" : "s"}`;
