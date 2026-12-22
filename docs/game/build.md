# The build plan

Each box is one brief. Boxes on one line can be built at the same time: they own different files. After every line, what is there is a whole game that can be left as it is.

```
Wave 0   floor  -- the made-up world of 5,000 passes: nothing else starts before
           |
Wave 1   river      night      homes
           |          |          |
Wave 2   work       traits     jobs       lead       boar       wolves
           |
Wave 3   crag       bog        water      tower
           |
Wave 4   carts      meadow     away
           |
Wave 5   food       family     chiefs     lands
```

**The first thing to play on a phone is [the floor](parts/floor.md), then [the river](parts/river.md).** In it: a new valley every time, two people close together with one easy obstacle between them, either of whom the player can be, two views of one land, walking, felling, carrying, a cart, fires, food, a night that gets dark, a river with three ways over, and a world that is there again when it is opened. No danger yet.
**It carries the speed pages too:** the world of 5,000, a thousand people in one spot by day and in deep night, and a big town at night with either light, each with its own frame times. They are what says how it runs on a real phone.

Built one after another, the order is the order of this page, left to right and top to bottom.

## The waves

| Wave | Part | What it adds | Reads offers of | What is left if building stops here |
| --- | --- | --- | --- | --- |
| 0 | [floor](parts/floor.md) | The joined branches, one camera for the homepage and the game, two views, the clock, log, save, page, squads, `life` and `hands`, the speed pages | | A valley to walk and work in, and two people to bring together |
| 1 | [river](parts/river.md) | Three ways over | life, jobs | The first challenge, with a beginning and an end |
| 1 | [night](parts/night.md) | Torches, lamp posts, feeding fires, cold | homes, lead, wolves | Night matters |
| 1 | [homes](parts/homes.md) | Sleep, beds, being worn, houses, water | night, lead, food, jobs | A town that can grow |
| 2 | [work](parts/work.md) | What somebody does next, "keep this much here", hauling both ways, the great way | life, river, night, boar, traits, jobs | People who can be trusted with the work |
| 2 | [traits](parts/traits.md) | How the three traits grow, and what they do for others | | People who are not alike |
| 2 | [jobs](parts/jobs.md) | Getting good, teaching, rough and sound, what only a master makes | | People worth keeping |
| 2 | [lead](parts/lead.md) | Asking somebody along, squads, orders that stand | river, night, homes, boar, work, traits | Doing things with several people |
| 2 | [boar](parts/boar.md) | The thicket and its berries | lead, work, food, jobs | A second challenge, near home |
| 2 | [wolves](parts/wolves.md) | The far wood, dark that can hurt | lead, away, work, jobs | The far bank has a price |
| 3 | [crag](parts/crag.md) | Stone | work, jobs | Bridges |
| 3 | [bog](parts/bog.md) | Peat | work, jobs | Fires that last the night |
| 3 | [water](parts/water.md) | Fish and oil, and somebody who lives there | work, jobs | Lamps |
| 3 | [tower](parts/tower.md) | A ruin, a traveller | work, jobs | A light seen from everywhere |
| 4 | [carts](parts/carts.md) | Sledge, carts in the hauling, worn ways | work, river, life, jobs | Heavy goods move |
| 4 | [meadow](parts/meadow.md) | A second town | homes, lead, river | Two towns that need each other |
| 4 | [away](parts/away.md) | The three marks, what can happen while closed, raiders, one account on return | homes, wolves | A world that goes on |
| 5 | [food](parts/food.md) | Fields | work, life | More mouths |
| 5 | [family](parts/family.md) | Children, newcomers | homes, life, jobs, boar | A town that grows from within |
| 5 | [chiefs](parts/chiefs.md) | Town leaders and a king | homes, life, work | Many towns with few orders |
| 5 | [lands](parts/lands.md) | Other lands, side by side in the wide view | lead, life, work | Somewhere else to go |

"Reads offers of" is never "waits for". Until that part lands its offers give the plain answers in [the foundation](foundation.md), section 7, and every brief is checked with those.

## Rules for every part

1. Read [the foundation](foundation.md), the brief, [the core](core.md) where it is called, and nothing else that is not needed. Work only in the files the brief owns. A stub for each is already there.
2. If something is missing in `types.ts`, `core.ts` or `offers.ts`, stop at that point and say so. Those files change only in a change of their own, with all laws run again.
3. The check script fails when the brief says it fails. If a number in the brief turns out bad for play, change the brief and the check together and write down what was seen.
4. Everything that is drawn goes on the part's sheet in the catalog in the same change, as a `Pic` for the `Stage` and never on a canvas of its own.
5. Before landing: `npm run typecheck`, `npm run build`, `npm run check` and `npm run sweep` with unchanged output, `npm run check:game`, and a round of playing it in a browser at phone size. [Testing](testing.md) says how.
6. Raise the part's `version` when what it does changes, with an `upgrade` for worlds saved before.

## Landing a wave

Parts of a wave touch no common file, so they can land in any order. Then, before the next wave starts: bring them together, run everything in rule 5, let the simulated players of [testing](testing.md) play the real thing for 100 valleys, and read the numbers against the limits.

- **The world of 5,000 and the thousand in one spot pass at every landing,** with every part that is there, within the limits in [the foundation](foundation.md), section 9. The first time is the end of wave 0, and wave 1 waits for it.
- **After wave 2, hauling is looked at first.** Wave 3 does not start on helpers who cannot be trusted.

After every landing it is a whole game that can be left as it is. Nothing later is promised on the screen: a place whose part is not built yet is only part of the view.

Things set aside are in [later](later/README.md). Nothing here needs them.
