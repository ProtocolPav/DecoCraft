import { GameMode, Player, system, world } from "@minecraft/server";
import { openMenu } from "./menu";

export const COLLECTOR = "decocraft:collector";
/** How close you have to be to send him away, in blocks. */
const NEAR = 8;

export default function registerCollector() {
    world.beforeEvents.playerInteractWithEntity.subscribe((event) => {
        if (event.target.typeId !== COLLECTOR) return;
        // Whatever is in the player's hand stays there, so a mini block isn't placed by accident
        event.cancel = true;
        const { player } = event;
        system.run(() => openMenu(player));
    });

    // Nothing hurts him, but like an NPC he's gone with one hit from a player in Creative
    world.afterEvents.entityHitEntity.subscribe(({ damagingEntity, hitEntity }) => {
        if (hitEntity.typeId !== COLLECTOR || !(damagingEntity instanceof Player) || damagingEntity.getGameMode() !== GameMode.Creative) return;
        if (!hitEntity.kill()) hitEntity.remove();
    });

    // For operators: /scriptevent decocraft:collector puts him where you stand, facing the way you do, and "remove" takes him away
    system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity }) => {
        if (id !== COLLECTOR || !(sourceEntity instanceof Player)) return;
        const { dimension, location } = sourceEntity;
        if (message.trim() === "remove") {
            const [nearest] = dimension.getEntities({ type: COLLECTOR, location, maxDistance: NEAR, closest: 1 });
            nearest?.remove();
            return sourceEntity.sendMessage(nearest ? "The Collector has left." : `There's no Collector within ${NEAR} blocks of you.`);
        }
        if (message.trim()) return sourceEntity.sendMessage('Leave the message empty to place the Collector, or use "remove" to take the nearest one away.');
        dimension.spawnEntity(COLLECTOR, location, { initialRotation: sourceEntity.getRotation().y });
    });
}
