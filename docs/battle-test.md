# How many people can stand in one place

A trial with throwaway code: one crowd, two ways of drawing it, two ways of thinking for it. Nothing in `src/` was changed.
The test page is [`preview/battle.html`](../preview/battle.html): one file, no network. The code is in [`bench/`](../bench).

## The answer

- **Drawing gives out first, not thinking.** Within drawing it is the many single copies canvas has to make, and the night on top of them.
- **Pick: WebGL2 for the battle, without a library, and the thinking stays in TypeScript.** Homepage, archive and catalog stay on canvas.
- **This rests on the script's time, not on frames won.** At full speed on this machine, which has no graphics chip, canvas showed more
  frames than WebGL2 in almost every case. Whether a phone's chip can fill WebGL2's picture in time is what the phone has to say. If canvas is good enough
  there at 1,000 people by night, it is the cheaper way and should be kept.

### The most people that held

A is canvas as today with fair savings, B is WebGL2. Each cell is close / middle / far. People means people in the battle: at 2,000 the close
view shows about 540 of them, the middle one 980. It is the largest crowd that held the pace, with every smaller one holding it too. 30 a second: nine
frames in ten came within 35 ms. 60 a second: within 18 ms, and at most 5% missed. Tried: 100, 250, 500, 1,000 and 2,000.

| Way | Screen | Day, 30 | Night, 30 | Day, 60 | Night, 60 |
| --- | --- | --- | --- | --- | --- |
| A | Pixel shape, 2.625x | 2,000 / 2,000 / 2,000 | 2,000 / 2,000 / 1,000 | 2,000 / 2,000 / 1,000 | 2,000 / 250 / 500 |
| A | Phone, 3x | 2,000 / 2,000 / 2,000 | 2,000 / 2,000 / 1,000 | 2,000 / 2,000 / 500 | 2,000 / 500 / 100 |
| A | Phone, 3x, slowed 4 | 250 / 100 / 100 | none | none | none |
| A | Phone, 3x, slowed 6 | none | none | none | none |
| A | Phone, 2x | 2,000 / 2,000 / 2,000 | 2,000 / 2,000 / 2,000 | 2,000 / 2,000 / 1,000 | 2,000 / 500 / 250 |
| A | Phone, 2x, slowed 4 | 500 / 250 / 100 | 100 / 100 / none | none | none |
| A | Phone, 2x, slowed 6 | 100 / 100 / none | none | none | none |
| A | Desktop, 1x | 2,000 / 2,000 / 2,000 | 2,000 / 1,000 / 1,000 | 2,000 / 1,000 / 500 | 1,000 / 250 / 100 |
| A | Desktop, 1x, slowed 4 | 100 / 100 / none | 100 / none / none | none | none |
| A | Desktop, 1x, slowed 6 | 100 / none / none | none | none | none |
| B | Pixel shape, 2.625x | none | none | none | none |
| B | Phone, 3x | none | none | none | none |
| B | Phone, 3x, slowed 4 | none | none | none | none |
| B | Phone, 3x, slowed 6 | none | none | none | none |
| B | Phone, 2x | 2,000 / 2,000 / none | 2,000 / 500 / none | 100 / none / none | 100 / none / none |
| B | Phone, 2x, slowed 4 | none | none | none | none |
| B | Phone, 2x, slowed 6 | none | none | none | none |
| B | Desktop, 1x | 2,000 / 2,000 / 250 | 2,000 / 1,000 / none | none | none |
| B | Desktop, 1x, slowed 4 | none / 100 / none | none | none | none |
| B | Desktop, 1x, slowed 6 | none | none | none | none |

The slowing is the browser's own setting for tests. It slows the page's script but **not** the program that stands in for the chip.
Cases near a limit moved by 20 to 50% between runs, as the machine is shared, so a step up or down in the table means little.

**Thinking** held 20 steps a second with 2,000 people in every way, also when slowed 6 times (5.1 ms of the 50 ms a step has).

### What this machine cannot tell

It has no graphics chip. Four ordinary processor cores do the chip's work through SwiftShader, so everything B asks of a chip is far slower
here than on a phone. From these numbers one **cannot** conclude:

- that A is faster than B on a phone, or by how many people either way wins;
- how many people a phone holds, in either way: a real chip may also draw part of A's canvas;
- anything about heat, battery, or the phone's memory limit;
- whether the browser inside an app behaves like Chrome.

What **does** carry over: how much script each way needs, since that runs on an ordinary core in both places; that both pictures match; and
that both ways of thinking give the same answer.

## What gives out first

**1. Drawing, in A: the copies.** Script time for a frame, middle view, 3x, in ms:

| | 100 | 250 | 500 | 1,000 | 2,000 |
| --- | --- | --- | --- | --- | --- |
| A, day | 2.2 | 4.2 | 5.6 | 9.7 | 11.0 |
| A, night | 4.5 | 6.5 | 10.5 | 17.9 | 15.8 |
| A, day, slowed 4 | 8.2 | 13.9 | 21.1 | 44.1 | 74.7 |
| A, night, slowed 4 | 24.9 | 23.6 | 36.1 | 64.9 | 73.6 |
| B, day | 0.2 | 0.2 | 0.3 | 0.3 | 0.4 |
| B, night | 0.2 | 0.3 | 0.3 | 0.5 | 0.5 |
| B, night, slowed 4 | 1.4 | 1.6 | 1.9 | 3.0 | 2.6 |

The middle view holds about 980 of the 2,000, which is why the last two columns are mostly close.

`bench/split.mjs` takes A's time apart (Pixel shape, far view). At 1,000 people by night a frame asks for 2,027 copies and takes 18.8 ms.
Our own lists, sorting and repairs are 1.3 ms of that. The rest is the browser carrying out the copies. So faster code of ours, in any
language, would not save A; only fewer copies would. B asks for the same frame in 0.5 ms.

**2. The light.** In A the night adds roughly half to nearly all of the day's script time again at 500 to 1,000 people. In B it adds next to no script,
but it is more filling for the chip, and here that shows: at 2,000, far, the frame drawn to its end goes from 38 to 68 ms.

**3. Memory: no limit found here.** At 1,000 people the pictures take about 120 MB in either way, at 2,000 about 165 MB. Most of it is the
people's sheets: eight of 2048 by 2048, some 16 MB each. The script's own memory is 15 to 20 MB. A phone may close a page that takes too
much, and publishes no number for it. Painting 2,000 different people takes 1.5 to 2 seconds, once, and 8 to 9 when slowed 4 times, so a
real battle should paint them bit by bit or share looks.

**4. Thinking: far behind.** Mean ms for one of the 20 steps a second:

| | 100 | 250 | 500 | 1,000 | 2,000 |
| --- | --- | --- | --- | --- | --- |
| TypeScript | 0.10 | 0.14 | 0.21 | 0.45 | 0.72 |
| Rust in WebAssembly | 0.03 | 0.06 | 0.12 | 0.18 | 0.39 |
| TypeScript in a worker | 0.12 | 0.16 | 0.20 | 0.36 | 0.88 |
| TypeScript, slowed 6 | 0.83 | 0.80 | 1.29 | 2.72 | 5.14 |
| Rust, slowed 6 | 0.22 | 0.30 | 0.60 | 1.21 | 2.60 |

The first three rows are the Pixel shape, the slowed ones the phone at 3x. Slowing does not reach the worker, so it has no slowed row.

- Handing results across costs almost nothing: under 0.01 ms to copy them out of WebAssembly, about 0.1 ms there and back for the worker.
- All three end on the same check number at every size; the first two were also compared at every step and agree bit for bit.
- Rust is about twice as fast, but it saves 0.3 ms on something that is not the limit, and brings a second toolchain. Not worth it now.
- The 5,000 people far away, moved in large steps, cost less than 0.01 ms a step.
- Judge the languages at 1,000 and 2,000. At 100 most of the time goes to clearing the grid.

## The two pictures

A left, B right; the same frame of 1,000 people.

![By day, middle view](battle-test/day-middle.png)

![By night, middle view](battle-test/night-middle.png)

Further off: [day](battle-test/day-far.png), [night](battle-test/night-far.png).

Compared dot by dot: by day 0.1 to 0.5% of the dots differ by more than 8 steps of 255, at most by 34. Those are soft tree shadows, which
the present way of painting a tree back over a person lays down twice, so A is a little darker there. By night up to 0.5% differ by more than
8, at most by 27, and the mean is under 2, from rounding in the light. By eye they are the same.

Two things about the art itself show in both. Many torches close together burn out to white, because each adds its glow to the last; a real
battle needs a ceiling on that. And a dense line of people is hard to read; that is a matter of design, not of speed.

## How it was measured

**The scene.** The valley of the seed `battle-11`, built by the real generator and baked by the real renderer: 1,480 trees, 42 houses, a river
with its crossings. People stand in squads of ten, two sides, each with a look from `townLooks` (all 2,000 are different) and the real poses:
walking in eight steps, spear up, spear level, axe raised, axe down, fallen. One in ten carries a pennant and one a torch. By night there is
a torch to a squad, ten fires and forty window lights. Everything is sorted by depth, trees and houses included.

**The same frames.** The thinking runs once for each size and what it says is kept. Frame 200 is the same people in the same places for every
way of drawing, however late the frame is.

**Three sizes of view.** Close is about 195 art pixels across a phone, middle 300, far 585; always whole screen dots to an art pixel. At
2,000 people the close view holds about 540 of them and the middle one 980; only the far view has nearly all.

**Two clocks.** *Paced* is a frame each time the screen asks, as a game runs: time between frames, frames missed, the script's own time.
*To the end* draws frames back to back and waits for each until it is really painted. It sees past the screen's own pace, and it is the only
number that holds the chip's work for canvas. It is a little unkind to a graphics chip, which likes to overlap two frames.

### A, canvas

Built like `renderGenesis`: a baked land with trees and houses in it, the moving things sorted over it, and the baked sprites that stand in
front of somebody painted back inside that person's box. The night is `paintNight` itself. Saved against today: people come from sheets,
houses are in the bake, lists are flat, and the light is worked out on one cell to two art pixels and laid over the small world picture
before that is enlarged, where today it is laid over the whole screen. The limit of 600 repairs is gone, so nobody shows through a tree.

### B, WebGL2

No library: it is 300 lines, four small shaders and one kind of thing to draw, and any library would be larger than that. All sheets lie in
one stack of textures, so ground is one call and every tree, house and person together is one more, in depth order. The light is a pass of
its own at the same half size, with the same discs and the same sums as `paintNight`.

### C, WebGPU: not built

B leaves no doubt that WebGPU would settle: its script takes under a millisecond, and the rest is the same filling of dots either way. It is
there when wanted: [the compatibility data](https://github.com/mdn/browser-compat-data) gives Android's WebView WebGPU since version 121, and
[Chromium's own list](https://raw.githubusercontent.com/chromium/chromium/159.0.8154.9/gpu/config/webgpu_blocklist_impl.cc) allows ARM chips
from Android 12, which should cover the Pixel 10a. The page tries it and says "works" or not. One thing it would add is the chip's own clock:
`EXT_disjoint_timer_query_webgl2` is switched off on Android, so the page cannot tell the chip's time apart there.

## What each way costs to build

Sizes are judged from this trial and from `src/scene.ts`; they are guesses.

| | A, canvas with the savings | B, WebGL2 | C, WebGPU | A game engine |
| --- | --- | --- | --- | --- |
| New code | about 500 lines: sheets for people, extras in `renderGenesis`, the night laid over the small picture | about 1,500 lines: what is in `bench/draw-webgl.ts`, plus sheets that come and go, a lost picture, weather, smoke, sparks, water wheels | as B, with other shaders, and B kept beside it for devices without | everything, some 30,000 lines |
| What can go wrong | the ceiling: more people always cost more script | two renderers to keep alike while the homepage stays on canvas; the browser may take the picture away at any time | as B, and newer drivers | see below |
| Stays as it is | generator, rules, all art, homepage, archive, catalog | the same; the art still paints the sheets with canvas | the same | the pictures, if they are baked first |

**What carries over to B unchanged:** the generator, the timeline, every art function, the ground bake, the depth of everything, the sums of the
night. The art never learns that a chip is there: it paints sheets, as it does for A. **What has to be made again:** the roughly thirty places
where `renderGenesis` paints straight into the frame (a wheel, smoke, a leaning tree, rain). Each becomes a few sheets, or a small canvas sent
over when it changes. The homepage does not need B and can stay on canvas, to the byte.

## What the phone must tell

Run the test in Chrome and again inside the app, phone unplugged and cool. On the last screen, look at 1,000 people, middle and far, at night.

| If the phone shows | Then |
| --- | --- |
| A is green or yellow at 1,000 at night in all three views, and its "warm" number is within a fifth of "cool" | Stay with A and its savings. Keep B for later. |
| A is red there, or its script time is over 12 ms, and B is green or yellow | Build B for the game. Homepage and archive stay on canvas. |
| Both are fine by day and red at night | The light is what gives out. Keep the way that was cheaper, and draw the light at a quarter size or only from the twenty strongest pools. |
| Both are red even at 250, and "small canvas" is much better | It is the size of the screen. Let the page enlarge a small canvas, whichever way draws it. |
| B's script is low, its time to the end is low, and still frames are missed | Something in the browser or the app shell is in the way. Compare Chrome with the app before touching the drawing. |
| B is red at 500 with everything above tried | Fewer figures: one stands for several. Only then is WebGPU or an engine worth a trial. |
| The long run gets worse by more than a fifth from the first five seconds to the last | Draw battles at 30 a second, or at 2x, from the start. |
| TypeScript needs more than 8 ms a tick at 1,000 | Put the thinking in a worker first; the hand-over is nearly free. Rust only if that is still not enough. |

## Moving to a game engine

From documentation only; nothing was built. Marked **(s)**: seen in a search result, the page itself could not be opened here.

**What would be rewritten.** Everything that runs: about 30,000 lines of TypeScript, in either engine. The rules could be carried over
line by line, because they use whole numbers; the Rust copy in `bench/sim.rs` shows that this works bit for bit, and what it asks for
(32-bit wrapping sums, division that cuts towards nought). GDScript only has 64-bit numbers, so each of those sums would need care. C# has
32-bit ones. An engine's own physics and path finding must stay out of the rules, or the same start no longer gives the same end. The checks
that run today in plain Node would have to be written again, and every archived day proved the same.

**The art** carries over better than expected. It is code that fills rectangles, and both engines can fill a picture at run time
([Godot `Image.fill_rect`](https://raw.githubusercontent.com/godotengine/godot/4.8-stable/doc/classes/Image.xml), Unity `Texture2D.SetPixels32` **(s)**).
But the drawing code itself is TypeScript. The quicker way is to let today's code paint the sheets once and ship them as pictures. That
gives up looks made on the spot, or keeps a second copy of the art code.

| | Godot 4.8 | Unity 6.7 | This page today |
| --- | --- | --- | --- |
| Language | GDScript; [C# cannot be exported to the web](https://raw.githubusercontent.com/godotengine/godot-docs/stable/tutorials/export/exporting_for_web.rst) | C# | TypeScript |
| Draws on the web with | WebGL2 only (same page) | WebGL2; WebGPU, sources disagree on how ready **(s)** | canvas, WebGL2 or WebGPU |
| Empty project, as downloaded | 9.5 MB zipped, 6.8 MB with Brotli (measured from the [official files](https://github.com/godotengine/godot-builds/releases/tag/4.8-stable)) | about 2 to 11 MB, from one [forum test](https://discussions.unity.com/t/smallest-possible-webgl-build-size/917019) **(s)** | 92 KB, the whole engine |
| Android app, nearly empty | about 26 MB for one kind of processor (measured) | about 32 MB, [forum](https://discussions.unity.com/t/libil2cpp-so-is-too-big/1603857) **(s)** | a thin shell round the page |
| Crowds | [MultiMesh](https://raw.githubusercontent.com/godotengine/godot-docs/stable/tutorials/performance/using_multimesh.rst): one draw call for thousands, the same idea as way B | instanced drawing, 511 to 1,023 a call **(s)** | way B: one draw call |
| 2D lights on the web | [16 on one item, 256 in view](https://raw.githubusercontent.com/godotengine/godot/4.8-stable/drivers/gles3/rasterizer_canvas_gles3.h) by default | no fixed limit found | 250 here, no limit but time |
| Price | free, MIT | free under $200,000 a year **(s)** | – |

**The web page.** It would still exist, as a sealed box that takes megabytes and some seconds to start in place of a fraction of a second.
The homepage valley, the archive and the catalog are React islands that share this code; they would stay as they are, so the land would have
two renderers to keep alike. Godot's own documentation says the web version is slower than the app "by a significant margin", with caveats in
mobile browsers. Threads in either engine's web build need shared memory, which
[an Android WebView does not have](https://github.com/mdn/browser-compat-data).

**Updating without a store.** Today a new page is a new game. Google Play's
[rule against downloading program code](https://support.google.com/googleplay/android-developer/answer/16559646) names JavaScript in a WebView
as allowed **(s)**. A native Godot app can load [packs](https://raw.githubusercontent.com/godotengine/godot-docs/stable/tutorials/export/exporting_pcks.rst)
that hold scripts and pictures, and that looks allowed as well, though nobody has confirmed it here; the fetching, checking and signing would
be ours to write, and the engine itself still needs a new app. Unity can send new pictures that way but not new code: every change of a rule
is a new build **(s)**.

**When it would be the right choice.** If the game turned to three dimensions, needed real physics, a console, or a team that already knows
the engine. Or if the phone showed that way B cannot hold the battle for a reason that lies in the browser and not in the amount drawn; the
test page would show that as a low script time and a low time to the end, but frames missed all the same. A thousand flat sprites is not such a
reason in itself: both engines would send the chip much the same work as way B does.

## The long run

1,000 people at night, 30 seconds, always the same five seconds of battle. One frame set is drawn to its end while cool, just before and just
after, so heat shows as the last number being larger than the first. Here the numbers wander by 20 to 50% from the load of the machine alone,
so nothing about heat can be read from them. On a phone, over a cable, a longer one is `?run=1&heatway=AB&heat=180`.

## A second pair of eyes

The code was read and run by a checker that was not told the reasons behind it. What it found was put right before the numbers above were taken:

- B could seem quick when the browser had taken its picture away. That is noticed now, and the case is run again.
- B laid the night over the full screen, A over the small picture. Both use the small one now.
- Missed frames are counted gap by gap, and the longest gap is shown.
- TypeScript, Rust and the worker are timed over the same 400 steps.
- The long run repeats the same frames, so that a change means the device and not the battle.
- The page counts a case again if it was out of sight in the meantime.

What remains: the time "to the end" joins script and chip and leaves out putting the picture on the screen; and neither of us could try a real
chip.

## Running it

On the phone, open `preview/battle.html` and press **Run the test**. It takes about two minutes, ends on one screen to photograph, and has a
button that copies everything. A case that falls under 5 frames a second is stopped, and larger crowds in that view are left out. Afterwards the
battle can be looked at freely.

```sh
node bench/build.mjs                          # builds preview/battle.html (needs rustc with wasm32-unknown-unknown)
node bench/measure.mjs phone3 4 "ways=A"      # one shape, slowed 4 times; phone3, phone2, desktop or pixel
node bench/shots.mjs <folder> 1000 300        # A and B on the same frame, compared
node bench/split.mjs                          # where A's script time goes
node bench/poke.mjs                           # a lost picture, copying, stopping, free look
```

`?run=1` starts it without a press, and the results are on `window.result` (`done` is true at the end). Others: `n=`, `zooms=`, `light=`,
`ways=`, `think=0`, `heat=`, `heatway=`, `small=0`. The build takes its art from commit `f82d71f`, not from this branch's `src/`, because the
people's gear and the night's light are only there; that commit has to be present in the clone.
