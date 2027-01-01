import { Block, Player, system, Vector3 } from "@minecraft/server";
import { getState, withState } from "../utils/states";
import { giveBack, heldItem, useHeld } from "../utils/inventory";
import { Build, Counter, Cycle, Decorate, EMPTY, Holder, Prop, Shake, Slots, Tune, uses } from "./kinds";
import { candlestick } from "./candles";
import { waxOrScrape } from "./copper";
import { changeAll, joining } from "./joins";
import { nearestSlots } from "./slots";

const ADD = "block.itemframe.add_item";
const TAKE = "block.itemframe.remove_item";

export const play = (block: Block, sound: string, pitch = 1, volume = 1) =>
    block.dimension.playSound(sound, block.center(), { pitch, volume });

const set = (block: Block, state: string, value: string | number | boolean) =>
    block.setPermutation(withState(block.permutation, state, value));

// Holding the button down repeats the click, which would make lids flap open and closed
const COOLDOWN = 4;
const lastClick = new Map<string, number>();

function tooSoon(player: Player) {
    const now = system.currentTick;
    const last = lastClick.get(player.id);
    if (last !== undefined && now - last < COOLDOWN) return true;
    lastClick.set(player.id, now);
    return false;
}

/** They put water in a block or take it out, which the game does by itself. */
const WATER = /^minecraft:((water|cod|salmon|pufferfish|tropical_fish|axolotl|tadpole)_)?bucket$/;
export const isForWater = (prop: Prop, item: string) => WATER.test(item) && !uses(prop, item);

export function interact(prop: Prop, block: Block, player: Player, at?: Vector3) {
    if (tooSoon(player)) return;
    const item = heldItem(player)?.typeId;
    if (item && (isForWater(prop, item) || waxOrScrape(block, player, item))) return;
    // Something the block doesn't use is the same as an empty hand, so you don't have to put it away first
    const held = item && uses(prop, item) ? item : undefined;
    switch (prop.kind) {
        case "counter": return counter(prop, block, player, held);
        case "holder": return holder(prop, block, player, held);
        case "cycle": return cycle(prop, block, player, held);
        case "slots": return slots(prop, block, player, held, at);
        case "decorate": return decorate(prop, block, player, held);
        case "build": return build(prop, block, player, held);
        case "shake": return shake(prop, block, held);
        case "tune": return tune(prop, block, held);
        case "candlestick": return candlestick(prop, block, player, held);
    }
}

function counter(prop: Counter, block: Block, player: Player, held?: string) {
    const count = getState<number>(block.permutation, prop.state) ?? prop.min;
    if (held === prop.item && count < prop.max) {
        useHeld(player);
        set(block, prop.state, count + 1);
        play(block, prop.sound ?? ADD);
    } else if (!held && count > prop.min) {
        set(block, prop.state, count - 1);
        giveBack(player, prop.item);
        play(block, TAKE);
    }
}

function holder(prop: Holder, block: Block, player: Player, held?: string) {
    const now = getState<string>(block.permutation, prop.state) ?? EMPTY;
    const inside = prop.contents.find((c) => c.value === now);
    const colour = held && prop.dyes?.colours[held];
    if (prop.dyes && colour) {
        if (getState<string>(block.permutation, prop.dyes.state) === colour) return;
        useHeld(player);
        set(block, prop.dyes.state, colour);
        return play(block, "sign.dye.use");
    }
    const closed = prop.lid ? getState<boolean>(block.permutation, prop.lid) === true : false;

    if (!held) {
        if (prop.lid && !player.isSneaking) {
            set(block, prop.lid, !closed);
            return play(block, closed ? "block.barrel.open" : "block.barrel.close", 1.4);
        }
        // Stew needs a bowl to come out, but water can just be poured away
        if (closed || !inside || (inside.leaves && inside.value !== "water")) return;
        set(block, prop.state, EMPTY);
        if (inside.leaves) return play(block, "bucket.empty_water");
        giveBack(player, inside.item);
        return play(block, TAKE);
    }
    if (closed) return;

    // Scoop it back out with its own container
    if (inside?.leaves === held) {
        useHeld(player, inside.item);
        set(block, prop.state, EMPTY);
        return play(block, inside.value === "water" ? "bucket.fill_water" : TAKE);
    }

    const added = prop.contents.find((c) => c.item === held);
    if (!added || added === inside || (inside && prop.spills)) return;
    useHeld(player, added.leaves);
    if (inside) giveBack(player, inside.item);
    set(block, prop.state, added.value);
    play(block, added.value === "water" ? "bucket.empty_water" : prop.sound ?? ADD);
}

function cycle(prop: Cycle, block: Block, player: Player, held?: string) {
    if (held) return;
    const now = prop.values.indexOf(getState(block.permutation, prop.state)!);
    const next = prop.values[(now + 1) % prop.values.length];
    const big = joining(block.typeId);
    if (big) changeAll(big, block, next, player.isSneaking);
    else set(block, prop.state, next);
    if (prop.state === "decocraft:lit") play(block, next ? "fire.ignite" : "random.fizz", 1.2);
    else play(block, prop.sound ?? "random.pop");
}

function slots(prop: Slots, block: Block, player: Player, held?: string, at?: Vector3) {
    const full = (state: string) => getState<boolean>(block.permutation, state) === true;
    const near = nearestSlots(prop, block, at);

    if (!prop.item) {
        if (held) return;
        const state = near[0].state;
        play(block, full(state) ? TAKE : ADD);
        return set(block, state, !full(state));
    }
    if (held === prop.item) {
        const slot = near.find((s) => !full(s.state));
        if (!slot) return;
        useHeld(player);
        set(block, slot.state, true);
        play(block, "insert.chiseled_bookshelf");
    } else if (!held) {
        const slot = near.find((s) => full(s.state));
        if (!slot) return;
        set(block, slot.state, false);
        giveBack(player, prop.item);
        play(block, "pickup.chiseled_bookshelf");
    }
}

function decorate({ parts, lights }: Decorate, block: Block, player: Player, held?: string) {
    const has = (state: string) => getState<boolean>(block.permutation, state) === true;

    if (held) {
        const part = parts.find((p) => p.item === held && !has(p.state));
        if (!part) return;
        useHeld(player);
        set(block, part.state, true);
        // New lights are on straight away
        if (part.state === lights?.on) set(block, lights.lit, true);
        return play(block, ADD);
    }
    if (lights && has(lights.on) && !player.isSneaking) {
        set(block, lights.lit, !has(lights.lit));
        return play(block, "random.click", has(lights.lit) ? 1.4 : 1.1);
    }
    const last = [...parts].reverse().find((p) => has(p.state));
    if (!last) return;
    set(block, last.state, false);
    if (last.state === lights?.on) set(block, lights.lit, false);
    giveBack(player, last.item);
    play(block, TAKE);
}

function shake({ state, ticks }: Shake, block: Block, held?: string) {
    if (held) return;
    const { typeId } = block;
    // If its chunk was unloaded mid-shake it's still snowing, and another shake lets it settle
    set(block, state, true);
    play(block, "chime.amethyst_block", 1.3);
    system.runTimeout(() => {
        // The block may be broken or out of reach by now
        if (block.isValid && block.typeId === typeId) set(block, state, false);
    }, ticks);
}

// Kept here and not in a state, so that one whose chunk was unloaded halfway can be wound up again
const playing = new Set<string>();

function tune({ state, steps, tune }: Tune, block: Block, held?: string) {
    const { typeId, x, y, z } = block;
    const key = `${block.dimension.id} ${x} ${y} ${z}`;
    if (held || playing.has(key)) return;
    playing.add(key);
    let beats = 0;
    const next = (i: number) => {
        // The block may be broken or out of reach by now
        if (!block.isValid || block.typeId !== typeId) {
            playing.delete(key);
            return;
        }
        if (i === tune.length) {
            playing.delete(key);
            set(block, state, 0);
            return;
        }
        const { notes, turns, wait } = tune[i];
        for (const { sound, pitch, volume } of notes) play(block, sound, pitch, volume);
        // It faces forwards on the first beat, and starts to turn on the second
        if (turns) set(block, state, beats++ % steps);
        system.runTimeout(() => next(i + 1), wait);
    };
    next(0);
}

function build({ state, steps }: Build, block: Block, player: Player, held?: string) {
    const stage = getState<number>(block.permutation, state) ?? 0;
    if (held) {
        if (held !== steps[stage]) return;
        useHeld(player);
        set(block, state, stage + 1);
        play(block, ADD, 1 + stage * 0.08);
    } else if (stage > 0) {
        set(block, state, stage - 1);
        giveBack(player, steps[stage - 1]);
        play(block, TAKE);
    }
}
