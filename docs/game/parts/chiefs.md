# Chiefs

Wave 5. Somebody who leads well can speak for a town. One of those can one day speak for all of them. Both are earned by what they did and agreed to by the player. Neither comes from how many people there are, how large a town is, or anything built.

## What a player can do afterwards

Read how well Wren leads and what Wren did, and say yes to Wren speaking for the town. Leave the numbers of that town to Wren, and be told each morning in one line what was changed and why. Work on the bridge and
say "this first", and see the town come. Later say yes to a king, and have two towns come to one work. Lose them, and feel it.

## Files

Owns `src/game/parts/chiefs/` (`rules.ts`, `words.ts`, `art.ts`, `paint.ts`, `panel.tsx`, `sheet.tsx`) and `scripts/game/chiefs.check.mjs`.
**Reads:** the world, core, `offers.homes.beds` and `bedless`, `offers.life.eats`, `offers.work.lacks`, `offers.jobs.is` and `level`. **Offers:** none. Others read `Town.leader`.
**Slice:** `{ king: null, asked: {}, charge: {}, set: {}, first: {}, had: {}, lost: {}, kingLost: -1 }` when it is missing.

```ts
interface Chiefs {
  king: PersonId | null;
  asked: Record<string, number>; // 'p4': the level in leading at which the player said not yet; 'king/p4': the reputation
  charge: Record<TownId, 0 | 1>; // may they change the numbers and welcome people
  set: Record<TownId, Keep[]>; // the lines they last wrote themselves
  first: Record<TownId, { act: Act; at: Cell; land: LandId; all: 0 | 1; seen: number }>; // rule 5
  had: Record<TownId, PersonId>; lost: Record<TownId, number>; kingLost: number; // who it was; the day they were lost, -1 none
}
```

## Entries

There is no act and no thing in this part. "Me" is whoever the entry's player steers.

| Entry | Needs | Result |
| --- | --- | --- |
| `chiefs/yes` `{ who }`, `chiefs/not-yet` `{ who }` | Rule 1 holds for them | `town` with `leader`; or `asked` |
| `chiefs/king` `{ who }`, `chiefs/not-king` `{ who }` | Rule 2 | `king`; or `asked` |
| `chiefs/no-more` `{ who }` | Is one of them | `leader` null, or `king` null. `asked` is their level, or their reputation for the king. They stay a leader by profession. Nothing is lost by it, and rule 7 does not follow |
| `chiefs/charge` `{ town, on }` | The town has a leader | `charge` |
| `chiefs/first` `{ all }` | Rule 5 | `first` for the town, or for all of them |
| `chiefs/enough` `{ town }` | There is an order | It is taken out |

## Rules

1. **Town leader.** A leader by profession at level 6 or more, not down, at home in a town that has nobody who speaks for it. The line asks whoever is steered in the same land, with their level and last three deeds: "Wren leads at level 6, took us over the river and brought Ash home. Should Wren speak for Meadow?" Yes, or not yet. Not yet costs nothing and is not asked again before the next level. One question at a time, the highest level in leading first, then the lowest number. Nothing else is asked for: not people, not houses. Whoever gives the profession up speaks for the town no more.
2. **King.** Reputation 16, and is the leader of a town now. There is one. It is asked in the same way, when somebody lives in a second town; with one town there is nothing for a king to do. The word on the screen is `king` or `queen` or the name alone, as the player picks when saying yes; the rules do not know the difference.
   Neither gives strength, safety, a house or goods. They work like everybody else.
3. **What a town leader does by being there.** While they are alive, not down and in the town's land, `helps` gives 105 to everybody of that town in that land: nobody does a thing twice.
4. **In charge.** Off until the player puts it on. Then, at 7, for the towns of that land, near, far and closed, by `ask` of `work/keep`:
   - food: 4 times `eats`, in meals of food and meat together, where the town by itself keeps 3 times;
   - wood: what the town keeps by itself, 2 for every three people, and 12 more while somebody is bedless, and 12 more while a sighting names the town.

   One line is changed a day, the one that is furthest off, and `news` of weight 1 says it with its reason: "Wren wants 24 wood kept: two have no bed." A line the player wrote is never touched, and `work/keep` would refuse it: only lines that the town keeps by itself, or that are still as in `set`. Other goods are the player's. When the player takes the numbers back, the lines in `set` go back to the town, `work/keep` with -1.
   **Newcomers:** at 8, with the game open, a `family/newcomer` within 14 cells of the town's `at` and more beds than people: the leader, if unsteered and in no squad on the move, gets the plan go, `family/welcome`. No free bed: they are left for the player to answer.
5. **"This first."** While whoever is steered is at an act with `need` of 400 or more, in the land of their town, which has a leader there: the button "The town: this first". Not for `boar/`, `wolves/`, `away/drive`, and nothing that is `own`. The order is their act and the cell they stand on. A task for `work`: `chiefs/first-<town>`, 4 hands, rank 2, with the act's own `trade`: go there, do it. More hands than that are a squad, and `lead/send` puts one together. None is given when the act's work in `World.done` is all there and it only lacks goods; the line then says so, and a "keep" line brings them.
   It ends when the thing it is done to is gone; for work done to a cell, when `World.done` holds less for it than was `seen`, looked at near every 20 ticks and on each `hour`; or when two hours of day go by with nothing added.
6. **What a king does**, while alive and not down.
   - `helps` gives 110 in place of 105, in every town that has a leader, and 105 in the others.
   - **One voice for the numbers:** where a town has nobody in charge and the king's own town has, rule 4 is done for it too.
   - **Towns share.** If a town has fewer meals of food and meat than `eats`, what is coming included, and another of the same land has over twice its own: tasks `haul/<from>/<to>/food/<n>/food/0/king`, or with `meat` for `food` where that is what it has, for the giving town, 3 hands, rank 1, down to twice its `eats`, without the comparison of shares in rule 7 of `work` and past its one in three.
   - **Doing a thing together.** `chiefs/first` with `all: 1`: every town of that land with a leader sends 4, 12 in all. This goes past the 4 people that other parts name for one work, and only this does. So a bridge or a fence is up in a third of the time.
7. **When they die or leave.** The core takes `leader` out. On the next `hour` this part sees that whoever was in `had` or `king` is no longer in `people`:
   - *A town leader:* `first` and `charge` of that town go. The numbers stay as they were. `helps` gives 90 there until somebody new is agreed to.
   - *A king:* the same 90 in every town that had a leader. No sharing, and orders with `all` end. **A town without its king is slower, and no order goes to all towns at once.** Leaders of several towns can still bring their people to one place and go on together, as a [trip](trips.md). It does not stop: every town goes on eating, building, hauling, and its own leader goes on. Nobody leaves because of it.
   - 90 is the least; the two are not multiplied. News of weight 3. At the same hour the question of rule 1 or 2 may already be asked of somebody else, so it can be over at once.
   Somebody down, or in another land, gives nothing meanwhile, and nothing is lost.
8. **Steered or not** makes no difference. When the player leaves a leader, the order of rule 5 and the numbers of rule 4 stand. Whoever speaks for a town is a leader already and can lead a squad, by `lead`'s rules, and `lead/send` to that town asks them first.
9. **Closed:** rules 3 to 6 go on by the hour, without newcomers, and nobody is asked anything. That is this part's own rule. Whether a leader can die then is not for it to say; if one does, rule 7 follows.
10. **Somebody alone** sees nothing of this part. If a town's last person goes, its leader is no longer one.

**The panel.** Slot `line`: the question. Slot `town`: who speaks for it, "leave the numbers to them" on or off, and the order that stands with "enough". Slot `card`: who they speak for, and "no more", asked once. Every button 48 pixels or more.

## Art

**Used, `src/art-people.ts`:** `drawPennant` through `PersonState.leader`: gold is the leader of a squad (`lead`), a town leader has the colour `#4f86c6`, a king `#c23a4b`; `drawPerson` with `act: 'sit'`. `src/art.ts`: `buildBunting` at the store for one day after a yes.
**What they are seen to do**, by `number % 3`, when nothing else is to be done by day: walk round the stores and look into each; stand at the edge of the town and look out; go and sit with somebody who has just come in from work. At 7, if they changed a number, they stand at the store for 100 ticks.
**New, in `chiefs/art.ts`:** a longer tail for the pennant, so that the three can be told apart without colour: one tail, two, three; a hand laid on a store; a dark ribbon on the pole beside the store while rule 7 holds. Each is a `Pic`, given as a `Stamp`; the wide view shows none of them.
All of it goes on `sheet.tsx` with a line of coverage.

## Checks (`chiefs.check.mjs`)

| Check, 50 valleys unless it says | Fails when |
| --- | --- |
| 40 people, ten houses, three towns, everybody under level 6 in leading, 100 days | Anybody is asked about |
| Two people, one house, one a leader at level 6 | Nobody is asked about |
| A leader at level 6, one with reputation 16 who speaks for a town, and nobody says yes, 30 days | They speak for anything more, or are asked about more than once at the same level and reputation |
| A line written by the player, leader in charge, 30 days | It changed |
| In charge, 12 people, 30 days, against the same town with only the lines `work` keeps by itself | Somebody is hungry, or more than one line changes in a day |
| "This first" on each kind of act of 400 ticks or more that is not `own` | Fewer than 4 come where 6 are free, they go on more than 40 ticks after it is done, or somebody stands there for want of goods |
| One work, by two towns with a king and by one without | Not at least 1.8 times as fast |
| A town with nothing to eat beside one with 6 times its `eats`, with a king and without | With: somebody is hungry past 1. Either: the giver falls under twice its `eats` |
| The king dies; a town leader dies; both on one day | Work of the next 10 days is under 80 or over 95 of 100 of before; anybody leaves; a town stops; an order with `all` still stands an hour later |
| A new one agreed to in the same hour | It is still slow an hour later |
| Away for two months with everybody in charge | Anything a player wrote is changed, or somebody was welcomed |
| Fifty towns, all with leaders in charge, an `hour` of each land | Over 2 ms for a land |
| `lead`, `family`, `work` at version 0 | It throws |

## Must not touch

The foundation, `Town.keeps` but through `work/keep`, squads and who is in them (`lead`), reputation itself: no deed is given here. No crown to be bought or built, no taxes, no household, no votes, no unhappy subjects, nothing that opens at a number of people.
