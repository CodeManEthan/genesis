# 5. Wolves in a hard winter

The first thing that one or two people cannot face, whatever they do.

![Wolves outside a wall of stakes in winter, people together inside](5-wolves-and-stakes.png)

## What you see first

Howling in autumn, a season ahead. You already know from summer whether the
winter will be hard. The first time they come to your home there are never more
than two. Deep woods and a big flock bring more after that.

## What it does, and to whom

They come to the far bank, for the sheep and for houses with people in them.
They never cross to the safe ground. Each wolf that gets in takes two sheep
while there are any. From the third on, or from the first if there are no sheep,
each also hurts somebody who went out to it, two people at most. If three get
in, somebody is killed. If five get in, two are.

For a year after they reach people, no family starts and no stranger stays. That
fear costs a town more than the sheep do.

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
| **Drive some sheep out to them** | Half the flock, every time. Nobody is hurt. | Does not happen |

Standing is cheap and needs you. Stakes are dear and do not. That is the choice.

## Where you choose it

Stakes are begun at the fold. The other three are chosen there too, on the
evening the howling is close. Whoever you are being is one of those who stand,
and can be the one who is killed. If they are, you go on as their grown child,
or else as the nearest grown person, and you are told who died and why.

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
| Walls up | 0% | 1% | 0.1 of 10 |
| Walls taken away | 36% | 77% | 6.5 of 10 |

## What it gives you, and what goes quiet

- A town that can be left. Mending the stakes is unasked.
- **What it opens:** five or six grown people who have worked as one, which is
  what the marsh needs. When people leave to start a second town, they take
  stakes already cut.

## What is drawn

- **Exists:** `drawBot` for the people, `buildCampfire`, `buildDog`,
  `buildFence`, `buildTree`, and night from `skyAt`.
- **New:** a wolf in two poses, a panel of stakes, and a gate. The picture shows
  first tries at the wolf and the stakes, made for this document.

## Rules

| Rule | Number | From |
| --- | --- | --- |
| When they come | every winter that is not mild, if there is a flock, or a house on the far bank with people in it. Once each winter. | guess |
| What the stakes go round | the far houses and the fold together | guess |
| Pack | 3 in a hard winter, 1 in an ordinary one, none in a mild one | guess |
| More of them | 1 for each step of woods, 1 for every 4 sheep, 1 near a second town, 2 near one on the high ground | guess |
| Fewer of them | 1 for each time the wood was cut back, 1 where water guards a side (the simulation rolled this for 40% of valleys; the game must read it off the map) | guess |
| The first time | never more than 2 | guess |
| Needed | 2 for each wolf | guess here; tried in an earlier test on another map |
| Wolves that get in | what you are short by, halved and rounded up. Driving sheep out makes it none, and needs four sheep. | guess |
| Counts as | grown person 1, iron tool 1 more, dog 1, fence 2, fire with peat 2, stakes 8 | guess |
| Nobody called them out | one in three people, one in two with a dog | guess |
| Stakes | 8 people-seasons, 5 grown people, only once wolves have been seen; then half a person every spring | guess |
| Cutting back the wood | does nothing about wolves where the wood is already sparse | guess |
| Who is taken | grown people who are well, the youngest first | guess |
| Fear | four seasons without families or strangers, only if wolves reached people | guess |

## What the simulation showed

**Measured**, 300 worlds:

| | Best in | Within one person of the best | People, 20 years in | Sheep lost |
| --- | --- | --- | --- | --- |
| Stakes | 45% | 83% | 21.2 | 1.9 |
| Stand | 15% | 76% | 20.5 | 3.4 |
| Cut back the wood | 17% | 58% | 20.3 | 4.6 |
| Drive sheep out | 16% | 59% | 20.3 | 13.0 |
| Do nothing | 7% | 35% | 19.2 | 24.7 |

Three earlier versions of these rules failed. In the first, never protecting
anything was the fastest way to a second town. In the next, a big town defended
itself so well with nobody there that walls were pointless. That is why standing
needs you, and why fear stops a town growing.
