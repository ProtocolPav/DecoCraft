# Kitchen
The first set: 23 blocks for a lived-in kitchen. Permanent, and sold by the Peddler since v1.2.0.

Unless it says otherwise, a block stands on top of any other block, faces you when you place it, and gives no light.

## Stack them up
### Mug
`decocraft:mugs`
- **Click with** another mug: adds it, up to 4 in different colours. **Empty hand:** takes one off.
- **States:** `count` 1 to 4

### Plate
`decocraft:plate_stack`
- **Click with** another plate: stacks it, up to 4. **Empty hand:** takes one off.
- **States:** `count` 1 to 4

### Spice Jar
`decocraft:spice_jars`
- **Click with** another spice jar: adds it, up to 4. **Empty hand:** takes one off.
- **States:** `count` 1 to 4

### Milk Bottle
`decocraft:milk_bottles`
- **Click with** another milk bottle: adds it, up to 4. **Empty hand:** takes one off.
- **States:** `count` 1 to 4

## Fill them
### Egg Basket
`decocraft:egg_basket`
- **Click with** an egg: adds it, up to 9. **Empty hand:** takes one out.
- **States:** `eggs` 0 to 9

### Cookie Jar
`decocraft:cookie_jar`
- **Click with** a cookie: adds it, up to 6. **Empty hand:** takes one out.
- **States:** `cookies` 0 to 6

### Bottle Rack
`decocraft:bottle_rack`
- **Click with** a glass bottle: puts it in the free slot closest to where you click. There are 6.
- **Empty hand:** takes out the closest one.
- **States:** `slot_1`, `slot_2`, `slot_3`, `slot_4`, `slot_5` and `slot_6`, true or false

## Serve food on them
Each holds one thing at a time. Clicking with another food swaps them, and gives the first one back.

### Chopping Board
`decocraft:chopping_board`
- **Click with** bread, carrot, cod, salmon or melon slice. **Empty hand:** takes it off.
- **States:** `food`, which is empty, bread, carrot, cod, salmon or melon

### Frying Pan
`decocraft:frying_pan`
- **Click with** an egg, brown egg, blue egg or cooked beef. **Empty hand:** takes it off.
- **States:** `food`, which is empty, egg, brown_egg, blue_egg or steak

### Baking Tray
`decocraft:baking_tray`
- **Click with** a cookie, potato or baked potato. **Empty hand:** takes it off.
- **States:** `food`, which is empty, cookie, potato or baked_potato

### Mixing Bowl
`decocraft:mixing_bowl`
- **Click with** wheat for dough, or beetroot for a salad. **Empty hand:** takes it out.
- **States:** `food`, which is empty, dough or salad

### Fruit Bowl
`decocraft:fruit_bowl`
- **Click with** an apple, sweet berries or glow berries. **Empty hand:** takes it out.
- **States:** `food`, which is empty, apple, sweet_berries or glow_berries

### Cake Stand
`decocraft:cake_stand`
- **Click with** a cake, pumpkin pie or cookie, while the dome is off.
- **Empty hand:** puts the glass dome on or takes it off. **Sneak:** takes the food, while the dome is off.
- **States:** `food`, which is empty, cake, pie or cookies; `dome`, true or false

### Cooking Pot
`decocraft:cooking_pot`
- **Click with** a water bucket, mushroom stew or rabbit stew, while the lid is off. You keep the empty bucket or bowl.
- **Scoop it out** with an empty bucket for water, or a bowl for stew.
- **Empty hand:** puts the lid on or takes it off. **Sneak:** pours water away. Stew needs a bowl.
- **Drops** itself. What's inside is lost.
- **States:** `contents`, which is empty, water, mushroom_stew or rabbit_stew; `lid`, true or false

## Hang them
### Hanging Herbs
`decocraft:hanging_herbs`, placed with one of six items: `decocraft:garlic`, `decocraft:chillies`, `decocraft:thyme`,
`decocraft:bay_leaves`, `decocraft:lavender`, `decocraft:onions`
- **Goes** under a block.
- **Click with** any of the six herbs: hangs it next to the others, up to 4 in any mix.
- **Empty hand:** takes the last one down. When none are left, the block is gone.
- **Drops** the herbs, since the block has no item of its own.
- **States:** `spot_1`, `spot_2`, `spot_3` and `spot_4`, which are empty or a herb

### Pot Rack
`decocraft:pot_rack`
- **Goes** under a block. It comes with everything on it.
- **Empty hand:** shows or hides the utensil closest to where you click.
- **States:** `fry_pan`, `pot`, `ladle` and `spatula`, true or false

### Tea Towel
`decocraft:tea_towel`
- **Goes** on a wall, where it hangs from a bar, or on top of a block, where it's folded up. You can walk through it.

## Click to change them
### Place Setting
`decocraft:place_setting`
- **Empty hand:** goes through mat, plate, cutlery and glass, and back to just the mat. It's placed with everything on it.
- **States:** `stage` 1 to 4

### Cookbook
`decocraft:cookbook`
- **Empty hand:** opens and closes it.
- **States:** `open`, true or false

### Oil Lamp
`decocraft:oil_lamp`
- **Empty hand:** switches it on and off. It's on when you place it, with a light of 14.
- **States:** `lit`, true or false

## Just for looks
### Copper Kettle
`decocraft:copper_kettle`

### Cheese Wheel
`decocraft:cheese_wheel`

### Utensil Crock
`decocraft:utensil_crock`

## History
- **v1.3.0:** nothing can be placed on the blocks anymore, snow doesn't pile up on them, and they can be waterlogged. Standing
  ones need something under them when they're placed. Hanging ones pop off when what they hang on is gone.
- **v1.2.1 and v1.2.2:** changed what the Peddler wants for his bargains.
- **v1.2.0:** the Peddler sells the set.
- **v1.1.1:** fixed the Tea Towel, which was missing from the game.
- **v1.1.0:** tooltips that say what clicking a block does.
- **v1.0.0:** added all 23 blocks.
