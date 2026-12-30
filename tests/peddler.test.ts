import { beforeEach, describe, expect, spyOn, test } from "bun:test";
import { readFileSync } from "node:fs";
import { handlers, overworld, Player, properties, solid, world } from "./minecraft";

// Loaded after the stand-in for the game's API is in place
const { checkForVisit, CHANCES } = await import("../behaviour_pack/scripts-dev/peddler/visits");

const day = () => { for (let i = 0; i < 20; i++) checkForVisit(); };
const random = spyOn(Math, "random");

beforeEach(() => {
    properties.clear();
    overworld.players = [new Player(overworld as any)];
    overworld.peddlers = [];
    overworld.ground = () => solid();
    world.gameRules.doMobSpawning = true;
    random.mockReset().mockReturnValue(0.5);
});

describe("visits", () => {
    test("are decided once a day, and get likelier until he comes", () => {
        random.mockReturnValue(0.09); // only the third day's chance is high enough
        day(); day();
        expect(overworld.peddlers).toHaveLength(0);
        day();
        expect(overworld.peddlers).toHaveLength(1);
        expect(properties.get("decocraft:peddler_days")).toBe(0);
    });
    test("happen a little more often than the wandering trader's", () => {
        const average = (c: number[]) => { let days = 0, left = 1; for (let d = 0; d < 2000; d++) { days += left; left *= 1 - c[Math.min(d, 2)]; } return days; };
        const times = average([0.025, 0.05, 0.075]) / average(CHANCES);
        expect(times).toBeGreaterThan(1.2);
        expect(times).toBeLessThan(1.5);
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
        expect(overworld.peddlers).toEqual([{ id: "decocraft:peddler", at: { x: 12.5, y: 65, z: 0.5 } }]);
    });
    test("can be called up with /scriptevent", () => {
        handlers.command({ id: "decocraft:peddler", sourceEntity: overworld.players[0] });
        expect(overworld.peddlers).toHaveLength(1);
    });
});

test("he has five slots, and nothing costs more than two kinds of item", () => {
    const { groups } = JSON.parse(readFileSync("behaviour_pack/trading/decocraft/kitchen.json", "utf8")).tiers[0];
    expect(groups).toHaveLength(5);
    for (const g of groups) {
        expect(g.num_to_select).toBe(1);
        for (const t of g.trades) expect(t.wants.length).toBeLessThanOrEqual(2);
    }
    // Between them, the slots sell everything in the set
    const sold = new Set(groups.flatMap((g: any) => g.trades.map((t: any) => t.gives[0].item)));
    expect(sold.size).toBe(28);
});
