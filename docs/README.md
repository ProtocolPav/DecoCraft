# DecoCraft block log
Every block DecoCraft has, set by set: where it goes, what clicking it does, what it drops, and its ID and states.

## Sets
| Set | Blocks | Added in | Status |
|---|---|---|---|
| [Winter 2026](sets/winter-2026.md) | 7 | v1.3.0 | Seasonal, on sale until the end of February 2027 |
| [Sleepy Time](sets/sleepy-time.md) | 18 | v2.2.0 | Always on sale |

The Kitchen set was in v1.0.0 to v1.3.0. Since v2.0.0 it's on its own branch, `drop/kitchen`, until it's ready to come back.

Ideas for more sets are in the [theme issues](https://github.com/ProtocolPav/DecoCraft/labels/theme).

## Rules every block follows
These are about clicking. How blocks behave in the world, and where they can go, is in the **[rules for every block](rules.md)**.
- **Click with an item** to add it. In Survival it's used up, in Creative it isn't.
- **Click with an empty hand** to take the last thing back. If a block has something to open, close or switch, an empty hand
  does that instead, and you **sneak** to take things out.
- **Breaking a block** drops everything that was in or on it.
- **Items a block doesn't use** count as an empty hand, so you don't have to put them away first. The sets' pages only say "empty hand".
  The item isn't used: a pearl isn't thrown, and food isn't eaten. Only buckets for water are left to the game.
- **Items a block does use** do nothing if it has no room for them. A fifth pillow doesn't take one off.
- **Tooltips** are only for what you wouldn't find out by yourself. [More about them](rules.md#tooltips).
- **Light** goes from 0 to 15. A torch is 14.

## Adding a set
1. Read the [rules for every block](rules.md). They're strict.
2. Copy the layout of a set's page into `sets/<name>.md`, with a `###` section for each block.
3. Add the set to the table above.
4. When something changes later, change the block's section and add a line to the page's **History**.

`bun run check` fails if a block has no section here, or if its section leaves out one of its states or an item that can be
used on it.
