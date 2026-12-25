# The boar

A world begins with nothing: [beginning.md](../beginning.md). What is said there goes before what is said here.

Wave 2. The one early problem on the home side of the water. He stands in the best berries near home, and he never comes after anybody.

## What a player can do afterwards

See more red berries than anywhere else near home, torn ground, and a boar getting up. Throw him food at one edge and pick at the other. Set nine
hurdles and leave him his half. Or take a spear, step behind a tree while he scrapes, and go in while he stands dazed. Wear the hide.

## Files

Owns `src/game/parts/boar/` (`rules.ts`, `words.ts`, `art.ts`, `paint.ts`, `panel.tsx`, `sheet.tsx`) and `scripts/game/boar.check.mjs`.
**Reads:** the world, core, the survey's `thicket`, `home` and `trees`; `World.squads`, `offers.work.lacks`, `offers.food.fields`, `offers.jobs.level`. **Offers:** `minds(w, land, c)`: he is alive and `c` is his ground by rule 1.
**Slice:** `{ [land]: { state: 0 | 1 | 2; dug: 0 | 1; seen: 0 | 1 } }`: 0 he is there, 1 fenced, 2 dead or gone; whether he ever dug in a field; whether it has been said that he is there. A missing slice reads as `{}`. The first tick, hour or dawn that is lived in a land writes it and makes the boar and the bushes, and not the part's `land`: who and what a game begins with keep the numbers they had without this part. A land without a `thicket` has no boar and no offers.

## Where things are

Let `T` be `thicket`. `d` is the one of the four straight directions that leads best from `T` to `home`: along u if the difference in u is at least that in v, else along v. `p` is the other axis, its positive direction.

- **The line** is the nine cells `T + t * p`, `t` from -4 to 4. **His lair** is by `T - 2 * d`, his ground's nearest cell to it in the far half that a beast can stand on, on the same bank and with no tree if there is one.
- **The near half** is every cell with a positive part along `d` seen from `T`. The rest is **the far half**.

| Kind | Where | What it is |
| --- | --- | --- |
| `boar/boar` | The lair | `n: { is, from, to, t0, t1, way, hits, near, spared, struck }`; `is` is `stand`, `round`, `scrape`, `charge`, `dazed`, `walk`, `eat`, `back`, `run` or `down`; `way` is the cells he goes over, `struck` who has thrust since he was last dazed, `near` and `spared` are in rule 4, `who` is whom he is after, `left` whom he lets be |
| `boar/bush` | Near half: `T + 2d - 2p`, `T + 2d`, `T + 2d + 2p`. Far half: `T - 2d - 2p`, `T - 4d`, `T - 2d + 2p`. Each moved as the lair is, and none beside another | `n: { left: 4 }`, pickings on it |
| `boar/hurdle` | A cell of the line | `shut`: that cell; `n: { flat }`, 1 when the line runs across the screen |
| `boar/hide` | Where he fell, or where somebody changed | `n: { what }`, `hide` or what was taken off for it. To be put on |
| `boar/hole` | In a field | `n: { field }` |

## Acts

Those marked own are `own: 1`. The number after it is the offer's `rank`. Picking is `trade: 'forager'`, the hurdle `'builder'`, striking and shooting `'hunter'`; the rest is nobody's.

| Act | Offered when | `on` | Ticks | Cost | Result |
| --- | --- | --- | --- | --- | --- |
| `boar/pick`, own, 3 | Within 1.4 cells (2 squared) of a bush with `left` over 0, room for 1 load | The bush | 600 | | `left` one less, 2 food in the arms; what does not fit lies at their feet as a `hands/heap` |
| `boar/withies`, own, 7 | On his ground or within 2 cells of it, room for 1 | Own cell | 60 | | 1 withies in the arms |
| `boar/hurdle`, 2 | Within 2.4 cells of the next open cell of the line (rule 2), 1 wood in the arms | That cell | 266 | 1 wood | The hurdle |
| `boar/feed`, own, 2 | A load of food or meat in the arms, grown, and his ground within 3 cells or `T` within 5.6 | The cell it goes to: the nearest of his ground, or their own. From his ground it is refused, `boar/from-the-grass` | 20 | 1 food or 1 meat | A `hands/heap` there, for rule 8 |
| `boar/strike`, own, 1 | He is `dazed`, within 2.4 cells, `hand` is `spear` | The boar | 40 | | `hits` and 1, if he is still dazed. One for each person each time |
| `boar/shoot`, own, 1 | `state` under 2, within 6 cells of him, `hand` is `bow` | The boar | 120 | | `hits` and 1 |
| `boar/wear`, own, 3 | Within 2.4 cells of the hide | The hide | 40 | | `wear: 'hide'`, the hide `gone`. What was worn before is left there as a thing |
| `boar/fill`, 3 | Within 2.4 cells of a hole | The hole | 60 | | `gone` |

`boar/hurdle` without wood in the arms is offered with `whyNot: hands/needs`, and with `boar/in-the-way` while anybody stands on that cell. With wood in the arms and within 12 cells it says `boar/at-the-ring` until they are close enough. Picking and striking with full arms, `hands/full`, and striking without a spear or a bow with them, or before he is dazed, have their reasons too. In the dark, picking and the hurdle have rank 6, after a light and a bed; whatever cannot be done has 9. Children pick, cut withies and fill holes in. Its `ready` is false while whoever finishes it has no wood, or while anybody stands on that cell; the work is kept. Every `done` looks again.

## Rules

1. **His ground** is every cell with `apart2` to `T` of 20 or less. It is torn up and looks it. A cell in the near half stops being his when a hurdle stands on the line at the same `t`. When the fence is closed only the far half is his.
2. **The fence** goes from the ends to the middle: the next cell is the one with the largest `t` without its sign that has no hurdle, the positive one first. Where water leaves nowhere safe to set that one from, the next that has such a place comes first. The two outermost are set from grass, and every later one can be set from behind the last. A cell of the line that is not open counts as done. All nine: `state` 1, `deed` 1 for whoever set the last, news of weight 2, `boar/fenced`. Nine wood and just under 2,400 ticks. No health.
3. **He notices**, near only. While he stands, once a second: whoever is within 5.6 cells (32 squared) he turns to face. He scrapes at the nearest (then the lowest number) who is on his ground and either within 3 cells of him or doing an act of this part there. Not at anybody who is on a `go` that ends off his ground and is not one of rule 7: they are passing. Nor at somebody nobody steers who is there for something else than this part's acts, unless they follow whoever is being controlled: other parts send them, and not all ask `minds`. Grass is always safe, also while he runs.
4. **The charge.** First he looks whether his line would reach them. If a tree or a hurdle is in the way he goes round, 8 ticks a cell, to the nearest cell of his ground within 3 cells of them from which it does, and stays with whom he set out for. Where there is no such cell he lets them be, and the button names no price. Then 40 ticks of scraping, in which there is time to step behind a tree. If that person is then no longer as rule 3 says, he stops. Else he runs in a straight line from his cell through the cell they stand on now, 4 ticks a cell, and the line does not bend. It ends at the edge of his ground. Whoever he has run into and who stays on that cell and does nothing he lets be, until somebody thrusts at him, and he runs past them when he is after another: one press costs one charge. As he sets off, the numbers of everybody within 12 cells are written in `near`, and only they are looked at while he runs. The line: with `m` the larger of the two differences, the cells `from + trunc(k * difference / m)`, `k` from 1, until 8.5 cells (72 squared) from the start.
   - Somebody within 1 cell of him as he passes: `hurt` 1, or 2 if they are `worn`. He stops there. If they hold a spear he is `dazed` for 80 ticks, else he stands for 20.
   - A standing tree's cell, a hurdle or a shut cell: he stops before it and is `dazed` for 80 ticks, which is said (`boar/stunned`) to whoever is being controlled. A thrust takes 40 and may be begun until the end of it: then he stays dazed until it is done, 120 ticks more at most.
   - Nothing: he stands for 20 ticks.
   Then he goes back to the lair, 8 ticks a cell, and can be made to scrape again on the way.
   **A good hunter** takes 1 off the price: the first time he would hurt anybody while somebody with a spear and `offers.jobs.level(w, who, 'hunter')` of 5 or more is within 8 cells (nobody while `w.rules.jobs` is 0), it is 1 less, and `spared` is 1. Once in all.
   **A bow** takes all of it off. Only a hunter by profession makes one, and anybody can hold it. While somebody with a bow is within 6 cells he neither scrapes nor charges. He backs off to the lair and stands, and `boar/shoot` hits him there.
5. **Four hits end it:** he lies there for 80 ticks and is `gone`; a `hands/heap` of 4 meat, which is six meals, with the town of whoever struck last; the hide; `state` 2; `deed` 2 for whoever struck last and 1 for everybody else with a spear or a bow within 8 cells; news of weight 3, `boar/dead`.
6. **Driven off.** With 2 hits or more, a torch in somebody's hand within 3 cells of him, while he stands, eats or walks, ends it too: he runs, `state` 2, `deed` 1, news `boar/gone`. No meat and no hide.
7. **Others who come along.** Everybody unsteered in the squad that whoever is being controlled leads (`World.squads`), grown, with a spear, within 12 cells of him and with health over 4: near, every 20 ticks while he is dazed, a plan to the nearest open cell beside him and `boar/strike`.
8. **Feeding him.** A `hands/heap` with food or meat within 5.6 cells (32 squared) of `T`, on his side of a fence: he walks to it, so he can be fed from the grass, and eats 1 load of it every 800 ticks. While he eats he scrapes only at somebody within 2 cells of him. It works every time and ends nothing. As long as he goes to it or eats, whoever is within 10 cells of `T` and by no bush has `boar/pick` with the entry `boar/go-pick`: in by a way that keeps 2 cells from him, 600 ticks of picking, and out again to where they stood, or to the edge if they stood on his ground. It takes the bush that costs least and is nearest, and reckons the walks both ways into the price: if he will be done before, the button says what that costs. Feeding has rank 9 meanwhile, and so has picking up what he is eating.
9. **Berries.** At each dawn each bush has `left` one more, up to 4, if `pickOf(seed, 'boar/bush', <land and which of the six>, day, 4)` is 0. Once he is dead or gone, all six are free. Fenced, the three in the near half are. A picking brings two loads in the time the woods take for a third of one, while there are any: six full bushes are 48 loads, and after that about 3 a day grow back.
10. **Fields.** At a dawn while `state` is 0 and no hole stands in this land: for the first field, by number, within 11.3 cells (128 squared) of `T` with no `away/fence` within 3 cells of its middle, if `pickOf(seed, 'boar', land, day, 4)` is 0: a hole at its middle, `dug` 1, news of weight 1. One hole at a time, so at most one while the game is closed. Closed, none near home.
    **Fences of a town** (`homes/fence`). He walks and runs through no gate and no fence, and does through a gap. He does not set out for food behind one, and digs in no field that he cannot get to.
11. **Unsteered people** never go to him by themselves. Tasks: once one hurdle stands and there is wood in the store of a town on that bank, `boar/fence-<land>`, 1 hand, rank 5, `trade: 'builder'` (store, take 1 wood, go behind the last hurdle on the near side or onto the grass, set the next). `boar/pick-<bush>`, 1 hand, rank 5, `trade: 'forager'`, when `lacks` names food and the bush is not on his ground (go, pick, store, put). `boar/fill-<hole>`, 1 hand, rank 5.
12. **Far:** he stands in his lair and hurts nobody. Work on the fence and picking go on. **Closed:** the same, and he digs in no field where nothing threatens: `harms` in `src/game/closed.ts`. Berries grow always.
13. **Alone**, somebody can do any of it. The steered way is a step behind a tree while he scrapes: a careful player alone can come out unhurt.
14. **He never** leaves his ground but for a heap beside it. The hole in a field is there in the morning, and nobody sees him go. He never comes within 8.5 cells of the home fire, and does not come back.
15. **The story's step.** While `state` is 0 in `l0_0`, `goal` answers `boar/berries` and the place `thicket`; after that null. Close by it says what the grass and the torn ground are (`boar/edge`, `boar/on-his`), and that the fence goes on once it is begun (`boar/begun`, before the next place of the story). While he eats it says that his berries can be picked now (`boar/eating`). **What was reached is not asked for again:** once he has been seen (`seen`) nobody is sent to see him, and once berries of his were picked (`got`) the ways to get at them are not told again. Each of them says what can be done. **Sent to a bush** from outside, somebody stops on the grass as near to it as can be (`offers.boar.before`). What may cost health there carries `hurts`, so it is never the first button while anything harmless is offered. `STORY` says whose turn it is, and nothing waits for it.
16. **His card.** A tap on him says what he is at and lists every way of dealing with him beside its price, leaving him be first. Its button goes to the nearest grass by his ground; the page's own, which would walk up to him, is hidden there. A button for work on his ground says what a charge costs whoever would press it. The thrust says what staying there costs afterwards. No price is named while there is enough before him for all of that work at their pace, and he neither is nor comes by within 2 cells; when there is not enough, the button says so.

## Art

**Used, `src/art-beasts.ts`:** `drawBoar` in all its poses, `drawBerryBush`, `drawHurdle` in five steps, `drawTornGround`. `src/art.ts`: `buildDeer`, two of them by the far bushes at dusk once he is gone. `src/art-people.ts`: `drawPerson` with `act: 'gather'` for picking, `'hammer'` for a hurdle, `'dig'` for a hole, `'hurt'` for 20 ticks after a hit, `spear: 'level'` for a thrust, `worn: 'hide'`.
**New, `boar/art.ts`:** his ground, cell by cell, with thrown turf along its edge so that it can be seen where it ends, and grown over once it is free; the line he will run along, on the ground while he scrapes; a hole in a field; a hide or a pelt lying; a bow, drawn.
With wood in the arms the whole rest of the line shows faintly, the next hurdle less so, and a ring marks where to stand for it. He shows through the trees before him, and in the dark the edge of his ground shows too.
The painter draws him along `way` by `t0` and `t1`. Everything is given as a `Stamp` of a `Pic`, for `close` and `middle`; `wide` shows none of it. Everything is on `sheet.tsx`, by day and by night.

## Checks (`boar.check.mjs`)

| Check, 200 valleys unless it says | Fails when |
| --- | --- |
| The land with all hurdles up | A place other than `thicket` that could be reached no longer can, or fewer than 8 cells of the line take a hurdle |
| The fence, by one and by two steered walkers who follow rule 2 | It takes more than 9 wood or 2,400 ticks of work, or anybody loses health |
| 1, 2, 3 and 4 beginners with spears, rested, none of them adventurous, who stand within 3 cells of the lair, take each charge and strike | He is alive after five minutes, or they lose over 4, 3, 2 and 2 health in all, or a second person's thrust does not count as a second hit |
| The same with somebody at level 5 in hunting among them; with a bow | The price is not 1 less; any health is lost |
| One steered walker with a spear who steps behind a tree as he scrapes | He is alive after ten minutes, more than 4 health is lost anywhere or more than 2 in the middle valley |
| Picking at a third of the cells beside the bushes | The button names a price and nothing is lost, or names none and something is |
| One press on his ground, then nothing | More than one charge |
| Across his ground to the grass beyond | He scrapes |
| Two to four people on his ground, one press each or none | Anybody is run into twice, or he does not come to rest |
| What is pressed while he walks to food, or eats | Its price is not what it costs |
| Food thrown to him from the grass | He does not eat it, anybody is hurt, or a load does not meet |
| A walker on grass round his ground for five minutes | He charges |
| Food at one edge, picking at the far bush | Anybody is hurt |
| Meat and a field inside a town's fence: closed, a gate, a gap, 30 valleys | He sets out for it where there is no gap, or does not where there is one; he runs between two corners of a fence |
| Two people nobody touches, 30 days, near, 24 valleys | He scrapes at anybody |
| Closed for a year, fields beside him near home, `dug` 0 and 1, 40 valleys | Any hole |
| The sum of food, meat, wood and withies | One load does not meet |
| `touch 1 30`: 30 valleys in a browser, phone size, by touch alone | He is not said to be there, a price is not what it costs, he cannot be fed, or neither fence nor spear ends it |
| In a browser, phone size, by eye | Somebody shown the thicket cannot say that he is dangerous, or where his ground ends |

## Must not touch

The foundation, `src/art*.ts`, fields themselves (`food` owns them). No making of spears or bows and no torches. Nobody is put into a squad or given orders here. He does not grow stronger, breed or come for the store.
