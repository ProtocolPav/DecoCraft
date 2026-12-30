// Kinds of ornament that no block on sale uses yet, tried out on made-up blocks
import { afterAll, expect, test } from "bun:test";
import type { Slots, Tune } from "../behaviour_pack/scripts-dev/ornaments/kinds";
import { blocks, setup, system, timers } from "./minecraft";

const { interact } = await import("../behaviour_pack/scripts-dev/ornaments/interact");
const { compose } = await import("../behaviour_pack/scripts-dev/ornaments/score");
const RAIL = "test:peg_rail", BOX = "test:music_box";
blocks.set(RAIL, { left: [false, true], right: [false, true], "minecraft:block_face": ["up", "north", "south", "east", "west"] });
blocks.set(BOX, { turn: [0, 1, 2] });
afterAll(() => { blocks.delete(RAIL); blocks.delete(BOX); });

test("on a wall, the peg you click is the one that changes, whichever way it faces", () => {
    const rail: Slots = { kind: "slots", slots: [{ state: "left", x: -5 }, { state: "right", x: 5 }] };
    // The right peg (model +x), seen from each direction
    const right = { north: { x: 0.8, z: 0.9 }, south: { x: 0.2, z: 0.1 }, west: { x: 0.9, z: 0.2 }, east: { x: 0.1, z: 0.8 } };
    for (const [face, { x, z }] of Object.entries(right)) {
        const s = setup(RAIL, { "minecraft:block_face": face });
        system.currentTick += 10;
        interact(rail, s.block as never, s.player as never, { x, y: 0.5, z });
        expect([face, s.block.permutation.getState("left"), s.block.permutation.getState("right")]).toEqual([face, false, true]);
    }
});

// Two bars of two beats, with a rest, a chord and an upbeat in between
const tune = compose({ bar: 4, beat: 2, ticks: 5, slower: [[6, 9]], voices: [
    { sound: "note.bell", volume: 1, bars: "C5:2 - C6 | C7:4" },
    { sound: "note.harp", volume: 0.5, bars: "C3+G3:4 | C3/E3:4" },
] });
const box: Tune = { kind: "tune", state: "turn", steps: 3, tune };
const wind = (s: ReturnType<typeof setup>) => { system.currentTick += 10; interact(box, s.block as never, s.player as never); };
const tick = () => timers.splice(0).forEach((run) => run());

test("written music becomes note block sounds", () => {
    const start = [0]; for (const { wait } of tune) start.push(start.at(-1)! + wait);
    expect(start).toEqual([0, 10, 15, 20, 22, 30, 48]); // the last beat is slower
    expect(tune.map((m) => m.turns)).toEqual([true, true, false, true, false, true]);
    expect(tune[0].notes).toEqual([
        { sound: "note.bell", pitch: 0.5, volume: 1 }, { sound: "note.harp", pitch: 0.5, volume: 0.5 },
        { sound: "note.harp", pitch: 2 ** (-5 / 12), volume: 0.5 },
    ]);
    expect(tune[2].notes).toEqual([{ sound: "note.bell", pitch: 1, volume: 0.85 }]);
    expect(tune[3].notes[0].pitch).toBe(2);
    const voice = (bars: string) => () => compose({ bar: 4, beat: 2, ticks: 5, voices: [{ sound: "note.bell", volume: 1, bars }] });
    expect(voice("C5:3 |")).toThrow("bar 1 doesn't add up");
    expect(voice("C4:4")).toThrow("can't play C4");
});

test("the music box turns with each beat, and ends facing forwards", () => {
    const s = setup(BOX);
    wind(s);
    const turns = [s.block.permutation.getState("turn")];
    for (const _ of tune) { tick(); turns.push(s.block.permutation.getState("turn")); }
    expect(turns).toEqual([0, 1, 1, 2, 2, 0, 0]);
    expect(s.dimension.sounds).toHaveLength(7);
    expect(timers).toHaveLength(0);
});

test("winding it up again waits for the tune to end", () => {
    const s = setup(BOX);
    wind(s); wind(s);
    expect([s.dimension.sounds.length, timers.length]).toEqual([3, 1]);
    for (const _ of tune) tick();
    wind(s);
    expect(s.dimension.sounds).toHaveLength(10);
    // Broken halfway: it stops, and another one in the same place works
    s.block.isValid = false;
    tick();
    const another = setup(BOX);
    wind(another);
    expect(another.dimension.sounds).toHaveLength(3);
    another.block.isValid = false;
    tick();
});
