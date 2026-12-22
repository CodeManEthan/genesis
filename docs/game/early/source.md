# What exists, what changes, what has to be made

Checked in the source at `b5987c5` on main, and on four branches: `claude/genesis-founder-walk` (walk), `claude/genesis-valley` (valley),
`sketch/frontier` (frontier) and `claude/bigger-world-design` (a document only). Line numbers are main's unless a branch is named.

## Used as it is

| What | Where |
| --- | --- |
| The land from a seed: river, lakes, bare rock, ruins, trees, town sites | `generateMap`, `src/gen.ts:2045` |
| River from edge to edge, half-width 0.95 tiles everywhere | `makeRiver`, `src/gen.ts:984`; width at `2080` |
| Rare days, from the seed: flood, storm, mist | `dayInfo`, `src/daytype.ts` |
| A person of ours: standing, walking, working, carrying, fishing | `drawBot`, `src/art.ts:2340` |
| Somebody pulling a loaded cart | `drawCart`, `src/art.ts:2691` |
| Crossings painted: ford, and bridge in three stages, timber or stone | `drawFord`, `drawBridge`, `src/scene.ts:5131`, `5229` |
| Felling a tree in reach, written in the log | `offerAt`, `src/play.ts:912`; `applyInputs` in `src/timeline.ts` |
| Walking at 2.2 tiles a second, thumb pad, versioned walks, sliding round corners | walk: `createWalker`, `stepWalker` in `src/play.ts`, `WalkPad` in `src/TheGenesis.tsx` |
| A valley with nobody's town on it, and extra things drawn in their proper depth with a glow | valley: `homesteadOf` in `src/homestead.ts`; `SceneExtra` in `src/scene.ts` |
| Child, sack, lean-to, cairn, berry bush, tilled ground | valley: `src/art.ts` |
| Big trees, brushwood, bog floor, rubble | frontier: `buildDeepwoodTree`, `buildFaggots`, `bakeBog`, `bakeScree` |

## Changes

| Today | Needed | Where |
| --- | --- | --- |
| A ford can be walked from the first moment, and only 17 maps in 200 have one (**measured**) | The game's shallows are its own, placed in every valley. Generated fords stay as they are | `footingAt`, `src/play.ts:245` |
| The river stops you within 1.1 tiles of its middle, everywhere | The same, except on a reach, a trunk or a raft | `footingAt` |
| Nothing stops you at the edge of the land, so one could walk round the river's end | An edge | `footingAt` |
| One offer: fell the nearest tree | An offer from whatever place or thing is nearest, the same mark and the same key | `offerAt`, `Offer` |
| Felling has no direction the rules know. On the walk branch each tree leans left or right by its own seed, and the founder steps out of the way | The fall direction is part of the entry, because it decides whether a tree bridges the water | `PlayerInput`, `src/types.ts` |
| Night light is painted: 30 pixels for a campfire, 26 for a lamp, and it is added over the dark | One table of rings used by both the rules and the drawing, about three times the size | `makePools`, `src/scene.ts:282`; halos in `renderGenesis` |
| People cast no light on main. The founder has a lantern on the walk branch | Anybody can hold a light | as above |
| Animals are decoration, held by the renderer | The boar and the wolves belong to the rules. Deer, fox and birds stay decoration | new module |
| Trees near the front bank hide the water behind them. The pictures here needed them taken out | Each place clears trees from its own sight line, in the game's copy of the map only | `placesOf` |
| One walker in the log | Which person each stretch of walking belongs to | the log |

## Has to be made

**Rules, pure and without a page:**

- `places.ts`: `placesOf(map)`, a pure function of the map with its own salted random stream, so today's maps do not move by a byte.
- `early.ts`: people, light, rest, carrying, the eight places. One fixed tick, whole numbers, no clock.
- Log entries: switch person, act on a target, ask along, order, agree a leader, light, put down, close and open the game.

**Art:** listed at the end of each place's file. The largest pieces are the raft, the wolf, the boar, the rock face and a person in the water. Shared by all: a torch
in the hand, a pack frame, a sledge, somebody lying down, somebody carried, somebody worn.

**On the page:** a tap on a person to be them, the hand and back shown on the person, a line of words for the place you stand in. There is no list
of tasks and no map screen.

**Catalog:** `src/Catalog.tsx` keeps coverage notes from line 1002. Every new sprite and state goes there in the same change that adds it.

## What the art says about reach

Trees are drawn from about 27 pixels tall (blossom) to 52 (fir). The river's water is between 21 and 43 pixels across on the screen, depending on its direction. So a drawn tree
cannot honestly span it everywhere, and does at the narrows, where it is two thirds as wide. The rule is written in tiles so that direction never
decides it.

## What stays true

- The homepage valley and every archived day are not touched: nothing here is called unless the game asks for it.
- A valley is its seed and its log. Same two, same valley.
- The log only grows. Entries an older version does not know are skipped, as now.
- Nothing pure reads a clock or rolls an unseeded die.
- Nothing touches the page while modules load.
