import { EntityComponentTypes, GameMode, ItemStack, Player } from "@minecraft/server";

const hand = (player: Player) =>
    player.getComponent(EntityComponentTypes.Inventory)?.container?.getSlot(player.selectedSlotIndex);

export const isCreative = (player: Player) => player.getGameMode() === GameMode.Creative;

export const heldItem = (player: Player) => hand(player)?.getItem();

/** Gives the player an item, dropping what doesn't fit at their feet. */
export function give(player: Player, typeId: string) {
    const left = player.getComponent(EntityComponentTypes.Inventory)?.container?.addItem(new ItemStack(typeId));
    if (left) player.dimension.spawnItem(left, player.location);
}

/** Uses up one of the held item, swapping it for its empty container if it has one. Free in Creative. */
export function useHeld(player: Player, leaves?: string) {
    if (isCreative(player)) return;
    const slot = hand(player);
    if (!slot?.hasItem()) return;
    if (slot.amount > 1) {
        slot.amount -= 1;
        if (leaves) give(player, leaves);
    } else {
        slot.setItem(leaves ? new ItemStack(leaves) : undefined);
    }
}

/** Hands an item back to the player. In Creative nothing was used up, so nothing comes back. */
export function giveBack(player: Player, typeId: string) {
    if (!isCreative(player)) give(player, typeId);
}
