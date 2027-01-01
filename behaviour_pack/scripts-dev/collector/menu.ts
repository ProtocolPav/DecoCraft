import type { Player } from "@minecraft/server";
import { CustomForm, ObservableBoolean, ObservableString } from "@minecraft/server-ui";
import { setsOnSale } from "../peddler/seasons";
import { countItems, give, takeItems } from "../utils/inventory";
import { canHandIn, canSpend, HAND_IN_UNTIL, isOld, isToken, OLD_PER_TOKEN, SPEND_UNTIL, spoken, TOKEN, tokens } from "./offer";
// Written by `bun run trades` from every set's price list, so a new set is in his shop as soon as it's out
import shop from "./shop.json";

/** Who has his menu open, since a click can count more than once. */
const open = new Set<string>();

/** Hands in old blocks for this many Tokens, the ones in the player's hand first. */
function handIn(player: Player, amount: number) {
    if (amount < 1 || !canHandIn() || !takeItems(player, isOld, amount * OLD_PER_TOKEN)) return;
    give(player, TOKEN, amount);
    player.dimension.playSound("random.orb", player.location);
}

function buy(player: Player, { item, amount, tokens: price }: { item: string; amount: number; tokens: number }) {
    if (!canSpend() || !takeItems(player, isToken, price)) return;
    give(player, item, amount);
    player.dimension.playSound("random.pop", player.location);
}

/** His one menu: old blocks for Tokens at the top, and everything that's on sale below. What it says keeps up with your inventory. */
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

    const form = new CustomForm(player, { translate: "entity.decocraft:collector.name" });
    form.label(text(() => `You have ${tokens(purse())}.`));
    if (canHandIn()) {
        form.header("Old blocks")
            .label(`Any ${OLD_PER_TOKEN} mini blocks and mob heads make 1 Token, until ${spoken(HAND_IN_UNTIL)}. You can mix them, and you don't get them back.`)
            .label(text(() => `You have ${old()} of them with you.`))
            .button(`Hand in ${OLD_PER_TOKEN} for 1 Token`, act(() => handIn(player, 1)), { disabled: when(() => worth() < 1) })
            .button(text(() => `Hand in ${worth() * OLD_PER_TOKEN} for ${tokens(worth())}`), act(() => handIn(player, worth())), { visible: when(() => worth() > 1) });
    } else {
        form.label(`I don't take old blocks any more, but you can spend your Tokens until ${spoken(SPEND_UNTIL)}.`);
    }
    for (const set of setsOnSale()) {
        form.divider().header({ translate: `decocraft:itemGroup.name.${set}` });
        for (const offer of shop[set]) {
            const label = { rawtext: [{ text: offer.amount > 1 ? `${offer.amount} x ` : "" }, { translate: `tile.${offer.item}.name` }, { text: `: ${tokens(offer.tokens)}` }] };
            form.button(label, act(() => buy(player, offer)), { disabled: when(() => purse() < offer.tokens) });
        }
    }

    open.add(player.id);
    // It can only fail because the player left or is busy with another screen
    form.closeButton().show().catch(() => {}).finally(() => open.delete(player.id));
}
