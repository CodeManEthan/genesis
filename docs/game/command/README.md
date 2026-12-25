# Telling people what to do

*This page can be read aloud. Everything after the line is detail.*

Everybody in the valley lives their own life. They eat when they are hungry, sleep when it is dark, work at what they are good at, and build what has been planned. Nobody waits to be moved about, and nobody is the player.

The player looks over the whole valley from above. They tap somebody and that person looks up. They tap a place, and that person goes there. They hold a finger on a tree, a deer or the boar, and a few buttons open: cut it down, hunt it, fight him. They can add one thing after another, and it is all done in turn.

Whoever has been sent somewhere carries a small flag over the head: they are under the player's command. They stay around that spot and keep busy with what is there. They still come home to eat and sleep. Near home they go back to their daily routine as soon as the job is done. Further away they go back to it the next morning, unless they were asked to stay, and the player can send them back to it at any time.

Left alone, people are safe and nothing ever changes. The first two pick berries, sit by their fires, and never even meet. They will not build, explore, fight or settle anywhere unasked. All of that is the player's to decide: that they meet, where the fire goes, where the house stands, who becomes a hunter, who goes over the river, and whether the boar is worth it.

So there is little to press and a lot to decide. A good plan needs a few taps, and then the town is busy for days. Sending somebody oneself is for what no plan does: the far side, the deer, the stranger in the woods, the danger.

One thing is not solved. After the first house, about 25 minutes in, the two had nothing to do for about 70% of the day in the trials. Nothing that has been tested so far changes that.

Optional challenges that show the way are wanted too. They are worked out separately, and the one line on the screen is not one of them: the line only names the next thing that can be tried, and the challenges will have a place of their own, for whoever opens it.

Danger is fair. By themselves people keep out of it, sent or not. They only go into it when a button was pressed that shows what it may cost. So when somebody gets hurt in a fight, the player knew the price. Somebody who falls is fetched home by the others.

Some areas are dangerous, and the world goes on while the game is closed. The first time somebody goes to such a place, the game says so: people can die if they are left there without what it takes. Whoever is not asked to stay comes home before dark by themselves. Whoever is asked to stay there stays, whether the game is open or closed, and then it hangs on what they have with them. In the trial everybody who was left there for a night with nothing, and gathered no wood, was brought down by the wolves, and nobody who had a fire and enough wood was hurt. Somebody who falls there and whom nobody can reach dies.

---

[What was only done by hand, and who does it now](acts.md) · [What was tried, with numbers](trials.md)

Code is named by file and line at `9912cee`. **Tried** means that it was measured, and is in the trials. Everything else is a pick, to be tested while it is built. The skills are on `claude/genesis-skills`, looked at again at `c9c653f`, where they are still being built; what changes with them is in section 10.

## What the game does today

- One person has `Person.by` set (`types.ts`, `core.ts:609` `take`). They have no life of their own: when their plan ends they stand (`core.ts:799`). Everybody else is asked by `NEXT` what to do.
- A heading is an entry, `world/walk` (`core.ts:842`); a tap is `world/go` (`:843`); a button is `world/act` or an entry of a part, and it is offered only to whoever stands beside the thing (`offersOf`).
- The camera, the buttons, the tips, the keys and the outline all hang on `me()` (`page/engine.ts:62`).
- Which land runs at 20 ticks a second hangs on who is steered, and on `World.looks` (`core.ts:20-28`).
- A squad has a standing order, a `Stand` in the slice of `lead`. It is read off what a steered leader does with their hands (`lead/rules.ts:300` `read`) or given from the card. It cannot be held by one person alone: `tooFew` (`core.ts:629`) ends a squad of one, and `next` (`lead/rules.ts:370`) and `look` (`:419`) ask for a squad.
- Orders come after needs already: `NEXT` is night, life, homes, trips, lead, work, hands.

## 1. The two modes

**One person under command is a `Stand` with one name in it, and no squad.** Nobody has a new field. Daily routine is having no `Stand`, or for a group one with nothing in it (`do: 'none'`). There is no third mode. The strip at the bottom says which it is, in these words: "Daily routine" or "Under your command".

```ts
/** One step of what somebody was told: the cell, and what to do there. Without `act`: go there. */
interface Told { at: Cell; act?: Kind; on?: ThingId | PersonId; data?: number; what?: Good; asked?: [since: Tick, n: number]; handed?: 1 } // how often `lead/ask` was at it within the hour; handed on to another part
interface Stand {                 // in the slice of `lead`, by the one who was told
  who: PersonId[];                // one alone, or a leader and all who go with them
  land: LandId; at: Cell;         // the spot
  do: 'steps' | 'own' | 'fell' | 'forage' | 'hunt' | 'carry' | 'none'; // at the steps, or how they keep busy round the spot. 'none': a group with no order
  then: Told[];                   // what is still to be done, the first one being done now; 8 at most
  what?: Good; from?: ThingId; to?: ThingId; // for 'carry', as today
  until: Tick;                    // 0: until they are let go
  night: 0 | 1;                   // 1 only while a step is done that can only be done in the dark: no button sets it
  rests: 0 | 1; well: number; put?: number; with?: PersonId; // as today
  back?: PersonId;                // one alone who was told apart from their group: whose it is
  most?: number;                  // from the skills: how many stay with a leader past what the level gives
}
```

Gone from it in the end: `said`, `amid`, `had`, `still`, `was`, `act`, and the orders `go`, `hold` and `act`. They go with `read` and `beside`, which are the only readers, and not before.

**What stops one alone today, all in `lead/rules.ts`:** `passOn` (`:376-385`) deletes a `Stand` without a squad at the next full hour; `next` (`:370`) and `look` (`:419`) ask for a squad; `call` (`:361`), `harmed`, `over`, `apart` and `finish` take only bands of squads. Each gets a branch for `who.length === 1`. The core needs none: no squad is made.

**How a step is done.** While a step is there, `next` gives the same plan for it every time: go there, then `lead/ask`. That is an act of 0 ticks, so `done` of `lead` is asked for it, and may give back effects: a new slice and a new plan (`core.ts:539`, `:819`). It asks the offer again, now that they stand there, and gives them the act itself and after it `lead/did`, the second act of 0 ticks; or, where the offer sends an entry, that entry by `ask`, and writes down that the step was handed on. Both acts have `own: 1`: when somebody has done an act without it, the core ends the same act of everybody else at the same thing (`core.ts:819`), and one arriving would have answered for all.

**What takes a step off `then`** is the slice that one of these two acts gives back, never `next`, which can only give a plan or nothing (`types.ts:268`):

- **Done:** `lead/did`. A plain "go there" is done as soon as `lead/ask` is reached. Or, for a step that was handed on, `lead/ask`, when it comes back and there is nothing left to do there. So no flag goes down while the building has only begun.
- **Failed, with the question mark:** `lead/ask`, when the offer is gone or says why not. Also when it is asked for the third time within an hour, with no `lead/did` and nothing changed at the thing it is about: `pause` puts a short wait in place of a plan that cannot go on (`core.ts:794`), and without this the same step would be given for ever.
- **Broken off is neither.** A meal, sleep, a rescue or a growl takes the plan and not the step. Afterwards `next` gives it again, and they go on where they were.

Where no way leads there at all, they never get to `lead/ask`; then `look` in `lead`, once a second near and once an hour far, takes the step off with the question mark.

It is the same near and far. `lead` finds the parts through `parts/all.ts`, as `offers.ts` does.

| | Daily routine | Under command |
| --- | --- | --- |
| **What it is** | Needs, then the town's list, then their trade: `NEXT` as it is | Needs, then the steps, then busy round the spot |
| **Put into it by** | Nothing given, let go, or an end below | Any order: a tap on the ground, a choice, a step for their leader. **Not** by a plan of the town, a trade, or "keep this much": those are for everybody |
| **Where** | Anywhere they would go today | Work only within **10 cells** of the spot (`apart2 <= 100`, `TREES` in `lead` today), and only where a **dry way** leads from it. The way home for needs is always free |
| **What they do there** | Their own | The last thing told, if there is more of it: told to cut a tree, they go on cutting. After a plain "go there": the camp's own list, only what lies inside the area. So a hunter hunts, a builder builds a mark that is there. Nothing for them: berries, sticks, trees, else they sit, and the strip says "Nothing to do here" |
| **What they gather** | Into the stores | Into a store or a mark inside the area. Else on **one heap at the spot, up to 16 pieces of wood's room** (`ROOM.rough`). It is their town's, so others fetch it. They take full arms along when they go home. When it is full, they bring it home themselves, an armful at a time, on the same bank and while there is room for it, and come back |

A **hunt** follows its animal out of the area, on that bank, until it is got or it is time to go home, and brings the meat home. **A full heap over the river**, with no dry way home, stays there: the strip says "The heap is full", and then they do sit.

**The picked line "keep busy by their own kind of work" is kept for a plain "go there" and changed after a job.** Somebody told to cut one tree would otherwise go off to pick berries. (Tried: on their own kind of work 40 people of 40 only picked berries.) Bringing the full heap home is new and not tried: in the trial a feller with a full heap sat for 54 to 64% of the day, and that is the standing still nobody wants.

**What makes them leave the spot for a while. The order stands, and they come back:**

| | Rule | Owner |
| --- | --- | --- |
| Food | Not eaten today (`ate`), and at 15 o'clock nothing to eat in the arms or within 14 cells, or `hunger` 1 or more: home to eat, if there is food; else berries where they are. Whoever was told to "Stay here" on the wolves' bank does not go home for it, and eats what is there | `lead` gives the walk, `life` the meal |
| Water | Once a day, as everybody | `homes` |
| Dark, on a bank that is quiet | Home, by the reckoning `lead` has for squads today (`dusk`, `:444`): `rests` is 1 until 6, and until then `lead` gives them nothing, so nobody walks to and fro. No dry way home: they stay, and see to a fire as below | `lead` |
| **Dark, for the adventurous from level 5 on** | On the way to a place they were sent to, they walk on through the night, and so does the group they lead. Section 5 | `lead` |
| **Dark, where wolves roam** (`threatens`) | They are back over the water by 17, wading if there is no other way: wet for 800 ticks by day, so dry before dark. Only "Stay here", or a job with hearts that needs the dark, keeps them there at night, open or closed. **This needs a reckoning of its own**: `dusk` and `homeward` know no way through water (`shelter` asks `river.dry`, `lead/rules.ts:333`). It is a way that may use the shallows, all but one load laid down first, or the raft when it lies on their side | `lead` |
| A night outside | Sticks from 15 on and their own fire burning by 18:45. **Not for whoever was told to "Stay here" where wolves roam:** they light and feed a fire with what lies there or what they carry, and gather nothing for it. See below. `night/rules.ts:287` cannot do it: it leaves out whoever has a plan of `lead`, whoever is in a squad, and every town with beds. So `lead` gives the sticks and the fire itself, as it gives the way home | `lead` |
| Cold, wet | To the nearest fire or roof, as everybody | `night` |
| Somebody is down | Whoever is nearest and free goes, under command or not | `life` |
| A growl | To the nearest light or roof; without one they light what they have. With nothing to light they stay where they are | `wolves`, new, for everybody |

**What ends it, for good:**

| | Rule | Owner |
| --- | --- | --- |
| "Back to daily routine" | `lead/free` | `lead` |
| **The next morning** | At 6, when `until` has come and no step is left. `until` is the next 6 o'clock that is at least 6 hours off. Every new order sets it anew | `lead` |
| **A job done at home** | The last step was a job, not a plain "go there", and the spot is within 10 cells of `heartOf` their town: they go back to their routine at once | `lead` |
| The two have met | That step is done. When it was the last one, so is the order | `life` |
| Hurt | `health` falls to 4 or less while under it, or they are down. They go home. One line says it. **Two orders do not end at 4:** a fight, which has its own price and may leave them 3 (section 5), and then ends; and "Stay here" on the wolves' bank in the dark, which ends at first light, since the way home through the dark is no safer | `lead` |
| They join a group, or move to another town | | `lead`, `homes` |

- **The next morning** is one constant in `lead`: `const MORNING = 1`. At 0 every `until` is 0, and that is the other answer. "Stay here" in the strip writes 0 for that one person, either way. **Kept, because tried:** forgotten for three days, nobody is hungry or down with it, and the house of a camp of two stands in 40 of 40 valleys when they pick berries there and in 36 when they cut trees. In the middle valley that is half an hour sooner, or three hours later, than with nobody sent; in 4 of the 40 there was no house at all within the three days. Without it, in 23 or in none. From the far bank it stands in 35 of 37 with the switch on, and in none of 37 without.
- **A job done at home** is added. Tried: staying under command until morning, the house was later in all 40 valleys, and the one who had helped sat for 67% of the day. **Away they stay, at home they go on with their day.** So that this is no surprise, home has its own ring on the ground while somebody is picked, and the strip says beforehand which it will be: "then stays there", or "then back to daily routine". "Stay here" makes it the first at home too: they go on cutting.
- **"Stay here" where wolves roam can cost a life, and the button says so.** It has no hearts, since there is no most. It says "Ash can die here at night", and under it what is there for the nights to come: "Fire for two nights", "No wood for a fire", "A roof". Whoever is told to stay there stays.
- **What counts as prepared** is what the rules have already (`range` and `within`, `wolves/rules.ts:199-223`). For every night until somebody comes, one of these:

  | | Enough when |
  | --- | --- |
  | A fire and wood for it | It burns within 7 cells of them from 18 to 6. That is 3 wood or 12 sticks a night, lying within 8 cells of the fire; whoever sleeps within 5 cells feeds it (`night/rules.ts:375-378`) |
  | A roof | Within 3 cells |
  | Company | Four people within 4 cells of each other, awake or asleep, none of them down |
  | A town | A wooden store or beds within 8 cells. A basket is not enough |

  **A weapon is of no use there at night,** by the rules as they are: a spear is for the hunt by day and for the deer. A hide or a pelt only delays the bites. Food matters from the fourth morning on. On the quiet ground round the camp over there (`quiet`, `closed.ts`) nobody is bitten at all.
- **They live on what they have with them.** What they were given to carry, what lies at the spot, and what they have gathered there by their own work or as told: somebody who was told to cut trees has wood for many nights. But no rule may gather wood for the night for them. Today `night` does it: in the dark it breaks sticks, lights a fire and fetches more (`campHere`, `fetchMore`, `night/rules.ts:257-303`), and it ties a torch out of nothing (`:137`). For whoever was told to "Stay here" where wolves roam these are switched off, and a torch needs a stick. **Without that there is hardly a risk** (tried): with today's rule left on nobody of 40 was bitten in one night, and in three nights each was bitten once and nobody fell; with sticks from 15 o'clock on nobody was ever bitten.
- **What happens to somebody unprepared** (tried, 40 valleys, a hardy person): eight bites, and down at 1 in the night, in all 40. Whoever is free at home wades over and fetches them, in 35 of 40 before dawn. So with somebody at home nobody died, and they lie at home with 2 health. With nobody to fetch them, all 40 were alive after one night and dead after three: whoever has been down for more than 6 hours at a dawn, and is not by a fire or under a roof, dies (`life/rules.ts:142-145`). Somebody adventurous falls before 22, and with nobody to fetch them dies in the first night, in all 40; with somebody at home in 5. **Prepared, nobody was bitten,** in one night or in three. With wood for one night only, all fell in the second. With those rules off there is no middle, and hardly any chance in it.
- **While the game is closed** all this goes on by the hour, and exactly the same: `closed.ts` says that an area that threatens is as it is when the game is open, and the design adds nothing to that and takes nothing away. Whoever was not told to stay comes home before dark by themselves, as when it is open. Near home nobody is hurt or dies. A real night of eight hours is a day and a night in the valley. **The first time** anybody is on that bank, `wolves` says it once (`warns`, `wolves/rules.ts:270`): "Wolves live on this side of the river. Whoever is left here at night without a fire or a roof can die, also while the game is closed." That stays, and before the game is closed nothing more is asked.
- **One fault makes the two differ today.** Closed, an adventurous person falls at midnight and is alive at dawn; open, before 22, and is dead. `hunts` reckons 2 health for each of their bites (`wolves/rules.ts:265`), but sends all bites of an hour as one hurt, and the core takes the extra 1 only once for each hurt (`core.ts:517`). It has to send each bite by itself. That is in step 0.
- **Another land:** whoever is told into one has `until` 0. Nobody walks half a day back because it is 6 o'clock.

**How it is shown.** A small flag over the head, on a white disc, in the close view and in the wide one. That is the only sign, but for a question mark in its place when something could not be done. While somebody is picked the area is a thin ring of dashes on the ground, their spot a flag, and their steps small numbers. Nobody else's are shown.

## 2. The finger

### The one new function

```ts
/** What somebody could do with a thing or on a cell, as if they stood there. */
export function choicesAt(w: World, p: Person, on: ThingId | PersonId | Cell, parts: readonly Part[]): Choice[]
interface Choice { say: Say; first?: Say; hearts?: number; whyNot?: Say; told: Told[] } // `first`: "makes an axe first"
```

It asks `offersOf` for a copy of the person on up to six cells beside the target, as the core already does for somebody who is walking. The copy has no plan and no squad, or `placeOf` would still say the old place. It keeps only what belongs to the target: `act.on`, or a new field `Offer.for` where the work is done on the ground beside it (`boar/feed`, `hurdle`, `withies`, `life/carry`). (Tried: half a millisecond.) There is no second list of what can be done. `wolves` looks its people up in the world (`toHand`, `party`, `second`, `wolves/rules.ts:66-84`), so these three have to be given the one who is asked about. What the trial found missing is put right in one place, by **what they would need to get first**:

| The offer says | Then |
| --- | --- |
| Hands full | They lay it into a store or at the spot first |
| Needs an axe or a spear, for the one told or for those who go with them | `offers.hands.arm` gives the steps: out of a store, or made. So the wolf hunt is grey only when there are too few people: "Needs three. Two go with Wren." With three grown people it says "makes three spears first" |
| Needs a torch, for the one told or the one who helps | They tie one there, by day as well |
| Needs goods | Fetched from the nearest store or heap of theirs, or gathered when sticks, a stone or berries |
| Anything else: a master, a second person, not by day | The button is grey, with that reason under it |

Each part owes a reason instead of silence for its own things: deer, boar, den, trunk, heap and fire give an offer with `whyNot` where they give none today.

**Arriving, the offer is asked again** (`lead/ask`). If it cannot be done any more, that step is left out, the next one begins, and a question mark stands in place of the flag until they are picked. The strip then says why. The same when a walk stops short.

### What a finger does

| | Nobody picked | Somebody picked |
| --- | --- | --- |
| **Tap a person** | Picks them: they look up, an outline, the strip at the bottom. Whoever is out with a group picks the group (section 9) | Picks that one instead. The same one again: lets the picking go, and never the order |
| **Tap the ground** | Nothing happens to anybody. The two or three nearest people light up for a moment, and the line says "Tap somebody first" | They go there |
| **Tap a tree, an animal, a thing** | Its name, and what it is good for | They go there. The choices for it stand in the strip as buttons; one press makes it a job |
| **Tap a building, a store, a sign** | Its card: what is in it, who sleeps there, "keep this much" | The same card, with the choices for the one who is picked on it. **Nobody is sent until one is pressed:** a look into the basket must not cost somebody their steps |
| **Tap the other bank** | As the ground | They go, by the way that is open. The strip says "gets wet" when they have to wade, and "back by evening" where wolves roam. **Where wolves roam (`threatens`), from 15 o'clock on, a tap sends nobody.** It opens one choice, "Stay here", with what can happen |
| **Tap a place in another land** | As the ground | They go, and stay until told otherwise |
| **Tap where it is dangerous** | As the ground | Does **not** send them. The choices open as with a hold, so that the price is seen. The boar's ground has a clear edge while somebody is picked: the fresh player walked over it three times without knowing |
| **Hold, 400 ms** | On land: "Build here", which opens the plan at that spot. On a person: picks them, and their card opens. On a thing: its card | A small list opens there: at most four choices, the rest behind "More" |
| **Hold a person** | Their card | "Go along with Ash", "Take Ash along", "Bring them home" when Ash is down. Until the two have met: "Go to Ash". Anybody can take as many along as their level gives, section 9 |
| **Hold empty land** | "Build here" | "Go there", "Light a fire", "Plant a tree", "Build here" |
| **Drag** | Moves the view | The same. A drag never tells anybody anything |
| **Two fingers** | Closer and further | The same |

- **At night,** from dark until 6, a tap on somebody asleep picks them and does not wake them. What they are told is kept as a step, with its flag and number, and the strip says "Goes at first light". It counts as given at 6, so `until` is the 6 o'clock after that, and they do not go back to their routine at the moment they set out. Four things are done at once, whoever has to get up for them: what a button shows to be dangerous and to need the dark, bringing home somebody who is down, whatever lies inside a light that reaches them where they are (feeding the fire, making a torch), and, for the adventurous at level 5, a tap on the ground (section 5).
- **A child** can be picked and looked at, and not told: `isGrown` is asked for everything they could be told, as `world/be` asks it today. The strip says "Fern is a child, and stays near home", and has the card and nothing else. A tap on the ground then sends nobody and lets the picking go. Where a child and somebody grown stand close together, the finger means the grown one.
- **A hold is a short cut and never the only way.** Whatever it opens is in the strip after a tap. The list opens above the finger and lifting it presses nothing. (Tried: the first build of the trial pressed a choice on lifting.) The strip says "Hold on something to choose" until it has been done twice: the fresh player learnt it there, and liked it best.
- **How big a person is to a finger.** At least 44 pixels wide and high, from the feet to over the head, whatever the zoom and however they bend. The nearest wins; before the ground, if the tap is within that square. (Tried: 32 of 100 taps at the feet missed at zoom 1.)
- **The strip** is two rows, 56 pixels each, words above and buttons below: face, name, "Daily routine" or "Under your command" with what they are at, and "Make", "Add a step", "Stay here", "Back to daily routine", each a picture with its words under it; the last two only while under command. The face opens the card. Choices take the place of the buttons while there are any, with "Back to daily routine" at the end. One short remark, like "gets wet", has its place behind the name and never pushes a button. The view slides up when the strip would cover whoever is picked. No button ever moves because a message came.
- **Make** opens one page for whoever is picked, at any time and wherever they are: axe, spear, torch, sack, and then backpack, yoke and bow. It is the Make page of today without what stands somewhere (that is on the plan) and without what is done at a place (that is held). It lists every offer with `make: 'hands'`, so no second list is kept. With what it takes in hand it is made at once, where they stand. What is missing and lies near is fetched first, by the table above, and the button says so; what cannot be had is grey with the reason. Making has no place, so it moves no spot and ends no order: it goes in front of the steps there are, and whoever had their daily routine goes back to it as soon as it is made. For a group it is made by each who has none. They still make an axe or a spear by themselves when a job needs one.
- **Letting go** is "Back to daily routine" in the strip. **The pick "one tap on the sign" is replaced by two taps**, the person and the button. The sign is smaller than any button may be; two people side by side have their signs on top of each other; and it would take back an order without a word. A tap on a sign picks its person.
- **Steps.** "Add a step" is a switch. While it is on, each tap or choice is added, with its number on the ground. It goes off when somebody else is picked, and when the last step is done. (Tried: left on, it spoiled later taps.) With eight, a further one is refused, "That is enough for now", and nothing is lost. With the switch off a new order takes the place of the old ones. A tap on a number takes that step out.
- **Several at once** is a group, picked and told as one: two people, or a leader and theirs. Picking many with a lasso is left out: it does not come for free.
- **Basket and cart are on the plan too.** Today its row has neither (`page/plan.ts:9`), `homes/plan` turns both away (`parts/homes/plan.ts:60`), and they are marked from Make, by hand. With Make as it is above there would be no way left. So both become pieces of the row: basket, shelter, fire, house, store, barrel, cart, sign, road, fence. Their numbers are in `BUILDS` already, both are built from a mark like all the others, and `homes/plan` stops turning them away. It is part of step 2, and has to be there when the marks by hand go.
- **Build mode** opens with the hammer at the bottom right, or by "Build here", at the spot. Nobody has to be picked; whoever is picked stays so. The plan takes over all fingers as it does now, and "Done" or Back returns to the same view. The world goes on or stands as [homes](../parts/homes.md), rule 15, has it. Nobody is put under command by it.
- **The back button** takes away the topmost: list, card, plan, picking.
- `phone.md`, section 3, loses "nothing needs a long press" and gains "whatever a hold opens is also there after a tap".

### Mouse and keys

| | |
| --- | --- |
| Left button, right button, wheel | Tap, hold, zoom. Shift with either adds a step |
| Arrows or WASD | Move the view. A small cross shows in its middle from the first press on |
| Enter; Space | A tap; a hold, at the cross. In a list the arrows go up and down |
| Tab, Shift Tab | The next person in the view |
| 1 to 4 | The choices in the strip |
| T, M, L, B, F, Escape | Add a step, Make, back to daily routine, Build, the next one with a flag, back |

## 3. The view

- **It hangs on nobody.** It moves when it is dragged, or when a button says that it goes somewhere.
- **At the beginning** both people are in it, with a margin for where they are about to walk, at the closest rung that holds both. (Tried: the furthest of three close rungs in five of eight valleys, so the 44 pixels above matter.)
- **Finding somebody.** Whoever is picked stays picked while the view moves. When they are out of it, their face sits at the edge on that side: a tap goes there. In the wide view everybody of theirs is a dot, those with a flag have a flag, and the names are those of towns and leaders. Above the hammer there is one button with a flag, only while anybody is under command: each tap goes to the next of them. No list of people.
- **Something happens elsewhere.** The same face at the edge, with one sign that means "look here": somebody is hurt or down, wolves growl, a step could not be done. At most three, the worst first, and one line of words says what it is. They stay until looked at or over. For another land they sit at the button of the wide view. Nothing ever moves the view by itself.
- **What was done is shown.** A thing that is finished gets a short burst and a line, a hit is a jolt, a miss a puff. The fresh player noticed neither the finished shelter nor the hit.
- **After the game was closed** it opens where it was left: `Save.eye?: [land, cell, zoom]`, for the page alone, like `closedAt`. The account of what happened comes first, and each line of it is a way to the place. Nobody is picked.

## 4. The first ten minutes

**What the two do alone** (tried, 40 valleys, ten days): they pick berries, break sticks, light a fire for the night and sleep by it. Nobody is hungry or hurt. Two thirds of the day they sit. They never meet, and after ten days nothing stands.

**What nobody ever does unasked:** go over to the other one, mark or lay out anything, light a fire that stays, cross water nobody has crossed, start on the boar, the wolves or any place, talk to somebody who waits in the woods, take up a trade for good, move to another town.

**So what is left for the player? Everything that makes a difference.** On the first day the two sit for 42 or 43% of the daylight when nothing is marked, and for 3% with three marks. On the second and third it is about 70% against 4 and 8%. That is why the player does something: two people sit there, and one decision sets them both to work. The trial also says what the player is **not** for. Telling them every handful took three to four times the taps, and no house got further on. So the game must never ask for that, and the lines must not teach it.

**How they know.** Nothing is asked before the valley is seen: "Who to play" goes.

**The gift stays: at the start the player can choose what one of the two is like.** Both begin with a trait from the seed, two different ones. While the gift is there, the strip has a small parcel at the right end of its upper row, whichever of the two is picked. A tap on it opens the three traits, each with what it gives and what it costs, as today: "A gift for Wren". One tap gives it, and the parcel is gone for both. So nobody is asked who they are; the player only decides who gets it, and it can be either. If the other one has that trait already, the two change over, so they still differ, as today (`life/rules.ts:44`). The line speaks of it once, after they have met: "One of them can have a gift from you. Tap Wren or Ash." **Whoever does not use it loses nothing:** it can be given until 6 on day 2, then the parcel goes without a word, and both keep what the seed gave them. Until then no points have been given for a trait. The hours counted so far are set to nothing, and health that was lost stays lost. It is one entry, `life/gift` `{ who, trait }`, taken once and only for the first two.

| Minute | What the player sees and does | What the two do |
| --- | --- | --- |
| **0:00** | The valley from above. Wren and Ash, their names under them, with something easy between them. The line: **"Wren and Ash live here now. Tap one of them to tell them what to do."** Both have a soft ring of light until the first tap | Both have looked round and begun on berries |
| **0:05** | Tap on Wren. Wren stops, looks up and lifts a hand. The strip: "Wren. Daily routine: picking berries." The line: **"Tap the ground beside Ash. Wren goes there."** A mark glows there, and a tap counts for it within 3 cells. A tap on Ash picks Ash, and mark and line change over | Ash goes on |
| **0:10** | The tap. A flag on the ground, a flag over Wren. The first time, the line says what it is: **"The flag means: Wren is under your command."** | Wren walks, and wades or climbs over. 9 to 20 seconds (tried) |
| **0:30** | They meet, with a short burst. That ends the order, both flags go: from now on this is home. **"They stay together now. Where will they sleep? Tap the hammer."** | They stand together for a moment, then berries |
| **0:45** | The hammer. Basket, shelter and fire come first in the row, everything else after them, and nothing is hidden. The best spot for the first piece is offered, green | The world waits or goes on as the plan has it |
| **1:30** | "Done". Both drop what they do and set off | Sticks from the bushes, both of them |
| **2 to 3** | The basket stands, a burst. Now there is time. The line names the nearest thing that can be tried, and a mark at the edge of the view shows where: **"Wood for a house: hold on a tree."** It never says which handful to fetch | Shelter. Water. Berries into the basket |
| **3 to 5** | The first thing no plan does. Hold on a tree with Ash picked: **"Cut it down. Makes an axe first."** Or a deer: "Hunt it. Makes a spear first." Or somebody in the woods: "Talk to them". Or the house, on the plan | Whoever is not told goes on with the marks. The shelter stands at about 4:40 when nobody is taken away from it |
| **5 to 6** | It gets darker. Ash comes home, flag and all | From 15 o'clock on everybody sets out for home in good time |
| **6 to 7** | Night. Both in the shelter that the player put there. With everybody asleep the night takes seconds | Asleep |
| **7 to 10** | The second morning. A flag that was left is gone, and it is said once: "Ash is back to daily routine." An axe, some wood, a house to begin. The line offers one decision nobody else can take: **"What should Ash become?"** | Both at the house, and then each at their trade |

- **The next step of the story** after meeting is the basket and the shelter, not the boar. (Tried: the line sent two people with bare hands to him.) `homes` answers `goal` as `now` until both are marked, but only once the two have met: `now` goes before everything else (`core.ts:878`), and meeting is the goal of `life` (`life/rules.ts:213`). After that the order is as it is. The river counts for anybody of theirs who crosses dry.
- **The first tap can fail in no way.** Until somebody has been picked, a tap anywhere picks the nearest of the two.
- **The line is not a challenge.** Optional challenges that show the way are worked out separately. The two sit beside each other like this: the line is one sentence at the top that names the nearest thing that can be tried; it asks for nothing, counts nothing, and is gone when it has been done or left. Challenges have a place of their own that is opened by whoever wants them, and never lie over the valley. While one is taken up, the line may name its next step in place of its own; with none taken up, nothing is missing. Neither ever tells anybody in the valley what to do.
- **Nobody has to.** Whoever builds with one of them and leaves the other over there can. Every line can be ignored, and none comes twice on one day.
- **The longest quiet stretch by day** was 3.3 to 5.1 minutes in the trial for whoever let them work. That is too long if there is nothing to look at, and right if there is something to try. From minute 2 on the line always knows the nearest thing: a tree for wood, a deer, somebody in the woods, the river, the boar's thicket.
- **A tree or a deer, whichever is nearer.** Hunting as one order works (tried): somebody new got the deer in 40 of 40 valleys, spear and all, in 31 seconds in the middle and 97 at worst. The rough one that got 0 of 3 had walked to where the deer was, and not followed it.
- **After the house** (day 4 or 5) they are idle for 70% of the day again, in the trial, where nobody had a trade and there was no store for wood. The game has the answers and nobody points to them, so the line does, one a day: a trade for each, a wooden store, a third person. People with a trade work while a store has room. **By how much that helps is not measured**, and it is the largest open point of this design. Nobody is given made-up work to look busy.

## 5. Danger

**One rule: nobody walks into danger, in either mode, unless a button was pressed that shows hearts, or says that they can die.** The one exception is whoever fetches somebody who is down: that is asked of nobody. Then it is the player's doing. Otherwise it is the world's, and it is kept small.

`Offer.hurts` exists for this. It becomes a number, `hearts`: **the most the whole job can cost**, drawn as hearts on the button and in the list. For the wolves it is what the part asks already. For the boar it is new, since his price today is one charge.

| | Alone, daily routine | Under command |
| --- | --- | --- |
| **Boar** | Goes round his ground, as now | A plain tap on his ground opens the choices. A way that leads over it goes round (`boar.round`), else stops on the grass (`boar.before`). A job on it has hearts |
| **A fight** | Never | "Fight him", 4 thrusts (`HITS`). The part leads them as `hunts` leads a hunter to a deer: a spear first, then in, stand so that a tree is near, step behind it as he scrapes, thrust while he is dizzy. Whether they step aside in time goes by their level as a hunter, through `pickOf`: 60, 80 and 95 of 100 at the levels 0, 1 and 2 of today, with the skills the odds of the spear, 60 to 95. Where no tree stands right they walk up to him and let him come round |
| **Wolves** | Not on that bank in the dark, as now. At a growl to light or roof | The same: back over the water by 17. Only "Stay here" spends a night there, and it says that they can die: section 1. Smoke and hunt: with hearts, only with enough people, as now |
| **Dark** | Home, a torch, or a fire. As now | Home, by `lead`'s own reckoning (section 1). A plain tap sends nobody through the dark but the adventurous from level 5 on, see below. The one job that needs it, shutting the den, has hearts and waits for the dark by a fire |
| **Cold, wet** | To a fire. As now | The same. They cross water by day only, once out and once back, unless a step says otherwise |
| **Hunger** | Eats at home | Goes home for it, section 1 |
| **Down** | The nearest free person fetches them | The same, and that person may be one with a flag, who comes back to it. No game ends with one person: only their order does |

**What a fight costs.** (Tried, 40 valleys each, health 10.) He is brought down in 40 of 40, within about a minute, a third of it for making the spear. Somebody new loses 1 health in the middle and 4 at worst, somebody experienced none, and 1 at worst. With 7 health or more, rested and not adventurous, it cannot fail: whoever has a spear leaves him dizzy even when he runs into them, so four charges are always four thrusts, and skill only changes what it costs. With 5 health somebody new brings him down in 29 of 40, with 4 in 9, and breaks off in the others.

One charge takes 1 to 3 (`costs`, `boar/rules.ts:73`: 1, one more when worn, one more for the adventurous). `hearts` is the smaller of four charges and what leaves them 3, in whole charges. The part keeps to it: **they break off while he is dizzy or stands, before the charge that would cost more than was shown.** Then they go home. Whoever cannot afford one charge gets the button in grey: "Ash has to get well first." In a fight this price is what counts, and not the 4 at which other orders end: somebody may come out of it with 3, and then the order is over and they go home. Once in each fight a good hunter with a spear close by takes 1 off a charge (`turned`, `boar/rules.ts:118`); the button does not count on it. So a fight with the boar can hurt and cannot kill. Whether it should be so is the third question below. The wolf hunt is as it is now: its button may say "one falls", and whoever falls has the others beside them.

**The adventurous go on through the night.** From level 5 on (`goesFar` in the skills) they do not turn round at dusk while the step they are at is a plain "go there", and they set out at night as well when they are told to; the group they lead goes with them. Whoever sends them can see it beforehand: the strip says "Goes on through the night" when the way will last past dusk, or it is dark already. They tie a torch first when they have a stick. Once they are there they stay until 6, with a fire if they can make one, and do not walk back in the dark (`dusk` is true at every hour of the night, `lead/rules.ts:444`, so it has to leave them alone until then: the `Stand` keeps until 6 that they came by such a walk). Where their way or its end lies on the wolves' bank from 15 on, the tap opens the choice that says what can happen there, as for anybody. The skills know such a walk by a plan of `hands` with `hands/tap` (`pressesOn`, `core.ts:450` there). A tap is a plan of `lead` here, so it is asked like this instead: a `Stand` whose first step has no `act`, and `goesFar`. Four places ask it: `dusk` in `lead`, which then leaves them alone; `keepsUp`, which has to know a `Stand` of one; the choice of who sits up in `night` (`sitters`, `night/rules.ts:358` there), which knows only `pressesOn`; and the core, when it asks for a tap at night whether it waits until 6. `presses`, the same rule for a squad, reads the step in place of the order `go`.

**It can be called off.** A tap on safe ground, or "Back to daily routine", and they leave his ground at once. A charge already under way still counts, and is within the price.

**Whose fault is it?** The player's in two cases: a button with hearts was pressed for a job, or "Stay here" where wolves roam. The line says so without blame: "Ash was hurt fighting the boar, as told." In every other case the game has done something wrong, and it is a failed check: an animal hurt somebody whom nobody had sent into danger. Cold is the exception. It takes 1 an hour from whoever is wet, in the dark and far from a fire (`night/rules.ts:383-389`), one more from the adventurous, and 1 at dawn from whoever slept on bare ground (`homes/rules.ts:123`). Crossing by day only and a fire of their own keep it rare, and the news says why it happened.

**What is lost:** stepping aside with one's own thumb. A good hand could come out unhurt; now a good hunter can. The player chooses who goes, with what, and when to call it off, and watches the rest. This is the second question below.

**The other answer: the player's own finger, with taps and holds only.** It needs no ring. A tap already walks somebody, and the boar scrapes for 2 seconds (`SCRAPE`, 40 ticks) before he runs.

| | |
| --- | --- |
| **How it goes** | "Fight him" fetches a spear and stops on the grass at the edge. From then on a tap on the ground walks them there at once, on his ground too and without opening the choices, for as long as they have this order. He scrapes: tap behind a tree. He runs into it and is dizzy for 4 seconds (`DAZED`, 80 ticks): the strip has one big button, "Strike", and a hold on him offers the same. Four times |
| **Rules** | He counts whoever has this order as somebody who minds him (`ours`), which the first answer needs too. They do not step aside or strike by themselves. Whoever stands on his ground and is told nothing for 5 seconds walks off onto the grass. The button shows what one charge takes, "each time he hits". They still break off in time, or do not: that is the third question, and the same for both |
| **Is there time?** (tried, 40 valleys, taps of a script) | With no tap he hits 40 of 40. With a tap behind the nearest tree up to 1.5 seconds after he begins to scrape, none; two cells to the side, 2; in the last quarter of a second behind a tree, 28. A tap to the side often only makes him give up, and nobody gets to strike (26 of 40): so the line has to say "behind a tree". A thumb, a real phone and a finger that is off were not tried |
| **Which step** | 1c has the order only up to the grass, and not the part that leads the fight. Step 2 gets more: the tap that does not wait, "Strike", a sign over him while he scrapes that is seen on a small screen, and a check by touch |
| **What it costs** | About as much work, more of it on the page. The player has to watch for half a minute with both the boar and the trees in view. It cannot be one step among others, cannot be done in a land that is not looked at, and with several people only the one who is told is moved by hand, while the others go in by themselves as now. A hunter's skill counts for little in it. A few dozen entries in the log for each fight |

Nothing else in the design hangs on which of the two it is.

**News.** Harm to anybody is weight 2. Today a bite on somebody nobody steers is weight 1, and never seen (`wolves/rules.ts:256`).

## 6. What was only ever done by hand

All of it, one row each, with who does it now and how it is told: [acts.md](acts.md). In short:

- **As before, alone:** gathering, cooking, tools, feeding fires, carrying, rescue, torches, eating, sleeping, building what is marked.
- **Only when told:** a fight, the first piece of the boar's fence, the first fire at the wolves' wood, smoke, hunt and closing the den, a trunk over the river, beginning a raft or a bridge, riding over on a raft, talking to somebody who waits, planting, clearing a way, a second town.
- **On the plan:** all that stands somewhere, and lamps as a new piece.
- **Gone:** lifting, putting and laying down as buttons, sneaking as a button, torches as buttons, the yard, whom a child goes with.

## 7. The clock and the cost

- **Near is the land that is looked at.** `near(w)` is `World.looks` and nothing else. The page sends one `world/look` when a game begins, in place of today's `world/be` (`session.ts:102`), after an absence (`core.ts:870` clears it), and when the middle of the view comes into another land.
- **So the view is not in the log, and which land it is over is.** That is needed: near and far may differ in who reaches a store first (foundation, section 1). It is one entry for each change of land, as today when somebody far off was picked. Moving, zooming, picking and opening cards are never in it.
- **Inside one land the view changes nothing.** All of a land runs at 20 ticks a second, seen or not. A check drags the view about for a day and compares checksums.
- **The same log gives the same world**, since each order is one entry, `lead/order`, with the person's number in it, and arriving is decided by the rules at a tick. **An order to a far land:** before the part is asked, the core brings that land and that person up to now, for every entry with a `who`, as it does for `world/be` alone today (`core.ts:841`). It does so while playing and while replaying, at the same tick.
- **The log gets smaller.** 50,000 changes of heading in ten hours by hand, against 4,500 entries by tapping (foundation, section 5).
- **5,000 people.** Only the near land runs by the tick: 500 in the test. Today's cost stays, less one person's offers, asked every tick for the buttons and now only when a finger asks. With 459 people under command: 0.70 ms a tick against 0.52 (tried).
- **The evening.** At the top of an evening hour one tick took 63 ms, over the limit of 16. Near lands close their hour in one go (`core.ts:905`), and `share` helps far ones only. So `lead` looks for the ways home in its own turns, over the first 260 ticks of the hour, a few people at a time. It reckons from when the hour began, so nobody is late, and looks once for each spot and not for each person. That is not measured yet. If `night`'s `homeward` is ever spread as well, `ahead` has to be spread with it, since the first strikes people off the second (`night/rules.ts:442`).
- **A night** still goes by fast when all in that land sleep: `sleeping()` (`page/engine.ts:233`) needs nobody steered. One person awake at a fire far away on the same land would hold it up for everybody. Today whoever sits up with a fire counts as asleep there (`naps`, `:220`, by the slot `night/watch-`). A plan of `lead` that sees to a fire at night gets such a slot, so the night goes by fast for it too. **It goes by slowly again as soon as there is something to do about it:** a wolf growls at anybody of theirs (`offers.wolves.after`), somebody is hurt or down, or the fire of somebody who was told to stay goes out. The face at the edge shows who. Whoever walks through the night by themselves is awake, and then it is slow, as it is today for whoever is steered.

## 8. Old saves and old logs

- **A save with somebody steered opens.** `by` is null and `mask` 0 for everybody. **That person has their daily routine** and finishes the piece of work they were at. The page opens with the view on them and with them picked, and one line says it: "Everybody lives their own life now. Tap somebody to tell them what to do."
- **The rules of `lead` go up twice.** Step 1a only adds fields to `Stand`. Step 2, when nobody is steered any more, turns the old orders into the new ones: not sooner, since `read` goes on writing them until then. The skills have taken version 3, so these are 4 and 5.
- `looks` gets the land they were in.
- **A squad keeps its `Stand`.** `fell`, `forage` and `carry` go on. `go`, `hold` and `act` become `own` at the same spot, until the next morning. `none` stays `none`: a group with no order, each with their daily routine. Only the squad of somebody who may not lead it is dissolved.
- `Person.by` and `Person.mask` stay in the saved form, null and 0, because the order of `KEYS` (`save.ts:21`) must not change.
- **An old log.** A copy is the truth and the tail is what came after, at most three minutes, and only after a crash. It is lived by the new rules, as after every change of rules today. **From step 2 on** `world/be`, `walk`, `go`, `act` and `stop` are read and do nothing, or an old tail would steer somebody again. The same goes for `lead/yes`, `not-yet` and `come` without `who`. So up to three minutes of doing by hand can be lost, once, and nothing else. Older pieces of the log are only a record.
- `scripts/game/old` gets one more save, with somebody steered in the middle of a walk with a squad behind them. The skills add theirs, `save-3.json`.

## 9. Leaders and squads

- **The same finger, the same entry, the same `Stand`.** Tap a leader, their banner in the wide view, or anybody who is out with them, then the ground or a choice. All go. **A group without an order is no group to the finger:** then a tap on Ash picks Ash, and a tap on the leader picks the leader with all of them. The strip says "Wren and 11 others". A leader is told nothing differently, and that is the whole of it.
- **Two people are a group for one order.** Anybody can take one along ("Take Ash along"), and when that order ends the two are on their own again. With the skills anybody can lead up to five by level 5, one more for each level, and the charismatic one to three more; beyond that it takes the profession. The strip of whoever has that has "Take more along" (`lead/raise`).
- The group walks as one, and on arriving each works round the spot. "Hold" in the ranks goes: standing in rows was for waiting.
- **One of them alone.** The strip of a group has "Only Ash" for the one that was tapped. What is told then is for Ash, with a flag of their own. When that order ends, Ash goes back to the group: `Stand.back` says whose it is. (`with` is taken: `call` and `passOn` read it as the leader above this one, `lead/rules.ts:360`, `:379`.) "On their own again" on Ash's card is for good.
- **In the morning** the order ends as for one person, and a leader's group stays a group: `do` is `none`, everybody has their daily routine, and the next order calls them together. With "Stay here" the leader calls them at 6, as today.
- **Somebody is hurt:** the group goes home, as today.
- **Fights:** the leader is told, with the price for each of them, and those with spears within 12 cells join, as now.
- **A leader over leaders** is one order down the line, as now.
- **Deleted** from `lead`: reading an order off a leader's hands, doing beside them what they do, waiting for them to lie down, taking over when the player comes back. Rules 3, 4, 7 and 8 of [lead](../parts/lead.md), and the two dozen questions about `by`.

## 10. What changes

### Types, core and save

| | |
| --- | --- |
| `types.ts` | `PartEntry.who?`, `Effect` `ask` gets `who?`; `Offer.hurts` becomes `hearts`, and `Offer.for?` is new; `WorldEntry` loses `be`, `walk`, `go`, `act`, `stop`. `by`, `mask` marked as only for old saves |
| `core.ts` | **Deleted:** `take`, `letGo`, `steered`, `round`, `walk`, `offCentre`, the five entries, `peopleOf`'s next one when somebody dies. `near` is `looks`. **New:** `choicesAt`; a far land brought up to now for any entry with `who`. The `HEAD` table stays for squads and wolves |
| `save.ts` | `eye?`; the old short code for headings is still read |
| `closed.ts`, `building.ts`, `order.ts` | `order.ts` orders choices instead of buttons under a moving person, and gets much shorter. The other two do not change |
| `offers.ts` | `lead.keepsUp` is `night` alone. `boar.price` gives the most a whole fight costs |

### Parts and page

| | |
| --- | --- |
| `lead` | One person's `Stand`, steps, area, dusk, ends; the acts `lead/ask` and `lead/did`. Entries: `lead/order` `{ who, steps, add }`, `lead/free` `{ who }`, `lead/stay` `{ who, on }`, `lead/join` `{ who, leader }`. `raise`, `part` and `over` stay, `muster` too. **Out in the end:** `lead/come`, `with`, `send`. `yes`, `not-yet`, `no-more` and the question go with the skills, where who may lead no longer hangs on having said yes |
| `work` | Its list can be asked for an area: `within(spot)`. What a steered one carries: out. `work/yard`: out |
| `night` | Gathers nothing and ties no torch out of nothing for whoever was told to "Stay here" where wolves roam (section 1). Leaves the dusk of whoever has an order to `lead`, with the sticks and the fire for a night outside: the exceptions at `night/rules.ts:287`, `:326` and `:331` stay. A fire for a camp in the water looks for a dry cell |
| `life`, `homes` | Meals at the hour for everybody; goals by the camp; buttons that go, by [acts.md](acts.md). `life/gift`, section 4. `homes/plan` takes basket and cart |
| `boar`, `wolves`, `deer` | The fight, the hunt and the growl as in section 5; a reason for bare hands. `wolves`: the bites of an hour one by one (section 1) |
| `river` | A choice at the raft, "Ride over"; whoever has an order does not wait two hours on the other side; `me` is `e.who`; the crossing counts for anybody |
| `family`, `jobs`, `hands`, `traits` | `me` is `e.who`; news weights. Whoever has just been found goes along by `lead/join` and no longer by `lead/come` (`family/rules.ts:134`) |
| `page` | **Deleted:** the ring, the thumb and the finger that walk, `headToward`, `steady.ts`, the squares and "More", the gold marker, "Playing X now", "Back to X", "How to walk", "Who to play". **Changed:** `engine.ts` picks and tells, `frame.ts` draws flags, area, steps and faces at the edge, `Buttons.tsx` is the strip and the list, `tips.ts` is the lines of section 4, `placing.ts` goes with the marks by hand. `BuildMode.tsx` opens at a spot and counts the stores of the nearest town. **Untouched:** `way.ts` (it paints roads), the plan |
| `/catalog` | The flag; the question mark; the parcel; what the button says when somebody can die; the ring of the area and of home; numbers; the face at the edge with its one sign; the lifted hand; the edge of the boar's ground. In the same change that draws them |

### Documents

`README.md` of the game: the whole page that is read aloud is written anew, since it is about being one of them; so are rule 1 ("the player can be anybody" becomes "the player tells anybody") and rule 2, and the sentence that what somebody does most becomes their job. `beginning.md`: "somebody steered" becomes "somebody told", or the plan. `phone.md`: sections 2, 3 and 5. `places.md`: the first ten minutes. `foundation.md`: section 1 rule 2, "Who is steered", section 5. `core.md`: the code again (`docs.mjs`). `testing.md`: the players and the cold goals. Every part's "steered". `lead.md` anew.

### Checks

| | |
| --- | --- |
| New, `command.check.mjs` | The rows of section 11 |
| `lead.check` | Rows about leaving a steered leader go; one alone, a row for each end of an order |
| `laws` | Same log same world with orders; the view dragged about; a far order |
| `page.check`, `buttons.check`, `hand`, `first-days`, `whole`, `tribe`, `press` | Their hands: pick, tap, hold, add a step. `buttons.check` goes with `steady` |
| `deer`, `boar`, `wolves`, `river`, `night`, `homes`, `family`, `jobs`, `work`, `hands` | "Steer them there and press" becomes "tell them", through one helper in `play.mjs` |
| `keep` | The save with somebody steered |
| `check`, `sweep`, `ab` | **Nothing may change.** The homepage and every archived day use none of this |

### The build

Each step leaves a whole game that is played before the next.

| | What | Played after it | Beside |
| --- | --- | --- | --- |
| **0** | The three faults the trials found: berries behind a house, a camp in the water, and the bites of an hour that nobody looks at, which take too little from the adventurous | Valley 15 and valley 30, ten days; one night on the wolves' bank, open and closed | Anything |
| **1a** | `lead`: one person's order, steps, area, dusk, ends; `night` with its hands off whoever stays on the wolves' bank. `who` on entries, and a far land brought up to now for it | The page as it is, one still played, and on the card of the other: "Go there", "Back to daily routine" | 1b |
| **1b** | `choicesAt`, what is needed first, and the reasons each part owes | The buttons of today, as before. The check asks every kind of thing from afar | 1a |
| **1c** | Danger by themselves: the fight, the hunt and the growl; news weights; the crossing | On the card of the one who is not played: "Fight him", "Hunt it". The played one fights by hand as before (`core.ts:539` lets nobody plan for them) | Nothing: it needs 1a and 1b |
| **2** | The page: view, pick, tap, hold, strip, steps, flags, first ten minutes. `near` by `looks`, and a new game begins with `world/look`. Nobody is steered, and the five old entries do nothing. Old saves. Taking somebody along, telling a group, "Only Ash". Make from the strip, the gift, basket and cart on the plan | **The new game, whole**, squads included. The five valleys by touch, two fresh players | Not to be split in two games. View and strip can be two people's work |
| **3** | "Take more along", leaders over leaders; faces at the edge; the flag button; the wide view | Two groups out at once, one hurt out of sight | 4 |
| **4** | Taking out what is dead: `take`, `letGo`, `read`, `beside` and the old fields of `Stand`, `steady`, the buttons. The documents | The same game. The lines that are gone are counted | 3, in other files |

**If the skills land first,** which is likely, this is built on them and gets smaller:

- Their `lead` has no question and no list of leaders, and `Stand` is all that is in its slice. How many go along is by level: 1 at level 1, 5 at level 5, 59 at level 10 (`LEADS`), and 1 to 3 more for the charismatic. Without the profession nobody gets past level 5. Only the charismatic can take it, and only with it are there `lead/raise`, `lead/send` and leaders over leaders. The gift of section 4 can make sure that one of the two is charismatic.
- "Own work" asks `jobs.jobOf`: what the player set, else what the town has given them for now. Whether it was the player's word is `jobs.asked`.
- Hunting goes by levels 1 to 10: a spear hits in 60 to 95 of 100, a bow in 75 to 98. For the boar there is only one step so far: whoever has a spear and hunting at level 5 or more takes 1 off one charge in each fight (`turned`). **Stepping aside by level is nowhere yet, and is built in step 1c.**
- There is no waking draught any more. Whoever is down is carried to a bed or a fire, or fed where they lie.
- "Master" is the profession and level 10. Bow and boat take the profession and level 5 (hunter, fisher); net, well, long house and the stone bridge take level 10. Raft, house and cart anybody makes, roughly.
- `pressesOn` lets the adventurous from level 5 on walk on through the dark after a tap on the ground. **It stays,** and only what it is known by changes, since a tap is a plan of `lead` then: section 5. Its row in the checks is so far only one for squads.
- `jobs/aim` still asks for a steered sender there (`jobs/rules.ts:299`), and loses it here. Their upgrade of old saves runs first, and ours after it.

If this lands first, the skills find the same functions, and only `lead/rules.ts` and its card meet in both. The question in `lead` then stays until they come, since who may lead hangs on it.

## 11. How it is tested

**By numbers**, 40 valleys unless it says otherwise. It fails when:

| | |
| --- | --- |
| Left alone, ten days | Anybody is hungry, hurt, down or dead; the two meet; anything is marked |
| Told only to meet, and three marks | The basket is not there by 13:00 or the shelter by 19:00 of day 1 in 38, the house by dusk of day 4 in 38. Idle by day is over 10% on days 1 and 2. Anybody is dead |
| The first ten minutes as in section 4, with one taken away for a tree | The shelter does not stand by dark in 38 |
| Days 5 to 10, both with a trade, and a wooden store marked | Idle by day is over 50% in the first build, over 30% in the end. Not measured yet: until it passes at 30, section 4 is not finished |
| Meeting | An order for it, or a flag, is left 100 ticks later |
| Sent and forgotten, three days, both banks, camps of two and six | Hunger over 1, a bite, anybody down. With the morning switch: they are not at their routine by 7, or the house is over 4 hours later than with nobody sent in over 4 valleys |
| The same with "Stay here", eight days, on the home bank, and on the wolves' bank with a fire or a roof, and wood and food for all eight | Anybody is down or dead. On the home bank a feller is idle for over 40% of the day while trees and room at home are left |
| "Stay here" on the wolves' bank for one night and for three, closed and open, 40 each | **Prepared** (a fire and 3 wood for each night; a roof; four people): anybody is bitten in more than 2. **With nothing:** fewer than 30 are bitten; or, with nobody to fetch them, fewer than 30 are dead after three nights. Open and closed differ in who is bitten, down or dead, hardy and adventurous. Anybody is home who was told to stay and could stand. The button does not say it |
| Not told to stay, sent to the wolves' bank by day, the game closed at noon and at 16 | Anybody is there in the dark, or was bitten |
| Under command, by day | Work is begun over 10 cells from the spot, or with no dry way from it (valleys 29 and 37 have water inside the ten cells). Over 25% idle in woods with trees left, on the first day |
| On the wolves' bank, with neither "Stay here" nor a job with hearts that needs the dark | Anybody is there after 17:30, or still wet at dark; the same on a day of high water, and for whoever came by raft |
| A step that worked, one that failed on the way, one that failed at the place | The first shows a question mark; one of the others is tried again, or stops the steps after it |
| A step that another part carries out, like building | The flag goes down before the work has ended |
| A job at home | They are not back at their routine within 100 ticks |
| A ninth step | It is taken, or one of the eight is lost |
| Danger, every kind, both modes | Anybody loses health to an animal without an entry that showed hearts or said that they can die, but for whoever was fetching somebody. A fight takes more than the button said, or leaves anybody under health 3 |
| Every kind of thing, asked from 20 cells off with bare hands, full hands, a spear | `choicesAt` gives nothing, or a choice of something else. A choice that was not grey fails on arriving in over 5 of 100, for things that stand still |
| A hunt that was told, 100, at 8 o'clock | Under 90 deer by 16 o'clock, for a beginner |
| "Fight him", 40 each, health 10 | He is brought down in under 38, or a beginner loses over 2 in the middle. With health 5 and 4: anybody is left under 3, or fights on past the price |
| A walk of the adventurous from level 5 on that lasts past dusk, alone and with a group | They turn round, or walk back before 6; or anybody of a lower level, or with another trait, does not turn round |
| The gift | It can be given twice, after 6 on day 2, or to anybody but the first two; the two end up with the same trait; whoever ignores it notices anything |
| Make: axe, spear, torch and sack, with nothing in hand, both modes | One of them is not made though what it takes lies near; or steps that were there are lost |
| An order given at 22 to somebody asleep | They get up before 6, or have not done it by 8. A child can be told anything |
| The view dragged about for a day, and not | The checksums differ |
| 500 people under command, near, a day and an evening | Over the limits of the made-up world: half of the seconds 4 ms, no tick over 16 |
| A save with somebody steered, and an old tail after it | It does not open, somebody is steered afterwards, or anybody or anything is missing |

**By touch at 390 x 844**, with a finger that is off by 8 pixels, valleys 1, 4, 5, 10, 12 and 15. It fails when: the first tap picks nobody; the two have not met within 1 minute; there is no basket and shelter marked by minute 3 with 25 taps or fewer; a tap does something else than what is under the finger in over 3 of 100; a button moves while a finger is on its way, is under 48 pixels, or lies over whoever is picked; from minute 2 to dusk the line names nothing that can be tried for over 60 seconds. The same at 1280 x 800 with the mouse, and once with keys alone.

**Cold**, ten players who know nothing, ten minutes, pictures only. It fails when fewer than nine tap somebody within 20 seconds; fewer than eight send somebody within a minute; fewer than eight say afterwards what the flag means, and that both people are theirs to look after; more than one says that somebody is the main person; fewer than seven use a hold; fewer than eight say what they want to do next; or anybody was hurt and cannot say why.

**What none of it can tell:** whether it is nicer to look on than to walk about oneself. That takes a person and an evening.

## 12. Open questions

1. **Somebody you sent far away and then forgot: should they go home by themselves the next morning?** In the trials with two people the house then got built in 35 of 37 valleys, and in none when they stayed out there. Jobs near home end at once either way, so this is only about people sent away. *Pick: yes.*
2. **Should people fight the boar by themselves once you send them, or do you want to tap them out of his way and tap to strike?** By themselves it worked in all 40 trials, and you decide who goes and when to stop. With taps it is more of a game, but you have to watch closely. *Pick: by themselves.*
3. **May somebody die in a fight with the boar?** In this design they break off in time and are only hurt, although the plan so far was that anyone can die. Left alone where the wolves are, people can die either way. *Pick: only hurt.*

**What each answer changes**

| | Yes, or the pick | The other |
| --- | --- | --- |
| **1. Home the next morning** | `MORNING = 1`. House of a camp of two, one of them sent away: on the home bank in 40 of 40 (picking berries) or 36 (cutting trees), from the far bank in 35 of 37 | `MORNING = 0`: 23, none, and none of 37. (Measured with the nights spent on the far bank, and not with being back by 17.) Nobody is hungry or down with either. A camp of six has its house on day 2 with either. "Stay here" then has nothing left to do, but on the wolves' bank |
| **2. The fight** | Step 1c, as tried | Section 5, "The other answer". Not tried beyond the taps |
| **3. Dying in it** | They break off before the charge that would leave them under 3 | That one rule goes, and the button says "Ash can fall". It is only about whoever is weak, worn out or adventurous: anybody else with 7 health or more has at least 3 left after four charges. Falling is not dying yet: whoever is carried to a fire or a bed within 6 hours lives |

**Unproven:** what they do on the days after the first house, with trades; bringing a full heap home; being back over the water by 17; the fight and the hunt with levels 1 to 10, with several people, or late in the day; whether a fight that one only watches is fun; a night on the wolves' bank with the whole of these rules, wood gathered by their own work among them; the walk through the night as a plan of `lead`; the gift and the Make page in the hands of somebody new; the longest tick in the evening; how long people like to look on; anything on a real phone.

## Pictures of the trial

Rough, and only the valley: the strip and the buttons of the trial had other words and are cut off. There is no picture yet of the strip, the list that a hold opens, the Make page or the parcel. The dashed ring of the area is missing in the second and third.

![Both people in view, nobody picked](../pictures/command/1-first-look.png) ![Sent: a flag over the head, and one on the ground](../pictures/command/2-sent.png) ![Five steps, with their numbers on the ground](../pictures/command/3-steps.png)
