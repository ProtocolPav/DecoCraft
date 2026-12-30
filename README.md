# DecoCraft
Decorative blocks for Minecraft Bedrock that feel like they belong in the game. Each update adds a themed set, and the
first one is **Kitchen**: 23 blocks, most of which have several looks in one block.

Needs Minecraft **26.70** or newer. No experiments, and only the stable Script API.

## Playing with it
Download the `.mcaddon` from the [latest release](https://github.com/ProtocolPav/DecoCraft/releases/latest) and open it,
then add DecoCraft to your world under **Behaviour Packs**. The blocks are in the Creative menu under **Construction**, in
the group *DecoCraft: Kitchen*. There are no crafting recipes yet.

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
bun run check    # types, models, packs and interactions
bun run package  # bundles and makes a .mcaddon (needs jq and zip)
```

- **Models and textures** come from `behaviour_pack/blockbench`. Edit them in Blockbench, then run `bun run models`.
  Every cube has to be in a group, and each group becomes a part that a block can show or hide.
- **What a block does when it's clicked** is in `behaviour_pack/scripts-dev/kitchen/props.ts`.
- **Which part shows when** is `bone_visibility` in the block's file in `behaviour_pack/blocks`.

## Publishing
Works like Amethyst: pushing to `main` publishes a release on its own. Don't edit the versions in the manifests, which
keep the `0.0.0` placeholder. The version comes from the commit messages since the last release
([Conventional Commits](https://www.conventionalcommits.org/)):
- `feat: ...` raises the minor version (1.2.0 -> 1.3.0)
- `fix: ...`, `chore: ...` and the rest raise the patch version (1.2.0 -> 1.2.1)
- `feat!: ...` or a `BREAKING CHANGE:` footer raises the major version (1.2.0 -> 2.0.0)

Renaming a block or one of its states, or changing a state's values, breaks blocks that players have already placed.
