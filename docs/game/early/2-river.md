# 2. The river

The home ground is nearly full. There is better ground on the other side of the
water, and sheep on it.

![People crossing the river near a bridge, with sheep on the far bank](2-the-river.png)

## What you see first

The river is there on the first morning, about seven tiles from the fire
(**measured**: the middle of 200 valleys). So are the sheep on the far bank. In
some springs the water comes up over the low grass and goes down again, which is
the first time you see what it can do.

## What it does, and to whom

It keeps people on one side. In spring nobody crosses on stones. In a wet autumn
the crop on the far side is mostly lost, because it cannot be carried home. It
takes half of any bridge that is not finished when a flood comes.

## Ways through

| Way | What it costs | What it is like to live with |
| --- | --- | --- |
| **Stones, for good** | Two people, about a season | Far fields are sown late. In a wet autumn most of that crop is lost. Snow cuts you off in ordinary winters too. |
| **Stones, then a bridge** | Both | You are over sooner, and pay twice |
| **A bridge** | Four grown people, one or two seasons | Always open to people. Only the deepest snow stops loads. Wants a little mending each spring. |
| **Stay, and cut back the wood** | Two people, one or two seasons, twice | Two thin fields on your own side. The woods feed you less for good. It is a life, but it leads nowhere. |

The bridge is the first job that needs four grown people, so it is the first
thing that wants a bigger town.

## Where you choose it

At the water. Stand where the bank is low and you can lay stones or begin a
bridge. Stand at the trees on your own side to cut the wood back.

## If you leave it alone

No animal troubles you. The town stops at about eleven people and is often short
of food. Over 27 years somebody dies of hunger in about three worlds in ten
(**measured**).

**While the game is closed** people carry on with a bridge you began, if there
is food. A flood can take half of it.

## What it gives you, and what goes quiet

- Four fields one step richer than your own, and room for three more houses.
- After the bridge, far fields are sown on time and nobody has to think about
  it.
- **What it opens:** you can reach the sheep, so foxes and wolves have a reason
  to come. People can live on the far bank, so snow can cut them off.

## What is drawn

- **Exists:** `drawBridge` in `src/scene.ts`, with three building stages;
  `drawFord` for the stones; `bakeRiver`, whose flood look is already drawn;
  `buildLumber` and `buildLumberHigh` for the timber; `drawBot` carrying;
  `buildGrazingSheep` for the sheep.
- **New:** nothing at first. People wading would be a nice extra.

## Rules

| Rule | Number | From |
| --- | --- | --- |
| Stones | 2 people-seasons of work, 2 grown people, not in spring | guess |
| Bridge | 6 people-seasons, 4 grown people | guess |
| Cut back the wood | 3 people-seasons, twice at most, one thin field each time | guess |
| Far bank | 4 fields one soil step better, 3 houses | guess |
| Far fields without a bridge | three quarters of a crop | guess |
| Wet autumn | 1 year in 5, two fifths of the far crop comes home | guess |
| Mending the bridge | half a person every spring | guess |
| Flood in spring | 15% of years, 45% after a hard winter; never the first year | guess |
| A flood on an unfinished bridge | half the work done is lost | guess |
| How many hands a big job uses | the number it needs, or 60% of the town up to six | guess |

A *people-season* is one grown person working for one season. Somebody good with
timber makes this work go a quarter faster, except draining and cutting the rock
path. A big job counts as done when 93% of it is, so nobody waits a season for
the last plank.

## What the simulation showed

**Measured**, 300 worlds, everything the same except this answer:

| | Best in | Within one person of the best | People, 20 years in |
| --- | --- | --- | --- |
| Bridge at once | 38% | 69% | 21.2 |
| Stones, then a bridge | 37% | 76% | 21.5 |
| Stones, for good | 26% | 63% | 20.4 |
| Stay | 0% | 0% | 11.5 |

*Within one person of the best* is how these files judge a good answer. It takes
the average number living there from year eleven to year twenty, less anybody
killed.

So there are three good ways over. Staying is small and free of animals. Nobody
died out, and nobody ever had the people to start a second town.

## What could be wrong

The project's `homesteadOf` takes every sheep off the map today, so the far bank
needs its sheep put back.

In 19 of 200 valleys there is too little ground on the far side of the area you
can walk (**measured**). Those need a wider area or a better spot for the
crossing before this can ship.
