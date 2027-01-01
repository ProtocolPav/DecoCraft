// The kinds of ornament there are, by what a click does to them. Each set has a props.ts that says which kind its blocks are.
// Where it says "an empty hand", anything the block doesn't use works too.

import type { Moment } from "./score";

type Sound = string;

/** Add more of an item, one per click, like presents. An empty hand takes one back. */
export interface Counter {
    kind: "counter";
    state: string;
    min: number;
    max: number;
    item: string;
    sound?: Sound;
}

export interface Content {
    value: string;
    /** The item that puts it in. */
    item: string;
    /** What the player is left holding, for things that come in a container. */
    leaves?: string;
}

/** Holds one thing at a time, optionally under a lid. */
export interface Holder {
    kind: "holder";
    state: string;
    contents: Content[];
    /** Boolean state of the lid. An empty hand opens and closes it, and sneaking takes the contents out. */
    lid?: string;
    /** Liquids: they're lost when the block breaks, like in a cauldron. */
    spills?: boolean;
    sound?: Sound;
    /** Dyes that change its colour: item to value. */
    dyes?: { state: string; colours: Record<string, string> };
}

/** An empty hand moves on to the next value. */
export interface Cycle {
    kind: "cycle";
    state: string;
    values: (string | number | boolean)[];
    sound?: Sound;
    /** For ones that join into one big one with those next to them: the state that says on which sides. A click changes all of
     *  them, and only this one when you sneak. See joins.ts. */
    joins?: string;
}

/** Separate places that are each full or empty. The one closest to where the player clicks is used. */
export interface Slots {
    kind: "slots";
    /** x and z are from the middle of the block and y from its bottom, in pixels, as in Blockbench. */
    slots: { state: string; x?: number; y?: number; z?: number }[];
    /** The item that fills a slot. Without one, an empty hand shows and hides it. */
    item?: string;
}

/** Decorations that each go on once. An empty hand takes the last one off, or switches the lights if they're on it. */
export interface Decorate {
    kind: "decorate";
    /** In the order they come off, starting with the last one in the list. */
    parts: { state: string; item: string }[];
    lights?: { on: string; lit: string };
}

/** Shake it, and it settles again after a while. */
export interface Shake {
    kind: "shake";
    state: string;
    ticks: number;
}

/** Wind it up, and it plays a tune while it turns around: one step for each beat, and facing forwards again at the end. */
export interface Tune {
    kind: "tune";
    /** Which way it's turned, from 0. */
    state: string;
    /** How many steps there are in a full turn. */
    steps: number;
    /** Written music, turned into sounds by `compose`. */
    tune: Moment[];
}

/** Built up one step at a time, each with its own item. An empty hand takes the last step apart again. */
export interface Build {
    kind: "build";
    state: string;
    steps: string[];
}

/** Holds any of Minecraft's candles, which work like they do on their own: flint and steel lights it, an empty hand puts it out. */
export interface Candlestick {
    kind: "candlestick";
    /** What's in it: "empty", "candle" for the plain one, or "dyed_candle". A state can't have a value for all 17 candles. */
    state: string;
    /** Which dyed candle it is. */
    colour: string;
    lit: string;
}

export type Prop = Counter | Holder | Cycle | Slots | Decorate | Shake | Tune | Build | Candlestick;

export const COLOURS = ["white", "light_gray", "gray", "black", "brown", "red", "orange", "yellow", "lime", "green", "cyan", "light_blue",
    "blue", "purple", "magenta", "pink"];
/** Every candle there is. */
export const CANDLES = ["minecraft:candle", ...COLOURS.map((c) => `minecraft:${c}_candle`)];
export const LIGHTERS = ["minecraft:flint_and_steel", "minecraft:fire_charge"];

/** Whether a block does something of its own with an item, even if it can't right now: a full pile of pillows still uses pillows. */
export function uses(prop: Prop, item: string): boolean {
    switch (prop.kind) {
        case "counter":
        case "slots": return prop.item === item;
        case "holder": return prop.contents.some((c) => c.item === item || c.leaves === item) || item in (prop.dyes?.colours ?? {});
        case "decorate": return prop.parts.some((p) => p.item === item);
        case "build": return prop.steps.includes(item);
        case "candlestick": return CANDLES.includes(item) || LIGHTERS.includes(item);
        case "cycle":
        case "shake":
        case "tune": return false;
    }
}

export const EMPTY = "empty";
