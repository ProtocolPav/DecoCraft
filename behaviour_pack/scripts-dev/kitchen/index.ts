import { system, world } from "@minecraft/server";
import { BUCKETS, HERB_BLOCK, POT, PROPS } from "./props";
import { interact } from "./interact";
import { placeHerb, repairHerb } from "./herbs";
import { dropContents } from "./drops";
import { heldItem } from "../utils/inventory";
import { layWreath } from "../winter_2026/candles";

export default function registerKitchen() {
    system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
        blockComponentRegistry.registerCustomComponent("decocraft:prop", {
            beforeOnPlayerPlace(event) {
                if (event.permutationToPlace.type.id === HERB_BLOCK) placeHerb(event);
                layWreath(event);
            },
            onPlayerInteract({ block, player, faceLocation }) {
                const prop = PROPS[block.typeId];
                if (prop && player) interact(prop, block, player, faceLocation);
            },
            onBreak(event) {
                dropContents(event);
            },
        });
    });

    // Buckets don't reach onPlayerInteract reliably (the game skips it for empty ones), so the pot listens for them here
    world.beforeEvents.playerInteractWithBlock.subscribe((event) => {
        if (event.block.typeId !== POT || !event.itemStack || !BUCKETS.has(event.itemStack.typeId)) return;
        if (event.player.isSneaking) return;
        event.cancel = true;
        if (!event.isFirstEvent) return;
        const { block, player, faceLocation } = event;
        system.run(() => {
            if (block.isValid && block.typeId === POT) interact(PROPS[POT], block, player, faceLocation);
        });
    });

    // A safety net: never leave an invisible, empty herb block behind
    world.afterEvents.playerPlaceBlock.subscribe(({ block, player }) => {
        if (block.typeId === HERB_BLOCK) repairHerb(block, heldItem(player)?.typeId);
    });
}
