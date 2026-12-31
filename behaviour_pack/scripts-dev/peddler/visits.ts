import { Block, Dimension, Player, system, world } from "@minecraft/server";
import { pickSet, SETS } from "./seasons";

export const PEDDLER = "decocraft:peddler";

/** Only true in the test builds of drop/fast-<name> branches: esbuild.js fills it in. */
declare const FAST_VISITS: boolean | undefined;
const FAST = typeof FAST_VISITS !== "undefined" && FAST_VISITS;

/** How often he checks, and how long a Minecraft day is to him, in ticks. In a fast test build, every check is a new day. */
const CHECK = FAST ? 200 : 1200;
const DAY = FAST ? CHECK : 24000;
/**
 * The chance of a visit each Minecraft day: the first day since his last one, the second, and every day after that.
 * The wandering trader's are 2.5%, 5% and 7.5%.
 */
export const CHANCES = [0.035, 0.07, 0.1];
const chance = () => CHANCES[Math.min(read(DAYS), CHANCES.length - 1)];
/** How far from the player he turns up, in blocks. */
const NEAR = 12;
const FAR = 48;
/** How loud his bell is. A sound carries 16 blocks for each 1, so everyone within FAR hears it. */
const BELL = { volume: 4, pitch: 1.4 };

const CLOCK = "decocraft:peddler_clock";
const DAYS = "decocraft:peddler_days";
const DUE = "decocraft:peddler_due";
const read = (key: string) => (world.getDynamicProperty(key) as number | undefined) ?? 0;

const pick = <T>(from: T[]) => from[Math.floor(Math.random() * from.length)];

function standable(ground: Block | undefined): ground is Block {
    if (!ground || ground.isAir || ground.isLiquid || ground.typeId.includes("leaves")) return false;
    return ground.above(1)?.isAir === true && ground.above(2)?.isAir === true;
}

/** Puts him on the surface somewhere around the player. False if there's no good place nearby. */
export function visit(player: Player, dimension: Dimension = player.dimension, set = pickSet()) {
    if (!set) return false;
    for (let attempt = 0; attempt < 10; attempt++) {
        const angle = Math.random() * Math.PI * 2;
        const distance = NEAR + Math.random() * (FAR - NEAR);
        const x = Math.floor(player.location.x + Math.cos(angle) * distance);
        const z = Math.floor(player.location.z + Math.sin(angle) * distance);
        try {
            const ground = dimension.getTopmostBlock({ x, z });
            if (!standable(ground)) continue;
            const spot = { x: x + 0.5, y: ground.y + 1, z: z + 0.5 };
            dimension.spawnEntity(PEDDLER, spot, { spawnEvent: `decocraft:set_${set}` });
            // Two rings, so it isn't mistaken for a village bell
            dimension.playSound("block.bell.hit", spot, BELL);
            system.runTimeout(() => dimension.playSound("block.bell.hit", spot, BELL), 8);
            return true;
        } catch {
            // That spot isn't loaded, so try another
        }
    }
    return false;
}

/** Runs once a minute (every CHECK), and only counts time while someone is playing. */
export function checkForVisit() {
    // He stays home while nothing is on sale
    if (world.getAllPlayers().length === 0 || !pickSet()) return;
    const overworld = world.getDimension("overworld");

    if (!world.getDynamicProperty(DUE)) {
        const clock = read(CLOCK) + CHECK;
        world.setDynamicProperty(CLOCK, clock % DAY);
        if (clock < DAY) return;
        // One of him is enough
        if (!world.gameRules.doMobSpawning || overworld.getEntities({ type: PEDDLER }).length > 0) return;
        if (Math.random() >= chance()) return world.setDynamicProperty(DAYS, read(DAYS) + 1);
        world.setDynamicProperty(DUE, true);
    }

    // Once he's due, he keeps looking for a good spot until he finds one
    const players = overworld.getPlayers();
    if (players.length === 0 || !visit(pick(players))) return;
    world.setDynamicProperty(DUE, undefined);
    world.setDynamicProperty(DAYS, 0);
}

/** What he's up to, for operators: when he might come, or what keeps him away. */
export function status() {
    if (!pickSet()) return "The peddler has nothing on sale right now, so he won't come.";
    if (world.getDynamicProperty(DUE)) return "The peddler is on his way. He's looking for a good place to stand near a player in the Overworld.";
    const here = world.getDimension("overworld").getEntities({ type: PEDDLER })[0];
    if (here) {
        const { x, y, z } = here.location;
        return `The peddler is already here, at ${Math.floor(x)} ${Math.floor(y)} ${Math.floor(z)}. No other one comes until he's gone.`;
    }
    if (!world.gameRules.doMobSpawning) return "The peddler can't come, because the doMobSpawning game rule is off.";
    const left = (DAY - read(CLOCK)) / 20;
    const time = left < 60 ? `${left} seconds` : left < 120 ? "1 minute" : `${Math.floor(left / 60)} minutes`;
    return `The peddler might come in ${time}, with a chance of ${+(chance() * 100).toFixed(1)}%. Time only counts while someone is playing.`;
}

export default function registerPeddler() {
    system.runInterval(checkForVisit, CHECK);

    // For operators: /scriptevent decocraft:peddler, with the name of a set behind it to choose what he brings,
    // or "status" to hear when he might come by himself
    system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity }) => {
        if (id !== PEDDLER || !(sourceEntity instanceof Player)) return;
        if (message.trim() === "status") return sourceEntity.sendMessage(status());
        const set = message ? SETS.find((s) => s === message.trim()) : pickSet();
        if (!set && !message) return sourceEntity.sendMessage(`The peddler has nothing on sale right now. Add a set to bring him anyway: ${SETS.join(" or ")}.`);
        if (!set) return sourceEntity.sendMessage(`The peddler doesn't have a set called "${message}". Try ${SETS.join(" or ")}.`);
        if (!visit(sourceEntity, sourceEntity.dimension, set))
            sourceEntity.sendMessage("The peddler couldn't find a good place to stand near you.");
    });
}
