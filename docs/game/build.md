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
Wave 5   food       trades     family     chiefs     lands     trips
```

**The first thing to play on a phone takes two sessions in a row: [floor](parts/floor.md), then [river](parts/river.md).** In it: one valley, two people the player can change between, walking, felling, hunting, carrying by hand, in a sack, a backpack or a cart they built, fires, food that is eaten where people are, a night that gets dark, a river with three ways over, somebody on the other side who comes home with whoever crossed, and a world that is there again when it is opened. No danger yet.

Built one after another, the order is the order of this page, left to right and top to bottom.

## The waves

| Wave | Part | What it adds | Reads offers of | What is left if building stops here |
| --- | --- | --- | --- | --- |
| 0 | [floor](parts/floor.md) | The joined branches, the clock, log, save, page, `life` and `hands` | | A valley to walk and work in |
| 1 | [river](parts/river.md) | Three ways over, the stranger | | The first challenge, with a beginning and an end |
| 1 | [night](parts/night.md) | Torches, lamp posts, feeding fires, cold | homes, lead, wolves | Night matters |
| 1 | [homes](parts/homes.md) | Sleep, beds, being worn, houses | night, lead, food | A town that can grow |
| 2 | [work](parts/work.md) | "Keep this much here", hauling both ways, sacks and backpacks | life, river, night, boar | People who can be trusted with the work |
| 2 | [lead](parts/lead.md) | Asking somebody along, groups, orders that stand | river, night, homes, boar, work | Doing things with several people |
| 2 | [boar](parts/boar.md) | The thicket and its berries | lead, work, food | A second challenge, near home |
| 2 | [wolves](parts/wolves.md) | The far wood, dark that can hurt | lead, away, work | The far bank has a price |
| 3 | [crag](parts/crag.md) | Stone | work | Bridges |
| 3 | [bog](parts/bog.md) | Peat | work | Fires that last the night |
| 3 | [water](parts/water.md) | Fish and oil | work | Lamps |
| 3 | [tower](parts/tower.md) | A ruin, a traveller | work | A light seen from everywhere |
| 4 | [carts](parts/carts.md) | Sledge, roads cut for carts, carts in the hauling, worn ways | work, river, life | Heavy goods move |
| 4 | [meadow](parts/meadow.md) | A second town | homes, lead, river | Two towns that need each other |
| 4 | [away](parts/away.md) | The three marks, what can happen while closed, raiders, one account on return | homes, wolves | A world that goes on |
| 5 | [food](parts/food.md) | Fields | work, life | More mouths |
| 5 | [trades](parts/trades.md) | Skills that are taught | work | People worth keeping |
| 5 | [family](parts/family.md) | Children, growing old, newcomers | homes, life, trades, boar | A town that outlives its people |
| 5 | [chiefs](parts/chiefs.md) | Town leaders and a king | homes, life, work | Many towns with few orders |
| 5 | [lands](parts/lands.md) | Other lands | lead, life, work | Somewhere else to go |
| 5 | [trips](parts/trips.md) | Going somewhere together, from two people to hundreds: what they carry, eat and sleep under | lead, night, homes, river, trades | New towns far off, and everybody in one place when it matters |

"Reads offers of" is never "waits for". Until that part lands its offers give the plain answers in [the foundation](foundation.md), section 7, and every brief is checked with those.

**Trips stand last, and the floor is ready for them from the first day:** meals from what is at hand, hunger that slows before it hurts, staying in another town, stores and carts that belong to a trip, and groups inside groups are in the foundation. So a world begun with the floor alone can go on trips later without being changed. `trips` needs `lands` for a road longer than a day and `lead` for more than two people; without them it is a walk in one valley.

## Rules for every session

1. Read [the foundation](foundation.md), your brief, [the core](core.md) where you call it, and nothing else you do not need. Work only in the files your brief owns. A stub for each is already there.
2. If something is missing in `types.ts`, `core.ts` or `offers.ts`, say so and stop at that point. One session at a time may change those files, in a change of its own, with all laws run again.
3. Your check script fails when the brief says it fails. If a number in the brief turns out bad for play, change the brief and the check together and write down what was seen.
4. Everything you draw goes on your sheet in the catalog in the same change.
5. Before landing: `npm run typecheck`, `npm run build`, `npm run check` and `npm run sweep` with unchanged output, `npm run check:game`, and an agent plays it in a browser at phone size. [Testing](testing.md) says how.
6. Raise your part's `version` when what it does changes, with an `upgrade` for worlds saved before.

## Landing a wave

Parts of a wave touch no common file, so they can land in any order. Then, before the next wave starts, one session does this and nothing else: brings them together, runs everything in rule 5, lets the simulated players of [testing](testing.md) play the real thing for 100 valleys, and reads the numbers against the limits. **After wave 2, hauling is looked at first.** Wave 3 does not start on helpers who cannot be trusted.

After every landing it is a whole game that can be left as it is. Nothing later is promised on the screen: a place whose part is not built yet is only part of the view.

Things set aside are in [later](later/README.md). Nothing here needs them.
