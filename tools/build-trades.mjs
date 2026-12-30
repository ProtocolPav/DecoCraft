// Turns the peddler's price lists in behaviour_pack/trading-dev into the trade tables Minecraft reads, one per set.
// Run it after changing a price: `bun run trades`. With --check it only reports files that are out of date (used by CI).
//
// Each slot shows one of its trades per visit, picked at random, or as many as its "pick" says:
//   sells   how many of which DecoCraft block or item, e.g. "2 mugs"
//   for     the material he wants, e.g. "4 clay_ball", or "4-6 clay_ball" to have him pick a number each visit.
//           A list like ["1 cake", "16 slime_ball"] has him crave one of them each visit, all equally likely
//   price   what it costs on top, for the whole slot or for one trade
//   stock   how often it can be bought per visit, for the whole slot or for one trade
//   odds    how likely it is compared with the rest of its slot (1 if left out)
import { mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { basename, dirname, join } from "node:path";

const SOURCE = "behaviour_pack/trading-dev";
const TABLES = "behaviour_pack/trading/decocraft";
const check = process.argv.includes("--check");

function item(text, namespace, where) {
    const [, min, max, id] = text.match(/^(\d+)(?:-(\d+))? ([a-z0-9_]+)$/) ?? [];
    if (!id) throw new Error(`${where}: "${text}" should look like "4 mugs" or "3-5 emerald"`);
    if (max && +max < +min) throw new Error(`${where}: "${text}" goes from high to low`);
    if (Math.max(min, max ?? 0) > 64) throw new Error(`${where}: "${text}" is more than one stack`);
    return { item: `${namespace}:${id}`, quantity: max ? { min: +min, max: +max } : +min };
}

const wanted = (text, where) =>
    Array.isArray(text) ? { choice: text.map((t) => item(t, "minecraft", where)) } : item(text, "minecraft", where);

let stale = 0;
for (const file of readdirSync(SOURCE).filter((f) => f.endsWith(".json"))) {
    const set = basename(file, ".json");
    const { slots } = JSON.parse(readFileSync(join(SOURCE, file), "utf8"));
    for (const { name, pick, trades } of slots) {
        if (pick > trades.length) throw new Error(`${file}, ${name}: can't pick ${pick} out of ${trades.length}`);
        // Likelier trades are listed twice, so he could pick the same one twice
        if (pick > 1 && trades.some((t) => t.odds > 1)) throw new Error(`${file}, ${name}: "pick" and "odds" don't go together`);
    }
    const groups = slots.map((slot) => ({
        num_to_select: slot.pick ?? 1,
        trades: slot.trades.flatMap((trade) => {
            const where = `${file}, ${slot.name}`;
            const price = trade.price ?? slot.price;
            const row = {
                wants: [wanted(trade.for, where), ...(price ? [item(price, "minecraft", where)] : [])],
                gives: [item(trade.sells, "decocraft", where)],
                max_uses: trade.stock ?? slot.stock,
                trader_exp: 0,
                reward_exp: true,
            };
            if (!(row.max_uses > 0)) throw new Error(`${where}: "${trade.sells}" needs a stock`);
            // Trade tables have no weights, so likelier trades are simply listed more than once
            return Array.from({ length: trade.odds ?? 1 }, () => row);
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
