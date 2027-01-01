import { beforeEach, describe, expect, spyOn, test } from "bun:test";
import { readFileSync } from "node:fs";
import { handlers, overworld, Player, properties, solid, timers, world } from "./minecraft";

// Loaded after the stand-in for the game's API is in place
const { pickSet, SEASONS, SETS } = await import("../behaviour_pack/scripts-dev/peddler/seasons");
const { checkForVisit, CHANCES } = await import("../behaviour_pack/scripts-dev/peddler/visits");

const day = () => { for (let i = 0; i < 20; i++) checkForVisit(); };
const random = spyOn(Math, "random");

beforeEach(() => {
    properties.clear();
    overworld.players = [new Player(overworld as any)];
    overworld.peddlers = [];
    overworld.sounds = [];
    overworld.unloaded.clear();
    overworld.elsewhere = [];
    timers.length = 0;
    overworld.ground = () => solid();
    world.gameRules.doMobSpawning = true;
    random.mockReset().mockReturnValue(0.5);
});

describe("visits", () => {
    const player = () => overworld.players[0];
    const status = () => { handlers.command({ id: "decocraft:peddler", message: "status", sourceEntity: player() }); return player().messages.at(-1)!; };
    /** Walks away from wherever he is. */
    const wander = (x = 1000) => { player().location = { x, y: 64, z: 0 }; };

    test("are decided once a day, and get likelier until he comes", () => {
        random.mockReturnValue(0.19); // only the third day's chance is high enough
        day(); day();
        expect(overworld.peddlers).toHaveLength(0);
        day();
        expect(overworld.peddlers).toHaveLength(1);
        expect(properties.get("decocraft:peddler_days")).toBe(0);
    });
    test("happen about every two hours of play", () => {
        let days = 0, left = 1;
        for (let d = 0; d < 2000; d++) { days += left; left *= 1 - CHANCES[Math.min(d, 2)]; }
        expect(days * 20 / 60).toBeCloseTo(2.1, 1);
    });
    test("are quiet, and 24 blocks away from a player", () => {
        for (const turn of [0, 0.25, 0.4, 0.7, 0.99]) {
            overworld.peddlers = [];
            properties.set("decocraft:peddler_due", true);
            random.mockReturnValue(turn);
            checkForVisit();
            const { x, z } = overworld.peddlers[0].at;
            expect(Math.abs(Math.hypot(x, z) - 24)).toBeLessThan(1.5);
        }
        expect([overworld.sounds, timers]).toEqual([[], []]);
    });
    test("stop when mob spawning is off or nobody's on", () => {
        random.mockReturnValue(0);
        world.gameRules.doMobSpawning = false;
        day();
        world.gameRules.doMobSpawning = true;
        overworld.players = [];
        day();
        expect(overworld.peddlers).toHaveLength(0);
    });
    test("are lost if nobody is in the Overworld when he'd come, and the chances start over", () => {
        random.mockReturnValue(0.99);
        day(); day();
        expect(status()).toContain("with a chance of 20%");
        overworld.elsewhere = overworld.players.splice(0);
        random.mockReturnValue(0);
        day();
        overworld.players = overworld.elsewhere.splice(0);
        expect(status()).toContain("in 20 minutes, with a chance of 5%");
        checkForVisit();
        expect(overworld.peddlers).toHaveLength(0);
        // An unlucky roll still makes the next one likelier, wherever everyone is
        overworld.elsewhere = overworld.players.splice(0);
        random.mockReturnValue(0.99);
        day();
        overworld.players = overworld.elsewhere.splice(0);
        expect(status()).toContain("with a chance of 10%");
    });
    test("replace the last one, but not while a player is close to him", () => {
        random.mockReturnValue(0);
        day();
        const [first] = overworld.peddlers;
        player().location = { x: 10, y: 65, z: 0 };
        day(); day();
        expect(overworld.peddlers).toEqual([first]);
        expect(status()).toContain("until nobody is within 24 blocks of the last one");
        // It wasn't lost: he comes as soon as the player has walked away
        wander();
        checkForVisit();
        expect(overworld.peddlers).toHaveLength(1);
        expect(overworld.peddlers[0]).not.toBe(first);
    });
    test("don't wait for one in chunks that aren't loaded, who leaves once someone has come back and gone", () => {
        random.mockReturnValue(0);
        day();
        const [first] = overworld.peddlers;
        wander();
        overworld.unloaded.add(first);
        day();
        expect(overworld.peddlers).toHaveLength(2);
        // Back to where he was left behind: you can still trade with him
        random.mockReturnValue(0.99);
        player().location = { x: 10, y: 65, z: 0 };
        overworld.unloaded.clear();
        checkForVisit();
        expect(overworld.peddlers).toContain(first);
        player().location = { x: 500, y: 65, z: 0 };
        checkForVisit();
        expect(overworld.peddlers).not.toContain(first);
        expect(overworld.peddlers).toHaveLength(1);
    });
    test("leave the ones alone that operators bring", () => {
        handlers.command({ id: "decocraft:peddler", message: "", sourceEntity: player() });
        const [brought] = overworld.peddlers;
        random.mockReturnValue(0);
        day(); // the player is right next to him, and still a visit comes
        expect(overworld.peddlers).toHaveLength(2);
        wander();
        day();
        expect(overworld.peddlers).toContain(brought);
        expect(status()).toContain("come 2 times by himself");
    });
    test("wait for a good spot: not water, leaves or an unloaded chunk", () => {
        random.mockReturnValue(0);
        for (const ground of [() => solid("minecraft:water", { isLiquid: true }), () => solid("minecraft:oak_leaves"), () => undefined, () => { throw new Error("unloaded"); }]) {
            overworld.ground = ground;
            day();
        }
        expect(overworld.peddlers).toHaveLength(0);
        overworld.ground = () => solid();
        checkForVisit();
        expect(overworld.peddlers).toMatchObject([{ typeId: "decocraft:peddler", at: { x: 24.5, y: 65, z: 0.5 } }]);
    });
    test("tell operators when the next one might be, or what's in the way", () => {
        expect(status()).toContain("in 20 minutes, with a chance of 5%");
        for (let i = 0; i < 8; i++) checkForVisit();
        expect(status()).toContain("in 12 minutes, with a chance of 5%");
        for (let i = 0; i < 12; i++) checkForVisit();
        day();
        expect(status()).toContain("in 20 minutes, with a chance of 20%");
        world.gameRules.doMobSpawning = false;
        expect(status()).toContain("doMobSpawning");
        world.gameRules.doMobSpawning = true;
        // Asking doesn't bring him or change anything
        expect(overworld.peddlers).toHaveLength(0);

        random.mockReturnValue(0);
        overworld.ground = () => undefined;
        day();
        expect(status()).toContain("looking for a good place");
    });
    test("are counted, with when and where the last one was", () => {
        expect(status()).toContain("He hasn't come by himself");
        random.mockReturnValue(0);
        day();
        random.mockReturnValue(0.99);
        expect(status()).toContain("He has come 1 time by himself. The last time was 0 minutes of play ago, at 24 65 0. Right now he's at 24 65 0.");
        checkForVisit();
        expect(status()).toContain("1 minute of play ago");
        overworld.peddlers = [];
        for (let i = 0; i < 89; i++) checkForVisit();
        expect(status()).toContain("1.5 hours of play ago, at 24 65 0.");
        expect(status()).not.toContain("Right now");
        // Time only counts while someone is playing
        const [someone] = overworld.players.splice(0);
        day();
        overworld.players = [someone];
        expect(status()).toContain("1.5 hours of play ago");
    });
    test("have him show what he'd give you for the item in your hand", () => {
        const { components } = JSON.parse(readFileSync("behaviour_pack/entities/peddler.json", "utf8"))["minecraft:entity"];
        expect(components["minecraft:behavior.trade_interest"]).toBeDefined();
        const { bones } = JSON.parse(readFileSync("resource_pack/models/entity/peddler.geo.json", "utf8"))["minecraft:geometry"][0];
        // Villagers have a "held_item" for this, but nothing showed up in it for him. Custom mobs use "rightItem"
        expect(bones.find((b: any) => b.name === "rightItem").parent).toBe("arms");
        expect(bones.find((b: any) => b.name === "held_item")).toBeUndefined();
    });
    test("bring one grown-up donkey on a lead, who leaves with him", () => {
        const { components } = JSON.parse(readFileSync("behaviour_pack/entities/peddler.json", "utf8"))["minecraft:entity"];
        expect(components["minecraft:spawn_entity"].entities).toMatchObject([{ spawn_entity: "minecraft:donkey", spawn_event: "minecraft:spawn_adult", num_to_spawn: 1, should_leash: true, single_use: true }]);
        expect(components["minecraft:despawn"].remove_child_entities).toBe(true);
        // He holds the lead in his hands. Minecraft measures this 24 pixels too high on a bone without a parent, so it's really at 16
        const { bones } = JSON.parse(readFileSync("resource_pack/models/entity/peddler.geo.json", "utf8"))["minecraft:geometry"][0];
        expect(bones.find((b: any) => b.name === "body").locators).toEqual({ lead_hold: [0, 40, -5] });
        // The scripts go by the same distance
        expect(JSON.stringify(components["minecraft:despawn"].filters)).toContain('"test":"distance_to_nearest_player","value":24');
    });
    test("can be called up with /scriptevent", () => {
        handlers.command({ id: "decocraft:peddler", message: "", sourceEntity: overworld.players[0] });
        expect(overworld.peddlers).toHaveLength(1);
        for (const set of SETS) handlers.command({ id: "decocraft:peddler", message: set, sourceEntity: overworld.players[0] });
        expect(overworld.peddlers.slice(1).map((p) => p.event)).toEqual(SETS.map((s) => `decocraft:set_${s}`));
    });
});

test("the snow globe is rare: one showpiece in five, and only one of it", () => {
    const { groups } = JSON.parse(readFileSync("behaviour_pack/trading/decocraft/winter_2026.json", "utf8")).tiers[0];
    const all = groups.flatMap((g: any) => g.trades.map((t: any) => ({ ...t, of: g.trades.length })));
    const globes = all.filter((t: any) => t.gives[0].item === "decocraft:snow_globe_2026");
    expect(globes).toHaveLength(1);
    expect([globes[0].of, globes[0].max_uses]).toEqual([5, 1]);
});

describe("seasons", () => {
    const at = (date: string) => Date.parse(date);
    test("it's the winter one on two visits out of three up to the end of February, and always Sleepy Time afterwards", () => {
        random.mockReturnValue(0.6);
        expect(pickSet(at("2027-02-28T23:59:59Z"))).toBe("winter_2026");
        expect(pickSet(at("2026-12-30T12:00:00Z"))).toBe("winter_2026");
        expect(pickSet(at("2027-03-01T00:00:00Z"))).toBe("sleepy_time");
        random.mockReturnValue(0.7);
        expect(pickSet(at("2026-12-30T12:00:00Z"))).toBe("sleepy_time");
        // With no permanent sets, seasons are all there is
        expect(pickSet(at("2026-12-30T12:00:00Z"), [])).toBe("winter_2026");
        expect(pickSet(at("2027-03-01T00:00:00Z"), [])).toBeUndefined();
    });
    test("every set has an event, prices and an outfit", () => {
        const { component_groups, events } = JSON.parse(readFileSync("behaviour_pack/entities/peddler.json", "utf8"))["minecraft:entity"];
        const outfits = JSON.parse(readFileSync("resource_pack/render_controllers/peddler.render_controllers.json", "utf8"))
            .render_controllers["controller.render.decocraft.peddler"].arrays.textures["Array.outfits"];
        for (const set of SETS) {
            const group = component_groups[`decocraft:set_${set}`];
            expect(events[`decocraft:set_${set}`].add.component_groups).toEqual([`decocraft:set_${set}`]);
            expect(group["minecraft:economy_trade_table"].table).toBe(`trading/decocraft/${set}.json`);
            expect(outfits[group["minecraft:variant"].value]).toBe(`Texture.${set}`);
        }
        for (const { until } of SEASONS) expect(Date.parse(until)).not.toBeNaN();
    });
});

test.each([["winter_2026", [1, 2, 1, 1], 7], ["sleepy_time", [1, 1, 1, 1, 1], 18]] as const)("the %s prices make sense", (set, picks, size) => {
    const { groups } = JSON.parse(readFileSync(`behaviour_pack/trading/decocraft/${set}.json`, "utf8")).tiers[0];
    expect(groups.map((g: any) => g.num_to_select)).toEqual([...picks]);
    expect(picks.reduce((a, b) => a + b, 0)).toBe(5);
    // The game has room for two kinds of item
    for (const g of groups) for (const t of g.trades) expect(t.wants.length).toBeLessThanOrEqual(2);
    // He only shows a thing to players who hold the first item of its price, so money comes first
    for (const g of groups.slice(0, -1)) for (const t of g.trades) expect(t.wants[0].item).toMatch(/^minecraft:(emerald|diamond)$/);
    // Between them, the slots sell everything in the set
    expect(new Set(groups.flatMap((g: any) => g.trades.map((t: any) => t.gives[0].item))).size).toBe(size);
});

test("the Cuddly Toys get rarer and dearer, and the Cheeky Bugger is the rarest showpiece", () => {
    const { groups } = JSON.parse(readFileSync("behaviour_pack/trading/decocraft/sleepy_time.json", "utf8")).tiers[0];
    const times = (slot: number, id: string) => groups[slot].trades.filter((t: any) => t.gives[0].item === `decocraft:${id}`);
    const toys = ["bee", "creeper", "panda", "fox", "axolotl", "warden"].map((t) => times(2, `cuddly_${t}`));
    expect(toys.map((t) => t.length)).toEqual([5, 5, 3, 3, 2, 1]);
    expect(toys.map((t) => t[0].wants[0].quantity.min)).toEqual([5, 5, 8, 8, 14, 24]);
    expect([times(3, "cuddly_cheeky_bugger").length, groups[3].trades.length]).toEqual([1, 9]);
    expect(times(3, "cuddly_cheeky_bugger")[0].wants).toEqual([{ item: "minecraft:diamond", quantity: { min: 14, max: 18 } }, { item: "minecraft:tnt", quantity: 4 }]);
});

test.each(["winter_2026", "sleepy_time"])("every section of %s has its own way of paying", (set) => {
    const { groups } = JSON.parse(readFileSync(`behaviour_pack/trading/decocraft/${set}.json`, "utf8")).tiers[0];
    const money = (t: any) => t.wants.map((w: any) => w.item).filter((i: string) => /:(emerald|diamond)$/.test(i));
    for (const t of groups[0].trades) expect([t.wants.length, money(t)]).toEqual([1, ["minecraft:emerald"]]);
    for (const g of groups.slice(1, -2)) for (const t of g.trades) expect([t.wants.length, money(t)]).toEqual([2, ["minecraft:emerald"]]);
    for (const t of groups.at(-2).trades) expect([t.wants.length, money(t)]).toEqual([2, ["minecraft:diamond"]]);
    for (const t of groups.at(-1).trades) expect([t.wants.length, money(t), t.max_uses]).toEqual([1, [], 1]);
});

test("Sleepy Time has 20 bargains, something hard to get pays double, and toys can be swapped", () => {
    const { trades } = JSON.parse(readFileSync("behaviour_pack/trading/decocraft/sleepy_time.json", "utf8")).tiers[0].groups.at(-1);
    const all = trades.map(({ wants: [w], gives: [g] }: any) => `${w.quantity} ${w.item} -> ${g.quantity} ${g.item}`.replaceAll(/minecraft:|decocraft:/g, ""));
    expect(all).toHaveLength(20);
    expect(new Set(all).size).toBe(20);
    expect(all.slice(0, 3)).toEqual(["32 feather -> 8 pillow", "8 hay_block -> 8 pillow", "4 phantom_membrane -> 16 pillow"]);
    expect(all.slice(-5)).toEqual(["32 bamboo -> 2 cuddly_panda", "1 cake -> 2 cuddly_panda", "16 slime_ball -> 4 cuddly_panda", "2 cuddly_bee -> 1 cuddly_fox", "2 cuddly_creeper -> 1 cuddly_panda"]);
});

test("the price table in the rules matches tools/prices.json", () => {
    const rules = readFileSync("docs/rules.md", "utf8");
    const table = rules.slice(rules.indexOf("### Prices"), rules.indexOf("### Bargains")).split("\n")
        .filter((l) => l.startsWith("|") && l.includes("`")).slice(1)
        .map((l) => l.replaceAll("`", "").split("|").slice(1, -1).map((c) => c.trim()));
    const prices = JSON.parse(readFileSync("tools/prices.json", "utf8"));
    const row = (type: string, rarity: string, c: any) => [type, rarity, c.price ? `${c.price}s` : "nothing", `${c.stock}`, `${c.weight ?? ""}`, `${c.tokens ?? ""}`];
    expect(table).toEqual(Object.entries<any>(prices).flatMap(([type, p]) =>
        p.rarities ? Object.entries(p.rarities).map(([r, c], i) => row(i ? "" : type, r, c)) : [row(type, "", p)]));
});

test("bargains pay four times the usual amount, or twice for a toy, and double for something hard to get", () => {
    const wanted: string[] = [];
    for (const [set, blocks] of [["winter_2026", 5], ["sleepy_time", 6]] as const) {
        const { groups } = JSON.parse(readFileSync(`behaviour_pack/trading/decocraft/${set}.json`, "utf8")).tiers[0];
        const usual = (id: string) => groups.slice(0, -1).flatMap((g: any) => g.trades).find((t: any) => t.gives[0].item === id).gives[0].quantity;
        const pays: Record<string, number[]> = {};
        for (const { wants: [w], gives: [g] } of groups.at(-1).trades) {
            if (w.item.startsWith("decocraft:")) continue; // a swap
            (pays[g.item] ??= []).push(g.quantity);
            wanted.push(w.item);
        }
        expect(Object.keys(pays)).toHaveLength(blocks);
        for (const [id, amounts] of Object.entries(pays)) {
            const n = usual(id) * (id.includes("cuddly") ? 2 : 4);
            expect([id, amounts]).toEqual([id, [n, n, n * 2]]);
        }
    }
    // Nobody can keep one chest of things for every set
    expect(new Set(wanted).size).toBe(wanted.length);
});
