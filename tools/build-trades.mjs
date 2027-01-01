// Turns the peddler's price lists in behaviour_pack/trading-dev into the trade tables Minecraft reads, one per set.
// Run it after changing a price: `bun run trades`. With --check it only reports files that are out of date (used by CI).
//
// Each slot shows one of its trades per visit, picked at random, or as many as its "pick" says:
//   sells    how many of which DecoCraft block or item, e.g. "2 mugs"
//   rarity   one of the RARITIES below, for the whole slot or for one trade. It decides the price, the stock and how likely it is
//            compared with the rest of its slot, so that the same kind of thing costs the same in every set
//   for      the material he wants on top, e.g. "4 clay_ball". Small things only cost emeralds, so they have none
// A bargain costs nothing else, and is one of these:
//   for, hard   two things he might crave, like ["32 bamboo", "1 cake"], and one that's hard to get, like "16 slime_ball", which gets
//               you double. Each of the three is a trade of its own, and as likely as the others
//   swap        how many of which DecoCraft block he takes back for it, e.g. "2 cuddly_bee"
//   for         a list of three without "hard", all for the same amount. Only for Winter 2026, until its trades are reworked
// What each of them is for is in docs/rules.md, "What the Peddler asks for".
import { mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { basename, dirname, join } from "node:path";

const SOURCE = "behaviour_pack/trading-dev";
const TABLES = "behaviour_pack/trading/decocraft";
const check = process.argv.includes("--check");

const RARITIES = {
    small: { price: "3-5 emerald", stock: 4, odds: 1 },
    common: { price: "5-8 emerald", stock: 3, odds: 5 },
    uncommon: { price: "8-12 emerald", stock: 2, odds: 3 },
    rare: { price: "14-18 emerald", stock: 1, odds: 2, special: true },
    very_rare: { price: "24-32 emerald", stock: 1, odds: 1, special: true },
    showpiece: { price: "6-8 diamond", stock: 2, odds: 4, special: true },
    rare_showpiece: { price: "14-18 diamond", stock: 1, odds: 1, special: true },
    bargain: { stock: 1, odds: 1 },
};

function item(text, namespace, where) {
    const [, min, max, id] = text.match(/^(\d+)(?:-(\d+))? ([a-z0-9_]+)$/) ?? [];
    if (!id) throw new Error(`${where}: "${text}" should look like "4 mugs" or "3-5 emerald"`);
    if (max && +max < +min) throw new Error(`${where}: "${text}" goes from high to low`);
    if (Math.max(min, max ?? 0) > 64) throw new Error(`${where}: "${text}" is more than one stack`);
    return { item: `${namespace}:${id}`, quantity: max ? { min: +min, max: +max } : +min };
}

const wanted = (text, where) =>
    Array.isArray(text) ? { choice: text.map((t) => item(t, "minecraft", where)) } : item(text, "minecraft", where);

const double = (text) => text.replace(/^\d+/, (n) => n * 2);

/** A bargain with something hard to get is three trades, so that one can pay double */
function bargains(trade, where) {
    if ("swap" in trade) {
        if (trade.for || trade.hard) throw new Error(`${where}: a swap only takes blocks back`);
        return [trade];
    }
    if (!Array.isArray(trade.for)) throw new Error(`${where}: a bargain has a list of things he craves`);
    if (trade.for.length !== (trade.hard ? 2 : 3)) throw new Error(`${where}: a bargain has three things he craves, with the hard one on its own`);
    if (!trade.hard) return [trade];
    return [...trade.for.map((f) => ({ sells: trade.sells, for: f })), { sells: double(trade.sells), for: trade.hard }];
}

const divisor = (a, b) => (b ? divisor(b, a % b) : a);

let stale = 0;
for (const file of readdirSync(SOURCE).filter((f) => f.endsWith(".json"))) {
    const set = basename(file, ".json");
    const { slots } = JSON.parse(readFileSync(join(SOURCE, file), "utf8"));
    const special = new Set();
    for (const slot of slots) {
        const { name, pick } = slot;
        if (slot.rarity === "bargain") slot.trades = slot.trades.flatMap((t) => bargains(t, `${file}, ${name}, "${t.sells}"`));
        const { trades } = slot;
        if (pick > trades.length) throw new Error(`${file}, ${name}: can't pick ${pick} out of ${trades.length}`);
        for (const trade of trades) {
            const where = `${file}, ${name}, "${trade.sells}"`;
            const rarity = trade.rarity ?? slot.rarity;
            if (!Object.hasOwn(RARITIES, rarity)) throw new Error(`${where}: the rarity has to be one of ${Object.keys(RARITIES).join(", ")}`);
            for (const own of ["price", "stock", "odds"]) if (own in trade || own in slot) throw new Error(`${where}: the ${own} comes from its rarity`);
            if (rarity === "small" ? trade.for : !trade.for && !trade.swap) throw new Error(`${where}: ${rarity === "small" ? "small things only cost emeralds" : `needs something he wants ("for")`}`);
            if (rarity !== "bargain" && (Array.isArray(trade.for) || trade.hard || trade.swap)) throw new Error(`${where}: only bargains have cravings and swaps`);
            Object.assign(trade, RARITIES[rarity]);
            if (trade.special) special.add(trade.sells.split(" ")[1]);
        }
        // Only how likely they are compared with each other matters, so a slot where all are the same lists each of them once
        const shared = trades.map((t) => t.odds).reduce(divisor);
        for (const trade of trades) trade.odds /= shared;
        // Likelier trades are listed twice, so he could pick the same one twice
        if (pick > 1 && trades.some((t) => t.odds > 1)) throw new Error(`${file}, ${name}: he can only pick ${pick} if they're all equally rare`);
    }
    for (const { trades } of slots) for (const { sells, price } of trades)
        if (!price && special.has(sells.split(" ")[1])) throw new Error(`${file}: "${sells}" is too rare for a bargain`);
    const groups = slots.map((slot) => ({
        num_to_select: slot.pick ?? 1,
        trades: slot.trades.flatMap((trade) => {
            const where = `${file}, ${slot.name}`;
            const row = {
                wants: [...(trade.for ? [wanted(trade.for, where)] : []), ...(trade.swap ? [item(trade.swap, "decocraft", where)] : []), ...(trade.price ? [item(trade.price, "minecraft", where)] : [])],
                gives: [item(trade.sells, "decocraft", where)],
                max_uses: trade.stock,
                trader_exp: 0,
                reward_exp: true,
            };
            // Trade tables have no weights, so likelier trades are simply listed more than once
            return Array.from({ length: trade.odds }, () => row);
        }),
    }));
    const path = join(TABLES, `${set}.json`);
    const text = JSON.stringify({ tiers: [{ total_exp_required: 0, groups }] }, null, "\t") + "\n";
    if (existsSync(path) && readFileSync(path, "utf8") === text) continue;
    stale++;
    if (check) { console.error(`  ✘  ${path} doesn't match its price list`); continue; }
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
    console.log(`  ✔  ${path}`);
}
if (check && stale) {
    console.error("\n❌  Run `bun run trades` and commit the result");
    process.exit(1);
}
console.log(check ? "✅  Trades are up to date" : `✅  ${stale} trade table(s) written`);
