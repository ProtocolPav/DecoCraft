# The Collector
A limited offer for players who come from Minicraft: he takes its mini blocks and mob heads, and gives Tokens for them. Tokens buy
DecoCraft blocks. Click him to open his menu, whatever you're holding.

He's an old man in a plum waistcoat, with a white beard, gold glasses and a tray of mini blocks. He has a body of his own, so that nobody takes him for the
Peddler.

| | |
|---|---|
| **Handing in** | Any 16 mini blocks and mob heads make 1 Token, mixed however you like. What's in your hand goes first |
| **Until when** | He takes old blocks until 1 February 2027, and Tokens until 1 August 2027. Both days still count |
| **What he sells** | Every set that's on sale that day, except rare showpieces. Winter 2026 leaves his shop when its season ends |

What things cost is in [the rules](rules.md#prices), under Tokens. The Token can't be crafted, and the Peddler doesn't take it.

## Placing him
Only operators can, and he stays where he is. Nothing hurts or moves him, except a hit from a player in Creative: that kills him, like an NPC.

- `/scriptevent decocraft:collector` puts him where you stand, facing the way you do.
- `/scriptevent decocraft:collector remove` takes the nearest one within 8 blocks away.

## Keeping it fair
- **Minicraft has to stay in the world until the offer ends.** Without it, the game doesn't know its items any more, and nobody can hand them in.
- **Nothing new from Minicraft should be for sale before he arrives.** Its Lumberjack sells 8 mini blocks for an emerald and a log, practically
  without limit, so players could buy them just for the Tokens. That goes for its other trades and the heads that mobs drop too.
- **Blocks that are placed** have to be picked up first, because he only takes what players carry.

## How it works
- **His shop is a menu, not a trade table.** A mob keeps the trades it spawned with, so he'd never sell a set from a later update. The menu is made
  from `collector/shop.json` each time he's clicked, and `bun run trades` writes that from every set's price list.
- **Every set has a page of its own,** with what it sells sorted by price. A new set gets one by itself, and only needs its name in `en_US.lang`, as
  `decocraft:set.<name>`.
- **The pictures** next to the blocks are drawn from their Blockbench models by `bun run icons`, because a menu can't show a block by itself. Run it
  after changing a model or a price list. The check tells you if you forget.
- **Colours** only work in texts and headings. The game doesn't draw them on buttons, which is why prices are headings.
- **Minicraft's things are entities,** so what players carry is their spawn eggs. He takes every item called `fmb:…_spawn_egg` or
  `fmh:…_spawn_egg`, 324 mini blocks and 261 heads, without a list. Only the eggs of its two traders, the Lumberjack and Frosty, don't count.
- **The dates** and the 16 are in `behaviour_pack/scripts-dev/collector/offer.ts`.
