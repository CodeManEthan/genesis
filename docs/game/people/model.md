# What the model showed, and the tests

A small throwaway program, kept outside the project. It makes real valleys with the real generator, puts a home and a second fire on
them, and has every person go down [the list](alone.md) on their own, second by second. **It is not the game.**

- **Thirty people**, 22 at home and 8 at a second fire about 32 tiles off over a crossing. 64 days of 12 minutes, 390 seconds of each light. Traits rolled, everybody a beginner.
- **A player who sometimes steps in:** on four days in ten they take somebody at random for two to five minutes and leave them somewhere else on the
  map. Now and then they move a mark.
- 160 valleys for the main run, 28 to 60 for the others, as marked. Its year was 32 days. With the joined design's 48-day year and its hourly way of counting practice, 40 valleys and 96 days gave the same
  picture: 48% rest, 49% empty, nobody hungry who had food in reach.
- **In it:** needs, the marks, promises, jobs, learning, trait levels, the adventurous going to look at far places.
- **Not in it:** danger, torches and cold on the way (line 0 and part of line 1), helping somebody who is down, asking and leading (lines 2 and 3), friends, reputation, carts, basket and frame,
  the level 3 extras, births, the eight places. A road over the river stands from the start. People know the way.
- **So it says nothing about danger**, and nothing about whether any of this is fun.

## Does everything get home?

| 64 days | Thirty people (160 valleys) | The same with endless work | None of the habits (60) |
| --- | --- | --- | --- |
| Meals missed | 0 | 0 | 940 of about 1,900 |
| Hungry beside a full store, minutes a town | 0 | 0 | 96 |
| Went to bed dry, nights | 0 | 0 | 440 |
| Cold nights | 0 | 0 | 1,019 |
| Trips where there was nothing left on arriving | 0 | 0 | 3,629 of 5,601 |
| Walking empty-handed, of all walking | 49% | 43% | 81% |
| Walking, of the daylight | 8% | 25% | 12% |
| Working, of the daylight | 44% | 73% | |
| Resting, of the daylight | 47% | 3% | 0% |
| Resting while something was under its mark | 0.0% | 0.0% | 0.0% |
| Alive at the end | 30 | 30 | 19.5 |

"None of the habits" is people who fetch the nearest thing the store is short of and tell nobody. "Endless work" is a town that always wants more.

About 43% empty is as low as it goes. Most trips go out empty and come back full, and loaded people are slower.

## Which habit does the work?

Each switched off alone, 60 valleys:

| Off | What happened |
| --- | --- |
| Promises | 2,178 trips for nothing. Empty walking 65%. Three meals missed. Rest falls from 47% to 14% |
| Filling the hands | About 5% more trips. Hands 69% full instead of 74% |
| Taking something along on the way out | Nothing that could be seen. It hardly ever came up: both fires kept themselves full |
| Being home by dusk | Nothing that could be seen, with no wolves in the model |
| Jobs | 21 foragers. No hunters, no fishers |
| The player | Nothing. Stepping in does no harm |

Hands are only 74% full because water is one load a trip.

## Size

| People | 2 | 4 | 10 | 30 | 60 | 80 | 100 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Resting, of the daylight | 5% | 13% | 41% | 47% | 57% | 58% | 59% |
| Resting while something was short | 1.8% | 1.1% | 0 | 0 | 3.0% | 7.6% | 25% |
| Meals missed in 64 days | 1.3 | 0 | 0 | 0 | 2 | 35 | 893 |
| ... while another fire of theirs had food | 0 | 0 | 0 | 0 | 2 | 18 | 148 |
| Hungry beside a full store, minutes | 0 | 0 | 0 | 0 | 0.5 | 7 | 118 |

**One valley feeds about sixty people without fields.** That leaves farming a real reason to come. Beyond that people go hungry **beside a full store**: it
empties at dawn, fills again in the morning, and those who were on a trip eat when they get back.

## Losing the only master

One master in each job among thirty people, 28 towns, 200 days. One is killed on a certain day (**measured**). Only towns that then had no master in it are counted.

| Killed | Days until there is another |
| --- | --- |
| The builder on day 4, nobody taught | 113 |
| The builder on day 48, others had worked beside them | 45 |
| The same, and learning beside somebody switched off | 68 |
| The fisher on day 48 | 57 |
| The builder on day 4, in a town of ten | 117 |
| *With the joined design's year and hourly learning:* builder, day 4 | 114 |
| *...* builder, day 48 | 43 |

Every town got one again. What stood stayed. Learning beside a master at twice the speed instead of three times gave 22 days: too little to mind.

## The bad numbers

1. **Half the day is spare.** Thirty people rest through 47% of the daylight. At the early design's food numbers it is 60%, and **at the floor's it is 72%**. The jobs are too small for a town. It is not hidden: people sit by the
   fire. The big works have to be bigger, or more of them in hand at once. Making food harder still would hurt the first two, who rest through 5%.
2. **Every house was rough.** All 6 in 64 days. Beginners build before anybody is good. Either a town waits, or builders make them sound later, and the list does not say when.
3. **Nobody was a master after 64 days**, starting from nothing. The first who had nobody to learn from came after about 100 days (112 with the hourly way). In the early game the only masters are people who came from elsewhere.
4. **13 of 30 traits were still at level 1** after 64 days with nobody using them on purpose. The charismatic were worst: 6 of their 10.
5. **The first list failed.** The hardy were told to go on when others sat down. They did 89 where others did 33, and everybody else learned less.
6. **The first way of taking up a job failed.** Whatever was nearest made people good at it, and thirty people became 19 foragers, 11 builders and no fishers.
7. **The first lone start failed.** With only a fire, 92 of 300 people left alone across the river were dead after one winter, of hunger and cold nights together. (The joined design would leave them hungry and slow instead.) See [the start](start.md).
8. **Being hardy costs a quiet town more than it brings**: 6% less than an average person there, because of the extra meals. With plenty to do it turns around.
9. **Water is nearly free** near the river: 2.8% of the daylight.
10. **Finding things is worth little here.** Everything in one valley was found within the 64 days by nearly any town. It has to earn its place in the far places and the next lands.

## Tests

### On every change

The laws of the foundation, and:

| Check | Fails when |
| --- | --- |
| No plan with a job whose owner is dead, down or being controlled | One is |
| Two plans for the last load of one patch | Ever |
| A thing that needs a master | Anybody else can start it, or it moves with no master working |
| Practice and trait points | Out of range, or not whole |
| Nobody starts a fight, a place or a new crossing by themselves | Once |
| Practice near and far | After 10 days, more than a tenth apart |

### Simulated towns: thirty people, 200 valleys, 64 days, no player and a player who sometimes steps in

These run on the real parts once `work` and `trades` have landed, beside the hauling table in the joined design's testing file.

| Worry | Fails when | The model had |
| --- | --- | --- |
| Hungry beside a full store | More than 1 minute a town, in all | 0. At 100 people 118 |
| Resting while something is short | Over 1% of the daylight | 0.0%. **At 60 people 3.0%, which fails** |
| All after the same thing | Over 1 trip in 100 finds nothing | 0 |
| Walking empty-handed | Over 55% of walking | 49% |
| Too much spare time | Over 35% of daylight at rest | 47%. **This fails today** |
| No spare time | Under 10%, with ten or more people | 41% at ten |
| Dry or cold nights | Over 1 in 100 | 0 |
| One best trait | A town of one trait does over 10% better than a mixed one, with endless work | None does better. Mixed 121, the others 116 to 120 |
| A useless trait | One of them does under 90% of the average | 94% |
| One job eats the others | Any job with nobody in more than one town in ten, or over 60% in one job | No town. The largest job 37% |
| Losing a master means nothing | Another within 24 days | 45, taught |
| Losing a master is the end | None within 160 days | 113, untaught |
| The one alone across the river | Anybody dead, hungry or cold in 48 days left alone, a winter included | None of 300, with the cover |

The joined design counts empty walking on long walks only and wants under 30%. Most of the empty walks here are short ones, so the two numbers do not compare.
An ordinary town only fetches what it needs, so quiet days cannot show which trait is best. That is why the test uses endless work.

### Testers in a browser

They get the page and the controls and nothing to read. Ten valleys, desk and phone.

| Asked or watched | Fails when |
| --- | --- |
| Switches to the other one of the first two | Not within 5 minutes in 16 of 20 |
| "Which of these three walks fastest, which can take the cold, whom would people follow?" from a picture | Fewer than 15 of 20 right |
| "Who here is the best builder?" | Fewer than 15 of 20 |
| "Why is that person sitting?" | Fewer than 16 say there is nothing to do |
| "Why is that one slow today?" after a dry night | Fewer than 12 look at the barrel |
| Told only that the master is ill: "What would you do?" | Fewer than 10 put somebody beside them |

None of this says whether anybody minds when the only master dies.
