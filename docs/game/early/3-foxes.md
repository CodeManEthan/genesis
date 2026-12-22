# 3. Foxes, and the flock

Sheep are the first thing you own that somebody else wants.

![A fox at a gap in a fence at dusk, with sheep, a dog and a person](3-foxes.png)

## What you see first

A fox crosses the edge of the grass in the evening, in the very first year. It
comes to nothing. When you bring the sheep home there are tracks round them a
season before the first loss.

## What it does, and to whom

Foxes take lambs in spring and stragglers in autumn. They never touch a person.
Stores on the safe ground are never touched either.

## Ways through

| Way | What it costs | How well it works |
| --- | --- | --- |
| **A fence** | Two people, about a season, timber, some mending | Stops every fox, there or not |
| **A dog** | A season winning it, two sacks, then a sack every season | Stops three in four, and wakes people when wolves come |
| **Somebody sits up** | One person every spring and autumn, when hands are shortest | Stops seven in ten |
| **Keep no sheep** | The milk | Nothing to take |

## If you leave it alone

You lose some sheep. After the first loss somebody sits up without being asked,
which is safe enough and quietly costs you hands at harvest.

**While the game is closed** the same thing happens. A fence works just as well
with nobody looking. Foxes never cost more than sheep.

## What it gives you, and what goes quiet

- Milk all year, winter included, for half a person's work. In a bad year the
  town eats the sheep before it goes hungry.
- Mending the fence is unasked from then on.
- **What it opens:** a bigger flock is worth a wolf's while.

## What is drawn

- **Exists:** `buildGrazingSheep`, `buildFox`, `buildDog`, `buildFence` and
  `buildCampfire` in `src/art.ts`.
- **Needs care:** the fox in `stepFox` only walks between ten at night and half
  past eleven, and a day on the valley page ends before nine. It never shows
  there. The game should place its own fox, the way it places people.
- **New:** tracks, and two or three lambs (a small sheep would do).

## Rules

| Rule | Number | From |
| --- | --- | --- |
| Bringing sheep home | one season, two people, 4 sheep; not in winter | guess |
| Milk | three quarters of a sack a sheep each season | guess |
| Lambs | half as many again each spring, up to 8; 12 once the marsh is drained | guess |
| Looking after them | half a person each season | guess |
| Chance of a fox | spring and autumn, 45%, and 15% more for each step of woods | guess |
| Taken | 3 in spring, 2 in autumn | guess |
| Fence | 2 people-seasons, 2 grown people | guess |
| Dog | one person for a season and 2 sacks; eats 1 a season; stops 75% | guess |
| Sitting up | one person in spring and autumn; stops 70% | guess |
| Eating a sheep | 2 sacks, only when short, never the last two | guess |
| After losing them all | wild ones can be caught again after a year | guess |

## What the simulation showed

**Measured**, 300 worlds:

| | Best in | Within one person of the best | People, 20 years in | Sheep lost |
| --- | --- | --- | --- | --- |
| Fence | 52% | 89% | 21.1 | 2.6 |
| Dog | 16% | 85% | 20.7 | 2.9 |
| Sitting up | 18% | 75% | 20.4 | 3.8 |
| No sheep at all | 15% | 53% | 19.2 | 0 |

A gentle challenge, and the numbers say so: the four are close. Its job is to
teach that some things look after themselves while you are away and some do not.
Most of those sheep were lost to snow and wolves, not foxes.
