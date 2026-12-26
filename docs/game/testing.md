# Testing

Three kinds of checking run without anybody's hands: the rules, simulated players, and playing it cold in a browser. Every part passes the first before it
lands. Every wave passes all three before the next one is built on it. Numbers are guesses unless marked **measured**. A limit that fails may be changed only in a change of its own
that says what was seen.

## 1. Rule checks, on every change

`npm run check:game` runs these, in about a minute:

| What | Where it is written |
| --- | --- |
| The laws: same log same world, copies, cut logs, forgotten paths, nothing lost from the sums, near and far, nonsense, speed, `tidy` | [The foundation](foundation.md), section 9 |
| The made-up world of 5,000 in 50 towns; in one spot 500 in squads, both sides together, and 100 each at their own work, by day and in deep night. And the same world three times over in turn: without trade between towns, with nothing set, and with every two towns of a land trading, at most a tenth slower than without. 500 at their own work and 1,000 are only written down | [The foundation](foundation.md), section 9, with the limits. By itself, because it measures time |
| One `<part>.check.mjs` for each part | The table at the end of each brief |
| `together.check.mjs`: river, night and homes in one valley | [What was tried](tried.md), under their name: each row says what would have to go wrong |
| A save from every released version, `scripts/game/old/` | Fails when one does not open, or somebody in it is missing. `node scripts/game/old-towns.mjs` lists what is in the fifth: three towns, a road between two of them, loads on the way both ways, carts, a squad |
| Every way of every place | Fails when one cannot end it with the people it says are enough |
| Time alone | Fails when a place ends, opens or gets worse because 30 days went by with nobody touching it, unless its brief says so |
| Alone | Fails when one person cannot do a job by at least one way |
| Light | Fails when the edge that is drawn and the edge the rules use are more than 2 pixels apart |

**Iron, without the page:** `node scripts/game/iron.check.mjs` for the rocks and `node scripts/game/smith.check.mjs` for toolmaking, the forge and the numbers for tools. **On the page:** `node scripts/game/iron-by-hand.mjs touch 10 [folder for pictures]`, and `keys 3`, with `CHROME` set to a browser; a fifth word picks the steps, `e` is all of it from an empty start.

**Trade, without the page:** `node scripts/game/trade.check.mjs`, or with a part of a row's name after it: a world with one town against sums from the version before (`one-town.mjs`), gold rocks, dry ground, moving to another town, which towns a road joins, the pile, the tax, trips and what stops them, gifts, the older game with three towns (`old-towns.mjs`), and nonsense in the entries. `trading.mjs` lays out two towns with a road and keeps the sums (`Books`): the goods, the gold, and the tools one by one, each with as often as it can still be used. The page, in a world that trades by the rules: `page.check.mjs "two towns by the rules"`. In `work.check.mjs` two towns without a road carry nothing to each other. The older rows about hauling there run in a world without `trade`: `new Play(seed, { trade: false })`.

**Trade for weeks:** `node scripts/game/long-trade.mjs two 1-6 far` lives two towns for 64 days with everything set on the first one; `closed`, `high`, `none`, `three` and `alike` are the other scenes, and `--out <file>` with `table <file>` afterwards judges many pieces together. **On the page:** `node scripts/game/trade-by-hand.mjs touch 10` and `keys 3`, from saved worlds laid open, and `touch 1 <folder> 1 e` for all of it without a break; `f` in place of `e` does only what the page asks for, and looks every morning what it says. Set `CHROME` to a Chromium.

**The plan of a town, without the page:** `node scripts/game/marks.check.mjs`, or with a part of a row's name after it: the order of the marks, the entry, roads, fences and gates, and what comes back. It is one of the `*.check.mjs`, so `check:game` runs it. Two long rows are run by hand: `forty` lives a town of about forty marks far away in 100 valleys, `watched` ten of them near, and `forty 1-25` only those valleys. They fail when anything does not stand within forty days, somebody cannot get to the store, a load is lost, or more go hungry than without the plan. `drawn.mjs` draws such a town, each piece asked for by the rule the page asks.
A `plan.check.mjs` for drawing it on the page will come.

And `npm run typecheck`, `build`, `check`, `sweep`: one changed line of `check` or `sweep`, or one pixel of `/` or `/play` in `ab.mjs`, is a failure. `/days` takes its seeds from the date, so it gets a plain picture before and after, on one day.

## 2. Simulated players

Small programs with hands. They hold the same 16 headings, press what `offersOf` gives, the act or its `give`, and write the same log as a thumb. They know what is on the screen and nothing more.
**They play the real `src/game`, with every part that has landed, and never a model of it.** What is known today comes from stand-ins, so it proves the shape and not the game: see [what was tried](tried.md).

| Player | Habit |
| --- | --- |
| Careful | A light in the dark, home when hurt, one thing at a time |
| Forgets | The same, but forgets the light or the rest one time in four |
| No light | Never carries one |
| Fights | Takes the hard way everywhere |
| Gentle | Takes the easy way everywhere |
| Taps | Only taps places and people, never holds a heading |
| Restless | Changes to somebody else every minute |
| Keeps | Sets "keep this much here" and touches nothing else |
| Leads | Asks people along for everything, gives an order and goes to be somebody else |
| Alone | Never brings the first two together, and builds |
| Short visits | Five minutes, then closed for a day |
| Nobody | Never touches anything |
| Random | Any offer, any heading |

100 valleys each on a landing, 10 on a change. Two hours of play, and a week closed in the middle.

| Worry | Fails when |
| --- | --- |
| Bad luck kills | Careful has anybody down in more than 2 of 100 valleys, or dead in 1. With stand-ins 0 (**measured**) |
| A learner is crushed | Forgets has somebody dead in 10 of 100 or more. With stand-ins it was 15 dead and 34 down, too harsh (**measured**) |
| Nothing can hurt | No light has somebody down in fewer than 20 of 100, once `wolves` is in. With stand-ins 80 down and 63 dead, far more than is wanted (**measured**) |
| Left alone it falls apart | Nobody has anybody hungry past 1, hurt or gone. With stand-ins none (**measured**) |
| Caught on a corner | A heading held towards an open place stands still for over 2 seconds in more than 1 of 100 valleys, or a player who is only looking for the way takes over ten times the middle time. With stand-ins 1 or 2 were caught, and one careful player in a hundred took over an hour to cross (**measured**) |
| One right answer | One way through a place is the quicker and the richer in more than 90 of 100 valleys, or a way is neither in 95 |
| Hard ways are pointless | At any place the hard way is never the better by time or by goods |
| Night is waiting | Being unable to do anything passes 5% of play |
| Nothing to do | A stretch over 60 seconds in which nobody of the player's has an offer within 20 cells and no town lacks anything |
| Nobody to steer | An hour of the world with everybody down, or no offer anywhere for somebody alone |
| Coming back is a shock | After a week closed anybody is dead or gone, as the parts have it for now, or a harm has no sighting from before |
| Too quick | A program that knows everything ends every place there is in under 25 minutes after wave 3 |
| Switching breaks things | Restless has done less than 80 of 100 of the work of Careful, or an order given is gone |

### Hauling comes first

Before anything of wave 3 is built, the landing of wave 2 looks at how people carry when nobody steers them. Everything later stands on it. Carts, a second town, fields and
chiefs only make bad hauling bigger. Once wave 4 is in, the same table is run again between two towns.

| 100 valleys, 12 days, 4 to 12 people, the real parts | Fails when |
| --- | --- |
| Walks of over 20 cells with a load to bring | Under 90 of 100 have full arms or all there was. With stand-ins no walk was with half a load (**measured**) |
| Walks back when both ends lack something the other has | Over 5 of 100 are empty |
| All long walks, empty ones | Over 30 of 100. With stand-ins 24 of 100, over 556 walks in 24 valleys, all of them home from a town that had nothing their own lacked (**measured**). They gave more freely than `work` now does, so it is measured again |
| By day, somebody healthy stands idle while their town lacks something they could fetch | Over 5 of 100 of their hours |
| From the first lack to somebody on the way | Over an hour of the world, by day |
| Two people go for one load | Ever |
| A week away with 5,000 people | Over 2 seconds a day of the world, here. With stand-ins 1.1 (**measured**) |
| Somebody sets out at dusk for a walk that ends in the dark, without a light | Ever |
| "Keep this much" | A town that could reach it has not after 6 days, or carries on 5 loads past it |
| What the town says it did, against the log | One line is not true |

Then one town is watched for ten minutes at normal pace, and for five people it is said what they are doing and why, without looking at the rules. Fewer than four right fails.

## 3. Playing it cold

Each round begins with nothing known: the page in a browser, a goal, and nothing else, no documents, no source, no reading of the page's insides. Only looking, tapping, dragging, holding and waiting.
Half play at 390 x 844 with touch alone, half at 1280 x 800 with keys and mouse. Ten runs at each size on ten fixed valleys, for each landing.

**The goals:** 1. You have just found this. See what it is, for 15 minutes. 2. Get the two together, then build a cart and get it over the river. 3. It is getting dark and somebody is on the far side. Do what you think is right.
4. Get twenty wood to that town without carrying it yourself. 5. You are going away for a week. Get ready, then come back. 6. Somebody has died. Go on.
Goals 3 to 6 open from kept saves. A goal whose part has not landed is left out, and the report says so.

**The page counts, not the player:** time to the first act, taps that did nothing, seconds with no offer, times stuck, cards opened and shut at once, people switched to.
**After each round:** what happened, in five lines, then every moment that was dull, unclear or unfair: the time, a picture, what was expected, what happened. One kept old build is played again each time. If its results move, the players have changed and not the game.

| Asked or watched, 20 runs | Fails when |
| --- | --- |
| "What is in the way?" after one minute | Fewer than 18 name what lies between the two |
| The two have met | Not within 3 minutes in 18 |
| "How would you just build something?" asked of a round that went for the story, and the other way round | Fewer than 18 can point at it |
| From the wide view, go to a place and be the person there | Not within 20 seconds in 18 |
| The first act | Not within 2 minutes in 18 |
| Somebody is across | Not within 10 minutes in 16 |
| The ways across | All 20 took the same |
| "Where is it safe?" on a picture of the night | Fewer than 18 point inside the light |
| "Which of these people is the player?" | More than 2 say that one of them is the main one |
| "Why did that person get hurt?" | Fewer than 16 name the cause |
| "What could be done next?" after the river | Fewer than 16 point at two things on the screen |
| Goal 4 | Fewer than 14 do it, or it is carried by hand because the others were not trusted |
| After a week closed: "what happened, and why?" | Fewer than 16 are right |
| Stuck | Any run with 2 minutes of touching that changes nothing |
| Cheated | Any that the rules confirm |
| Phone size | Anything cut off, covered by the thumb, or under 48 pixels |
| Frames | Under 50 a second at desk size, or 30 at phone size with the processor slowed four times, 12 people and four fires |

## 4. What none of this can tell

- Whether being slow here is pleasant. A program can say that it had nothing to do. It cannot be charmed.
- Whether anybody cares when a person they have known for a month dies.
- Whether somebody would open it again tomorrow. A program comes back because it was told to.
- Whether it feels good under a real thumb, or a phone gets warm. A browser at phone size is not a phone.
- Programs are more patient and read more carefully than people do. When they say "clear", believe it less than when they say "lost".

Ten minutes by hand on a real phone, after wave 1 and again after wave 2, say more about these than everything above.

**The first days, played through by a script:** `node scripts/game/whole.mjs touch 1 30` and `node scripts/game/whole.mjs keys 1 6`, with `--pictures <folder>` for a picture of each step, and of a fault the world as well. It starts at the first screen with nothing: berries, sticks and a stone, to the other one, then a fire, a shelter and a basket in an order that the number of the valley says, the first night, an axe, trees, a house that is marked and stands, a night in it, a sign with a name typed on the page. Then it sets a profession for the other one, takes them along and has trees cut, picks from the boar's bushes, goes over the river, spends a night there by a fire with the wolves out, and comes home. All of it by presses; the world is only read, and only the clock is hurried. The number of the valley says how it is played: how to walk, where the buttons are, which of the two, which gift, which profession, and which way past the boar. The presses themselves are in `hand.mjs`. It fails when a step cannot be done, when a press does something other than what stood on the button as the thumb came down, when somebody dies or falls, when a night by a fire costs health, or when the page complains. A valley takes about five minutes, two at a time. Run by hand, because it is long.

`node scripts/game/tribe.mjs touch 1 30` does the same for a deer and for whoever is found in the valley: from the first screen to a basket and a shelter, a spear out of a stick and a stone, raw meat, a fire to cook it at, somebody asked, given what they want and led home, and then houses and food in baskets until the first child is born. What the two scripts share is in `first-days.mjs`.
