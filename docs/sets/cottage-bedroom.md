# Cottage Bedroom
**Goodnight:** the last ten minutes before you sleep. A set of 18 blocks for small bedrooms, from
[the theme issue](https://github.com/ProtocolPav/DecoCraft/issues/16).

> **This is a plan.** Only the Chamberstick, the Glow Squid Night Light and the Allay Music Box work so far. The Pillow, Counting Sheep, Slippers, Midnight Snack, Bedside Clock, Quilt, Picture Book, Dream Charm and all seven Cuddly Toys have a model. The part up to **Before building** becomes the set's page in the block
> log, and the rest goes when the set is released. IDs and states can still change until then, but not afterwards.

Unless it says otherwise, a block stands on top of any other block, faces you when you place it, and gives no light.

## In and on the bed
### Quilt
`decocraft:quilt`. Quilts with the same pattern next to each other join into one big quilt.
- **Goes** on walls. You can walk through it.
- **Look:** it hangs from an oak rod by three loops. Patchwork is blue, pink and yellow, stripes are blue and white, stars are a big yellow star on a night sky, and flowers are pink and white squares. The cloth is in the tones of Minecraft's cushions, with a white back.
- **Joining:** to the left, right, top and bottom, on the same wall and with the same pattern. The border only goes around the outside, the pattern runs on, and only the top row has a rod and loops.
- **Placing** one next to a quilt gives it the same pattern, so that it joins. **Empty hand:** goes through patchwork, stripes, stars and flowers, for the whole big quilt at once.
- **States:** `pattern`, which is patchwork, stripes, stars or flowers; `joined` 0 to 15, which adds up 1 for the left, 2 for the right, 4 for the top and 8 for the bottom, as you look at it

### Pillow
`decocraft:pillow`
- **Click with** another pillow: adds it, up to 4. The second leans against the first, and the others go on top. **Empty hand:** takes one off.
- **States:** `count` 1 to 4

### Counting Sheep
`decocraft:counting_sheep`. A toy sheep jumping over a little oak fence, with more of the fence behind it.
- **Click with** another one: adds a sheep, up to 4. The second has landed, the third waits its turn, and the last one is black
  and has fallen asleep. **Empty hand:** takes one off.
- **States:** `count` 1 to 4

### Picture Book
`decocraft:picture_book`. A bedtime story.
- **Look:** a night-blue cover with gold corners, gold bands on the spine, a moon and a star on the front, and a red ribbon between the pages. Open, both halves tilt up a bit, so that you can see the pictures from the front. The paper is uneven and gets darker towards the fold. The creeper is the face from Minecraft's own creeper, pixel for pixel, next to a story with a big red first letter and a poppy. The dragon, villager and bed are drawn in Minecraft's colours, and the paper and gold are those of the enchanting table's book.
- **Empty hand:** turns the page: closed, a creeper, a dragon, and a villager asleep at the end.
- **States:** `page`, which is closed, creeper, dragon or end

## Cuddly Toys
Seven blocks, one for each toy, so that you can collect them and put them next to each other. They belong on the bed too.
- **Clicking** does nothing, so they have no states and no tooltip.
- **Look:** they face you with a big head and their feet out, in the exact colours of Minecraft's own. Each one has a tiny label sewn
  in at the side: flat, one pixel wide and two tall, purple over yellow like Minecraft's wool. It's the same on all of
  them, and the colours aren't those of a country's flag.
- **Vibrant Visuals:** cloth all over, dull and soft like wool. Only the eyes of the fox, the axolotl, the bee and the Cheeky Bugger
  shine. Nothing glows.

### Cuddly Panda
`decocraft:cuddly_panda`

### Cuddly Fox
`decocraft:cuddly_fox`

### Cuddly Axolotl
`decocraft:cuddly_axolotl`. A pink one. Its gills are flat and see-through around the edges, so it needs `alpha_test`.

### Cuddly Creeper
`decocraft:cuddly_creeper`. A baby one, with the real creeper's face.

### Cuddly Bee
`decocraft:cuddly_bee`

### Cuddly Warden
`decocraft:cuddly_warden`. It has a little heart on its chest. Its horns are flat and see-through around the edges, so it needs
`alpha_test`.

### Cuddly Cheeky Bugger
`decocraft:cuddly_cheeky_bugger`. The pink fish from Amethyst's Fishing Bonanza, with its eyebrows, its grin and its little hat.

## Bedside
### Chamberstick
`decocraft:chamberstick`. A little copper dish with a ring to carry it by, like the Peddler's. It's empty when you place it, and
its candle works like one on its own.
- **Click with** any of Minecraft's 17 candles: puts it in, or swaps it with the one that's there. That's a plain candle, or a white
  candle, light gray candle, gray candle, black candle, brown candle, red candle, orange candle, yellow candle, lime candle,
  green candle, cyan candle, light blue candle, blue candle, purple candle, magenta candle or pink candle.
- **Click with** flint and steel or a fire charge: lights it, unless it's in water. Water puts it out as well.
- **Empty hand:** puts it out. If it isn't lit, takes the candle.
- **Light:** 3 when it's lit, like one candle
- **Drops** its candle
- **Copper:** oxidizes [like Minecraft's](../rules.md#copper-oxidizes), and keeps its candle and its flame. Each stage is a block of its own:
  `decocraft:exposed_chamberstick` · `decocraft:weathered_chamberstick` · `decocraft:oxidized_chamberstick` · `decocraft:waxed_chamberstick` · `decocraft:waxed_exposed_chamberstick` · `decocraft:waxed_weathered_chamberstick` · `decocraft:waxed_oxidized_chamberstick`
- **States:** `holds`, which is empty, candle or dyed_candle · `colour`, the 16 dyes · `lit`, true or false. A state can't have
  more than 16 values, so the plain candle isn't one of the colours.

### Glow Squid Night Light
`decocraft:glow_squid_night_light`. A bedside lamp with a little glow squid as its shade.
- **Look:** a square shade with the squid's face, on a copper stand with a gold pull chain. Its eight tentacles hang down as the
  fringe. It's in the colours of Minecraft's glow squids, with glowing spots and tentacle tips. When it's off, it's dark and has its
  eyes shut. When it's dim they're half open, and when it's bright they're wide open and nearly white.
- **Not a toy:** without the stand it looked like one of the Cuddly Toys, so the lamp has to be what you see first.
- **Empty hand:** goes through dim, bright and off.
- **Light:** 4 when it's dim, 9 when it's bright. It's teal with Vibrant Visuals, set in `local_lighting.json`
- **Copper:** oxidizes [like Minecraft's](../rules.md#copper-oxidizes), and the shade and the gold chain stay as they are. Each stage is a block of its own:
  `decocraft:exposed_glow_squid_night_light` · `decocraft:weathered_glow_squid_night_light` · `decocraft:oxidized_glow_squid_night_light` · `decocraft:waxed_glow_squid_night_light` · `decocraft:waxed_exposed_glow_squid_night_light` · `decocraft:waxed_weathered_glow_squid_night_light` · `decocraft:waxed_oxidized_glow_squid_night_light`
- **States:** `mode`, which is dim, bright or off

### Midnight Snack
`decocraft:midnight_snack`. A glass of milk and a plate, with only crumbs on it when there are no cookies.
- **Look:** round cookies in the exact colours of Minecraft's own, and milk like in its bucket. The second cookie lies on top of the first, a bit out of line. The plate is Minecraft's own quartz, with a raised lip. The top of the glass is see-through, so the block needs `alpha_test`.
- **Click with** a cookie: adds it, up to 2. **Empty hand:** takes one off.
- **States:** `cookies` 0 to 2

### Allay Music Box
`decocraft:allay_music_box`
- **Look:** Minecraft's jukebox as a low box, with its frame, its grille and the slot on top. Minecraft's own allay, in its real size, stands
  on a gold pin in the slot. A copper crank with a gold knob on the side turns along with it. It's all Minecraft's own textures, which bring
  their own maps for Vibrant Visuals.
- **Empty hand:** winds it up. It plays Brahms' Lullaby for about 42 seconds, while the allay turns around seven times, one step for each
  beat. It slows down at the end, like a spring running out, and the allay stops facing forwards. Clicks do nothing until then.
- **The tune** is made of Minecraft's note block sounds: a bell for the melody, with a quiet chime over it, a harp for the chords, a guitar
  for the bass and an iron xylophone that sings along. Brahms wrote it in 1868, so it's free to use.
- **States:** `turn` 0 to 7. Each one shows its own `allay_0` to `allay_7`, and `crank_0` to `crank_3` go around twice as fast. The allay has holes in
  its wings and dress, so it needs `alpha_test`.

## Getting ready for bed
### Slippers
`decocraft:slippers`
- **Look:** a pair side by side, both facing the front. A round toe and heel, with a soft white rim around an opening you can see into, in the Pillow's light blue and white. As animals they're furry all over, in the exact tones of Minecraft's brown rabbit, with ears that lean back and a cotton tail, or of its cow, with a snout, horns and white patches.
- **Click with** rabbit hide: turns them into bunny slippers. **Leather:** cow slippers. One swaps for the other. **Empty hand:** takes it off.
- **States:** `animal`, which is empty, bunny or cow

## Around the room
### Dream Charm
`decocraft:dream_charm`. A hoop of woven string.
- **Look:** a stick bent into a round, with string wound around it and a web in the middle. A feather hangs from each side, the phantom membrane from the bottom, and the amethyst shard stands in the web. They're drawn like Minecraft's own items and in their colours, with solid pixels like an item you hold: the feathers have gaps in their barbs, and the membrane is torn at the bottom. The web is see-through, so the block needs `alpha_test`.
- **Vibrant Visuals:** the wood, string and feathers are dull. The amethyst is smooth, and light shines through it and the membrane. Nothing glows, because it gives no light.
- **Goes** under a block. You can walk through it.
- **Click with** a feather, a phantom membrane and an amethyst shard. In any order, once each.
- **Empty hand:** takes the last one off.
- **States:** `feathers`, `membrane` and `amethyst`, true or false

### Bedside Clock
`decocraft:bedside_clock`. Minecraft's clock as a real one, to see whether it's time for bed.
- **Goes** on top of a block, where it stands on a flat base, or on a wall, where it hangs without it. You can walk through it on a wall.
- **Look:** the clock item in its own colours, 12 pixels wide and 3 deep. The sun and moon turn behind its window, and the back has a keyhole to wind it up.
- **Shows** the time in the world by itself. Clicking it does nothing.
- **States:** `time` 0 to 15, where 0 is noon and 8 is midnight

## Before building
**Test things on beds in the game first.** A bed is 9 pixels tall and nothing lowers our blocks, so one placed on a bed would
hover 7 pixels above it. The Pillow, Counting Sheep, Picture Book and Cuddly Toys all belong there. Use a stand-in block to find out:

1. Can one of our blocks be placed on a bed at all, by sneaking?
2. Can you still sleep in the bed, and click it, with something on it?
3. Does moving the block down 7 pixels with `minecraft:transformation` move its outline too?

If all three work, all of those get an `on_bed` state, true or false, set when they're placed. What happens when the bed is taken
away has to be decided too: `standing` blocks stay, which would leave them sunk into whatever comes next. That's a change to
[the rules](../rules.md), so agree on it first. If the test fails, they only go on full blocks.

## Code it needs
| Blocks | Kind | New code |
|---|---|---|
| Pillow, Counting Sheep, Midnight Snack | `counter` | |
| Picture Book | `cycle` | |
| Glow Squid Night Light | `cycle` | Done |
| The seven Cuddly Toys | none, they aren't clicked | |
| Quilt | `cycle` | Joining: placing, breaking or clicking one looks at the four around it and updates their `joined`. Minecraft's own `minecraft:connection` trait only goes sideways and doesn't know about patterns. A click goes through a whole quilt, up to 64 blocks |
| Bedside Clock | none, it isn't clicked | A block tick that looks at the time in the world and turns the dial |
| Chamberstick | `candlestick` | Done: a new kind, for any of Minecraft's candles |
| Slippers | `holder` | |
| Dream Charm | `decorate` | |
| Allay Music Box | `tune` | Done: a new kind, which plays written music and moves `turn` on by one with each beat. `score.ts` turns the notes into sounds, and the lullaby is in `lullaby.ts` |

- **The allay's texture** belongs to a mob, so our `terrain_texture.json` has a name for it, `decocraft:allay`. Test in the game that a
  block can use it. If it can't, the box needs a copy of our own, with maps.
- **The allay** has eight poses that take turns, because a block's model can't be animated.
- **Clicks during the tune** do nothing. The script keeps track of that and not a state, so that a music box in a chunk that
  unloads halfway can be wound up again.
- **Candle flames** are particles, like Minecraft's own. Ours has the same picture and size, but doesn't last as long: the game's
  own could stay for 11 seconds after the candle is put out.
- **Block permutations:** about 4,150 in total, or 4,210 with `on_bed`. The Chamberstick has 384 of them, for its candles, and that's for each of its eight kinds of copper. So do the Bedside Clock, for its times, walls and directions, and the Quilt, for its patterns, joins and walls. The limit in `bun run check` is 32,768.

## Look
It has to look like Minecraft made it, and you have to be able to tell what it is without its name:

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

**Vibrant Visuals:** every texture gets its maps for metal, glow, roughness and light shining through, as in
[the rules](../rules.md#it-works-with-vibrant-visuals). New models have them from the start, beginning with the Dream Charm. The ones
from before get theirs at the very end.

The quilt patterns, book pages, cuddly toys and the squid need textures of their own. Everything stays under one block tall.

## Tooltips
| Block | Tooltip |
|---|---|
| Quilt | Click to change the pattern |
| Pillow | Stack up to 4 |
| Counting Sheep | Count up to 4 |
| Picture Book | Click to turn the page |
| Chamberstick | Add any candle & light it |
| Glow Squid Night Light | Click to change the light |
| Midnight Snack | Add up to 2 cookies |
| Allay Music Box | Wind it up |
| Slippers | Add rabbit hide or leather |
| Dream Charm | Add a feather, membrane & amethyst |

## The Peddler
**Outfit:** a nightshirt and nightcap, with a chamberstick in his hand.

A first go at the prices. He brings one small thing, two decorations, a showpiece and a bargain, like in Winter 2026.

| Slot | Price on top | What he sells, and what for |
|---|---|---|
| Small thing | 3-5 emeralds | 2 Pillows for 3 white wool · 2 Counting Sheep for 3 white wool · Slippers for 2 leather · Chamberstick for 2 copper ingots · Midnight Snack for a milk bucket · Picture Book for a book · each Cuddly Toy for 3 white wool |
| Decoration | 5-10 emeralds | Quilt for 4 white wool · Dream Charm for 4 string · Bedside Clock for 4 gold ingots |
| Showpiece | 3-5 diamonds | Allay Music Box for 6 amethyst shards · Glow Squid Night Light for 6 glow ink sacs |
| Bargain | nothing | 8 Pillows for 32 feathers, 4 phantom membranes or a cake · 8 Counting Sheep for 32 white wool, 16 mutton or 2 golden apples · 4 Quilts for 32 white wool, 4 phantom membranes or 8 honey bottles |

## Building order
1. The bed test, and what it changes above.
2. Simple ones, to settle the look: Pillow, Counting Sheep, Chamberstick, Slippers, Midnight Snack, Bedside Clock.
3. The ones with more parts: Quilt, Picture Book, Glow Squid Night Light, Dream Charm, the seven Cuddly Toys.
4. The most work: Allay Music Box.
5. The Peddler's outfit and prices.
6. Vibrant Visuals for the ones from before: Pillow, Counting Sheep, Slippers, Midnight Snack, Bedside Clock, Quilt and Picture Book.
   The Glow Squid Night Light has its maps and its teal light.
   The candle flame and the Chamberstick's dish need a look too.

## Still to decide
- **Is it permanent or seasonal?** Suggestion: permanent. It would be the only permanent set, so the Peddler would come all year.
  Until 28 February 2027 he'd bring Winter 2026 on two visits out of three.
- **Overlap with other themes.** Hearthside lists candles, and Library a reading candle. Suggestion: keep the ring and dish for
  this set's candle. Hearthside can keep its folded blankets, because the Quilt only hangs on walls. Desert Caravan lists cushions in
  several colours, which Minecraft has itself since 26.50, so those can go.
