# Leading

What is common to all parts, and goes first where the two differ, is in [the beginning](../beginning.md).

Wave 2. Hands are what make things quick. Anybody can ask somebody to come along. Leading is a skill like the others, and a master of it can lead sixty.

## What a player can do afterwards

Tap somebody close by and say "come along". Fell a tree and see them fell the next one; carry, and they carry. Make Wren, whom people like, a leader, see more of them come along with every level,
and one day walk out with twenty. Then be somebody else on the other side of the river, and find on coming back that Wren's squad has gone on with it, or come home because somebody was hurt, and says so in one line. From the wide view, tap its banner and send it somewhere else.

## Files

Owns `src/game/parts/lead/` (`rules.ts`, `words.ts`, `art.ts`, `paint.ts`, `panel.tsx`, `sheet.tsx`) and `scripts/game/lead.check.mjs`.
**Reads:** the world, core, `offers.river.crossings`, `offers.night.fireBy`, `offers.homes.asleep`, `offers.boar.minds`, `offers.traits.level`, `offers.jobs.is` and `level`, `offers.work.lacks` and `spare`. `offers.river.dry`, `offers.life.storeOf`. **Offers:** `mayLead(w, who)`: is a leader by profession. `most(w, who)`: how many can go with them. `room(w, who)`: can one more. `why` and `joins` are the reasons the cards show, asked by the entries as well. `keepsUp(w, who)`: not to be sent to bed or home at dusk, because the leader of their squad is steered and not asleep, or because its order has `night` 1 or goes on through the night (rule 6). For the leader too.
**Who follows whom is in `World.squads`**, and the foundation walks them: one path, one pace, a place in the ranks for each. This part decides who may be asked and how many, and what a squad does when it is not walking. It sends `muster`, `squad` and `dismiss`; besides it only [trips](trips.md) does, for people on a trip.
**Slice:** `{ stands: Record<PersonId, Stand> }`, empty when it is missing. By leader, what a squad was told:

```ts
interface Stand {
  who: PersonId[]; // all of them, the leader first
  do: 'fell' | 'forage' | 'carry' | 'act' | 'go' | 'hold' | 'none';
  land: LandId; at: Cell; // cells and things are of that land
  act?: Act; what?: Good; from?: ThingId; to?: ThingId;
  night: 0 | 1; rests: 0 | 1; // goes on through the dark; apart until it is called together again
  well: number; // the health of all of them together when it was last looked at
  put?: number; // for 'act': what `World.done` held for it when last looked at
  said?: 1; // ordered, not read off: it holds however far off the leader is
  had?: Goods; still?: 1; // what the leader had in the arms, and whether they stood there with nothing to do, when last looked at
  with?: PersonId; // whose squad this one goes with, to find each other again in the morning
  was?: …; // what it was at before it was told to stay
  amid?: string; // what the leader was at when that was said: going on with it is no new order
  most?: number; // how many stay with them past what the level gives, because they were together before levels said how many: until they are sent home
}
```

## Entries

"Me" is whoever the entry's player steers. They are on the card of the person, squad or town tapped, or on the line; there is no act and no thing in this part.

| Entry | Needs | Result |
| --- | --- | --- |
| `lead/come` `{ who }` | Within 8 cells of me; grown, not down, unsteered, in no squad, `hunger` under 2, health over 6; I lead my squad or have none; there is room | `muster`, or `squad` with `add` |
| `lead/raise` `{ leader, n }` | `leader` is a leader, is not down, is in no squad or leads one; `n` from 1 to 59 | That many more of their town in their land, as in `lead/come` but from any distance: those whose plan has no `slot` first, then the nearest, then the lowest number. As many as there are and as there is room for |
| `lead/part` `{ who }` | In a squad | `squad` with `drop`. They go back to what their town needs. When it is the leader, the next one leads, by rule 9 |
| `lead/order` `{ squad, do, at, night }` | `do` is `go`, `hold`, `fell`, `forage`, `on` or `none`; `at` can be reached | The order, rule 4. `on` is go on with what the line shows, or with what it was before `hold`; with no order it does nothing. From the wide view as well as by the leader |
| `lead/send` `{ town, n, do, at, night }` | The town has a leader by profession: the one with the highest level in leading, then the lowest number, unsteered, in no squad | `lead/raise` and `lead/order` in one |
| `lead/with` `{ leader }` | I lead a squad or am alone, and am a leader; `leader` is one and within 8 cells; they do not go with me, however far down | My squad is `under` theirs, with `follow`. A squad is made for whoever has none, with `over`. Once more, or `leader` null: on our own again |
| `lead/over` `{ squad, land, at }`, from `u0` only | [Lands](lands.md) takes a squad over an edge | `cross` for it and for each squad under it whose leader is within 14 cells. What was begun in the old land is not gone on with in the new one: they stay where they came to until they are told something |
| `lead/muster` `{ leader, who }`, from `u0` only | Another part has carried a squad apart | They are one squad again, `follow`, and its `Stand` is kept |

Where a need is not met the card says which. Somebody alone sees nothing of this part. Whoever has a `trip` is not asked along by anybody outside it, and the rules 3 to 7 and 9 leave them to [trips](trips.md) but for the work beside a steered leader.

## Rules

1. **How many.** A squad may go with another, and that one with a third, as deep as wanted: whoever leads leaders gives one order and all of them go. How many squads go with one is not limited. In one squad it goes by the level in leading of whoever leads it:

   | Level in leading | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
   | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
   | Can go with them | 1 | 2 | 3 | 4 | 5 | 8 | 14 | 24 | 40 | 59 |

   Up to level 5 one more goes with the charismatic, two more from level 5 of their personality on and three more at 10. Without the profession nobody gets past level 5. Three abreast up to twelve people, six above that.
   A squad from before there were levels that is larger than that stays together until it is sent home (`most`).
2. **Who is a leader** is a profession, set on the card like the others and only for the charismatic. How it is learned and what giving it up costs is in [jobs](jobs.md): an hour counts when somebody goes along and is at something. Leaders alone call people from any distance, are sent out from the card of a town and go with one another. Nobody is ever asked whether somebody should lead.
3. **With a leader who is steered**, the squad's order is `follow`. When that leader's squad goes with another, their own people and the squads behind theirs do as they do, and nobody else. Near, every 10 ticks, for each such squad: whoever is in the ranks gets a plan by the first line that fits, and whoever has a plan of this part for something the leader has left off gets one `go` back to `slotOf`. Never `plan: null` for somebody in a squad: they would stand in the ranks at once. No other plan is broken off.

   | The leader | A follower |
   | --- | --- |
   | Is walking | Stays in the ranks |
   | Fells | Fells the nearest standing tree within 10 cells of the leader that is in nobody's steps |
   | Forages | The nearest `w` cell within 6 cells of the leader where `boar.minds` is false and nobody is, `hands/forage` |
   | Does any other act of 400 ticks or more that is not `own` | The same act, on the same thing. It ends for all of them together |
   | Carries, and the follower's arms are empty | Takes the same good from the nearest heap, whoever put it there, or from the store the leader took it from, within 5 cells |
   | Has empty arms, and the follower carries | Puts it into the nearest store, site or heap within 5 cells that has room for it. None: goes on carrying |
   | None of these | Stays in the ranks |

   **Water.** When the head comes to the shallows and no trunk or bridge stands, whoever in the ranks has more than one load first puts the rest down on the bank, `hands/down` with `data` 1. The raft takes two of them along (`river`), and the others come after by whatever way is open.
4. **What the order is.** While a leader is steered, every 20 ticks the order is read off what they do, and shown on the line: "When Wren is left alone, the squad goes on cutting down trees by the narrow river. The wood stays there."
   - `hands/fell`: `fell`, `at` the tree. `hands/forage`: `forage`, `at` the cell.
   - Another act of 400 ticks or more that is not `own`: `act`. Never one whose kind begins with `boar/` or `wolves/`: those leave no order, and the one they had before stands.
   - Their load went up beside a thing that holds that good: that is `from`. It went down beside one: that is `to`. With both, for one good: `carry`. After `fell` or `forage`, `to` alone is kept with that order, and what is gathered is taken there.
   - While their own squad goes with another, no order is read: the first of the line has it.
   - More than 14 cells from `at` for `fell`, `forage` and `act`: no order, unless they are only bringing home what they gathered. What `lead/order` said holds until something else is done.
   `night` is 0 unless it was chosen. `well` is added up again each time.
5. **When nobody steers the leader** the order stands, near and far alike:

   | Order | What the squad does |
   | --- | --- |
   | `go`, `hold` | `squad` with that order: the foundation walks them there, and there they stay |
   | `fell` | Each the nearest standing trees within 10 cells of `at`, on that bank, that are in nobody's steps. With `to`: first a heap within 10 cells of `at` goes there, two loads at a time |
   | `forage` | A `w` cell each within 6 cells of `at`, not the boar's, then to `to`, or else to their own store |
   | `carry` | Go to `from`, take, go to `to`, put. On the way back, if both are towns' stores: whatever `lacks` of the first and `spare` of the second have in common. With shallows as the only way, one load |
   | `act` | Go there, do it, until it is done. Not while `World.done` under `doneKey` is full: then it lacks goods |
   | `none` | The squad is dismissed and each goes back to the town's list. It is kept in `stands` with `rests` 1 |

   For the four in the middle the squad's order stays `follow`, and each of them has their own plan. The leader's comes from `next`, the others' from this part's `hour`, by effect, with as many rounds in it as fill 1,200 ticks. On each `hour` everybody with under 600 ticks left gets their steps again with more behind them: nothing is lost by it, because half-done work is in `World.done` and `plan` keeps how far they had walked. Near, every 40 ticks, one half of the squads a second after the other half, whoever is in the ranks already gets the next plan at once. A fight they were led into is left off within 20.
   They never begin a fight, a place or a crossing that is not in the order.
6. **When it ends**, asked at each `hour`, near and far, only for squads whose leader is not steered:
   - *Done*: no tree left; `from` empty of it; for an act on a thing, the thing is gone; on a cell, `World.done` under `doneKey` is less than `put`. If it is full instead, goods are lacking, and that is the reason given. The order becomes `none`. Near, `tick` looks every 120 ticks too, and for cells every 40.
   - *Hurt*: one of them is down or has died, or their health adds up to less than `well`. Any squad of a line counts. Whoever leaves or joins is taken off or added first, so that nobody is said to be hurt who only left. The order becomes `none`, and all who can walk go home. The one who is down is fetched as `life` says.
   - *Dusk*: with `night` 0 they leave off by the reckoning of rule 7 in [night](night.md): `rests` 1, `dismiss`, and each a plan to the nearest house of theirs or burning fire. From there `night`, `life` and `homes` have them like anybody. At the `hour` that is 6, when everybody is awake, `muster` calls together those who are in that land, not down, unsteered and in no other squad, and the order goes on. Whoever cannot walk that morning is not of it any more. Whoever was still asleep when a leader called earlier comes at 6. With `night` 1 they go on, behind one torch at the head: a leader who stands in no light leaves off for as long as it takes to tie one, and `night` is 0 again at 6. They are worn then.
   *Through the night:* a squad with the order `go` whose head is adventurous at level 5 or more is not stopped by dusk. It walks on until it is there, and has the night like any other then.
   Each end but dusk is `news` of weight 2, in one line with its reason: "Wren's squad came home. Ash got hurt." "Wren's squad is done. All the stone is at the river bank now."
   Whoever is no leader: when the order ends, the squad is over and its `Stand` goes.
7. **When a steered leader lies down**, `rests` 1 and `dismiss`, so that each finds a bed or the fire. They are called together at 6, or as soon as the leader is up, whoever of them is within 14 cells. The same when the player comes back to a leader whose squad is apart by day.
8. **When the player comes back to the leader**, the squad follows from that tick: plans of rule 5 end in a `go` to their place. If the player steers a follower, the squad stays as it was, and they walk back to the ranks when control leaves.
9. **A leader who dies, falls or leaves**: the next in line leads (the foundation does it). On the next `hour` the `Stand` passes to them. If they are no leader, the squad goes home and is over. When other squads went with it, the first of those leaders has the order and the rest go with that one. A pair of whom one falls comes home, and it is said why.
10. **Closed**, as closed.ts has it: orders stand as for any leader left alone, with dusk each day. Nobody starts anything new.

## Art

**Used:** `PersonState.leader` and `drawPennant` in `src/art-people.ts` for whoever is a leader, whether or not they are steered; the banner of a squad in the wide view is the page's; `drawLongLog` for two of a squad who carry wood the same way within 3 cells of each other; `view`, `act: 'sit'`.
**A habit for each leader**, by `number % 3`, when they stand still for 100 ticks: 0 sits a little apart and whittles; 1 turns to look at the way ahead; 2 turns to each of the others in turn.
**New, in `lead/art.ts`:** an arm lifted to call; somebody setting down a load at the water; whittling; a small mark on the ground where an order holds, seen close and in the middle view.
**The panel:** slot `card` for a person with "Come along" or "Go home", and the need that is not met; for a squad picked by its banner or its leader, how many they are, their order, and "Go somewhere" ("Go there" is the page's own button, for whoever is steered), "Cut trees", "Pick berries", "Stay here" or "Go on", "Send home", and under "More" what is seldom wanted: "At night too" with its price, "Call more", "Go with" another; each followed by a tap on the ground where it needs one, or by the arrows and Enter; slot `town` with the squads it has out, each a way to its leader's card, and "Send a squad": 5, 10, 20 or all who are free, and then the orders that need a place; slot `line` with the order in one line, which opens three buttons: go on, stay here, at night too. Each 48 pixels or more. No list of people anywhere.
All of it goes on `sheet.tsx` with a line of coverage.

## Checks (`lead.check.mjs`)

| Check | Fails when |
| --- | --- |
| Be the leader, begin each of the five orders, then be somebody else, 100 valleys, with 1, 5 and 59 along | Any follower does something else within 200 ticks by day, or the order is not finished |
| The same, watched and unwatched for 5 days | The order ends otherwise, or the loads differ by more than 4 a person |
| A copy the tick after leaving, and lived on | Any difference |
| Asked for one more than the level in leading gives, at each of the ten, with a sash and without; a sixtieth | They come |
| A hundred deeds and no profession set, 30 days | They are a leader, or anybody is asked about |
| Nobody steers the leader at 19, `night` 0 | Somebody of the squad is over 10 cells from a light |
| The next morning at 7 | The squad is not together again, or its order is another |
| `night` 1 in the dark | The head is without a light, or it still holds the next night |
| One of them loses a health | The order still stands an hour later |
| Four leaders with 40 each go with a fifth: walk, work, night, the third dies | Somebody is in no squad or two, a squad stands still while the first walks on, or the third's people have nobody |
| An act of `boar` or `wolves`, then leaving | Anybody goes on with it |
| Six squads far off at one spot, lived hour by hour, and a copy of them | Any difference |
| What a review found: called again after "Send home"; somebody fell in the night; one night with a steered leader; the first of five dies; somebody hurt in a squad behind; one of a pair falls; somebody only left; another squad comes to nothing at 6; full arms beside a leader who picks; over an edge; stay and go on; a new order for a line; the leader goes home; one up before the others; the card and the entry | Each as its row says |
| The page: by one thumb at 390 x 844 and by the keys at 1280 x 800 | A press does nothing, a button is under 48 pixels, cut off or off the screen |
| Five, and 59, along a hundred headings, 100 valleys | One is on shut ground, is suddenly somewhere else, or it costs over 4 ms a second |
| One site, built by a steered leader and five | Fewer than 4 of them work on it |
| `lead/order` and `lead/send` to a far land, from the wide view | The squad does other than it was told |
| The player leaves a leader who only walked, under the keep of wood in the store | Anybody of the squad stands still for more than 200 ticks by day while their town lacks something |

## Must not touch

The foundation, how a squad walks, other parts' folders. No town leaders and no king: `chiefs`. No deeds given here. No fighting, no button that sends one squad against another, no strength for whoever leads. No list of people to manage.
