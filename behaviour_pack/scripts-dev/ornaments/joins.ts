import { Block, BlockComponentBlockBreakEvent, BlockComponentNeighborChangedAfterEvent, BlockComponentOnPlaceEvent, BlockComponentPlayerPlaceBeforeEvent, BlockPermutation } from "@minecraft/server";
import { PROPS } from "../props";
import { getState, withState } from "../utils/states";
import { Cycle } from "./kinds";

// Blocks on a wall that join into one big one with those next to them, like quilts. They have to be on the same wall and look
// the same. Minecraft has a trait for connecting blocks, but it only goes sideways and doesn't know what a block looks like.

type Joining = Cycle & { joins: string };

const FACE = "minecraft:block_face";
/** What's to the left of a block as you look at it, by the way it faces. */
const LEFT = { north: "east", east: "south", south: "west", west: "north" } as const;
const RIGHT = { north: "west", west: "south", south: "east", east: "north" } as const;
/** A click changes at most this many at once. */
const MOST = 64;

export function joining(typeId: string) {
    const prop = PROPS[typeId];
    return prop?.kind === "cycle" && prop.joins ? prop as Joining : undefined;
}

/** The blocks on its left, right, top and bottom, in the order of the numbers in its state: 1, 2, 4 and 8. */
function around(block: Block, permutation: BlockPermutation): (Block | undefined)[] {
    const facing = getState<keyof typeof LEFT>(permutation, FACE);
    if (!facing || !LEFT[facing]) return [];
    return [() => block[LEFT[facing]](), () => block[RIGHT[facing]](), () => block.above(), () => block.below()].map((get) => {
        // Above or below the world, or in a chunk that isn't loaded
        try { return get(); } catch { return undefined; }
    });
}

const sameWall = (a: BlockPermutation, b?: Block) => b?.typeId === a.type.id && getState(b.permutation, FACE) === getState(a, FACE);

const match = (prop: Joining, a: BlockPermutation, b?: Block) => sameWall(a, b) && getState(b!.permutation, prop.state) === getState(a, prop.state);

function joined(prop: Joining, block: Block, permutation: BlockPermutation) {
    const before = getState<number>(permutation, prop.joins) ?? 0;
    // What can't be seen right now stays as it was
    return around(block, permutation).reduce((sum, next, i) => {
        const side = 1 << i;
        return (next ? match(prop, permutation, next) : before & side) ? sum + side : sum;
    }, 0);
}

function refresh(block?: Block) {
    const prop = block && joining(block.typeId);
    if (!prop) return;
    const now = joined(prop, block, block.permutation);
    if (now !== getState(block.permutation, prop.joins)) block.setPermutation(withState(block.permutation, prop.joins, now));
}

/** Everything a block is joined to, itself included. */
function whole(prop: Joining, block: Block) {
    const key = ({ x, y, z }: Block) => `${x} ${y} ${z}`;
    const found = new Map([[key(block), block]]);
    for (const one of found.values())
        for (const next of around(one, one.permutation))
            if (next && found.size < MOST && match(prop, one.permutation, next) && !found.has(key(next))) found.set(key(next), next);
    return [...found.values()];
}

/** Changes how it looks, and everything it's joined to as well, or only this one. */
export function changeAll(prop: Joining, block: Block, value: string | number | boolean, alone: boolean) {
    const all = alone ? [block] : whole(prop, block);
    for (const one of all) one.setPermutation(withState(one.permutation, prop.state, value));
    for (const one of all) for (const next of [one, ...around(one, one.permutation)]) refresh(next);
}

/** One that's placed next to another looks the same, so that they join. */
function beforeOnPlayerPlace(event: BlockComponentPlayerPlaceBeforeEvent) {
    const { block, permutationToPlace: placed } = event;
    const prop = joining(placed.type.id);
    if (!prop) return;
    const next = around(block, placed).find((b) => sameWall(placed, b));
    const alike = next ? withState(placed, prop.state, getState<string>(next.permutation, prop.state)!) : placed;
    event.permutationToPlace = withState(alike, prop.joins, joined(prop, block, alike));
}

function onPlace({ block, previousBlock }: BlockComponentOnPlaceEvent) {
    // Not when it only changed
    if (previousBlock.type.id === block.typeId) return;
    for (const one of [block, ...around(block, block.permutation)]) refresh(one);
}

const onBreak = ({ block, brokenBlockPermutation }: BlockComponentBlockBreakEvent) => around(block, brokenBlockPermutation).forEach(refresh);

/** For when one goes away without breaking, like with a command. */
const onNeighborChanged = ({ block }: BlockComponentNeighborChangedAfterEvent) => refresh(block);

export const joins = { beforeOnPlayerPlace, onPlace, onBreak, onNeighborChanged };
