# Genesis

A pixel valley that builds itself from a date. Hash the date into a seed and the
seed is the whole world: the river, the towns, the founders' names, the weather,
the cart on the bridge. Give the same date back and you get the same valley,
down to the pixel.

This repo holds the engine, four React islands, and the harness that keeps the
generator honest. It started as the homepage of
[codemanethan.github.io](https://github.com/CodeManEthan/CodeManEthan.github.io)
and was extracted with its history intact; the portfolio now consumes it as a
package.

## Install

```sh
npm install github:CodeManEthan/genesis
```

`react` and `react-dom` are peer dependencies **only**. Do not move them into
`dependencies`: under `npm link` that gives you two copies of React and the
islands break in ways that look like anything but a duplicate React.

## Import map

The package has one export per source file, so an Astro frontmatter can pull in
`types` without dragging canvas code into the server build.

```js
import { generateMap, buildTimeline } from '@codemanethan/genesis';        // DOM-free barrel
import { poly, buildStructure } from '@codemanethan/genesis/art';          // sprites
import { buildGenesisScene } from '@codemanethan/genesis/scene';           // renderer
import TheGenesis from '@codemanethan/genesis/TheGenesis';                 // islands
```

The root export is deliberately DOM-free: `types`, `daytype`, `gen`, `timeline`,
`names`, `living`, `ghost`. The renderer and the components are not re-exported;
reach for their subpaths. Other subpaths: `/scene`, `/art`, `/fixture`,
`/phone-bridge`, `/PastDays`, `/Catalog`, `/TheValley`, `/game`, `/TheGame`, and each engine module by
name.

## The rules that matter

- **Determinism is the contract.** The seed is a hash of the UTC date; all
  randomness goes through `mulberry32`. `gen.ts`, `timeline.ts`, `daytype.ts`,
  `living.ts` and `ghost.ts` stay pure — no DOM, no `Date.now()`, no
  `Math.random()` — and import under bare Node 22, so the same seed produces
  byte-identical worlds in the browser and in the harnesses.
- **Append-only history.** The day-type frequency table, event type ranks and
  road trees are append-only, so archived days on `/days` can never change
  retroactively.
- **Subset stability.** A smaller `?pace=` builds a strict prefix of a larger
  one.
- **No DOM at module scope.** `astro build` evaluates `TheGenesis → scene → art`
  in Node even for a `client:only` island. Touch the DOM at module scope and
  every consuming site's build breaks.

## URL parameters

The contract `ab.mjs` and `perf.mjs` drive, on any page mounting `TheGenesis`:

| Param | Effect |
| --- | --- |
| `?seed=` | Build this seed instead of today's date |
| `?day=` | Force a day type (`storm`, `mist`, `stars`, `market`, …) |
| `?t=` | Jump to a world hour |
| `?pace=` | Scale how much gets built in a day |
| `?speed=` | Playback rate |
| `?autoplay=1` | Start running rather than paused |
| `?zoom=` | Camera magnification |
| `?perf=` | Show the perf overlay |
| `?log=` | A played day: the founder's walk, replayed from the doorstep on load (only on a page mounting `TheGenesis` with `avatar`) |

`?seed` plus `?t` plus no autoplay is a paused, reproducible frame, which is
what the pixel A/B capture depends on.

`?log=` is the save file for a played day: `world = f(seed, log)`. It holds
entries joined by `*`, each a one-letter code and a payload. The walk is the
entry `w`, and its payload is every change of held keys against the tick it
landed on (`1I2kA`: from tick 1 hold right, 92 ticks later hold nothing),
plus an optional `.gap` tail marking where the walk ended.

A walk carries the version of the walking rules it was walked by. `v2` before
it means rules 2, which is how the founder walks now; no version means rules 1,
which is every link from before there were versions. Rules 1 are frozen in
`stepAvatar` and still replay those links to the last bit; walking on from one
adds a second walk beside it (`w1I2kA*v2*w1Q2kA`). A walk under rules the page
does not know is not replayed, and the page says so. Anything that changes
where a held heading takes the founder needs a new version. Rules 2 have
sixteen headings: the key masks `A`–`P`, and `Q`–`X` for the eight between.

A verb is one entry
per act: the code, the world hour to two places, a dash and the target's id
(`f9.50-tr412` fells that tree at half past nine). Verbs are folded into the
day by `buildTimeline(map, pace, inputs)` as a post-pass over the finished
event list, so a day with no verbs is the same array down the same code path.
The walk is replayed against the snapshot the page opens on, so with `?t=` it
is exact and on a live page it is honest to within the day's building. A
truncated or hand-edited log decodes to whatever prefix parses; it never
throws. Entries with a code the engine does not know are skipped.

## The playable valley

`/valley` mounts `TheValley`: two people, an empty valley, twelve seasons and
about one choice in each. The design is in `docs/valley-game.md`.

- `src/seasons.ts` is all of the rules. It steps **forward**: the valley after
  season *n* is a pure function of the seed and the log up to *n*. Chance is
  keyed to seed, place and season (`roll`), never a running sequence, so a
  different choice in summer does not change the winter.
- `src/homestead.ts` is the ground: `generateMap(seed)` with the towns and roads
  taken off and five places picked out near the first house.
- `src/TheValley.tsx` draws it and walks about in it, and decides nothing.

Its log is its own, not `/play`'s: `?seed=` and `?log=0f.1h.2s.2w`, one entry a
choice, with the season, a letter (`f`ield, `h`ouse, `c`hild, `g`ather, `w`ork
as usual, `s`tranger taken in) and `-name` when somebody other than the first
player made it. A damaged log reads as whatever start of it makes sense.

```sh
npm run check:valley     # plays it with several styles over 300 valleys
npm run preview:valley   # writes preview/valley.html, the whole game in one file
```

Rebuild `preview/valley.html` in the same change as anything it is made from.

## The game

`/world` mounts `TheGame` from `src/game/page/`: two people, a valley, and what
lies between them. The design is in `docs/game/`; start with its `README.md`.

- `src/game/core.ts`, `save.ts`, `land/` and every `parts/*/rules.ts` are the
  rules. A world is a pure function of its seed and its log, in whole numbers,
  and never sees a page.
- `src/game/page/` draws and listens. `engine.ts` runs, `session.ts` saves,
  `frame.ts` makes the world into a `Frame`, and `stage-canvas.ts` alone knows a
  canvas. The clock and chance come in through `clock.ts` and nowhere else.
- `src/game/parts/trade/` is what towns have to do with each other: gold, which
  towns a road joins, what a city takes, sells and buys, and the carts that go.
  Nobody hauls between towns by themselves. See `docs/game/parts/trade.md`.
- A new game takes a seed by chance. `?seed=` picks one and `?check=1` leaves a
  handle, `window.__genesis`; both are for checks. The game is saved through
  `src/phone-bridge.ts` and never in the address.
- `/speed` is a list of made-up crowds, twenty seconds each, with the results as
  text. Nothing on it is saved.

```sh
npm run check:game                        # every check, after npm run build
node scripts/game/page.check.mjs          # only the page, in Chromium
node scripts/game/speed.mjs               # how fast crowds are drawn, 8 runs each, plain and slowed; some five minutes
node scripts/game/one-page.mjs game.html  # the game as one file, for the phone app or a folder
```

## Host page contract

The class names and CSS variables are a public API. Consuming pages style them
from outside, so don't rename them.

- `.genesis` is `height: 100%`. **The host must give it a sized box** — a
  wrapper with real dimensions, not `height: auto`. Without one the island
  renders at zero pixels and the page looks blank.
- `PastDays` reads `--card`, `--border`, `--ink-soft` and `--mint` from the
  host. Define them on `:root`; see `site/src/pages/days.astro`.
- `TheGenesis` reads no variables. `Catalog` is self-contained and defines its
  own on `.cat`.
- `.gen-embed .gen-corner` is meant to be overridden from outside, and is, on
  four portfolio pages.
- `PastDays` links to `/`, which assumes the site's homepage is `TheGenesis`.

## Harness

There is no separate test runner. The harnesses are the test suite.

```sh
npm run check    # map, timeline and play harness: reports, invariants, fixtures, the walk
npm run sweep    # invariants only, across 200 seeds
npm run walk     # walking rules 2, old links under rules 1, the version codec
npm run typecheck
npm run build    # tsup: ESM + declarations into dist/
```

In `site/`, against a running dev server:

```sh
npm run perf                       # render-perf matrix in real Chrome
node scripts/ab.mjs capture --out /tmp/ab/before
node scripts/ab.mjs diff /tmp/ab/before /tmp/ab/after
node scripts/camera-ab.mjs capture --out /tmp/cam/before   # and diff, as above
node scripts/first-pictures.mjs    # redraws docs/first-pictures/
node scripts/light-perf.mjs        # what paintNight costs, by lights and canvas
```

`ab.mjs` diffs raw canvas RGBA for seeded paused worlds, which makes it the
parity oracle for any refactor that claims to change nothing. `ab-png.mjs`
writes the same captures out as images. `camera-ab.mjs` does the same
for the camera: zooming, dragging past every edge and one recorded walk, with the
page's clock held by the script; run it against `astro preview`. All of them drive Chrome through
puppeteer-core and expect it at `/usr/bin/google-chrome`; pass `--url` to point
them at a different dev server.

## Development

```sh
npm install
npm run dev            # tsup --watch
cd site && npm install && npm run dev
```

The site consumes the package through `file:..`, and the exports point at
`dist/`, so keep `tsup --watch` running while you work on the engine.

To develop against the portfolio instead:

```sh
cd ~/projects/genesis
npm link
cd ~/projects/portfolio
npm link @codemanethan/genesis
```

The portfolio's `astro.config.mjs` needs `vite.server.fs.allow` to include the
genesis path, because symlinked dependencies are not allowed automatically. Any
later `npm install` in the portfolio silently drops the link, so re-link after
one.

`npm run preview` writes `preview/walk.html`, the `/play` page in one file that
makes no requests, for trying it on another machine or a phone.

## Layout

- `src/gen.ts` — the map: river, lakes, roads, town sites, buildings, trees
- `src/timeline.ts` — the day's arc, the pacing solver and the ledger
- `src/daytype.ts` — weather and rare days, and the storm time warp
- `src/living.ts`, `src/ghost.ts` — the people, and yesterday's ruin
- `src/names.ts` — towns and founders
- `src/scene.ts` — the renderer, and the only module that touches the DOM
- `src/art.ts` — the pixel rasteriser and sprite factories everything draws with
- `src/art-people.ts`, `src/townsfolk.ts`, `src/marker.ts`, `src/art-first.ts`,
  `src/light.ts` — people at work, who is being controlled, river
  crossings, fires, a wolf, and darkness with light in it: `docs/first-pictures.md`.
  Only `/catalog` uses them; `src/first-cells.ts` and `src/first-scene.ts` are its
  examples
- `src/phone-bridge.ts` — what the game and the phone app say to each other; works in a plain browser too
- `src/types.ts` — shared types, `mulberry32`, `hashSeed`, tile geometry
- `src/game/` — the game: its rules, its parts and its page
- `src/seasons.ts`, `src/homestead.ts` — the rules and the ground of the playable valley
- `src/play.ts` — the founder: the ground, the walking rules, the log
- `src/camera.ts` — the camera: zoom steps, dragging, the edges, following somebody
- `src/WalkPad.tsx` — the thumb pad and its styles
- `src/fixture.ts` — hand-built worlds the harness asserts against
- `src/TheGenesis.tsx`, `src/PastDays.tsx`, `src/Catalog.tsx`,
  `src/TheValley.tsx` — the islands
- `scripts/` — the check and sweep harness (pure Node, type stripping)
- `phone/` — the Android app that carries the game: see [docs/phone-app.md](docs/phone-app.md)
- `site/` — a standalone Astro site: `/`, `/days`, `/play`, `/valley`, `/world`, `/speed`, and a dev-only `/catalog`
