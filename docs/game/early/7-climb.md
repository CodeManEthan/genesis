# 7. The climb for iron

There has been a red streak in the grey rock since the first morning. Now there
is a way to the foot of it.

## What you see first

The rock itself, on the skyline. After a hard winter, fresh stones at the bottom
of the slope. That is the warning, and it is always there before you go.

## What it does, and to whom

It hurts climbers, one at a time. The rock is loose in spring after a hard
winter, in a wet summer, and under snow. When it is loose, one of the party is
hurt for certain. When it is not, nobody is. You can see which it is.

## Ways through

| Way | What it costs | What it gives |
| --- | --- | --- |
| **Ropes** | Three people gone for a season, each time you go | Four pieces of iron |
| **Cut a path** | Six grown people, two or three seasons | Two pieces every year after, for one person's summer |

Then a smithy, which takes two people about a season. It burns charcoal, so it
needs no peat, and people who came over the ice can build one too.

Tools wear out, so this is never quite finished. Ropes mean going back every few
years.

## Where you choose it

At the foot of the rock, where you can see whether fresh stones have come down.

## If you leave it alone

Nothing goes wrong. The town grows to about twenty people (**measured**) and
stops, and nobody can leave to start a second one.

**While the game is closed** a path you began goes on being cut. Nobody climbs
on ropes unless you ask.

## What it gives you, and what goes quiet

- **Iron tools.** Everybody holding one does a quarter more work. With four in
  use every field gives two sacks more. In a fight, somebody holding one counts
  as two.
- The yearly trip up the path is unasked.
- **What it opens:** more people than the valley can feed, and tools to send
  with some of them.

## What is drawn

- **Exists:** `buildRock`, `buildQuarryBlocks`, `buildStructure` with the role
  `smithy`, `drawBot` carrying, and the bare rock from `outcropTint`. Rock lies
  inside the drawn area in 199 of 200 valleys (**measured**).
- **On a sketch branch:** `bakeScree`, `buildScreeBlock` and `buildSpoil`, which
  draw the loose slope and the cut path.
- **New:** a cliff face people can stand under, a rope with somebody on it, and
  the red streak. The ground in this project is flat, so the cliff has to be a
  tall drawing with a blocked strip at its foot, not real height.

## Rules

| Rule | Number | From |
| --- | --- | --- |
| Ropes | 3 go, 4 grown people in the town, 4 iron, not in winter unless over the ice | guess |
| Loose rock | winter; spring after a hard winter; a wet summer | guess |
| Loose rock hurts | exactly one climber, who is weak for a season | guess |
| Path | 14 people-seasons, 6 grown people, needs a way over the marsh | guess |
| The path each year | one person in summer, 2 iron | guess |
| Smithy | 3 people-seasons, 2 grown people, no peat | guess |
| Wear | one tool in five each winter, rounded up | guess |
| A tool | a quarter more work; counts as one more person against wolves | guess |
| Four tools | two sacks more from every field | guess |

## What the simulation showed

**Measured**, 300 worlds:

| | Best in | Within one person of the best | People, 20 years in |
| --- | --- | --- | --- |
| Path | 83% | 98% | 21.2 |
| Ropes | 17% | 82% | 20.8 |

Both work, and they are half a person apart. But the path is the better one far
too often. The limit set in the [README](README.md#how-agents-test-it) is 75%, so
this challenge **fails its own test**. Sixteen changes to the costs were tried and
none brought it below 78%. It needs a second reason to go by rope, and that is
the first thing to settle when it is built.

**What is also weak:** a careful player on ropes simply waits for a dry season,
so the danger never bites. It is a lesson in looking before you go, more than a
threat. If that feels flat in play, make the good season rarer before making the
fall worse.
