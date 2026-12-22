# 4. The far bank in snow

Two houses stand across the river now. Then the snow comes, and for a season
nothing heavy can be carried between the two sides.

![Houses on both sides of a river in winter](4-the-far-bank-in-snow.png)

## What you see first

In any ordinary winter the path to the bridge is a dug line between banks of
snow. The geese that warn of a hard winter have been known since the first year.

## What it does, and to whom

It stops loads, not people. A person can wade through on foot. Sacks, hay and
timber cannot. A hard winter does it even with a bridge. With only stones, any
winter but a mild one does.

Without a barn there is no food store on the far side, so everybody sleeps at
home until spring. The sheep stay where they are, because there is no grass for
them at home, and somebody walks out to them each day. The first time, half the
sheep are lost in the drifts, and some of the far sacks cannot be reached until
the thaw.

## Ways through

| Way | What it costs |
| --- | --- |
| **A barn on the far bank** | Two people, one or two seasons. Then both sides have what they need. |
| **Everybody home for the winter** | Nothing to build. Two people's work every autumn carrying the sacks across, and a crowded winter: anybody without a bed eats more, and a hard winter leaves them weak. |

**What this means for wolves.** They come for sheep, and for houses with people
in them. Going home empties the houses but not the fold, so it does not keep
wolves away. It does if you keep no sheep.

## Where you choose it

On the far bank, beside the houses there. Going home for the winter is chosen at
the crossing.

## If you leave it alone

You lose sheep once. After that people carry everything home every autumn
without being asked, and pay for it in harvest hands.

**While the game is closed** it is the same. A barn works whether you are there
or not.

## What it gives you, and what goes quiet

- A barn also keeps twenty more sacks dry, which is what lets a town of fifteen
  see a winter out.
- Splitting the stores between the two sides is never asked for again.
- **What it opens:** this is a small rehearsal for a second town. A place that
  is cut off needs its own food, its own beds and its own roof over the sheep.

## What is drawn

- **Exists:** `buildStructure` with the role `barn`; the winter ground colours
  in `seasonGround` in `src/scene.ts`; `buildHaystack`; lamps and lit windows.
- **New:** deep snow. Winter now makes the ground paler and lets snow fall, but
  none of it lies. It wants drifts, a dug path, and snow on roofs. The picture
  shows a first try at the drifts.

## Rules

| Rule | Number | From |
| --- | --- | --- |
| Loads stopped | a hard winter; or an ordinary one with no bridge | guess |
| Who sleeps on the far bank then | those with houses there if there is a barn; otherwise nobody | guess |
| How often | mild 25%, ordinary 35%, hard 40% of winters after the first | playable |
| Barn | 3 people-seasons, 2 grown people, 20 dry sacks; then half a person every spring | guess |
| First time caught out | half the sheep; a third of the food, at most 4 sacks a far field, locked away until spring | guess |
| Crowding | each home house sleeps one more; everyone past that is cold | guess |
| Carrying it all home | two people every autumn, unasked, until there is a barn | guess |

## What the simulation showed

**Measured**, 300 worlds:

| | Best in | Within one person of the best | Score | People, 20 years in | Sheep lost |
| --- | --- | --- | --- | --- | --- |
| Barn | 74% | 96% | 16.4 | 21.2 | 1.9 |
| Home for the winter | 26% | 88% | 16.2 | 20.1 | 4.5 |

*Score* is the average number living there from year eleven to year twenty, less
anybody killed.

**This is the weakest of the eight.** In a typical world the better answer beats
the other by 0.6 of a person. A careful builder puts the barn up first and is
caught by the snow in only 29% of worlds. It stays in because it teaches what
the second town needs. If it still feels like nothing when it is built, fold it
into the wolves as one hard winter.
