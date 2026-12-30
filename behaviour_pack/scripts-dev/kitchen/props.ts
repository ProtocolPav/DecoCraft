import { WINTER_2026 } from "../winter_2026/props";

/** What each prop does when it's clicked. To give a prop a new food or a bigger stack, this is the file to change. */

type Sound = string;

/** Add more of an item, one per click: mugs, plates, eggs, cookies. An empty hand takes one back. */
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
}

/** Separate places that are each full or empty. The one closest to where the player clicks is used. */
export interface Slots {
    kind: "slots";
    /** x and z are from the middle of the block and y from its bottom, in pixels, as in Blockbench. */
    slots: { state: string; x?: number; y?: number; z?: number }[];
    /** The item that fills a slot. Without one, an empty hand shows and hides it. */
    item?: string;
}

export interface Herbs {
    kind: "herbs";
}

/** Decorations that each go on once. An empty hand takes the last one off, or switches the lights if they're on it. */
export interface Decorate {
    kind: "decorate";
    /** In the order they come off, starting with the last one in the list. */
    parts: { state: string; item: string }[];
    lights?: { on: string; lit: string };
    /** For a plant in a flower pot: the plant. Once it's bare, an empty hand takes it out of the pot. */
    potted?: string;
    /** For a plant that can go in a flower pot: the block it is in one. */
    pot?: string;
}

/** Shake it, and it settles again after a while. */
export interface Shake {
    kind: "shake";
    state: string;
    ticks: number;
}

/** Built up one step at a time, each with its own item. An empty hand takes the last step apart again. */
export interface Build {
    kind: "build";
    state: string;
    steps: string[];
}

/** Candles that are filled in order, lit together, and put out before they come off. */
export interface Candles {
    kind: "candles";
    spots: string[];
    lit: string;
    /** Candle item to value. */
    candles: Record<string, string>;
    /** What the block itself drops, because it has no item of its own. */
    base: string;
}

export type Prop = Counter | Holder | Cycle | Slots | Herbs | Decorate | Shake | Build | Candles;

export const EMPTY = "empty";
export const POT = "decocraft:cooking_pot";
export const HERB_BLOCK = "decocraft:hanging_herbs";
export const HERB_SPOTS = ["decocraft:spot_1", "decocraft:spot_2", "decocraft:spot_3", "decocraft:spot_4"];
export const HERBS = ["garlic", "chillies", "thyme", "bay_leaves", "lavender", "onions"];
export const BUCKETS = new Set(["minecraft:bucket", "minecraft:water_bucket"]);

const stack = (item: string): Counter => ({ kind: "counter", state: "decocraft:count", min: 1, max: 4, item });
const food = (...contents: [value: string, item: string][]): Holder => ({
    kind: "holder",
    state: "decocraft:food",
    contents: contents.map(([value, item]) => ({ value, item })),
});

export const PROPS: Record<string, Prop> = {
    // Add more as you click
    "decocraft:mugs": stack("decocraft:mugs"),
    "decocraft:plate_stack": stack("decocraft:plate_stack"),
    "decocraft:spice_jars": stack("decocraft:spice_jars"),
    "decocraft:milk_bottles": stack("decocraft:milk_bottles"),
    "decocraft:egg_basket": { kind: "counter", state: "decocraft:eggs", min: 0, max: 9, item: "minecraft:egg" },
    "decocraft:cookie_jar": { kind: "counter", state: "decocraft:cookies", min: 0, max: 6, item: "minecraft:cookie" },

    // Hold a food
    "decocraft:chopping_board": food(
        ["bread", "minecraft:bread"],
        ["carrot", "minecraft:carrot"],
        ["cod", "minecraft:cod"],
        ["salmon", "minecraft:salmon"],
        ["melon", "minecraft:melon_slice"],
    ),
    "decocraft:frying_pan": food(
        ["egg", "minecraft:egg"],
        ["brown_egg", "minecraft:brown_egg"],
        ["blue_egg", "minecraft:blue_egg"],
        ["steak", "minecraft:cooked_beef"],
    ),
    "decocraft:baking_tray": food(
        ["cookie", "minecraft:cookie"],
        ["potato", "minecraft:potato"],
        ["baked_potato", "minecraft:baked_potato"],
    ),
    "decocraft:mixing_bowl": food(["dough", "minecraft:wheat"], ["salad", "minecraft:beetroot"]),
    "decocraft:fruit_bowl": food(
        ["apple", "minecraft:apple"],
        ["sweet_berries", "minecraft:sweet_berries"],
        ["glow_berries", "minecraft:glow_berries"],
    ),
    "decocraft:cake_stand": {
        ...food(["cake", "minecraft:cake"], ["pie", "minecraft:pumpkin_pie"], ["cookies", "minecraft:cookie"]),
        lid: "decocraft:dome",
    },
    [POT]: {
        kind: "holder",
        state: "decocraft:contents",
        lid: "decocraft:lid",
        spills: true,
        contents: [
            { value: "water", item: "minecraft:water_bucket", leaves: "minecraft:bucket" },
            { value: "mushroom_stew", item: "minecraft:mushroom_stew", leaves: "minecraft:bowl" },
            { value: "rabbit_stew", item: "minecraft:rabbit_stew", leaves: "minecraft:bowl" },
        ],
    },

    // Fill the slots
    [HERB_BLOCK]: { kind: "herbs" },
    "decocraft:bottle_rack": {
        kind: "slots",
        item: "minecraft:glass_bottle",
        slots: [
            { state: "decocraft:slot_1", x: 4, y: 2.5 },
            { state: "decocraft:slot_2", x: 0, y: 2.5 },
            { state: "decocraft:slot_3", x: -4, y: 2.5 },
            { state: "decocraft:slot_4", x: 4, y: 7.5 },
            { state: "decocraft:slot_5", x: 0, y: 7.5 },
            { state: "decocraft:slot_6", x: -4, y: 7.5 },
        ],
    },
    "decocraft:pot_rack": {
        kind: "slots",
        slots: [
            { state: "decocraft:fry_pan", x: -4, z: -5 },
            { state: "decocraft:ladle", x: 1.5, z: -5 },
            { state: "decocraft:spatula", x: 5.5, z: -5 },
            { state: "decocraft:pot", x: 4, z: 4 },
        ],
    },

    // Change with a click
    "decocraft:place_setting": { kind: "cycle", state: "decocraft:stage", values: [1, 2, 3, 4], sound: "random.pop" },
    "decocraft:cookbook": { kind: "cycle", state: "decocraft:open", values: [false, true], sound: "item.book.page_turn" },
    "decocraft:oil_lamp": { kind: "cycle", state: "decocraft:lit", values: [false, true] },

    ...WINTER_2026,
};
