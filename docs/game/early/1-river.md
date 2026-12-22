# 1. The river

![Three ways over the same river](pictures/2-three-ways-over.png)

The first thing in the way. It runs from one edge of the land to the other, so there is no walking round it: in 3,000 of
3,000 valleys home and the far bank were cut off from each other (**measured**).

Words used in all eight files: a **load** is what one person carries comfortably in their arms. **Hand-seconds** are
seconds of work for one pair of hands, so two people halve them. Every cost is a guess that was tried in
[the model](model.md) unless it says **measured**.

## What you see, and why you want to cross

- Water, a few steps from the door: 7 tiles away in the middle valley, 11 or less in nine out of ten (**measured**).
- On the far side a thread of smoke, a small fire, and **somebody standing beside it**. They wave when you come to the bank.
- Behind them, the wood that is bigger than yours.
- Your cart, still loaded, on this side.

## The places on it

The river is the same width all along today. The game's valley gets three marked reaches, picked from the seed:

| Reach | How it looks | Walk from home (**measured**, middle valley) |
| --- | --- | --- |
| **Landing** | Low sand, nearest the house. The smoke is straight across | 7 tiles |
| **Narrows** | Rock pinches the water to about two thirds. An old rotten trunk hangs off one bank, broken in the middle | 12 |
| **Shallows** | Pale, broken water over stones. Deer cross here morning and evening | 15 |

The narrows and the shallows lie on opposite sides of the landing, about 22 tiles apart. You usually find one first, and
which one depends on the way you turn.

## Ways over

| | Wade | Lay a tree | Build a raft |
| --- | --- | --- | --- |
| Where | Shallows | Narrows | Landing |
| Needs | Nothing | One tall tree by the bank | 4 trees, 2 bundles of withies, two people |
| Takes over | 1 load each | 2 loads each, single file | The loaded cart, or 3 people at a time |
| Price | You arrive wet. No use on a flood day | Anything on four legs can use it too | It is on one side or the other, and somebody has to haul it back |
| Seconds, two people who know what they are doing (**measured**) | 60 | 85 | 194 |
| Best at | Being over **now** | Everyday coming and going | Heavy goods, few hands |

Later, with stone from [the crag](4-crag.md), a **bridge**: about 27 loads and 600 hand-seconds. It takes the cart, any number of people, and works in flood.

None of these is a step towards another. People who waded on the first morning can live a long time without a raft.
Somebody who builds the raft first has the cart over on the first day and no tree to go back for.

## Step by step

**Wade.** Walk into the pale water. Up to the knee, then the waist. With one load you hold it over your head. With two,
the second is swept off and lies on the next bend, where you can fetch it. Deep water anywhere else pushes you back to the
bank. You come out dripping, and a fire dries you.

**Tree.** Stand by a tall tree at the narrows and fell it. It falls away from you, so standing on the land side drops it over the water. (Today a tree falls left or right by its own nature. Falling away from the axe is new, and the mark on the ground shows where it will lie before you swing.) If it reaches the other bank it stays and can be
walked on. If it falls short or along the bank it is timber, and there is another tree. A tall tree stood within reach of
the narrows in 99.3% of valleys (**measured**). In the rest, drag one there.

**Raft.** Four trunks laid side by side on the landing sand become a raft when somebody ties them. Withies come off the
willows and reeds along the bank. A line of twisted withies runs from each end to a stake on each bank, so it always comes in at the landing. Two people pole it. One person alone can haul it across by the line, empty or not, at half the pace, **from either bank**. So it can never be out of reach.

## When is it over?

**When a fire of yours is burning on the far bank.** Any way over counts, including your own idea of one. The person there
comes home with you if there is a bed or a fire to sleep by.

## If you leave it

Nothing happens. The smoke stays, the stranger fishes and gets by. You can live on the home bank as long as you like. It
is small and quiet. **With the game closed:** anybody on the far side finishes what they carry and goes to the nearest
fire. The crossing stays as you left it.

## What is different afterwards

- A third person, who knows the far bank and says one thing about it: "Something lives in that wood."
- Your crossing, drawn where you made it, with a path wearing in to both ends.
- The fire on the far side. It is where wet people dry and late people sleep.
- After a tree or bridge: prints on it, some mornings. See [the safe start](safe-start.md).

## What is drawn

**Reused:** `bakeRiver` and `drawFord` (`src/scene.ts:1207`, `5131`) for the river and the shallows, `drawBridge` (`5229`)
for the bridge, `buildRock`, `buildReeds`, `buildCampfire`, `buildStump`, `buildLog`, `drawPunter` for poling, `drawBot`
with its `carry` action, `drawCart`, `buildDeer`, `drawSmoke`.

**New:** the pinched bank at the narrows; a trunk lying over water with a walkable top, and the old broken one; a raft,
empty and loaded; a wader cut off at the waist; a wet person; a load floating; the bundle of withies.

## Rules

1. `placesOf(seed)` gives the three reaches. Shallows 8 to 16 tiles along the river from the landing, narrows 5 to 12 the
   other way, preferring a spot with a tall tree within 1.5 tiles.
2. Water is walkable at the shallows at 0.7 of walking speed. The shallows are broad, with sand on both sides, and the whole wade takes about 6 seconds.
3. At the narrows the water is 1.3 tiles wide instead of 1.9. A tall tree (oak, pine, fir, birch, willow) lying within 35
   degrees of straight across reaches. Its top is walkable, one at a time, 2 seconds each.
4. A raft takes 200 hand-seconds after the withies, holds the loaded cart and 3 people with their loads, and crosses in 12 seconds. More people take turns. The line and the lone hauling were not in the model.
5. Wet lasts 40 seconds in daylight, twice that in the dark, and none by a fire. Wet **and** in the dark **and** away from fire for 20 seconds costs 1 health, once for each soaking.
6. On a flood day the shallows close. If that leaves somebody on the far side, there are tall trees there too: lay one from that bank. One stood within 1.5 tiles of the far end of the narrows in 82% of valleys and within 4 in every one of 750 (**measured**), so `placesOf` moves the narrows' far tree to the bank where it has to. Every grown person always has a hand axe.
