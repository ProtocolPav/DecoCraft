import registerKitchen from "./kitchen";
import registerPeddler from "./peddler/visits";
import { registerPotting } from "./winter_2026/potting";
import { PROPS } from "./kitchen/props";

registerKitchen();
registerPeddler();
registerPotting(PROPS);
