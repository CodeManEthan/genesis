# Food

Wave 5. Fields. Berries and fish feed a handful. More mouths want ground that is worked, and a dry place for what comes off it.

## What a player can do afterwards

Turn a piece of open ground, sow it with a load of the town's own food, and go and do something else. Come back to standing corn, cut it, and carry it
home. Put a field by the house, or a better one on black soil far off and haul from there. Build a granary when the sacks begin to stand out in the wet.

## Files

Owns `src/game/parts/food/` (`rules.ts`, `words.ts`, `art.ts`, `paint.ts`, `sheet.tsx`) and `scripts/game/food.check.mjs`.
**Reads:** the world, core, the survey's `meadow`, its ground letters and trees, `sideOf`; `offers.work.lacks`, `offers.life.eats`. **Offers:** `fields(w, town)`, every `food/field` of that town, by number.
**Slice:** `{ first: 0 | 1; wet: Record<TownId, number> }`, begins as `{ first: 0, wet: {} }`: whether anything was ever cut; the day a town last said that food was going bad. Given on the first `hour`; `upgrade` gives the same to an older world.

## Things and acts

| Kind | Where | What it is |
| --- | --- | --- |
| `food/field` | Its middle cell | Covers the 13 cells with `abs(du) + abs(dv) <= 2`. Open to feet and carts. `n: { gives, sown }`, `sown` the tick it was sown or -1 for bare. Cut corn lies in its `holds` |
| `food/granary` | Its cell | Holds nothing itself. It keeps the store beside it dry |

`food/gather` is not an act. It is an entry the button sends (`Offer.give`), `d: { at }`: the answer is a plan with one `take` of 99 food off that field. `take` fills the cart first, then the arms.
Breaking, sowing, cutting and leaving are `trade: 'forager'`, the granary `'builder'`.

| Act or entry | Offered | `on` | Ticks | Cost | Result |
| --- | --- | --- | --- | --- | --- |
| `food/break` | On a cell where a field fits (rule 1) | That cell | 12,000, up to 4 people | None | A bare field of the worker's town |
| `food/sow` | Within 3 cells of a bare, empty field | The field | 1,600 | 1 food in the arms | `sown` becomes now |
| `food/cut` | Within 3 cells of a ripe field | The field | 3,200, up to 2 | None | `goods` of `gives` food on the field, `sown` -1 |
| `food/gather` | Within 3 cells of a field that holds food, with room in the arms or the cart | The field | 10 | None | As much as fits |
| `food/leave` | Within 3 cells of a bare, empty field | The field | 200 | None | `gone`. Grass again |
| `food/granary` | A cell 3 to 6 cells from the town's store, rule 1's test with a ring of 1 cell | That cell | 4,000, up to 3 | 20 wood from the store | The granary |

With no food in the arms `food/sow` is still offered, with `whyNot` "One load of food is the seed". With a master forager's kept seed, `jobs/seed`, within 3 cells, that is used up and no food is. `food/granary` says the same of wood. Ranks: `gather` 3, `cut`, `sow` and an unfinished granary 4, `leave` 8, `break` and a new granary 9.
`ready` is false for `sow` without the seed and for `granary` without the wood in the store: the work done is kept. No act here is `own`; people share it. Every `done` looks again: the ground still fits, the field is still bare or still ripe. If not, it gives [].

## Rules

1. **Where a field fits.** All 13 cells are `.` or `w`, open on foot, with no standing tree on any of them; no thing with `beds`, `holds`, `shut` or `way`, and no `homes/site`, within 3 cells of the middle; every other field's middle at least 5 away by `abs(du) + abs(dv)`; the town's store within 30 cells and reachable. `homes` keeps its houses off the cells of a field. Felling a wood makes room for a field.
2. **What it gives.** 18 food within 14 cells of `meadow`; else 14 with a `~` cell within 5 cells; else 12. Looked up once, when it is broken, and kept in `gives`. No `meadow` in this land: the first line falls away.
3. **Ripe** 3 days after sowing: `w.t >= sown + 43,200`. In every season alike. Ripe corn stands until somebody cuts it and loses nothing. One field feeds about two and a half people at 12, four at 18.
4. **Gathering goes on.** `hands/forage` stays as it is: no field, no seed, 1,800 ticks for each load. That is the easy way. A field costs two people most of a day first. Then a crop is 4,800 ticks of work for 11 loads and the seed, and with the breaking and the carrying in it a field is meant to stay about twice as good as the woods. Worked out, it lies between two and three times. **It was not tried.** If the check below finds more, cutting is what should cost more. Nobody is told to change over.
5. **Going bad.** At each dawn, after the meal and only while the game is open, one load in ten of the food and meat a store holds above its **dry room** is lost, rounded down (`goods`, below zero), the food first. Dry room is 24, and 60 more for each granary within 8 cells of the store, two at most. A town says so at most once in 8 days: news of weight 1, `food/wet`.
6. **Unsteered people** get these through `tasks`, each with the `trade` of its act, and `work` hands them out by day:

| Task | When | Steps | Hands | Rank |
| --- | --- | --- | --- | --- |
| `food/cut-<id>` | A ripe field | go, cut, take, go to the store, put | 2 | 1 while the store has fewer meals, food and meat by `feeds`, than twice `eats`, else 4 |
| `food/bring-<id>` | A field holds food | go, take, go to the store, put | One for each 2 loads, 3 at most | The same |
| `food/sow-<id>` | Bare and empty, and the store has more than one meal for each person, and 1 food | go to the store, take 1, go, sow | 1 | 5 |
| `food/break-<town>` | `lacks` names food, and people x 2 are more than fields x 5 | go, break | 2 | 6 |

   For `food/break` the cell is the first that fits, by rings outward from 5 to 14 cells round the town's `at`, always in the order of `stand`. None fits: no task. A granary is never begun unasked; one a player has begun is a task (`food/granary-<town>`, go, `food/granary`; 2 hands, rank 5) while its `doneKey` is in `World.done` and the wood is in the store.
   At rank 1 these come before foraging, because `food/` stands before `forage/`. Tasks are only for fields on the store's own bank. A field over the water is worked by a town over there, or by people who are steered or led.
7. **The first corn** ever cut: `deed` 1 for whoever cut it, news of weight 2, `food/first`.
8. **Near, far, closed.** Everything is a tick number or an act, so nothing but the hour somebody gets there differs. Closed, by this part's own rule, people cut, carry and sow as they do by day, and nothing goes bad.
9. **Alone:** one person can do all of it. **No town of theirs** cannot happen: everybody has one.
10. **Seasons** are a colour. `floor((dayOf(t) % 48) / 12)`: spring, summer, autumn, winter. No rule asks for it.

## Art

**Used, `src/art.ts`:** `drawTilled` at the four tiles of a field for bare ground (its `frost` in winter), and for ground being broken as many of the four as the work in `World.done` has reached; `buildCropSprout` on the first day after sowing, `buildCropRow` until ripe, `buildCropTall` when ripe, all with the field's number as `seed`; `buildHayCock`, up to 3, for cut corn lying there; `buildStructure` with role `'granary'`, `w` 28, 1 floor, roof `'thatch'`, `progress` from the work done; `drawSack` beside the store, one for each 6 loads over the dry room, up to 4, with `wet` true. `src/art-people.ts`: `drawPerson` with `act: 'gather'` for sowing and cutting, `'hammer'` for the granary, `load: 'sack'`.
**New, `food/art.ts`:** a digging stroke with a stick; the wash of a season, one flat colour over the ground and under everything standing: spring `#8fcf6a` at 0.06, summer none, autumn `#d99a3a` at 0.12, winter `#dfe8ee` at 0.28. It fades over the first day of a season.
Everything is given as a `Stamp` of a `Pic`, for `close` and `middle`. The wash of the season is one more `Stamp` in `ground`, and `wide` has nothing else of this part.
Every stage in all four seasons is on `sheet.tsx`.

## Checks (`food.check.mjs`)

| Check, 100 valleys unless it says | Fails when |
| --- | --- |
| 6 unsteered people with 3 fields and 30 food, foraging switched off, 40 days | Anybody is past hunger 1 after day 6 |
| 12 people, "keep 30 food", 30 days, beginning with none broken | Fewer than 4 or more than 5 fields |
| Hand-ticks for each load brought home, walking and carrying in it: field within 10 cells against foraging, 20 days | The field takes more than 60 of 100, or fewer than 33 |
| Black soil at the meadow against a home field, hauled home over a raft with a cart | It never wins, or always wins, over 100 valleys |
| The same 20 days near and far | Food differs by more than 4 loads a person |
| Away 21 days | A field stands ripe that somebody could reach, a load went bad, or a load is missing from the sum |
| 200 random orders of breaking, felling and building | A field lies on a tree, a house or another field |
| A year with nobody told anything, all four seasons | A crop differs by season |
| `work` at version 0 | It throws. A steered person can still do every act |

## Must not touch

`hands/forage`, meals and hunger (`life`), handing out tasks (`work`), what a town is good at (`meadow`). No animals are kept, no weather that ruins a crop, no second kind of crop, no bread. Meat comes from hunting and nowhere else. No season is ever asked for by a rule.
