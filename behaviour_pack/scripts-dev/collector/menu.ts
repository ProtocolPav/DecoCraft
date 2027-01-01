import type { Player, RawMessage } from "@minecraft/server";
import { CustomForm, ObservableBoolean, ObservableString } from "@minecraft/server-ui";
// Test builds have their own pack IDs, so this is always the one that the script is packaged with
import { header as resourcePack } from "../../../resource_pack/manifest.json";
import { lastDay, type SetName, setsOnSale } from "../peddler/seasons";
import { countItems, give, takeItems } from "../utils/inventory";
import { canHandIn, canSpend, deadline, HAND_IN_UNTIL, isOld, isToken, OLD_PER_TOKEN, SPEND_UNTIL, TOKEN, tokens } from "./offer";
// Written by `bun run trades` from every set's price list, so a new set is in his shop as soon as it's out
import shop from "./shop.json";

type Offer = { item: string; amount: number; tokens: number };
/** The page you land on, or the set that a page is about. */
type Page = "start" | SetName;

/** Who has his menu open, since a click can count more than once. */
const open = new Set<string>();

// Colours work in texts and headings, but the game doesn't draw them on buttons
const GOLD = "§6", GREEN = "§a", GREY = "§7", PLAIN = "§r";

/** `bun run icons` draws these. A menu can't show a block by itself. */
const picture = (item: string) => ({
    imageDetails: { imagePackId: resourcePack.uuid, imageSrc: `textures/ui/collector/${item.split(":")[1]}.png` },
});

/** Hands in old blocks for this many Tokens, the ones in the player's hand first. */
function handIn(player: Player, amount: number) {
    if (amount < 1 || !canHandIn() || !takeItems(player, isOld, amount * OLD_PER_TOKEN)) return;
    give(player, TOKEN, amount);
    player.dimension.playSound("random.orb", player.location);
}

function buy(player: Player, { item, amount, tokens: price }: Offer) {
    if (!canSpend() || !takeItems(player, isToken, price)) return;
    give(player, item, amount);
    player.dimension.playSound("random.pop", player.location);
}

/**
 * His menu: trading in old blocks and a button for every set on the first page, and a page for each set with what it costs.
 * It's one form that shows one page at a time, because closing it and opening another would flicker. What it says keeps up
 * with your inventory.
 */
export function openMenu(player: Player) {
    if (open.has(player.id)) return;
    if (!canSpend()) return player.sendMessage("The Collector's offer is over. Thank you for all the old blocks!");

    const updates: (() => void)[] = [];
    const refresh = () => updates.forEach((update) => update());
    const text = (say: () => string) => {
        const value = new ObservableString(say());
        updates.push(() => value.setData(say()));
        return value;
    };
    const when = (is: () => boolean) => {
        const value = new ObservableBoolean(is());
        updates.push(() => value.setData(is()));
        return value;
    };
    const act = (what: () => void) => () => {
        if (!player.isValid) return;
        what();
        refresh();
    };
    const old = () => countItems(player, isOld);
    const purse = () => countItems(player, isToken);
    const worth = () => Math.floor(old() / OLD_PER_TOKEN);
    const balance = text(() => `You have ${GOLD}${tokens(purse())}${PLAIN}`);

    let page: Page = "start";
    const go = (to: Page) => act(() => { page = to; });
    const sets = setsOnSale();

    const form = new CustomForm(player, { translate: "entity.decocraft:collector.name" });
    const start = { visible: when(() => page === "start") };
    // Texts, headings and buttons touch each other by themselves, so there's a spacer between any two of them
    form.label(balance, start).spacer(start).divider(start);
    if (canHandIn()) {
        form.header("Trade in old blocks", start).spacer(start)
            .label(deadline(HAND_IN_UNTIL), start).spacer(start)
            .label(`${GREY}Any ${OLD_PER_TOKEN} mini blocks and mob heads, mixed, make 1 Token. You won't get them back.`, start).spacer(start)
            .label(text(() => `With you: ${worth() ? GREEN : GREY}${old()} old block${old() === 1 ? "" : "s"}`), start).spacer(start)
            .button(`Trade in ${OLD_PER_TOKEN} for 1 Token`, act(() => handIn(player, 1)), { ...start, ...picture(TOKEN), disabled: when(() => worth() < 1) })
            .button(text(() => `Trade in ${worth() * OLD_PER_TOKEN} for ${tokens(worth())}`), act(() => handIn(player, worth())), { ...picture(TOKEN), visible: when(() => page === "start" && worth() > 1) })
            .spacer(start).divider(start);
    }
    form.header("Spend your Tokens", start).spacer(start).label(deadline(SPEND_UNTIL), start).spacer(start);
    for (const set of sets) form.button(title(set), go(set), { ...start, ...picture(shop[set][0].item) });

    for (const set of sets) {
        const here = { visible: when(() => page === set) };
        form.button("Back", go("start"), here).spacer(here).header(title(set), here).spacer(here).label(balance, here);
        const leaves = lastDay(set);
        // Only if that's before Tokens end, or it wouldn't tell you anything
        if (leaves && leaves < SPEND_UNTIL) form.spacer(here).label(deadline(leaves), here);
        const offers: Offer[] = shop[set];
        for (const price of [...new Set(offers.map((o) => o.tokens))].sort((a, b) => a - b)) {
            form.spacer(here).divider(here).label(`${GOLD}${tokens(price)}`, here).spacer(here);
            const poor = when(() => purse() < price);
            for (const offer of offers.filter((o) => o.tokens === price))
                form.button(name(offer), act(() => buy(player, offer)), { ...here, ...picture(offer.item), disabled: poor });
        }
        // Once more at the end, so you don't have to scroll all the way up
        form.spacer(here).divider(here).button("Back", go("start"), here);
    }

    open.add(player.id);
    // It can only fail because the player left or is busy with another screen
    form.closeButton().show().catch(() => {}).finally(() => open.delete(player.id));
}

const title = (set: SetName): RawMessage => ({ translate: `decocraft:set.${set}` });
const name = ({ item, amount }: Offer): RawMessage =>
    ({ rawtext: [{ text: amount > 1 ? `${amount} x ` : "" }, { translate: `tile.${item}.name` }] });
