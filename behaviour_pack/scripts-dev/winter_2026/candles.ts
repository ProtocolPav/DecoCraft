import { Block, BlockComponentPlayerPlaceBeforeEvent, BlockPermutation, Player, system, world } from "@minecraft/server";
import { giveBack, heldItem, useHeld } from "../utils/inventory";
import { getState, withState } from "../utils/states";
import type { Candles, Prop } from "../kitchen/props";

const WREATH = "decocraft:wreath";
export const CANDLE_WREATH = "decocraft:candle_wreath";
const FLINT_AND_STEEL = "minecraft:flint_and_steel";
const NONE = "none";

/** On top of a block, a wreath lies down. That's a block of its own, since every mix of candles is another state. */
export function layWreath(event: BlockComponentPlayerPlaceBeforeEvent) {
    const { permutationToPlace } = event;
    if (isLying(permutationToPlace)) event.permutationToPlace = BlockPermutation.resolve(CANDLE_WREATH);
}

const isLying = (permutation: BlockPermutation) =>
    permutation.type.id === WREATH && getState<string>(permutation, "minecraft:block_face") === "up";

const itemFor = ({ candles }: Candles, value?: string) => Object.keys(candles).find((item) => candles[item] === value);

/** The candle items that are on it. */
export const candlesOn = (permutation: BlockPermutation, prop: Candles) =>
    prop.spots.flatMap((spot) => itemFor(prop, getState<string>(permutation, spot)) ?? []);

export function interactCandles(prop: Candles, block: Block, player: Player, held?: string) {
    const { permutation } = block;
    const { spots, lit, candles } = prop;
    const at = (spot: string) => getState<string>(permutation, spot) ?? NONE;
    const isLit = getState<boolean>(permutation, lit) === true;
    const change = (state: string, value: string | boolean, sound: string) => {
        block.setPermutation(withState(permutation, state, value));
        block.dimension.playSound(sound, block.center());
    };

    if (held === FLINT_AND_STEEL) {
        if (!isLit && at(spots[0]) !== NONE) change(lit, true, "fire.ignite");
    } else if (held) {
        const free = spots.find((spot) => at(spot) === NONE);
        if (!free || !candles[held]) return;
        useHeld(player);
        change(free, candles[held], "cake.add_candle");
    } else if (isLit) {
        change(lit, false, "extinguish.candle");
    } else {
        const last = [...spots].reverse().find((spot) => at(spot) !== NONE);
        if (!last) return;
        giveBack(player, itemFor(prop, at(last))!);
        change(last, NONE, "block.itemframe.remove_item");
    }
}

/** Without this, the game would put the candle or the fire next to the wreath. */
export function registerCandles(props: Record<string, Prop>, interact: (prop: Prop, block: Block, player: Player) => void) {
    const prop = props[CANDLE_WREATH] as Candles;
    // A safety net: never leave a wreath hanging in the air
    world.afterEvents.playerPlaceBlock.subscribe(({ block }) => {
        if (isLying(block.permutation)) block.setPermutation(BlockPermutation.resolve(CANDLE_WREATH));
    });
    world.beforeEvents.playerInteractWithBlock.subscribe((event) => {
        const { block, player, itemStack } = event;
        if (event.cancel || block.typeId !== CANDLE_WREATH || !itemStack || player.isSneaking) return;
        if (itemStack.typeId !== FLINT_AND_STEEL && !prop.candles[itemStack.typeId]) return;
        event.cancel = true;
        if (!event.isFirstEvent) return;
        const { typeId } = itemStack;
        system.run(() => {
            if (block.isValid && block.typeId === CANDLE_WREATH && heldItem(player)?.typeId === typeId) interact(prop, block, player);
        });
    });
}
