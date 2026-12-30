import { BlockComponentBlockBreakEvent, BlockPermutation, ItemStack, Player, world } from "@minecraft/server";
import { getState } from "../utils/states";
import { isCreative } from "../utils/inventory";
import { PROPS } from "../props";
import { candleIn } from "./candles";
import { turnedInto } from "./stages";

/** What a block holds on top of the block itself, which the game drops on its own. */
export function contentsOf(permutation: BlockPermutation): string[] {
    const prop = PROPS[permutation.type.id];
    switch (prop?.kind) {
        case "counter": {
            // The first one is the block itself
            const extra = (getState<number>(permutation, prop.state) ?? prop.min) - prop.min;
            return Array<string>(Math.max(0, extra)).fill(prop.item);
        }
        case "holder": {
            if (prop.spills) return [];
            const value = getState<string>(permutation, prop.state);
            return prop.contents.filter((c) => c.value === value).map((c) => c.item);
        }
        case "slots": {
            const { item } = prop;
            return item ? prop.slots.filter((s) => getState<boolean>(permutation, s.state) === true).map(() => item) : [];
        }
        case "decorate":
            return prop.parts.filter((p) => getState<boolean>(permutation, p.state) === true).map((p) => p.item);
        case "build":
            return prop.steps.slice(0, getState<number>(permutation, prop.state) ?? 0);
        case "candlestick": {
            const candle = candleIn(prop, permutation);
            return candle ? [candle] : [];
        }
        default:
            return [];
    }
}

export function dropContents({ block, dimension, brokenBlockPermutation, entitySource }: BlockComponentBlockBreakEvent) {
    if (!world.gameRules.doTileDrops) return;
    // Copper that oxidizes, or is waxed or scraped, still has everything in it
    if (turnedInto(brokenBlockPermutation.type.id, block.typeId)) return;
    if (entitySource instanceof Player && isCreative(entitySource)) return;

    const amounts = new Map<string, number>();
    for (const item of contentsOf(brokenBlockPermutation)) amounts.set(item, (amounts.get(item) ?? 0) + 1);
    for (const [item, amount] of amounts) {
        // Some things, like cake, don't stack
        const { maxAmount } = new ItemStack(item);
        for (let left = amount; left > 0; left -= maxAmount)
            dimension.spawnItem(new ItemStack(item, Math.min(left, maxAmount)), block.center());
    }
}
