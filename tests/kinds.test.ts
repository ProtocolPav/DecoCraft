// Kinds of ornament that no block on sale uses yet, tried out on made-up blocks
import { afterAll, expect, test } from "bun:test";
import type { Slots, Tune } from "../behaviour_pack/scripts-dev/ornaments/kinds";
import { blocks, setup, system, timers } from "./minecraft";

const { interact } = await import("../behaviour_pack/scripts-dev/ornaments/interact");
const RAIL = "test:peg_rail", BOX = "test:music_box";
blocks.set(RAIL, { left: [false, true], right: [false, true], "minecraft:block_face": ["up", "north", "south", "east", "west"] });
blocks.set(BOX, { turn: [0, 1, 2, 3] });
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

const box: Tune = { kind: "tune", state: "turn", steps: 4, notes: [0, 12, null, 24, 12, 0], ticks: 5, sound: "note.bell" };
const wind = (s: ReturnType<typeof setup>) => { system.currentTick += 10; interact(box, s.block as never, s.player as never); };
const tick = () => timers.splice(0).forEach((run) => run());

test("the music box turns with each note, and ends facing forwards", () => {
    const s = setup(BOX);
    wind(s);
    const turns = [s.block.permutation.getState("turn")];
    for (let i = 1; i < box.notes.length; i++) { tick(); turns.push(s.block.permutation.getState("turn")); }
    expect(turns).toEqual([1, 2, 3, 0, 1, 0]);
    expect(s.dimension.sounds).toHaveLength(5); // not on the rest
    tick();
    expect(timers).toHaveLength(0);
});

test("winding it up again waits for the tune to end", () => {
    const s = setup(BOX);
    wind(s); wind(s);
    expect([s.dimension.sounds.length, timers.length]).toEqual([1, 1]);
    for (const _ of box.notes) tick();
    wind(s);
    expect(s.dimension.sounds).toHaveLength(6);
    // Broken halfway: it stops, and another one in the same place works
    s.block.isValid = false;
    tick();
    const another = setup(BOX);
    wind(another);
    expect(another.dimension.sounds).toHaveLength(1);
    another.block.isValid = false;
    tick();
});
