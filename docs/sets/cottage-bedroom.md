# Cottage Bedroom
**Goodnight:** the last ten minutes before you sleep. A set of 18 blocks for small bedrooms, from
[the theme issue](https://github.com/ProtocolPav/DecoCraft/issues/16).

> **Not released yet.** All 18 blocks are built. The Quilt didn't load in the game at first, so that one, the clock's new dial and lying
> on beds still have to be tried there. The part up to **Before release** becomes the set's page in the block log, and the rest goes when the set is released.
> IDs and states can still change until then, but not afterwards.

Unless it says otherwise, a block stands on top of any other block, faces you when you place it, and gives no light.

## In and on the bed
### Quilt
`decocraft:quilt`. Quilts with the same pattern next to each other join into one big quilt.
- **Goes** on walls. You can walk through it.
- **Look:** it hangs from an oak rod by three loops. Patchwork is blue, pink and yellow, stripes are blue and white, stars are a big yellow star on a night sky, and flowers are pink and white squares. The cloth is in the tones of Minecraft's cushions, with a white back.
- **Joining:** to the left, right, top and bottom, on the same wall and with the same pattern. The border only goes around the outside, the pattern runs on, and only the top row has a rod and loops.
- **Placing** one next to a quilt gives it the same pattern, so that it joins. **Empty hand:** goes through patchwork, stripes, stars and flowers, for the whole big quilt at once, up to 64
  blocks. **Sneak** to change only the one you click, so that two different quilts can hang side by side.
- **Models:** one for each pattern, because the game doesn't load a block with too many parts in one.
- **States:** `pattern`, which is patchwork, stripes, stars or flowers; `joined` 0 to 15, which adds up 1 for the left, 2 for the right, 4 for the top and 8 for the bottom, as you look at it

### Pillow
`decocraft:pillow`
- **Click with** another pillow: adds it, up to 4. The second leans against the first, and the others go on top. **Empty hand:** takes one off.
- **On a bed:** it lies on the mattress, 7 pixels lower. When the bed is taken away, it stays and moves back up.
- **States:** `count` 1 to 4, and `on_bed`, true or false

### Counting Sheep
`decocraft:counting_sheep`. A toy sheep jumping over a little oak fence, with more of the fence behind it.
- **Click with** another one: adds a sheep, up to 4. The second has landed, the third waits its turn, and the last one is black
  and has fallen asleep. **Empty hand:** takes one off.
- **On a bed:** it lies on the mattress, 7 pixels lower. When the bed is taken away, it stays and moves back up.
- **States:** `count` 1 to 4, and `on_bed`, true or false

### Picture Book
`decocraft:picture_book`. A bedtime story.
- **Look:** a night-blue cover with gold corners, gold bands on the spine, a moon and a star on the front, and a red ribbon between the pages. Open, both halves tilt up a bit, so that you can see the pictures from the front. The paper is uneven and gets darker towards the fold. The creeper is the face from Minecraft's own creeper, pixel for pixel, next to a story with a big red first letter and a poppy. The dragon, villager and bed are drawn in Minecraft's colours, and the paper and gold are those of the enchanting table's book.
- **Empty hand:** turns the page: closed, a creeper, a dragon, and a villager asleep at the end.
- **On a bed:** it lies on the mattress, 7 pixels lower. When the bed is taken away, it stays and moves back up.
- **Anchor:** a see-through pixel above the book, only while it's on a bed. Without it, the game finds nothing of the model in its block and doesn't load it.
- **States:** `page`, which is closed, creeper, dragon or end, and `on_bed`, true or false

## Cuddly Toys
Seven blocks, one for each toy, so that you can collect them and put them next to each other. They belong on the bed too.
- **Clicking** does nothing, so they have no tooltip.
- **On a bed:** they sit on the mattress, 7 pixels lower. When the bed is taken away, they stay and move back up.
- **Look:** they face you with a big head and their feet out, in the exact colours of Minecraft's own. Each one has a tiny label sewn
  in at the side: flat, one pixel wide and two tall, purple over yellow like Minecraft's wool. It's the same on all of
  them, and the colours aren't those of a country's flag.
- **Vibrant Visuals:** cloth all over, dull and soft like wool. Only the eyes of the fox, the axolotl, the bee and the Cheeky Bugger
  shine. Nothing glows.

### Cuddly Panda
`decocraft:cuddly_panda`
- **States:** `on_bed`, true or false

### Cuddly Fox
`decocraft:cuddly_fox`
- **States:** `on_bed`, true or false

### Cuddly Axolotl
`decocraft:cuddly_axolotl`. A pink one. Its gills are flat and see-through around the edges, so it needs `alpha_test`.
- **States:** `on_bed`, true or false

### Cuddly Creeper
`decocraft:cuddly_creeper`. A baby one, with the real creeper's face.
- **States:** `on_bed`, true or false

### Cuddly Bee
`decocraft:cuddly_bee`. Its wings are flat with rounded corners, so it needs `alpha_test`.
- **States:** `on_bed`, true or false

### Cuddly Warden
`decocraft:cuddly_warden`. It has a little heart on its chest. Its horns are flat and see-through around the edges, so it needs
`alpha_test`.
- **States:** `on_bed`, true or false

### Cuddly Cheeky Bugger
`decocraft:cuddly_cheeky_bugger`. The pink fish from Amethyst's Fishing Bonanza, with its eyebrows, its grin and its little hat.
- **States:** `on_bed`, true or false

## Bedside
### Chamberstick
`decocraft:chamberstick`. A little gold dish with a ring to carry it by, like the Peddler's. It's empty when you place it, and
its candle works like one on its own.
- **Click with** any of Minecraft's 17 candles: puts it in, or swaps it with the one that's there. That's a plain candle, or a white
  candle, light gray candle, gray candle, black candle, brown candle, red candle, orange candle, yellow candle, lime candle,
  green candle, cyan candle, light blue candle, blue candle, purple candle, magenta candle or pink candle.
- **Click with** flint and steel or a fire charge: lights it, unless it's in water. Water puts it out as well.
- **Empty hand:** puts it out. If it isn't lit, takes the candle.
- **Light:** 3 when it's lit, like one candle
- **Drops** its candle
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
  beat. It slows down at the end, like a spring running out, and the allay stops facing the front of the box, which is where you stood when you placed it. Clicks do nothing until
  then.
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
- **Look:** the clock item in its own colours, 12 pixels wide and 3 deep. The back has a keyhole to wind it up. What's behind the window comes from the pictures of Minecraft's own clock, every fourth of its 64.
- **Shows** the time in the world by itself, in 16 steps. They follow the sun like Minecraft's clock does, so they take longer around noon than around midnight. Clicking it does nothing.
- **States:** `time` 0 to 15, where 0 is noon and 8 is midnight

## Before release
**Try these in the game.** They can't be tested without it:

1. **Quilt:** does it load now, and does a 2 by 2 join?
2. **On a bed:** a Pillow can be placed on one by sneaking, but floated. Now `minecraft:transformation` moves it down by 7 pixels. Does its
   outline move along, can you still click it, and can you still sleep in the bed?
3. **Bedside Clock:** hold a clock next to it. Ours has 16 steps instead of 64, so it can be a little behind or ahead.
4. **Vibrant Visuals:** the gold of the clock and the book, the glass of milk, and the light of the squid.
5. **The Peddler:** `/scriptevent decocraft:peddler cottage_bedroom`. Does the candle stay on his hat when he looks around, and does he
   still look right in his winter clothes?

## Code it needs
| Blocks | Kind | New code |
|---|---|---|
| Pillow, Counting Sheep, Midnight Snack | `counter` | Done |
| Picture Book | `cycle` | Done |
| Glow Squid Night Light | `cycle` | Done |
| The seven Cuddly Toys | none, they aren't clicked | Done |
| Everything that goes on a bed | `on_beds` | Done, in `index.ts` |
| Quilt | `cycle` with `joins` | Done: `joins.ts`. Placing, breaking or clicking one looks at the four around it and updates their `joined`. Minecraft's own `minecraft:connection` trait only goes sideways and doesn't know about patterns |
| Bedside Clock | none, it isn't clicked | Done: `clock.ts`. Once a second it looks at the time in the world, and turns the dial if it's time, with Minecraft's own formula for where the sun is |
| Chamberstick | `candlestick` | Done: a new kind, for any of Minecraft's candles |
| Slippers | `holder` | Done |
| Dream Charm | `decorate` | Done |
| Allay Music Box | `tune` | Done: a new kind, which plays written music and moves `turn` on by one with each beat. `score.ts` turns the notes into sounds, and the lullaby is in `lullaby.ts` |

- **The allay's texture** belongs to a mob, so our `terrain_texture.json` has a name for it, `decocraft:allay`. Test in the game that a
  block can use it. If it can't, the box needs a copy of our own, with maps.
- **The allay** has eight poses that take turns, because a block's model can't be animated.
- **Clicks during the tune** do nothing. The script keeps track of that and not a state, so that a music box in a chunk that
  unloads halfway can be wound up again.
- **Candle flames** are particles, like Minecraft's own. Ours has the same picture and size, but doesn't last as long: the game's
  own could stay for 11 seconds after the candle is put out.
- **Block permutations:** 1,656 for all of DecoCraft. The Chamberstick has 384 of them, for its candles, which is why it isn't copper: eight kinds of it would be 3,072. The Glow Squid Night Light has 12 for each of its eight. The Bedside Clock also has 384, for its times, walls and directions, and so does the Quilt, for its patterns, joins and walls. The limit in `bun run check` is 32,768.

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
[the rules](../rules.md#it-works-with-vibrant-visuals). All of them have theirs: cloth is dull and lets light through, the clock's case is gold
behind a smooth window, and so are the book's corners. Only the Glow Squid Night Light glows.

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
**Outfit:** his normal hat, coat and pack, so that you can tell it's the same Peddler. Only two things are different: a lit candle stands on the
brim of his hat, and the roll on his pack is a patchwork quilt. The other outfits have nothing painted where the candle is, so it doesn't
show there.

The prices are in `behaviour_pack/trading-dev/cottage_bedroom.json`. He brings one small thing, two decorations, a showpiece and a bargain, like in Winter 2026.

The six other small things are twice as likely as each toy, because there are seven of those.

| Slot | Price on top | What he sells, and what for |
|---|---|---|
| Small thing | 3-5 emeralds | 2 Pillows for 3 white wool · 2 Counting Sheep for 3 white wool · Slippers for 2 leather · Chamberstick for 2 gold ingots · Midnight Snack for a milk bucket · Picture Book for a book · each Cuddly Toy for 3 white wool |
| Decoration | 5-10 emeralds | Quilt for 4 white wool · Dream Charm for 4 string · Bedside Clock for 4 gold ingots |
| Showpiece | 3-5 diamonds | Allay Music Box for 6 amethyst shards · Glow Squid Night Light for 6 glow ink sacs |
| Bargain | nothing | 8 Pillows for 32 feathers, 4 phantom membranes or a cake · 8 Counting Sheep for 32 white wool, 16 mutton or 2 golden apples · 4 Quilts for 32 white wool, 4 phantom membranes or 8 honey bottles |

## Still to decide
- **Is it permanent or seasonal?** It's set up as permanent, as suggested: `PERMANENT` in `seasons.ts`. It's the only permanent set, so the
  Peddler comes all year. Until 28 February 2027 he brings Winter 2026 on two visits out of three.
- **Overlap with other themes.** Hearthside lists candles, and Library a reading candle. Suggestion: keep the ring and dish for
  this set's candle. Hearthside can keep its folded blankets, because the Quilt only hangs on walls. Desert Caravan lists cushions in
  several colours, which Minecraft has itself since 26.50, so those can go.
