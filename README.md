# DecoCraft
Decorative blocks for Minecraft Bedrock that feel like they belong in the game. Each update adds a themed set, and the
first one is **Winter 2026**: 7 blocks, most of which have several looks in one block.

Needs Minecraft **26.70** or newer. No experiments, and only the stable Script API.

## Playing with it
Download the `.mcaddon` from the [latest release](https://github.com/ProtocolPav/DecoCraft/releases/latest) and open it,
then add DecoCraft to your world under **Behaviour Packs**. The blocks are in the Creative menu under **Construction**, in
a *DecoCraft* group for each set, or you can buy them from the Peddler. There are no crafting recipes yet.

**Click with an item to add it. Click with an empty hand, or anything the block doesn't use, to take it back, or to open, close and
switch things.**

What each block does is in the **[block log](docs/README.md)**. For now that's
[Winter 2026](docs/sets/winter-2026.md), which is on sale until the end of February 2027, and [Sleepy Time](docs/sets/sleepy-time.md),
which is always on sale.

### The Peddler
A travelling merchant who turns up on his own with a donkey, 24 blocks from a random player in the Overworld. Every 20 minutes of play
he has a chance to come: 5%, then 10%, then 20% until he does, which makes it about every two hours. If nobody is in the Overworld when he would come, that visit is lost and the
chances start over. Each visit he brings five
things from one set: a small thing, two decorations, a showpiece and a bargain. He wants emeralds for the small things, and what
it's made of on top for the decorations. Showpieces take diamonds and something special, and for a bargain he wants something odd
that changes from visit to visit. Once he's sold out, or has stayed 40 to
60 minutes, he leaves when nobody is within 24 blocks, and takes the donkey with him. If the next visit is due before that, it waits until
nobody is close to him, and then replaces him.

Most sets are permanent, like [Sleepy Time](docs/sets/sleepy-time.md): he sells them all year. Only a few are on sale for a season, like
[Winter 2026](docs/sets/winter-2026.md). While a season is on, he brings its set on some visits and a permanent one on the others. For
Winter 2026 that's two visits out of three, until the end of February 2027. Seasons go by the date on the computer that runs the world,
and end by themselves.

Operators can use `/scriptevent decocraft:peddler status` to see when he might come next or what keeps him away, and how often he has come
so far. Visits that operators start themselves don't count, and don't get in the way of his own.

To try him out, use `/summon decocraft:peddler`, or `/scriptevent decocraft:peddler` to have him arrive like he normally
would. Put `winter_2026` or `sleepy_time` behind it to choose what he brings. He doesn't visit while the `doMobSpawning` game rule is off.

### The Collector
Trades old blocks for new ones, for players who come from Minicraft. Any 16 of its mini blocks and mob heads make a **Token**, and Tokens buy
DecoCraft blocks. He takes old blocks until 1 February 2027, and Tokens until 1 August 2027. He doesn't turn up by himself: operators place him
with `/scriptevent decocraft:collector`. [Everything about him](docs/collector.md)

### Achievements
Since 26.50, Minecraft turns achievements off in any world with a behaviour pack from outside the Marketplace
([MCPE-242529](https://bugs.mojang.com/browse/MCPE/issues/MCPE-242529), "Works As Intended"). DecoCraft is marked as an
add-on and uses no experiments, which is what used to keep them on, but no pack can change this from its side.

## Development
You need [Bun](https://bun.sh) and Node.

```
bun install
bun run bundle   # behaviour_pack/scripts-dev -> behaviour_pack/scripts/main.js
bun run models   # Blockbench models -> geometry and textures
bun run trades   # the Peddler's price lists -> trade tables, their schema and the Collector's shop
bun run icons    # the pictures in the Collector's menu, after changing a model or a price list
bun run check    # types, models, packs and interactions
bun run package  # bundles and makes a .mcaddon (needs jq and zip)
```

- **[The rules for every block](docs/rules.md)** are strict: what makes something an ornament, and where it can go.
- **Models and textures** come from `behaviour_pack/blockbench`. Edit them in Blockbench, then run `bun run models`.
  Every cube has to be in a group, and each group becomes a part that a block can show or hide.
  For plain materials, use Minecraft's own textures, so that blocks fit in with any texture pack: name the texture in
  Blockbench after Minecraft's name for it, like `minecraft:snow`, and give the block a material called `snow`.
  Our own textures need maps for [Vibrant Visuals](docs/rules.md#it-works-with-vibrant-visuals).
- **How a block looks in the inventory and in the hand** is in its Blockbench model too, in Display mode. A few have a flat icon
  instead. [The rules](docs/rules.md#in-the-inventory-and-in-the-hand) say which, and how big things should be.
- **What a block does when it's clicked** is in `props.ts` in each set's folder in `behaviour_pack/scripts-dev`. Write it down in
  the [block log](docs/README.md) too, which `bun run check` compares with the code.
- **What the Peddler sells** is in `behaviour_pack/trading-dev`, one file per set, and what it costs is in `tools/prices.json`. Change
  them, then run `bun run trades`. [The rules](docs/rules.md#what-the-peddler-asks-for) explain both.
- **What the Collector sells** comes from the same price lists. His dates and how many old blocks make a Token are in
  `behaviour_pack/scripts-dev/collector/offer.ts`.
- **Which set is in season, and until when,** is in `behaviour_pack/scripts-dev/peddler/seasons.ts`.
- **How often he visits** is `CHANCES` in `behaviour_pack/scripts-dev/peddler/visits.ts`.
- **Which part shows when** is `bone_visibility` in the block's file in `behaviour_pack/blocks`.

## Publishing
Works like Amethyst: pushing to `main` publishes a release on its own. Don't edit the versions in the manifests, which
keep the `0.0.0` placeholder. The version comes from the commit messages since the last release
([Conventional Commits](https://www.conventionalcommits.org/)):
- `feat: ...` raises the minor version (1.2.0 -> 1.3.0)
- `fix: ...`, `chore: ...` and the rest raise the patch version (1.2.0 -> 1.2.1)
- `feat!: ...` or a `BREAKING CHANGE:` footer raises the major version (1.2.0 -> 2.0.0)

### Drops
A new set is made on its own branch, `drop/<name>`, so fixes can still go out from `main` in the meantime. Every push there
replaces the drop's **test build** on the releases page. It installs next to the normal DecoCraft under its own name, but use
only one of them in a world, since both have the same blocks. When the drop is ready, merging it into `main` releases it.

Renaming a block or one of its states, or changing a state's values, breaks blocks that players have already placed.
