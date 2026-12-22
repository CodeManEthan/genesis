# Wave 0: the floor

One session, alone. Everything else is built on what this leaves behind. Read [the foundation](../foundation.md) first; every type and rule named here is there.

## What a player can do afterwards

Open `/world` on a phone or a desk. Morning, a valley with nobody's town in it, one house, a fire, a small pile of food and wood, and two people with their hands. A marker stands over whoever is being
controlled. Hold a thumb or a key to walk, or tap a spot. Fell a tree, pick up the wood, put it down, put it in the store, plait a sack, build a cart, pick
berries, light a fire. Tap the other person to be them; the first one goes on working. It gets dark and people can sleep. Close it at any moment and it opens
where it was. The river can be waded at the shallows and nowhere else; nobody is over there yet.

## 1. Bring the branches together, in this order

Checked in a scratch copy: with 1 and 2 in, types and the build pass, `npm run check` and `npm run sweep` print what `main` prints, and both branches' own checks pass (**measured**).

1. Take pictures of `/` and `/play` with `site/scripts/ab.mjs` from `main`, before anything else, and one plain picture of `/days` the same way both times and on the same day: its seeds come from today's date, and `ab.mjs` is not made for it.
2. `claude/genesis-valley` (cfe89f0). It sits straight on `main`, no conflict. Wanted: `extras` and `untamed` in `src/scene.ts`, `src/homestead.ts`, the art in `src/art.ts`. `/valley` goes on working.
3. `claude/genesis-first-pictures` (af6b748 or later). It already holds all of `claude/genesis-founder-walk` (98a44de), so that one is not merged by itself. Three files conflict, one place in each but for `README.md`, which has two: `README.md`, `package.json`, `tsup.config.ts`. Keep both sides of each; in `package.json` keep one `sweep` line and mind the comma after it.
   Take pictures of its `/play` too, on the same day.
4. Take the pictures again. Not one pixel of `/`, `/play` or `/days` may differ from what `claude/genesis-founder-walk` gives for `/play` and `main` gives for the rest.

Nothing is taken from `claude/genesis-game-design` or any `sketch/` branch now. Later briefs name what they want from `sketch/frontier`.

## 2. Files made here

| File | What |
| --- | --- |
| `src/game/types.ts`, `core.ts`, `save.ts` | Section 3 of the foundation, and [the core](../core.md), copied |
| `src/game/offers.ts` | `Offers` with its plain answers |
| `src/game/land/survey.ts`, `wild.ts` | [The survey](../survey.md), copied: `surveyOf(m)` measures `m = generateMap(seed)`, and `wildMap(m, survey)` is what is drawn |
| `src/game/page/TheGame.tsx`, `device.ts`, `ground.ts`, `camera.ts`, `types.ts` | The page. `types.ts` holds section 6 of the foundation |
| `src/game/parts/all.ts`, `painters.ts`, `panels.ts`, `sheets.ts` | Every part of `PART_NAMES`, by name, written by `scripts/game/stubs.mjs` |
| `src/game/parts/<name>/…` | A stub for every part: version 0, empty lists. **Two are real:** `life` and `hands`. `homes` is a stub with a painter and a sheet for `homes/house`, so that there is a house to see; the `homes` session takes both over |
| `src/game/index.ts` | Types, core, save, offers, the list of parts. No page |
| `src/game/checks.ts` | For the checks only: all of `index.ts`, `surveyOf`, `wildMap` and the sheets |
| `scripts/game/lib.mjs`, `laws.mjs`, `tidy.mjs`, `land.check.mjs`, `life.check.mjs`, `hands.check.mjs`, `run.mjs` | `run.mjs` runs every `*.check.mjs`, the laws and `tidy`, side by side, in under a minute, after a build: they import `dist/game/checks.js` and nothing from `src/`. The Chromium law uses the `puppeteer-core` the site already has |
| `site/src/pages/world.astro` | The game's address, full screen |

**Changed once, here, and then by nobody:** `src/scene.ts` (one optional last argument of `renderGenesis`, `under?(ctx)`, called after the bridges and before the plants, for `Painter.ground`; left out, all is as it was), `src/light.ts` (a `Light` may give its own squash; left out, all is as it was), `package.json` (exports `./game` and `./TheGame`, script `check:game`), `tsup.config.ts` (three entries: the two, and `src/game/checks.ts`, which gives the checks the core, `surveyOf`, `wildMap`, the lists of rules and offers, and the sheets, and is not in `exports`), `src/Catalog.tsx` (one line that lists every part's sheets), `site/src/pages/catalog/[...slug].astro` if it needs it, `README.md` and `CLAUDE.md` (a section each).
`src/index.ts` is not touched.

## 3. How a world begins

The page makes a seed, the map and the survey, and `newWorld(seed, parts)`. Then come two entries at tick 0 and one at tick 1:

1. `world/survey` by `u0`. The land is there, and every part's `land` lays its places.
2. `life/begin` by `u0`, `d: { town: string, names: [string, string] }`, the town's name from the map's first site and two names from `life/words.ts` by `pickOf`. It does nothing when there is a town. `life` answers with these effects, in this order, so the names of new things are known:

| Effect | What |
| --- | --- |
| `thing` `life/store` | At `home`: 6 food, 4 wood. It is a pile on the ground, and there is nothing else. It is `` `x${w.next}` `` |
| `found` | The town, on that store. It is `` `t${w.next + 1}` `` |
| `thing` `homes/house` | 3 cells above (`v - 3`): 3 beds, `light: { r: 3, to: -1 }` |
| `thing` `hands/fire` | 2 cells to the right: `light: { r: 7, to: 7200 }`, which is 19 o'clock |
| `join`, twice | At `home`, `born: -400`, looks 0 and 1 |

All but the town belong to the town. Where a cell is shut, `stand`.

3. The page lives those to tick 1. Then, lived to tick 2, `world/be` by `u1` on one of `peopleOf(w)`, by `pickOf(seed, 'start', 'who', 0, 2)`. Neither is first in any other way. The save is made with `newSave` before the first entry, and all three are `put` and the world packed at once, before anything is stored: a tail that holds a survey is never lived when opening.

`Person.look` 0 to 3 are `hood`, `cap`, `kerchief` and `topknot` of `LOOKS`. `founder` is never used.

A thing may be **made** by any part under another part's kind; only the owner may `set` or remove it. `apply` allows it already.

## 4. The two parts that are real

**life** (`src/game/parts/life/`): meals, hunger, being down, death.

1. **A meal** is one load of food a day, eaten where somebody is. On each `hour`, for everybody in that land with `ate` before today who is not `still`, by number: 1 food from the first of `tables(w, p)` that has any, and `ate` is today. People of one trip share what they have; whoever is over the river with food in the arms eats that; whoever has none eats when they are next beside some.
   Then, for those who ate this hour: with `toil` of 12,000 or more, 1 more, and `toil` 12,000 less; there is none, and `hunger` goes up one instead, which by itself hurts nobody. That is one load for every second full day at the shaft, ten hours each. Then, with `hunger` over 0 and food left, 1 more, and `hunger` goes down one. So what was missed is eaten later and nothing is saved by going without.
   **Hunger.** At each `dawn`, whoever did not eat on the day that ended: `hunger` up one, 4 at most. One day behind makes them slower at everything, and every day more so (the pace has it). From 3 on it hurts as well, `how` `life/starved`: 3 health when it becomes 3, 4 each day after. A healthy person without a bite cannot stand after five days and dies on the sixth; one who was hurt before, sooner. Nobody leaves because of it.
   While the game is closed `hunger` does not rise past 2, whoever was past it stays there, and nobody is hurt by it.
   Whoever is steered is looked at every 20 ticks and not only on the hour, so walking up to food is enough. Everybody eats the same, children too, and so does somebody who is down.
2. **Health** does not come back by eating. It comes back by rest, and nobody who is hungry mends by rest.
3. **Down** is health 2 or less. It is not dead, not even at 0. They lie where they are.
4. **Carrying them:** the act `life/carry`, offered with rank 1 to anybody within 2.4 cells: `on` the cell they lie in, `data` the number in their name, `own: 1`, `need` twice the ticks of the walk to their town's store, `Math.ceil(cost / 50)`, with 40 added. If their town is in another land, it is the nearest bed or burning fire of this one instead of the store. If there is none, or it cannot be reached, the offer has `whyNot`, and nobody unsteered sets out. `done` looks whether they are still down and within 2.4 cells, moves both to that same place and gives a `deed` of 1. If no bed or burning fire stands within 3.4 cells of that store, they are carried to the nearest one that can be reached and not to the store. On a trip it is always the nearest. Food put down beside somebody who is down feeds them, and somebody unsteered brings 1 to whoever lies hungry.
5. **By themselves:** somebody unsteered who is well goes to fetch them (`next`), one for each, and at each `hour` the nearest is taken off what they are doing for it. Nobody goes for somebody who lies within 3.4 cells of a bed or a burning fire. In wave 0 they go without a light; the `night` part gives them one.
6. **At the first dawn more than 6 hours after they went down** they mend by 2 if a bed or a burning fire is within 3.4 cells, and die if not. While the game is closed neither happens: they lie there until somebody is back. Whoever has `hunger` 3 or more and did not eat that day dies whatever is near. Whoever ate that day mends whatever their `hunger` is, there and at every dawn after.
7. **One person left:** at the next dawn but one or two, by `roll`, or the first open one after, somebody joins at the store: 5 to 10 years old, name and look by `roll`. The day is kept in the slice, `{ comes: number }`, -1 for none.
8. **Nobody left:** the page says so and offers to let two new people come to the same land. That is `life/begin-again` by `u0`, with the same `d` as `life/begin`. It does nothing while anybody lives. It lays a new store with 6 food and 4 wood at the first town's place, or beside the old one, founds a town on it, and joins two people. Every house, heap and way stays where it is.

9. **Nobody can stand:** if all who are left are down or children, the page runs the ticks fast until somebody can be steered or nobody is left.

**hands** (`src/game/parts/hands/`): what anybody can do with their arms. Every distance is from the cell somebody stands on.

| Act | Offered | `on`, `need`, `own` | Result |
| --- | --- | --- | --- |
| `hands/fell` | A standing tree of the survey within 2.4 cells. Rank 5 | The tree's cell, 120. `data` is the tree's number | `fell`, and a `hands/heap` of the feller's town where they stand: 4 wood from a tall tree, 2 from another |
| `hands/forage` | On a `w` cell. Rank 6 | The cell, 1,800, own | 1 food into the arms, as far as there is room |
| `hands/hunt` | On a `w` cell, a spear in the hand. Rank 6 | The cell, 4,800, own | 3 food and 1 hide into the arms; what does not fit is a heap of theirs |
| `hands/sack` | On a `.` cell, no sack. Rank 9 | The cell, 300, own. From long grass, nothing to pay | `hand: 'sack'`; what was in the hand is laid down |
| `hands/pack` | 2 hide to hand, no backpack. Rank 6 | The cell, 600, own | The hides go, `back: 'pack'` |
| `hands/build-cart` | A cell open to carts, no thing with `room` within 2 cells, 16 wood to hand, 1 of it in the arms. Rank 8 | The cell, 3,200, up to 3 | The wood goes; a `hands/cart`, `room: 8`, `pull: 1`, the maker's town, and their trip's if they are on one |
| `hands/fire` | Open ground, 1 wood in the arms, no `hands/fire` within 3 cells. Rank 4 in the dark, else 8 | The cell, 60, own | `pay` 1 wood; a `hands/fire`, `light: { r: 7, to: w.t + 2400 }`, their town, `n: { by }`, the number in the lighter's name |
| `hands/relight` | A `hands/fire` within 2 cells with under 600 ticks left, 1 wood in the arms. Rank 3 | The fire, 20 | `pay` 1 wood, `burn` 2,400, `n.by` set |
| `hands/spear` | 1 wood in the arms, no spear in the hand. Rank 9 | The cell, 160, own | `pay` 1 wood, `hand: 'spear'` |

| Entry, through `Offer.give` | Offered | `d` | Answer |
| --- | --- | --- | --- |
| `hands/lift` | A heap, store or cart within 2 cells that holds something, and room in the arms. Rank 3 for a heap, 7 for a store | `{ at, what, n }` | A plan with one `take` |
| `hands/put` | Something in the arms. Rank 2 at a store or a cart of theirs, 8 on the ground | `{ at, what, n }`, `at: null` for the ground | A plan with one `put`; on the ground `goods` out of the arms and a `hands/heap` with `town: null`, so that nobody carries it off |
| `hands/hitch`, `hands/unhitch` | A thing with `pull` within 2 cells that nobody pulls; pulling. Rank 4 | `{ at }`, `{}` | A plan with one `hitch` or `unhitch` |
| `hands/rest` | In the dark, within 3 cells of a house or a burning fire, while `w.rules.homes` is 0. Rank 4 | `{ at }`, that thing | A plan with one `sleep` |
| `hands/take-up` | A `hands/lying` within 2 cells, nothing like it in the hand. Rank 6 | `{ at }` | It goes into the hand; a torch there is put out, a spear or a sack laid down |

- **Theirs** means their trip's if they are on one, else of the town they stay in, else of their own. **In the arms** counts what they pull as well, for lifting, putting down, fires and everything made here, so a cart is filled and emptied from the shaft. Children under 5 only forage, lift and put. A torch in the hand goes out when a sack or a spear is taken; a sack is not offered to somebody with a backpack or a shaft. `life/store` has no `room` and holds any amount.
- **A cart begun** by somebody within 2 cells is offered on its own cell, so that three can work on one.
- `why` and `whyNot` are the act's own name, and `hands/needs-wood`, `hands/needs-hide`, `hands/needs-spear`, `hands/arms-full`, `hands/no-way`.
- **To hand** means in the arms, else in stores, heaps and standing carts of theirs within 5 cells, by number. Whoever has the material can make the thing: no other condition, ever.
- **A sack in the hand is laid down like a spear.** What lies is `hands/lying`, `n: { what: 'spear' | 'sack' }`. `night` sends `hands/lay`, `d` the person, before it gives a torch.
- `hands/fell` is offered for one tree: the nearest, then the lowest number. Hitching steps the person to the cart.
- `hands/lift` and `hands/put` are one offer for each good, for as much as fits. `hands/down`, never offered, `own`, `need` 0, is how somebody unsteered puts all but `data` loads on the ground: `goods` and a `hands/heap` with their town.
- A fire that has burnt out stays and can be lit again. "Burning" always means `light.to` is later than now, or -1.
- Every entry looks for itself whether it is allowed: `on` near enough, there, not nonsense. The acts' `on`, `data` and `need` come from the offer, never from the entry.
- For `hands/rest` the part's `dawn`, while `w.rules.homes` is 0, heals whoever has `hunger` 0 and is at a `sleep` step: 2 in a house, 1 by a fire that still burns.
- Empty heaps go at the next `hour`.
- **When nobody steers them** (`next`), and always on the bank they stand on: pulling something, take it to the store if a cart can get there (`reach` with `'cart'`), else `unhitch`; something in the arms, take it to the store; food under 4 a person, forage; wood under 12, fetch a heap of their town or fell the nearest tree nobody is at, and carry it home, but never a tall tree within 3.4 cells of `narrows` nor a heap within 5 cells of `landing` or `narrows`; dark, `sleep` at the house or the fire; else stand by the fire, 100 ticks at a time. In all of this their town is `stays` if it is set. Forage takes three hours a load and is begun before 15. They tie no sack or pack and build no cart or spear here; they light the home fire again at dusk with 1 wood from the store. Whoever pulls: go to the store, `put` each good, `unhitch`, in one plan, and a cart of theirs left with something in it is fetched the same way where a cart can go. A store that cannot be reached: they gather, eat from their arms, and sleep by the nearest light, or where they are. Under 2 years old they only wait and sleep. Somebody on a trip is asked for none of it. Somebody whose store is on the other bank goes home first, with at most 1 load (`hands/down` with `data` 1), by whatever way `cost` finds. The `work` part is asked before `hands` once it lands.

## 5. The page

- Opens the newest world in `Device.list`. A new one is a line in the menu; its seed is a whole number from `crypto.getRandomValues`, in the page only.
- Opens on `places.over` and travels home in 3 seconds on an upright phone; on a wide screen it holds both.
- One marker, drawn by the page over `View.me`, the same for whoever it is. It slides to the new person in a third of a second. `drawPerson` with a `Look` from `LOOKS` by `Person.look`, never `founder` or its ring.
- Walking: a thumb anywhere on the lower left third, or arrow keys and WASD, through its own `headToward(x, y)`: the same sum as `maskToward` in `src/play.ts:1064`, but over `HEAD`, giving 1 to 16. `maskToward` itself gives key masks and must not be used. A tap on the ground is `world/go`. The page sends `stand(w, land, cell, mode)`, so a tap on water goes to its edge. While no trunk or bridge stands, a tap on the other bank goes to the nearest cell of their own bank; only from within 5 cells of any `:` cell does it go over. If `reach(w, land, here, cell, mode)` is false, they go to the nearest cell of their own bank that can be reached, by `apart2`, then the lowest number. A tap within 24 pixels of a person shows their card with **Be them**.
- One act button and one line of words, from the first of `offersOf`; a second button when there are two; the rest behind "more". An offer with `whyNot` is shown grey with that line. At least 48 pixels each. Keys: E or Enter the first, Q the second, Tab the next person, B **Be them**, Escape closes. A tap on a thing shows its name and what it holds. The four stats on the card: health, hunger, reputation, gear.
- A button or a tap ends a held heading. If the thumb is still down when the work ends, the page writes the heading again.
- Whoever is controlled is down: "cannot walk", and a button for the nearest who can. Somebody who is down counts as asleep.
- `News` of weight 2 and 3 is one line for 6 seconds; the last eight are behind a tap.
- `renderGenesis` paints a night of its own: keep `snap.t` at 12, let its `clock` run on, for water and flames, and give it `untamed`, with no `pan`, `strike` or `fire`, as `src/TheValley.tsx` does.
- The night: `paintNight` from `src/light.ts` after the frame, with the lights of every `Thing.light`; radius `35 * r` and squash a half, see section 6 of the foundation. A torch counts as r 3.4 cells.
- Everybody asleep: 14 ticks a frame, about 8 seconds a night, until somebody wakes or something is seen.
- Saves as the foundation says: `put` every 5 seconds and after every act, `pack` every 1,200 ticks and when hidden. Coming back after 20 minutes or more writes `world/away` by `u0`, packs, and gives `world/be` for whoever it was.
- `site` builds to files that work from any folder, with a `version.json`; what is in it is in [the phone](../phone.md). `Device.newer` compares it. A new version is used the next time the game is opened, never under an open world.

## 6. Checks, and the numbers that fail them

The laws in section 9 of the foundation, and:

| Check | Fails when |
| --- | --- |
| The store empty and food over the river only; food in the arms only; on a trip with a cart | Somebody eats from afar, or does not eat what is beside them |
| One missed day, two, three, and so on, for somebody healthy | The pace is not 85, 70, 55 and 40; they are down before the fifth dawn without food, or alive after the sixth |
| Five hungry days, then plenty | It takes other than one load and one day for each step back |
| Somebody pulls a cart for ten hours a day, ten days | They ate other than 15 loads, near or far |
| A sack, a backpack and a cart, each with full loads, then a torch or the shaft taken | A load is missing from the sum, or food goes to the ground while wood is kept |
| The land, 200 valleys | A place other than the tower is missing or cannot be reached; the far bank can be reached with `:` and `=` shut; a cart cannot get from home to the landing or the narrows; no tall tree stands within 3.4 cells of the narrows |
| Every offer, sent as the button sends it | It does nothing, or another person's act is done |
| Two people nobody touches, 100 valleys, 10 days near and far | Anybody is hungry, hurt or gone. With stand-ins nobody in 110, with 4 or 5 food left in the store after ten days (**measured**) |
| Somebody goes down 20 cells from home, at noon, at 20, at 1 and at 4, nobody steers, 100 valleys each | They are not home by the dawn that decides |
| In Chromium at 390 x 844 and 1280 x 800 | Walking, felling, lifting, putting down, being the other person, closing and opening again does not work with touch alone, or with keys alone |
| Frames | Under 50 a second on the desk size or 30 at the phone size with the processor slowed four times, by day |
| A crowd, 5,000 people and 500 of them on the screen, each on their own spot of the ground, by day and at night with 100 torches | The same numbers. An hour's beginning may hold one frame for 250 ms at the phone size; if it is longer, say so before anything is built on it. 1,000 is only measured, and written down |
| Reading the page's words | One of them calls anybody the founder, the hero or you as a person in the valley |

## 7. Must not touch

`gen.ts`, `types.ts`, `timeline.ts`, `daytype.ts`, `living.ts`, `ghost.ts`, `play.ts`, `TheGenesis.tsx`, `PastDays.tsx`, beyond what the merges bring. Nothing that crosses the river but the shallows as they are, no wolves, no torches, no orders: those have their own sessions.
