# Play verbs

What a founder can do in the valley, and what the day's solver can honestly do
about it.

Read this next to `src/timeline.ts` (the pacing solver, `plan()` and the event
types), `src/living.ts` (the pure consequence layer) and `src/gen.ts` (the map,
which decides what exists at all). Everything below is measured against those
three, not invented.

## What the solver actually has

`plan()` is the whole budget model, and it is smaller than it looks:

- **crew slots** — `crew: number[]` per site: one gang at founding, a second
  once `pop > 4`. Each plot goes to the gang that is free soonest
  (`crew[ci] = fin + range(6, 22) min * gm`). Heads are not tracked as people;
  a crew is a time slot with a free-at stamp.
- **axe slots** — `axes: number[]` per site,
  `clamp(2 + floor(biggest / 4), 2, 4)` of them. A road crew gets a fixed
  three. A tree is `range(10, 25) min * dm` of one axe.
- **the road head** — one moving point per road. Duration is
  `clamp(24 + length * 2.0, 30, 90) min * dm`, plus `range(4, 10) min` of slog
  per tree standing on the route.
- **a crossing** — a bridge stops the head dead for `range(32, 48) min * dm`.
  A ford stops it for nothing at all: `timeline.ts` says so in as many words,
  and the code proves it — the road event lands on the water and the next stop
  is reached on the same clock.
- **`p`, the tempo knob** — bisected about 41 times per `buildTimeline` so the
  last roof lands in the target window, then a uniform `scalePlan`.
- **`felled`** — a claim set. Nobody fells a tree twice, and a tree already
  down when a plot needs it clear costs that plot nothing but the wait.

That is the honest currency: **axe-minutes, crew slots, head-hours, and heads**
— the last only where heads cross the `pop > 4` line that buys a second gang.

## The candidates

| Verb | What the solver can honestly do | What it costs the day | What the ledger would say | Verdict |
| --- | --- | --- | --- | --- |
| **Fell** a standing tree | Claim it in `felled`, emit `chop-start` / `chop-done` on the next free axe. Every downstream reader already handles it: a plot that wanted it clear waits on `felledAt`, `living.ts` leans it over on its last five minutes and lays the log, and `pileReach` grows the timber pile within ten tiles. | one axe-slot, `range(10, 25) min * dm`. If the tree was on a road's `clears`, the head's slog for it disappears — a real refund. | *"First axe into first trunk. Everything after this is carpentry."* | **cheap.** The only verb that needs no new event type and no new map data. |
| **Raise** a planned plot now | Reorder `list` inside `scheduleSite` so the chosen building takes the next free crew slot. The building already exists in the map; only its turn changes. | nothing net — it is a swap. The plot that gave up its turn finishes later by the same amount, which is the honest and interesting cost. | *"They leave the barn on its stakes and put every hand on the hall at {town}."* | **cheap.** Reordering happens inside the solver's own loop. |
| **Stake the road head** | `scheduleRoad` already takes a `RoadSpec` and a start time. A player road is one more spec: polyline, width, and `clears` computed against `map.trees`. | `clamp(24 + len * 2.0, 30, 90) min * dm` of head time, plus slog and the axe gang working ahead of it. Nothing else in that town moves while the head is out. | *"A line of stakes out of {town} toward the ridge. Forty minutes of walking, and a day of carting."* | **hard, honest.** Needs terrain the map does not have yet — this is where the rings work lands. |
| **Pile a crossing** | `BridgeSpec` is map data with `roadId`, `gx`, `gy`, `span`, and the three stage events already gate the head. A player-ordered bridge is one more spec and the same three events. | `range(32, 48) min * dm` with the road stopped dead. The most expensive verb in the set, and visibly so. | *"Pilings, deck, rails — and the river stops being an argument."* | **medium, honest.** The geometry (span, bank angle) is the work; the schedule is free. |
| **Raise a crew** from a town | Heads out of `population`. Population is a plain `Map` written by `arrive`, so the inverse is one appended event type — `TYPE_RANK` is append-only, which permits exactly that. The cost is not cosmetic: drop a town under `pop > 4` and its **second gang never spawns**, and every remaining plot there runs on one crew. | three to six heads, and the town's second gang if that takes it under five. | *"Four out of {town} with axes and a week's bread. The mill will have to wait for them."* | **medium, honest.** Frontier verb: one new event type, one cost the solver already models. |
| **Lead them** somewhere | A crew is a slot with a free-at stamp and a position. Leading is `freeAt += distance / pace`, and nothing else in the world changes while they walk. `polyMetrics` already measures a road; off-road is a straight line. | pure time, and the heads are unavailable for all of it. Walking is the whole cost of distance, which is what makes an outer ring expensive. | *"They are three hours up the north track and out of shouting distance of anybody."* | **medium, honest.** Frontier verb. Needs a walking model the scheduler lacks, and nothing else. |
| **Send for settlers** | An `arrive` event, `+n` at a site. The event type exists already. | nothing, which is the problem. | *"Six more into {town} by dusk."* | **dishonest on its own.** Heads from nowhere is a cheat code. Honest only as the far end of *raise a crew* plus *lead them* — the same heads arriving somewhere else. |
| **Survey** a plot the map never planned | The map owns building rosters: footprint, floors, roof, material, accent and `clears` are all `gen.ts`. A player-placed building needs all of that generated at play time. | crew slot plus clearing, honestly. | *"Four stakes and a length of string, out past the last house."* | **hard.** Not dishonest, but it is a second generator, and it belongs after the rings exist. |
| **Order a dig** at a chest | `dig` / `discover` exist. But the map decided `found`, `reward` and `grantIds` — the coin *pays for named buildings that were generated because of it*. Digging an unfound chest means granting buildings the map never made. | nothing the map has not already paid for. | *"Iron under the moss. They send back for a bar."* | **dishonest** for an unfound chest. Honest but dull for a found one: the only thing left to change is the hour. |
| **Quarry** an outcrop | Whether a town builds in stone is read off the roster in `gen.ts` (`siteQuarry`), and the scene bakes structures per material. Switching mid-day means rebaking a town's sprites. | real, but unmeasured. | *"They stop felling and start splitting at {town}."* | **hard, near-dishonest.** It rewrites map data the ledger has already reported. |
| **Lay a ford** | `timeline.ts` is explicit: a ford has no stages and gates nothing. The road crosses on the same clock whether it is there or not. | **nothing.** | *"The track goes through, and whoever wants dry feet can go the long way round."* | **dishonest.** A button whose only effect is a ledger line claiming an effect. |
| **Haul / stack timber** | `living.ts` `pileStage` is a pure function of which trees within `PILE_REACH` have gone over. There is no hauling state to set. | nothing. | — | **dishonest.** It fakes a state the world already derives from felling. |
| **Call a festival** | `festivalAt` is a *test*, not a flag: every planned roof on, and the last one before 20.8. That is precisely why it means something. | nothing. | *"There is a fire on the green at {town}."* | **dishonest.** A declared festival is a ledger that lies about the day it has just described. |
| **Call a market / set the weather** | Day type is `f(seed)` in `daytype.ts`, and the storm warp bends the day's clock before pacing. | nothing a founder pays. | — | **dishonest.** Nothing in the fiction lets a founder do it, and a storm the player switched off is a storm the archive can no longer explain. |
| **Start a rivalry** | `rivalry()` is explicitly a reporter: it appends log lines to a finished timeline and moves not one roof. | nothing, by construction. | *"Both towns' splits, side by side."* | **dishonest.** The wager is a reading of the day, so it cannot also be an input to it. |
| **Rest / stand a crew down** | Push `crew[ci]` forward. Trivially honest. | whatever you spend. | *"The tools are stacked at {town}. That is all of it."* | **cheap, but an anti-verb.** Nobody's first game is about doing less. |

## The first game: six verbs

| Key | Verb | Offered at | What the solver does |
| --- | --- | --- | --- |
| `F` | **Fell** | a standing tree within reach | claims the tree, spends one axe-slot, emits `chop-start` / `chop-done` |
| `R` | **Raise** | a plot not yet started | moves that plot to the front of its town's crew queue |
| `S` | **Stake the road head** | the built end of a road | a new `RoadSpec` from here, scheduled through `scheduleRoad` |
| `B` | **Pile the crossing** | a road head stopped at water | a `BridgeSpec` and its three stage events; the head waits |
| `C` | **Raise a crew** | a town's well | takes four heads out of `population`, and the town's second gang with them if that drops it under five |
| `L` | **Lead them** | anywhere, while carrying a crew | the crew's free-at stamp advances by the walk |

Four of the six are load-bearing on the valley exactly as it stands today. `S`
and `B` are the pair that pushes the map past where `gen.ts` stopped, and they
are the two that need the rings.

`C` and `L` are the operator's frontier verbs. Together they answer "enough
bots to overtake the obstacle": a crew is heads a town gave up, walking costs
hours, and the far ring is expensive because it is far. No new resource was
invented for any of that. Heads and hours are what the solver already counts.

## What is out, and why it stays out

Every dishonest verb in the table fails the same way: it writes a ledger line
the world does not back. The ledger is the whole voice of this project, and a
valley whose ledger reports work nobody did is worth less than a valley with
four verbs in it.

## Round 1 status

`site/src/pages/play.astro` offers `F`, `R`, `S`, `C` and `L` in the world, on
a stub. The stub writes straight into the `WorldSnapshot` (a tree to `stump`,
a road's built fraction forward, heads out of `population`) instead of going
back through `plan()`, and it holds the clock while it does. Everything about
the *offer* — where it appears, what it costs, what the ledger says — is real;
everything about the *consequence* is one frame deep.
