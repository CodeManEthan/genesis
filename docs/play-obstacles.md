# The frontier: what stands in the valley's way

The settled valley is easy ground. Out past the last lane the land stops
cooperating, and the only thing that beats it is having enough hands standing
at the head of the road.

None of it is an enemy. There is no monster in Genesis and there is not going to
be one — the whole valley is a work record kept by people with a job to do, and
the frontier is the part of the job that costs. Four kinds of terrain, one
weather dial that makes all four worse, and a ledger that says what it cost.

The taxonomy lives in `src/frontier.ts` as data (`CROSSING`, `WEATHER_RISK`,
`CROSS_LOG`, `COST_LOG`), so this document and the code cannot drift: the tables
below are the tables in the file.

## The four

| | Gorge | Bog | Deep wood | Scree |
|---|---|---|---|---|
| **Looks like** | A black crack in the ground with bare rock lips, long and narrow, running across the way you want to go | Broken water: peat and sedge shattered into a dozen black pools | The darkest thing on the map — a stand of giants twice a pool fir's height on a floor that has never dried out | A pale fan of loose rock off a scarp, wide at the foot, with blocks sitting where they stopped |
| **Sits in** | Moor and bare rock; the gorge cuts across the grain of it | Wetland: sedge, peat and standing black water | Forest, old growth — trunks the pool oaks would fit inside | Moor under an outcrop; loose rock all the way to the foot |
| **Crossing** | A trestle bridge — two bents, a stringer, a deck | A causeway — brushwood faggots, hurdles, gravel over | A ride — a felled lane one cart wide, stumps grubbed out | A bench — a cut ledge across the slope, metalled |
| **Heads** | 12 | 16 | 20 | 14 |
| **Hours** | 9 | 14 | 18 | 11 |
| **Needs first** | A timber yard within a day of the head | Nothing but hands and a wood to cut faggots out of | A felling crew: no ride is cut by fewer than twenty axes | A quarry town — the bench has to be metalled off dressed stone or it walks downhill |
| **What goes wrong** | A bent goes over while it is being stood up, or the wind takes the stringer off the pins | The head of the causeway sinks faster than it is laid, and rain undoes a day in an hour | A crown comes down the wrong way over a crew that cannot see the sky to know | The slope above the cut lets go once the cut has taken its toe away |
| **What is lost** | The men on the bent, and every hour of work below the deck line | The day's laid length, a barrow, and whoever was on the head of it | The crew under it, and the axes | The cut, the barrows in it, and the crew working the toe |
| **Risk / day** | 0.14 | 0.10 | 0.12 | 0.09 |
| **Heads lost** | 1–2 | 1–3 | 1–2 | 1–2 |

`heads` is the operator's "enough bots": it is the population threshold, and it
is the only number on the sheet the player can do anything about. Below it the
crossing is not attempted at all — that is the whole of the gate, and it is why
the answer to a gorge is a bigger town rather than a better tool. `hours` is
work at exactly that many heads; more heads is faster, and the risk does not go
down with them.

## The weather is the dial

`daytype.ts` already decides what kind of day it is and gives the phenomenon a
window (`from`..`to`). The frontier reads that and nothing else:

| Day | Gorge | Bog | Deep wood | Scree |
|---|---|---|---|---|
| storm | ×2.4 | **×3.0** | ×1.8 | ×1.5 |
| flood | ×1.7 | ×2.6 | — | ×1.2 |
| mist | ×2.0 | ×1.2 | ×1.3 | ×1.6 |
| drought | — | ×0.5 | ×1.2 | ×1.3 |
| eclipse | ×1.4 | — | — | ×1.3 |
| everything else | ×1 | ×1 | ×1 | ×1 |

The storm on the bog is the row the whole table exists for. A storm day is
already the one day that warps the valley's own clock (`stormWarp`), and now it
is also the day a causeway crew has a three-in-ten chance of losing the length
they laid this morning and whoever was standing on the head of it. Mist does the
opposite kind of harm: it barely touches the bog and doubles the gorge, because
what kills you on a gorge is not being able to see the far lip.

The window matters. `crossingRisk(kind, day, t)` is the base rate outside the
phenomenon's hours and the multiplied rate inside them, so a crew that walks
onto the bog at eight in the morning and is off it by one has had an ordinary
day. Timing the crossing round the weather is a real decision and it costs
nothing to implement, because the window is already in `DayInfo`.

The table is **append-only**, on `daytype.ts`'s own terms: a row added to it can
only ever change a day that used to multiply by one.

## The ledger

Same voice as `timeline.ts`: short, dry, past tense, the work first and the
feeling never stated. A frontier line is allowed to be a shade grimmer than a
founding line, because the frontier is where the valley stops being free.

**Crossed.**

> The trestle takes its first cart at four. Nobody watches it go over except
> everybody.

> Faggots down, hurdles over, gravel on top. The causeway holds a laden cart,
> which is all anybody asked of it.

> The ride is cut. Forty trees down for a lane one cart wide, and light on that
> floor for the first time in a century.

> The bench is cut across the scree and metalled off the quarry. The slope has
> stopped being an argument.

**Paid for.**

> A bent goes over into the gorge with 2 on it. The rope comes back up empty.

> The rain comes and the causeway goes under. What they laid this morning is
> somewhere below what they are standing in.

> A crown comes down the wrong way. 2 of the felling crew are under it before
> the shout is finished.

> The slope lets go above the cut. The barrow is found; the 1 pushing it is not.

Four lines to a pool per kind, drawn the way `timeline.ts` draws one: a seeded
index, `{n}` filled with the toll. Nothing here is emitted yet — see the last
section.

## The three states, and what they look like

Every obstacle is at one of three states, and every state has art.

- **0 untouched.** The land as the surveyor found it, plus one thing: a warning
  stake with two crossed battens and a rag on it. "Nobody has started on this"
  has to read as a decision somebody made, not as empty ground.
- **1 worked.** A crew is on it. Half a span with the stringer run to the head
  and a rope over the hole; half a causeway with the faggots stacked on the
  valley side and the barrow tipped up at the head; a ride cut two thirds of the
  way through with the last giant lying where it fell. Fresh timber and fresh
  gravel are the only warm colours in a cold patch, so the eye lands on the
  work rather than on the hazard.
- **2 crossed.** It is a road. The frontier has moved, and the next one is
  further out.

`?frontier=1` on `/play` shows the states mixed, which is what a session in
progress looks like; `?frontier=2` shows all four untouched; `?frontier=3` shows
all four crossed.

## What is real and what is stubbed

Real: the taxonomy, the arithmetic, the art, the three states, the day-type
dial, and the fact that a seed-only world is byte-identical with all of it in
the tree (`npm run check` matches the baseline; `ab.mjs` reports 55/55).

Stubbed, and honestly:

- **Where.** `frontierFor` lays one strip of four obstacles down the eastern
  edge of today's bounds. Rings are another slice; when they land, the obstacle
  comes out of the ground at generation rather than being laid on top of a
  valley that never expected it. Two symptoms show: the strip has to sit twelve
  u-units inside the fit rect because the camera clamps to `content`, and
  placement has to walk away from towns, lakes, the river and old stonework
  rather than never landing on them.
- **The crew.** Fixed stations and `drawBot` in the `work` pose. No walking, no
  carrying, no town they came out of, and — the part that matters — nobody dies.
  Losing a crew is in the taxonomy and nowhere in the renderer, because there is
  no population to take them out of and no input log to write it down in.
- **The ledger.** `CROSS_LOG` and `COST_LOG` are never emitted. Putting them in
  the ticker means a crossing being an *event*, with a `t`, a type and a rank in
  an append-only table, and that is a change to the archive's shape rather than
  something to do on the way past.

## The loop this is for

The operator's shape, in his own words: *"they would have to make sure that there
were enough bots in the game to be able to overtake whatever the obstacle was and
to build past it. And it's like, you could just keep seeing the world build
larger and larger."*

So the loop is: the road runs out at a gorge. The gorge wants twelve heads and
the valley has nine, so the player spends the day founding rather than pushing.
Tomorrow there are fourteen, the trestle goes up, and the far side is only
ground — until the ride, which wants twenty. The scree needs a quarry town
before it needs anybody at all, which is the one obstacle that makes the player
build a particular *kind* of town rather than a bigger one.

And it is a storm on Thursday, so the bog waits.
