# Traits

A world begins with nothing: [beginning.md](../beginning.md). What is said there goes before what is said here.

What somebody is like, apart from what they do. Everybody has one of three, for life. It shows on the body, it grows by being used, and it shrinks when it is not.

## What a player can do afterwards

Tell three people apart from across the valley: a feather in the hat, bare arms, a bright sash. Send the one with the feather when it is far. Let the one with bare arms go on after dusk.
Stand the one with the sash beside three others and see the work go quicker. Tap somebody and read what they are like, what it costs and what makes it stronger. What they are good at comes with [jobs](jobs.md). See the mark grow after days of using it.

## Files

Owns `src/game/parts/traits/` (`rules.ts`, `words.ts`, `art.ts`, `paint.ts`, `panel.tsx`, `sheet.tsx`) and `scripts/game/traits.check.mjs`.
**Reads:** the world, core. **Offers:** `traits: { level(w, who): Level }`, 1 to 10. Plain answer 1.
**Sets:** `Person.traitPoints`, and nobody else does. `Person.trait` is set when somebody joins, by the foundation, and never changes. The quicker walk of the adventurous is in the core,
from the same points.
**Offers:** `level`, and `again(w, who)`: do they eat a second meal the next morning. The line of the food counts it. **Slice:** `{ lands: Record<LandId, string>; gone: Record<PersonId, string> }`. Each land has one text with a row for everybody there is something to say about: `hours`, `dusk`, `lift`, `over` (portions left from a second meal) and `told` (the highest level that has been news: 1, 5 or 10).
`gone` holds the rows of whoever has left a land until they are met in another. Records of people were tried first: a slice is copied whole each time it is given back, and that took a third of the time of the world of 5,000. A missing slice reads as empty.

## The three

Each has ten levels, from points between 0 and 100. Nobody ever falls below level 1.

| Level | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| From points | 0 | 6 | 12 | 18 | 24 | 31 | 38 | 45 | 52 | 60 |
| Adventurous: walks at, in 100 | 110 | 111 | 112 | 113 | 115 | 116 | 117 | 118 | 119 | 120 |
| Charismatic: people beside them work at, in 100 | 110 | 111 | 112 | 113 | 115 | 116 | 117 | 118 | 119 | 120 |
| Hardy: works past 19, in ticks | 500 | 575 | 650 | 725 | 800 | 860 | 920 | 980 | 1,040 | 1,100 |

| | Adventurous | Hardy | Charismatic |
| --- | --- | --- | --- |
| At every level | Sets out for far places first | Hunger slows them less: 95, 85, 70, 55 | Can become a leader. One more goes with them, up to level 5 in leading |
| From level 5 | Walks on through the night on a way they were sent on, and so does the squad they lead | One bad night does not leave them worn | Two more |
| At level 10 | | A night outside with no fire costs no health, wet and cold neither | Three more |
| Price | Every hurt takes 1 health more | One extra meal every fourth day | Works at 95 with nobody beside them |

The levels up to 5 and 10 are filled in evenly between what those two give.

## Rules

1. **Once an hour, near and far alike,** the part looks at everybody who is not down and notes three things. *Beside* is within 8.5 cells (`apart2 <= 72`), and both are at an `act` step.
   - **Hours that count today** (`hours`). Adventurous: at an act in another land than their town, or more than 17 cells from its `at`; on a trip that has set out, at any step but `wait` and `sleep`. Hardy: doing something, so any first step but `wait` and `sleep`, walking by hand, or in the ranks of a squad that is under way.
     Charismatic: at an act with somebody beside them.
   - **Hours after dark** (`dusk`), for the hardy: at an act at 20 or later. The hour that is 19 is dusk itself and does not count.
     In a far land only 20 counts, and only from level 5: it thinks an hour at a time, so work there runs over into the next hour, and the hardy grew by half as much again where nobody looked.
   - **`lift`**, which holds until the next hour: 110 to 120 for whoever has a charismatic person beside them, by that person's level. Several do not add up, the best one counts.
     95 for a charismatic person with nobody beside them. Everybody else is left out and reads as 100.
2. **`helps`** answers `lift`, and 100 for a sleep by day: nobody sleeps faster for company.
3. **At `dawn`** the day is added up, once, and `hours` and `dusk` are emptied:

| | Points for the day |
| --- | --- |
| Adventurous | 1, with 1 hour or more that counts |
| Hardy | 1, with 5 hours or more, and 1 more for each hour after dark |
| Charismatic | 1, with 4 hours or more. 3 more for a group they led far from home and brought back whole, and for somebody they found who comes along |

   Whoever crosses to another land around that hour is judged once: `lived` past this dawn means they had it where they came from; a row still written in the land they left is fetched; and if nobody has fetched it by then, the land they left sees to their morning and marks the row with the day, so that it is not had twice. A second meal missed on the way is eaten on arrival.

   At most 3 a day. **A day with none takes 1 away.** Written with `person`, `traitPoints`, kept between 0 and 100. In the hour that follows, once `life` has given everybody the meal of the morning, every hardy person eats once more when `(dayOf(w.t) + the
   number in their id) % 4 === 0`: a second meal, taken as `life` takes one: `fed` first, then 1 load, by `goods`, from the first of `tables(w, p)` that has any of `EDIBLE`. `fed` belongs to `life` and only `life` may set it, so what is over from a second meal is kept in this part's slice, for the next second meal.
4. **Nobody works past dusk but the hardy.** The [work](work.md) part reads `level` for how long. The way home is included, so that they are in at the end of it.
5. **What others ask for.** The `homes` part does not set `worn` for the hardy from level 5 on after one bad night, only after the second in a row. The `night` part takes no health from the hardy
   of level 10 for a night outside, and does not send the adventurous from level 5 on home while they walk where the player sent them. The `lead` part reads the level for how many go along, and walks a squad on through the night to the place it was sent to when an adventurous leader of level 5 leads it. The `jobs` part lets only the charismatic be leaders. Until each of them asks, nothing breaks.
6. **While the game is closed**, all of this goes on as it is, and nothing is said (`seen` in `src/game/closed.ts`), but for whoever is `still`: no points, none lost, no second meal.
7. **Entry** `traits/brought`, `d: { who }`, from `u0` only: a group brought home (`jobs`), or somebody found who came along (`family`). It counts for the charismatic alone, with the next dawn. Nobody else can change a trait or give points.

**In the core already:** the quicker walk and the 1 more by every hurt of the adventurous, and that hunger slows the hardy less.
**Left out here:** seeing new things from farther off. Nothing in the foundation hides anything yet, so there is nothing to see sooner.

## How it shows

- **On the body, always:** a feather, bare arms with broad shoulders, or a sash. Drawn by this part's painter over `drawPerson`, behind anything carried. Each has two sizes.
- **Two sizes:** small up to level 4, large from level 5 on. Three were too alike on somebody 14 pixels tall.
- **At work:** whoever is lifted by a sash nods to them now and then. No ring on the ground and no number.
- **On the card:** three short rows, *Nature*, *But* and *Level goes up*: what they are like and what comes of it, the price, and what makes it grow. *"Hardy, level 5"*. Points are never shown.
- **When level 5 or 10 is reached:** *"Wren is known for going far."* Once for each of the two and each person, and nothing when it falls. The page shows only `news` of weight 2 and more, so in the town of whoever is steered it has weight 2: one a morning, and only on a morning with nothing else to say. The others wait. Where nobody is steered it is only noted and never sent: nobody would see it, and thousands of such lines would push others out of the 200 that are kept. While closed nothing is said, and it waits.
- **From farther off:** the same sign, a few pixels large, on the simple figures of the middle view, and on whoever pulls a cart. It is painted last, so it is left out where a tree, a bush or a thing stands before them; whoever is steered keeps it, because the page makes the trees before them clear. Of a great crowd only those nearest the middle have the small one: 300 by day, 100 by night, and by night nobody whom the close view does not draw in full.
- Everything is on `sheet.tsx`: three traits, the levels 1, 5 and 10, eight ways of facing, carrying and not, with a line of coverage.

## How strong they are (**measured** with the work the town shares out, thirty people, 64 days)

| | Adventurous | Hardy | Charismatic |
| --- | --- | --- | --- |
| Work done by one in a mixed town, the mean of all being 100 | 100 | 100 | 98 |
| A whole town of this one, a mixed town being 100 | 100 | 98 | 100 |
| At level 5 or more after 64 days with nobody steering | 35% | 31% | 50% |
| The same in a town of twelve | 8% | 83% | 81% |
| At level 5 on day, for whoever does each day what it is about | 24 | 24 | 24 |

They come out even, and hurts, asking along and what level 10 gives are not in these numbers. In a town of twelve everybody has work most of the day and far places are seldom needed, so it is
mostly the hardy and the charismatic who grow there; in a town of thirty many have less to do. The hours were tried from 1 to 13 with the same work: the charismatic at 3 are 60% in a town of thirty and at 5 17%,
the hardy at 4 61% and at 8 10%, so 4 and 5 are where about half get there by living and those who go for it always do.

## Checks (`traits.check.mjs`)

| Check, 40 valleys unless it says | Fails when |
| --- | --- |
| Points, 200 days, nobody steering | Below 0, above 100, not whole, or changed at any moment but a dawn |
| `trait` over the same days | It changes once |
| The same town lived near and far, 10 days | Anybody's points differ by more than 4 |
| Thirty people who are all one trait, 64 days | They do over 10% more than a mixed town, or under 90% (92 to 106 in the trial) |
| One trait inside a mixed town | It does under 90% or over 110% of the mean (96 to 107) |
| Somebody kept within 10 cells of home for 60 days, adventurous, starting at 60 points | They are at level 5 or more |
| Somebody working by hand all day, hardy, from 0 | Not level 5 within 26 days, or level 10 before day 36 |
| Two charismatic people beside one worker | The worker is faster than with the better one alone |
| Four hardy people for 32 days | They eat other than 160 meals |
| One second of a near land with 120 people | This part takes over 0.5 ms |
| Somebody shown three people in a picture: who walks fastest, who stands the cold, whom would people follow | Fewer than 15 of 20 right |

## Must not touch

The core's walking and `Person.trait`. No jobs, tools or grades: they are in [jobs](jobs.md). No bars and no number on the screen. No second trait for anybody, no way to buy, teach or change
one. How long people live is not here.
