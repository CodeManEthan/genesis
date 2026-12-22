# Away

Wave 4. A town that nobody is watching stands on three marks: a roof for everybody, light that lasts, a closed side. What can happen to it can always be seen first. Whoever comes back gets one short account.

## What a player can do afterwards

Look at a town and see whether it will hold. Fence it, a piece at a time, or keep four spears in it. See boot prints and a thread of smoke where nobody lives, and decide: feed them, shut them out,
or go there by day and send them off. Close the game knowing what each town said, and read in five lines at most what happened and why.

## Files

Owns `src/game/parts/away/` (`rules.ts`, `words.ts`, `art.ts`, `paint.ts`, `panel.tsx`, `sheet.tsx`) and `scripts/game/away.check.mjs`.
**Reads:** the world, core (`mayWorsen`, `lands` in their order), the survey; `offers.homes.bedless`, `offers.wolves.roam`. **Offers:** `marks(w, town)`, `says(w, town)`: rules 1 to 4.
**Slice:** `{ left: Left | null; quiet: Tick; band: { town: TownId; camp: ThingId } | null }`, `{ left: null, quiet: 0, band: null }` when it is missing. `quiet`: until when no new raiders come.

```ts
interface Left { // the last absence
  at: Tick; to: Tick; // `World.away` as it was; the last hour lived in it
  said: Record<TownId, 'holds' | 'hurt' | 'falls'>; had: Record<TownId, Goods>; roofs: number; // on leaving
  seen: Tick; lines: { t: Tick; weight: 1 | 2 | 3; say: Say; why?: Say }[]; read: 0 | 1;
}
```

## Things and acts

| Kind | Where | What it is |
| --- | --- | --- |
| `away/fence` | A piece of the ring (rule 2) | `shut`: its cells. A gate has `n: { gate: 1 }` and no `shut`: everybody walks through, and raiders find it barred |
| `away/camp` | Rule 5 | The raiders' camp. `holds` what they took, `n: { many }`. From step 1 on `light: { r: 3, to: -1 }` |

| Act | Offered when | `on` | Ticks | Cost | Result |
| --- | --- | --- | --- | --- | --- |
| `away/fence` | Within 3.4 cells of a piece of a town's ring that does not stand; 1 wood in the arms, else `whyNot`. Rank 7 | The piece's cell, `data` its number | 240, `trade: 'builder'` | 1 wood | The piece |
| `away/pull-down` | Within 2.4 cells of a piece. Rank 8 | It | 60 | | `gone`, 1 wood in a heap |
| `away/give` | Within 4 cells of the camp, 6 meals, food or meat by `feeds`, in the arms, heaps or carts within 5 cells. Rank 2 | The camp | 40 | 6 food, or 4 meat, or loads of both that make 6 meals | They eat, and go. Rule 8 |
| `away/drive` | Hour 7 to 17, within 4 cells of the camp, as many grown people with spears within 8 cells as they are, each with health over 4. Rank 3 | The camp | 800 | None | Rule 8 |

What is missing is named in `whyNot`. Every `done` looks again.

## The three marks

1. **`marks`.**
   - `roof`: `homes.bedless` is 0.
   - `nights`: whole nights of light from now. Of the lights of 5 cells or more that burn within 8 cells of `at`, take the one that burns longest. With `d` the ticks to the next 6 in the morning and `left` what it still has: 0 if `left < d`, else `1 + floor((left - d) / DAY)`; 99 if it never goes out. To that is added what will be burnt without asking: 3 for each oil in the store for each such post with oil in it, rounded down over the posts; and, where `night` keeps the town's fire in (somebody bedless, wolves about and the far bank, or a sighting that names the town), 1 for each peat and 1 for each 3 wood, and 1 while somebody's `Plan.slot` is `night/watch-<town>`.
   - `closed`: rule 2 or rule 3.
2. **The ring** is the 96 cells 12 cells out from `at`, `max(abs(du), abs(dv)) = 12`, clockwise from the upper left corner: along the top, down the right, back along the bottom, up the left. Piece `k`, 0 to 23, is cells `4k` to `4k + 3`. Pieces with `k % 6 = 2` are gates, one on each side. A piece's cell is its first one that lies in the land.
   It shuts those of its cells that have the letter `.` or `w`, are open on foot, carry no thing and lie in no `way`. Before it is made, a flood from `at` looks whether every place, store and bed that could be walked to still can. If not, it is made as a gate.
   A piece with no such cell needs nothing: water, rock and the edge of the land do it. **When all 24 stand or need nothing, the side is closed.** At most 24 wood and 5,760 ticks.
3. **Or a guard.** As many grown people of the town, by `peopleOf(w, town)`, with a spear in the hand, not down, in its land, as raiders come in that land (rule 5): that also counts as closed. Four loads of wood and four people. That is the easy way, and it ends when one of them leaves or takes a torch.
4. **`says`.** What a town needs depends on where it is.
   - Home, which is the first town of all with somebody in it, and a town where nobody lives: always `holds`.
   - **Wolves can come** if `wolves.roam` says yes and the town is on the far bank: it needs `roof` and `nights` 1.
   - **Raiders can come** by rule 5: it needs all three.
   - Neither: `holds`.
   Nothing needed is missing: `holds`. One: `hurt`. More: `falls`.
   **`holds` is a promise for the whole absence.** On the first `hour` with the game closed `said` is written down. While `World.away` is the same as `left.at`, `marks` answers a roof, at least 1 night and a closed side for a town that said `holds`. So nothing done by this part or by `wolves` can touch it, however long it is.

## Raiders

5. **Who and when.** A handful of hungry people, 4, or 6 in rough country. **Never more because a town is rich or large.** They only come when people live in two towns or more, and never to home. How rough a land is: `pickOf(seed, 'away/rough', <land>, 0, 3)`: 0 nobody comes, 1 four come, 2 six come; for `l0_0` it is 1. None come to a town with a burning `tower/lamp` within 24 cells.
   On the `hour` that is 20, near and far, if `band` is null and `w.t` is past `quiet`: only in the land whose turn it is, number `pickOf(seed, 'away/land', 'w', day, <how many>)` of the lands in `landsOf(w)` where a town stands, one of its towns they can come to, by `pickOf(seed, 'away/which', <land>, day, <how many>)`. They find it if `pickOf(seed, 'away/road', <town>, day, 12)` is 0, or 0 or 1 if a light of 7 cells or more burns within 8 cells of its `at`. Light is safety and can be seen from far off.
   Then: the sighting `away/raiders`, always at step 0, and the camp: a cell 16 to 22 cells from `at`, by `pickOf` among those that are open, on the same bank, can be walked to, and have no thing within 3 cells. No such cell: they do not come.
   Every one in the world is one band: never two at once.
6. **What is seen, and what it does.** On each `hour` that is 21, if the town now has all three marks: `unsight`, the camp `gone`, `quiet` 6 days on, news of weight 1, `away/looked`: they looked at the fence and went on. Otherwise `worse`, if `mayWorsen` allows it, and with the game closed only as far as rule 9 says:

   | Step | What is seen | What it does |
   | --- | --- | --- |
   | 0 | Boot prints by the store, a thread of smoke | Nothing |
   | 1 | Their fire at night, people standing at the edge of the light | Nothing |
   | 2 | They come at night | Half the food and half the meat of the store, each rounded up, go into the camp's `holds`. If the town lacks two marks or more, the healthiest grown person there loses 3 health |
   | 3 | They come again | Only where two marks or more are lacking: half of everything else in the store, 2 health from each of the three healthiest with over 4, and the town is locked up: everybody there gets `live` home, and in the morning those nobody is steering walk there. Where one mark is lacking: they go, with what they have |

   Between two steps there is at least a night. After step 3, or when they go: what they hold is taken out by `goods` below zero, the camp is `gone`, `unsight`, `quiet` 6 days on.
   Houses and fences stay. The people can be sent back at any time.
7. **When a band is in sight**, at 20: everybody of that town with a spear, unsteered, in no squad, not down, gets a plan: go within 3 cells of the store, wait 1,200. A squad told to stay by the town, `lead/send` with `hold`, counts as a guard as long as it stands there. Nobody makes spears or fences unasked. News of weight 2 at step 0 and 3 from step 1, `away/seen`, with what the town lacks as `why`.
8. **Settling it.** All three marks. Or 6 meals of food or meat carried to them: they go, `quiet` 6 days, `deed` 1. Or drive them off: as many health as they are, taken 1 at a time from the healthiest; the camp is `gone`, so all they took lies there as a heap; `quiet` 16 days; `deed` 2 for whoever finished it, 1 for the others with spears; news of weight 3. A squad that is led there does it as `act`, all of them together. One person alone can feed them, or light and fence the place.
   They do nothing to anybody who walks past.

## Closed

9. What may happen while the game is closed is still being decided, and the core holds nothing back. **This part's own rule for now**, asked by `w.away !== null` before every `worse`: raiders first seen while closed (`since` not before `w.away`) stay prints and smoke, however long it is. Where they were already seen on leaving they come as far as step 2, once, and wait in their camp with what they took. Step 3 needs somebody to be there. Closed, this part never gives `die` or `leave`, and takes no health that would leave anybody down.
   **In the early trial**, with a stand-in for tracks and raiders in one: in 8 of 8 valleys with an unlit second town, a sighting first made while away stayed at step 0 for a week and for two months. One already at step 1 on leaving moved to step 2 only: half the food was gone, one person was hurt by 3, and nobody died or left (**measured** there). Raiders with a camp were never tried.
10. **The account.** On each `hour` with the game closed, news of weight 2 or 3 since `seen` is put into `lines`, twelve at most, the lightest and then the oldest thrown out first. The news list itself forgets after 8 days, so this cannot be read off it later. On the first `tick` with the game open again the rest is added and `to` is set.
    The page then shows, once, in slot `whole`, five lines at most: how many days went by; up to three of `lines`, the heaviest first, each with its why; and what to look at first: the sighting with the highest step, else the town that lacks most, else somebody waiting. If nothing happened: what was built, `roofs` then and now, and what came into the stores, against `had`. The entry `away/read` sets `read` 1 and it is gone. Under 20 minutes there is no entry and no account.

## Those nobody is steering

11. Task `away/fence-<town>`, 2 hands, rank 5, `trade: 'builder'`, for `work`, once one piece stands and another is missing: go to the store, take 2 wood, go to the nearest missing piece by `cost`, fence, go to the next, fence. In sight of a band it has rank 3.

**The panel**, slot `town`: the three marks as pictures, the nights as lamps, five at most and then a number, and the word it says, with what is missing. Slot `whole` has the same line for every town, those that do not hold first, eight at a time; a tap goes there.

## Art

**Used:** `buildFence` with `'l'` and `'r'`, `buildDrystone` where a piece touches rock, `buildLamp`, `buildCampfire` in `src/art.ts`; `drawTracks` with `kind: 'boot'`, `drawFire` `'low'`, `drawShelter` for the camp in `src/art-first.ts`; `drawPerson` with `LOOKS` in greys, `load: 'sack'` going, `act: 'sit'` in camp, in `src/art-people.ts`.
**New, in `away/art.ts`:** a gate, open by day and barred at night; a fence piece half built; smoke over trees; grey cloaks for raiders, so that nobody takes them for people of a town; a house with a bar across its door; the three marks, 16 pixels, there and missing.
The ring still to be built is drawn as stakes only for somebody within 14 cells who has wood in the arms. Each is a `Pic`, given as a `Stamp`. The wide view shows none of it but the light of their camp.
All of it goes on `sheet.tsx`, each step by day and by night.

## Checks (`away.check.mjs`)

| Check, 100 valleys unless it says | Fails when |
| --- | --- |
| One town, 200 days, open and closed, whatever its size | A raider |
| Two towns, 100 days, stores of 10 and of 300, 3 people and 30 | How often they come differs by more than 1 in 5, or how many they are differs at all |
| Every harm, open and closed | It has no sighting at the step before it for at least 12 hours |
| Towns that said `holds`, away for a night, a week, two months, a year | One load, one health or one person is lost to anything named in rule 4 |
| Fifty towns in nine valleys, 200 days | More than one band at a time, or they come more than twice as often as to two towns |
| Unlit second town, nothing seen on leaving, a week and two months, 8 valleys | A step over 0 |
| The same with step 1 on leaving | Other than step 2, or more than half of what there is to eat; anybody gone, down or dead |
| The ring at `meadow` and at 200 other places | It is not closed after all pieces, takes over 24 wood, or a place that could be reached no longer can |
| A lit town against a dark one, 400 days | The lit one is not found more often |
| Each of the ways of rule 8, by the fewest who can | It does not end it |
| A town that fell | Anybody died of it, a house is gone, or people cannot be sent back |
| The account after each absence | It says something that the log does not bear out, leaves out a loss of weight 3, or comes twice |
| `homes`, `wolves` at version 0 | It throws |

## Must not touch

The foundation, lights and who feeds them (`night`), beds (`homes`), wolves' steps (`wolves`), `Town.keeps`. Nothing that comes in numbers, nothing that grows with what is owned, no walls of stone, no list of enemies. Home is never touched.
