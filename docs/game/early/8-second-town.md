# 8. Leaving

Six people walk out with what they can carry. Where they stop, there is no safe
ground. This is the first place that has to earn it.

## What you see first

Somebody stands at the end of the road looking out, in any season when the town
has more people than its fields can feed easily. Two far-off places can be seen
from the high ground: green and quiet, or bare and red.

## What it does, and to whom

The six have no smoke lying over the grass, no walls and one harvest's food.
Foxes go for the stores as well as the sheep. Wolves come the first winter in
full number. The old town is short of its best hands for two years.

## Ways through

**Where they go**

| Place | What it is like |
| --- | --- |
| **Near, on good ground** | Fair soil at worst, thinner woods, smaller packs |
| **High, by the iron** | Thin soil, deep woods, the biggest packs, and iron every year without a climb |

**Who goes**

| Who | What it costs |
| --- | --- |
| **People who know the work** | The old town works a quarter slower for two years |
| **Young ones** | The new town works a little slower. Its families start sooner, and it is lost more often. |

**What stands round them.** They bring half a fence and some of the stakes ready
cut, if the old town has made its own. Putting them up is their first or second
big job. Without either, few strangers stay and no family starts.

## If you leave it alone

If you never send anybody, the old town goes on. It is a good place to live and
nothing more happens.

**While the game is closed** the new town breaks a field by itself, finishes a
fence you began, and gathers. It will not begin a wall unasked, and it can lose
people.

## What it gives you, and what goes quiet

- A second place with its own choice each season. Everything the first town
  learned, the second already knows.
- After two years the new town is counted as standing.
- **What it opens:** the rest of the game, which is somebody else's document.
  Larger dangers can come later; nothing here depends on them.

## What is drawn

- **Exists:** `buildCart` and `drawCart` for the move, `drawLeanTo`,
  `buildStructure`, `buildSignpost`, `buildNameBoard`. The renderer already draws
  several towns on one map.
- **New:** nothing beyond the stakes and wolf from the wolves. The hard part is
  the ground and the rules, not the art.

## Rules

| Rule | Number | From |
| --- | --- | --- |
| To leave | spring or summer; 12 grown people, 16 in all, 14 sacks, a smithy | guess |
| Who leaves | 6 grown people who are well | guess |
| They take | half the food up to 18 sacks, half the sheep, up to 4 tools | guess |
| They bring | half a fence and two fifths of the stakes, if the old town has them | guess |
| People who know the work | new town 10% faster, old town 25% slower, 8 seasons | guess |
| Young people | new town 10% slower for 8 seasons; families 2 seasons apart, not 4 | guess |
| High ground | one wolf more, thin soil, 2 iron a year for one person | guess |
| Foxes with no sheep to take | 4 sacks from the stores | guess |
| No fence and no stakes | a quarter of the strangers, no families unasked | guess |
| Standing | 8 seasons after it was founded | guess |

## What the simulation showed

**Measured**, 300 worlds. *Lost* means everybody there died or grew old with
nobody after them.

| | People after 5 years | Killed there | Town lost |
| --- | --- | --- | --- |
| Near, people who know the work, walls | 10.0 | 0.36 | 0% |
| Near, young, walls | 9.1 | 0.69 | 3.7% |
| Near, no walls | 9.5 | 1.00 | 0.7% |
| High, people who know the work, walls | 10.2 | 0.64 | 0% |
| High, young, walls | 9.5 | 0.86 | 1.7% |
| High, no walls | 7.7 | 3.15 | 0.3% |

The place decides how much walls matter. Near, going without costs you about half
a person more and few people. High up, it costs half the people who went.

**What is weak.** Sending the young ones is best in only 19% of worlds, so that
choice is lopsided. And a new town without walls bleeds more than it falls, so
the danger is real without being final. Both should be settled when it is built.
