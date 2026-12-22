# 5. Wolves in a hard winter

The first thing that one or two people cannot face, whatever they do.

![Wolves outside a wall of stakes in winter, people together inside](5-wolves-and-stakes.png)

## What you see first

Howling in autumn, a season ahead. You already know from summer whether the
winter will be hard. The first time they come to your home there are never more
than two. Deep woods and a big flock bring more after that.

## What it does, and to whom

They come for the sheep, and for houses beyond the safe ground. The first two
wolves that get in take two sheep each. Each one after that hurts somebody who
went out to them. If three get in, somebody is killed. If five get in, two are.

For a year afterwards no family starts and no stranger stays. That fear costs a
town more than the sheep do.

## The one rule

**Two people standing together can face one wolf.** Walls, dogs, fire and iron
count as people. If you have enough, the wolves go. If not, you are short by a
number you can see before the winter begins. There is no hidden dice throw.

## Ways through

| Way | What it costs | Without you there |
| --- | --- | --- |
| **Stakes and a gate** | Five grown people, one or two seasons | Works just as well |
| **Everybody stands** | That winter's choice, and all the food they would have found | Does not happen: only one in three turn out, or half if there is a dog |
| **Cut back the wood** | Two people, one or two seasons, and poorer woods for good | One wolf fewer each time |
| **Drive some sheep out to them** | Half the flock | Does not happen |

Standing is cheap and needs you. Stakes are dear and do not. That is the choice.

## If you leave it alone

The flock goes, then people start to. The town does not die of it, but it stops
growing.

**While the game is closed** wolves can come, and can kill, but only within two
seasons of your leaving. The game has told you by then: see
[what you are told on leaving](README.md#what-you-are-told-when-you-leave). Later
than that they take sheep only.

**Measured**, with the game closed for the winter, on the same towns with and
without their walls, fence and dog:

| | Somebody killed, any winter | Somebody killed, hard winter | Sheep lost, hard winter |
| --- | --- | --- | --- |
| Walls up | 0% | 0% | 0.1 of 10 |
| Walls taken away | 30% | 68% | 5.9 of 10 |

## What it gives you, and what goes quiet

- A town that can be left. Mending the stakes is unasked.
- **What it opens:** five or six grown people who have worked as one, which is
  what the marsh needs. When people leave to start a second town, they take
  stakes already cut.

## What is drawn

- **Exists:** `drawBot` for the people, `buildCampfire`, `buildDog`, `buildFence`,
  `buildTree`, and night from `skyAt`.
- **New:** a wolf in two poses, a panel of stakes, and a gate. The picture shows
  first tries at the wolf and the stakes, made for this document.

## Rules

| Rule | Number | From |
| --- | --- | --- |
| Pack | 3 in a hard winter, 1 in an ordinary one, none in a mild one | guess |
| More of them | 1 for each step of woods, 1 for every 4 sheep, 1 on the high ground | guess |
| Fewer of them | 1 for each time the wood was cut back, 1 where water guards a side | guess |
| The first time | never more than 2 | guess |
| Needed | 2 for each wolf | guess here; tried in an earlier test on another map |
| Counts as | grown person 1, iron tool 1 more, dog 1, fence 2, fire with peat 2, stakes 8 | guess |
| Nobody called them out | one in three people, one in two with a dog | guess |
| Stakes | 8 people-seasons, 5 grown people, only once wolves have been seen | guess |
| Fear | four seasons without families or strangers | guess |

## What the simulation showed

**Measured**, 300 worlds:

| | Best in | Within one person of the best | People, 20 years in | Sheep lost |
| --- | --- | --- | --- | --- |
| Stakes | 51% | 86% | 21.1 | 2.6 |
| Stand | 19% | 72% | 20.4 | 4.0 |
| Cut back the wood | 23% | 60% | 20.1 | 4.6 |
| Do nothing | 7% | 34% | 19.1 | 22.0 |

Three earlier versions of these rules failed. In the first, never protecting
anything was the fastest way to a second town. In the next, a big town defended
itself so well with nobody there that walls were pointless. That is why standing
needs you, and why fear stops a town growing.
