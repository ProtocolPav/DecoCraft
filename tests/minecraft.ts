// A small stand-in for the parts of @minecraft/server that DecoCraft uses, reading the real block files for their states.
import { mock } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";

type Value = string | number | boolean;
const blocks = new Map<string, Record<string, Value[]>>();
for (const file of readdirSync("behaviour_pack/blocks", { recursive: true }) as string[]) {
    if (!file.endsWith(".json")) continue;
    const { description } = JSON.parse(readFileSync(`behaviour_pack/blocks/${file}`, "utf8"))["minecraft:block"];
    const states: Record<string, Value[]> = { ...description.states };
    for (const trait of Object.values<any>(description.traits ?? {}))
        for (const s of trait.enabled_states) states[s] = s.endsWith("block_face") ? ["up", "north", "south", "east", "west"] : ["north", "south", "east", "west"];
    blocks.set(description.identifier, states);
}
const VANILLA_BLOCKS = new Set(["dirt", "torch", "red_wool", "cake", "flower_pot", "white_carpet", "candle", "red_candle", "light_blue_candle"].map((id) => `minecraft:${id}`));
const STACK: Record<string, number> = { "minecraft:cake": 1, "minecraft:egg": 16, "minecraft:bucket": 16, "minecraft:water_bucket": 1, "minecraft:mushroom_stew": 1, "minecraft:rabbit_stew": 1 };

class BlockPermutation {
    constructor(readonly type: { id: string }, private values: Record<string, Value>) {}
    static resolve(id: string, values: Record<string, Value> = {}) {
        const states = blocks.get(id) ?? {};
        return new BlockPermutation({ id }, { ...Object.fromEntries(Object.entries(states).map(([k, v]) => [k, v[0]])), ...values });
    }
    getAllStates() { return { ...this.values }; }
    getState(name: string) { return this.values[name]; }
    withState(name: string, value: Value) {
        // Minecraft throws for these too
        if (!blocks.get(this.type.id)?.[name]?.includes(value)) throw new Error(`${this.type.id}: ${name} can't be ${value}`);
        return new BlockPermutation(this.type, { ...this.values, [name]: value });
    }
}
class ItemStack {
    constructor(readonly typeId: string, public amount = 1) {}
    get maxAmount() { return STACK[this.typeId] ?? 64; }
    wear = { damage: 0, maxDurability: 64, getDamageChance: () => 100 };
    getComponent(name: string) { return name === "minecraft:durability" && /flint_and_steel|_axe$/.test(this.typeId) ? this.wear : undefined; }
}
export class Player {
    id = "steve"; isSneaking = false; isValid = true; selectedSlotIndex = 0; location = { x: 0, y: 0, z: 0 };
    items: (ItemStack | undefined)[] = Array(36).fill(undefined);
    constructor(readonly dimension: Dimension, public mode = "Survival") {}
    messages: string[] = [];
    sendMessage(m: string) { this.messages.push(m); }
    getGameMode() { return this.mode; }
    getRotation() { return { x: 0, y: 90 }; }
    getComponent() {
        const items = this.items;
        return { container: {
            size: items.length,
            getSlot: (i: number) => ({
                hasItem: () => !!items[i], getItem: () => items[i], setItem: (s?: ItemStack) => { items[i] = s; },
                get amount() { return items[i]!.amount; }, set amount(n) { items[i]!.amount = n; },
            }),
            addItem: (s: ItemStack) => {
                for (const same of items.filter((o) => o?.typeId === s.typeId && o.amount < o.maxAmount)) {
                    const fits = Math.min(s.amount, same!.maxAmount - same!.amount);
                    same!.amount += fits;
                    s.amount -= fits;
                    if (!s.amount) return;
                }
                const free = items.findIndex((o, i) => !o && i > 0); // keep the hand empty, for clearer tests
                if (free < 0) return s;
                items[free] = s;
            },
        } };
    }
    hold(typeId?: string, amount = 1) { this.items[0] = typeId ? new ItemStack(typeId, amount) : undefined; return this; }
    count(typeId: string) { return this.items.reduce((n, i) => n + (i?.typeId === typeId ? i.amount : 0), 0); }
}
export class Dimension {
    dropped: Record<string, number> = {};
    sounds: string[] = [];
    particles: { id: string; at: { x: number; y: number; z: number } }[] = [];
    /** What's around the block that's being tested, by where it is. */
    blocks = new Map<string, { typeId: string }>();
    getBlock({ x, y, z }: { x: number; y: number; z: number }) { return this.blocks.get(`${x} ${y} ${z}`); }
    playSound(s: string) { this.sounds.push(s); }
    spawnParticle(id: string, at: { x: number; y: number; z: number }) { this.particles.push({ id, at }); }
    spawnItem(s: ItemStack) {
        if (s.amount > s.maxAmount) throw new Error(`${s.typeId}: too many in one stack`);
        this.dropped[s.typeId] = (this.dropped[s.typeId] ?? 0) + s.amount;
    }
}
export class Block {
    isValid = true; isWaterlogged = false; x = 0; y = 0; z = 0;
    constructor(readonly dimension: Dimension, public permutation: BlockPermutation) {}
    get typeId() { return this.permutation.type.id; }
    center() { return { x: 0.5, y: 0.5, z: 0.5 }; }
    private next(x: number, y: number, z: number): any { return this.dimension.getBlock({ x: this.x + x, y: this.y + y, z: this.z + z }); }
    north() { return this.next(0, 0, -1); }
    south() { return this.next(0, 0, 1); }
    east() { return this.next(1, 0, 0); }
    west() { return this.next(-1, 0, 0); }
    above() { return this.next(0, 1, 0); }
    below() { return this.next(0, -1, 0); }
    setPermutation(p: BlockPermutation) {
        // Another block pushes the water out
        if (p.type.id !== this.typeId) this.isWaterlogged = false;
        this.permutation = p;
    }
    setWaterlogged(wet: boolean) { this.isWaterlogged = wet; }
    setType(id: string) { this.permutation = BlockPermutation.resolve(id); }
}
export const handlers: Record<string, any> = {};
/** By name, and the one that handles clicks on its own. */
export const components: Record<string, any> = {};
export let component: any;
const event = (name: string) => {
    const all: any[] = [];
    handlers[name] = (e: any) => all.forEach((fn) => fn(e));
    return { subscribe: (fn: any) => { all.push(fn); } };
};
export const properties = new Map<string, unknown>();
/** The overworld as the peddler sees it: `ground` decides what's on the surface at each spot. */
const apart = (a: any, b: any) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
let spawned = 0;
export const overworld = {
    players: [] as Player[], /** Who is in the Nether or the End. */ elsewhere: [] as Player[], peddlers: [] as any[], sounds: [] as string[],
    /** Mobs in chunks that aren't loaded: still there, but out of reach. */
    unloaded: new Set<any>(),
    playSound: (s: string) => { overworld.sounds.push(s); },
    ground: (_: { x: number; z: number }): any => solid(),
    getPlayers: (q?: any) => overworld.players.filter((p) => !q || apart(p.location, q.location) <= q.maxDistance),
    getEntities: (q: any = {}) => overworld.peddlers.filter((p) => !overworld.unloaded.has(p) && (!p.typeId || !q.type || p.typeId === q.type) && (q.tags ?? []).every((t: string) => p.tags.includes(t))),
    getTopmostBlock: (at: { x: number; z: number }) => overworld.ground(at),
    spawnEntity: (typeId: string, at: any, options?: any) => {
        const mob = {
            id: `${++spawned}`, typeId, at, location: at, dimension: overworld, event: options?.spawnEvent, turned: options?.initialRotation, tags: [] as string[],
            addTag: (t: string) => { mob.tags.push(t); },
            kill: () => { mob.remove(); return true; },
            remove: () => { overworld.peddlers.splice(overworld.peddlers.indexOf(mob), 1); },
            // What peddler.json does: once he's told to leave, he's gone as soon as nobody is within 24 blocks
            triggerEvent: (e: string) => { if (e === "decocraft:leave" && !overworld.getPlayers({ location: mob.location, maxDistance: 24 }).length) mob.remove(); },
        };
        overworld.peddlers.push(mob);
        return mob;
    },
};
export const solid = (typeId = "minecraft:grass_block", more = {}) =>
    ({ typeId, y: 64, isAir: false, isLiquid: false, above: () => ({ isAir: true }), ...more });
/** What waits for a timer; run them to let time pass. */
export const timers: (() => void)[] = [];
export const system = {
    currentTick: 0, run: (fn: () => void) => fn(), runInterval: () => 0, runTimeout: (fn: () => void) => { timers.push(fn); return 0; },
    beforeEvents: { startup: event("startup") }, afterEvents: { scriptEventReceive: event("command") },
};
/** The time of day in the world. */
export const clock = { time: 0 };
export const world = { getEntity: (id: string) => overworld.peddlers.find((p) => p.id === id && !overworld.unloaded.has(p)), getTimeOfDay: () => clock.time, gameRules: { doTileDrops: true, doMobSpawning: true },
    getDynamicProperty: (k: string) => properties.get(k), setDynamicProperty: (k: string, v: unknown) => { v === undefined ? properties.delete(k) : properties.set(k, v); },
    getAllPlayers: () => [...overworld.players, ...overworld.elsewhere], getDimension: () => overworld, beforeEvents: { playerInteractWithBlock: event("interact"), playerInteractWithEntity: event("talk") }, afterEvents: { playerPlaceBlock: event("placed"), entityHitEntity: event("hit") } };

mock.module("@minecraft/server", () => ({
    BlockTypes: { get: (id: string) => VANILLA_BLOCKS.has(id) || blocks.has(id) ? { id } : undefined },
    MolangVariableMap: class { setColorRGB() {} setVector3() {} },
    BlockPermutation, ItemStack, Player, system, world, GameMode: { Creative: "Creative", Survival: "Survival" },
    EntityComponentTypes: { Inventory: "minecraft:inventory" },
    ItemComponentTypes: { Durability: "minecraft:durability", Enchantable: "minecraft:enchantable" },
}));

// The menus, as far as DecoCraft uses them: what was added to a form, with what it says right now
class Observable { constructor(private data: any) {} getData() { return this.data; } setData(data: any) { this.data = data; } }
const now = (v: any) => v instanceof Observable ? v.getData() : v;
const shown = (x: { options: any }) => now(x.options.visible) !== false;
const plain = (v: any): string => { const t = now(v); return typeof t === "string" ? t : (t.rawtext ?? [t]).map((r: any) => r.text ?? r.translate).join(""); };
export class Form {
    texts: { text: any; options: any }[] = []; buttons: { label: any; click: () => void; options: any }[] = [];
    close!: () => void;
    constructor(readonly player: Player, readonly title: any) {}
    label(text: any, options: any = {}) { this.texts.push({ text, options }); return this; }
    header(text: any, options: any = {}) { return this.label(text, options); }
    spacer() { return this; }
    divider() { return this; }
    closeButton() { return this; }
    button(label: any, click: () => void, options: any = {}) { this.buttons.push({ label, click, options }); return this; }
    show() { forms.push(this); return new Promise<void>((done) => { this.close = done; }); }
    /** The texts you can see, without their colours. */
    get says() { return this.coloured.map((t) => t.replace(/§./g, "")); }
    get coloured() { return this.texts.filter(shown).map((t) => plain(t.text)); }
    /** The buttons you can see, and whether they can be pressed. */
    get offers() { return Object.fromEntries(this.buttons.filter(shown).map((b) => [plain(b.label), now(b.options.disabled) !== true])); }
    /** Presses a button like a slow player would: even if it has been turned off in the meantime. */
    press(start: string) { const named = this.buttons.filter((x) => plain(x.label).startsWith(start)), b = named.find(shown) ?? named[0]; if (!b) throw new Error(`no button "${start}"`); b.click(); }
}
/** Every menu that was opened. */
export const forms: Form[] = [];
mock.module("@minecraft/server-ui", () => ({ CustomForm: Form, ObservableString: Observable, ObservableBoolean: Observable }));
await import("../behaviour_pack/scripts-dev/main");
handlers.startup({ blockComponentRegistry: { registerCustomComponent: (name: string, c: any) => { components[name] = c; } } });

component = components["decocraft:prop"];

export function setup(id: string, states: Record<string, Value> = {}, mode?: string) {
    const dimension = new Dimension();
    const player = new Player(dimension, mode);
    const block = new Block(dimension, BlockPermutation.resolve(id, states));
    const click = (faceLocation?: { x: number; y: number; z: number }) => {
        system.currentTick += 10;
        const e = { block, player, faceLocation, itemStack: player.items[0], isFirstEvent: true, cancel: false };
        handlers.interact(e);
        if (!e.cancel) component.onPlayerInteract(e);
        return e;
    };
    const smash = () => {
        component.onBreak({ block, dimension, brokenBlockPermutation: block.permutation, entitySource: player });
        return dimension.dropped;
    };
    const state = (name: string) => block.permutation.getState(`decocraft:${name}`);
    return { player, block, click, smash, state, dimension };
}
export { blocks, BlockPermutation };
