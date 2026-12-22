# What the model showed

A small throwaway program, kept outside the project. It made real valleys with the real generator, put the eight places on them, measured
the walks, and had simulated people live through all eight. **It is not the game.** It can show that numbers fit together. It cannot show that
anybody enjoys them.

## What it counts and what it leaves out

- 3,000 valleys, seeds 1 to 3,000, for the land and for careful players. Other tests used 60 to 1,000 of them, as stated. Walks go round water, one tile at a time.
- Walking is the walking branch's 2.2 tiles a second. A day is 12 minutes unless it says otherwise.
- People are followed one by one for health, sleep and wetness. They travel as **one group**, so splitting up is not tested, and larger groups should
  do better in the real game than here.
- The people know where everything is and never hesitate. Its minutes are the **shortest** the early game could be, not what a person would take.
- Unless a line says nobody joins, the stranger and the traveller **do join**, so "a pair" soon has three or four people. A pair whom nobody joins takes 35 minutes, not 25.
- The only chance is in the land and the weather, both from the seed. There are no dice in any fight.
- Not in it: leaders, reputation, gear, hunger past the first hungry day, the raft being on the wrong side, the sledge and the big cart, ground a cart cannot cross, trees that fall the wrong way, wolves woken by an axe, the bait trick, the trap's later catches, lamp posts running out, dodging, crawling, absence, and finding things out.

## Is there more than one good answer?

120 random plans in each of 60 valleys, starting with two or four. The cart was only open to plans that chose the raft, so it stood in about one plan in six: for two people it does better than its share, for four worse. Every other way had an equal chance. The table shows how often each way is in the best 5% of plans, by speed and by goods brought home a minute.

| | Two people: quick / rich | Four people: quick / rich |
| --- | --- | --- |
| River: wade | 6% / 5% | 9% / 8% |
| tree | 66 / 58 | 83 / 76 |
| raft | 28 / 37 | 8 / 16 |
| Boar: fence | 35 / 20 | 42 / 22 |
| take on | 65 / 80 | 57 / 78 |
| Wolves: lights | 13 / 18 | 15 / 23 |
| smoke | 15 / 11 | 28 / 17 |
| hunt | 37 / 49 | 24 / 34 |
| block at night | 34 / 21 | 32 / 26 |
| Crag: round | 14 / 7 | 17 / 9 |
| prise | 81 / 41 | 79 / 40 |
| hoist | 5 / 51 | 4 / 51 |
| Bog: hop | 57 / 17 | 64 / 22 |
| boards | 38 / 36 | 32 / 32 |
| brushwood | 5 / 47 | 4 / 46 |
| Water: trap | 37 / 1 | 39 / 0 |
| torch | 37 / 33 | 23 / 18 |
| float at night | 26 / 66 | 37 / 81 |
| Tower: corner | 56 / 54 | 55 / 51 |
| roof | 6 / 7 | 7 / 11 |
| Meadow: on foot | 76 / 68 | 93 / 87 |
| cart | 24 / 32 | 7 / 13 |

Tower rows are out of all valleys, a third of which have none.

**No place but the tower has one answer.** The tower's roof does not earn its cost: see [its file](7-old-tower.md). Next weakest: going round the crag, and wading as the *only* crossing for the whole early game. Wading is still the quickest way to be
over the first time.

**Order.** In the quickest plans, what came second was spread over all seven other places: 6% to 22% each for two people, 8% to 23% for four. The slowest plan took
about twice as long as the quickest.

## Is the hard way worth it?

Mostly, in goods more than in time. Against the gentlest plan (24.8 minutes for a pair joined by two, no harm at all), changing one place at a time:

| | Minutes | Health lost | Loads brought home |
| --- | --- | --- | --- |
| Take on the boar | −0.8 | +2 | 0 |
| Hunt the wolves | −1.3 | +6 | 0 |
| Smoke the den | +0.1 | +2 | −3 |
| Block the den | −0.7 | +0.8 | −3 |
| Prise the crag | −2.1 | +2 | 0 |
| Hoist | +1.4 | 0 | +12 |
| Brushwood road | +2.9 | 0 | +15 |
| Night on the water | +1.1 | +0.1 | +10 |

Smoking the den loses on every count here. What it buys, nights without wolves for good, is not counted. The tower's roof also loses, by 2.3 minutes.

Another weak point: **health is cheap.** A night in bed is 8 seconds of play and gives back 2. The boar is taken on in up to 80% of the best plans for that
reason. If people fight everything, make healing slower, not the animals worse.

## Does bad luck end a careful player?

| Who | Somebody went down | Somebody died |
| --- | --- | --- |
| Careful, any order, any ways, one to four people, 3,000 valleys | 0.0% | 0.0% |
| The same, forgetting the torch one time in ten | 0.4% | 0.3% |
| Forgetting one time in four | 1.2% | 1.0% |
| Rests and heals, never carries a light, 1,000 valleys | 22.6% | 19.8% |
| Carries a light, never rests or heals | 8.7% | 3.0% |
| Neither, two people | 29.8% | 24.1% |

So harm comes from choices. The zero deserves suspicion: the model's careful people also know every rule. A person learning will be nearer the third row.

## Does night only make people wait?

No. See [night](night.md). It costs 2% of play. It also does not matter as much as it might: three quite different habits finished within
about 2 minutes of each other.

## Group size

Minutes for the gentlest plan, everybody going together:

| One, never joined by anybody | Two | Three | Four | Six | Eight |
| --- | --- | --- | --- | --- | --- |
| 66 | 35 | 24 | 23 | 16 | 15 |

One person alone can do all of it, one way or another at every place. It takes nearly twice as long as two, and that is with the stranger and the traveller left out of all these figures. Past six,
more people hardly help while they move as one group.

## What failed and was changed

| First rule | What happened | Now |
| --- | --- | --- |
| Wolves cross a tree and roam the home bank | No light: death in 90% of valleys | Only within 8 tiles of the crossing |
| Wading at night always costs health | 6.1% of careful games had somebody down | Only if you stay wet in the dark away from a fire |
| Worn people wait for the next night | 14 days instead of 2 | Beds can be slept in by day |
| Trunks for the raft hauled in twice the trips | The raft ended 4.4 minutes behind the tree for two people | Fewer trips. It now wins for heavy goods with two or three people whom nobody joins, and is still 4 minutes behind for a pair moving light goods on foot |
| A raft that crossed faster with a bigger cart | It won everything | Put back |
| Building a bridge on into the dark | Somebody went down in 54% of games | Work stops at dusk unless told otherwise |
| Blocking the den ended the wolves | It was quick, cost almost no blood and ended the danger for good | It wins the wood, not the night |
| Lighting the wood took twice the timber | In 2 to 5% of the best plans | 13 to 24% |
| A roof on the tower counted as beds at home | It looked free | Beds at the tower. The roof now costs a pair 2 to 3 minutes |
| Half as much work in every job | All eight places took a perfect pair 17 minutes | 25 minutes. Still short |

## The number to worry about

A pair who know everything, joined by two on the way, finish all eight in **25 minutes**, or 35 if nobody joins. A real person looks around, gets lost and changes their mind. Two to four times as long is a guess, and nothing here supports it.
If it turns out too short, make the jobs larger before adding places.
