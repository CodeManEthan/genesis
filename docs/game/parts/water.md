# The black water

Wave 3. By day it is flat and nothing bites near the bank. After dark long shapes lie under it and turn towards any light. They are food, and they are oil.

## What a player can do afterwards

Sit with a line by day and catch small ones. Weave a trap and find something in it every morning. Stand on a stone at night with a light, wait until a shape comes inside the ring, and strike.
Or take a second person out on a raft with a fire at the bow. Come home with oil for the lamps.

## Files

Owns `src/game/parts/water/` (`rules.ts`, `words.ts`, `art.ts`, `paint.ts`, `sheet.tsx`) and `scripts/game/water.check.mjs`.
**Reads:** the world, core, the survey's `water` and its letters; `offers.work.lacks`. **Offers:** none.
**Slice:** `{ [land]: { stone: Cell; deep: Cell; left: number; since: Tick; shy: Tick; over: 0 | 1 } }`. `left`: big fish still to be had from the bank tonight. `since`: since when a light has lain on the water, -1 for none. `shy`: until when the shapes keep away. A missing slice reads as `{}`. The part's `land` finds both cells, writes `{ stone, deep, left: 3, since: -1, shy: 0, over: 0 }` and makes the stone. No `water`: nothing is made.

## Where it is

- **`stone`**, where people stand: of the cells within 8 cells of `water` that can be walked to from it and have a `~` cell within 2 cells, the nearest to `water`; then the lowest number. If there is none, `water` itself.
- **`deep`**, where the shapes come: of the `~` cells within 3 cells of `stone`, the one with the most `~` in the 5 x 5 cells round it, then the lowest number. If there is none, the nearest `~` cell.

Lake or river bend makes no difference to any rule. On the far bank the wolves' rules hold there as anywhere, and a light answers them.

## Things and acts

| Kind | Where | What it is |
| --- | --- | --- |
| `water/stone` | `stone` | A flat stone at the edge. Only a picture |
| `water/trap` | The `~` cell nearest `stone`, not `deep` if there is another | `holds`, `room: 7`, `n: { set }`, the day it was made |
| `water/raft` | `stone` | `holds`, `room: 18`, `n: { night }`, the day of its last outing, -1 at first. For this water only; it crosses nothing |

Those marked own are `own: 1`. `water/strike` and the taking have `rank` 2, the rest 3, `water/line` 6.

| Act | Offered when | `on` | Ticks | Cost | Result |
| --- | --- | --- | --- | --- | --- |
| `water/line`, own | By day, within 2.4 cells of `stone`, room for 1 | `stone` | 1,200 | | 1 food in the arms |
| `water/trap` | Within 2.4 cells of `stone`, no trap yet | `stone` | 4,000, up to 2 people | 6 withies and 3 wood | The trap, holding 6 food and 1 oil at the next dawn |
| `water/strike`, own | Dark, within 2.4 cells of `stone`, a light on the water (rule 2), `left` over 0 | `deep` | 10 | | Rule 3 |
| `water/wait`, own | The same, only in plans of unsteered people | `stone` | 800 | | One big fish, if `left` is over 0 |
| `water/raft` | Within 2.4 cells of `stone`, no raft here yet | `stone` | 4,000, up to 4 people | 7 wood and 2 withies | The raft |
| `water/row` | Dark, within 3 cells of the raft, a second grown person, not down, within 3 cells, 1 wood to hand, the raft's `night` is not today | The raft | 1,600 | 1 wood, for the fire basket | Rule 4 |

Costs lie in the arms or in heaps, stores or carts within 5 cells of `stone`. `ready` adds them up (`whereIs` for a cart) and is false while any is short, or while `water/row` lacks its second person: the work is kept. `done` takes them with one `goods` for each holder, the nearest first, then by number. Where something is missing the offer is there with a `whyNot` that names it. Every `done` looks again.

**Taking the catch:** within 3 cells of the trap or the raft, if it holds something and there is room, an offer with `give: { k: 'water/take', d: { at } }`. The entry looks at the same again and answers with a plan for that player's person: `take` oil, then `take` food, as much as fits. The offer's `act` is `{ kind: 'water/take', on: at, need: 0 }`; only the entry is ever used.

## Rules

1. **By day** nothing big comes. The line gives one small fish a minute, always.
2. **A light on the water:** in the dark, a burning `Thing.light` or a torch in a hand within 7 cells (49 squared) of `deep`. Near, every 20 ticks: there is one and `since` is -1, `since` is now; there is none, `since` is -1.
3. **Striking.** The shapes gather for 200 ticks from `since`. After that one passes through the ring every 160 ticks and is in reach for 40 of them: `(w.t - since - 200) % 160 < 40`. The painter shows it by the same sum. `done` of `water/strike` asks at that tick:
   - In reach, and `w.t` past `shy`: a big fish. `left` one less, 2 food; with the first two of a night also 1 oil. It goes into the arms, oil first, and the rest into a `hands/heap` of their town at their feet. `shy` is `w.t + 60`.
   - Not in reach: a miss. `shy` is `w.t + 400`, and until then none comes.
   The fish spear lies on the stone, so nothing is asked of `hand`: somebody can hold the torch and strike.
4. **On the raft** two go out, one poles and one strikes: one act for both, and they are drawn out on the water while it lasts. It gives 6 big fish, 12 food and 6 oil, into the raft's `holds`, as far as there is room. Once in a night. It does not touch `left`.
5. **Each night anew.** On the `hour` that is 19, near and far, `left` is 3. A night nobody used is not added to the next.
6. **The trap.** At each dawn after the day it was made it gets 2 food, and on every third day from `set` 1 oil, until it holds 6 food and 1 oil. The first dawn fills it. Then it waits. It never breaks.
7. **It is over** when the trap stands, the raft is made, or a `night/post` burns within 7 cells of `deep`: `over` 1, `deed` 1 for whoever did it (for the post, whoever is nearest), news of weight 3, `water/ours`. Only the first time.
8. **What oil does** is in `night`: a post for three nights. The first oil anybody of the player's carries gives one line that says so.
9. **Unsteered people.** Jobs, for `work`, by day: `water/empty-<thing>`, 1 hand, rank 5, when the trap or the raft holds 3 loads or more and can be reached: go, `take` oil, `take` food, go to the store, `put` both. `water/line-<land>`, 1 hand, rank 6, when `lacks` names food and nothing of rank under 6 brings any. Nobody unsteered goes fishing at night by themselves. Those in `lead.group` of whoever is being controlled, within 5 cells of `stone` and with nothing to carry, get `water/wait` in the dark while there is a light on the water, one of them at a time.
10. **Alone:** the line, the trap and the light on the bank. The raft can be built alone, and says that it takes two to go out.
11. **Far:** no light is looked for and nobody strikes. `water/row` and `water/wait` run by their ticks. **Closed:** the trap fills once and waits; jobs of rule 9 go on; nobody goes out at night.
12. **How it pays**, so that the night is worth going out for: the trap 6 food and 1 oil at once and about 2 food a day after; the light on the bank up to 6 food and 2 oil a night; the raft 12 food and 6 oil a night, for two people and a trip to carry it home. If nights feel not worth it, raise these before anything makes the dark worse.

## Art

**Used, `src/art.ts`:** `drawFishJump`, `drawRipple`, `buildReeds`, `buildPunt` for the raft, `drawPunter` with a colour from their look for whoever poles, `buildJetty` for the stakes the raft is tied to. `src/art-people.ts`: `drawPerson` with `act` `'sit'` for the line, `'gather'` for weaving, `'chop'` for the strike, `torch`. `src/art-first.ts`: `drawFire` for the basket. The lake is already in the land's picture.
**New, `water/art.ts`:** a long shape under the water in two sizes, slow, turning towards a light, scattering after a miss; the flat stone; a trap with stakes, empty, with fish, half woven; a line and float; a fish spear; a big fish carried on the shoulder; an oil jar, carried and in a store; the fire basket on the bow with its light on the water.
The shape must be seen over the dark: draw it in `shine`, only inside the ring of a light. Everything is on `sheet.tsx`.

## Checks (`water.check.mjs`)

| Check, 200 valleys unless it says | Fails when |
| --- | --- |
| `stone` and `deep` | One is missing, or `stone` cannot be walked to |
| Each way alone, by the fewest who can | It gives other than the table says |
| A steered walker who strikes when the shape is in reach, with half a second of delay | Under 3 fish in 60 seconds |
| One who strikes without looking, every second | More than 1 fish a minute, on average |
| By day, or in the dark with no light | Any big fish |
| The trap, 30 days, open and closed | It holds over 6 food or 1 oil, or a dawn gives more than rule 6 |
| Fishing all night with a torch, 100 valleys, both banks | Anybody is bitten |
| Loads, counted | One does not meet |
| Two valleys, `water` a lake and a bend | Any rule differs |
| In a browser at night, phone size | An agent cannot say when the shape is in reach |

## Must not touch

The foundation, `src/scene.ts`, `src/art*.ts`. Not the river's raft (`river/raft`) and no crossing. No lamps, posts or torches (`night`). Fish do not run out and there is no season for them.
