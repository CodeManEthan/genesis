# Wave 0: the floor

One session, alone. Everything else is built on what this leaves behind. Read [the foundation](../foundation.md) first; every type and rule named here is there.

## What a player can do afterwards

Open `/world` on a phone or a desk. Morning, a valley with nobody's town in it, one house, a fire, a loaded handcart and two people. A marker stands over whoever is being
controlled. Hold a thumb or a key to walk, or tap a spot. Fell a tree, pick up the wood, put it down, put it in the store, pull the cart, pick
berries, light a fire. Tap the other person to be them; the first one goes on working. It gets dark and people can sleep. Close it at any moment and it opens
where it was. The river can be waded at the shallows and nowhere else; nobody is over there yet.

## 1. Bring the branches together, in this order

Checked in a scratch copy: with 1 and 2 in, types and the build pass, `npm run check` and `npm run sweep` print what `main` prints, and both branches' own checks pass (**measured**).

1. Take pictures of `/` and `/play` with `site/scripts/ab.mjs` from `main`, before anything else, and one plain picture of `/days` the same way both times and on the same day: its seeds come from today's date, and `ab.mjs` is not made for it.
2. `claude/genesis-valley` (cfe89f0). It sits straight on `main`, no conflict. Wanted: `extras` and `untamed` in `src/scene.ts`, `src/homestead.ts`, the art in `src/art.ts`. `/valley` goes on working.
3. `claude/genesis-first-pictures` (af6b748 or later). It already holds all of `claude/genesis-founder-walk` (98a44de), so that one is not merged by itself. Three files conflict, one place in each but for `README.md`, which has two: `README.md`, `package.json`, `tsup.config.ts`. Keep both sides of each; in `package.json` keep one `sweep` line and mind the comma after it.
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
| `scripts/game/lib.mjs`, `laws.mjs`, `tidy.mjs`, `land.check.mjs`, `life.check.mjs`, `hands.check.mjs`, `run.mjs` | `run.mjs` runs every `*.check.mjs`, the laws and `tidy`, side by side, in under a minute |
| `site/src/pages/world.astro` | The game's address, full screen |

**Changed once, here, and then by nobody:** `src/light.ts` (a `Light` may give its own squash; left out, all is as it was), `package.json` (exports `./game` and `./TheGame`, script `check:game`), `tsup.config.ts` (the two entries), `src/Catalog.tsx` (one line that lists every part's sheets), `site/src/pages/catalog/[...slug].astro` if it needs it, `README.md` and `CLAUDE.md` (a section each).
`src/index.ts` is not touched.

## 3. How a world begins

The page makes a seed, the map and the survey, and `newWorld(seed, parts)`. Then come two entries at tick 0 and one at tick 1:

1. `world/survey` by `u0`. The land is there, and every part's `land` lays its places.
2. `life/begin` by `u0`, `d: { town: string, names: [string, string] }`, the town's name from the map's first site and two names from `life/words.ts` by `pickOf`. It does nothing when there is a town. `life` answers with these effects, in this order, so the names of new things are known:

| Effect | What |
| --- | --- |
| `thing` `life/store` | At `home`: 10 food, 4 wood. It is `` `x${w.next}` `` |
| `found` | The town, on that store. It is `` `t${w.next + 1}` `` |
| `thing` `homes/house` | 3 cells above (`v - 3`): 3 beds, `light: { r: 3, to: -1 }` |
| `thing` `hands/cart` | 3 cells to the right, `stand` in `'cart'` mode: `room: 8`, `pull: 1`, 4 food and 4 wood |
| `thing` `hands/fire` | 2 cells to the right: `light: { r: 7, to: 7200 }`, which is 19 o'clock |
| `join`, twice | At `home`, `born: -400`, looks 0 and 1 |

All but the town belong to the town. Where a cell is shut, `stand`.

3. The page lives those to tick 1. Then `world/be` by `u1` on one of `peopleOf(w)`, by `pickOf(seed, 'start', 'who', 0, 2)`. Neither is first in any other way. The save is made with `newSave` before the first entry, and all three are `put` and the world packed at once, before anything is stored: a tail that holds a survey is never lived when opening.

`Person.look` 0 to 3 are `hood`, `cap`, `kerchief` and `topknot` of `LOOKS`. `founder` is never used.

A thing may be **made** by any part under another part's kind; only the owner may `set` or remove it. `apply` allows it already.

## 4. The two parts that are real

**life** (`src/game/parts/life/`): meals, hunger, being down, death.

1. **A meal.** At each `dawn` everybody takes 1 food from their town's store, by number, and `hunger` goes to 0. None left: `hunger` goes up one. At 2 they are slow (the pace has it). At 3 they leave at the next dawn (`leave`, how `life/hungry`), if more than two people are left. While the game is closed `hunger` never passes 2.
2. **Health** does not come back by eating. It comes back by rest, and nobody who is hungry mends by rest.
3. **Down** is health 2 or less. It is not dead, not even at 0. They lie where they are.
4. **Carrying them:** the act `life/carry`, offered with rank 1 to anybody within 2.4 cells: `on` the cell they lie in, `data` the number in their name, `own: 1`, `need` twice the ticks of the walk to their town's store, `Math.ceil(cost / 50)`, and 40. If their town is in another land, it is the nearest bed or burning fire of this one instead of the store. If there is none, or it cannot be reached, the offer has `whyNot`, and nobody unsteered sets out. `done` looks whether they are still down and within 2.4 cells, moves both to the store and gives a `deed` of 1.
5. **By themselves:** somebody unsteered who is well goes to fetch them (`next`), one for each, and at each `hour` the nearest is taken off what they are doing for it. Nobody goes for somebody who lies within 3.4 cells of a bed or a burning fire. In wave 0 they go without a light; the `night` part gives them one.
6. **At the first dawn more than an hour after they went down** they mend by 2 if a bed or a burning fire is within 3.4 cells, and die if not. Not while the game is closed: then they lie there until somebody is back.
7. **One person left:** at the next dawn but one or two, by `roll`, or the first open one after, somebody joins at the store: 5 to 10 years old, name and look by `roll`. The day is kept in the slice, `{ comes: number }`, -1 for none.
8. **Nobody left:** the page says so and offers to let two new people come to the same land. That is `life/begin-again` by `u0`, with the same `d` as `life/begin`. It does nothing while anybody lives. It lays a new store with 10 food and 4 wood at the first town's place, or beside the old one, founds a town on it, and joins two people. Every house, heap and way stays where it is.

**hands** (`src/game/parts/hands/`): what anybody can do with their arms. Every distance is from the cell somebody stands on.

| Act | Offered | `on`, `need`, `own` | Result |
| --- | --- | --- | --- |
| `hands/fell` | A standing tree of the survey within 2.4 cells. Rank 5 | The tree's cell, 120. `data` is the tree's number | `fell`, and a `hands/heap` of the feller's town where they stand: 4 wood from a tall tree, 2 from another |
| `hands/forage` | On a `w` cell. Rank 6 | The cell, 480, own | 2 food into the arms, 1 for a child, as far as there is room |
| `hands/fire` | Open ground, 1 wood in the arms, no `hands/fire` within 3 cells. Rank 4 in the dark, else 8 | The cell, 60, own | `pay` 1 wood; a `hands/fire`, `light: { r: 7, to: w.t + 2400 }`, their town, `n: { by }`, the number in the lighter's name |
| `hands/relight` | A `hands/fire` within 2 cells with under 600 ticks left, 1 wood in the arms. Rank 3 | The fire, 20 | `pay` 1 wood, `burn` 2,400, `n.by` set |
| `hands/spear` | 1 wood in the arms, no spear in the hand. Rank 9 | The cell, 160, own | `pay` 1 wood, `hand: 'spear'` |

| Entry, through `Offer.give` | Offered | `d` | Answer |
| --- | --- | --- | --- |
| `hands/lift` | A heap, store or cart within 2 cells that holds something, and room in the arms. Rank 3 for a heap, 7 for a store | `{ at, what, n }` | A plan with one `take` |
| `hands/put` | Something in the arms. Rank 2 at a store or a cart of theirs, 8 on the ground | `{ at, what, n }`, `at: null` for the ground | A plan with one `put`; on the ground `goods` out of the arms and a `hands/heap` with `town: null`, so that nobody carries it off |
| `hands/hitch`, `hands/unhitch` | A thing with `pull` within 2 cells that nobody pulls; pulling. Rank 4 | `{ at }`, `{}` | A plan with one `hitch` or `unhitch` |
| `hands/rest` | In the dark, within 3 cells of a house or a burning fire, while `w.rules.homes` is 0. Rank 4 | `{ at }`, that thing | A plan with one `sleep` |
| `hands/take-spear` | A `hands/spear-lying` within 2 cells, no spear. Rank 6 | `{ at }` | It goes, `hand: 'spear'`; a torch in the hand is put out |

- `hands/fell` is offered for one tree: the nearest, then the lowest number. Hitching steps the person to the cart.
- Every entry looks for itself whether it is allowed: `on` near enough, there, not nonsense. The acts' `on`, `data` and `need` come from the offer, never from the entry.
- For `hands/rest` the part's `dawn`, while `w.rules.homes` is 0, heals whoever is at a `sleep` step: 2 in a house, 1 by a fire that still burns.
- Whoever has a spear and takes a torch leaves the spear as `hands/spear-lying`, where they stand. The `night` part sends `hands/lay-spear` by `ask` for that, `d` the person.
- Empty heaps go at the next `hour`.
- **When nobody steers them** (`next`), and always on the bank they stand on: pulling something, take it to the store if a cart can get there (`reach` with `'cart'`), else `unhitch`; something in the arms, take it to the store; food under 3 a person, forage; wood under 12, fetch a heap of their town or fell the nearest tree nobody is at, and carry it home; dark, `sleep` at the house or the fire; else stand by the fire, 100 ticks at a time. Somebody whose store is on the other bank goes home first, with at most 1 load, by whatever way `cost` finds. The `work` part is asked before `hands` once it lands.

## 5. The page

- Opens on the far fire's place and travels home in 3 seconds on an upright phone; on a wide screen it holds both.
- One marker, drawn by the page over `View.me`, the same for whoever it is. It slides to the new person in a third of a second. `drawPerson` with a `Look` from `LOOKS` by `Person.look`, never `founder` or its ring.
- Walking: a thumb anywhere on the lower left third, or arrow keys and WASD, through its own `headToward(x, y)`: the same sum as `maskToward` in `src/play.ts:1064`, but over `HEAD`, giving 1 to 16. `maskToward` itself gives key masks and must not be used. A tap on the ground is `world/go`. A tap within 24 pixels of a person shows their card with **Be them**.
- One act button and one line of words, from the first of `offersOf`; a second button when there are two; the rest behind "more". An offer with `whyNot` is shown grey with that line. At least 48 pixels each. The four stats on the card: health, hunger, reputation, gear.
- A button or a tap ends a held heading. If the thumb is still down when the work ends, the page writes the heading again.
- The night: `paintNight` from `src/light.ts` after the frame, with the lights of every `Thing.light`; radius `35 * r` and squash a half, see section 6 of the foundation. A torch counts as r 3.4 cells.
- Everybody asleep: 14 ticks a frame, about 8 seconds a night, until somebody wakes or something is seen.
- Saves as the foundation says: `put` every 5 seconds and after every act, `pack` every 1,200 ticks and when hidden. Coming back after 20 minutes or more writes `world/away` by `u0`, packs, and gives `world/be` for whoever it was.
- `site` builds to files that work from any folder, with a `version.json`; what is in it is in [the phone](../phone.md). `Device.newer` compares it. A new version is used the next time the game is opened, never under an open world.

## 6. Checks, and the numbers that fail them

The laws in section 9 of the foundation, and:

| Check | Fails when |
| --- | --- |
| The land, 200 valleys | A place other than the tower is missing or cannot be reached; the far bank can be reached with `:` and `=` shut; a cart cannot get from home to the landing or the narrows; no tall tree stands within 3.4 cells of the narrows |
| Every offer, sent as the button sends it | It does nothing, or another person's act is done |
| Two people nobody touches, 100 valleys, 10 days near and far | Anybody is hungry, hurt or gone |
| Somebody goes down 20 cells from home at noon, nobody steers, 100 valleys | They are not home by the next dawn |
| In Chromium at 390 x 844 and 1280 x 800 | Walking, felling, lifting, putting down, being the other person, closing and opening again does not work with touch alone, or with keys alone |
| Frames | Under 50 a second on the desk size or 30 at the phone size with the processor slowed four times, by day |
| Reading the page's words | One of them calls anybody the founder, the hero or you as a person in the valley |

## 7. Must not touch

`gen.ts`, `types.ts`, `timeline.ts`, `daytype.ts`, `living.ts`, `ghost.ts`, `play.ts`, `TheGenesis.tsx`, `PastDays.tsx`, beyond what the merges bring. Nothing that crosses the river but the shallows as they are, no wolves, no torches, no orders: those have their own sessions.
