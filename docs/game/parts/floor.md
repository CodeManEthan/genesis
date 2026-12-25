# Wave 0: the floor

**Where this differs from [the beginning](../beginning.md), that page is right:** nothing stands at the start, a load has a size, tools wear out, felling takes an axe, raw meat is cooked before it is eaten, and a fire that is out stays where it is.

Built alone, before anything else. Everything else is built on what this leaves behind. Read [the foundation](../foundation.md) first; every type and rule named here is there. The code is in `src/game`, and the documents show it.

## What a player can do afterwards

Open `/world` on a phone or a desk. It is a new valley every time a new game is begun. Morning. Two people stand close together with one little easy obstacle between them: the shallows of the river, a belt of thick wood,
a tumble of stones or a soggy hollow, whichever this valley has there. One has a house and a fire. The other has a fire and a small pile of food and wood. They have their hands and nothing else. A marker stands over whoever is being
controlled, and the player can be either of them from the first minute. One line says what the story wants next: to get the two together. Nobody has to.

Hold a thumb or a key to walk, or tap a spot. Fell a tree, pick up the wood, put it down, put it in the store, pick berries, light a fire. Plait a sack, hunt with a spear, sew a backpack from two hides, build a cart from sixteen wood and pull it: whoever has the material can make the thing. Tap the other person to be them; the first one goes on working.
Go out to the whole valley with one button, go to any place in it, and tap whoever is there. It gets dark and people can sleep. Close it at any moment and it opens where it was.
The river can be waded at the shallows and nowhere else.

As it looks on a phone, 390 x 844:

![The start: a house, a store and a fire, and the other one below the shallows](../pictures/floor/1-start.png)
![The two have met](../pictures/floor/2-day.png)
![The whole valley, with its places and both people](../pictures/floor/3-wide.png)
![Dusk between the two fires](../pictures/floor/4-dusk.png)
![Night, with a new fire](../pictures/floor/5-night.png)
![The whole valley by night](../pictures/floor/6-night-wide.png)

## 1. Bring the branches together, in this order

Tried in a scratch copy, in just this order: types and the build pass, and `npm run check` and `npm run sweep` print what `main` prints, line for line (**measured**).

1. Before anything else, take the "before" pictures on `main`: `/` and three archived days with `site/scripts/ab.mjs`, and one plain picture of `/days`, both times on the same day, since its seeds come from the date. `/play` is not on `main`: its "before" is taken on `claude/genesis-founder-walk`, the same day too.
2. `claude/genesis-valley` (cfe89f0). It sits straight on `main`, no conflict. Wanted: `extras` and `untamed` in `src/scene.ts`, `src/homestead.ts`, the art in `src/art.ts`. `/valley` goes on working.
3. `claude/genesis-second-pictures` (f82d71f or later): the art. It holds all of `claude/genesis-founder-walk` and the first pictures up to c7ddb81. Conflicts: `README.md` (both sides of the first, ours of the second), `package.json` (both, one `sweep` line, mind the comma), `tsup.config.ts` (both).
4. `claude/genesis-first-pictures` (a07abbc), for what the second pictures lack: 18f0f4e, the smoother shallows in `src/art-first.ts`, and what goes with it in `src/light.ts`. **Shallows from the first, people from the second:**
   - `src/art-people.ts` whole from the second: `git checkout --ours -- src/art-people.ts`. Left to itself git mixes the two. `docs/first-pictures/carrying.png` goes with it: `git checkout HEAD --` that file. The other pictures there that conflict: ours.
   - `src/first-cells.ts`: ours at the conflict, and by hand `'water'` added to the kinds of `ground`, with `PAL.water` under it. `tsup.config.ts`: ours. `docs/first-pictures.md`: ours, and both at the last place.
   - `src/art-first.ts` and `src/light.ts` merge by themselves and are right.
5. `claude/genesis-phone-app` (0c42a39): `src/phone-bridge.ts`, `scripts/phone-build.mjs`, `phone/`. Conflicts: `README.md` and `tsup.config.ts`, both sides of each.
6. Take the pictures again. Not one pixel of `/`, the archived days, `/play` or `/days` may differ from what `claude/genesis-founder-walk` gives for `/play` and `main` gives for the rest. Only then move the camera, in a change of its own, and look again.

Nothing is taken from `claude/genesis-game-design` or any `sketch/` branch now. Later briefs name what they want from `sketch/frontier`.

## 2. Files made here

| File | What |
| --- | --- |
| `src/game/types.ts`, `core.ts`, `save.ts` | The types, which section 3 of the foundation shows, and the code that [the core](../core.md) shows |
| `src/game/offers.ts` | `Offers` with its plain answers |
| `src/game/land/survey.ts`, `wild.ts` | What [the survey](../survey.md) shows: `surveyOf(m)` measures `m = generateMap(seed)`, and `wildMap(m, survey)` is what is drawn |
| `src/game/page/TheGame.tsx`, `ground.ts`, `clock.ts`, `settings.ts`, `types.ts` | The page. `types.ts` holds section 6 of the foundation. `ground.ts` is taps, cells and `headToward` |
| `src/game/page/frame.ts`, `crowd.ts`, `stage-canvas.ts` | The world made into a `Frame`; the pictures people share; the canvas that draws a `Frame`, on `renderGenesis` with its `extras`. Only the last knows that there is a canvas |
| `src/game/page/engine.ts`, `session.ts`, `words.ts`, `Picture.tsx` | What runs between two renders: ticks, camera, taps, keys. One game in the hand, its saves and its absences. A `Say` made into words. One picture inside a panel or on a sheet |
| `src/game/page/Speed.tsx`, `site/src/pages/speed.astro` | The speed pages, section 6 here. `Speed` comes out of the same entry as `TheGame` |
| `src/game/land/house.ts` | The walls of a house, its place, and the test that they cut nothing off |
| `src/game/page/edge.ts` | What lies past the last cell: hills, wood and the river running out into mist, painted once for each valley |
| `src/game/page/Buttons.tsx`, `icon.ts`, `icon-of.ts`, `placing.ts`, `src/game/parts/<name>/icons.ts` | The squares and where they stand; what their pictures are made of; which offer has which; the ground under a thing that is being put somewhere. The parts' own pictures |
| `src/game/page/steady.ts`, `labels.ts`, `tips.ts` | Buttons that hold still; the names over the wide view; the hints, and the How to |
| `src/game/parts/life/larder.ts` | What a store has to eat and what is eaten from it in a day, counted once for the line at the top and the cards |
| `src/game/big.ts` | The made-up world and the crowds in one spot, for the checks and for `/speed` |
| `src/game/checks.ts` | For the checks only: all of `index.ts`, `surveyOf`, `wildMap`, `big.ts` and the sheets |
| `src/camera.ts`, `src/WalkPad.tsx` | Moved out of `src/TheGenesis.tsx`, section 6 of the foundation |
| `src/game/parts/all.ts`, `painters.ts`, `panels.ts`, `sheets.ts` | Every part of `PART_NAMES`, by name, written by `scripts/game/stubs.mjs` |
| `src/game/parts/<name>/…` | A stub for every part: version 0, empty lists. **Two are real:** `life` and `hands`. `homes` is a stub with a painter and a sheet for `homes/house`, so that there is a house to see; the `homes` part takes both over |
| `src/game/index.ts` | Types, core, save, offers, the list of parts. No page |
| `scripts/game/lib.mjs`, `laws.mjs`, `tidy.mjs`, `land.check.mjs`, `life.check.mjs`, `hands.check.mjs`, `big.mjs`, `run.mjs` | `run.mjs` runs every `*.check.mjs`, the laws, `tidy` and `big.mjs`, in about a minute, after a build: they import `dist/game/checks.js` and nothing from `src/`. `big.mjs` runs by itself, last, because it measures time. The Chromium law uses the `puppeteer-core` the site has |
| `scripts/game/docs.mjs` | Writes the code in the foundation, the core and the survey again from `src/game`. `tidy` fails when the two differ |
| `scripts/game/play.mjs` | Somebody pressing what is offered, for the checks of `life` and `hands` |
| `scripts/game/page.check.mjs` | The Chromium rows of section 7, on the one-page file: no server. With `--pictures <folder>` it leaves what it saw |
| `scripts/game/speed.mjs` | The crowds measured: each scene many times, plain and slowed four times, two ways of drawing in turn. The row of crowds in `page.check.mjs` uses it |
| `scripts/game/keep.mjs` | The picture painted only where it changed against all of it, to the pixel. `--prove` spoils a pixel in each scene |
| `site/scripts/camera-ab.mjs` | The pictures for moving the camera, below. `ab.mjs` has one size and cannot zoom, drag or walk |
| `site/src/pages/world.astro`, `scripts/game/one-page.mjs` | The game's address, full screen; and the same page as one HTML file that asks the network for nothing, `/speed` in it, for `scripts/phone-build.mjs` |

**Changed once, here, and then by nobody:** `src/TheGenesis.tsx` (the camera and the pad move out, and nothing else changes), `src/scene.ts` (one optional last argument of `renderGenesis`, `under?(ctx)`, called after the bridges and before the plants, for `Frame.flat`; later also `rim`, what is drawn past the layer, and `faint`, trees drawn part clear; left out, all is as it was), `src/art-first.ts` (`drawFire` can draw the wood without the flames; left out, all is as it was), `src/light.ts` (a `Light` may give its own squash; left out, all is as it was), `package.json` (exports `./game` and `./TheGame`, script `check:game`), `tsup.config.ts` (three entries: the two, and `src/game/checks.ts`, which is not in `exports`), `phone/trial/run.mjs` (an argument for the page it opens), `src/Catalog.tsx` (one line that lists every part's sheets), `site/src/pages/catalog/[...slug].astro` if it needs it, `README.md` and `CLAUDE.md` (a section each).
`src/index.ts` is not touched.

### Moving the camera

From `src/TheGenesis.tsx` as `claude/genesis-founder-walk` left it: `snapZoom`, the ladder and `fitCam`, `clampCam`, `followCam`, `walkZoom`, the zooming of `takeView`, `stepZoom`, `pan`, `LEAD_X`, `LEAD_Y`, `Cam` and `WalkPad` with its styles. They read `vw`, `vh`, `dpr`, the map and the scene from around them today; `Lens` hands those in.
`fit` is `map.content` in world pixels, `edge` is the scene's `x0` to `y1`. The sums and their order stay as they are, roundings and all. What stays behind: the refs, `dirtyRef`, when to follow, the words, the address bar.
**Checked** with `camera-ab.mjs`, by pictures of `/`, three archived days and `/play` before and after: at rest, after each zoom step at a point, after a drag past every edge, and at ten moments of one recorded walk, at 390 x 844 with three device pixels and 1280 x 800 with one. Not one pixel may differ.

## 3. How a world begins

A new game makes a new seed, always, and nobody is asked for one. `?seed=` in the address is for checks. The page makes the map and the survey, and `newWorld(seed, parts)`. Before the first entry it shows the two people and three gifts, and asks for one tap on each: **who to begin as, and that person's trait**. The other one's trait is one of the two left, by `roll`.
Then come two entries at tick 0 and one at tick 1, and the page lives them to tick 2:

1. `world/survey` by `u0`. The land is there, and every part's `land` lays its places. `places.home` and `places.camp` are where the two begin, 5 to 11 tiles apart, and `gap` is what lies between.
2. `life/begin` by `u0`, `d: { town: string, names: [string, string], who: 0 | 1, trait: Trait }`: the town's name from the map's first site, two names from `life/words.ts` by `pickOf`, who was tapped and their trait. It does nothing when there is a town. `life` answers with these effects, in this order, so the names of new things are known:

| Effect | What |
| --- | --- |
| `thing` `life/store` | At `home`: 2 food. It is `` `x${w.next}` `` |
| `found` | The town, on that store. It is `` `t${w.next + 1}` `` |
| `thing` `homes/house` | At `survey.house`, 3 cells above home (`v - 3`) in nearly every valley: 3 beds, `light: { r: 3, to: -1 }`, `shut`: its middle cell and the four beside it, `door`: the cell to the lower left of the middle |
| `thing` `hands/fire` | 2 cells to the right of home: `light: { r: 7, to: 7200 }`, which is 19 o'clock |
| `thing` `life/store` | At `camp`: the pile, 4 food and 4 wood |
| `thing` `hands/fire` | 2 cells to the right of camp, the same |
| `join`, twice | At `home`, then at `camp`. `born: -400`, two different looks of 0 to 3, by `firstLooks`, so they differ from valley to valley. They are `` `p${w.next + 6}` `` and `` `p${w.next + 7}` `` |
| `slice` | `{ comes: -1, met: 0, first: [those two], pile: that second store, down: [] }`. `down` is who cannot walk, as last looked at, once a second near and at each hour: so `next` need not go through everybody |

All but the town belong to the town. Where a cell is shut, `stand`; for a house that is its door, where whoever sleeps in it lies down and wakes. **Each has what the other needs:** a roof and beds here; the wood and most of the food there. Nobody has a cart, a sack or a tool.

3. `world/be` by `u1` on the one who was tapped. Neither is first in any other way. The save is made with `newSave` before the first entry, and all three are `put` and the world packed at once, before anything is stored: a tail that holds a survey is never lived when opening.

### The little obstacle

It is ground, and it needs nothing built. On foot it is open and slow: the shallows at 70 of 100, wood, stones and wet at 50. A cart cannot cross it. **One person alone always gets past.** What it is comes from the valley; how it is found is in [the survey](../survey.md).
The part `hands` draws it, in `hands/paint.ts`: `drawShallows` for the river, in every valley, which the river's part then leaves alone; it wants the middle of the river and not the bank's cell, so `page/ground.ts` has `midRiver(map, cell)`, the nearest point of the river's line and which side the cell is on, and its `len` is how far the `:` cells reach along the river; undergrowth between the trees, tumbled stones, rushes and wet ground for the others, from `src/art.ts` and `src/art-ground.ts`. **A cart** goes round where there is a way round, over the river by a raft or a bridge, or through a belt that has been cleared, `hands/clear` below: twenty seconds of work for three, a minute for one. Nobody has to clear it to meet.

### The first step of the story

Getting the two together is the story's first step, and the story needs it. `life` answers `goal` with `life/meet` and the place of whichever of the two is not being controlled, or of the second when neither is, until the two have stood within 3 cells of each other. The line names both and the side on which the other one is. Then `met` is 1, and news of weight 3 is told. If one of them is gone, it counts as met. From then on the pile is a store like any other to eat from; whoever has nothing better to do carries what is in it home, and it goes when it is empty.
**Before that**, whoever began at the camp eats from the pile and carries to it, and whoever began at home from the store there: `life` leaves the other's out of `tables`, near as it may be; both go on by themselves on their own side, and neither crosses the obstacle unless steered, or because the other is down. Everything else can be done as well before as after.
The page shows the line at the top, small, and a mark at the place in both views: a gold ring on the ground close by, with an arrow in the wide view. A tap on the line (O) goes there to look. The wide view shows where both are.

`Person.look` 0 to 3 are `hood`, `cap`, `kerchief` and `topknot` of `LOOKS`. From there on `townLooks` makes them by number, and `look` is only its seed: `townLooks(p.look, 1, () => age)[0]`, the age from `born`, kept by look and age and never made twice. **`drawFounder` and `LOOKS.founder` are never used by the game.**

A thing may be **made** by any part under another part's kind; only the owner may `set` or remove it. `apply` allows it already.

## 4. The two parts that are real

**life** (`src/game/parts/life/`): meals, hunger, being down, death, the first step of the story. `dawn` and `hour` are asked for one land at a time.

1. **A meal** is two portions a day, eaten where somebody is. A load of food is 2 and a load of meat 3: `FEEDS` says it, and `feeds` and `EDIBLE` are what is asked. On each `hour`, for everybody in that land with `ate` before today who is not `still`, by number: first what they have left over, `fed`; if that is under a meal, 1 load from the first of `tables(w, p)` that has anything to eat, in the order of `EDIBLE`. What is over stays in `fed` for their next meal, and `ate` is today. Whoever is steered is looked at every 20 ticks as well, so walking up to food is enough. Everybody eats the same, children too, and so does somebody who is down. People of one trip share what they have; whoever is over the river with food or meat in the arms eats that; whoever has none eats when they are next beside some. One `goods` for each store, not one for each person, and `tables` once for each cell people stand on. `offers.life.met` says whether the first two have met.
   Then, for those who ate this hour: with `toil` of 12,000 or more, 1 meal more, and `toil` 12,000 less; there is none, and `hunger` goes up one instead, which by itself hurts nobody. That is one meal for every second full day at the shaft, ten hours each. Then, with `hunger` over 0 and something to eat left, 1 meal more, and `hunger` goes down one. So what was missed is eaten later and nothing is saved by going without.
   **Hunger.** At each `dawn`, whoever did not eat on the day that ended: `hunger` up one, 4 at most. The first missed day already makes them slower at everything, and every day more so (the pace has it). From 3 on it hurts as well, `how` `life/starved`: 3 health when it becomes 3, 4 each day after. A healthy person without a bite cannot stand after five days and dies on the sixth; the adventurous, and whoever was hurt before, sooner. Nobody leaves because of it.
   **Closed** (`w.away !== null`). What may happen then is still being decided, and the core decides none of it. This is `life`'s own choice for now, and it stands in one place in `rules.ts`, with a comment that it may change: `hunger` does not rise past 2, whoever was past it stays there, nobody is hurt by it, and somebody who is down lies there until somebody is back (6).
2. **Health** does not come back by eating. It comes back by rest, and nobody who is hungry mends by rest.
3. **Down** is health 2 or less. It is not dead, not even at 0. They lie where they are.
4. **Carrying them:** the act `life/carry`, offered with rank 1 to anybody within 2.4 cells: `on` the cell they lie in, `data` the number in their name, `own: 1`, `need` twice the ticks of the walk to their town's store, `Math.ceil(cost / 50)`, with 40 added. They come to lie before the door of the house whose bed is theirs or is free (`offers.homes.bedBy`); if there is none that can be reached, two cells from a burning fire, the one by the store before others, and the button says so (`life/carry-fire`); else at any house. If there is none of these, or while whoever carries is pulling something, the offer has `whyNot`, and nobody unsteered sets out. `done` looks whether they are still down and within 2.4 cells, moves both to that same place and gives a `deed` of 1. Food or meat put down beside somebody who is down feeds them, and somebody unsteered brings 1 load to whoever lies hungry. Whoever sets out may stand in the ranks of a squad, also of one that was told to hold: they go back to it afterwards. Only by day, beside a leader who is steered and awake, do they stay. What somebody had in the arms as they fell lies there as their town's, and is fetched.
5. **By themselves:** somebody unsteered who is well goes to fetch them (`next`), one for each, and at each `hour` the nearest is taken off what they are doing for it. Nobody goes for somebody who lies within 3.4 cells of a bed or a burning fire. In wave 0 they go without a light; the `night` part gives them one.
6. **At the first dawn more than 6 hours after they went down**, and at every dawn from then on, they mend to 3 if a bed or a burning fire is within 3.4 cells, and die if not. Whoever has `hunger` 3 or more and did not eat that day dies whatever is near; whoever ate mends whatever their `hunger` is. While the game is closed neither happens, by the same choice as in 1: they lie there until somebody is back.
7. **One person left:** at the next dawn but one or two, by `roll`, or the first open one after, somebody joins at the store: 5 to 10 years old, name, look and trait by `roll`. Not while the game is closed, which is `life`'s own choice too. The day is kept in the slice as `comes`, -1 for none.
8. **Nobody left:** the page says so and offers to let two new people come to the same land. That is `life/begin-again` by `u0`, with the same `d`. It does nothing while anybody lives. It makes a new store, pile, town and two people at the same two places, by `stand`; a house, with its walls, only where none stands within 10 cells, and a fire only where no `hands/fire` is within 3, else that one is fed with `burn`. `met` stays as it is. Every house, heap and way stays where it is, and the old town stays as a name with nobody in it.

9. **Nobody can stand:** if all who are left are down or children, the page runs the ticks fast until somebody can be steered or nobody is left.

**hands** (`src/game/parts/hands/`): what anybody can do with their arms. Every distance is from the cell somebody stands on.

| Act | Offered | `on`, `need`, `own` | Result |
| --- | --- | --- | --- |
| `hands/fell` | A standing tree of the survey within 2.4 cells; with full arms `hands/full`. Rank 5 | The tree's cell, 120. `data` is the tree's number, `trade: 'builder'` | `fell`, and a `hands/heap` of the feller's town where they stand: 4 wood from a tall tree, 2 from another |
| `hands/forage` | On a `w` cell, with room in the arms, for children too. Rank 6 | The cell, 1,800, own, `trade: 'forager'` | 1 food into the arms. A minute and a half for a day's food for one: with less, a town of thirty has nothing to do for half the day (**measured**, [tried](../tried.md)). Half done, it waits |
| `hands/fire` | Always, `make: 'spot'`; 1 wood in the arms. Rank 4 in the dark, else 8 | The cell that was picked, 60, own: open ground out of the shallows, no `hands/fire` within 3 cells, a dry way there. Sent without `at` it is the first free one before their feet, 2 cells away at most; their own only when there is no other | `pay` 1 wood; a `hands/fire` on that cell, `light: { r: 7, to: w.t + 2400 }`, their town, `n: { by }`, the number in the lighter's name |
| `hands/relight` | A `hands/fire` within 2 cells with under 600 ticks left; without wood in the arms it says so. Rank 3 | The fire, 20 | `pay` 1 wood, `burn` 2,400, `n.by` set |
| `hands/clear` | Within 3.4 cells of any of `gap.cells`, not where the gap is the shallows, and no `hands/path` yet. Rank 6 where there is a cart, else the last of all | `gap.cells[0]`, 1,200, `trade: 'builder'` | The thing `hands/path` there, `way: { cells: gap.cells, pace: 100, cart: 1, beast: 1 }`. The trees in it are drawn thinned, and stay in the survey |
| `hands/spear` | `make: 'hands'`, for whoever has none with them; 1 wood in the arms. Rank 9 | The cell, 160, own | `pay` 1 wood; it goes into a free hand, else on the belt, and a torch goes on burning |
| `hands/hunt` | On a `w` cell, a spear or a bow in the hand or on the belt, and the arms not full. Rank 6 | The cell, 4,800, own, `trade: 'hunter'` | 2 meat and 1 hide into the arms, which is three meals; what does not fit is a heap of theirs |
| `hands/sack` | `make: 'hands'`, for whoever has no sack and no backpack; not off a `.` cell and not with a cart, and it says so. Rank 9 | The cell, 300, own. From long grass, nothing to pay | `hand: 'sack'`; a spear or a bow goes from the hand on the belt, a torch is put out |
| `hands/pack` | `make: 'hands'`, for whoever has no backpack; 2 hide to hand. Rank 6 | The cell, 600, own | The hides go, `back: 'pack'`; a yoke that was there is gone, and the button says so before |
| `hands/build-cart` | Always, `make: 'spot'`; 16 wood to hand, no cart in the hand. Rank 8. One that is begun within 2 cells is a button, `hands/build-cart-on`, rank 4 | The cell that was picked: open to carts, no thing with `room` within 2 cells, and within reach of the wood. 3,200, up to 3, `trade: 'builder'` | The wood goes; a `hands/cart`, `room: 8`, `pull: 1`, the maker's town, and their trip's if they are on one |

| Entry, through `Offer.give` | Offered | `d` | Answer |
| --- | --- | --- | --- |
| `hands/lift` | Any thing with `holds` within 3 cells that holds something, and room in the arms or in the cart they pull. Rank 3 for a heap, 7 for a store | `{ at, what, n }` | A plan with one `take` |
| `hands/put` | Something in the arms or in the cart they pull. Rank 3 within 3 cells of their store or a cart of theirs, 10 on the ground, after everything else that can be done | `{ at, what, n }`, `at: null` for the ground | A plan with one `put`; on the ground `goods` out of the arms and a `hands/heap` with `town: null`, so that nobody carries it off |
| `hands/hitch`, `hands/unhitch` | A thing with `pull` within 2 cells that nobody pulls; pulling. Rank 4 | `{ at }`, `{}` | A plan with one `hitch` or `unhitch` |
| `hands/rest` | In the dark, while `w.rules.homes` is 0: within 3 cells of a house or a burning fire, rank 4; anywhere else, rank 8 | `{ at }`, that thing or null for the bare ground | A plan with one `sleep` |
| `hands/take-up` | A `hands/lying` within 2 cells, nothing like it with them. Rank 6 | `{ at }` | A spear or a bow goes into a free hand, else on the belt. A sack goes into the hand: a torch there is put out |

- `hands/lift` and `hands/put` are one offer for each good, meat like any other, in the order of `GOODS`, for as much as fits. `hands/down`, never offered, `own`, `need` 0, is how somebody unsteered puts all but `data` loads on the ground: `goods` and a `hands/heap` with their town.
- **To hand** means in the arms, in what they pull, or in stores, heaps and standing carts of theirs within 5 cells, by number. **Theirs** is their trip's if they are on one, else of the town they stay in, else of their own. Whoever has the material can make the thing: no other condition, ever. Children under 5 only forage, lift and put.
- **A tool they have with them is enough:** `Person.belt` holds the spear and the bow that are not in the hand. Full arms cannot use one: the button stays, gray, `hands/full`, and "Put down" is beside it. Whoever nobody steers lays the load down where they stand and then does it. `src/game/having.ts` says all of this for every part.
- **A cart begun** by somebody within 2 cells is offered on its own cell, so that three can work on one. `life/store` has no `room` and holds any amount.
- `why` and `whyNot` are the act's own name, and, for every part: `hands/needs` (`n` and `what`), `hands/in-arms` (it lies near, and has to be in the arms), `hands/full`, `hands/let-go`; besides `hands/needs-spear`, `hands/no-grass`, `hands/no-way`. On a spot that was picked: `hands/no-room`, `hands/fire-near`, `hands/in-the-way`, `hands/too-far`, `hands/no-path`.
- **Everything here that is taken, put, hitched or offered within some cells is on the same bank** (`byHand`, `sideOf`). At the shallows a tap stops whoever has more than one load. Walking by hand they may go in, and from the day `river` lands the water takes the rest.
- A fire that has burnt out stays and can be lit again. Whoever is steered can take one away within 2 cells (`hands/fire-away`, 60 ticks, only behind "More"): two sticks lie there, by the one rule of `homes` for whatever is taken away. "Burning" always means `light.to` is later than now, or -1. Somebody may lie down by a dead one, and mends nothing there: that is what a house is for.
- `hands/fell` is offered for one tree: the nearest, then the lowest number. Hitching steps the person to the cart.
- Every entry looks for itself whether it is allowed: `on` near enough, there, not nonsense. The acts' `on`, `data` and `need` come from the offer, never from the entry.
- For `hands/rest` the part's `dawn`, while `w.rules.homes` is 0, heals whoever has `hunger` 0 and is at a `sleep` step: 2 in a house, 1 by a fire that still burns.
- Whoever has a spear or a sack and takes a torch leaves it as `hands/lying`, `n: { what: 'spear' | 'sack' }`, where they stand. The `night` part sends `hands/lay` by `ask` for that, `d` the person.
- **"Their store"** is `offers.life.storeOf`: the store of the town they stay in, else of their own, or the slice's `pile` for the one from the camp until the two have met.
- Empty heaps go at the next `hour`.
- Whatever looks for the nearest tree or wood keeps the trees in order of distance from each store, once: thousands of people ask.
- **Room.** Three have room at a tree, three at one spot of berries, three at a cart. Whoever nobody steers and finds no room goes on to the next nearest. No line on the page says a number.
- In a near land people get up one after another, within eight seconds after 6.
- Nobody goes for more than is short: what the others of the town have in their arms or are out for counts as brought. A cart is left alone while somebody steered stands within 5 cells of it, or another is fetching it. Before the first two have met each also stays out of the obstacle and over 1.6 cells from the line between their halves, or they would meet by accident.
- **When nobody steers them** (`next`), and always on the bank they stand on, and before the first two have met only as far as cells nearer their own beginning, `places.home` or `places.camp`, than the other's, counting nobody's work or mouth but their own: somebody on a trip is asked for none of it; pulling something, take it to the store if a cart can get there (`reach` with `'cart'`), put in each good and `unhitch`, in one plan, else `unhitch` where they are; a cart of theirs left with something in it, from which a cart can get to the store, is fetched the same way; something in the arms, take it to the store; under 4 meals a person of anything that can be eaten, forage, begun before 15; wood under 12, fetch a heap of their town or fell the nearest tree with room, and carry it home, but never a tall tree within 3.4 cells of `narrows` nor a heap within 5 cells of `landing` or `narrows`; dark, `sleep` at the house or the fire; else stand by the fire, 100 ticks at a time, or an hour in a far land, which lives by the hour anyway. They light that fire again at dusk with 1 wood from the store, tie no sack or backpack and build no cart or spear here. A store that cannot be reached: they gather, eat from their arms, and sleep by the nearest light, or where they are. Under 2 years old they only wait and sleep. After the two have met, somebody whose store is on the other bank goes home first, with at most 1 load (`hands/down` with `data` 1), by whatever way `cost` finds. The `work` part is asked before `hands` once it lands.

## 5. The page

- Opens the newest world of the save named `worlds`. A new one is a line in the menu.
- **Two views from the first day**, one camera: section 6 of the foundation. The game opens wide over the whole valley, with a mark on each of the two, and comes down to whoever was tapped in 3 seconds, or at once on a tap.
- Whoever is being controlled is followed from above, close enough to read a face, by `follow`. A drag lets go; a step takes hold again. One button goes out to the whole valley and back.
- In the wide view a tap on a town, a place or a banner goes there and comes down close. A tap within 24 pixels of a person shows their card with **Be them**. For somebody in another land, `world/look` first.
- One marker, `drawMarker` from `src/marker.ts` over `View.me`, the same for whoever it is. It slides to the new person in a third of a second by `drawMarkerPass`. In the wide view it is the point alone. Over somebody asleep in a house it sits above the roof; nobody asleep in a house is drawn. Trees and houses before whoever is controlled turn part clear, not in the wide view. Two on one spot are drawn a little apart, on the page only.
- Walking: `WalkPad`, on the lower left, or arrow keys and WASD, through the game's own `headToward(x, y)`: the same sum as `maskToward` in `src/play.ts`, but over `HEAD`, giving 1 to 16. `maskToward` itself gives key masks and is not for the game's log.
- A tap on the ground is `world/go` with `stand(w, land, cell, mode)`, so a tap on water goes to its edge. On the other bank it goes over by whatever way is open. If only the shallows are and they carry more than one load, it stops at the near end of the shallows and the line says why. If `reach` says no, it goes to the nearest cell of their own bank that can be reached, by `apart2`, then the lowest number. From grass to grass it goes round the boar's ground (`offers.boar.round`): then the entry holds a few cells, one after another, instead of one. Only when there is no way round does it lead over his ground, and the line says so. "Go there" is the same walk.
- **A tap always goes or says why:** no way there, the cart cannot, too deep, too much to carry, the end of the valley, already there. A walk that ends anywhere else than it was sent says so too (`arrived` in `engine.ts`).
- **Buttons keep their places** (`steady.ts`): one that can still be pressed stays where it is, whatever comes or goes. Another takes a free place. The first place changes only once they have gone three cells or have done something, or when it cannot wait: danger, and somebody in need (rank 0 or 1). A button that lays something on the ground gives the first place up at once to one that puts it where it is needed, and work gives it up to a bed late at night. What undoes the last press never comes to the place of that press: whoever taps "Get wood" twice, however slowly, has the wood. A place that has just become another button does nothing for 0.6 seconds. A change is shown once it has lasted 0.35 seconds, or after 0.9 at most; not while a finger is on a button; and a press does what was written on the button as the finger came down. What is no longer in reach is said and not done. Putting something on the ground gets a button of its own only when there is nothing else.
- Four pale corners show what the first button means, and a bar at the feet and in the panel how far a long piece of work is. Work that was left says how much of it is done.
- Whoever is controlled can be off the screen after a drag or a visit elsewhere. Then nothing can be done there, and one button goes back to them (H).
- **What there is to eat** is said with whose store it is, as what is there and what is eaten from it in a day, before the two have met by one and after by the town. It turns red only when there is not a day's food even with what is in the arms.
- **A press is always answered.** On the way somewhere they stand still for it, and it is done if it is in reach from there. If they have gone by, they go back to where it could last be done, up to 12 cells, and do it there; else a line says that it is out of reach. A press on a place that has just become another button says that too. While they walk the first place is not given to another.
- **"Go to" somebody** follows them if they move, and opens their card when they are three cells apart. It is the only button of a card that leads there.
- **Names over the wide view** (`labels.ts`) stay within 40 pixels of what they name, with a short line when they are a little aside. Towns are laid first, then whoever is played, then the other one; what finds no room is left out. Towns have the same spot each time. Places have no name there, only what is drawn of them, and a tap on that goes to the place. A tap on a name is a tap on what it names.
- **One thing at a time stands above the picture** on a phone, in this order: what is wrong with the save, an answer to a press, news in two lines at most, a question, a tip, the next step. With the day and the meals it takes a fifth of the screen at most. On a wide screen there are two.
- **A card is a few short lines,** and the rest is behind "And more": a panel gives it the class `gw-rest`. Its buttons are in a row of their own below the words. A part can say where "Go there" leads (`Panel.go`): for the boar to the edge of his ground, by the button and by G. Somebody too far off to be asked along has "Go to" in that place.
- **What is built of pieces** shows all of it: "piece 4 of 12", and the bar never goes back.
- **Near the boar,** within 12 cells, everything that grows before him or before whoever is controlled is seen through, his bushes too. The boar is always looked after so when he is in the picture, and up to eight of those along. While he is dizzy stars go round his head, over the trees and the dark.
- **The price below a button has two lines at most** (`LINE` in `words.ts`; `words.mjs` counts them, and `page.check` measures them). Why something cannot be done may have a longer line under the same key with two pluses: a press on the gray button says it.
- A card never lies over whoever or whatever it is about: the view moves aside, and back when it is closed.
- **Names** in the wide view keep the spot they were given, off the house and off each other. Only people and towns are named; a camp without a sign is "The camp". The first two are marked and named there after they have met as well.
- **A press belongs to one button:** the one the finger came down on. Lifted from any other it does nothing, and for a third of a second neither does a second tap on the same spot. After a press the buttons change as soon as the world has answered.
- **One valley, one window:** the window that opened a valley last goes on with it. Any other finds, before it next writes, that the text is not its own, stands still, says so and offers to take it back. In the app there is only one.
- **For whoever is new:** four lines, each once on a phone and only when it is of use: walking, being somebody else, the wide view, the dark; with keys the same four in their own words. "How to" in the menu has the same and a little more.
- An offer with `whyNot` is shown gray with that line. A tap on a thing shows its name and what it holds. A card has **Go there** too, so that a thumb can walk up to somebody with one tap. A town's store shows what there is to eat, food and meat, and what is eaten in a day, never how long it lasts. The card: name, trait with its price, profession and skills, one line; health, hunger, reputation, gear. Its last row, with **Be**, stays in sight however long the card is.
- **Keys:** E Q R T Y the squares in their order, F more, M make; arrows or WASD walk; Tab the next person, C one's own card, Space into the buttons of a card and Tab from one to the next there, G go there, B be them; V the whole valley, + and - the zoom, H back, O where the line points; N what has happened, K what the town keeps, Escape closes or opens the menu. While a place is picked: arrows, E here, Q or Escape stop. The digits belong to the panels.
- People are drawn by `drawPerson` with a look from `townLooks`, through a `Pic`. The trait shows on them: a feather, bare arms, a sash. Those three are new art, in `hands/art.ts`, and go on its sheet. Once `traits` has a version above 0 its painter draws them, and `hands` leaves them out.
- Somebody in the ranks of a squad slides towards where `placeOf` puts them, at walking pace and at most half as fast again. That is the page's, never the world's.
- Whoever is controlled goes down: "cannot walk", and a button for the nearest who can. Somebody who is down counts as asleep.
- `News` of weight 2 and 3 is one line for 6 seconds; the last eight are behind a tap.
- The land: `renderGenesis` paints a night of its own, so keep `snap.t` at 12, let its `clock` run on for water and flames, and give it `untamed` with no `pan`, `strike` or `fire`, as `src/TheValley.tsx` does. Extras stand among the trees; `Frame.flat` goes through `under`.
- The night: `paintNight` from `src/light.ts`, with the lights of every `Thing.light`; radius `35 * r` and squash a half, see section 6 of the foundation. A torch counts as r 3.46 cells.
- Everybody in the near land asleep: 840 ticks a second, about 8 seconds a night whatever the screen's own rate, until somebody wakes or something is seen.
- **Three ways to walk,** in the menu under "How to walk": the ring in its corner; a ring that comes up under the thumb; a finger that is held, and they walk toward it. It counts at once and is kept on the device, beside the other switches. A tap on the ground walks there in all three; a line says so once, after some walking by hand, and the spot that was tapped stays marked until they are there.
- **Where these get in each other's way** (`engine.ts`):

  | A finger that | Ring in the corner | Ring under the thumb | A finger that is held |
  | --- | --- | --- | --- |
  | comes up within half a second, not moved | a tap | a tap | a tap |
  | moves at once, anywhere | pulls the view | is the ring | they walk toward it, and follow it |
  | rests first, then moves | pulls the view | the ring, anywhere, after 0.25 seconds | they walk toward it after 0.3 seconds, and follow it |
  | is joined by a second one | together they pull the view, apart they zoom | walking ends, and the same | walking ends, and the same |

  "How to" says which finger moves the picture. In the wide view and while a place is being picked every finger pulls the view or taps, whatever is set. With the last two there is no ring in the corner, so the buttons have the whole width.
- **Where the buttons are,** the second switch: a row along the bottom, a column down the right side, a curve round the right thumb; "left hand" turns each of them over. Six squares at most (`BUTTONS_CSS` in `Buttons.tsx`), each with a number that keeps its place. **Make** is next to the first in every way, and the column is four high at most, so that it does not cover the middle. Beside the ring a row is three wide and two high. None of them lies over the ring, over whoever is controlled, or over another.
- **A key** pressed within a quarter of a second after the buttons changed still means what was there before (`key` in `steady.ts`). The last button is forgotten once they are more than two cells from where its act was done.
- **Every square** has the picture its part gives (`parts/<name>/icons.ts`, by kind or by the key of the line; `kind good` for one with a good), two or three words, and the price or the reason below. Which there are and in what order is said by `shown` in `order.ts` alone; the page hands it the kind of the last button whose act was done. "More" comes only when there are more.
- **Make** (M) is always the sixth square. It opens what `shown().make` has. `make: 'hands'` begins at once. `make: 'spot'` closes the page and shows the thing on the nearest spot that will do, green, or red with the reason of `fits`; a tap moves it, "Here" or a second tap on the spot sends `give.k` with `at`, "Stop" ends it.
- A button or a tap ends a held heading. If the thumb is still down when the work ends, the page writes the heading again.
- Saves as the foundation says, through `src/phone-bridge.ts` alone. Coming back after 20 minutes or more writes `world/away` by `u0`, packs, and gives `world/be` for whoever it was. A long one is shown passing.

## 6. Thousands of people, and the speed pages

The scenes of [the foundation](../foundation.md), section 9, are made by `src/game/big.ts`, which has no page in it, and are used twice: by `scripts/game/big.mjs` in `check:game`, and by the page `/speed`. **Later waves wait until the world of 5,000 and the two spots pass here:** 500 people in squads of 25, both sides together, and 100 each at their own work, by day and in deep night. 500 at their own work and 1,000 are measured and written down, and fail nothing. Nothing of battles is built beyond that check's stand-in.

`/speed` has a list, and `?speed` behind the address of the one-page build opens it. Each entry runs 20 seconds by itself and shows its own numbers: frames a second, the middle and the worst frame, and how the time splits between rules, people, land and light. **Copy** puts all of them on the clipboard as text, and they go into `onHandover`'s `state` too.

| Page | What |
| --- | --- |
| The world of 5,000 | Close in a town of 100, then wide over the valley, then one hour a second for a day |
| 500 in one spot in squads of 25, both sides together, by day, then in deep night, one light a squad | **It has to be smooth in both:** 30 frames a second at the phone size, with people beyond `FULL_PEOPLE` as simple figures |
| 100 in one spot, each at their own work, by day, then in deep night, one in five with a torch | **The same** |
| 500 in one spot, each at their own work, by day, then in deep night, 100 torches | To see how it does. Written down only |
| 1,000 in one spot, by day | 40 squads walking up to each other and meeting. Written down only |
| The same, in deep night | One light a squad. Written down only |
| The same with 100, 200, 300, 500, 700 drawn in full | To hold beside `FULL_PEOPLE`, which comes from `claude/genesis-battle-test` run on a phone |
| A big town at night, the present lamplight | 60 houses and their windows, as `renderGenesis` lights them for the homepage |
| The same town, the new light | `paintNight` |

**What was measured here** (Chromium, 390 x 844, everybody on the screen at once, in squads of 25; plain, and with the processor slowed four times). There is no graphics chip in this machine and painting is slowed with the rest, large areas about nine times, so a phone should do better. **No phone was tried.** Single figures are good to about a third.

| The most people at 30 frames a second, close view | Drawn afresh each | Stamped, 24 looks shared | Simple figures |
| --- | --- | --- | --- |
| Day, plain; night, plain, one light a squad | 1,000; 800 | 1,000 | 1,000 |
| Day, slowed, 2 canvas pixels to one; 3 | 250; 100 | 750; 350 | 1,000; 680 |
| Night, slowed, 2 to one; 3 | 60; none | 160; none | 240; none |

- **So 200 in full, and at most 2 canvas pixels to one.** Slowed, that is 17 to 24 ms a frame by day and about 40 in deep night with a crowd, 25 frames a second. With 3 to one the night alone, with nobody in it, is too slow.
- The whole night frame, slowed, 2 to one, in that trial: 36 ms with 100 people, 47 with 300, 59 with 1,000.
- **One light a squad:** the night over 1,000 people is 12 ms and not 68, slowed 70 and not 321. A torch for each also burns the middle of a crowd to plain white.
- `townLooks(1000)` takes 17.7 seconds and 113 MB of pictures. 24 looks take 47 ms and 23 to paint.
- A town of 60 houses at night: 14 ms with either light; slowed, 88 with the homepage's and 119 with `paintNight`.
- A simple figure is about 7 x 16. At 5 x 9 it looks like a child beside the others. The change at the lower zooms was judged by size and not measured.

**The page as it is, in deep night at 390 x 844** (**measured** with `node scripts/game/speed.mjs`: 8 runs of 5 seconds each, the ways in turn, none left out). A scene holds when every run has 30 frames a second on the average and 95 of 100 frames are under 40 ms. **The scene that counts is all 500 on the screen at once.** Three of the four steps for the night were taken for it, in this order:

| All 500 on the screen, in squads, both sides | Frames a second, middle and worst run | 95 of 100 frames under | Work of a frame: rules, people, land, light | Runs that hold |
| --- | --- | --- | --- | --- |
| Before | 20 and 15 | 83 ms | 41 ms: 1.4, 1.6, 11, 27 | 0 of 8 |
| 1. Torches within 4 cells one light (`join`) | 19 and 14 | 83 ms | 43 ms: 1.6, 1.7, 11, 28 | 0 of 8 |
| 2. And the night at half the size (`half`) | 34 and 30 | 50 ms | 21 ms: 0.9, 1.5, 11, 7 | 5 of 8 |
| **3. And the frame before kept (`keep`)** | **45 and 41** | 33 ms | 17 ms: 0.7, 1.5, 2.5, 12 | **8 of 8** |
| 4. The graphics chip | Not taken: it holds without | | | |

| As it is now | Frames a second, middle and worst run | 95 of 100 frames under | Work of a frame: rules, people, land, light | Runs that hold |
| --- | --- | --- | --- | --- |
| **All 500 on the screen** | 49 and 44 | 33 ms | 15 ms: 0.6, 1.4, 2.3, 11 | **8 of 8** |
| 500 in squads, close | 48 and 44 | 33 ms | 17 ms: 0.7, 1.6, 5.2, 9.7 | **8 of 8** |
| 100 at their own work, close | 52 and 38 | 33 ms | 16 ms: 0.6, 1.4, 4.1, 9.7 | **8 of 8** |
| Slowed four times: the same three | 7, 6 and 7; 4 to 5 at worst | 367 to 450 ms | 106, 135 and 123 ms | none |

- **`join`:** one torch of a group keeps the light, and the others' fade within a second; the common one slides to their middle and widens. They join within 4 cells and part beyond 5.5. From one frame to the next no spot of the ground changes more than it does with every torch by itself. It halves the torches, but 100 of the 125 lights in that scene are windows and fires, so it gains next to nothing here.
- **`half`:** a cell of the light map is 2 x 2 art pixels and lies on the land, not on the screen. People and land keep every pixel. Only from 300,000 art pixels on the screen (`HALF_FROM`): nearer, the cells could be seen, and there is little to save.
- **`keep`:** only what came, went or changed is painted again, land and night alike, and the picture moves along with the camera. Against painting all of it: 900 frames in ten scenes (`scripts/game/keep.mjs`), still, walking and dragged, with trees falling and turning clear, by day and night, the same to the pixel. While the view moves, the land is saved and the night is not.
- **Lights past the edge of the screen** now count while they reach into it. Before, a fire or a torch went out the moment it left the screen by a little.
- **What was slow at first was the measuring.** Opened with `?speed`, as the checks do, the page went on drawing the whole valley behind the speed page. Now nothing is drawn under it (`cover` in `engine.ts`).
- **Slowed four times none of them holds, by far:** this machine paints without a graphics chip and the painting is slowed too, so it says little about a phone, and no phone was tried. If one needs more, the graphics chip is next: a file of its own that answers `Stage`.

## 7. Checks, and the numbers that fail them

The laws in section 9 of the foundation, both scenes there, and:

| Check | Fails when |
| --- | --- |
| The land, 200 valleys | A place other than the tower is missing or cannot be reached; the far bank can be reached with `:` and `=` shut; a cart cannot get from home to the landing or the narrows; no tall tree stands within 3.4 cells of the narrows |
| The start, 200 valleys, from either side | Somebody tapping on the other one takes over 15 seconds to stand beside them, or needs anything built; there is nothing between them; home and camp are over 11 tiles apart; the goal's line or place is missing before, or still there after |
| The two left alone, 100 valleys, 10 days, near and far | Anybody is hungry, hurt, gone, or over the obstacle. With stand-ins nobody in 110, and 3 food left in each store (**measured**) |
| Every offer, sent as the button sends it | It does nothing, or another person's act is done |
| The store empty and food over the river only; food in the arms only; on a trip with a cart | Somebody eats from afar, or does not eat what is beside them |
| One missed day, two, three, and so on, for somebody healthy | The pace is not 85, 70, 55 and 40, for the hardy 95, 85, 70 and 55; they are down before the fifth dawn without food, or alive after the sixth. The adventurous, whom every hurt costs 1 more, a day sooner |
| Five hungry days, then plenty | It takes other than one meal more and one day for each step back |
| Food only, meat only, and both, ten days | Somebody ate other than two portions a day, or what was left of a load is gone from the sum |
| Somebody pulls a cart for ten hours a day, ten days | They ate other than 14 meals by the end of the tenth day and 16 by the end of the eleventh, near or far |
| A sack, a backpack and a cart, each with full loads, then a torch or the shaft taken | A load is missing from the sum, or something to eat goes to the ground while wood is kept |
| Somebody goes down 20 cells from home, at noon, at 20, at 1 and at 4, nobody steers, 100 valleys each, after the two have met | They are not home by the dawn that decides |
| A squad of two, a leader steered by hand for 5 minutes, 50 valleys | The follower is over 3 cells behind for more than 5 seconds, on shut ground, or cannot be controlled and let go again |
| In Chromium at 390 x 844 and 1280 x 800 | Walking, felling, lifting, putting down, going wide, going to a place and being the person there, closing and opening again does not work with touch alone, or with keys alone |
| 500 in one spot in squads, both sides together, close and with all of them on the screen, and 100 in one spot each at their own work, at the phone size, by day and in deep night, without the slowing here and on a real phone when there is one | Under 30 a second in either |
| Frames, two people in a valley | Under 50 a second on the desk size or 30 at the phone size with the processor slowed four times, by day |
| A tap on the river, over it, anywhere, with free and with full arms | It ends elsewhere and nothing is said |
| A button held while the choice changes; the wide view, elsewhere, and back | It changes under the finger, or something can be done for somebody who is not to be seen |
| The house, 200 valleys | Somebody stands in its walls, by hand, by plan or asleep; wood or water is under it, by its sides or before its front; a cell that could be reached no longer can, on foot, with a cart or as a beast; three do not find a bed in it |
| A new fire, 26 spots in 40 valleys | It is under their feet, on a thing, a tree or somebody, not where the offer said, or cannot be fed from there |
| The edge, 40 valleys | A heading or a tap gets anybody onto the two outermost rings |
| A save from before the house had walls | It does not open whole, or people do not get on in it. Its house stays without walls, as it was built |
| Closed in the middle of something and opened again | A tick of it is missing |
| Two new games in a row | They have the same seed |
| `tidy` | A file with rules in it imports a picture, a light or the page; anything but `stage-canvas.ts` draws on a canvas outside `Pic.draw`; the camera's sums are in two files |
| The one-page file in Chromium, with a made-up `genesisPhone` beside it. In the app itself, `phone/trial/run.mjs` does the same on an emulator, by hand | It does not report itself started, or its save does not come back |
| Reading the page's words | One of them calls anybody the founder, the hero or *you*, says how long food lasts, or counts how long people live |

## 8. Must not touch

`gen.ts`, `types.ts`, `timeline.ts`, `daytype.ts`, `living.ts`, `ghost.ts`, `play.ts`, `PastDays.tsx`, beyond what the merges bring; `TheGenesis.tsx` for the camera and the pad alone; `src/phone-bridge.ts`. Nothing that crosses the river but the shallows as they are, no wolves, no torches, no asking along, no orders on the screen, nothing of battles: those come later.
