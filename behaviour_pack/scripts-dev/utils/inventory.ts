import { EntityComponentTypes, GameMode, ItemComponentTypes, ItemStack, Player } from "@minecraft/server";

const hand = (player: Player) =>
    player.getComponent(EntityComponentTypes.Inventory)?.container?.getSlot(player.selectedSlotIndex);

export const isCreative = (player: Player) => player.getGameMode() === GameMode.Creative;

export const heldItem = (player: Player) => hand(player)?.getItem();

/** Gives the player an item, or more of them, dropping what doesn't fit at their feet. */
export function give(player: Player, typeId: string, amount = 1) {
    const container = player.getComponent(EntityComponentTypes.Inventory)?.container;
    for (let left = amount; left > 0;) {
        const stack = new ItemStack(typeId);
        stack.amount = Math.min(left, stack.maxAmount);
        left -= stack.amount;
        const extra = container ? container.addItem(stack) : stack;
        if (extra) player.dimension.spawnItem(extra, player.location);
    }
}

type Wanted = (typeId: string) => boolean;

/** Every slot with an item like that, the one in the player's hand first. */
function slotsWith(player: Player, wanted: Wanted) {
    const container = player.getComponent(EntityComponentTypes.Inventory)?.container;
    if (!container) return [];
    const order = [player.selectedSlotIndex, ...Array.from({ length: container.size }, (_, i) => i).filter((i) => i !== player.selectedSlotIndex)];
    return order.map((i) => container.getSlot(i)).filter((slot) => slot.hasItem() && wanted(slot.getItem()!.typeId));
}

export const countItems = (player: Player, wanted: Wanted) => slotsWith(player, wanted).reduce((sum, slot) => sum + slot.amount, 0);

/** Takes that many away, or nothing at all if the player doesn't have enough. True if it did. */
export function takeItems(player: Player, wanted: Wanted, amount: number) {
    if (countItems(player, wanted) < amount) return false;
    for (const slot of slotsWith(player, wanted)) {
        const taken = Math.min(slot.amount, amount);
        if (taken === slot.amount) slot.setItem(undefined);
        else slot.amount -= taken;
        amount -= taken;
        if (amount === 0) break;
    }
    return true;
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
