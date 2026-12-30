import { EntityComponentTypes, GameMode, ItemComponentTypes, ItemStack, Player } from "@minecraft/server";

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

/** Wears the held tool down by one, like using it in the game does, and breaks it when it's worn out. Free in Creative. */
export function damageHeld(player: Player) {
    if (isCreative(player)) return;
    const slot = hand(player);
    const tool = slot?.getItem();
    const wear = tool?.getComponent(ItemComponentTypes.Durability);
    if (!slot || !tool || !wear) return;
    const unbreaking = tool.getComponent(ItemComponentTypes.Enchantable)?.getEnchantment("unbreaking")?.level ?? 0;
    if (Math.random() * 100 >= wear.getDamageChance(unbreaking)) return;
    if (wear.damage >= wear.maxDurability) {
        slot.setItem(undefined);
        return player.dimension.playSound("random.break", player.location);
    }
    wear.damage += 1;
    slot.setItem(tool);
}

/** Hands an item back to the player. In Creative nothing was used up, so nothing comes back. */
export function giveBack(player: Player, typeId: string) {
    if (!isCreative(player)) give(player, typeId);
}
