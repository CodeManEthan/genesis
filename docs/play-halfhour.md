# A satisfying half hour

What a played Genesis session is, end to end. This is the whole-shape document:
the other slices (input log, avatar, verbs, rings, obstacles) are the parts.

`/play` walks eight beats of this arc on the real engine — every frame is the
shipped valley at a real `?seed/t/zoom/cx/cy`, and the avatar, the crew, the
gorge and the land past it are flat overlay stubs. Arrow keys advance it.

## The clock is already right

At `?speed=60` the engine runs one world-minute per real second, so **one real
minute is one world hour** and a 24-hour day is 24 real minutes. Add the closing
ledger and a session is a half hour. No new speed rung, no new pacing solver.

Playing happens at 60x only. 600x and 3600x stay what they are — ways to *watch*
a finished day. A world you can act on runs at the speed a person can read the
ledger at.

Minute N of the sitting is hour N of the day. That mapping is the spine of
everything below.

## The arc

| min | hour | what happens |
| --- | --- | --- |
| 0–4 | 00–04 | **The valley wakes without you.** The river cuts, the first two settlers raise a house, a road starts. You walk. You cannot do a single thing that matters, and that is the lesson: this world does not need you. |
| 5 | 05 | **First act — the stake.** You stand somewhere and press the verb. The next founding *prefers* your ground, within a tolerance the seed still owns. You did not place a town; you leaned on the surveyors. Cost: the walk. |
| 6–9 | 06–09 | **Towns grow.** Sites found, roads tree out, carts run. One town sits where you leaned. Past the last road the ground goes dark and stops being drawn. |
| 10–12 | 10–12 | **Raise a crew.** A town with enough idle hands lets you call four of them. The town stops growing for two hours — hands on the road are hands off the frame. That is the first real trade in the game. |
| 13–14 | 13–14 | **Lead them out.** You walk ahead of the crew to the ring edge. The obstacle is terrain: a gorge, generated from `(seed, ring, chunk)`. It wants six. You brought four. |
| 15 | 15 | **The loss.** They try. Two go into the gorge. The ledger names them, because they had names, and they were on the roads all morning. |
| 16–20 | 16–20 | **Paid for twice.** Back to the town, wait for it to fill, raise eight, walk out again. The span goes over. |
| 21–24 | 21–24 | **New land.** The chunk beyond the gorge generates: fresh bend, fresh timber. Two sites are founded out there in the last hours, and one takes your stake. |
| 25 | 23:xx | **Nightfall, unfinished.** Lamps on. The new sites have foundations and no roofs — the day ran out. The last ledger line is the hook. |
| 25–30 | — | **The account.** What the seed built, what you built, what it cost, by name. Then: Tomorrow. |

### The four questions

**When do you first act?** Minute 5. Four minutes of not mattering is the price
of the stake mattering.

**When does the frontier push back?** Minute 14, and it pushes back by not
caring. Nothing out there wants you dead. The gorge is a gorge.

**What does a loss feel like and what does it cost?** It is two lines in the
ledger and a short-handed town until evening. No restart, no health bar, no
retry screen. The cost is *time inside the half hour* — the second crossing eats
the four minutes you would have spent founding — and two names you will not see
again today. That is enough. A loss that ends the session ends the session.

**What makes someone want a second half hour?** The roofless founding. You paid
two crew for a bridge and got two unfinished houses at dusk, on ground that did
not exist this morning. Tomorrow they get roofs, and tomorrow's crew starts one
gorge further out, because the ring stays open.

## Nightfall

At 24:00 a played day **stops**. Today the homepage rolls over into tomorrow's
seed and replaces the valley; a played world hits the wall instead and shows the
account. Rolling a played world over on its own would throw the sitting away.

## Tomorrow, and how a world persists

The save is the input log: a played world is `(seed0, log)`, where `log` is
append-only, timestamped events. Rebuild is 11–21 ms, so there is nothing else
to store.

The log carries its own day chain. A day boundary is an event that names the
next seed as `hash(seed0, dayIndex)` — **not** the calendar. Your world's day 4
is always the same day 4 for the same log, whether you play four days tonight or
one a week for a month. The homepage stays one-day-per-date and never reads any
of this.

What survives a boundary is not the buildings. Genesis's whole texture is a
valley that builds itself from nothing every day, and a played world keeps that:
day 5 still starts with a river and two settlers. What survives is **how much
land there is to build on**. The rings you opened stay open, so day 5 generates
and settles ground that day 1 could not reach. The world gets larger and larger
without a single day losing the thing that makes it Genesis.

The seam already exists: `ghost.ts` hands tomorrow the ruin of yesterday's
valley. Opened rings ride the same seam. Yesterday's roofless founding is
tomorrow's landmark, and the ledger already has a voice for that.

Storage: a short log fits in the URL and is shareable; a long one goes to
`localStorage` with an export string. Append-only, so scrubbing back is *viewing*
and never undo. You cannot re-run the gorge.

## Cut, and why

- **The manager UI.** No build menu, no resource bars, no tech tree. If you
  cannot do it by walking somewhere and pressing one key, it is not in. The
  player is a thumb on the scale.
- **Combat, and anything that wants you dead.** Obstacles are terrain and
  weather. The valley is indifferent, not hostile; that is its whole tone.
- **Avatar death.** The crew can be lost. You cannot. Losing the player means a
  restart, and a restart inside a 30-minute deterministic world is a punishment
  with nothing to teach.
- **Acting while paused.** You can pause to look. You cannot pause to decide.
  Give a player a stopped clock and an action list and the valley becomes a
  spreadsheet.
- **Undo.** The log is append-only. The ledger is the point.
- **More than one crew at a time.** Two crews is an RTS. One crew is a walk.
- **Fast playback while playing.** See above.
