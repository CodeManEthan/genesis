# Walking on /play: what was wrong

Notes from playing the page before any change, at 1280×800 and at 400 px wide
with touch, on seeds 1, 7, 42 and the day's own, between 03:00 and 22:00.
Worst first.

1. **You cannot find yourself.** On seed 42 at 11:00 the founder starts exactly
   behind a villager. Walk a step and a fir covers them completely. Nothing on
   the page says which figure is you, and the navy coat goes dark at night.
2. **Walking is a crawl.** 24 px of valley a second sideways and 12 up the
   screen, so crossing the window takes about half a minute.
3. **The keys die.** Touch the time slider once and WASD stops working until
   you click elsewhere. Ctrl+D or Ctrl+S walks. On a Mac a key let go while ⌘
   is down never comes up, and the founder keeps walking.
4. **With reduced motion on, it runs at a third of the speed,** four frames a
   second: 5 s of holding a key is 100 ticks of walking instead of 300.
5. **It sticks.** Holding a key into a slanted river bank or a house corner
   stops you dead: 9% of all ticks with a key held go nowhere. The legs keep
   walking on the spot. A wall raised where you stand locks you in for good.
6. **The camera lurches.** It runs 58 px ahead on every start and drifts back
   on every stop, so the founder slides around the window. The founder and the
   camera round to pixels separately, which makes the figure shiver.
7. **The figure looks odd.** It shows its face whichever way it walks, the
   boots lift but never step, so it slides over the ground.
8. **You cannot tell what F does.** A dashed diamond follows you everywhere,
   a second one lands on a tree, the two overlap, and the words are in the far
   corner ("takes the offer"). F with no tree near does nothing at all.
9. **Felling has no moment.** The axe goes up and down once and the tree is
   gone between two frames; the valley is rebuilt in one go and everyone in
   town jumps to a new place.
10. **No phone.** No way to walk or fell, key hints for a keyboard that is not
    there lying over the zoom buttons, half the page blank, and an up or down
    drag scrolls instead of moving the map.
11. **Fit does not stay.** It frames the valley and the camera slides straight
    back; the next step is then taken by a figure three pixels tall.

## Pictures

Same valley and hour on each side.

- `1-first-look-before.png`, `2-first-look-after.png`: seed 42 at 11:00, as the page opens.
- `3-walking-right-before.png`, `4-walking-right-after.png`: the middle of the screen while D is held, a frame about every tenth of a second.
- `5-phone-before.png`, `6-phone-after.png`: seed 1 at 16:00, 400 px wide.

## Found on a second, fresh try, and fixed

- The felled trunk was on the ground before its tree had gone over.
- A walking key still held after F called the axe off.
- Changing the pace, a new valley and midnight put the founder back at the first doorstep without a word. They still do, and the page now says so.
- The lantern went out just before midnight, with the town's own lamps.
- On a phone the open clock covered the zoom buttons and did not show the time.
- The offer jumped between trees while walking past them.

## Still open

- Changing the pace, or midnight, still ends the walk.
- Fit shows the founder very small; the tag over their head is what finds them.
- There is no pinch zoom; the + and − buttons do it.
- Reloading a link while the day is playing starts from the hour the link was last written with.
