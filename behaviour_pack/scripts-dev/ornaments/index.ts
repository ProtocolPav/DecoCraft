import { Block, BlockComponentNeighborChangedAfterEvent, BlockComponentPlayerPlaceBeforeEvent, BlockPermutation, BlockTypes, system, world } from "@minecraft/server";
import { PROPS } from "../props";
import { getState, withState } from "../utils/states";
import { burn } from "./candles";
import { showsTime } from "./clock";
import { oxidize } from "./copper";
import { dropContents } from "./drops";
import { interact, isForWater } from "./interact";
import { joins } from "./joins";

// Everything DecoCraft adds is an ornament: something to look at, that the rest of the world doesn't build on. Most of that
// is in the block files (see docs/rules.md). This is the part that Minecraft has no setting for.

/** Where a block goes. The block's placement filter decides that too, except for "standing", which is checked here. */
interface Params {
    goes: "standing" | "wall" | "wall_or_floor" | "ceiling" | "planted";
    /** It can lie on a bed, which is lower than a whole block. It's 7 pixels lower itself while there's one under it. */
    on_beds?: boolean;
    /** It can lie on a lectern, which has a slanted top. While there's one under it, it's tilted and faces the same way. */
    on_lecterns?: boolean;
}

const FACING = "minecraft:cardinal_direction";

/** How a standing block lies on what's under it. */
function lieOn(permutation: BlockPermutation, below: Block | undefined, { on_beds, on_lecterns }: Params) {
    const put = (state: string, value: string | boolean) => {
        if (getState(permutation, state) !== value) permutation = withState(permutation, state, value);
    };
    if (on_beds) put("decocraft:on_bed", below?.typeId === "minecraft:bed");
    if (on_lecterns) {
        const lectern = below?.typeId === "minecraft:lectern";
        put("decocraft:on_lectern", lectern);
        // Both of them count the side you read from
        const facing = lectern && getState<string>(below!.permutation, FACING);
        if (facing) put(FACING, facing);
    }
    return permutation;
}

const ours = (typeId: string) => typeId.startsWith("decocraft:");

/** Something has to be under a standing block when it's placed. It stays if that's taken away later. */
function beforeOnPlayerPlace(event: BlockComponentPlayerPlaceBeforeEvent, { params }: { params: unknown }) {
    if ((params as Params).goes !== "standing") return;
    const below = event.block.below();
    if (below && (below.isAir || below.isLiquid || ours(below.typeId))) event.cancel = true;
    else event.permutationToPlace = lieOn(event.permutationToPlace, below, params as Params);
}

/** The block it hangs on or from. It's named after the side of that block it was placed on, so a "north" one has it to the south. */
function heldUpBy(block: Block, goes: Params["goes"]) {
    if (goes === "ceiling") return block.above();
    switch (getState<string>(block.permutation, "minecraft:block_face")) {
        case "up": return block.below();
        case "north": return block.south();
        case "south": return block.north();
        case "east": return block.west();
        case "west": return block.east();
    }
}

/**
 * Pops a block off when what it hangs on is gone. The placement filter only does that if it lists blocks to look for, which
 * is why plants don't need this. Things that lie on beds and lecterns don't pop off, but move to fit what's under them.
 */
function onNeighborChanged({ block, dimension }: BlockComponentNeighborChangedAfterEvent, { params }: { params: unknown }) {
    const { goes, on_beds, on_lecterns } = params as Params;
    if (on_beds || on_lecterns) {
        // It stays when the bed or lectern is gone, and moves back. Only when something changed: a lectern also sets this off when a page of its own book is turned
        const below = block.below(), now = block.permutation, next = below && lieOn(now, below, params as Params);
        if (next && next !== now) block.setPermutation(next);
        return;
    }
    const support = heldUpBy(block, goes);
    if (!support || !(support.isAir || support.isLiquid)) return;
    const { x, y, z, isWaterlogged } = block;
    // Like breaking it by hand: it drops, and so does what was in or on it
    dimension.runCommand(`setblock ${x} ${y} ${z} air destroy`);
    if (isWaterlogged && block.isAir) block.setType("minecraft:water");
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
    system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
        // Every block has this one
        blockComponentRegistry.registerCustomComponent("decocraft:ornament", { beforeOnPlayerPlace, onNeighborChanged });
        // And this one too if it does something when it's clicked, or holds things that drop
        blockComponentRegistry.registerCustomComponent("decocraft:prop", {
            onPlayerInteract({ block, player, faceLocation }) {
                const prop = PROPS[block.typeId];
                if (prop && player) interact(prop, block, player, faceLocation);
            },
            onBreak: dropContents,
        });
        // And the ones that burn have this one, which says how high up their flame is
        blockComponentRegistry.registerCustomComponent("decocraft:candle_flame", { onTick: burn });
        // And copper has this one, until it's fully oxidized or waxed
        blockComponentRegistry.registerCustomComponent("decocraft:oxidizes", { onRandomTick: oxidize });
        // And clocks, which follow the time in the world
        blockComponentRegistry.registerCustomComponent("decocraft:shows_time", showsTime);
        // And the ones that join into one big one, like quilts
        blockComponentRegistry.registerCustomComponent("decocraft:joins", joins);
    });

    world.beforeEvents.playerInteractWithBlock.subscribe((event) => {
        const { block, player, itemStack, faceLocation } = event;
        if (!itemStack || !ours(block.typeId)) return;
        // Nothing can be placed on our blocks. And on one that's for clicking, the click is all that happens, like with a door:
        // a pearl isn't thrown, food isn't eaten, and holding the button down doesn't click again
        const prop = PROPS[block.typeId];
        if (!places(itemStack.typeId) && (!prop || isForWater(prop, itemStack.typeId))) return;
        event.cancel = true;
        if (prop && event.isFirstEvent) clickLater(block, () => interact(prop, block, player, faceLocation));
    });
}
