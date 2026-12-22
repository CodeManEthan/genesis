# 4. The far bank in snow

Two houses stand across the river now. Then the snow comes, and for a season it
might as well be another valley.

![Houses on both sides of a river in winter](4-the-far-bank-in-snow.png)

## What you see first

In any ordinary winter the path to the bridge is a dug line between banks of
snow. The geese that warn of a hard winter have been known since the first year.

## What it does, and to whom

It cuts off whoever and whatever is on the far side. In a hard winter even a
bridge is no use. With only stones, any winter but a mild one does it. People
have the sense to come home before it closes, so nobody is stranded. The first
time, half the sheep are left behind, along with sacks nobody can reach until the
thaw.

## Ways through

| Way | What it costs |
| --- | --- |
| **A barn on the far bank** | Two people, one or two seasons. Then both sides have what they need. |
| **Everybody home for the winter** | Nothing to build. Two people's work every autumn carrying it all across, and a crowded winter: anybody without a bed eats more, and a hard winter leaves them weak. |
| **More beds at home first** | You grow more slowly, and there is little room left |

## If you leave it alone

You lose sheep once. After that people carry everything home every autumn without
being asked, and pay for it in harvest hands.

**While the game is closed** it is the same. A barn works whether you are there
or not.

## What it gives you, and what goes quiet

- A barn also keeps twenty more sacks dry, which is what lets a town of fifteen
  see a winter out.
- Splitting the stores between the two sides is never asked for again.
- **What it opens:** this is a small rehearsal for a second town. A place that is
  cut off needs its own food, its own beds and its own roof over the sheep.

## What is drawn

- **Exists:** `buildStructure` with the role `barn`; the winter ground colours in
  `seasonGround` in `src/scene.ts`; `buildHaystack`; lamps and lit windows.
- **New:** deep snow. Winter now only makes the ground paler. It wants drifts, a
  dug path, and snow on roofs. The picture shows a first try at the drifts.

## Rules

| Rule | Number | From |
| --- | --- | --- |
| Shut in | a hard winter; or an ordinary one with no bridge | guess |
| How often | mild 25%, ordinary 35%, hard 40% of winters after the first | playable |
| Barn | 3 people-seasons, 2 grown people, 20 dry sacks | guess |
| First time caught out | half the sheep; a third of the food, at most 4 sacks a far field, locked away until spring | guess |
| Crowding | each home house sleeps one more; everyone past that is cold | guess |
| Carrying it all home | two people every autumn, unasked, until there is a barn | guess |

## What the simulation showed

**Measured**, 300 worlds:

| | Best in | Within one person of the best | People, 20 years in | Sheep lost |
| --- | --- | --- | --- | --- |
| Barn | 73% | 96% | 21.1 | 2.6 |
| Home for the winter | 27% | 86% | 19.7 | 5.0 |

**This is the weakest of the eight.** Before the sheep and the locked-away food
were added, the two answers were 0.4 of a person apart. Now it is 0.6. A careful
builder puts the barn up first and meets the snow in only 31% of worlds. One of
the 300 worlds played the crowded way died out. It stays in because it teaches
what the second town needs. If it still feels like nothing when it is built, fold
it into the wolves as one hard winter.
