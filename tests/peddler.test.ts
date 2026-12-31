import { beforeEach, describe, expect, spyOn, test } from "bun:test";
import { readFileSync } from "node:fs";
import { handlers, overworld, Player, properties, solid, timers, world } from "./minecraft";

// Loaded after the stand-in for the game's API is in place
const { pickSet, SEASONS, SETS } = await import("../behaviour_pack/scripts-dev/peddler/seasons");
const { checkForVisit, chance } = await import("../behaviour_pack/scripts-dev/peddler/visits");

const day = () => { for (let i = 0; i < 20; i++) checkForVisit(); };
const random = spyOn(Math, "random");

beforeEach(() => {
    properties.clear();
    overworld.players = [new Player(overworld as any)];
    overworld.peddlers = [];
    overworld.sounds = [];
    timers.length = 0;
    overworld.ground = () => solid();
    world.gameRules.doMobSpawning = true;
    random.mockReset().mockReturnValue(0.5);
});

describe("visits", () => {
    test("are decided once a day, and get likelier until he comes", () => {
        random.mockReturnValue(0.25); // only the third day's chance is high enough
        day(); day();
        expect(overworld.peddlers).toHaveLength(0);
        day();
        expect(overworld.peddlers).toHaveLength(1);
        expect(properties.get("decocraft:peddler_days")).toBe(0);
    });
    test("come after three or four days on average, and always by the tenth", () => {
        let average = 0, left = 1;
        for (let d = 0; d < 10; d++) { average += left; left *= 1 - chance(d); }
        expect(average).toBeCloseTo(3.66, 1);
        expect(left).toBe(0);

        random.mockReturnValue(0.999);
        for (let d = 0; d < 9; d++) day();
        expect(overworld.peddlers).toHaveLength(0);
        day();
        expect(overworld.peddlers).toHaveLength(1);
    });
    test("start with two rings of a bell", () => {
        random.mockReturnValue(0);
        day();
        timers.forEach((run) => run());
        expect(overworld.sounds).toEqual(["block.bell.hit", "block.bell.hit"]);
    });
    test("don't overlap, and stop when mob spawning is off or nobody's on", () => {
        random.mockReturnValue(0);
        day(); day(); day();
        expect(overworld.peddlers).toHaveLength(1);
        overworld.peddlers = [];
        world.gameRules.doMobSpawning = false;
        day();
        world.gameRules.doMobSpawning = true;
        overworld.players = [];
        day();
        expect(overworld.peddlers).toHaveLength(0);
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
        expect(overworld.peddlers).toMatchObject([{ id: "decocraft:peddler", at: { x: 12.5, y: 65, z: 0.5 } }]);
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
    test("it's always the winter one up to the end of February, and nothing afterwards", () => {
        random.mockReturnValue(0.99);
        expect(pickSet(at("2027-02-28T23:59:59Z"))).toBe("winter_2026");
        expect(pickSet(at("2026-12-30T12:00:00Z"))).toBe("winter_2026");
        expect(pickSet(at("2027-03-01T00:00:00Z"))).toBeUndefined();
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

test.each([["winter_2026", [1, 2, 1, 1], 7]] as const)("the %s prices make sense", (set, picks, size) => {
    const { groups } = JSON.parse(readFileSync(`behaviour_pack/trading/decocraft/${set}.json`, "utf8")).tiers[0];
    expect(groups.map((g: any) => g.num_to_select)).toEqual([...picks]);
    expect(picks.reduce((a, b) => a + b, 0)).toBe(5);
    // The game has room for two kinds of item
    for (const g of groups) for (const t of g.trades) expect(t.wants.length).toBeLessThanOrEqual(2);
    // Between them, the slots sell everything in the set
    expect(new Set(groups.flatMap((g: any) => g.trades.map((t: any) => t.gives[0].item))).size).toBe(size);
});
