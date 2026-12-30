import { BlockComponentPlayerPlaceBeforeEvent, BlockComponentTickEvent, world } from "@minecraft/server";
import { getState, withState } from "../utils/states";

// A clock's dial has 16 positions, from noon at 0 to midnight at 8. The game counts a day as 24000 ticks from sunrise.
const DAY = 24000, NOON = 6000, POSITIONS = 16;

/** Which position of the dial is closest to the time in the world. */
export const dialAt = (time: number) => Math.round((time - NOON + DAY) / (DAY / POSITIONS)) % POSITIONS;

interface Params { state: string }

/** It's right as soon as it's placed. */
function beforeOnPlayerPlace(event: BlockComponentPlayerPlaceBeforeEvent, { params }: { params: unknown }) {
    event.permutationToPlace = withState(event.permutationToPlace, (params as Params).state, dialAt(world.getTimeOfDay()));
}

function onTick({ block }: BlockComponentTickEvent, { params }: { params: unknown }) {
    const { state } = params as Params, now = dialAt(world.getTimeOfDay());
    if (getState<number>(block.permutation, state) !== now) block.setPermutation(withState(block.permutation, state, now));
}

export const showsTime = { beforeOnPlayerPlace, onTick };
