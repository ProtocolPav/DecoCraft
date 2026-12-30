import type { Prop } from "./ornaments/kinds";
import { KITCHEN } from "./kitchen/props";
import { WINTER_2026 } from "./winter_2026/props";

/** Every block that does something when it's clicked, from all sets. */
export const PROPS: Record<string, Prop> = { ...KITCHEN, ...WINTER_2026 };
