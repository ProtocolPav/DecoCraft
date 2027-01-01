import { Block, Dimension, Entity, Player, system, world } from "@minecraft/server";
import { pickSet, SETS } from "./seasons";

export const PEDDLER = "decocraft:peddler";

const MINUTE = 1200;
const DAY = 24000;
/**
 * The chance of a visit each Minecraft day: the first day since his last one, the second, and every day after that.
 * On Bedrock, the wandering trader's seem to be 0%, 25%, 50% and 75%. Mojang doesn't say, but others measured them. The wiki's
 * 2.5%, 5% and 7.5% don't fit that.
 */
export const CHANCES = [0.05, 0.1, 0.2];
const chance = () => CHANCES[Math.min(read(DAYS), CHANCES.length - 1)];
/** How far from the player he turns up, in blocks. It's the wandering trader's distance outside of villages. */
const AWAY = 24;
/** How many spots he tries each time. */
const TRIES = 10;
/** While a player is this close to him, in blocks, he doesn't leave. It's the same number as in his minecraft:despawn. */
const COMPANY = 24;

const CLOCK = "decocraft:peddler_clock";
const DAYS = "decocraft:peddler_days";
const DUE = "decocraft:peddler_due";
/** The one that came last, by himself. Those have a tag, so the ones that operators bring are left alone. */
const LATEST = "decocraft:peddler_latest";
const VISITOR = "decocraft:visitor";
/** For operators: how often he came by himself, and when and where that was last. Time is in minutes that someone was playing. */
const PLAYED = "decocraft:peddler_played";
const VISITS = "decocraft:peddler_visits";
const LAST_TIME = "decocraft:peddler_last_time";
const LAST_PLACE = "decocraft:peddler_last_place";
const read = (key: string) => (world.getDynamicProperty(key) as number | undefined) ?? 0;

const pick = <T>(from: T[]) => from[Math.floor(Math.random() * from.length)];

function standable(ground: Block | undefined): ground is Block {
    if (!ground || ground.isAir || ground.isLiquid || ground.typeId.includes("leaves")) return false;
    return ground.above(1)?.isAir === true && ground.above(2)?.isAir === true;
}

/** Puts him on the surface somewhere around the player. Undefined if there's no good place. */
export function visit(player: Player, dimension: Dimension = player.dimension, set = pickSet()): Entity | undefined {
    if (!set) return;
    for (let attempt = 0; attempt < TRIES; attempt++) {
        const angle = Math.random() * Math.PI * 2;
        const x = Math.floor(player.location.x + Math.cos(angle) * AWAY);
        const z = Math.floor(player.location.z + Math.sin(angle) * AWAY);
        try {
            const ground = dimension.getTopmostBlock({ x, z });
            if (!standable(ground)) continue;
            return dimension.spawnEntity(PEDDLER, { x: x + 0.5, y: ground.y + 1, z: z + 0.5 }, { spawnEvent: `decocraft:set_${set}` });
        } catch {
            // That spot isn't loaded, so try another
        }
    }
}

/** The one that came last, if he's still there and his chunk is loaded. */
const latest = () => {
    const id = world.getDynamicProperty(LATEST) as string | undefined;
    return id ? world.getEntity(id) : undefined;
};
const hasCompany = (peddler: Entity) => peddler.dimension.getPlayers({ location: peddler.location, maxDistance: COMPANY }).length > 0;

/**
 * Tells every visitor but the latest to leave, which they do once nobody is close. Chunks that aren't loaded can't be reached,
 * so one who was left behind in them only hears it when someone comes back.
 */
function sendOldOnesHome(overworld: Dimension) {
    for (const old of overworld.getEntities({ type: PEDDLER, tags: [VISITOR] }))
        if (old.id !== world.getDynamicProperty(LATEST)) old.triggerEvent("decocraft:leave");
}

/** Runs once a minute, and only counts time while someone is playing. */
export function checkForVisit() {
    if (world.getAllPlayers().length === 0) return;
    const overworld = world.getDimension("overworld");
    world.setDynamicProperty(PLAYED, read(PLAYED) + 1);
    sendOldOnesHome(overworld);
    // He stays home while nothing is on sale
    if (!pickSet()) return;

    const players = overworld.getPlayers();
    if (!world.getDynamicProperty(DUE)) {
        const clock = read(CLOCK) + MINUTE;
        world.setDynamicProperty(CLOCK, clock % DAY);
        if (clock < DAY || !world.gameRules.doMobSpawning) return;
        if (Math.random() >= chance()) return world.setDynamicProperty(DAYS, read(DAYS) + 1);
        // Like the wandering trader: with nobody in the Overworld to visit, this one is lost and the chances start over
        if (players.length === 0) return world.setDynamicProperty(DAYS, 0);
        world.setDynamicProperty(DUE, true);
    }

    // Once he's due, he keeps trying until there's a good spot and nobody is busy with the last one
    const last = latest();
    if (players.length === 0 || !world.gameRules.doMobSpawning || (last && hasCompany(last))) return;
    const peddler = visit(pick(players), overworld);
    if (!peddler) return;
    peddler.addTag(VISITOR);
    world.setDynamicProperty(LATEST, peddler.id);
    world.setDynamicProperty(DUE, undefined);
    world.setDynamicProperty(DAYS, 0);
    world.setDynamicProperty(VISITS, read(VISITS) + 1);
    world.setDynamicProperty(LAST_TIME, read(PLAYED));
    world.setDynamicProperty(LAST_PLACE, place(peddler));
    sendOldOnesHome(overworld);
}

const place = ({ location: { x, y, z } }: Entity) => `${Math.floor(x)} ${Math.floor(y)} ${Math.floor(z)}`;

/** When he might come, or what keeps him away. */
function next() {
    if (!pickSet()) return "The peddler has nothing on sale right now, so he won't come.";
    if (!world.gameRules.doMobSpawning) return "The peddler can't come, because the doMobSpawning game rule is off.";
    const last = latest();
    if (world.getDynamicProperty(DUE)) return last && hasCompany(last)
        ? `The peddler is on his way, but he waits until nobody is within ${COMPANY} blocks of the last one.`
        : "The peddler is on his way. He's looking for a good place to stand near a player in the Overworld.";
    const minutes = (DAY - read(CLOCK)) / MINUTE;
    return `The peddler might come in ${minutes} minute${minutes === 1 ? "" : "s"}, with a chance of ${+(chance() * 100).toFixed(1)}%. Time only counts while someone is playing.`;
}

/** How often he has come by himself so far. */
function history() {
    const visits = read(VISITS), last = latest();
    if (!visits) return "He hasn't come by himself since this is being counted.";
    const ago = read(PLAYED) - read(LAST_TIME), time = ago < 60 ? `${ago} minute${ago === 1 ? "" : "s"}` : `${+(ago / 60).toFixed(1)} hours`;
    return `He has come ${visits} time${visits === 1 ? "" : "s"} by himself. The last time was ${time} of play ago, at ${world.getDynamicProperty(LAST_PLACE)}.${last ? ` Right now he's at ${place(last)}.` : ""}`;
}

/** What he's up to, for operators. */
export const status = () => `${next()} ${history()}`;

export default function registerPeddler() {
    system.runInterval(checkForVisit, MINUTE);

    // For operators: /scriptevent decocraft:peddler, with the name of a set behind it to choose what he brings,
    // or "status" to hear when he might come by himself and how often he has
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
