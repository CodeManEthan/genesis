# What the model showed

A small throwaway program, kept outside the project. It made real valleys with the real generator, put the eight places on them, measured
the walks, and had simulated people live through all eight. **It is not the game.** It can show that numbers fit together. It cannot show that
anybody enjoys them.

## What it counts and what it leaves out

- 3,000 valleys, seeds 1 to 3,000. Walks go round water, one tile at a time.
- Walking is the walking branch's 2.2 tiles a second. A day is 12 minutes unless it says otherwise.
- People are followed one by one for health, sleep and wetness. They travel as **one group**, so splitting up is not tested, and larger groups should
  do better in the real game than here.
- The people know where everything is and never hesitate. Its minutes are the **shortest** the early game could be, not what a person would take.
- The only chance is in the land and the weather, both from the seed. There are no dice in any fight.
- Not in it: leaders, reputation, gear except the pack frame, hunger past the first hungry day, the raft being on the wrong side, the sledge, boar and field, absence, and
  finding things out.

## Is there more than one good answer?

120 random plans in each of 60 valleys. The table shows how often each way is in the best 5% of plans, by speed and by goods brought home a minute.

| | Two people: quick / rich | Four people: quick / rich |
| --- | --- | --- |
| River: wade | 8% / 5% | 9% / 8% |
| tree | 66 / 59 | 84 / 76 |
| raft | 26 / 36 | 8 / 16 |
| Boar: fence | 35 / 18 | 43 / 22 |
| take on | 65 / 82 | 57 / 78 |
| Wolves: lights | 13 / 17 | 15 / 24 |
| smoke | 12 / 11 | 28 / 17 |
| hunt | 41 / 50 | 24 / 34 |
| block at night | 34 / 21 | 32 / 25 |
| Crag: round | 14 / 7 | 17 / 9 |
| prise | 84 / 42 | 80 / 40 |
| hoist | 3 / 51 | 3 / 52 |
| Bog: hop | 61 / 16 | 64 / 22 |
| boards | 36 / 34 | 32 / 32 |
| brushwood | 3 / 49 | 4 / 46 |
| Water: trap | 36 / 1 | 39 / 0 |
| torch | 38 / 32 | 24 / 18 |
| raft at night | 26 / 67 | 37 / 82 |
| Meadow: on foot | 76 / 69 | 93 / 87 |
| cart | 24 / 31 | 7 / 13 |

**No place has one answer.** Weakest: going round the crag, and wading as the *only* crossing for the whole early game. Wading is still the quickest way to be
over the first time.

**Order.** In the quickest plans, what came second was spread over all seven other places: 6% to 26% each for two people, 8% to 23% for four. The slowest plan took
about twice as long as the quickest.

## Is the hard way worth it?

Yes, in goods more than in time. Against the gentlest plan (24.8 minutes for two people, no harm at all), changing one place at a time:

| | Minutes | Health lost | Loads brought home |
| --- | --- | --- | --- |
| Take on the boar | −0.8 | +2 | 0 |
| Hunt the wolves | −1.3 | +6 | 0 |
| Block the den | −0.7 | +0.8 | −3 |
| Prise the crag | −2.1 | +2 | 0 |
| Hoist | +1.4 | 0 | +12 |
| Brushwood road | +2.9 | 0 | +15 |
| Night on the water | +1.1 | +0.1 | +10 |

The bad side of that: **health is cheap.** A night in bed is 8 seconds of play and gives back 2. The boar is taken on in up to 82% of the best plans for that
reason. If people fight everything, make healing slower, not the animals worse.

## Does bad luck end a careful player?

| Who | Somebody went down | Somebody died |
| --- | --- | --- |
| Careful, any order, any ways, one to four people, 3,000 valleys | 0.0% | 0.0% |
| The same, forgetting the torch one time in ten | 0.4% | 0.3% |
| Forgetting one time in four | 1.2% | 1.0% |
| Rests and heals, never carries a light, 1,000 valleys | 22.4% | 19.6% |
| Carries a light, never rests or heals | 8.4% | 3.1% |
| Neither, two people | 30.2% | 24.2% |

So harm comes from choices. The zero deserves suspicion: the model's careful people also know every rule. A person learning will be nearer the third row.

## Does night only make people wait?

No. See [night](night.md). It costs 2% of play. It also does not matter as much as it might: three quite different habits finished within
about 2 minutes of each other.

## Group size

Minutes for the gentlest plan, everybody going together:

| One, never joined by anybody | Two | Three | Four | Six | Eight |
| --- | --- | --- | --- | --- | --- |
| 66 | 35 | 24 | 23 | 16 | 15 |

One person alone can do all of it. It takes nearly twice as long as two, and that is with the stranger and the traveller left out of all these figures. Past six,
more people hardly help while they move as one group.

## What failed and was changed

| First rule | What happened | Now |
| --- | --- | --- |
| Wolves cross a tree and roam the home bank | No light: death in 90% of valleys | Only within 8 tiles of the crossing |
| Wading at night always costs health | 6.1% of careful games had somebody down | Only if you stay wet in the dark away from a fire |
| Worn people wait for the next night | 14 days instead of 2 | Beds can be slept in by day |
| Trunks for the raft hauled in twice the trips | The raft ended 4.4 minutes behind the tree for two people | Fewer trips. It now wins for heavy goods with two or three people whom nobody joins, and is still 4 minutes behind for a pair moving light goods on foot |
| A raft that crossed faster with a bigger cart | It won everything | Put back |
| Building a bridge on into the dark | 54% of games had somebody bitten | Work stops at dusk unless told otherwise |
| Blocking the den ended the wolves | It was quick, cost almost no blood and ended the danger for good | It wins the wood, not the night |
| Lighting the wood took twice the timber | In 2 to 5% of the best plans | 13 to 24% |
| Half as much work in every job | All eight places took a perfect pair 17 minutes | 25 minutes. Still short |

## The number to worry about

A pair who know everything finish all eight in **25 minutes**. A real person looks around, gets lost and changes their mind. Two to four times as long is a guess, and nothing here supports it.
If it turns out too short, make the jobs larger before adding places.
