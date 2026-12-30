import { Block, Vector3 } from "@minecraft/server";
import { getState } from "../utils/states";
import { Slots } from "./kinds";

/** Turns a point in the block (0 to 1, world directions) into the model's own directions, in pixels. */
export function toModel(at: Vector3, facing: string | undefined) {
    const x = at.x * 16 - 8;
    const z = at.z * 16 - 8;
    const y = at.y * 16;
    switch (facing) {
        case "west": return { x: -z, y, z: x };
        case "south": return { x: -x, y, z: -z };
        case "east": return { x: z, y, z: -x };
        default: return { x, y, z };
    }
}

/** The slots in order of how close they are to where the player clicked. */
export function nearestSlots(prop: Slots, block: Block, at?: Vector3) {
    if (!at) return prop.slots;
    // Blocks on walls are turned by the side they're on
    const facing = getState<string>(block.permutation, "minecraft:cardinal_direction") ?? getState<string>(block.permutation, "minecraft:block_face");
    const point = toModel(at, facing);
    const distance = (s: Slots["slots"][number]) =>
        (["x", "y", "z"] as const).reduce((sum, axis) => {
            const value = s[axis];
            return value === undefined ? sum : sum + (value - point[axis]) ** 2;
        }, 0);
    return [...prop.slots].sort((a, b) => distance(a) - distance(b));
}
