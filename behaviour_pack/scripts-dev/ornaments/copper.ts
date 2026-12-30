import { Block, BlockComponentRandomTickEvent, BlockPermutation, MolangVariableMap, Player } from "@minecraft/server";
import { damageHeld, useHeld } from "../utils/inventory";
import { Copper, copperOf, idOf, STAGES } from "./stages";

const MINECRAFTS = /^minecraft:(exposed_|weathered_|oxidized_)?(copper_(block|grate|bulb|door|trapdoor|bars|chain|chest|lantern|golem_statue)|chiseled_copper|(double_)?cut_copper(_slab|_stairs)?|lightning_rod)$/;
const AXE = /^minecraft:\w+_axe$/;

/** How often a random tick gets as far as looking at the copper around it, and how far it looks: Minecraft's own numbers. */
const CHANCE = 64 / 1125;
const REACH = 4;

/** Changes the copper and nothing else: it keeps its candle, its light and the way it faces. */
function become(block: Block, version: Copper) {
    const wet = block.isWaterlogged;
    block.setPermutation(BlockPermutation.resolve(idOf(version), block.permutation.getAllStates()));
    if (wet && !block.isWaterlogged) block.setWaterlogged(true);
}

/** The sound and the sparkles Minecraft's copper has for it. The colours are red, green and blue from 0 to 1. */
function show(block: Block, sound: string, [red, green, blue]: number[]) {
    const { x, y, z } = block, near = () => Math.random() - 0.5;
    block.dimension.playSound(sound, block.center());
    for (let i = 0; i < 12; i++) {
        const look = new MolangVariableMap();
        look.setColorRGB("variable.color", { red, green, blue });
        look.setVector3("variable.direction", { x: near(), y: near(), z: near() });
        block.dimension.spawnParticle("minecraft:wax_particle", { x: x + 0.5 + near(), y: y + 0.5 + near(), z: z + 0.5 + near() }, look);
    }
}
const ORANGE = [0.91, 0.55, 0.08], WHITE = [1, 0.9, 1], GREEN = [0.43, 0.77, 0.62];

/** Honeycomb waxes it. An axe takes the wax off first, and then one stage at a time. Says whether it was used for that. */
export function waxOrScrape(block: Block, player: Player, held: string) {
    const honeycomb = held === "minecraft:honeycomb";
    if (!honeycomb && !AXE.test(held)) return false;
    const now = copperOf(block.typeId);
    if (!now) return false;
    if (honeycomb) {
        if (now.waxed) return true;
        useHeld(player);
        become(block, { ...now, waxed: true });
        show(block, "copper.wax.on", ORANGE);
    } else if (now.waxed || now.stage > 0) {
        damageHeld(player);
        become(block, now.waxed ? { ...now, waxed: false } : { ...now, stage: now.stage - 1 });
        if (now.waxed) show(block, "copper.wax.off", WHITE);
        else show(block, "scrape", GREEN);
    }
    return true;
}

/** How far a block has oxidized, from 0 to 3. Waxed copper doesn't count, and neither does anything that isn't copper. */
function stageOf(typeId: string) {
    const stage = typeId.match(MINECRAFTS);
    if (stage) return STAGES.indexOf(stage[1] ?? "");
    const ours = copperOf(typeId);
    return ours && !ours.waxed ? ours.stage : undefined;
}

function* around({ dimension, x, y, z }: Block) {
    for (let dx = -REACH; dx <= REACH; dx++)
        for (let dy = Math.abs(dx) - REACH; dy <= REACH - Math.abs(dx); dy++) {
            const left = REACH - Math.abs(dx) - Math.abs(dy);
            for (let dz = -left; dz <= left; dz++) {
                if (!dx && !dy && !dz) continue;
                let near: Block | undefined;
                try { near = dimension.getBlock({ x: x + dx, y: y + dy, z: z + dz }); } catch { /* above or below the world */ }
                if (near) yield near;
            }
        }
}

/** Only copper that can still oxidize has this. It waits for the copper around it, so a group turns green together. */
export function oxidize({ block }: BlockComponentRandomTickEvent) {
    if (Math.random() >= CHANCE) return;
    const now = copperOf(block.typeId);
    if (!now || now.waxed || now.stage >= STAGES.length - 1) return;
    let near = 0, further = 0;
    for (const { typeId } of around(block)) {
        const stage = stageOf(typeId);
        if (stage === undefined) continue;
        if (stage < now.stage) return;
        near++;
        if (stage > now.stage) further++;
    }
    const share = (further + 1) / (near + 1);
    if (Math.random() < share * share * (now.stage ? 1 : 0.75)) become(block, { ...now, stage: now.stage + 1 });
}
