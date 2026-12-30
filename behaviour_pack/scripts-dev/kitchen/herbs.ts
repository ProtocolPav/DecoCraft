import { Block, BlockComponentPlayerPlaceBeforeEvent, BlockPermutation, Player } from "@minecraft/server";
import { getState, withState } from "../utils/states";
import { giveBack, heldItem, useHeld } from "../utils/inventory";
import { EMPTY } from "../ornaments/kinds";
import { HERBS, HERB_SPOTS } from "./props";

/** "decocraft:thyme" -> "thyme", or undefined for anything that isn't a herb. */
const herbOf = (typeId?: string) => HERBS.find((herb) => `decocraft:${herb}` === typeId);

const at = (permutation: BlockPermutation, spot: string) => getState<string>(permutation, spot) ?? EMPTY;

export const hangingHerbs = (permutation: BlockPermutation) =>
    HERB_SPOTS.map((spot) => at(permutation, spot)).filter((herb) => herb !== EMPTY);

/** All six herbs place the same block, so the first spot is filled with the one in the player's hand. */
export function placeHerb(event: BlockComponentPlayerPlaceBeforeEvent) {
    const herb = herbOf(event.player && heldItem(event.player)?.typeId) ?? HERBS[0];
    event.permutationToPlace = withState(event.permutationToPlace, HERB_SPOTS[0], herb);
}

export function repairHerb(block: Block, held?: string) {
    if (hangingHerbs(block.permutation).length === 0)
        block.setPermutation(withState(block.permutation, HERB_SPOTS[0], herbOf(held) ?? HERBS[0]));
}

export function interactHerbs(block: Block, player: Player, held?: string) {
    const herb = herbOf(held);
    if (herb) {
        const free = HERB_SPOTS.find((spot) => at(block.permutation, spot) === EMPTY);
        if (!free) return;
        useHeld(player);
        block.setPermutation(withState(block.permutation, free, herb));
        block.dimension.playSound("block.itemframe.add_item", block.center());
    } else if (!held) {
        const last = [...HERB_SPOTS].reverse().find((spot) => at(block.permutation, spot) !== EMPTY);
        if (!last) return;
        giveBack(player, `decocraft:${at(block.permutation, last)}`);
        block.dimension.playSound("block.itemframe.remove_item", block.center());
        // Taking the last herb down leaves nothing behind
        if (hangingHerbs(block.permutation).length === 1) block.setType("minecraft:air");
        else block.setPermutation(withState(block.permutation, last, EMPTY));
    }
}
