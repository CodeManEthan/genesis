# 8. Leaving

Six people walk out with what they can carry. Where they stop, there is no safe
ground. This is the first place that has to earn it.

## What you see first

Somebody stands at the end of the road looking out, in any season when the town
has more people than its fields can feed easily. Two far-off places can be seen
from the high ground: green and quiet, or bare and red.

## What it does, and to whom

The six have no smoke lying over the grass, no walls, and food for a season and
a half at most. Foxes go for the stores when there are no sheep to take. Wolves
come the first winter in full number. The old town is short of its best hands
for two years.

## Ways through

**Where they go**

| Place | What it is like |
| --- | --- |
| **Near, on good ground** | Fair soil at worst, thinner woods, smaller packs |
| **High, by the iron** | Thin soil, deep woods, the biggest packs, and iron every year without a climb |

**Who goes**

| Who | What it costs |
| --- | --- |
| **People who know the work** | In the old town, the season's chosen job goes a quarter slower for two years |
| **Young ones** | The new town works a little slower. Its families start sooner, and it is lost more often. |

**What stands round them.** They bring half a fence and some of the stakes ready
cut, if the old town has made its own. Putting them up is an early job. Until
there is one or the other, few strangers stay and no family starts.

## Where you choose it

At the end of the road, beside whoever is standing there. You pick the place
from the high ground, where both can be seen. You can go with them or stay.

## If you leave it alone

If you never send anybody, the old town goes on. It is a good place to live and
nothing more happens.

**If you never steer the new town** it looks after itself. It sees to food
first, then a roof, then a fence, and then stakes if the old town ever had them.
It is slower at it than you would be, and in the meantime it can lose people.

**While the game is closed** it does the same. A town whose people never learned
to build stakes will not think of them alone.

## What it gives you, and what goes quiet

- A second place with its own choice each season. Everything the first town
  learned, the second already knows.
- After two years the new town is counted as standing.
- **What it opens:** a valley with more than one town in it. Larger dangers can
  come later, and nothing here depends on them.

## What is drawn

- **Exists:** `buildCart` and `drawCart` for the move, `drawLeanTo`,
  `buildStructure`, `buildSignpost`, `buildNameBoard`. The renderer already
  draws several towns on one map.
- **New:** nothing beyond the stakes and wolf from the wolves. The hard part is
  the ground and the rules, not the art.

## Rules

| Rule | Number | From |
| --- | --- | --- |
| To leave | spring or summer; 12 grown people, 16 in all, 30 sacks, a smithy | guess |
| Who leaves | 6 grown people who are well | guess |
| They take | 18 sacks, which the carts keep dry for a year, half the sheep, three fifths of the tools up to 4 | guess |
| They bring | half a fence and two fifths of the stakes, if the old town has them | guess |
| People who know the work | the season's chosen job: 10% faster in the new town, 25% slower in the old, 8 seasons | guess |
| Young people | the season's chosen job 10% slower for 8 seasons; families 2 seasons apart, not 4 | guess |
| Wolves | in both places one more than at home; on high ground two more | guess |
| High ground | thin soil, deep woods, 2 iron a year for one person | guess |
| Foxes with no sheep to take | 4 sacks from the stores | guess |
| No fence and no stakes | a quarter of the strangers, no families unasked | guess |
| Unasked | food first, then a roof, then a fence, then stakes, if the old town had them | guess |
| What can be built there | field, house, fence, stakes, barn, cutting back the wood; four fields and three houses | guess |
| Iron on the high ground | once a field is broken and two people can be spared | guess |
| Your own hands | count in the town you are in, and only there | guess |
| Standing | 8 seasons after it was founded | guess |

## What the simulation showed

**Measured**, 300 worlds. *Lost* means everybody there died or grew old with
nobody after them, at any time in the run.

| | People after 5 years | Killed there in 5 years | Town lost |
| --- | --- | --- | --- |
| Near, people who know the work, walls | 10.1 | 0.5 | 0% |
| Near, young, walls | 9.4 | 0.8 | 4.4% |
| Near, never steered | 8.2 | 1.3 | 5.1% |
| Near, no walls or fence, ever | 6.6 | 4.4 | 1.7% |
| High, people who know the work, walls | 10.0 | 0.8 | 0% |
| High, young, walls | 9.2 | 1.1 | 3.1% |
| High, never steered | 6.4 | 2.3 | 12.5% |
| High, no walls or fence, ever | 6.2 | 4.7 | 2.0% |

*People after 5 years* leaves out towns already lost.

Walls matter in both places. Without them a town that began with six loses more
than four people in five years. The place decides what happens when you look
away: near, a town you never steer gets by in 95 worlds of 100. High up, one in
eight is lost.

An earlier version of the simulation had unsteered towns building walls before
they had a roof, and 12% of the near ones starved. That is why food and a roof
come first.

**What is weak.** Going near with people who know the work is best in 65% of
worlds. Sending the young is best in 19%, and going high in 19%, so both of
those choices are lopsided. High ground gives iron every year, and nothing yet
makes a second town want that much iron. And a town without walls bleeds more
than it falls. All of this should be settled when it is built.
