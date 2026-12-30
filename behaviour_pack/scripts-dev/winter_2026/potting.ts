import { Block, BlockPermutation, Dimension, Player, system, Vector3, world } from "@minecraft/server";
import { giveBack, useHeld, heldItem } from "../utils/inventory";
import type { Decorate } from "../kitchen/props";

// Minecraft's own flower pot can hold a custom plant, but clicking it only takes the plant out again, so the tree couldn't
// be decorated in it. So the pot is swapped for a block of ours that looks the same.
export const FLOWER_POT = "minecraft:flower_pot";

const sound = (block: Block) => block.dimension.playSound("dig.grass", block.center(), { pitch: 0.8 });

/** Puts a plant that's standing on the ground in a pot, with everything that's on it. */
export function moveToPot(block: Block, pot: string) {
    block.setPermutation(BlockPermutation.resolve(pot, block.permutation.getAllStates()));
    sound(block);
}

export function takeFromPot(block: Block, player: Player, plant: string) {
    block.setType(FLOWER_POT);
    giveBack(player, plant);
    sound(block);
}

const potItems = (dimension: Dimension, location: Vector3) =>
    dimension.getEntities({ type: "minecraft:item", location, maxDistance: 2 })
        .filter((item) => item.getComponent("minecraft:item")?.itemStack.typeId === FLOWER_POT);

function fillPot(block: Block, player: Player, pot: string) {
    const { dimension, x, y, z } = block;
    const center = block.center();
    const before = new Set(potItems(dimension, center).map((item) => item.id));
    // Scripts can't see what's in a flower pot. Breaking it drops the plant that was in there, and also the pot, which is
    // taken away again because it's still being used
    dimension.runCommand(`setblock ${x} ${y} ${z} air destroy`);
    block.setPermutation(BlockPermutation.resolve(pot));
    const removePot = () => {
        const dropped = potItems(dimension, center).find((item) => !before.has(item.id));
        dropped?.remove();
        return dropped !== undefined;
    };
    if (!removePot()) system.runTimeout(removePot, 1);
    useHeld(player);
    sound(block);
}

export function registerPotting(props: Record<string, { kind: string }>) {
    world.beforeEvents.playerInteractWithBlock.subscribe((event) => {
        const { block, player, itemStack } = event;
        if (event.cancel || block.typeId !== FLOWER_POT || !itemStack) return;
        const { typeId } = itemStack;
        const pot = (props[typeId] as Decorate | undefined)?.pot;
        if (!pot) return;
        event.cancel = true;
        if (!event.isFirstEvent) return;
        system.run(() => {
            if (block.isValid && block.typeId === FLOWER_POT && heldItem(player)?.typeId === typeId) fillPot(block, player, pot);
        });
    });
}
