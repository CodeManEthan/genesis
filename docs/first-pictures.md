# First pictures

People at work, ways over a river, fires and beds, a wolf, and a night with
light in it. This page lists every function, what it takes, how big it draws and
where its anchor is.

They are pictures and nothing else. How full, how lit, how far built and which
way facing all come from the caller. Nothing here starts, ends or decides
anything, and no page except `/catalog` calls any of it yet.

| module | holds | import |
| --- | --- | --- |
| `src/art-people.ts` | people, what they carry, their work, the handcart | `@codemanethan/genesis/art-people` |
| `src/art-company.ts` | somebody carried, a sledge, balloons over a head | `@codemanethan/genesis/art-company` |
| `src/townsfolk.ts` | a town of different people from a seed | `@codemanethan/genesis/townsfolk` |
| `src/marker.ts` | the marker on whoever is being controlled | `@codemanethan/genesis/marker` |
| `src/art-first.ts` | river crossings, fires, beds, the wolf, the den, the cliff | `@codemanethan/genesis/art-first` |
| `src/art-beasts.ts` | the boar, his thicket, woven fences; fire baskets, the den shut or smoked, wolves at rest | `@codemanethan/genesis/art-beasts` |
| `src/art-river.ts` | the narrows, the broken trunk, driftwood, withies, a load afloat, a tree falling | `@codemanethan/genesis/art-river` |
| `src/art-homes.ts` | the old tower, a house from pegs to smoke, the white oak | `@codemanethan/genesis/art-homes` |
| `src/art-ground.ts` | the crag and its ways up, the bog and its peat, the black water | `@codemanethan/genesis/art-ground` |
| `src/light.ts` | darkness and light over a finished frame | `@codemanethan/genesis/light` |
| `src/first-cells.ts` | one worked call for every state, as the catalog shows them | not exported |
| `src/first-scene.ts` | the assembled still, and the order a night frame is painted in | not exported |

**The quickest way to a correct call is to copy it from `first-cells.ts`.**

![dusk](first-pictures/scene-dusk-wide.png)
![deep night](first-pictures/scene-night-wide.png)

The same at phone size: [dusk](first-pictures/scene-dusk-phone.png),
[deep night](first-pictures/scene-night-phone.png).

## Common to all of them

- `ctx` is a 2D context already scaled to art pixels. `x`, `y` are art pixels on
  the screen, rounded inside.
- `phase` is the only thing that moves a picture, and the caller owns it. The
  same arguments always paint the same pixels. No function keeps a clock or a
  random number; a `seed` varies one that would otherwise repeat.
- Fractions run from 0 to 1 and are clamped.
- Sizes are in art pixels. A grown person is 24 high.
- Nobody is special. Who leads and who is being controlled are both put on by the
  caller and can move to anybody.
- Paint back to front, sorted by the anchor's `y`, as `renderGenesis` does.
- `dir` is a heading over the ground: 0 is to the right of the screen, a quarter
  turn is straight down it. For a run of (dx, dy) on the screen it is
  `Math.atan2(2 * dy, dx)`.

| what moves | what a `phase` of 1 is | feed it |
| --- | --- | --- |
| walking, pulling, wading | two steps | ground covered, not time |
| chopping, hammering, gathering, poling | one swing, one handful, one push | whatever drives the work |
| standing, sitting, asleep, tired | one second | seconds |
| fires, torches | about one second | seconds |
| wolf, walking or running | one stride, one bound | ground covered |

## People — `art-people.ts`

![people](first-pictures/people.png)

### `drawPerson(ctx, x, y, state)`

**Anchor:** the ground between the feet. Asleep, the middle of the body. Wading,
the water's surface. **Size:** grown, 24 high (22 to 27 by look and hat), within 17 either side, up
to 28 with an axe raised and 34 with a torch; asleep, 31 long and up to 13 high;
a leader's pennant reaches 38 up.

| field | values | notes |
| --- | --- | --- |
| `look` | a `Look`, usually from `LOOKS` | required |
| `faceRight` | default true | |
| `view` | `side` `front` `back` | upright only; all work is seen from the side |
| `moving`, `phase` | | see above |
| `act` | `chop` `gather` `hammer` `pull` `pole` `sleep` `sit` `tired` `hurt` `wave` `point` `warm` `talk` `ask` `eat` `down` `dig` `prise` | absent: standing or walking. `wave` and `point` have all three views |
| `load` | `log` `sticks` `sack` `pack` `frame` `fish` `shoulder` | upright only. `frame` is a pack frame, filled by `full`, 0 to 1. `shoulder` is an arm up under one end of something longer |
| `torch` | 0 out, 1 burning | absent: no torch. Not drawn while both hands are busy |
| `spear` | `up` `level` | with no act, load or torch. Upright it reaches 41 up; levelled, 26 ahead |
| `worn` | `hide` `pelt` | a boar's or a wolf's skin over the shoulders, upright or sitting |
| `wet` | 0 to 1 | dark cloth, falling drops, and a pool under somebody standing still |
| `wade` | `knee` `waist` | legs show dimly below the surface; `WADE` is the depth in pixels |
| `leader` | `true` for gold, or a colour | a pennant on the back, planted beside somebody sitting or asleep |

`chop` strikes 15px ahead of the feet and 8 to 14 up. What is struck is
the caller's to draw. `gather` and `hammer` bring their own bush, basket, plank
and peg.

### Looks

`LOOKS` has five people to begin with. Each differs from the rest in headwear,
outline and colour, so one of the three can be lost and two are left. They are
examples; any `Look` is drawn by the same code.

| look | head | outline | colour |
| --- | --- | --- | --- |
| `straw` | straw brim | long coat, scarf | oatmeal |
| `hood` | pointed hood | cloak to the shins | green |
| `cap` | flat cap, full beard | broad jacket, short | ochre |
| `kerchief` | dotted rose kerchief | dress to the ground | blue |
| `topknot` | knot of black hair | tunic, bare arms, tall | violet |

| field of a `Look` | values |
| --- | --- |
| `head` | `straw` `hood` `cap` `kerchief` `topknot` `crop` `long` `curls` `braid` `bald` `wool` `felt` |
| `cut` | `coat` `cloak` `jacket` `skirt` `tunic` `apron` `vest` `robe` `poncho` |
| `coat`, `trim`, `skin`, `hair` | `#rrggbb`. A `vest` is worn in `trim` over a shirt in `coat` |
| `beard`, `scarf` | true or absent |
| `tall` | extra leg in pixels, -1 to 1 |
| `age` | `small` (about four, 14 to 18 high), `child` (about ten, 18 to 22), `grown`, `old` (stooped and grey, on a stick when both hands are free) |

Change `age` and nothing else and it is the same person at another age. Hair
goes grey by itself: `hair` stays the colour it was.

### A town — `townsfolk.ts`

![a town](first-pictures/town.png)

| function | gives |
| --- | --- |
| `townLooks(seed, count, ageOf?)` | `count` looks. Pure; the first ten of forty are what asking for ten gives. Without `ageOf(i)`, of every eight five are grown, two are children and one is old |
| `unlike(a, b)` | how easy two looks are to tell apart, 0 for twins |

Each person is the least like everybody before them out of 48 tries, and the last
six count for more, since people who arrive together stand together. Over 200
seeds of forty people no two came nearer than 1.5, which takes at least two of
head, outline and colour. Forty take about 40 ms: ask once and keep them.

### Who is being controlled — `marker.ts`

![the marker](first-pictures/marker.png)

A mint rim, one pixel round their outline, and a white point hanging overhead.
It fits any look, pose, load, depth of water or light, because it is made from
the state they were drawn with. The leader's pennant is gold, on a pole, to one
side; somebody can have both.

```ts
drawPerson(ctx, x, y, state);           // sorted in with everything else
// ... the rest of the frame, then last of all, or in paintNight's `shine`:
drawMarker(ctx, x, y, state, seconds);
```

| function | takes | notes |
| --- | --- | --- |
| `drawMarker(ctx, x, y, state, phase, lift = 0)` | exactly what `drawPerson` was given; seconds; `lift` 0 to 1 | paint it last. It shows through a tree somebody stands behind. At night give a `lift` of about 0.5: the person inside the rim is painted again that strongly, so that they can be told from the others |
| `drawMarkerPass(ctx, from, to, k)` | two points, `k` 0 to 1 | the point flies over with a tail and lands in sparks. About a third of a second, in place of `drawMarker` |
| `markerTip(state)` | | where the point's tip hangs, from the anchor: add it to each anchor for `from` and `to` |
| `drawMarkerPoint(ctx, x, y, small)` | its tip | the point alone, 13 wide, for a button or the edge of the screen |

Somebody inside a larger drawing needs their own state and place:

| drawing | ask |
| --- | --- |
| `drawHandcart(ctx, x, y, s)` | `cartPuller(s)`, at the same `x`, `y` |
| `drawLongLog(ctx, ax, ay, bx, by, s)` | `longLogPair(ax, ay, bx, by, s)`: `front` at a, `back` at b |
| `drawSledge(ctx, x, y, s)` | `sledgePuller(s)`, at the same `x`, `y` |
| `drawCarried(ctx, x, y, s)` | `carrier(s)`, at the same `x`, `y` |
| `drawStretcher(ctx, ax, ay, bx, by, s)` | `stretcherPair(ax, bx, s)`: `front` at a, `back` at b |
| `drawRaftCrossing(ctx, x, y, o)` | `raftCrew(o)`: for each aboard, `at` from the raft's anchor and `state` |
| `drawBedroll(ctx, x, y, 'slept', o)` | `{look, act: 'sleep', faceRight, phase}`, one pixel up |

![carrying](first-pictures/carrying.png)
![working](first-pictures/working.png)

![hands and what they say](first-pictures/signs.png)
![worn, held and pulled](first-pictures/gear.png)

`dig` and `prise` bring the spade and the pole. What `prise` lifts is 20 ahead at
the feet.

`eat` sits with a bowl. `down` lies face down as they fell, with no pillow or
blanket, 31 to 42 long with a hat. `ask` is somebody asking to lead: draw them a
little apart, with `drawBalloon` over them.

### Carried, pulled and said — `art-company.ts`

![down, and brought home](first-pictures/care.png)

| function | takes | anchor and size |
| --- | --- | --- |
| `drawCarried(ctx, x, y, s)` | `by`, `who` looks; `faceRight`, `moving`, `phase`, `leader` | the ground under whoever carries; 34 wide, 25 high |
| `drawStretcher(ctx, ax, ay, bx, by, s)` | `front`, `back`, `who` looks; `moving`, `phase`, `leader` | the ground under the one ahead, and under the one behind; 44 apart, up to about 10 of slope |
| `drawDownRing(ctx, x, y, left)` | `left` 1 to 0 | round somebody `down`, painted first; 52 by 24. Coral, so it is not the marker |
| `drawSledge(ctx, x, y, s)` | `load` 0 to 1, `goods` `logs` `sacks` `stone`, `look`, `faceRight`, `moving`, `phase`, `leader` | the ground under whoever pulls; the sledge lies 14 to 47 behind. Without `look` it is left standing |
| `drawBalloon(ctx, x, y, what, phase, right)` | `talk`: dots coming one by one; `lead`: the pennant they ask for | the end of its tail: add `markerTip` of whoever says it |

### Two people and a cart

| function | takes | anchor and size |
| --- | --- | --- |
| `drawLongLog(ctx, ax, ay, bx, by, s)` | `front`, `back` looks; `moving`, `phase`, `leader`, `leads` `front` or `back` | (ax, ay) is the ground under the one ahead, (bx, by) under the one behind. 26 to 34px apart. Draws both people |
| `drawHandcart(ctx, x, y, s)` | `load` 0 to 1, `goods` `logs` or `sacks`, `look`, `faceRight`, `moving`, `phase`, `leader` | the ground under whoever pulls; the cart trails 36px behind and stands up to 32 high. Without `look` it is left standing, shafts down |

### Pieces

| function | draws |
| --- | --- |
| `drawPersonShine(ctx, x, y, state)` | the flame of the torch that person holds, and the leader's pennant, dimly: call it in `shine`, with the same state |
| `torchAt(state)` | that flame's middle, as an offset from the person's anchor |
| `drawTorch(ctx, x, y, lit, phase, len = 9, flameOnly)` | a torch by itself, its foot at the anchor |
| `drawFlame(ctx, x, y, h, phase)` | a flame `h` high standing on the anchor |
| `drawPennant(ctx, x, y, color, streamRight, phase, len = 34)` | the leader's mark, its pole's foot at the anchor |
| `drawBeam(ctx, x0, y0, x1, y1, th, bark, grain)` | a round timber, `th` thick, its cut face at the first end |

## The river — `art-first.ts`

![river](first-pictures/river.png)

Paint these after `bakeRiver`. The shallows lie flat; the rest stand and sort
with everything else.

| function | takes | anchor and size |
| --- | --- | --- |
| `drawShallows(ctx, river, gx, gy, halfWidth, len = 3, phase)` | the river's points and half width, in tiles | (gx, gy) is a tile on the river; bank to bank, `len` tiles along it |
| `drawFallenTree(ctx, ax, ay, bx, by, {leaves = 1, seed})` | `leaves` 1 just down, 0 bare | a is where the roots tore out, b where its head lies; 60px is a good span |
| `drawRaft(ctx, x, y, {built, dir, afloat, seed, phase})` | `built`, below | its middle, at the waterline or on the ground; about 42 long, the rail 22 up |
| `raftSpot(dir, a, b)` | `a` along and `b` across, each -1 to 1 | the offset of a place on deck from the raft's anchor |
| `drawRaftCrossing(ctx, x, y, {crew, goods, dir, phase, leader})` | up to three looks, first one poles; `goods` 0 to 1; `leads` is which of them has the pennant | the raft's |
| `drawSackPile(ctx, x, y, count)` | 1, 2 or 3 | the middle of its foot; each sack is 9 high |
| `drawFootbridge(ctx, ax, ay, bx, by, {built, layer, seed})` | `built`, below; `layer` `all` `deck` `rail` | the ground at each bank |

| `built` | raft | footbridge |
| --- | --- | --- |
| lowest | up to 0.55: loose logs, one at a time | under 0.2: posts and a cord |
| then | 0.6: squared, two poles across | 0.2: first log; 0.4: the second |
| then | 0.8: lashed | 0.45 to 0.9: boards from a towards b |
| done | 1: a rail at the stern | 0.95: handrail |

Walking over: put the person `FALLEN_TREE_TOP` (9) or `FOOTBRIDGE_TOP` (7) px
above the line between the two ends. On the bridge paint the `deck` layer, the
person, then the `rail` layer.

## Fires, lamps and beds — `art-first.ts`

![fires, lamps and beds](first-pictures/night.png)

| function | takes | anchor and size |
| --- | --- | --- |
| `drawFire(ctx, x, y, state, phase, part)` | `large` `low` `embers` `dead` | the middle of its stones; 16 to 22 wide, and a large one burns 18 high with sparks to 29 |
| `drawPostLight(ctx, x, y, lit, stone, part)` | `lit` 0 or 1; `stone` for the masonry post | the foot; 35 high |
| `drawShelter(ctx, x, y, built = 1)` | under 0.3 poles, then boughs from the ground up, 1 covered | the middle of its floor; 50 wide, 34 high |
| `drawBedroll(ctx, x, y, state, {look, faceRight, phase})` | `rolled` `laid` `slept`; `look` for whoever is in it | its middle; 34 long, rolled 21 and 12 high |

`part` is `all` or `shine`. `shine` is only what gives off light, for painting
again over the dark.

A house lit from inside is `buildStructure` with `lit: true`. `litPanes(sprite)`
gives its lit windows alone, on the same anchor, for `shine`. Bake it once, and
only from a lit house.

## Out there — `art-first.ts`

![out there](first-pictures/wild.png)

| function | takes | anchor and size |
| --- | --- | --- |
| `drawEyes(ctx, x, y, {open = 1, up = 15, tint})` | `open` 0 is shut, which is how to blink | the ground under them; they hang `up` above it. Only in `shine` |
| `drawWolf(ctx, x, y, {pose, faceRight, phase})` | `stand` `walk` `run` | the ground under its belly; 30 long and 23 at the ear standing, 18 walking; 40 long running |
| `WOLF_EYES` | `up`, `ahead` | where a standing wolf's eyes are, for `drawEyes` |
| `drawDen(ctx, x, y, used = 1, seed)` | above 0.4 bones about; from there down, grown over | the ground in front of the hole; 56 wide, 24 high |
| `drawTracks(ctx, points, {kind, fresh = 1})` | `wolf` or `boot`; points in screen pixels, oldest first | lies on the ground: paint it before anything stands |
| `drawCliff(ctx, x, y, {w = 150, h = 62, way = 1, stone, seed})` | `way` 0 is bare rock; `stone` how much lies on top | the middle of its foot; its top is `h` up |
| `cliffWay(spec)` | the same spec | the way up as points from the cliff's anchor, bottom to top |

`drawCliff` is about two thousand fills. Bake it into a sprite.

## The boar and the wolves' wood — `art-beasts.ts`

![the boar](first-pictures/boar.png)

| function | takes | anchor and size |
| --- | --- | --- |
| `drawBoar(ctx, x, y, {pose, faceRight, phase})` | `stand` `root` `warn` `charge` `dazed` `run` `down` | the ground under his belly; 35 long, 20 at the shoulder, 26 with his bristles up |
| `drawTornGround(ctx, x, y, {fresh = 1, w = 70, seed})` | 1 this morning; under 0.35 broken up and greening | its middle; flat, half as deep as wide |
| `drawThicket(ctx, x, y, {berries = 1, seed, layer})` | `berries` 1 thick with them, 0 bare; `layer` `all` `back` `front` | 110 wide, 44 high. `back`, the animal, `front` stands him among the bushes |
| `drawBerryBush(ctx, x, y, {berries = 1, seed})` | the same | 30 wide, 21 high |
| `drawHurdle(ctx, ax, ay, bx, by, {built = 1})` | to 0.3 stakes one by one; then woven up from the ground | the ground at each end, any angle; 16 high (`HURDLE_TOP`), stakes 19 |
| `drawHurdleGate(ctx, ax, ay, bx, by, {open = 0, away})` | `open` 1 is a right angle, down the screen, or up it with `away` | hung at a, closing on b, 24 to 30 apart; posts 25 high. Stop the hurdles 3px short of each post |

One `phase` of the boar is a second standing, a shove rooting, a scrape warning,
a bound charging or running. Warning, his face is turned full on; charging is
stretched, head low, with dust to 40px behind; running off, head and tail are up.

Sort a hurdle by the middle of its run, and lay a long one as several. For a
pen: the back runs, what is inside, then the front runs and the gate.

![the wolves' wood](first-pictures/wolfwood.png)

| function | takes | anchor and size |
| --- | --- | --- |
| `drawFireBasket(ctx, x, y, lit, phase, part)` | 0 cold wood, above it burns higher to 1 | the foot of the post; 39 to the rim, 54 to the flame's tip |
| `basketLight(x, y, lit, k)` | `k` from `flicker` | a `Light`, reach 88 |
| `drawDenSmoke(ctx, x, y, {smoke = 1, phase, part})` | 0 boughs heaped, 0.4 taking, 1 thick | `drawDen`'s, straight after it; 75 high. Its light is `fireLight(x, y + 6, 'low')` |
| `drawDenBlock(ctx, x, y, blocked = 1)` | 0.4 first stones, 0.75 nearly, above 0.8 logs across | the same |
| `drawWolfRest(ctx, x, y, {pose, faceRight, phase})` | `asleep` `lying` `bite` `cough` | `drawWolf`'s, at its size; 25 across asleep, 38 long lying, 44 biting |
| `WOLF_LYING_EYES` | `up`, `ahead` | for `drawEyes`, as `WOLF_EYES` is. One asleep shows none |

## More of the river — `art-river.ts`

![more of the river](first-pictures/river-2.png)

Paint in this order: `bakeRiver`; then `drawLanding`, `drawNarrows` or
`drawShallows`; then `drawFallMark`; then everything that stands, by its feet.

| function | takes | anchor and size |
| --- | --- | --- |
| `drawNarrows(ctx, river, gx, gy, halfWidth, len = 3, phase)` | as `drawShallows` | a tile on the river. Rock on both banks leaves `NARROWS` (0.67) of the water |
| `narrowsSpan(river, gx, gy, halfWidth)` | the same | `{a, b}`: a flat place on the rock each side, for the two ends of a tree |
| `drawBrokenTrunk(ctx, ax, ay, bx, by, {phase})` | a is the bank it lies on, b the one it no longer reaches | snapped at 0.42 of the way, the outer end in the water |
| `drawLanding(ctx, river, gx, gy, halfWidth, side, len = 4, deep = 1.7)` | `side` 1 is the `b` bank, -1 the `a` bank | low sand, flat |
| `drawDriftwood(ctx, x, y, {amount = 1, faceRight})` | above 0 two pieces still tied, 0.4 more, 0.8 a heap | the middle of its foot; 58 wide |
| `drawWithies(ctx, x, y, {pose, faceRight})` | `lying` `stood` `leaning` | 44 long lying, under its middle; 38 high stood, at its foot |
| `drawWithyCoil(ctx, x, y)` | | its foot; 24 wide |
| `drawFloatingLoad(ctx, x, y, {load, dir, sunk, phase})` | `sack` `log` `sticks`; `sunk` 0 high, 1 only rings | the waterline; a sack 24 wide and 15 high, the others 25 and 10, and the wake |
| `drawFallingTree(ctx, x, y, {kind, seed, fall, dir, reach, cut})` | `buildTree`'s kind and seed; `fall` 0 standing, 1 down; `cut` 0 to 1 while it stands; `dir` from `FALL_DIR` `right` `left` `away` `awayLeft`; the last two go up the screen along the tiles, to the right and to the left | `buildTree`'s |
| `drawFallMark(ctx, x, y, {kind, dir, reach, holds, phase})` | the tree's own; `holds: false` is crossed and red | the tree's, flat on the ground |
| `fallsTo({kind, dir, reach})`, `treeReach(kind)` | | where its top comes down, as an offset; how far it reaches if not told |
| `drawSmokeThread(ctx, x, y, phase, {h = 52, night})` | `night` thins it | the fire's, straight after it |

`fall` turns the crown evenly, so easing belongs to the caller. `reach` draws the
trunk out as it falls, up to what the river needs. Somebody on it stands
`FELLED_TOP` (7) over the line. A tree somebody felled stays `drawFallingTree` at
1; `drawFallenTree` is one torn up by the roots.

`drawNarrows` is many fills. Bake it if still water will do.

## The old tower, a house, and the white oak — `art-homes.ts`

![the old tower](first-pictures/tower.png)

`drawTower(ctx, x, y, state)`: the middle of its foot; 56 wide, 93 high, 103 with
its flame. With the stones about it, 47 left to 62 right and up to 34 in front, 38 with the boot.

| field | values |
| --- | --- |
| `cleared` | 0 choked by its own wall, 1 open. Stones go one by one to a heap on the right; the big one, last, to the left |
| `boot` | on a stone at the edge of the rubble; shows below 0.34 unless told. Keep people off 20 to 44 right, 11 to 38 in front |
| `roof` | to 0.5 beams, one to five; then thatch from the edge in; 1 a flat boarded top and a door |
| `lit` | needs `roof` 1. Absent no basket, 0 cold, above 0 burning |
| `inside` | light in the doorway and slits; `lit` unless told. A small fire in the fallen tower too |
| `door` | `none` `open` `shut` |
| `phase`, `seed`, `part` | |

Fallen `{}`, cleared `{cleared: 1}`, roofed `{cleared: 1, roof: 1}`, lit
`{cleared: 1, roof: 1, lit: 1}`.

| function | takes | anchor and size |
| --- | --- | --- |
| `towerLights(x, y, state, k)` | the same state | its `Light`s: at the foot, on top, in the doorway |
| `TOWER_DOOR`, `TOWER_DECK` | | where somebody stands in the doorway; how far up the roof is (69) |
| `drawStoneRoll(ctx, x, y, {looks, faceRight, moving, phase})` | two looks: one pushes, one leans on a pole | the ground under the stone, 24 across. A `phase` of 1 is a quarter turn |
| `drawBats(ctx, x, y, {count = 5, phase, seed})` | | a point in the air; they keep within 47 across, 26 up or down |

Paint somebody in the doorway or on the roof straight after the tower. In
`shine` keep them clear of the doorway and the flame, or paint them again.

![a house](first-pictures/house.png)

`drawHouse(ctx, x, y, {built, lit, smoke, phase, seed, accent, roof, sleepers, part})`:
the middle of its floor; 56 wide, 47 high, its smoke 35 more. The roof goes on
before the walls.

| `built` from | `houseStage` | shows |
| --- | --- | --- |
| 0 | `pegs` | four pegs and a cord |
| 0.1 | `posts` | corner posts |
| 0.25 | `frame` | rafters and a ridge |
| 0.4 | `thatching` | thatch climbing |
| 0.55 | `roof` | a roof, open under it |
| 0.65 | `walls` | walls woven half way up, and a ladder |
| 0.8 | `closed` | brown walls, a plank door, no glass, no chimney |
| 0.95 | `done` | white walls, glass, a painted door, a chimney |

On a finished house: `smoke` 0 to 1; `lit`; `accent` for the door; `roof` a colour
for tiles, thatch if absent; `sleepers` 0 to 3, a head on a pillow in the lit
window and a pair of boots by the door for each, up to 23 in front. Three is full.

| function | takes | anchor and size |
| --- | --- | --- |
| `houseLights(x, y, lit)` | | the `Light`s of its windows |
| `HOUSE_SMOKE` | | the chimney's mouth, from the anchor |
| `drawWhiteOak(ctx, x, y, {birds = 6, perched = 2, phase, seed})` | | the foot of its trunk; 101 high, 110 wide, nearly twice the tallest living tree |

## The crag, the bog and the black water — `art-ground.ts`

![the crag](first-pictures/crag.png)

| function | takes | anchor and size |
| --- | --- | --- |
| `drawCutPath(ctx, x, y, {...CliffSpec, built})` | 0 all bramble; to 0.55 cut back from the foot; then steps; 1 finished | `drawCliff`'s, straight after it, on the left end |
| `cutWay(spec)`, `wayAt(way, k)` | | the way up it; a point `k` of the way along |
| `drawHoist(ctx, x, y, {built, lift, h = 62, block, phase})` | under 0.35 one upright; the frame; from 0.7 a wheel and line; 1 working. `lift` 0 the ground, 1 the edge | the lip of the rock; 52 wide, 36 over the lip |
| `hoistBlock(lift, h)` | | the foot of the block, from the anchor |
| `drawStoneBlocks(ctx, x, y, count)` | 1 to 3 lie about, 4 to 10 are stacked | the middle of the foot; up to 44 wide, 36 high |
| `drawLooseBlock(ctx, x, y, {prise, fall, dust, h = 72, phase})` | `prise` 0 to 1, then `fall` 0 to 1, then `dust` 1 to 0 | where it lands; it starts `h` above |
| `drawLandingShadow(ctx, x, y, k)` | how plain | the same place, under everybody; 40 wide |
| `drawScar(ctx, x, y, w = 24, seed)` | | hangs from the lip |
| `drawRubbleRamp(ctx, x, y, {fallen, h = 62, seed})` | a heap, half way, 1 a way up and down | the foot of the face; 84 wide. `rubbleWay(h)` is the way |
| `drawSledgeRun(ctx, ax, ay, bx, by, {built, seed})` | to 0.4 scraped, to 0.9 rollers, 1 guide logs | its top and its foot; 24 wide |

![the bog](first-pictures/bog.png)

| function | takes | anchor and size |
| --- | --- | --- |
| `drawBogPool(ctx, x, y, {w = 60, seed, phase})` | | its middle; half as deep as wide |
| `drawTussock(ctx, x, y, {holds, sunk, seed, phase})` | bright if it holds; a dull one goes down as `sunk` goes to 1 | the water; 30 wide, a dull one 40. Somebody on it stands `TUSSOCK_TOP` (7) up |
| `drawMarkerStick(ctx, x, y, {cloth, phase, lean})` | | its foot; 20 high |
| `drawBoardWalk(ctx, ax, ay, bx, by, {built})` | under 0.1 a stack behind a, then board by board | the ground at each end. Walk `BOARDWALK_TOP` (4) up |
| `drawBrushRoad(ctx, ax, ay, bx, by, {built, seed})` | the same, of branches; 1 is trodden, with wheel marks | 30 wide |
| `drawPeatBank(ctx, x, y, {cut, spade = true, seed})` | 0 as found, 0.4 one bench, 0.7 two | the foot of its face; 84 wide. Whoever digs stands at `PEAT_FACE` |
| `drawPeatSpade(ctx, x, y, up = 3, lean = 2)` | `lean` is how far its handle goes over to the right | the spade alone |
| `drawPeatBricks(ctx, x, y, {count, dry})` | up to 12; from 0.5 dry they lean in threes | |
| `drawPeatStack(ctx, x, y, full)` | six courses; 1 has a turf roof | 40 wide |
| `drawPeatFire(ctx, x, y, state, phase, part)` | `fresh` `burning` | 40 wide, 14 high: wide, low and even, for a whole night |
| `peatLight(x, y, k = 1)` | 0.5 for `fresh`; no `flicker`, it burns steadily | a `Light`, reach 90 |

![the black water](first-pictures/water.png)

| function | takes | anchor and size |
| --- | --- | --- |
| `drawBlackWater(ctx, x, y, {w = 200, h, seed, phase, reeds, layer})` | `layer` `water`, then what floats, then `near` | its middle |
| `drawFishTrap(ctx, x, y, {built, fish, phase})` | to 0.4 stakes, to 0.95 weaving, 1 set; then `fish` 0 to 1, one to three of them | 102 wide |
| `drawUnderFish(ctx, x, y, {dir, phase, deep, len = 40, part})` | a long shape under the surface; `turnTowards(from, to, k)` turns it to a light | its middle |
| `drawBigFish(ctx, x, y, {pose, faceRight, skin})` | `lying` `held` | 32 long. For somebody walking with one, use the `fish` load |
| `drawOilJar(ctx, x, y, {lit, phase, part})` | lit, it is a lamp: `oilLight(x, y, lit)` | its foot; 20 high |
| `drawFireFloat(ctx, x, y, {built, lit, faceRight, phase, part, afloat})` | under 0.5 loose logs, then tied, 1 with its basket | the waterline; 56 long and the arm. People stand at `floatSpots(faceRight)` |
| `floatLight(x, y, faceRight, k)` | the float's own anchor | a `Light`, reach 104 |
| `drawLitWater(ctx, x, y, r, k)`, `drawWaterGlow(ctx, x, y, {r, phase, k})` | light on the water, and its glitter | under the fish; and in `shine`, before the flame |
| `drawTorchStone(ctx, x, y, {lit, phase, part})` | | a flat stone on the bank with a torch stood by it |

At night on water: `drawBlackWater`, `drawLitWater`, the fish, the float, whoever
poles, whoever stands at the bow, the near reeds; then `paintNight`, with the
fish, `drawWaterGlow` and the float again in `shine`.

The cut path, the ramp, the bank and the road are many small fills. Bake them.

## Light — `light.ts`

![light](first-pictures/light.png)

```ts
const layer = makeNightLayer();          // once, in the browser, and keep it

drawEverythingAsByDay(ctx);
paintNight(
  ctx, layer,
  { x0, y0, scale, dw, dh },             // world pixel at top left, zoom, canvas size
  [fireLight(fx, fy, 'large', flicker(t)), torchLight(px, py)],
  dark,                                  // 0 day, 1 deep night
  (c) => {                               // painted after the dark, in world pixels
    drawFire(c, fx, fy, 'large', t, 'shine');
    drawPersonShine(c, px, py, person);
    drawEyes(c, ex, ey);
  }
);
```

The land is multiplied by a small map, one cell to an art pixel, that starts at
the colour of the dark and has each light screened into it. Overlapping pools
join without a seam or a burnt middle. A lit patch shows its daylight colours.
A little of each light is then added to the air about it.

| `dark` | the land is multiplied by |
| --- | --- |
| 0 | nothing: only `shine` is painted |
| 0.4 | a violet dusk |
| 0.75 | nightfall, shapes and big colours |
| 1 | rgb(34, 44, 84): hard to see, never black |

A `Light` is `{x, y, r, strength, tint}`. `x`, `y` is **the ground under it**,
not the flame; `r` is its reach across the screen, and it reaches `POOL_SQUASH`
(0.64) of that up it. `tint` is a name from `TINT` or a `#rrggbb`.

| helper | reach | strength |
| --- | --- | --- |
| `fireLight(x, y, state, k)` | large 104, low 62, embers 26, dead none | 1, 0.85, 0.6, 0 |
| `torchLight(x, y, lit, k)` | 66 | 0.95 |
| `lampLight(x, y, lit)` | 58 | 0.9 |
| `windowLight(x, y, w, lit)` | 26 + 0.62 of the footprint `w` | 0.62 |

`flicker(t, seed)` is 0.92 to 1.08, for `k`. `darkness(dark)` gives the colour in
the table above.

**One night or the other.** `renderGenesis` darkens its own frame after sunset.
Laying `paintNight` over that darkens it twice. Render the scene at a daylight
hour and let `paintNight` do all of the night.

### What it costs

Median milliseconds a frame for `paintNight` alone, over 30 frames, from
`site/scripts/light-perf.mjs`:

| canvas | no light | 1 | 20 | 100 |
| --- | --- | --- | --- | --- |
| phone 390 x 844 at 3x | 4.2 | 4.4 | 9.0 | 13.0 |
| phone 390 x 844 at 2x | 1.9 | 2.1 | 4.7 | 8.6 |
| desktop 1440 x 900 at 1x | 1.9 | 2.0 | 4.7 | 8.8 |
| desktop 1440 x 900 at 2x | 7.5 | 7.7 | 15.2 | 19.8 |

Measured on a four-core 2.3 GHz Xeon server in headless Chrome with **no graphics
card**, so every pixel is filled in software. These are canvases of phone size,
not a phone: nobody has run it on one yet. The cost follows the size of the
canvas first and the number of lights second.

The homepage does not import this module and pays nothing for it.

## Near neighbours

Things that sound alike, and which to use.

| new | already there | the difference |
| --- | --- | --- |
| `drawPerson` | `drawBot`, and the walker on `/play` | `drawBot` is a 17px townsperson of the homepage. The walker has a look, a ring and a pack of its own; nothing here calls it |
| `drawMarker` | `drawPennant`, `drawOfferMark` | who is being controlled; who leads; which tree can be felled |
| `drawHandcart` | `drawCart` | `drawCart` is one drawing of a person and a full cart |
| `drawShallows` | `drawFord` | a ford has a road through it, trodden banks and stepping stones. Draw one or the other |
| `drawFootbridge` | `drawBridge` | `drawBridge` carries a road and has no stages |
| `drawRaft` | the punt | the punt is finished, and has a ferry's landing |
| `drawFire` | `buildCampfire`, `drawBonfire` | built from both; adds embers and ash |
| `drawPostLight` | `buildLamp`, `buildStoneLamp` | the same sprites with the glass painted over, so there is an unlit state |
| the stone on `drawCliff` | `buildQuarryBlocks` | those are cut square; these are rough, as they lie |
| `drawSackPile`, `drawShelter` | `drawSack`, `drawLeanTo`, on the branch `claude/genesis-valley` only | if that branch is merged, keep one of each |

## Changes outside the new files

`src/art.ts` and `src/scene.ts` are not changed.

- `src/Catalog.tsx` — mounts the new shelf, its links, and four coverage notes.
- `package.json` — three new exports.
- `tsup.config.ts` — three new entries.
- `README.md` — the new modules and scripts.

## Known gaps

- Light falls as a flat pool. It passes through walls and cliffs, and nothing
  throws a shadow away from a fire.
- On grass a warm light still leans to yellow, because the grass under it is
  green.
- A pack or a sack seen from behind is the hardest thing here to read at phone
  size, and shallow water the next. The side views are plain.
- Work is seen from the side only. Nobody chops or hammers facing up or down the
  screen.
- An unlit post light is hard to find in deep night.
- A tree falling straight up the screen is hard to read, and none has been drawn
  falling down it. Use the four in `FALL_DIR`.
- In deep night, away from any light, the boot by the tower is only an outline.
- In deep night a leader away from a light is found by the pennant, not by
  their shape, and a tree in front can hide its pole. Somebody asleep with the
  marker on them is a rimmed heap until a light is near.
- Work and wading do not mix: nobody gathers or hammers in the water properly.
- A raft or bridge has no broken state, and a cliff is seen from the front only.

## Making the pictures again

With the site's dev server running, from `site/`:

```sh
node scripts/first-pictures.mjs            # every picture on this page
node scripts/light-perf.mjs --frames 30    # the table of costs
```
