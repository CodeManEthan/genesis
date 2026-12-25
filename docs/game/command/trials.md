# What was tried for this

Part of [the design of telling people what to do](README.md). Every number here was measured on the code of `9912cee`, or on throwaway copies of it that are not in the repository. Valleys 1 to 40, near and watched. A day has 13 hours of light. "Middle" is the middle valley.

## 1. Nobody steered, ten days

As there is no entry that lets go, the script did what `letGo` does a few ticks after the start.

| 40 valleys each | Left alone | Brought together, then left | Together, and a basket, a shelter and a house marked |
| --- | --- | --- | --- |
| They meet | **0 of 40**. Nearest 4.0 cells, middle 8.9; it takes 3 | 40, by the one order | 40, by the one order |
| What stands after ten days | **Nothing** | **Nothing** | Basket day 1 at 11:10, shelter day 1 at 16:22, house day 4 at 12:58 in 39 of 40 |
| Tools; portions of food; wood | 0; 0; 0 | 0; 0; 0 | 1 axe; 6; 2 |
| Idle by day, middle and worst | **66%, 68%** | **69%, 70%** | 47%, 54% |
| Idle on days 1, 2, 3, 4, 5, 10 | 42, 70, 70, 70, 70, 70% | 43, 72, 72, 72, 72, 72% | **3, 4, 8**, 34, 69, 73% |
| Longest idle stretch, middle and worst | 5.6 and 5.9 hours | 7.6 and 8.9 | 7.8 and 8.9 |
| Hungry, down, dead, of 80 people | 0, 0, 0 | 0, 0, 0 | 2, 2, **2** |
| Nights | All by a fire | 98% by a fire | 73% in a bed, 13% under a shelter, most of the rest up with the fire |
| Joined, born, deer hunted | None | None | None |

With only a fire and a basket marked: idle 10, 21 and 44% on the first three days.

**The bad ones, with the line that does it**

- **Two starve in valley 15**, on days 6 and 7. The house may be marked where it shuts off the nearest berry cell. `bushBy` (`hands/rules.ts:320-323`) goes on sending them there, and `done` (`:227`) gives nothing, because the ground under their feet is not wood. For ever. It can happen to a player today.
- **Awake in the dark for 8 of 10 nights in valley 30.** They met in the shallows, so the middle of the camp is water, and `campHere` (`night/rules.ts:84`, `:265`) finds no place for a fire and looks for no other.
- **They cannot meet.** `hands/rules.ts:302-307` and `life/rules.ts:28` keep each in their own half until they have.
- **Without a store or a mark `work` has nothing to give** (`work/rules.ts:451`). After the house the basket is full and it is the same again.

## 2. Sent to the woods and forgotten, three days

A camp that has met, with a fire, a basket, a shelter and a house marked at 8 on day 2. At 9 one of them is sent to woods 20 to 30 cells off. **On**: they go back to their routine at the next 6 in the morning. **Off**: they stay until let go. "Own" is their own kind of work around the spot, "fell" is cutting trees there.

"Own" came to one thing: 40 of 40 picked berries, since `jobOf` is what somebody has done most, and that is berries for everybody at first.

**First rules:** they eat and sleep where the game sends them, and lay everything on the spot. **Second rules:** home for the night on the same bank, home when there is nothing to eat, at most 16 wood's room on the heap, full arms go home with them, away from a growl.

| Camp of two | House done, middle | Idle by day, the one sent | Hours of 72 within 10 cells | Hunger, down, dead |
| --- | --- | --- | --- | --- |
| Nobody sent | 40 of 40, day 4 at 13:26 | 15% | 0 | None |
| Home bank, **on**, own; fell | 40 at 12:52; 36 at 16:24 | 8; 20% | 10; 9 | None |
| Home bank, **off**, own; fell | **23; 0 of 40** | 1; **64%** | 32; 28 | None |
| Far bank, **on**, own; fell | 35; 35 of 37 | 9; 17% | 21; 21 | None |
| Far bank, **off**, own; fell | **0; 0 of 37** | 11; 54% | 72; 72 | None. Two people lose health to cold |
| The same for eight days, fell, first rules | | | | **35 of 37 down, 4 dead, 39 bites** |
| The same for eight days, fell, second rules | | | | Nobody hungry, down or dead. Own: 1 down, from cold |

- **A camp of six** has its house on day 2 at about 16:00 whatever happens.
- Under the first rules a feller left 178 wood on the ground while the camp had none. Under the second, 16.
- **The heap is fetched** by the others: 371 pieces with six people, only 32 in 40 valleys with two, since the one at home gets food first (`work/rules.ts:545` before `:546`).
- **Hunters wait.** Under the first rules somebody sent to hunt sat for 73 to 78% of the day on the home bank, and a deer was got in 13 of 40 valleys.
- **Two valleys of 37 have water inside the ten cells.** They waded to and fro and got cold, because both sides count as one bank. The rule has to ask for a dry way.
- **Growls:** 684 in one build in which nobody lit a fire before dark, the longest 23 of the 28 seconds that make a bite, no bite. In the last build only a few, too few to prove the rule about growls.

## 3. A short order at home

Camp of six, one of them fells one tree near home at 8 on day 2.

| | House done, middle | Idle until the next morning |
| --- | --- | --- |
| They stay under command there until 6 | 16:42, in 3 valleys only the day after | 67% |
| **Back to their routine as soon as it is done** | **15:02** | 37% |
| Nobody told anything | 15:52 | 36% |

The first was later than the second in all 40 valleys.

## 4. A rough page, by touch at 390 x 844

View free, tap to pick, tap to send, hold to choose, a hammer for marks, and two buttons that the design has since given other words: "Then" (now "Add a step") and "Let go" (now "Back to daily routine"). Played by a script with a real touch that reads from the page where things are. Valleys 1, 4, 5, 10 and 12, 12,000 ticks each, twice: **told**, everything by orders; **let go**, brought together, sticks, a fire, three marks, and then left to themselves.

| | Told | Let go |
| --- | --- | --- |
| They met after | 9 to 20 seconds | The same |
| Taps and holds | 107 to 164 | 33 to 43 |
| Basket | Minute 1.3 to 2.1 | 2.3 to 3.1 |
| Shelter | 2.7 to 3.8 | 2.3 to 4.9. **Sooner in three of five** |
| House | Never further on | In two valleys clearly further on |
| Longest stretch by day with nothing asked of the player | 0.4 to 2.9 minutes | **3.3 to 5.1 minutes** |
| Orders that failed | 25 of 174, 21 for want of sticks | |

Two faults of the first build, put right in the second: lifting the finger after a hold pressed the choice under it; and "Then" stayed on, so that later taps were added where they should have begun anew.

In two of the five no place for a house was found in four to seven tries with the old way of marking.

**Choices asked "as if they stood there"** (`offersOf` for a copy of the person beside the target): half a millisecond with six places to stand. Right for tree, bush, stone, basket, fishing place, somebody waiting to be found, and the boar with a bow. Wrong or missing: neighbours leak in ("Drink" under "Tree"); nothing at all and no reason for a deer or the boar with bare hands, for a heap with full hands, for the den and a trunk; no feeding at a fire; nothing for a person; "Add sticks" only when the sticks are in the arms already. A hunt that walks to where the deer was got 0 of 3 with a spear.

**A finger that is off by 8 pixels, 100 taps each, one person standing alone**

| Zoom | Meant the sign, got the person | Meant the body, got the sign | Meant the feet, got the ground |
| --- | --- | --- | --- |
| 3, the ordinary one | 1 | 0 | 0 |
| 1, needed in five of eight valleys to see both | 5 | 1 | **32** |
| 0.5 | 8 | 10 | 38 |

## 5. Somebody who had never seen it

One player with pictures only, no source and no documents, 581 seconds of play, about 150 calls. In their words, shortened:

- **Whose people?** "Nobody says. They felt like two settlers with their own lives whom I may interrupt."
- **A tap:** picks a person, sends them. "A tap on a place only means go. Without a chosen job they walk there and then wander off."
- **A hold:** "I knew only because the card says so. It is the best control in the game."
- **The flag:** first "busy with my order", after four and a half minutes "still tied to my last order". "Nothing explains the flag."
- **The main person?** "No, they seem equal."
- **Left alone:** "They pick berries almost endlessly." That one went to bed by themselves in the shelter that had been ordered "was charming".
- **Best moment:** queueing stone, axe and tree and watching all three being done.
- **Bad moments:** the first tap hit a bent-over body and did nothing. The boar was taken for a hut, and three walks over his ground did nothing. A spear hit and a finished shelter were not seen to be anything. A walk to a building site with sticks in the arms added nothing. The card covered the person being told. A button that slid down as a message came was missed four times.
- **By the end:** met, a shelter, a fire, a spear, an axe, some trees, two charges by the boar (10 health to 6), a night, over the river. Would play on.

One player is one player. It says what can go wrong, and not how often.

## 6. What it costs

The world of 5,000, 500 of them in the near land, 459 grown people each with an order of their own, 2,400 ticks from 12 to 16 o'clock, both worlds taking turns in one process:

| Milliseconds a tick | Middle | 99 of 100 | Worst |
| --- | --- | --- | --- |
| Everybody under command | 0.70 | 5.6 | 25 |
| Nobody | 0.52 | 4.7 | 10 |

The worst ticks are not proven: a browser was running beside it, and two worlds without any orders gave 9 and 26. In the evening, at the top of an hour, one tick took **63** with orders and 17 without. That was seen once, and is over the limit of 16.

## 7. Left on the wolves' bank

One person is told to stay within 10 cells of a spot on open ground near the landing over there, from noon of day 2, with full health, dry and fed. The other is at home. The game is closed at 16 o'clock, for one night (to 7 the next morning) or for three. 40 valleys a row, somebody hardy where it does not say otherwise. "Open" is the same night with the game open and watched.

In every row that does not say otherwise the game's own rule for the night is off for the one who stays: they gather nothing in the dark and tie no torch out of nothing.

| What they have | Nights | Bitten | Health lost, middle and worst | Down at the end | Dead |
| --- | --- | --- | --- | --- | --- |
| **Nothing** | 1, closed; open | 40; 40 | 8, 8 | 40; 40 | 0; 0 |
| | 3 | 40 | 8, 8 | 40 | 0 |
| **Nothing, and nobody at home who could fetch them** | 1, closed; open | 40; 40 | 8, 8 | 40; 40 | 0; 0 |
| | 3 | 40 | 8, 8 | | **40** |
| A spear only | 1, closed; open | 40; 40 | 8, 8 | 40; 40 | 0; 0 |
| A pelt only | 1 | 40 | 7, 7 | 0 | 0 |
| **A fire, and 3 wood for each night** | 1, closed; open | **0; 0** | 0 | 0 | 0 |
| | 3 | **0** | 0 | 0 | 0 |
| A fire, and wood for one night | 3 | 40, all in the second night | 8, 8 | 40 | 0 |
| A roof | 1, closed; open; 3 | 0; 0; 0 | 0 | 0 | 0 |
| Four people together | 1, closed; open; 3 | 0; 0; 0 | 1, 1; 1, 1; 3, 3, from cold | 0 | 0 |
| Nothing, but a rule that has them gather sticks from 15 on and light a fire | 1, closed; open; 3 | 0; 0; 0 | 0 | 0 | 0 |
| Nothing, but the game's own rule for the night left on: they break sticks and light them in the dark, a fire that lasts only when the game is open | 1, closed; open | 0; 0 | 1, 1 from cold; 0 | 0 | 0 |
| | 3 | 40, one bite each | 3, 3, from the bite and cold | 0 | 0 |
| Somebody adventurous with nothing | 1, closed; open | 40; 40 | 9, 9; 8, 8 | 40; 0 | **0; 5** |
| The same, and nobody at home | 1, closed; open | 40; 40 | 9, 9; 8, 8 | 40; 0 | **0; 40** |

- **All or nothing.** Wolves are out every night at first, and they find whoever is without light, roof or company.
- **What saves the unprepared is the other one at home,** who wades over at night: in 35 of 40 valleys the fallen one was home before dawn. In the rest there was no way over at first. So the rows of three nights with nothing try only one night on that bank.
- **Open and closed agree but for the adventurous.** The bites of an hour come as one hurt when nobody looks, and take too little: closed they fall at midnight, open before 22. More than 6 hours down at dawn is death.
- **Any rule that gathers wood for them takes the risk away,** the one the game has as well as the one about sticks from 15 on. With that one, at the spot in each valley that is furthest from wood, 2 of 40 were still bitten.
- Nobody starved: hunger takes health from the fourth morning after the last meal on. Nobody died of cold.
- **What colours it:** the spot was always near a wood and near the landing, which helps sticks and rescue. The order ended only when they were down. The rules of staying were written once and not tuned; the script around them had five versions, for mistakes of its own.

## 8. The fight and the hunt, each as one order

One person whom nobody steers gets one order at 8 on day 2 and does all of it alone, the spear included. Health 10, rested, hardy, near and watched, 40 valleys each. "New" has never hunted. "Experienced" has the highest level the code has today, 2.

| | Fight, new | Fight, experienced | Hunt, new | Hunt, experienced |
| --- | --- | --- | --- | --- |
| Got | 40 | 40 | 40 | 40 |
| Hurt | 36 | 1 | 0 | 0 |
| Health lost, middle and worst | 1, 4 | 0, 1 | 0 | 0 |
| Called off; not done by 16 o'clock | 0; 0 | 0; 0 | 0; 0 | 0; 0 |
| Seconds, middle and worst | 55, 70 | 55, 70 | 31, 97 | 26, 32 |

About 20 of the seconds are for making the spear. Nobody was down, and no fight took more than the button would have said. Somebody new needed one throw in 20 valleys, two in 10, and up to six; somebody experienced one everywhere. The deer was 11 to 23 cells off.

**When the fight is called off, somebody new**

| Begins with | The price shown | Got | Called off |
| --- | --- | --- | --- |
| Health 7 | 4 | 40 | 0 |
| Health 6 | 3 | 40 | 0 |
| Health 5 | 2 | 29 | 11 |
| Health 4 | 1 | 9 | 31 |
| Health 3 | | Does not begin | |
| Health 10, worn out | 6 | 40, 2 lost in the middle, 6 at worst | 0 |
| Health 10, adventurous | 6 | 38, 4 lost in the middle, 6 at worst | 2 |

Nobody came out with less than 3. **With no stepping aside at all** he is still brought down in 40 of 40, for 4 health by somebody new and 3 by somebody experienced: being run into with a spear in hand leaves him dizzy too.

- **The rules:** stand on his ground with a tree near; at each scrape one roll, 60, 80 or 95 of 100 by level; if it succeeds, behind the tree half a second into the scrape; thrust when he is dizzy; off his ground when what is lost and the next charge together are more than the price, or at 16. The odds are those of the spear on a deer, since there are none for stepping aside.
- **The first build** got him in 34 of 40: in six valleys his lair is so shut in by trees that no place to stand was found, and they waited until dusk. In the second they walk up to him there. The first build of the hunt lost its order, because the slice of a part is replaced whole by each of its effects: an order must not lie where another effect of the same tick writes.
- **Not tried:** a late start, deer that have been hunted before, several people, the levels of the skills.

**Getting out of his way with a tap.** Somebody steered stands on his ground, and a script taps once after he has begun to scrape. Hit, of 40:

| The tap comes after | Two cells to the side | Behind the nearest tree | Onto the grass |
| --- | --- | --- | --- |
| Never | 40 | 40 | 40 |
| Up to 1.5 seconds | 2 | 0 | 0 |
| 1.75 seconds | 0 | 28 | 0 |
| 2 seconds | 25 | 38 | 0 |
| 2.2 seconds, he runs | 40 | 40 | 40 |

He aims at where they are when the scrape ends. After a tap to the side he often gives up and is not dizzy, in 26 of 40 with a tap at half a second.

## Not tried

A real thumb and a real phone. The days after the house with trades and a wooden store. Bringing a full heap home. Being back over the water by 17. The ways home shared out over the evening hour. The first ten minutes exactly as they are written. Hold and then slide to a choice. Orders to a squad on the new page. The skills that are being built. More than one fresh player. Whether it is pleasant.
