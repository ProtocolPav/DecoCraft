# Rules for every block
DecoCraft makes **ornaments**, not building blocks. An ornament is there to be looked at and clicked. Apart from that, the
world takes no notice of it: nothing builds on it, sticks to it, piles up on it or flows around it.

These rules are strict, for every set, old and new. `bun run check` fails if a block breaks one it can check. If a block
really needs an exception, agree on it first and write it down here.

## It's decorative
- It's a small prop. No full blocks, cupboards or furniture you could build a wall from.
- Clicking it only changes how it looks. It doesn't craft, store, power or give anything that wasn't put in.
- It looks like it belongs in Minecraft: Minecraft's own textures where they fit, and simple shapes.

### It looks like Minecraft made it
You have to be able to tell what it is without its name.

- **The outline comes first.** Pick the shape, pose or pattern that gives it away, like a propped-up pillow with a head dent and
  mattress stripes. A plain box looks like nothing, however well it's painted.
- **As few boxes as that takes, on whole pixels.** No half-pixel trims, and nothing small that could be painted.
- **Paint the softness.** Uneven puffs and dents of a few pixels each, lit from the top left and darker towards the bottom. No random
  noise, and no hard outlines.
- **One or two colours for each thing, in about seven tones.** Cloth uses the exact tones of Minecraft's cushions. The pixels are
  our own.
- **Minecraft's own textures** for plain materials like planks, copper, quartz and wool. For metal, put the texture's bright edge along the
  top and its duller middle on the sides, like on a whole block. Flat copper looks like clay.
- **Straight, or tilted by 22.5 degrees** when something leans.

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
- **Lecterns are slanted.** A standing block that belongs on one has `"on_lecterns": true` and an `on_lectern` state, and `neighbor_change`
  watches `down`. It takes over the lectern's direction, so it faces the reader. The game only turns blocks by quarters, so the tilt is
  in the model: a second set of its parts, called `lectern_…`, turned by 22.5 degrees. Tilt each part, not the group.
- Popping off needs `neighbor_change` as well, watching the sides that can hold it up. Without a list of blocks to look for,
  the filter doesn't notice that a wall is gone. `scripts-dev/ornaments/index.ts` does the rest.
- Blocks that join into one big one, like quilts, have `decocraft:joins`, and their `neighbor_change` watches above and below too.
- Things on walls and ceilings and plants can be walked through. Things that stand are solid, unless they're flat on the ground.
- It faces the player who places it, or away from its wall. The trait only remembers the direction, so the block also needs a
  `minecraft:transformation` for each of the four.

## In the inventory and in the hand
Players see a block here before they ever place it, so this is as much a part of it as the model. `bun run check` looks at all of it.

- **It shows its front, everywhere:** in the inventory, in your hand and in an item frame, like Minecraft's own blocks. In the
  inventory, the front is on the right-hand side. The angles below do that.
- **The inventory shows the state a block starts with.** That one is turned by 180 degrees, so that the angles are the same for every
  block. A standing block has that already. One that goes on walls needs a `minecraft:transformation` of 180 degrees for the block
  itself, next to the ones for each wall.
- **It's big enough to see in the hand.** Without settings of its own, a small block sits below the edge of the screen. Set them in
  Blockbench's **Display** mode, and `bun run models` puts them in the geometry. Don't trust Blockbench's own starting values: with
  those, the game shows the back.

| Where | Size, going by its longest side | How it's turned |
|---|---|---|
| Inventory | fills the slot by itself (`fit_to_frame`) | 30, 225, 0, or 15, 205, 0 if it's flat, so that you see more of its face |
| First person | 7 pixels, at most 0.65 of its real size, in the middle of the hand and not the bottom | 15, 155, 0, so that it faces you |
| Third person | 7 pixels, at most 0.6 | 70, 0, 0, so that it faces forwards |
| On the ground | 5 pixels | it spins, so it doesn't matter |
| Item frame | 11 pixels | 0, 0, 0, so that it faces out |

- **Most blocks show their model.** Give one a **flat icon** only if Minecraft does that for the same kind of thing, like its cushions,
  beds, books and paintings. It doesn't have to look exactly like the block. Don't overdo it: in Sleepy Time it's 3 out of 18.
- **To make a flat icon,** draw it 16 by 16 with a dark outline, light from the top left, in the tones of the block. In the block's
  Blockbench model it's called `<block>_icon.png`, with its maps in `<block>_icon_mer.png` and `<block>_icon_subsurface.png`. Then add
  an item with the same ID as the block in `behaviour_pack/items`, with `replace_block_item`, and its name as `item.<ID>` in `en_US.lang`.

### Tooltips
- **Only for what you wouldn't find out by yourself,** like which items a Dream Charm takes. If you'd try it anyway, like turning on a lamp,
  lighting a candle or adding another pillow, it has none. Those are in `MAKES_SENSE` in `tools/check-packs.mjs`.
- **A name can do the job.** The Candlestick was called Chamberstick first, and needed a tooltip to say that a candle goes on it.
- **Keep them short:** what to add or do, not how many fit or that you have to click.
- A yearly collectible, like the Snow Globe, has its season on a second, coloured line.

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

## What the Peddler asks for
Each section of his shop has its own way of paying, the same in every set. He brings a small thing, two decorations, a showpiece
and a bargain.

| Section | What he wants | The idea |
|---|---|---|
| **Small thing** | Only emeralds | A quick buy that you don't have to prepare for |
| **Decoration** | Emeralds, and what it's made of | Easy to guess: a Quilt takes wool |
| **Showpiece** | Diamonds, and something special | Worth preparing for |
| **Bargain** | Something odd, and no money | A surprise, and you get a lot for it |

Apart from the bargains, what he wants for a thing never changes. Only the number of emeralds or diamonds does.

He holds up what he'd sell you for the item in your hand. Minecraft only looks at the first item of a price for that, so the script puts
the emeralds or diamonds first.

### Writing a price list
Each set has one in `behaviour_pack/trading-dev`. It says what he sells, and `tools/prices.json` says what that costs. `bun run trades`
puts the two together into the trades Minecraft reads.

```json
{
	"type": "decoration",
	"pick": 1,
	"trades": [
		{ "item": "1 cuddly_bee", "for": "3 yellow_wool", "rarity": "common" },
		{ "item": "1 cuddly_warden", "for": "1 echo_shard", "rarity": "very_rare" }
	]
}
```

| Word | What it says |
|---|---|
| `type` | Which section it is, and so how you pay |
| `pick` | How many of its trades he brings each visit. Between them, the sections add up to five |
| `item` | What you get: an amount and one of our blocks |
| `for` | The one thing he wants, apart from emeralds or diamonds: an amount and a Minecraft item. For a block of ours, put `decocraft:` in front |
| `rarity` | How rare it is, if its type has rarities |

- **One line is one trade,** with the amounts you see in the game. Nothing is worked out behind the scenes except the price.
- **Your editor helps:** it suggests types and rarities and underlines mistakes, going by `tools/price-list.schema.json`. That file is written
  by `bun run trades` too, so it knows every new block, type and rarity. Don't change it by hand.

### Prices
Most things are cheap, and the rare ones cost a lot more. To change what something costs in every set, change `tools/prices.json`.

| `type` | `rarity` | Price | Stock | Weight | Tokens |
|---|---|---|---|---|---|
| `small_thing` | | 3-5 emeralds | 4 | | 1 |
| `decoration` | `common` | 5-8 emeralds | 3 | 5 | 2 |
| | `uncommon` | 8-12 emeralds | 2 | 3 | 3 |
| | `rare` | 14-18 emeralds | 1 | 2 | 5 |
| | `very_rare` | 24-32 emeralds | 1 | 1 | 8 |
| `showpiece` | `common` | 6-8 diamonds | 2 | 4 | 10 |
| | `rare` | 14-18 diamonds | 1 | 1 | |
| `bargain` | | nothing | 1 | | |

- **The weight** is how likely a thing is compared with the others in its section. A Cuddly Bee turns up five times as often as the
  Cuddly Warden. Without one, they're all equally likely.
- **Tokens** are what it costs at [the Collector](collector.md). Without a number, he doesn't sell it: rare showpieces stay special.
- **Decorations of different rarity** need a section of their own that he picks one from, like the Cuddly Toys. He can only pick two from
  a section if everything in it is equally rare.
- **A new rarity or type** only needs a line in `tools/prices.json`. `wants_item` says whether a type has a `for`. Add it to this table too.

### Bargains
He brings one bargain each visit, and you can buy it once. Everyone on a server shares it. There are two kinds, and every line in the
tables of a set is equally likely.

**He craves something.** Each block in the bargains has three lines, one for each thing he might want, and all three fit the block:

| What he wants | You get | For Pillows |
|---|---|---|
| Lots of something common | 4 times what he normally sells at once | 32 feathers for 8 |
| Something that belongs to it | 4 times | 8 hay bales for 8, because of straw pillows |
| Something hard to get | **8 times** | 4 phantom membranes for 16, because they come from not sleeping |

For a Cuddly Toy or anything else you collect, it's 2, 2 and 4.

**He swaps.** In sets with things to collect, he takes two of a common one back for one uncommon one, so that doubles are good for
something.

- **Nothing rare,** and no showpieces: nothing that costs diamonds, or that he only has one of.
- **The cravings are different in every set,** so that nobody keeps a chest full of them.

## So that the game loads it
- **A model has at most 34 parts in `bone_visibility`.** With too many, the game throws out the whole block, like it did with the first
  Quilt and its 69. Give some of its states a model of their own instead, like the Quilt has one for each pattern.
- **At least one pixel of the model stays in its block,** also when it's lowered onto a bed. One that's less than 8 pixels tall needs a
  see-through pixel higher up for that, called `anchor` like in the Picture Book, which only shows while it's on a bed.
- **A flat part only has one side.** The game shows it from behind as well, so two sides in the same place flicker, like the wings of the
  first Cuddly Bee. `bun run models` leaves the second one out.
- **A picture on top of another surface needs a hole behind it.** With both there, they flicker from a few blocks away, however small or
  big the gap looks up close. The Bedside Clock's case is see-through right behind its dial. If you can't cut a hole, because it's
  Minecraft's own texture, leave at least 0.15 pixels between them.
- **A block that ticks** has `minecraft:tick` for the whole block, not only for some of its states.

## The rest
- Breaking it gives back everything that was put in or on it.
- What a click does follows the [rules in the block log](README.md#rules-every-block-follows).
