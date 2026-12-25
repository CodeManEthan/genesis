# The old tower

Wave 3. A stump of dressed stone, more than 20 tiles from home in the middle valley, with its doorway choked. Somebody inside answers. It is halfway to everywhere: a door to sleep behind, far from home.

Two valleys in three have one (**measured**, 66%). In the others nothing here is made, nothing is said about it, and nothing depends on it.

## What a player can do afterwards

See a small fire in a ruin on some nights and bats at dusk. Call, and be answered. Shift the stones and let a traveller out, a builder, and say whether they may come along. Sleep there. Carry timber
and withies up and put a roof on. Set a light on top that can be seen from most of the valley.

## Files

Owns `src/game/parts/tower/` (`rules.ts`, `words.ts`, `art.ts`, `paint.ts`, `sheet.tsx`) and `scripts/game/tower.check.mjs`.
**Reads:** the world, core, the survey's `tower`; `offers.work.lacks`, `offers.jobs.makes`. **Offers:** none.
**Slice:** `{ [land]: { small: number; open: 0 | 1; roof: 0 | 1; out: 0 | 1; called: 0 | 1; ours: 0 | 1 } }`. `small`: small stones shifted, 0 to 4. `out`: the traveller has come along. `ours`: rule 6 has come. A missing slice reads as `{}`. The part's `land` writes the record, all 0, and makes the ruin and the traveller.

## Things and acts

The **step** `S` is the survey's `tower`: open ground. The tower is the 3 x 3 cells above it on the screen, `u` -1 to 1 and `v` -3 to -1 from `S`, all shut. Nobody walks inside; everything is done at the step.

| Kind | Where | What it is |
| --- | --- | --- |
| `tower/ruin` | `S` | `shut`: the nine cells. `beds: 0`, later 2, then 3 or 4. `n.grade` once it has a roof |
| `tower/traveller` | `S` | Whoever is inside, and once it is open, whoever sits by the step. Not a person yet. `n: { look: 3 }`, now and then a `light` |
| `tower/lamp` | `S` | The light on top. `light: { r: 7, to }`, `n: { oil }` |

All have `rank` 2 but `tower/roof`, which has 3. None is `own`. Shifting, rolling and the roof are `trade: 'builder'`.

| Act | Offered when | `on` | Ticks | Cost | Result |
| --- | --- | --- | --- | --- | --- |
| `tower/call` | Within 5 cells of `S`, `called` 0, `out` 0 | `S` | 20 | | `called` 1, and an answer: news of weight 1, `tower/answers` |
| `tower/shift` | Within 2.4 cells of `S`, `small` under 4 | `S` | 750 | None | `small` one more |
| `tower/roll` | Within 2.4 cells, `small` 4, `open` 0; a second grown person, not down, within 3 cells, or 1 wood in the arms as a pole, which is kept | `S` | 1,000 | None | `open` 1 (rule 1) |
| `tower/roof` | Within 2.4 cells, `open` 1, `roof` 0 | The ruin | 3,200, up to 4 people | 12 wood and 3 withies | `roof` 1, `beds` 4, or 3 when it is rough, `light: { r: 3, to: -1 }` |
| `tower/lamp` | Within 2.4 cells, `roof` 1, no lamp yet | `S` | 60 | `data` 1: 1 oil. `data` 0: 1 wood | The lamp, burning 43,200 ticks on oil, 2,400 on wood |
| `tower/fill` | Within 2.4 cells of a lamp with under 600 ticks left | The lamp | 40 | The same | `burn` by the same, and `n.oil` |

Costs lie in the arms or in heaps, stores or carts within 5 cells of `S`. `ready` adds them up (`whereIs` for a cart) and is false while any is short, or while `tower/roll` has neither a pole nor a second person: the work is kept. `done` takes them with one `goods` for each holder, the nearest first, then by number. Where something is missing the offer is there with a `whyNot` that names it. Every `done` looks again.

**The grade** of the roof is `offers.jobs.makes(w, who, 'tower/roof')` of whoever finishes it. The entry `tower/sound`, `d` the ruin, from `u0` only: a rough roof becomes sound, and `beds` 4.

**The yes:** once `open` is 1 and `out` 0, within 5 cells of `S`, an offer of `rank` 1 with `give: { k: 'tower/come', d: {} }`, "Come along with us". The entry looks at the same again: rule 2. Its `act` is `{ kind: 'tower/come', on: S, need: 0 }`; only the entry is ever used.

## Rules

1. **Clearing a corner** is 4,000 ticks, 200 hand-seconds: four small stones and the big one. Anybody can do it alone with a pole. When it opens: `beds` 2; `deed` 2 for whoever opened it and 1 for everybody else within 8 cells; news of weight 3, `tower/open`. The traveller comes out and sits by the step.
2. **They come along** only when the player says yes. `tower/come` answers: `join` at `S`, a name from this part's `words.ts` and a trait by `roll`, born 500 days before today, look 3, to the town of whoever is being controlled; `jobs/knows` by `ask`, `{ who, job: 'builder', points: 48 }`, where `who` is `` `p${w.next}` `` as it was before the `join`, which comes first; `tower/traveller` is `gone`, `out` 1; news of weight 3, `tower/came`, with how many beds that town has and how many people. They are at level 5 in building, with no profession set: made a builder by the player they build soundly from the first day, and beside them others learn sooner. Nobody unsteered says yes.
   **They wait** as long as it takes, inside or out, with water and a little food, and are never hurt, hungry or in danger. On the `hour` that is 20, near and far, if `out` is 0 and `pickOf(seed, 'tower', land, day, 3)` is 0: a small fire, `light: { r: 3, to: w.t + 3,600 }`. When somebody is within 12 cells, and it is still choked, the painter draws a hand at the gap.
3. **The corner** is dry and out of the wind: two sleep there as in a bed, with nothing to feed and nobody awake. It gives no light, and `wolves` leaves alone whoever is within 3 cells of a thing with beds.
   **The roof** makes it four beds, or three, and a door that shuts.
4. **Whose beds.** `town` stays null: anybody may use these beds, and they are never counted among a town's, so nobody at home gives up building because of them. Lying down is `homes`' affair, steered or not.
5. **The light on top** stands for a light as high as the tower: its ring at the foot is 7 cells, and it is drawn so that its spark is seen from anywhere in the land. It shows the way and makes the foot safe. That it also gives full pace within 12 tiles is left out because `paceOf` cannot be told.
6. **It is over** when the doorway is open and somebody has slept there: asked in the part's `dawn`, somebody whose first step is `sleep` with `at` the ruin; or when the roof is on. `ours` 1, and news of weight 2, once: `tower/ours`.
7. **Unsteered people.** Tasks, for `work`, the first two `trade: 'builder'`: `tower/shift-<land>`, 2 hands, rank 5, once `small` is over 0 or work on it has begun, and it can be reached: go, shift; with `small` 4, two of them roll. `tower/roof-<land>`, 3 hands, rank 6, once work on the roof has begun and what it costs lies there. `tower/fill-<land>`, 1 hand, rank 2, as `night` has it for posts, when the lamp has `n.oil` 1, under 14,400 ticks left, and the store has oil: store, take 1 oil, go, fill. Nobody unsteered begins any of it, and nobody hauls the 15 loads unless told: a player carries them, or `work` is asked to keep them there.
8. **Alone:** all of it. The big stone asks for a pole, and the offer says so.
9. **Closed:** begun tasks go on, and the big stone may roll. The traveller stays until somebody is back to say yes: that is this part's own rule, and `tower/come` gives `[]` while `w.away !== null`. The lamp burns down like any other.
10. **The story's step.** Until rule 6 has come in `l0_0`, `goal` answers `tower/somebody-inside` and `S`; after that, and always in a valley without a tower, null. Nothing waits for it.

## Art

**Used, `src/art.ts`:** `buildRuinWall` with `kind: 'tower'`, `w: 44`, `floors: 3`, `standing: 0.4`, `seed` the ruin's; it is drawn over whatever ruin the map has there. `buildRubble`, `buildQuarryBlocks` for shifted stones lying beside the step, `buildLumber` for timber waiting, `buildCampfire`. `src/art-first.ts`: `drawFire` `'low'` behind the gap, `drawPostLight` with `part: 'shine'` for the lamp. `src/art-people.ts`: `drawPerson` with `act` `'pull'` for stones, `'hammer'` for the roof, look `topknot` for the traveller.
**New, `tower/art.ts`:** the doorway choked, with four small stones and a big one that go one by one, a boot in the rubble and a hand; the doorway open and dark; the roof in three stages, beams, withies, thatch; a door, open and shut; the lamp on top; the big stone rolling; six bats at 19.
Everything is given as a `Stamp` of a `Pic`, for `close` and `middle`; `wide` shows none of it but the lamp's light.
On the sheet: every stage from choked to roofed and lit, the roof rough and sound, by day and by night.

## Checks (`tower.check.mjs`)

| Check, 200 valleys unless it says | Fails when |
| --- | --- |
| Valleys with a ruin | The step cannot be walked to, or a place that could be reached cannot be |
| Valleys without | A thing, a line of words, a goal, a task or an offer of this part exists |
| Opened by one with a pole, by two without, at noon and at midnight | It does not open, the work is not 4,000 ticks, or the traveller joins without a yes, or does not with one |
| One person without a pole | The big stone rolls |
| The traveller, once they have come | `practice` as a builder is under 48 with `jobs` there, or they have no trait |
| The roof, rough and sound, and mended | Not 3 beds, 4, and 4 |
| Untouched for 200 days, open and closed | The traveller is gone or anything else has changed |
| Two people sleep in the corner on the far bank with wolves about, 100 nights | Anybody is bitten, or wakes worn |
| `homes` `beds` of every town, before and after | It differs |
| Opened while the game is closed | Somebody joins, or the yes cannot be given afterwards |
| The lamp on oil | Out before three nights |
| Loads and heads, counted | One does not meet |
| In a browser at night, phone size, from the crossing | The lit lamp cannot be seen in the direction it lies |

## Must not touch

The foundation, `src/art*.ts`, `gen.ts` and its ruins. No beds given out (`homes`), no posts (`night`), no walls or guards (`away`). The tower says nothing about who built it.
