# Jobs

What is common to all parts, and goes first where the two differ, is in [the beginning](../beginning.md).

What somebody is good at. It comes from doing it. Four jobs to begin with: forager, hunter, fisher, builder. Later ones are more rows in the same tables.

## What a player can do afterwards

Keep somebody at the river and see them become a fisher. Put a beginner beside a master and see them learn in half the time. Build a house early, see it come out rough and sleep two, and
later see a good builder make it sound so that it sleeps three. Have one master, and make the few things nobody else in town can. Lose that master, and still have what they made.

## Files

Owns `src/game/parts/jobs/` (`rules.ts`, `table.ts`, `words.ts`, `art.ts`, `paint.ts`, `panel.tsx`, `sheet.tsx`) and `scripts/game/jobs.check.mjs`.
**Reads:** the world, core, the survey. **Offers:**

| | Answer | Plain answer, until this lands |
| --- | --- | --- |
| `level(w, who, job): Level` | 0 beginner, 1 good, 2 master | 1 |
| `jobOf(w, who): Job \| null` | `aim` if there is one, else the job with the most practice, else null. Equal: the first in `JOBS` | null |
| `makes(w, who, kind): Grade \| null` | How a thing of this kind turns out if they finish it. Null: they cannot | `'sound'` |

**Sets:** `Person.practice` and `Person.aim`, and nobody else does. It reads `Person.today`, which the core counts and empties after every part's `dawn`.
**Slice:** `{ beside: Record<PersonId, Partial<Record<Job, number>>>; hands: Record<string, [good: number, all: number]>; self: PersonId[]; top; laid; brewed }`: `top` the masters of each town, `laid` where the places to
fish and hunt are out already, `brewed` the day of a master's last draught. A missing slice reads as empty.

## How somebody gets good

| | Practice | Of full days at it, alone | Beside somebody better |
| --- | --- | --- | --- |
| **Beginner** | 0 to 47 | | |
| **Good** | 48 | 4 | 2 |
| **Master** | 288, at most 384 | About 55 more | About 18 more |

## Rules

1. **Settled once a day, at `dawn`, from the ticks worked today.** Nothing about practice moves at any other moment. For each job with `today[job] > 0`, in the order of `JOBS`:
   - `extra = min(today, beside * 600)`, and twice that for somebody who is good.
   - Beginner: `floor((today + extra + 300) / 600)` points. Good or master: `floor((today + extra + 900) / 1800)`. So a point for each 30 seconds, then for each 90.
   - Then `beside` is emptied, and the result written with one `person` for each who changed.
2. **What counts** is the core's work: ticks spent on an `Act` or a `Plan` with a `trade`, the walk there and back included. Water has no trade: it is everybody's.
3. **Beside somebody better.** At every `hour` the part looks at whoever is at an `act` step with a trade. If somebody within 8.5 cells (`apart2 <= 72`) is at the same trade with a higher
   level, that hour is counted in `beside`. Near and far do this alike. Look people up by trade, not everybody against everybody.
4. **Fading.** At the same dawn every job but the one worked most that day loses 3 points, never below 48. A beginner loses nothing, and nobody loses anything on a day without work. So
   whoever has been good stays good, and a master who leaves the trade is one for about a month more.
5. **Taking up a job.** At dawn, by number: somebody with no `aim` who is not good at anything gets the job the town is most short of, against 3 foragers, 2 hunters, 2 fishers and 3 builders
   in ten, as their `aim`, and is noted in `self`. When they are good at it, an aim they took themselves goes again. An aim from the player stays until the player takes it away.
6. **Entry** `jobs/aim`, `d: { who, job }`, `job` null to take it away. Only for somebody of the town of whoever the player steers, and nobody whom somebody else steers. Anything else gives `[]`. They begin at once with what there is of that sort: work of the town that they were at with empty arms is dropped. Without the next morning's food in the store they get food first, and the card says so.
   **Entry** `jobs/knows`, `d: { who, job, points }`, from `u0` only: practice somebody already has when they come. The water's fisher, the tower's traveller and newcomers get theirs by it. It only adds, to 384 at most.
7. **`helps`,** by the kind's row in `table.ts` and the level in its trade:

| | Beginner | Good | Master |
| --- | --- | --- | --- |
| **Simple** | 100, sound | 120, sound | 140, sound |
| **Middle** | 67, **rough** | 100, sound | 125, sound |
| **Top** | Null | Null | 100, **fine** |

   A kind that is in no row is simple and nobody's trade: 100, and `makes` says `'sound'`.
8. **The grade** is kept by the part that owns the thing, in `n.grade`, when its `done` runs, from `makes(w, who, kind)`. Rough is no danger. It holds less and never falls down or gets worse.
9. **Several people at one thing.** At every `hour` the part counts, for each unfinished act of a middle kind, how many at it are good and how many there are. `makes` looks up that count for
   the same kind within 3.4 cells of whoever finishes. It is sound if a quarter or more were good. With no count, it goes by whoever finishes.
10. **Making a rough thing sound.** Act `jobs/mend` on a thing with `n.grade === 'rough'`, for somebody who is good at its trade: a third of the ticks it took to build, no material. `done`
    asks the owner with an `ask` of `<part>/sound`, `d` the thing, and the owner sets the grade and what goes with it: a house, a raft and a cart. **When** they do this by themselves is one line in the list in
    [work](work.md).
11. **Top work** is offered only to a master, and only a master who is steered begins it: nobody lays a well by themselves. What wears a tool out, and by how much, is in `hands`. Others see the offer with `whyNot`, *"Needs a master builder"* They can bring what it needs. A bow is `make: 'hands'`, the well and the long house are `make: 'spot'`, and one that is begun is a button for whoever stands by it, `jobs/well-on` and `jobs/longhouse-on`. The boat, the net and the draught are buttons where they can be made. What is done stays done when the master leaves,
    and waits for another, who goes on with it from anywhere within reach of the hands. When something stands in the way at the end it waits too.
12. **Closed**: the same. Nobody forgets faster and nobody learns faster.

## What each can make

| | Simple, by hand | Middle: rough, or sound | **Top: only a master.** What it takes, and ticks of work |
| --- | --- | --- | --- |
| **Forager** | Berries | | **The waking draught:** somebody down gets up where they lie, with 3 health. 1 food, 400. One a day from each master |
| **Hunter** | Snares, a hunt | | **The bow:** game a quarter quicker for whoever has it in their hand. 1 wood and 1 hide, 1,600 |
| **Fisher** | A line | Trap | **The boat:** the rower and one other, or the rower and four loads, to the nearest shore over the water. 10 wood and 2 hides, 6,000. **The great net:** 8 food lie beside it every morning. 6 withies, 4,800 |
| **Builder** | Felling, clearing, making something sound | House: sleeps 2 or 3. Raft, cart, hoist, tower roof | **The well,** 6 stone, 4,800. **The long house,** sleeps 8, 28 wood, 12,000. **The stone bridge,** in `river` |

**Not made, because nothing in the game would use it yet:** kept seed (no fields), dried and smoked food (nothing spoils), hide clothes and the winter coat (`night` knows only the pelt), dressing a wound. Each is a row in `table.ts` and an act when
its other half is there.

**The thing belongs to the part that already makes it.** This part only answers for its grade and its speed. A raft stays in `river`, a house in `homes`, a trap in `water`. Those parts ask
`makes`; one that does not ask makes sound things, as now.
**This part makes itself:** the draught, bow, boat, net, well and long house, as `jobs/<name>`.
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

The tool in the hand is the trade. Good: an apron with the sign of the trade. Master: the hat too. A rough house has gaps in the thatch and one prop, a sound one has none; both are drawn by `homes`. On the card: *"A good builder, learning to
fish"*, what they can make, and, once `work` is on, the choice of a trade for them, its price said first. On a keyboard J opens it and a number chooses. The card of a site says how the house turns out as it goes, and the town's who is good at what.
Becoming good is `news` of weight 1, becoming a master 2. When the only master of a trade dies or leaves, 2, with what nobody can make now. All of it goes on `sheet.tsx`: four trades by
three levels, every rough and sound pair, every top thing, with coverage.

## Checks (`jobs.check.mjs`)

| Check, thirty people, 64 days, 40 valleys unless it says | Fails when | The trial had |
| --- | --- | --- |
| Practice | Out of 0 to 384, not whole, or changed at any moment but a dawn | |
| Somebody at one job all day, alone | Not good after 5 days, or a master before 50 or after 70 | |
| Hunters, by most practice, on average | Fewer than 3 | 5.0. Before 0.5 |
| Any of the four with nobody | In more than one town in ten | None in 80 |
| One job | Over 60% of a town | 47% at most. Counted by what somebody is, not by what they did most |
| Rough houses standing on day 64 | Written down only: they build no more than is marked, and nobody gets good at it by that | 530 of 584 in 40 valleys |
| A top thing | Somebody who is not a master starts it, or it moves with no master at it | |
| Two who build all day, one of them a master: the other | Before day 20 or after day 40 | Day 26 |
| The same, and the master dies on day 4 | None within 160 days, or one within 24 | Day 77 |
| The same town near and far, 10 days | Anybody's practice in any job differs by more than 6 | Not run |
| Food and meat in and out | One load missing from the sum | |
| One dawn with 400 people | Over 5 ms | Not run |

**Not good yet:** after 240 days with nobody steering 21 or 22 of thirty are masters of something (**measured**). If that makes a master ordinary in play, let masters fade by 6 a day before
making the way there longer.

## Must not touch

The foundation, other parts' things, traits. The list of what somebody does next is in [work](work.md). No unlocking by day, by size or by building. No number for practice on the screen.
