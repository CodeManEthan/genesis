# 6. The marsh

Between the town and the high ground lies black water and sedge. It makes people
ill, it swallows carts, and it is full of fuel.

![A half-laid path across a marsh, with a rock face and a red streak behind](6-marsh-and-high-ground.png)

## What you see first

Mist over the low ground from the first autumn. Pale rock showing beyond it.
Black earth on the boots of anybody who has been to the edge.

## What it does, and to whom

In a wet summer it gives one or two grown people a fever, and they are weak for
a season. It only happens once more than eight people live here. It also closes
the way to the high ground, except when it is frozen.

## Ways through

| Way | What it costs | What it gives |
| --- | --- | --- |
| **A laid path** | Six grown people, two or three seasons. A flood takes half of it if it is not done. | The way through, and peat |
| **Drain it** | Six grown people, three to five seasons | The way through, peat, two black fields, more grazing, and no more fever |
| **Cross on the ice** | Nothing to build. Only in a winter that is not mild, and the climb beyond hurts somebody every time. | The way to the iron. No peat, no more fields, and the fever stays. |

## Where you choose it

At the edge of the wet ground, where the first bundle would go down.

## If you leave it alone

A fever every few years, for good. Nobody dies of it alone. It matters when it
comes before a thin harvest.

**While the game is closed** people carry on with work you began. The fever can
come. It only makes people weak, and never kills by itself.

## What it gives you, and what goes quiet

- Peat. In a hard winter nobody eats more than in an ordinary one, and a fire
  that lasts all night helps keep wolves off.
- One person cuts the year's peat every summer, unasked.
- **What it opens:** a way to the high ground in every season but winter.

## What is drawn

- **Exists:** `buildReeds`, `buildBarrels` and the `wetland` ground from
  `src/gen.ts`.
- **On a sketch branch, to be brought over:** `bakeBog` in its `src/scene.ts`
  and `buildFaggots` in its `src/art.ts`, which draw the pools and the bundles
  of brushwood. The path in all three stages is in `bakeObstacle`.
- **New:** a cut ditch, a stack of peat, and somebody ill in bed or sitting
  down.

## Rules

| Rule | Number | From |
| --- | --- | --- |
| Laid path | 10 people-seasons, 6 grown people, not in winter; a spring flood takes half if it is not done | guess |
| Drain | 18 people-seasons, 6 grown people, not in winter; then one person every spring for the ditches | guess |
| Fever | a wet summer, 1 in 4; more than 8 people; one in six of them, at most 2 | guess |
| Black fields | 2, as good as the best soil | guess |
| Grazing | 12 sheep, up from 8 | guess |
| Peat | one person each summer | guess |
| Peat in a hard winter | cancels the extra sack each person eats | guess; the extra sack is playable |
| Ice | ordinary and hard winters | guess |

An older sketch asked for sixteen people here. That is a town of thirty, far
past this part of the game.

## What the simulation showed

**Measured**, 300 worlds:

| | Best in | Within one person of the best | Killed a world, first 27 years | Hungry seasons |
| --- | --- | --- | --- | --- |
| Drain | 51% | 94% | 0.06 | 0.8 |
| Laid path | 27% | 86% | 0.12 | 3.2 |
| Over the ice | 22% | 57% | 0.69 | 6.6 |

All three reach the second town at about the same time. Going over the ice saves
building anything, and pays for it in people.
