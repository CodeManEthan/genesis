# 6. The marsh

Between the town and the high ground lies black water and sedge. It makes people
ill, it swallows carts, and it is full of fuel.

![A half-laid path across a marsh, with rocky ground behind](6-marsh-and-high-ground.png)

## What you see first

Mist over the low ground from the first autumn. Pale rock showing beyond it.
Black earth on the boots of anybody who has been to the edge.

## What it does, and to whom

In a wet summer it gives one or two grown people a fever, and they are weak for a
season. It only happens once more than eight people live here. It also closes the
way to the high ground, except when it is frozen.

## Ways through

| Way | What it costs | What it gives |
| --- | --- | --- |
| **A laid path** | Six grown people, two or three seasons. A flood takes half of it if it is not done. | The way through, and peat |
| **Drain it** | Six grown people, three to five seasons | The way through, peat, two black fields, more grazing, and no more fever |
| **Cross on the ice** | Nothing to build. Only in a winter that is not mild, and the climb beyond hurts somebody every time. | The way to the iron, and nothing else |

## If you leave it alone

A fever every few years, for good. Nobody dies of it alone. It matters when it
comes before a thin harvest.

**While the game is closed** people carry on with work you began. The fever can
come. It only makes people weak, and never kills by itself.

## What it gives you, and what goes quiet

- Peat. In a hard winter nobody eats more than in an ordinary one, and a fire
  that lasts all night helps keep wolves off.
- One person cuts the year's peat every summer, unasked.
- **What it opens:** a way to the high ground in every season but winter, and the
  fuel to work iron.

## What is drawn

- **Exists:** `buildReeds`, `buildBarrels` and the `wetland` ground from
  `src/gen.ts`.
- **On a sketch branch, to be brought over:** `bakeBog` in its `src/scene.ts` and
  `buildFaggots` in its `src/art.ts`, which draw the pools and the bundles of
  brushwood. The path in all three stages is in `bakeObstacle`.
- **New:** a cut ditch, a stack of peat, and somebody ill in bed or sitting down.

## Rules

| Rule | Number | From |
| --- | --- | --- |
| Laid path | 10 people-seasons, 6 grown people, not in winter | guess |
| Drain | 18 people-seasons, 6 grown people, not in winter | guess |
| Fever | a wet summer, 1 in 4; more than 8 people; one in six of them, at most 2 | guess |
| Black fields | 2, as good as the best soil | guess |
| Grazing | 12 sheep, up from 8 | guess |
| Peat | one person each summer | guess |
| Peat in a hard winter | cancels the extra sack each person eats | guess; the extra sack is playable |
| Ice | ordinary and hard winters | guess |

An older sketch asked for sixteen people here. That is a town of thirty, far past
this part of the game.

## What the simulation showed

**Measured**, 300 worlds:

| | Best in | Within one person of the best | Killed a world, first 27 years | Hungry seasons |
| --- | --- | --- | --- | --- |
| Drain | 49% | 93% | 0.06 | 0.8 |
| Laid path | 27% | 86% | 0.11 | 3.2 |
| Over the ice | 24% | 53% | 0.74 | 7.4 |

Going over the ice reaches the second town a year sooner and pays for it in
people.
