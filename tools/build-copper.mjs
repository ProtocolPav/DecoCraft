// Makes the oxidized and waxed versions of the copper blocks, each a block of its own like Minecraft's. A block is copper if it has
// the "decocraft:oxidizes" component, and it also has to be in COPPER in scripts-dev/ornaments/stages.ts. Run it after changing one of those: `bun run copper`. With --check it only reports files
// that are out of date (used by CI).
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

const BLOCKS = "behaviour_pack/blocks";
const STAGES = { "": "copper_block", exposed_: "exposed_copper", weathered_: "weathered_copper", oxidized_: "oxidized_copper" };
const check = process.argv.includes("--check");

/** The same block with another texture wherever it's copper. The materials keep their names, because the model uses those. */
const recoloured = (value, texture) => JSON.parse(JSON.stringify(value), (key, v) => key === "texture" && v === "copper_block" ? texture : v);

let stale = 0;
for (const file of readdirSync(BLOCKS, { recursive: true }).filter((f) => f.endsWith(".json") && basename(dirname(f)) !== "copper")) {
    const source = JSON.parse(readFileSync(join(BLOCKS, file), "utf8"));
    if (!source["minecraft:block"].components["decocraft:oxidizes"]) continue;
    const name = basename(file, ".json");
    for (const waxed of ["", "waxed_"]) for (const [stage, texture] of Object.entries(STAGES)) {
        if (!waxed && !stage) continue;
        const block = recoloured(source, texture);
        block["minecraft:block"].description.identifier = `decocraft:${waxed}${stage}${name}`;
        // These are as far as they go
        if (waxed || stage === "oxidized_") delete block["minecraft:block"].components["decocraft:oxidizes"];
        const path = join(BLOCKS, dirname(file), "copper", `${waxed}${stage}${name}.json`), text = JSON.stringify(block, null, "\t") + "\n";
        if (existsSync(path) && readFileSync(path, "utf8") === text) continue;
        stale++;
        if (check) console.error(`  ✘  ${path} is out of date`);
        else {
            mkdirSync(dirname(path), { recursive: true });
            writeFileSync(path, text);
            console.log(`  ✔  ${path}`);
        }
    }
}
if (check && stale) {
    console.error("Run `bun run copper`");
    process.exit(1);
}
console.log(check ? "✅  Copper blocks are up to date" : `✅  ${stale} file(s) written`);
