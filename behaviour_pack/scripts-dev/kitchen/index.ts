import { system, world } from "@minecraft/server";
import { HERB_BLOCK, PROPS } from "./props";
import { interact } from "./interact";
import { placeHerb, repairHerb } from "./herbs";
import { dropContents } from "./drops";
import { heldItem } from "../utils/inventory";

export default function registerKitchen() {
    system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
        blockComponentRegistry.registerCustomComponent("decocraft:prop", {
            beforeOnPlayerPlace(event) {
                if (event.permutationToPlace.type.id === HERB_BLOCK) placeHerb(event);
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

    // A safety net: never leave an invisible, empty herb block behind
    world.afterEvents.playerPlaceBlock.subscribe(({ block, player }) => {
        if (block.typeId === HERB_BLOCK) repairHerb(block, heldItem(player)?.typeId);
    });
}
