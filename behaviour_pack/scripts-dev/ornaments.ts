import { Block, BlockComponentPlayerPlaceBeforeEvent, BlockTypes, system, world } from "@minecraft/server";
import { BUCKETS, POT, PROPS } from "./kitchen/props";
import { interact } from "./kitchen/interact";

// Everything DecoCraft adds is an ornament: something to look at, that the rest of the world doesn't build on. Most of that
// is in the block files (see docs/rules.md). This is the part that Minecraft has no setting for.

/** Where a block goes. "standing" is checked here, and the rest by the block's own placement filter. */
interface Params { goes: "standing" | "wall" | "wall_or_floor" | "ceiling" | "planted" }

const ours = (typeId: string) => typeId.startsWith("decocraft:");

/** Something has to be under a standing block when it's placed. It stays if that's taken away later. */
function beforeOnPlayerPlace(event: BlockComponentPlayerPlaceBeforeEvent, { params }: { params: unknown }) {
    if ((params as Params).goes !== "standing") return;
    const below = event.block.below();
    if (below && (below.isAir || below.isLiquid || ours(below.typeId))) event.cancel = true;
}

/** Items that put something down in the world, but aren't called the same as what they place. */
const PLACES = new Set([
    "redstone", "repeater", "comparator", "string", "painting", "armor_stand", "end_crystal", "sugar_cane", "pitcher_pod", "cocoa_beans", "glow_berries",
    "banner", "bed", "flint_and_steel", "fire_charge", "lava_bucket", "powder_snow_bucket",
].map((id) => `minecraft:${id}`));
const ALSO_PLACES = /(_sign|_seeds|_door|_banner|boat|_raft)$/;
const known = new Map<string, boolean>();

export function places(typeId: string) {
    let answer = known.get(typeId);
    if (answer === undefined) {
        answer = ours(typeId) || PLACES.has(typeId) || ALSO_PLACES.test(typeId) || BlockTypes.get(typeId) !== undefined;
        known.set(typeId, answer);
    }
    return answer;
}

/** What the click would do in our own script, once the game has been told to leave it alone. */
function clickLater(block: Block, run: () => void) {
    const { typeId } = block;
    system.run(() => { if (block.isValid && block.typeId === typeId) run(); });
}

export default function registerOrnaments() {
    system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) =>
        blockComponentRegistry.registerCustomComponent("decocraft:ornament", { beforeOnPlayerPlace }));

    world.beforeEvents.playerInteractWithBlock.subscribe((event) => {
        const { block, player, itemStack, faceLocation } = event;
        if (!itemStack || !ours(block.typeId)) return;
        // The game doesn't always pass buckets on to the block, so the pot listens for them here. Sneaking waterlogs it instead
        const fillsPot = block.typeId === POT && BUCKETS.has(itemStack.typeId) && !player.isSneaking;
        if (!fillsPot && !places(itemStack.typeId)) return;
        event.cancel = true;
        const prop = PROPS[block.typeId];
        if (prop && event.isFirstEvent) clickLater(block, () => interact(prop, block, player, faceLocation));
    });
}
