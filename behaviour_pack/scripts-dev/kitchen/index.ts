import { system, world } from "@minecraft/server";
import { heldItem } from "../utils/inventory";
import { placeHerb, repairHerb } from "./herbs";
import { HERB_BLOCK } from "./props";

export default function registerKitchen() {
    system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) =>
        blockComponentRegistry.registerCustomComponent("decocraft:herbs", { beforeOnPlayerPlace: placeHerb }));

    // A safety net: never leave an invisible, empty herb block behind
    world.afterEvents.playerPlaceBlock.subscribe(({ block, player }) => {
        if (block.typeId === HERB_BLOCK) repairHerb(block, heldItem(player)?.typeId);
    });
}
