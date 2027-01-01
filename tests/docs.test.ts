// Keeps the block log in docs/ true: see docs/README.md
import { expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { CANDLES, LIGHTERS, type Prop } from "../behaviour_pack/scripts-dev/ornaments/kinds";
import { PROPS } from "../behaviour_pack/scripts-dev/props";

const pages = (readdirSync("docs/sets") as string[]).map((f) => [f, readFileSync(`docs/sets/${f}`, "utf8")] as const);
const sections = pages.flatMap(([, page]) => page.split(/^#{2,3} /m).slice(1));
const section = (id: string) => sections.find((s) => s.includes(`\`${id}\``));
const json = (path: string) => JSON.parse(readFileSync(path, "utf8"));
const files = (dir: string) => (readdirSync(dir, { recursive: true }) as string[]).filter((f) => f.endsWith(".json")).map((f) => `${dir}/${f}`);

/** Every item that does something when a block is clicked with it. */
function itemsFor(prop: Prop): string[] {
    switch (prop.kind) {
        case "counter": return [prop.item];
        case "holder": return [...prop.contents.map((c) => c.item), ...Object.keys(prop.dyes?.colours ?? {})];
        case "slots": return prop.item ? [prop.item] : [];
        case "decorate": return prop.parts.map((p) => p.item);
        case "build": return prop.steps;
        case "candlestick": return [...CANDLES, ...LIGHTERS];
        default: return [];
    }
}

test("every block is in the log, with all its states", () => {
    const missing: string[] = [];
    for (const file of files("behaviour_pack/blocks")) {
        const { identifier, states = {} } = json(file)["minecraft:block"].description;
        const text = section(identifier);
        if (!text) missing.push(identifier);
        else for (const state of Object.keys(states)) if (!text.includes(`\`${state.split(":")[1]}\``)) missing.push(`${identifier}: ${state}`);
    }
    expect(missing).toEqual([]);
});

test("every item that can be used on a block is in the log", () => {
    const missing: string[] = [];
    for (const [id, prop] of Object.entries(PROPS)) {
        const text = section(id)?.toLowerCase().replace(/\s+/g, " ") ?? "";
        for (const item of itemsFor(prop)) {
            const name = item.split(":")[1].replaceAll("_", " ");
            if (!text.includes(`\`${item}\``) && !text.includes(name)) missing.push(`${id}: ${item}`);
        }
    }
    expect(missing).toEqual([]);
});

test("every set's page is in the index, with the right number of blocks", () => {
    const index = readFileSync("docs/README.md", "utf8");
    for (const [file, page] of pages) {
        const row = index.split("\n").find((line) => line.includes(`(sets/${file})`));
        expect(row).toBeDefined();
        expect(Number(row!.split("|")[2])).toBe(page.match(/^### /gm)!.length);
    }
});
