# Night

A world begins with nothing: [beginning.md](../beginning.md). What is said there goes before what is said here.

Wave 1. The dark can be walked in. It is slower and riskier, and whatever is lit is safer ground. A light helps whoever stands in it, a lit town does better, and both can be seen from far off.

![A fire on the far bank and a torch on this side](../pictures/3-night-across.png)

## What a player can do afterwards

Break a few sticks and walk out into the dark behind a small light. Burn a load of wood for a torch that lasts the night. Set a post beside a path and
light it. Sit at a fire, dry off after wading, and put it out when it is better not to be seen. Let go of somebody at dusk and trust them: they
make a light first, or come in.

## Files

Owns `src/game/parts/night/` (`rules.ts`, `words.ts`, `art.ts`, `paint.ts`, `panel.tsx`, `sheet.tsx`) and `scripts/game/night.check.mjs`.
**Reads:** the world, core, `World.squads`, `offers.homes.bedless` and `asleep`, `offers.lead.keepsUp`, `offers.wolves.roam`, `offers.traits.level`. **Offers:** `fireBy(w, land, c)`: of the things whose light burns now, reaches 7 cells or more, is within 40 cells of `c` and can be reached from it, the nearest by `apart2`; of two equal ones the lower number; else null. `lasts(w, who, fire)`: it burns until an hour before morning with what lies near and is put on it while they sleep (rule 10); at a town's own fire only if it does by itself.
**Slice:** `{ torch: Record<PersonId, Tick>; watched: Record<TownId, [PersonId, number]>; peat: Record<ThingId, Tick>; ties: Record<PersonId, Tick> }`: when each torch goes out; who last sat up in each town and in the night of which day; who of a squad on the move is tying its light as they walk, and when that is done; and until when a fire burns peat, set by `night/feed` with `data` 1 and only for the colour of the smoke. All empty when it is missing.

## Things and acts

| Kind | Where | What it is |
| --- | --- | --- |
| `night/post` | Open ground | A post with an iron-bound basket. `light: { r: 5, to }`, `n: { oil: 0 or 1 }` for what burns in it. It stays when out |

Fires are `hands/fire`. Night makes them only through that act, and feeds them with `burn`. Wood out of the arms is `hands/relight`; `night/feed` is for what lies near.

| Act | Offered when | `on` | Ticks | Cost | Result, rank |
| --- | --- | --- | --- | --- | --- |
| `night/sticks` | `make: 'hands'`. Dark, no wood in the arms, no torch or one with under 600 ticks left. The button names what is laid down, and the third load with a sack | Own cell, `own` | 100 | Nothing | `hand: 'torch'`, out after 1,800 ticks. Rank 2 where it is not lit, else 7 |
| `night/torch` | `make: 'hands'`. No torch or one with under 600 ticks left, by day too; 1 wood in the arms | Own cell, `own` | 20 | 1 wood from the arms | `hand: 'torch'`, a spear or a bow goes on the belt, burns until 6; one lit by day burns 2,400 ticks, or until 6 if that falls in the dark. Rank as above, 9 by day, 4 from 18 where it is not lit |
| `night/douse` | A torch in the hand | Own cell, `own` | 10 | | `hand: null`. Rank 9 |
| `night/feed` | A `hands/fire` within 2.4 cells with under 600 ticks left, or out; wood near and none in the arms (that is `hands/relight`), or peat | The fire | 20 | `data` 0: 1 wood. `data` 1: 1 peat | `burn` 2,400, or 7,200 for peat. Rank 3. Fed by whoever is steered, a fire for the night stays, as with `hands/relight` |
| `night/post` | Always, `make: 'spot'`; 1 wood in the arms with 1 oil (`data` 1), or 2 wood (`data` 0) | The cell that was picked, no post within 8 cells of it (`night/post-near`) | 400 | What is named | The post, lit for 43,200 ticks with oil, 2,400 with wood. Rank 8 |
| `night/fill` | A post within 2.4 cells with under 600 ticks left; oil or wood in the arms or near | The post | 40 | `data` 1: 1 oil. `data` 0: 1 wood | `burn` 43,200 or 2,400, and `n.oil`. Rank 3 |
| `night/out` | A burning `hands/fire` or post within 2.4 cells, in the dark | It | 20 | | `burn` by minus what is left. Rank 9 |

**Near** means the first by number of the stores, heaps and standing carts within 8 cells that has it. A heap within 5 cells of the landing or the narrows waits for a raft or a bridge and is left alone, at the narrows only until a trunk or a bridge lies there. Peat in the arms counts as near. Every `done` looks again: no fire, no wood or an older post in the way gives `[]`. A fire or a post with less than two hours in it still takes wood by then, and a post less than a day takes oil: far lands act once an hour.
What happens to whoever is steered (`night/burnt-out`, `night/laid-out`, `night/chilled`, `night/stirred`) is news of weight 2, because the page shows no line for less.

## Rules

1. **One hand.** Whoever has a spear or a sack and takes a torch lays that down: `ask` with `hands/lay`, `d` the person, before `hand` is set. `hands/take-up` picks it up. A torch does not lessen what the arms carry, but a sack put down for one does: the third load lies there.
2. **Rings, in cells:** house 3, torch 3.46 (`litAt` has it), post 5, fire 7. Pace in and out of light is `paceOf`'s.
3. **Going out.** Only where somebody looks does a torch have a time: `lights` counts a new one within a second, all of them in one slice. In other lands it burns till dawn. The core copies a slice whenever it is given, and one with thousands of times in it took 10 ms. Near, once a second, a torch whose time in the slice is past gives `hand: null`, but only if the hand still holds a `torch`: else only the time is taken out. Far, the `hour` does it. At `dawn` every torch goes out and `torch` is emptied.
4. **Wet and cold.** At each hour of the dark, near and far alike: whoever in that land has `wetTo > w.t` and is not within 7 cells of a burning fire or 3 of a house loses 1 health (`night/cold`); with `wear: 'pelt'` only when the hour is an even number. Somebody with `wetTo - w.t > 1300` is only just out of the water and is passed over that once. The hardy of level 10 lose nothing by it. Within 5 cells of a burning fire they dry five times as fast: near, `wetTo` less 80 once a second; far, `wetTo: w.t` at the hour. They shiver from the first tick.
5. **A light can be seen.** Every light is a `Thing.light` or a torch in a `hand`, so the parts with beasts and raiders read it there. In the wide view the page shows the light of each town.
6. **Posts** can be set anywhere. One every 8 cells makes a lit way. A post burns by day as well, so oil lasts three nights and three days.

### Those nobody is steering

**Somebody with a `trip` gets nothing from rules 7 to 10:** `next` is null for them. How they spend the night is the [trip's](trips.md) choice, and that may be to stay dark. A torch for walking or working in the dark (rule 8) they still make, alone and in a squad. A choice to stay dark is not known here until `trips` says so.

7. **In before dark.** At each hour from 15 to 18, for everybody in that land who is unsteered, in no squad and not down, whose plan is not from `night`, `life`, `homes` or `lead`, and who is not somebody adventurous from level 5 on the way the player sent them (those are not asked for sticks at 15 or to sit by the fire at 19 either): take the walk from `placeOf` to the nearest, by `cost`, of their own town's houses and any burning fire of 7 cells or more, in ticks, `cost / 70`. Whoever is at a task of `work` and would be through with it and home by 19, by the reckoning of rule 4 in [work](work.md), is left to end it. The hardy have 500 to 1,100 ticks more, by `offers.traits.level`, with a light. The adventurous from level 5 on are left alone while they walk where the player sent them (`pressesOn`): they go on through the night. A fire that is out by an hour after dark does not count while there is a better one. Until the first two have met each keeps to the side where they began. Of the others: at 18 they leave if that place is more than 10 cells off. At 15, 16 and 17 they leave if the walk is over `(18 - hour) * 600`. Leaving is `plan`: go there. The load stays in the arms, unless the way is through the shallows: then all but one load is laid down first.
8. **A light before setting out.** A squad on the move in the dark has one torch: its leader ties it, or the first in the ranks with a free hand when the leader is steered. It is tied while they walk and not by a `plan`, because whoever stands still falls out of the ranks and takes the light along: 250 ticks by `ties`, or 100 when it is begun before dark, so that it burns at 19. The next one is begun before the first is out. Nobody else in the ranks needs one, and any other torch in them is put out. What counts is a torch in the ranks or within 3.46 cells of the head: somebody steered far off lights nobody. A squad at work has one light too, near its head. A squad that stands ties none. Otherwise nobody unsteered walks or works in the dark without a light:
   - `next`, asked before every other part: dark, no torch, and either not lit where they stand or awake for less than `7 * HOUR` since `woke`: `night/sticks` first.
   - Near, once a second, for the people of that land, and far on each `hour`: dark, no torch, the first step a `go` or an `act`, and `litAt` says no where they are or four cells on: (from one light to another within 10 cells nobody needs one. Each person is asked once in 20 ticks, by their number) a `plan` with `night/sticks` put before the same steps, `slot`, `trade` and all. Whoever has a spear in the hand for work leaves the work instead, since the torch would take its place.
   - Near, as often, a torch that has 600 ticks or less left (far they have no time), held by somebody walking or working where no thing gives light: the same.
   - Another part that sends somebody out in the dark puts the act first itself: `{ kind: 'night/sticks', on: their cell, need: 100, own: 1 }`.
9. **To the light.** Then, in `next`, dark, `keepsUp` says no, not one of the hardy with a torch and time left, not lit by any thing, and nobody down in this land: go to the place of rule 7. In the dark only lights on their own bank count, unless `offers.river.dry` says that the way there is dry: a raft is none, and where the shallows are the shorter way a trunk is none either. With a free bed on this bank (`offers.homes.bedBy`) nobody lies down by a fire: `homes` sees to them. If they are wet, the nearest fire comes before a house, and they wait there 200 ticks at a time until dry. If nothing lit can be reached, but there is a fire by their store and wood to light it, they go there, and `hands` sees to it. Else they make a camp, on their own side while the first two have not met: 1 wood in the arms, `hands/relight` on a fire within 8 cells that is out, else `hands/fire`; a heap of their town with wood within 8 cells, take 1, and if no arm is free one load is laid down for it, food last; a tree within 8 cells, `hands/fell`; none of these, stay with the torch and wait 200. Whoever has their store over the water, with no crossing, lies down by the fire they are at; before that they fell a tree within 5 cells of it if the wood there will not burn until morning. Where a cart does not get through they leave it standing.
10. **Who feeds the fire.** A town's fire is the nearest `hands/fire` within 5.5 cells of its `at`. It is kept in all night when `bedless` is over 0, or `wolves.roam` says yes and the town is on the far side, or a sighting names the town. At 19:
    - 1 peat in the store: the nearest unsteered grown person feeds it once, `data` 1, and nobody sits up.
    - Else, with 3 wood in the store, somebody sits up: unsteered, grown, not down, health over 6, not `worn`, not last night's; the highest reputation goes last; then the lowest number. If only last night's is left, it is them. The plan, slot `night/watch-<town>`: go, feed, wait 2,100, feed, wait 2,380, feed, wait 2,040. That is 3 wood and a night without sleep, or less where the fire has some of it already. While they are at it `hands/tend` for that fire is given to nobody. `homes` says what it costs them.
    - No such fire: go to the store, take 1 wood, go to `at + 2`, `hands/fire`, and then the same.
    - On each later hour, if nobody holds that slot and the fire has 600 ticks or less left, the next one in the same order is woken for it.
    A fire away from any town, with somebody asleep within 5 cells, gets 1 wood from what they carry (not out of the arms of somebody steered) or what lies near whenever an hour or less is left. That is paid at the hour and wakes nobody: whoever is steered would not be asked by `next`. Until the first two have met only somebody steered has this: the wood sent the other to farther trees, and past the first.
11. **Posts of a town.** A task for `work`, rank 2, 1 hand, `night/post-<thing>`: when a post of the town with `n.oil` 1 has under 14,400 ticks left and the store has oil: go to the store, take 1 oil, go to the post, fill it. A post lit with wood is only filled by somebody who is steered or in a squad.
12. **Somebody alone** can do all of it. They feed their own fire and are worn the next day.
13. **Closed:** the same rules by the hour. Wet and cold take health only where harm may come at all: `harms` in `src/game/closed.ts`.
14. **Fires of the night.** Somebody nobody steers goes to a fire a player made, feeds it and lights it again when it is out and they have what it takes. Only when they can get to none do they light their own: `n.night` 1, gone at 6 whatever is left of it, near and far, open and closed. A fire of a player's stays when it is out. Whoever is within 12 cells of somebody who is lighting one waits for that one.
15. **Sticks do.** 4 sticks feed a fire like 1 wood, sticks first. From 15 to 18 one of those near each other without a bed or a shelter lays by what the night needs, beside the fire, or at the edge of the wood where one will be lit. No more than will be burnt: what lies there already and what is in their arms counts, the last sticks stay in the arms to light it with, and the fire is made where the pile lies. Whoever sleeps by a fire burns the pile nearest to it.
16. **A shelter keeps as warm as a fire:** no cold for whoever is within 3 cells of a roof (`isRoof`). It gives no light.
17. **Without a store** a camp has a fire of its middle all the same (`heartOf`), and the two before they have met each keep to their own half.

In the early trial, before unsteered people did what rules 7 to 9 say, careful players lost somebody in most valleys. Afterwards none did in 100 (**measured** there, wolves were a stand-in). There a torch of sticks lasted until morning; the check below must show the same for 1,800 ticks.

## Art

**Used:** `drawTorch`, `drawPersonShine`, `torchAt` and `PersonState.torch` in `src/art-people.ts`; `drawFire` with its four states, `drawPostLight` for a post with oil, both in `src/art-first.ts`; `fireLight`, `torchLight`, `lampLight`, `flicker`, `paintNight` in `src/light.ts`. The page draws the pools of things and torches from their cells; `lights` here is empty. A squad has one light there, torches close together share one, and `shared` in `page/frame.ts` holds many lights on one spot to the strength of 1.7: twenty torches on a few cells leave the ground its colour. In the wide view the page does not light a torch or a post in a town, so `shine` here gives each a small flame, one for a squad.
Fires are drawn by `hands`; this part adds only the blue smoke of peat. A torch left lying is there too, and arms held out to a fire are `act: 'warm'`.
**New, in `night/art.ts`:** the basket on its post, burning high and low, just out, and empty; breath and drops of somebody cold, who moves a pixel to and fro; moths at a lamp; the smoke of peat; a flame as it is seen from far off. Each is a `Pic` with a key for every frame, given as a `Stamp`; flames and glow go through `shine`.
All of it, day and night, goes on `sheet.tsx` with a line of coverage.

## Checks (`night.check.mjs`)

| Check | Fails when |
| --- | --- |
| Careful with light, 100 valleys, six days, a biter that hurts anybody unlit on the far bank after 560 ticks | Anybody goes down |
| Two people nobody touches, left on the far bank at 20, four nights | One is bitten, crosses in the dark, or is not asleep by a fire at 2 |
| The biter, on somebody without a light and with one | It does not bite the one, or bites the other |
| A squad of forty through the dark, its leader steered and not | It has other than one torch, or walks on unlit |
| A squad with somebody steered far off; twenty at work; a trip, alone and in a squad | Unlit for longer than the tying takes, or more than one light |
| With a cart that does not get through; with a spear at a hunt, let go of at dusk | Not in the light by 23 and 21, or the load is lost |
| Four on one cell tie torches at once | Any of them has it sooner or later than one alone |
| Unsteered people set down at 21 at ten far places, 100 valleys | One of them takes a step out of light without a torch, or is not lit by a thing within 2 hours when one can be reached |
| Work far off, at 18 | Somebody unsteered, in no squad and not hardy is more than 10 cells from a light at 19 |
| Wet at 20 with a fire 20 cells away, unsteered, 100 valleys | More than 1 health is lost |
| Wet all night with no fire, steered | Fewer than 2 or more than 3 health for one wading |
| A town with somebody bedless, 3 wood, 30 nights | The fire is out before 6, more than 3 wood goes in one night, or the same person sits up twice running while another could |
| The same with 1 peat | Anybody sits up |
| The same six days, near and far | Health differs, or a person |
| A post with oil | Out before three nights |

## Must not touch

The foundation, `src/light.ts`, any `src/art*.ts`. No beasts and nothing that bites: `wolves` does that. No beds, no `worn`, no `woke`: `homes`. No peat dug and no oil made. No water: `homes`. No mood, and no hour at which something happens because it is that hour of a certain day.
