// Turns the Peddler's price lists in behaviour_pack/trading-dev into the trade tables Minecraft reads, one per set.
// Run it after changing a price: `bun run trades`. With --check it only reports files that are out of date (used by CI).
//
// A price list says what he sells, tools/prices.json says what that costs, and docs/rules.md, "What the Peddler asks for", explains both.
// The Collector's shop comes from the same lists: everything that has a number of Tokens in tools/prices.json.
// This also writes tools/price-list.schema.json, which editors use to suggest words and underline mistakes in a price list.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { MinecraftItemTypes } from "@minecraft/vanilla-data";

const LISTS = "behaviour_pack/trading-dev";
const TABLES = "behaviour_pack/trading/decocraft";
const PRICES = "tools/prices.json";
const SCHEMA = "tools/price-list.schema.json";
const SHOP = "behaviour_pack/scripts-dev/collector/shop.json";
const check = process.argv.includes("--check");

const json = (path) => JSON.parse(readFileSync(path, "utf8"));
const fail = (where, problem) => { throw new Error(`${where}: ${problem}`); };

// --- What can be bought and asked for
const ours = ["blocks", "items"]
    .flatMap((folder) => readdirSync(`behaviour_pack/${folder}`, { recursive: true }).map((f) => `behaviour_pack/${folder}/${f}`))
    .filter((f) => f.endsWith(".json"))
    .map((f) => Object.values(json(f)).find((v) => v.description).description.identifier.replace("decocraft:", ""))
    .filter((id) => id !== "token"); // only the Collector deals in those
const names = (ids) => [...new Set(ids)].sort().join("|");
const AMOUNT = "(?:[1-9]|[1-5][0-9]|6[0-4])";
const OURS = names(ours);
const MINECRAFTS = names(Object.values(MinecraftItemTypes).map((id) => id.replace("minecraft:", "")));
const SOLD = `^${AMOUNT} (?:${OURS})$`;
const WANTED = `^${AMOUNT} (?:${MINECRAFTS}|decocraft:(?:${OURS}))$`;

// --- What it costs
const prices = json(PRICES);

function money(text, where) {
    const [, min, max, id] = text.match(/^(\d+)-(\d+) (emerald|diamond)$/) ?? fail(where, `"${text}" should look like "3-5 emerald"`);
    if (+min > +max || +max > 64) fail(where, `"${text}" has to go from low to high, and up to 64`);
    return { item: `minecraft:${id}`, quantity: { min: +min, max: +max } };
}

function cost(type, rarity, where) {
    const { rarities } = prices[type];
    if (!rarities) return rarity ? fail(where, `a ${type} has no rarity`) : prices[type];
    return Object.hasOwn(rarities, rarity ?? "") ? rarities[rarity] : fail(where, `the rarity of a ${type} has to be one of ${Object.keys(rarities).join(", ")}`);
}

/** Showpieces, and everything he only has one of */
const tooRareForABargain = ({ price, stock }) => price && (stock === 1 || price.endsWith("diamond"));

// --- The trade tables
const only = (thing, words, where) => {
    for (const word of Object.keys(thing)) if (!words.includes(word)) fail(where, `"${word}" doesn't belong here, only ${words.join(", ")}`);
};
const stack = (text, namespace) => {
    const [amount, id] = text.split(" ");
    return { item: id.includes(":") ? id : `${namespace}:${id}`, quantity: +amount };
};
const divisor = (a, b) => (b ? divisor(b, a % b) : a);

function table(file) {
    const list = json(join(LISTS, file));
    only(list, ["$schema", "sections"], file);
    const rare = new Set();
    const bargains = [];
    const groups = list.sections.map((section, i) => {
        const { type, pick, trades } = section;
        const here = `${file}, section ${i + 1} (${type})`;
        only(section, ["type", "pick", "trades"], here);
        if (!Object.hasOwn(prices, type ?? "")) fail(here, `the type has to be one of ${Object.keys(prices).join(", ")}`);
        if (!(pick >= 1 && pick <= trades.length)) fail(here, `can't pick ${pick} out of ${trades.length}`);
        const rows = trades.map((trade, n) => {
            const where = `${here}, ${trade.item ? `"${trade.item}"` : `trade ${n + 1}`}`;
            only(trade, ["item", "for", "rarity"], where);
            if (!new RegExp(SOLD).test(trade.item)) fail(where, `should be an amount up to 64 and a DecoCraft block, like "2 pillow"`);
            if (prices[type].wants_item !== "for" in trade) fail(where, prices[type].wants_item ? `needs something he wants ("for")` : `a ${type} only costs ${prices[type].price}`);
            if (trade.for && !new RegExp(WANTED).test(trade.for)) fail(where, `"${trade.for}" should be an amount up to 64 and a Minecraft item, like "4 string", or a block of ours, like "2 decocraft:pillow"`);
            const { price, stock, weight = 1 } = cost(type, trade.rarity, where);
            const id = trade.item.split(" ")[1];
            if (!price) bargains.push([id, where]);
            if (tooRareForABargain({ price, stock })) rare.add(id);
            return {
                weight,
                row: {
                    // Money first, like in Minecraft's own trades: he only shows a thing to players who hold the first item of its price
                    wants: [...(price ? [money(price, `${PRICES}, ${type}`)] : []), ...(trade.for ? [stack(trade.for, "minecraft")] : [])],
                    gives: [stack(trade.item, "decocraft")],
                    max_uses: stock,
                    trader_exp: 0,
                    reward_exp: true,
                },
            };
        });
        // Trade tables have no weights, so likelier trades are listed more than once: as few times as it takes
        const shared = rows.map((r) => r.weight).reduce(divisor);
        if (pick > 1 && rows.some((r) => r.weight !== shared)) fail(here, `he can only pick ${pick} if they're all equally rare, or he could bring the same one twice`);
        return { num_to_select: pick, trades: rows.flatMap(({ weight, row }) => Array.from({ length: weight / shared }, () => row)) };
    });
    for (const [id, where] of bargains) if (rare.has(id)) fail(where, "is too rare for a bargain");
    return { tiers: [{ total_exp_required: 0, groups }] };
}

// --- The Collector's shop: every set, with what each thing costs in Tokens
function tokenShop(file) {
    return json(join(LISTS, file)).sections.flatMap(({ type, trades }) => trades.flatMap(({ item, rarity }) => {
        const { tokens } = cost(type, rarity, file);
        if (!tokens) return [];
        const [amount, id] = item.split(" ");
        return [{ item: `decocraft:${id}`, amount: +amount, tokens }];
    }));
}

// --- The schema
const costs = ({ price, stock, weight, tokens }) =>
    [price ?? "no money", `${stock} in stock`, ...(weight ? [`weight ${weight}`] : []), ...(tokens ? [`${tokens} Token${tokens === 1 ? "" : "s"}`] : [])].join(", ");
const schema = {
    $schema: "http://json-schema.org/draft-07/schema#",
    $comment: "Written by `bun run trades` from tools/prices.json and the packs. Don't change it by hand.",
    title: "What the Peddler sells from one set",
    description: "See docs/rules.md, What the Peddler asks for",
    type: "object",
    required: ["sections"],
    additionalProperties: false,
    properties: {
        $schema: { type: "string" },
        sections: { type: "array", description: "He brings something from each of them on every visit.", items: { $ref: "#/definitions/section" } },
    },
    definitions: {
        section: {
            type: "object",
            required: ["type", "pick", "trades"],
            additionalProperties: false,
            properties: {
                type: { enum: Object.keys(prices), description: "Which kind of thing it is, and so how you pay. They come from tools/prices.json." },
                pick: { type: "integer", minimum: 1, description: "How many of the trades he brings each visit. More than 1 only works if they're all equally rare." },
                trades: { type: "array", minItems: 1, description: "One of these for each trade he could bring." },
            },
            allOf: Object.entries(prices).map(([type, { wants_item, rarities, ...flat }]) => ({
                if: { required: ["type"], properties: { type: { const: type } } },
                then: {
                    properties: {
                        trades: {
                            items: {
                                type: "object",
                                required: ["item", ...(wants_item ? ["for"] : []), ...(rarities ? ["rarity"] : [])],
                                additionalProperties: false,
                                properties: {
                                    item: { $ref: "#/definitions/item" },
                                    ...(wants_item && { for: { $ref: "#/definitions/for" } }),
                                    ...(rarities && {
                                        rarity: {
                                            enum: Object.keys(rarities),
                                            description: `How rare it is, which decides what it costs. ${Object.entries(rarities).map(([r, c]) => `${r}: ${costs(c)}`).join(". ")}.`,
                                        },
                                    }),
                                },
                                ...(!rarities && { description: `Every ${type}: ${costs(flat)}.` }),
                            },
                        },
                    },
                },
            })),
        },
        item: { type: "string", pattern: SOLD, description: `What you get: an amount and a DecoCraft block, like "2 pillow".` },
        for: {
            type: "string",
            pattern: WANTED,
            description: `The one thing he wants, apart from emeralds or diamonds: an amount and a Minecraft item, like "4 string". For a block of ours, put decocraft: in front, like "2 decocraft:cuddly_bee".`,
        },
    },
};

// --- Write them, or only compare
const lists = readdirSync(LISTS).filter((f) => f.endsWith(".json")).sort();
const files = [[SCHEMA, schema], ...lists.map((f) => [join(TABLES, f), table(f)]),
    [SHOP, Object.fromEntries(lists.map((f) => [basename(f, ".json"), tokenShop(f)]))]];
let stale = 0;
for (const [path, content] of files) {
    const text = JSON.stringify(content, null, "\t") + "\n";
    if (existsSync(path) && readFileSync(path, "utf8") === text) continue;
    stale++;
    if (check) { console.error(`  ✘  ${path} is out of date`); continue; }
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
    console.log(`  ✔  ${path}`);
}
if (check && stale) {
    console.error("\n❌  Run `bun run trades` and commit the result");
    process.exit(1);
}
console.log(check ? "✅  Trades are up to date" : `✅  ${stale} file(s) written`);
