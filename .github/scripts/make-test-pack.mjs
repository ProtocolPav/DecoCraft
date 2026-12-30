// Turns the packs into a separate test version of a drop: `make-test-pack.mjs winter-2026 12` for build 12.
// It gets its own name and pack IDs, so Minecraft installs it next to the released DecoCraft and doesn't replace it.
// The IDs only depend on the drop's name, so each build updates the one before it. The committed manifests stay as they are.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const [drop, build] = process.argv.slice(2);
if (!/^[a-z0-9-]+$/.test(drop ?? "") || !/^\d+$/.test(build ?? "")) throw new Error("usage: make-test-pack.mjs <drop> <build number>");

function testId(id) {
    const hex = createHash("sha256").update(`${id} ${drop}`).digest("hex");
    return [hex.slice(0, 8), hex.slice(8, 12), `5${hex.slice(13, 16)}`, `8${hex.slice(17, 20)}`, hex.slice(20, 32)].join("-");
}

for (const pack of ["behaviour_pack", "resource_pack"]) {
    const path = `${pack}/manifest.json`;
    const manifest = JSON.parse(readFileSync(path, "utf8"));
    manifest.header.name = manifest.header.name.replace("DecoCraft", `DecoCraft TEST ${drop}`);
    manifest.header.description = `Test build ${build} of ${drop}. Use it in a test world, without the normal DecoCraft`;
    for (const part of [manifest.header, ...manifest.modules, ...(manifest.dependencies ?? []).filter((d) => d.uuid)]) {
        part.uuid = testId(part.uuid);
        part.version = `0.0.${build}`;
    }
    writeFileSync(path, JSON.stringify(manifest, null, "\t") + "\n");
}
