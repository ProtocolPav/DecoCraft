# DecoCraft
Decorative blocks for Minecraft Bedrock that feel like they belong in the game. Each update adds a themed set, and the
first one is **Kitchen**: 23 blocks, most of which have several looks in one block.

Needs Minecraft **26.70** or newer. No experiments, and only the stable Script API.

## Playing with it
Download the `.mcaddon` from the [latest release](https://github.com/ProtocolPav/DecoCraft/releases/latest) and open it,
then add DecoCraft to your world under **Behaviour Packs**. The blocks are in the Creative menu under **Construction**, in
the group *DecoCraft: Kitchen*, or you can buy them from the Peddler. There are no crafting recipes yet.

**Click with an item to add it. Click with an empty hand to take it back, or to open, close and switch things.**

| Block | Click with | Empty hand |
|---|---|---|
| Mug, Plate, Spice Jar, Milk Bottle | another one, up to 4 | takes one off |
| Egg Basket | eggs, up to 9 | takes one out |
| Cookie Jar | cookies, up to 6 | takes one out |
| Chopping Board | bread, carrot, cod, salmon, melon slice | takes it off |
| Frying Pan | any egg, cooked steak | takes it off |
| Baking Tray | cookie, potato, baked potato | takes it off |
| Mixing Bowl | wheat (dough), beetroot (salad) | takes it out |
| Fruit Bowl | apple, sweet berries, glow berries | takes it out |
| Cake Stand | cake, pumpkin pie, cookie | dome on and off, sneak to take the food |
| Cooking Pot | water bucket, mushroom or rabbit stew, and a bucket or bowl to scoop it out | lid on and off, sneak to pour water away |
| Garlic, Chillies, Thyme, Bay Leaves, Lavender, Onions | hang under a block, then mix up to 4 | takes the last one down |
| Bottle Rack | glass bottles, where you click | takes one out |
| Pot Rack | | shows and hides each utensil |
| Place Setting | | mat, plate, cutlery, glass |
| Cookbook, Oil Lamp | | open and close, on and off |
| Tea Towel | | hangs on walls, folded on top of blocks |
| Copper Kettle, Cheese Wheel, Utensil Crock | | |

**Winter 2026**

| Block | Click with | Empty hand |
|---|---|---|
| Snow Globe | | shakes it |
| Little Spruce Tree | sweet berries, gold nugget, glow berries, gold ingot | switches the lights, sneak to take the last decoration |
| Present | another one, up to 4 | takes one off |
| Stocking | cookie or coal, red or green dye | takes it out |
| Wreath, on a wall | sweet berries, red wool | takes the last one off |
| Wreath, on a table | up to 4 candles in any mix (plain, red, white, green), flint and steel | puts them out, then takes them off |
| Gingerbread Castle | cookie, cookie, sugar, sweet berries, glowstone dust, stick, in that order | takes the last step apart |
| Fairy Lights | | warm, coloured, twinkling, off |

The tree grows on grass and dirt like a flower, and goes in a flower pot: click a pot with the tree, or the tree with a pot.

### The Peddler
A travelling merchant who turns up on his own, a little more often than the wandering trader. Each visit he brings five
things from one set: a herb, a small thing, a useful prop, a showpiece and a bargain. He wants what a thing is made of,
plus some emeralds or diamonds, and what he asks for changes from visit to visit. Once he's sold out, or has stayed 40 to
60 minutes, he leaves when nobody is within 24 blocks.

To try him out, use `/summon decocraft:peddler`, or `/scriptevent decocraft:peddler` to have him arrive like he normally
would. He doesn't visit while the `doMobSpawning` game rule is off.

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
bun run trades   # the Peddler's price lists -> trade tables
bun run check    # types, models, packs and interactions
bun run package  # bundles and makes a .mcaddon (needs jq and zip)
```

- **Models and textures** come from `behaviour_pack/blockbench`. Edit them in Blockbench, then run `bun run models`.
  Every cube has to be in a group, and each group becomes a part that a block can show or hide.
  For plain materials, use Minecraft's own textures, so that blocks fit in with any texture pack: name the texture in
  Blockbench after Minecraft's name for it, like `minecraft:snow`, and give the block a material called `snow`.
- **What a block does when it's clicked** is in `behaviour_pack/scripts-dev/kitchen/props.ts`.
- **What the Peddler sells and for how much** is in `behaviour_pack/trading-dev`, one file per set. Change it, then run
  `bun run trades`. What the fields mean is at the top of `tools/build-trades.mjs`.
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
