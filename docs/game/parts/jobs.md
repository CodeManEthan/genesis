# Jobs

What is common to all parts, and goes first where the two differ, is in [the beginning](../beginning.md).

What somebody can do, and what they are. A skill goes from level 1 to 10 and grows by doing it. A profession is set by the player: farmer, hunter, fisher, builder, leader or blacksmith. In the code the farmer is `forager` and the blacksmith `smith`.
A leader and a blacksmith are in `JOBS` and in `TABLE`, but not in `TRADES` and `WANTED`: the town shares out four trades by itself, and only the player makes somebody one of these two.

**Toolmaking** is raised by a finished tool and by nothing else: 3,600 ticks for one of stone, 7,200 for one of iron (`WORTH` in `types.ts`), and 7,200 of one day at most, before `SPEED`. No walk for it counts, and no gathering. A blacksmith at level 5 or more can work at a forge; see [iron](iron.md).

## What a player can do afterwards

Keep somebody at the river and see them fish quicker every few days. Make them a fisher, and see them get better than anybody without the profession can. Put a beginner beside a master and see them learn in half the time. Build a house early, see it come out rough and sleep two, and
later see a builder make it sound so that it sleeps three. Have one master, and make the few things nobody else in town can. Lose that master, and still have what they made. Read what a change of profession costs before pressing it.

## Files

Owns `src/game/parts/jobs/` (`rules.ts`, `table.ts`, `words.ts`, `art.ts`, `paint.ts`, `panel.tsx`, `sheet.tsx`) and `scripts/game/jobs.check.mjs`. Every number that hangs on a level is in `table.ts`, but for what a spear and a bow hit, what a deer hears and what it gives, which are in `deer`.
**Reads:** the world, core, the survey, `offers.life.eats`, `offers.homes.atWork`, `offers.lead.most`. **Offers:**

| | Answer | Plain answer, without this part |
| --- | --- | --- |
| `level(w, who, job): Level` | 1 to 10 | 5 |
| `is(w, who, job)` | Is it their profession: set, and at level 5 or more | true |
| `profession(w, who): Job \| null` | Which one it is | null |
| `jobOf(w, who): Job \| null` | The work they take first: `aim`, else what the town has them do for now, else the trade with the most practice, else null. For whoever hands out work, and never for the screen | null |
| `asked(w, who)` | Did the player set one | false |
| `makes(w, who, kind): Grade \| null` | How a thing of this kind turns out if they finish it. Null: they cannot | `'sound'` |

**Sets:** `Person.practice` and `Person.aim`, and nobody else does. It reads `Person.today`, which the core counts and empties after every part's `dawn`.
**Slice:** `{ beside, hands, now, led, out, back, top, laid }`. A missing slice reads as empty.

| | |
| --- | --- |
| `beside` | Hours today at a trade beside somebody better, by land, person and trade |
| `hands` | How many of its trade were at a piece of work, and how many in all |
| `now` | Who does what for now, one text for everybody: `"8 0,9 3"` is p8 at farming and p9 at building, by their place in `TRADES` |
| `led`, `out`, `back` | Hours today with somebody along; who was far from home with somebody; who has brought a group home today |
| `top` | The masters of each town |
| `laid` | The lands whose places to fish and hunt are out already |

## The ten levels

Practice is in whole points, and the points a level begins at never change. The days are full days at it, alone; beside somebody better it takes half as long.

| Level | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| From points | 0 | 6 | 16 | 30 | 48 | 100 | 170 | 260 | 365 | 480 |
| Days, about | | 1/2 | 1 | 2 1/2 | 4 | 8 | 14 | 22 | 30 | 40 |

**Without the profession** practice stops at 48 points: anybody gets to level 5 in anything. **With it** it goes on to 480, and never past that. Level 10 is a master.

| What a level gives | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Pace at simple work | 100 | 105 | 110 | 115 | 120 | 124 | 128 | 132 | 136 | 140 |
| Pace at building | 67 | 75 | 83 | 91 | 100 | 105 | 110 | 115 | 120 | 125 |
| A spear hits, in 100 ([deer](deer.md)) | 60 | 65 | 70 | 75 | 80 | 83 | 86 | 89 | 92 | 95 |
| A bow hits, in 100 | 75 | 79 | 83 | 87 | 90 | 92 | 94 | 95 | 97 | 98 |
| A deer hears them from, in cells | 11.5 | 11.3 | 11 | 10.8 | 10.6 | 10.3 | 10 | 9.7 | 9.4 | 9.1 |
| Meat of one deer | 2 | 2 | 2 | 2 | 3 | 3 | 3 | 3 | 3 | 4 |
| Can go with a leader ([lead](lead.md)) | 1 | 2 | 3 | 4 | 5 | 8 | 14 | 24 | 40 | 59 |

What only some can make goes at a pace of 100. Against the boar somebody at level 5 in hunting turns one charge aside; in the hunt for the wolves they save one health, and at level 10 two.

## Rules

1. **Settled once a day, at `dawn`, from the ticks worked today.** For each skill with something to count, in the order of `JOBS`: `floor((ticks + extra) * SPEED / 100 / 600 + 1/2)` points, so one for each 600 ticks at every level. `extra = min(ticks, beside * 600)`.
   `SPEED` in `table.ts` is the one number for how fast all of it goes, in hundredths; it is 100. Then `beside` is emptied, and the result written with one `person` for each who changed. Nobody loses anything on a day without work.
2. **What counts** is the core's work: ticks spent on an `Act` or a `Plan` with a `trade`, the walk there and back included. Water has no trade: it is everybody's.
   **An act can carry `worth`,** ticks of practice for what is over quickly. They are counted when it is finished, for whoever finishes it, in place of the ticks it took: a tree felled 400, a tree planted 300, a throw at a deer 2,400, whether it hits or not. What came to nothing teaches nothing: no throw at a deer that has gone.
3. **Beside somebody better.** At every `hour` the part looks at whoever is at an `act` step with a trade. If somebody within 8.5 cells (`apart2 <= 72`) is at the same trade with a higher
   level, that hour is counted in `beside`. Near and far do this alike. Look people up by trade, not everybody against everybody.
4. **Leading is learned by leading.** At every `hour`, for each squad that is not in camp and whose head is on their feet: if anybody of it, or of a squad directly behind it, walks or works, the head has an hour of work at leading. A group that was more than 17 cells from home and comes back counts 2,400 ticks more, once a day.
   All of them must be within those 17 cells again, in that land, up and alive; if one goes down or dies on the way, it counts for nothing, also when they are up again before they are home. For a head who is charismatic it is told to `traits` as well (`traits/brought`).
5. **The profession.** `aim` is what the player set, and nobody else ever sets it. Below level 5 it is a wish: *"Builder from level 5 on. Building 3 now"*. From level 5 on they are it at once, with an apron, and go on learning.
   - **To take it up:** a wish can be changed as often as one likes, at no price. Whoever has a profession needs level 5 in the next one first: *"Needs level 5 in building"*. A leader has to be charismatic: *"Needs somebody charismatic"*.
   - **To give it up:** the old skill drops to level 5, 48 points, at once. It is said on the button before the press: *"Hunting drops from 8 to 5"*. "No profession" costs the same.
   - Children have none and begin with nothing.
6. **Entry** `jobs/aim`, `d: { who, job }`, `job` null to take it away. Only for somebody grown, of the town of whoever the player steers, that one included, and nobody whom somebody else steers. Anything else gives `[]`. They begin at once with what there is of that sort: work of the town that they were at with empty arms is dropped.
   **Entry** `jobs/knows`, `d: { who, job, points }`, from `u0` only: practice somebody already has when they come. Whoever is found on the map gets 48 in their trade by it, and no profession. It only adds, up to 48, or 480 in what the player has set.
7. **Who does what for now.** The town shares out its work among those for whom the player has set nothing. At dawn, by number, whoever is grown and is not in `now` yet gets the trade they are at level 5 in, the one with the most points; else the one the town is most short of, against 3 farmers, 2 hunters, 2 fishers and 3 builders in ten. Leaders are never wanted and are left out of the count.
   It stays until the player sets something. It is no profession: the screen never shows it as what somebody is, and nobody is told of it.
8. **When there is no work of their kind** they do what is needed, and the card says why: *"Nothing to build"*, *"Nothing to fish"*, *"Nothing to hunt"*, *"Nobody is with them yet"*, *"Getting food for the morning first"*, *"Wood must be brought first"*. The reason is looked up when the card is open and kept nowhere.
9. **`helps`** is the pace of the table above, by the kind's row in `table.ts` and the level in its trade. A bow in the hand or at the belt makes a hunter's work a quarter quicker. A kind that is in no row is simple and nobody's trade: 100, and `makes` says `'sound'`.
10. **The grade** is kept by the part that owns the thing, in `n.grade`, when its `done` runs, from `makes(w, who, kind)`. What is simple is always sound. What is middle is sound from somebody whose profession it is and rough from anybody else, however good they are. Rough is no danger. It holds less and never falls down or gets worse.
11. **Several people at one thing.** At every `hour` the part counts, for each unfinished act of a middle kind, how many at it have the profession and how many there are. `makes` looks up that count for
    the same kind within 3.4 cells of whoever finishes. It is sound if a quarter or more had it. With no count, it goes by whoever finishes.
12. **Making a rough thing sound.** Act `jobs/mend` on a thing with `n.grade === 'rough'`, for a builder by profession: a third of the ticks it took to build, no material. `done`
    asks the owner with an `ask` of `<part>/sound`, `d` the thing, and the owner sets the grade and what goes with it: a house, a raft and a cart. **When** they do this by themselves is one line in the list in
    [work](work.md).
13. **What only some can make** takes the profession and a level, 5 or 10, and only whoever has both and is steered begins it: nobody lays a well by themselves. What wears a tool out, and by how much, is in `hands`. Others see the offer with `whyNot`, *"Needs a hunter"*, *"Needs level 5 in hunting"* for whoever wants to be one, *"Needs a master builder"*. They can bring what it needs. A bow is `make: 'hands'`, the well and the long house are `make: 'spot'`, and one that is begun is a button for whoever stands by it, `jobs/well-on` and `jobs/longhouse-on`. The boat and the net are buttons where they can be made. What is done stays done when they leave,
    and waits for another, who goes on with it from anywhere within reach of the hands. When something stands in the way at the end it waits too.
14. **Closed**: the same. Nobody learns faster.
15. **A save from before the ten levels** is brought over by `upgrade`, once:
    - The job the player had set, if they were good at it, else the one they were best at from 48 points on, is their profession. Its points from 48 to 288 are spread over 48 to 480, so whoever was a master is one. In every other trade nobody keeps more than 48.
    - A job set by the player that they were not good at yet stays a wish, if they were good at nothing. One they had taken up by themselves is what they do for now.
    - Whoever could lead has 48 points in leading. The charismatic among them who were good at nothing else are leaders, with 100 points, which is level 6.

## What each can make

| | Simple, by hand | Middle: rough, or sound | **Only with the profession.** What it takes, and ticks of work |
| --- | --- | --- | --- |
| **Farmer** | Berries, planting a tree | | |
| **Hunter** | Snares, a hunt | | **The bow,** level 5: game a quarter quicker for whoever has it in their hand, and anybody can use it. 1 wood and 1 hide, 1,600 |
| **Fisher** | A line | Trap | **The boat,** level 5: the rower and one other, or the rower and four loads, to the nearest shore over the water. 10 wood and 2 hides, 6,000. **The great net,** level 10: 8 fish lie beside it every morning. 6 withies, 4,800 |
| **Builder** | Felling, clearing, making something sound | House: sleeps 2 or 3. Raft, cart, hoist, tower roof | All at level 10. **The well,** 6 stone, 4,800. **The long house,** sleeps 8, 28 wood, 12,000. **The stone bridge,** in `river` |
| **Leader** | | | Nothing: from level 6 on many go with them |

**Not made, because nothing in the game would use it yet:** kept seed (no fields), dried and smoked food (nothing spoils), hide clothes and the winter coat (`night` knows only the pelt), dressing a wound. Each is a row in `table.ts` and an act when
its other half is there.

**The thing belongs to the part that already makes it.** This part only answers for its grade and its speed. A raft stays in `river`, a house in `homes`, a trap in `water`. Those parts ask
`makes`; one that does not ask makes sound things, as now.
**This part makes itself:** bow, boat, net, well and long house, as `jobs/<name>`.
**None of the places needs a master.** Every way to them stays open to anybody. The stone bridge asks for one, and it is only the best of three ways over.

## Places to hunt and fish

Laid once in each land by the first `tick` or `hour` after there is a town, so that what the game begins with keeps its numbers: `stand`, a `jobs/reach` with `n: { left: 6, taken: 0 }`, in loads, a `jobs/run` with `n: { left: 12, taken: 0 }`, `left` in portions of `FEEDS`, so that both hold as many meals:

| Kind | Where | Holds | The act |
| --- | --- | --- | --- |
| `jobs/reach` | Open cells with water right beside them, nearest home first, 7 cells apart, up to 14 | 6 loads, **2 back every dawn** | `jobs/line`, 2,200 ticks a load, 2 food at most. One oil for every fourth load |
| `jobs/run` | `w` cells at least 11.4 cells from home and from the meadow, 13 apart, up to 5 | 12 portions, which are 4 loads of meat, **4 back every dawn** | `jobs/snare`, 3,000 ticks a load, 2 meat at most, 3 portions each, and 1 hide with every second load `taken` there |

**A place with game now fills up like a place with fish.** In the first trial it held 4 and got one back in three days, and nobody stayed a hunter: there was not enough to learn on.
The trials counted game as food, 2,000 ticks a load. A load of meat is one and a half of those, so the work for a meal is the same as it was. Hides come a third slower for the time spent, which was not tried.

## How it shows

The tool in the hand is the trade. A profession, from level 5 on: an apron with its sign. Master: the hat too. Somebody at level 5 with none set wears neither, and the levels between are seen on nobody. A rough house has gaps in the thatch and one prop, a sound one has none; both are drawn by `homes`.

**On the card,** in short rows: *Profession*, "Builder, level 7", "Hunter from level 5 on. Hunting 3 now" or "None yet"; *Now*, the reason of rule 8; *Can do*, what comes with it; *Skills*, every other one above level 1. Below them one button, "Choose profession" or "Change profession", which opens the five and "No profession": each says what it is for, or why it cannot be, and what it costs. On a keyboard J opens it and a number chooses.
The card of a site says how the house turns out as it goes, and the town's who has which profession and at what level.

**News.** Whoever becomes what the player wished for, 2; whoever comes to level 5 with nothing of the kind set, 1; a master, 2. More than three of a town on one morning are one line. When the only master of a trade dies or leaves, 2, with what nobody can make now.
All of it goes on `sheet.tsx`: five professions, with none, from level 5 and as a master, every rough and sound pair, every thing that takes a profession, with coverage.

## Checks (`jobs.check.mjs`)

| Check | Fails when |
| --- | --- |
| Practice | Out of 0 to 480, over 48 without the profession, not whole, or changed at any moment but a dawn, a change of profession or `jobs/knows` |
| Somebody at one trade all day, alone, with the profession | Not at level 5 after 5 days, or a master before day 35 or after day 50 |
| The same without it | Over level 5, ever |
| A day without work, or at other work | Any skill is lower than before |
| Two who build all day, one of them a master | The other does not learn twice as fast |
| Changing | Somebody becomes what they are not at level 5 in, or a leader who is not charismatic; the old skill is not at 5 at once; a wish costs anything; the button does not say the price |
| What the town gives out | It sets an `aim`, counts a leader, changes for somebody who has something, or stands on a card |
| Any of the four trades with nobody at it, thirty people, 64 days, 40 valleys | In more than one town in ten |
| Rough houses standing on day 64, a house marked while beds are missing, with a builder in town | More than 1 in 10 |
| What only some can make | Somebody without the profession or below the level starts it, or it moves with nobody of them at it |
| Leading | An hour alone counts, a group that lost somebody counts as brought home, or one counts twice a day |
| The same town near and far, 10 days | Anybody's practice in any skill differs by more than 6 |
| Food and meat in and out | One load missing from the sum |
| A save from before | Somebody who was a master is none, somebody has over 48 without a profession, or it does not open whole |
| One dawn with 400 people | Over 5 ms |

## Must not touch

The foundation, other parts' things, traits. The list of what somebody does next is in [work](work.md). No unlocking by day, by size or by building. Levels are shown, points never.
