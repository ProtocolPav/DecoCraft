import registerKitchen from "./kitchen";
import registerPeddler from "./peddler/visits";
import { registerPotting } from "./winter_2026/potting";
import { registerCandles } from "./winter_2026/candles";
import { interact } from "./kitchen/interact";
import { PROPS } from "./kitchen/props";

registerKitchen();
registerPeddler();
registerPotting(PROPS);
registerCandles(PROPS, interact);
