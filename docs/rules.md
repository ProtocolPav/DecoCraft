# Rules for every block
DecoCraft makes **ornaments**, not building blocks. An ornament is there to be looked at and clicked. Apart from that, the
world takes no notice of it: nothing builds on it, sticks to it, piles up on it or flows around it.

These rules are strict, for every set, old and new. `bun run check` fails if a block breaks one it can check. If a block
really needs an exception, agree on it first and write it down here.

## It's decorative
- It's a small prop. No full blocks, cupboards or furniture you could build a wall from.
- Clicking it only changes how it looks. It doesn't craft, store, power or give anything that wasn't put in.
- It looks like it belongs in Minecraft: Minecraft's own textures where they fit, and simple shapes.

## It works with Vibrant Visuals
Every texture of our own comes with a map that says what each pixel is made of. Without one, a gold bell looks like yellow cloth.
Minecraft's own textures already have theirs.

| Channel | What it says | Going by Minecraft's own |
|---|---|---|
| **Metal** | 0, or metal | copper up to 130, gold 190 |
| **Glow** | 0, or it's lit up in the dark. Only for blocks that give light, and only the parts that shine | sea lantern 38 |
| **Roughness** | low is shiny, high is dull | amethyst 65-155, planks 180-250, wool 180-230, feathers 250 |
| **Subsurface** | 0, or light shines through. Metal can't have any | wool and amethyst 255, quartz 67 |

- **In Blockbench,** the model has a picture called `<block>_mer.png`, with metal in red, glow in green and roughness in blue, and
  one called `<block>_subsurface.png`, in grey, if any light shines through. They're as big as the texture. `bun run models` turns
  them into the files the game wants.
- **Paint it like the texture:** cracks and shadows are rougher, bright edges are smoother.
- **It has to look right without Vibrant Visuals too,** so the shading stays in the texture.
- **Older textures** don't have maps yet. `NO_MAPS_YET` in `tools/check-packs.mjs` lists them, and nothing new goes in there.

## The world ignores it
| | Rule | Set with |
|---|---|---|
| **Placing** | Nothing can be placed on or against it, sneaking or not. Items it uses still work. | `scripts-dev/ornaments/index.ts`, for every `decocraft:` block |
| **Snow and rain** | Snow never piles up on it or in it, and rain falls through. | `precipitation_interactions`: `none` |
| **Water** | It can be waterlogged. Flowing water goes through and leaves it standing. | `liquid_detection`: `can_contain_liquid`, `no_reaction` |
| **Fences, walls and panes** | They don't connect to it. | `connection_rule`: `none` |
| **Chests** | One below it always opens. | `chest_obstruction`: `never` |
| **Pistons** | They pop it off. | `movable`: `popped` |
| **Light** | It doesn't block any. It can give some. | `light_dampening`: 0 |
| **Fire and redstone** | It doesn't catch fire from its neighbours or carry power. | no `flammable` or `redstone_conductivity` |

## Where it goes
Every block has one of these as `"decocraft:ornament": { "goes": "..." }`:

| `goes` | Where | When what it's on is gone |
|---|---|---|
| `standing` | On top of any block. Not in mid-air, on a liquid or on another ornament. | It stays, so that builders can take the block away |
| `wall` | The side of a block, never the floor or ceiling | It pops off |
| `wall_or_floor` | The side or the top of a block | It pops off |
| `ceiling` | The underside of a block | It pops off |
| `planted` | On top of soil, like a flower: a list of blocks | It pops off |

- Except for `standing`, the `placement_filter` decides where it can be placed, and has to match. Name each face: `side` and
  `all` don't work.
- **Beds are lower than a block.** A standing block that belongs on one has `"on_beds": true` next to `goes`, and an `on_bed` state. It's
  7 pixels lower while there's a bed under it, and `neighbor_change` watches `down` for that. When the bed goes, it stays like any other
  standing block, and moves back up.
- Popping off needs `neighbor_change` as well, watching the sides that can hold it up. Without a list of blocks to look for,
  the filter doesn't notice that a wall is gone. `scripts-dev/ornaments/index.ts` does the rest.
- Blocks that join into one big one, like quilts, have `decocraft:joins`, and their `neighbor_change` watches above and below too.
- Things on walls and ceilings and plants can be walked through. Things that stand are solid, unless they're flat on the ground.
- It faces the player who places it, or away from its wall. The trait only remembers the direction, so the block also needs a
  `minecraft:transformation` for each of the four.

## Copper oxidizes
An ornament with a copper texture as its main metal works like Minecraft's own copper. Small details, like the crank of the Allay Music
Box, don't count.

- **Each stage is a block of its own:** normal, exposed, weathered and oxidized, and a waxed one of each. That's how Minecraft does it.
  They count as one block in the [block log](README.md).
- **It oxidizes** on random ticks, with the chance Minecraft has for it, and waits for copper nearby that's behind.
- **Honeycomb** waxes it, which stops that. **An axe** takes the wax off, and then one stage at a time.
- **Nothing else about it changes:** it keeps its light and the way it faces.
- **Only for blocks with few states.** There are eight of each, so one with hundreds of block permutations needs another material.
- **To make one,** give the normal block `decocraft:oxidizes`, add it to `COPPER` in `scripts-dev/ornaments/stages.ts` and run
  `bun run copper`, which writes the other seven.

## So that the game loads it
- **A model has at most 34 parts in `bone_visibility`.** With too many, the game throws out the whole block, like it did with the first
  Quilt and its 69. Give some of its states a model of their own instead, like the Quilt has one for each pattern.
- **At least one pixel of the model stays in its block,** also when it's lowered onto a bed. One that's less than 8 pixels tall needs a
  see-through pixel higher up for that, called `anchor` like in the Picture Book, which only shows while it's on a bed.
- **A block that ticks** has `minecraft:tick` for the whole block, not only for some of its states.

## The rest
- Breaking it gives back everything that was put in or on it.
- What a click does follows the [rules in the block log](README.md#rules-every-block-follows).
