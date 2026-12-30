import { BlockPermutation } from "@minecraft/server";

type Value = string | number | boolean;

// The typings only know the states of vanilla blocks
export const getState = <T extends Value>(permutation: BlockPermutation, name: string) =>
    permutation.getState(name as never) as T | undefined;

export const withState = (permutation: BlockPermutation, name: string, value: Value) =>
    permutation.withState(name as never, value as never);
