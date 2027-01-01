import { Block, BlockComponentTickEvent, BlockPermutation, Player } from "@minecraft/server";
import { damageHeld, giveBack, useHeld } from "../utils/inventory";
import { getState, withState } from "../utils/states";
import { PROPS } from "../props";
import { CANDLES, Candlestick, EMPTY, LIGHTERS } from "./kinds";

/** Minecraft's candle flame, but shorter-lived. The game's own could burn on for 11 seconds after the candle is put out. */
const FLAME = "decocraft:candle_flame";
/** How often it crackles, out of the times it ticks. */
const CRACKLES = 0.04;

const sound = (block: Block, id: string) => block.dimension.playSound(id, block.center());

/** The item in a candlestick. */
export function candleIn(prop: Candlestick, permutation: BlockPermutation) {
    const holds = getState<string>(permutation, prop.state) ?? EMPTY;
    if (holds === EMPTY) return undefined;
    return holds === "candle" ? "minecraft:candle" : `minecraft:${getState<string>(permutation, prop.colour)}_candle`;
}

function putIn({ state, colour }: Candlestick, permutation: BlockPermutation, item: string) {
    if (item === "minecraft:candle") return withState(permutation, state, "candle");
    return withState(withState(permutation, state, "dyed_candle"), colour, item.slice("minecraft:".length, -"_candle".length));
}

export function candlestick(prop: Candlestick, block: Block, player: Player, held?: string) {
    const inside = candleIn(prop, block.permutation);
    const lit = getState<boolean>(block.permutation, prop.lit) === true;
    if (!held) {
        if (lit) return putOut(prop, block);
        if (!inside) return;
        block.setPermutation(withState(block.permutation, prop.state, EMPTY));
        giveBack(player, inside);
        return sound(block, "block.itemframe.remove_item");
    }
    // Like in Minecraft, nothing else happens to a candle while it burns
    if (lit) return;
    if (LIGHTERS.includes(held)) {
        if (!inside || block.isWaterlogged) return;
        if (held === "minecraft:fire_charge") useHeld(player);
        else damageHeld(player);
        block.setPermutation(withState(block.permutation, prop.lit, true));
        return sound(block, "fire.ignite");
    }
    if (!CANDLES.includes(held) || held === inside) return;
    useHeld(player);
    if (inside) giveBack(player, inside);
    block.setPermutation(putIn(prop, block.permutation, held));
    sound(block, "place.candle");
}

function putOut(prop: Candlestick, block: Block) {
    block.setPermutation(withState(block.permutation, prop.lit, false));
    sound(block, "extinguish.candle");
}

/** Ticks whether it's lit or not, because the game wants that set for the whole block. `height` is where the flame goes, in pixels from the bottom of the block. */
export function burn({ block, dimension }: BlockComponentTickEvent, { params }: { params: unknown }) {
    const prop = PROPS[block.typeId];
    if (prop?.kind !== "candlestick" || getState<boolean>(block.permutation, prop.lit) !== true) return;
    if (block.isWaterlogged) return putOut(prop, block);
    const { x, y, z } = block;
    dimension.spawnParticle(FLAME, { x: x + 0.5, y: y + (params as { height: number }).height / 16, z: z + 0.5 });
    if (Math.random() < CRACKLES) sound(block, "ambient.candle");
}
