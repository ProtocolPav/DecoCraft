import { beforeEach, expect, setSystemTime, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { forms, handlers, overworld, Player } from "./minecraft";

// Loaded after the stand-in for the game's API is in place
const { deadline, HAND_IN_UNTIL, SPEND_UNTIL, spoken } = await import("../behaviour_pack/scripts-dev/collector/offer");
const { SETS, setsOnSale } = await import("../behaviour_pack/scripts-dev/peddler/seasons");
const shop = JSON.parse(readFileSync("behaviour_pack/scripts-dev/collector/shop.json", "utf8"));

const GRASS = "fmb:grass_block_spawn_egg", COW = "fmh:cow_spawn_egg", TOKEN = "decocraft:token";
let player: Player, dropped: Record<string, number>;
const talk = (target = "decocraft:collector") => {
    const e = { target: { typeId: target }, player, cancel: false };
    handlers.talk(e);
    return e;
};
/** Everything in the player's inventory, slot by slot from the hand. */
const carry = (...items: [string, number][]) => {
    player.hold();
    items.forEach(([id, amount], i) => { const slot = i; player.items[slot] = new Player(overworld as any).hold(id, amount).items[0]; });
};

beforeEach(async () => {
    forms.at(-1)?.close();
    await new Promise((done) => setTimeout(done)); // let him notice that the last menu was closed
    forms.length = 0;
    setSystemTime(new Date("2027-01-15T12:00:00Z"));
    dropped = {};
    overworld.peddlers = [];
    player = new Player({ ...overworld, spawnItem: (s: any) => { dropped[s.typeId] = (dropped[s.typeId] ?? 0) + s.amount; } } as any);
});

test("16 old blocks make a Token, with mini blocks and mob heads mixed", () => {
    carry([GRASS, 10], [COW, 9], ["minecraft:cow_spawn_egg", 5], ["fmb:lumberjack_spawn_egg", 16]);
    talk();
    forms[0].press("Trade in 16 for");
    expect([player.count(GRASS), player.count(COW), player.count(TOKEN)]).toEqual([0, 3, 1]);
    expect([player.count("minecraft:cow_spawn_egg"), player.count("fmb:lumberjack_spawn_egg")]).toEqual([5, 16]);
    // Not enough for another one
    forms[0].press("Trade in 16 for");
    expect([player.count(COW), player.count(TOKEN)]).toEqual([3, 1]);
});

test("everything can be handed in at once, and what's left over stays", () => {
    carry([GRASS, 64], [COW, 41]);
    talk();
    expect(forms[0].offers["Trade in 96 for 6 Tokens"]).toBe(true);
    forms[0].press("Trade in 96");
    expect([player.count(GRASS) + player.count(COW), player.count(TOKEN)]).toEqual([9, 6]);
});

test("the menu keeps up with what the player has", () => {
    carry([GRASS, 32]);
    talk();
    const pillows = "2 x tile.decocraft:pillow.name", sleepy = "decocraft:set.sleepy_time";
    expect(forms[0].says).toContain("You have 0 Tokens");
    expect(forms[0].says).toContain("With you: 32 old blocks");
    forms[0].press(sleepy);
    expect(forms[0].offers[pillows]).toBe(false);
    forms[0].press("Back");
    forms[0].press("Trade in 32");
    expect(forms[0].says).toContain("You have 2 Tokens");
    forms[0].press(sleepy);
    expect(forms[0].says).toContain("You have 2 Tokens");
    expect(forms[0].offers[pillows]).toBe(true);
    forms[0].press("Back");
    expect(forms[0].offers["Trade in 16 for 1 Token"]).toBe(false);
    expect(Object.keys(forms[0].offers).filter((o) => o.startsWith("Trade in"))).toHaveLength(1);
});

test("buying takes the right number of Tokens, and nothing without enough of them", () => {
    carry([TOKEN, 12]);
    talk();
    forms[0].press("tile.decocraft:allay_music_box");
    forms[0].press("4 x tile.decocraft:presents");
    expect([player.count("decocraft:allay_music_box"), player.count("decocraft:presents"), player.count(TOKEN)]).toEqual([1, 4, 1]);
    forms[0].press("tile.decocraft:quilt");
    expect([player.count("decocraft:quilt"), player.count(TOKEN)]).toEqual([0, 1]);
});

test("what doesn't fit is dropped, not lost", () => {
    carry(...Array.from({ length: 36 }, (): [string, number] => ["minecraft:dirt", 64]));
    player.items[0]!.amount = 64;
    player.items[5] = new Player(overworld as any).hold(TOKEN, 64).items[0];
    talk();
    forms[0].press("2 x tile.decocraft:pillow");
    expect([player.count(TOKEN), dropped["decocraft:pillow"]]).toEqual([63, 2]);
});

test("he sells every set that's on sale, and no rare showpieces or Tokens", () => {
    expect(Object.keys(shop).sort()).toEqual([...SETS].sort());
    const sold = Object.values<any>(shop).flat().map((o) => o.item);
    expect(new Set(sold).size).toBe(sold.length);
    for (const id of ["cuddly_cheeky_bugger", "snow_globe_2026", "token"]) expect(sold).not.toContain(`decocraft:${id}`);
    expect(setsOnSale(Date.parse("2027-02-28T23:00:00Z"))).toEqual(["sleepy_time", "winter_2026"]);
    expect(setsOnSale(Date.parse("2027-03-01T00:00:00Z"))).toEqual(["sleepy_time"]);
});

test("the offer ends by itself: first for old blocks, then for Tokens", async () => {
    carry([GRASS, 64], [TOKEN, 5]);
    setSystemTime(new Date(`${HAND_IN_UNTIL}T23:59:00Z`));
    talk();
    expect(forms[0].offers["Trade in 16 for 1 Token"]).toBe(true);
    // The day ends while his menu is open
    setSystemTime(new Date("2027-02-02T00:00:00Z"));
    forms[0].press("Trade in 16");
    expect(player.count(GRASS)).toBe(64);
    forms[0].close();
    await new Promise((done) => setTimeout(done));
    talk();
    expect(Object.keys(forms[1].offers).some((o) => o.startsWith("Trade in"))).toBe(false);
    forms[1].press("2 x tile.decocraft:pillow");
    expect(player.count("decocraft:pillow")).toBe(2);
    forms[1].close();
    await new Promise((done) => setTimeout(done));
    setSystemTime(new Date("2027-08-02T00:00:00Z"));
    talk();
    expect(forms).toHaveLength(2);
    expect(player.messages.at(-1)).toContain("over");
});

test("one click opens one menu, without using what's in the hand, and others are left alone", async () => {
    carry([GRASS, 16]);
    expect(talk().cancel).toBe(true);
    talk();
    expect(forms).toHaveLength(1);
    expect(talk("decocraft:peddler").cancel).toBe(false);
    forms[0].close();
    await new Promise((done) => setTimeout(done));
    talk();
    expect(forms).toHaveLength(2);
    player.isValid = false; // left the world with the menu open
    forms[1].press("Trade in 16");
    expect(player.count(GRASS)).toBe(16);
});

test("operators place him where they stand, and take him away again", () => {
    const say = (message: string) => handlers.command({ id: "decocraft:collector", message, sourceEntity: player });
    say("");
    expect(overworld.peddlers).toMatchObject([{ typeId: "decocraft:collector", at: player.location, turned: 90 }]);
    say("romove");
    expect(overworld.peddlers).toHaveLength(1);
    say("remove");
    expect(overworld.peddlers).toHaveLength(0);
    say("remove");
    expect(player.messages.at(-1)).toContain("no Collector");
});

test("every set has a page of its own, sorted by price", () => {
    talk();
    const [menu] = forms, sets = ["sleepy_time", "winter_2026"];
    expect(Object.keys(menu.offers).filter((o) => o.startsWith("decocraft:set."))).toEqual(sets.map((s) => `decocraft:set.${s}`));
    expect(Object.keys(menu.offers).some((o) => o.includes("tile."))).toBe(false);
    for (const set of sets) {
        menu.press(`decocraft:set.${set}`);
        expect(Object.keys(menu.offers).map((o) => o.replace(/^\d+ x /, "")).sort()).toEqual(["Back", ...shop[set].map((o: any) => `tile.${o.item}.name`)].sort());
        const prices = [...new Set<number>(shop[set].map((o: any) => o.tokens))].sort((a, b) => a - b);
        expect(menu.says.filter((t) => /^\d+ Tokens?$/.test(t)).map((t) => parseInt(t))).toEqual(prices);
        expect(menu.says.some((t) => t.startsWith("Until 28 February ("))).toBe(set === "winter_2026");
        expect(menu.buttons.filter((b) => b.label === "Back" && b.options.visible.getData())).toHaveLength(2);
        menu.press("Back");
    }
    expect(menu.says).toContain("Trade in old blocks");
});

test("every set has a name for its page, and every button a picture, but no colours that wouldn't show", () => {
    const names = readFileSync("resource_pack/texts/en_US.lang", "utf8");
    for (const set of SETS) expect(names).toContain(`\ndecocraft:set.${set}=`);
    talk();
    const { uuid } = JSON.parse(readFileSync("resource_pack/manifest.json", "utf8")).header;
    for (const { label, options } of forms[0].buttons) {
        const says = JSON.stringify(label.getData?.() ?? label);
        expect(says).not.toContain("§");
        if (says === '"Back"') continue;
        expect(options.imageDetails.imagePackId).toBe(uuid);
        expect(existsSync(`resource_pack/${options.imageDetails.imageSrc}`)).toBe(true);
    }
});

test("the last days get a warmer colour as they come closer", () => {
    const on = (day: string) => deadline("2027-02-01", Date.parse(`${day}T12:00:00Z`));
    expect(on("2026-11-01")).toBe("Until §a1 February§r (92 days left)");
    expect(on("2027-01-01")).toBe("Until §61 February§r (31 days left)");
    expect(on("2027-01-20")).toBe("Until §c1 February§r (12 days left)");
    expect(on("2027-01-31")).toBe("Until §c1 February§r (tomorrow)");
    expect(on("2027-02-01")).toBe("Until §c1 February§r (today)");
    talk();
    expect(forms[0].coloured.filter((t) => t.startsWith("Until")).map((t) => t.slice(6, 8))).toEqual(["§6", "§a"]);
});

test("one hit in Creative kills him, and nothing else does", () => {
    handlers.command({ id: "decocraft:collector", message: "", sourceEntity: player });
    const [him] = overworld.peddlers, hit = (damagingEntity: any, hitEntity = him) => handlers.hit({ damagingEntity, hitEntity });
    hit(player);
    hit({ typeId: "minecraft:zombie" });
    expect(overworld.peddlers).toHaveLength(1);
    player.mode = "Creative";
    const cow = { typeId: "minecraft:cow", kill: () => { throw new Error("hit the cow"); } };
    hit(player, cow);
    hit(player);
    expect(overworld.peddlers).toHaveLength(0);
});

test("the docs have the same dates", () => {
    for (const file of ["docs/collector.md", "README.md"]) {
        const text = readFileSync(file, "utf8").replace(/\s+/g, " ");
        for (const day of [HAND_IN_UNTIL, SPEND_UNTIL]) expect(text).toContain(spoken(day));
    }
});
