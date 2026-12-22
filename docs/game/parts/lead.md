# Leading

Wave 2. Hands are what make things quick. Anybody can ask one person to come along. Somebody the others look up to can take five, and more the more they are looked up to. A leader can follow another leader and bring everybody along.

## What a player can do afterwards

Tap somebody close by and say "come along". Fell a tree and see them fell the next one; carry, and they carry. When Wren has done enough, say yes to Wren leading,
and walk out with five. Then be somebody else on the other side of the river, and find on coming back that Wren's group has gone on with it, or come home because somebody was hurt, and says so in one line.

## Files

Owns `src/game/parts/lead/` (`rules.ts`, `words.ts`, `art.ts`, `paint.ts`, `panel.tsx`, `sheet.tsx`) and `scripts/game/lead.check.mjs`.
**Reads:** the world, core, `offers.river.crossings`, `offers.night.fireBy`, `offers.homes.asleep`, `offers.boar.minds`, `offers.work.lacks` and `spare`. **Offers:** `group(w, leader)`: everybody whose `follows` is them, by number, without the leader. Only those: whoever wants all the people below somebody asks again for each of them. `mayLead(w, who)`: is in `leaders`. `keepsUp(w, who)`: not to be sent to bed or home at dusk, because their leader is steered, in the same land and not asleep, or because the order of their group has `night` 1. For the leader's own number too.
**Slice:** `{ leaders: PersonId[]; asked: Record<PersonId, number>; orders: Record<PersonId, Order> }`, `land` gives `{ leaders: [], asked: {}, orders: {} }` if there is none yet. `asked` is the reputation at which the player said not yet.

```ts
interface Order {
  do: 'fell' | 'forage' | 'carry' | 'act' | 'stay'; at: Cell;
  act?: Act; what?: Good; from?: ThingId; to?: ThingId;
  night: 0 | 1; well: number; // goes on through the dark; the health of the whole group when it was last steered
  put?: number; // for 'act': what `World.done` held for it when last looked at
}
```

## Entries

"Me" is whoever the entry's player steers. All are on the card of the person tapped, or on the line; there is no act and no thing in this part.

| Entry | Needs | Result |
| --- | --- | --- |
| `lead/come` `{ who }` | Within 8 cells of me; grown, not down, unsteered, `follows` null, nobody following them unless I may lead and they may too, `hunger` under 2, health over 6; I am not below them in a line of `follows`; my group has room: 1, or if I may lead 5, 10 from reputation 8, 20 from 16. A leader who brings ten counts as one | `follows: me`, their plan is dropped |
| `lead/part` `{ who }` | Follows me | `follows: null`. They go back to what their town needs |
| `lead/yes` `{ who }`, `lead/not-yet` `{ who }` | Grown, reputation 3 or more, not a leader, and more than `asked`, which is not looked at when it comes from `u0` | Into `leaders`, or `asked` is set to their reputation |
| `lead/no-more` `{ who }` | Is a leader | Out of `leaders`, `asked` set. All but the lowest number of their group part |
| `lead/order` `{ do, night }` | Somebody follows me; `do` is `stay`, `on` or `none` | `stay` here, go `on` with what the line shows, or no order. `night` as given |
| `lead/under` `{ who, leader }`, by `ask` from `trips` only | Both on one trip. No other need, and it does not count against anybody's room: they bring their own people | `follows: leader`. When a trip has a new leader, whoever followed the old one and the old one too |

Where a need is not met the card says which. Somebody alone sees nothing of this part.

## Rules

1. **Reputation** is `Person.rep`, from `deed` effects of other parts. At **3** the question can be put. The line shows it to whoever is steered in the same land, with the person's last three deeds: "Wren took us over the river and brought Ash home. Should Wren lead?" Not yet costs nothing, and it comes back only after another deed. One question at a time, the highest reputation first. Closed, nothing is asked.
2. **With a leader who is steered**, in the same land. `next` for each follower, the first that fits:

   | The leader | A follower |
   | --- | --- |
   | Is over 5 cells away | Goes to the leader's cell. If the leader stands still, to their own cell on the ring 2 cells round them: the eight neighbours at distance 2, by `number % 8`, through `stand` |
   | Fells | Fells the nearest standing tree within 10 cells of the leader that nobody has, job `tree/<id>` |
   | Forages | The nearest `w` cell within 6 cells of the leader where `boar.minds` is false, `hands/forage` |
   | Does any other act of 400 ticks or more that is not `own` | The same act, on the same thing. It ends for all of them together |
   | Carries, and the follower's arms are empty | Takes the same good from the nearest heap, whoever put it there, or from the store the leader took it from, within 5 cells |
   | Has empty arms, and the follower carries | Puts it into the nearest store, site or heap within 5 cells that has room for it. None: goes on carrying |
   | None of these | Waits 20 ticks |

   Near, every 10 ticks: a follower with a `go` of this part whose goal is over 12 cells from the leader, or who does an act the leader has left off, gets a new plan. No other plan is broken off.
   They go to bed when the leader does (`homes`, through `keepsUp`). In the dark they walk inside the leader's light, or make their own (`night`, which is asked first).
   **Groups inside groups.** A leader who follows is a follower to the one above and a leader to those below: they do as this table says, and their people do what they do. On a [trip](trips.md) that is moving, everybody goes to the cell of the trip's leader and not to their own leader's, so that two hundred people need one way worked out and not two hundred.
3. **Water.** If the leader is over the water and a trunk or a bridge stands, followers go by way of its `at`. If the only way is through the shallows, somebody with more than one load stays on the bank and shakes their head, `lead/cannot-wade`. The raft takes two of them along (`river`).
4. **What the order is.** While a leader or anybody with a companion is steered, every 20 ticks the order is read off what they do, and shown on the line: "Left alone: go on felling by the narrows."
   - `hands/fell`: `fell`, `at` the tree. `hands/forage`: `forage`, `at` the cell.
   - Another act of 400 ticks or more that is not `own`: `act`. Never one whose kind begins with `boar/` or `wolves/`: those leave no order, and the one they had before stands.
   - Their load went up beside a thing that holds that good: that is `from`. It went down beside one: that is `to`. With both, for one good: `carry`. After `fell` or `forage`, `to` alone is kept with that order, and what is gathered is taken there.
   - More than 14 cells from `at` for `fell`, `forage` and `act`: no order. `lead/order` with `stay` holds until something else is done.
   `night` is 0 unless it was chosen. `well` is added up again each time.
5. **When the player leaves the leader** the order stands. The leader finishes what they were told to do; from then on `next` answers from it, for the leader and each follower alike, near and far:

   | Order | What each does |
   | --- | --- |
   | `fell` | The nearest standing tree within 10 cells of `at`, on that bank, that nobody has. With `to`: first a heap within 10 cells of `at` goes there, two loads at a time |
   | `forage` | A `w` cell within 6 cells of `at`, not the boar's, then to `to`, or else to their own store |
   | `carry` | Go to `from`, take, go to `to`, put. On the way back, if both are towns' stores: whatever `lacks` of the first and `spare` of the second have in common. With shallows as the only way, one load |
   | `act` | Go there, do it, until it is done. Not while `World.done` under `doneKey` is full: then it lacks goods |
   | `stay` | Stay within 3 cells of `at`, facing outward, 200 ticks at a time |

   With no order, `next` gives null, `work` finds them something, and they still belong to the group. They never begin a fight, a place or a crossing that is not in the order.
6. **When it ends**, asked at each `hour`, near and far, only for groups whose leader is not steered:
   - *Done*: no tree left; `from` empty of it; for an act on a thing, the thing is gone; on a cell, `World.done` under `doneKey` is less than `put`. If it is full instead, goods are lacking, and that is the reason given. The order is taken out. For cells, `tick` looks every 20 ticks too.
   - *Hurt*: one of them is down, or the group's health adds up to less than `well`. The order is taken out, and all who can walk go home. The one who is down is fetched as `life` says.
   - *Dusk*: with `night` 0 they leave off by the reckoning of rule 7 in [night](night.md) and go to the nearest house of theirs or burning fire. At 6 they take the same order up again. With `night` 1 they go on, with torches, and `night` is 0 again at 6. They are worn then.
   Each end but dusk is `news` of weight 2, in one line with its reason: "Wren's group came home. Ash was bitten." "Wren's group took all the stone to the landing."
   Somebody who may not lead and had one companion: when their order ends, the two part.
7. **When the player comes back to the leader**, the followers in that land are asked again at their next free moment, and come. If the player steers a follower, the group stays as it was.
8. **A leader who dies** leaves their people to whoever they followed themselves; if that was nobody, nobody is followed (the core does both). Their order is taken out at the next `hour`, and so is their name. **A leader who is down** keeps their people: in a group inside a group they do what the leader above does until theirs is up again.
9. **Closed:** orders stand as for any leader left alone, with dusk each day. Nobody starts anything new.

## Art

**Used:** `PersonState.leader` and `drawPennant` in `src/art-people.ts` for whoever may lead, whether or not they are steered; `drawLongLog` for two of a group who carry wood the same way within 3 cells of each other; `view`, `act: 'sit'`.
**A habit for each leader**, by `number % 3`, when they stand still for 100 ticks: 0 sits a little apart and whittles; 1 turns to look at the way ahead; 2 turns to each of the group in turn.
**New, in `lead/art.ts`:** an arm lifted to call; a shaken head; whittling; a small mark on the ground where an order holds, seen only by whoever is steered in that land.
**The panel:** slot `card` with "Come along" or "Go home", and the need that is not met; slot `line` with the question, or with the order and three buttons: go on, stay here, through the night. Each 48 pixels or more.
All of it goes on `sheet.tsx` with a line of coverage.

## Checks (`lead.check.mjs`)

| Check | Fails when |
| --- | --- |
| Be the leader, begin each of the five orders, then be somebody else, 100 valleys | Any follower does something else within 200 ticks by day, or the order is not finished |
| The same, watched and unwatched for 5 days | The order ends otherwise, or the loads differ by more than 4 a person |
| A copy the tick after leaving, and lived on | Any difference |
| Asked for a second companion with reputation 2; for a sixth follower at 3, an eleventh at 8, a twenty-first at 16 | Any of them comes |
| 156 people, leaders of leaders, three deep; one in the middle dies | One is over 14 cells behind on open ground for more than 10 seconds, does nothing for 200 ticks, or has nobody to follow |
| A leader is asked along by somebody below them | They come |
| Reputation 3 and nobody says yes, 30 days | They lead, or are asked about more than once |
| Nobody steers the leader at 19, `night` 0 | Somebody of the group is over 10 cells from a light |
| `night` 1 in the dark | One of them is without a light, or it still holds the next night |
| One of them loses a health | The order still stands an hour later |
| An act of `boar` or `wolves`, then leaving | Anybody goes on with it |
| Five following along a hundred headings, 100 valleys | One is over 14 cells behind for more than 10 seconds on open ground, or it costs over 4 ms a second |
| One site, built by a steered leader and five | Fewer than 4 of them work on it |
| The player leaves a leader who only walked, under 12 wood in the store | Anybody of the group stands still for more than 200 ticks by day while their town lacks something |

## Must not touch

The foundation, other parts' folders. No town leaders and no king: `chiefs`. No deeds given here. No fighting, no formations, no strength for whoever leads. No list of people to manage.
