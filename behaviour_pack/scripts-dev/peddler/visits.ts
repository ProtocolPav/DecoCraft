import { Block, Dimension, Player, system, world } from "@minecraft/server";
import { pickSet, SETS } from "./seasons";

export const PEDDLER = "decocraft:peddler";

const MINUTE = 1200;
const DAY = 24000;
/**
 * The chance of a visit each Minecraft day: the first day since his last one, the second, and every day after that.
 * The wandering trader's are 2.5%, 5% and 7.5%.
 */
export const CHANCES = [0.035, 0.07, 0.1];
/** How far from the player he turns up, in blocks. */
const NEAR = 12;
const FAR = 48;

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
            dimension.spawnEntity(PEDDLER, { x: x + 0.5, y: ground.y + 1, z: z + 0.5 }, { spawnEvent: `decocraft:set_${set}` });
            return true;
        } catch {
            // That spot isn't loaded, so try another
        }
    }
    return false;
}

/** Runs once a minute, and only counts time while someone is playing. */
export function checkForVisit() {
    // He stays home while nothing is on sale
    if (world.getAllPlayers().length === 0 || !pickSet()) return;
    const overworld = world.getDimension("overworld");

    if (!world.getDynamicProperty(DUE)) {
        const clock = read(CLOCK) + MINUTE;
        world.setDynamicProperty(CLOCK, clock % DAY);
        if (clock < DAY) return;
        // One of him is enough
        if (!world.gameRules.doMobSpawning || overworld.getEntities({ type: PEDDLER }).length > 0) return;
        const days = read(DAYS);
        if (Math.random() >= CHANCES[Math.min(days, CHANCES.length - 1)]) return world.setDynamicProperty(DAYS, days + 1);
        world.setDynamicProperty(DUE, true);
    }

    // Once he's due, he keeps looking for a good spot until he finds one
    const players = overworld.getPlayers();
    if (players.length === 0 || !visit(pick(players))) return;
    world.setDynamicProperty(DUE, undefined);
    world.setDynamicProperty(DAYS, 0);
}

export default function registerPeddler() {
    system.runInterval(checkForVisit, MINUTE);

    // For operators: /scriptevent decocraft:peddler, with the name of a set behind it to choose what he brings
    system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity }) => {
        if (id !== PEDDLER || !(sourceEntity instanceof Player)) return;
        const set = message ? SETS.find((s) => s === message.trim()) : pickSet();
        if (!set && !message) return sourceEntity.sendMessage(`The peddler has nothing on sale right now. Add a set to bring him anyway: ${SETS.join(" or ")}.`);
        if (!set) return sourceEntity.sendMessage(`The peddler doesn't have a set called "${message}". Try ${SETS.join(" or ")}.`);
        if (!visit(sourceEntity, sourceEntity.dimension, set))
            sourceEntity.sendMessage("The peddler couldn't find a good place to stand near you.");
    });
}
