# The build plan

Each box is one session and one brief. Boxes on one line can be built at the same time: they own different files. After every line, what is there is a whole game that can be left as it is.

```
Wave 0   floor
           |
Wave 1   river      night      homes
           |          |          |
Wave 2   work       lead       boar       wolves
           |
Wave 3   crag       bog        water      tower
           |
Wave 4   carts      meadow     away
           |
Wave 5   food       trades     family     chiefs     lands
```

**The first thing to play on a phone takes two sessions in a row: [floor](parts/floor.md), then [river](parts/river.md).** In it: one valley, two people you can change between, walking, felling, carrying, a cart, fires, food, a night that gets dark, a river with three ways over, somebody on the other side who comes home with you, and a world that is there again when you open it. No danger yet.

If only one session can run at a time, the order is the order of this page, left to right and top to bottom.

## The waves

| Wave | Part | What it adds | Reads offers of | What is left if building stops here |
| --- | --- | --- | --- | --- |
| 0 | [floor](parts/floor.md) | The joined branches, the clock, log, save, page, `life` and `hands` | | A valley to walk and work in |
| 1 | [river](parts/river.md) | Three ways over, the stranger | | The first challenge, with a beginning and an end |
| 1 | [night](parts/night.md) | Torches, lamp posts, feeding fires, cold | homes | Night matters |
| 1 | [homes](parts/homes.md) | Sleep, beds, being worn, houses | night | A town that can grow |
| 2 | [work](parts/work.md) | "Keep this much here", hauling both ways, the pack frame | carts | People who can be trusted with the work |
| 2 | [lead](parts/lead.md) | Asking somebody along, groups, orders that stand | | Doing things with several people |
| 2 | [boar](parts/boar.md) | The thicket and its berries | lead | A second challenge, near home |
| 2 | [wolves](parts/wolves.md) | The far wood, dark that can hurt | night, river | The far bank has a price |
| 3 | [crag](parts/crag.md) | Stone | | Bridges and stone houses |
| 3 | [bog](parts/bog.md) | Peat | | Fires that last the night |
| 3 | [water](parts/water.md) | Fish and oil | night | Lamps |
| 3 | [tower](parts/tower.md) | A ruin, a traveller | | A light seen from everywhere |
| 4 | [carts](parts/carts.md) | Sledge, carts in the hauling, worn ways | work | Heavy goods move |
| 4 | [meadow](parts/meadow.md) | A second town | work, homes | Two towns that need each other |
| 4 | [away](parts/away.md) | The three marks, what can happen while closed, raiders, one account on return | homes, night | A world that goes on |
| 5 | [food](parts/food.md) | Fields | work | More mouths |
| 5 | [trades](parts/trades.md) | Skills that are taught | family | People worth keeping |
| 5 | [family](parts/family.md) | Children, growing old, newcomers | homes, trades | A town that outlives its people |
| 5 | [chiefs](parts/chiefs.md) | Town leaders and a king | lead, work | Many towns with few orders |
| 5 | [lands](parts/lands.md) | Other lands | meadow, carts | Somewhere else to go |

"Reads offers of" is never "waits for". Until that part lands its offers give the plain answers in [the foundation](foundation.md), section 7, and every brief is checked with those.

## Rules for every session

1. Read [the foundation](foundation.md), your brief, [the core](core.md) where you call it, and nothing else you do not need. Work only in the files your brief owns. A stub for each is already there.
2. If something is missing in `types.ts`, `core.ts` or `offers.ts`, say so and stop at that point. One session at a time may change those files, in a change of its own, with all laws run again.
3. Your check script fails when the brief says it fails. If a number in the brief turns out bad for play, change the brief and the check together and write down what was seen.
4. Everything you draw goes on your sheet in the catalog in the same change.
5. Before landing: `npm run typecheck`, `npm run build`, `npm run check` and `npm run sweep` with unchanged output, `npm run check:game`, and an agent plays it in a browser at phone size. [Testing](testing.md) says how.
6. Raise your part's `version` when what it does changes, with an `upgrade` for worlds saved before.

## Landing a wave

Parts of a wave touch no common file, so they can land in any order. Then, before the next wave starts, one session does this and nothing else: brings them together, runs everything in rule 5, lets the simulated players of [testing](testing.md) play the real thing for 100 valleys, and reads the numbers against the limits. **After wave 2, hauling is looked at first.** Wave 3 does not start on helpers who cannot be trusted.

If somebody wants to stop, stop after a landing. Nothing later is promised on the screen: a place whose part is not built yet is only part of the view.

Things set aside are in [later](later/README.md). Nothing here needs them.
