# Winter 2026
**Cosy at home:** everything you'd put around a warm room while it snows outside. A seasonal set of 7 blocks, planned to be
on sale until the end of February 2027. After that it's retired, but blocks that people own keep working.

Not released yet. It's on the `drop/winter-2026` branch, and the Peddler doesn't sell it yet.

Unless it says otherwise, a block stands on anything, faces you when you place it, and gives no light.

### Snow Globe
`decocraft:snow_globe_2026`. This year's collectible: every winter gets a new globe with one scene of its own.
- **Empty hand:** shakes it. Snow falls around the cabin for 5 seconds, then settles.
- **States:** `shaken`, true or false

### Little Spruce Tree
`decocraft:little_spruce`, and `decocraft:potted_little_spruce` when it's in a flower pot
- **Goes** on grass, dirt, coarse or rooted dirt, podzol, mycelium, moss, pale moss, mud, muddy mangrove roots and
  farmland, like a flower. You can walk through it, and it comes off when the block below is gone.
- **Potting:** click a flower pot with the tree, or the tree with a flower pot. The second way keeps its decorations. A plant
  that was in the pot drops on the ground.
- **Click with** sweet berries for red baubles, a gold nugget for gold ones, glow berries for lights, and a gold ingot for the
  star. In any order, once each.
- **Empty hand:** switches the lights if it has them, otherwise takes the last decoration off. **Sneak:** always takes one off.
- **Taking it out of the pot:** once it's bare, an empty hand takes the tree and leaves the flower pot.
- **Drops** its decorations, and also the tree and the flower pot when it's potted.
- **Light:** 7 with the lights on
- **States:** `red_baubles`, `gold_baubles`, `lights`, `lit` and `star`, true or false

### Present
`decocraft:presents`
- **Click with** another present from `decocraft:presents`: adds it, up to 4 different ones. **Empty hand:** takes one off.
- **States:** `count` 1 to 4

### Stocking
`decocraft:stocking`
- **Goes** on walls. You can walk through it.
- **Click with** a cookie to stuff it with presents, or coal for someone naughty. Clicking with the other one swaps them.
- **Dye it** with red dye or green dye.
- **Empty hand:** takes out what's in it.
- **States:** `colour`, which is red or green; `contents`, which is empty, stuffed or coal

### Wreath
`decocraft:wreath` on a wall, and `decocraft:candle_wreath` when it's lying on top of a block

On a wall:
- **Click with** sweet berries for berries, and red wool for a bow. You can walk through it.
- **Empty hand:** takes the last one off.
- **States:** `berries` and `bow`, true or false

On top of a block:
- **Click with** a candle, red candle, white candle or green candle: adds it, up to 4 in any mix.
- **Flint and steel:** lights them all. It doesn't wear down.
- **Empty hand:** puts them out if they're lit, otherwise takes the last one off.
- **Drops** the wreath and its candles.
- **Light:** 3 for each lit candle, up to 12
- **States:** `candle_1`, `candle_2`, `candle_3` and `candle_4`, which are none, plain, red, white or green; `lit`, true or
  false

### Gingerbread Castle
`decocraft:gingerbread_castle`
- **Click with** these, in this order. It's placed with only its walls and gate.

  | Step | Item | What it adds |
  |---|---|---|
  | 1 | cookie | four towers |
  | 2 | cookie | the keep in the middle |
  | 3 | sugar | icing |
  | 4 | sweet berries | red roofs and gumdrops |
  | 5 | glowstone dust | lit windows |
  | 6 | stick | the flag |

- **Empty hand:** takes the last step apart.
- **Light:** 5 once the windows are lit
- **States:** `stage` 0 to 6

### Fairy Lights
`decocraft:fairy_lights`
- **Goes** on walls. Both ends are at the same height, so a row joins up. You can walk through it.
- **Empty hand:** goes through warm, coloured, twinkling and off.
- **Light:** 7 unless they're off
- **States:** `mode`, which is warm, coloured, twinkle or off

## History
- **Not released yet:** all 7 blocks are made, and can be tried in the test build.
