# 1. The first winter

Two people, some sacks, and a winter coming. This is the playable version's
game, kept as it is. It is the one challenge that has already been built.

Marks used in all eight files: **playable** means the number is already in
`src/seasons.ts`. **Guess** means the simulation ran with it and nobody has
played it. **Measured** means a script counted it.

## What you see first

Geese going over in summer if the winter will be hard. A stack of sacks by the
fire that is plainly too small. Corn that will not be ready until autumn.

## What it does, and to whom

Everybody eats more in a hard winter, and anybody without a bed eats more again.
Going short once makes a person weak. Going short twice running kills them.
Children are fed first, so it is the grown people who go short.

## Ways through

| Way | What it costs |
| --- | --- |
| **Break a field** | Two people for a season, and nothing to eat from it until autumn |
| **Live off the woods** | The woods give half as much for two seasons after a big push |
| **Take in a stranger** | Two sacks a season from the day they arrive |

A house is needed whichever you pick. It takes two people for a season.

**Measured** over 300 valleys with the project's own script: fields first is
settled after three years in 66%, children early in 76%, a spare bed for
strangers in 37%, and the woods alone in 18%. So two ways are strong, one is
fair, and one needs full woods.

## Where you choose it

At the edge of the grass for a field, on an empty plot for a house, at the trees
to gather, and on the road when a stranger stands there.

## If you leave it alone

People who are never given a choice gather food and mostly live, as two people
who never become more. **Measured:** 12% die out in three years, 88% hold on,
and none get as far as five people.

**While the game is closed** they gather, sow what is broken and mend what is
built. Until you own something outside the safe ground, nobody can die while you
are away except of old age. If a season would kill somebody, the valley stops
the evening before and waits for you. So closing the game never saves anybody
and never costs anybody: you come back to the same trouble, with time to answer
it. This almost never comes up: four times in 1,000 worlds (**measured**).

## What it gives you, and what goes quiet

- You get a house, a field, a child on the way, and the first small surplus.
- From now on people sow, cut, mend and gather without being asked.
- After you have asked for two children, families have them unasked. They want a
  spare bed, a full store and a year between.
- **What it opens:** the home ground holds four fields and three houses
  (**playable**). At seven or eight people that is nearly all in use, and the
  only empty grass you can see is across the river.

## What is drawn

Everything exists: `drawLeanTo`, `drawSack`, `drawTilled`, `drawBerryBush`,
`drawChild`, `drawHungryMark` and `drawCairn` in `src/art.ts` on the valley
branch, with `buildStructure`, `buildCropSprout`, `buildCropTall` and
`buildBird` for the geese. **New:** the edge of the safe ground, described in the
[README](README.md#the-safe-start).

## Rules

All of `liveSeason` in `src/seasons.ts` stays. These are added, all **guess**:

- **Your own hands.** The person you are playing does half a person's extra work
  in a season you are there for.
- **Families unasked.** After two children asked for: a spare bed, a season's
  food and eight sacks over, four grown people, nobody weak, no lean year, four
  seasons since the last.
- **A lean year.** If anybody went short in the last four seasons, or sheep had
  to be eaten, or the store fell below a third of a season's food, no family
  starts a child. Everybody can see the empty store.
- **Past eight people** strangers come two fifths as often.
- **Past eight people, hunger takes one person a season at most.** The weakest
  are fed first and the rest stay weak. Before this rule one bad autumn could
  kill nine people of twenty at once (**measured**).
- **Old age.** From 88 seasons old, one chance in four each winter. The first
  two people are 16 seasons old when they arrive, so they have about eighteen
  years.
