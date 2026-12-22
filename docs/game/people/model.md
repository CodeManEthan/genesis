# What the model showed, and the tests

A small throwaway program, kept outside the project. It makes real valleys with the real generator, puts a home and a second fire on
them, and has every person go down [the list](alone.md) on their own, second by second. **It is not the game.**

- **Thirty people**, 22 at home and 8 at a second fire about 32 tiles off over a crossing. 64 days of 12 minutes, two years of seasons. Traits rolled, everybody a beginner.
- **A player who sometimes steps in:** on four days in ten they take somebody at random for two to five minutes and leave them somewhere else on the
  map. Now and then they move a mark.
- 160 valleys for the main run, 20 to 60 for the others, as marked.
- **Left out:** wolves, fights, asking and leading, friends helping, reputation, carts, basket and frame, wells, the level 3 extras, births, the eight places. A road over
  the river stands from the start. People know the way.
- A hurt hunter and hunger are the only things that cost health. So **it says nothing about danger.**

## Does everything get home?

| 64 days | Thirty people (160 valleys) | The same people with none of the habits (60) |
| --- | --- | --- |
| Meals missed | 0 | 958 of about 1,900 |
| Hungry beside a full store, minutes a town | 0 | 86 |
| Went to bed dry, nights | 0 | 467 |
| Cold nights | 0 | 1,027 |
| Trips where there was nothing left on arriving | 0 | 3,580 of 5,540 |
| Walking empty-handed | 46% of walking | 81% |
| Walking, of the daylight | 7% | 12% |
| Resting, of the daylight | 49% | 0% |
| Resting while something was under its mark | 0.0% | 0.0% |
| Died | 0 | 10 of 30 |

"None of the habits" is people who fetch the nearest thing the store is short of and tell nobody.

**46% empty is about as low as it goes**, since most trips go out empty and come back full. The bottom for that is a bit over 40%, because loaded people are slower.

## Which habit does the work?

Each switched off alone, 60 valleys:

| Off | What happened |
| --- | --- |
| Promises | 2,707 trips for nothing. Empty walking 68%. 6 or 7 meals missed. Rest falls from 49% to 11% |
| Filling the hands | 5% more trips. Hands 69% full instead of 73% |
| Taking something along on the way out | Nothing that could be seen |
| Being home by dusk | Nothing that could be seen, with no wolves in the model |
| Jobs | Hunters and fishers disappear |
| The player | Nothing. Stepping in does no harm |

Hands are only 73% full because water is one load a trip. Without water trips it was 97%.

## Size

| People | 2 | 4 | 10 | 30 | 60 | 80 | 100 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Resting, of the daylight | 5% | 14% | 42% | 49% | 57% | 59% | 60% |
| Meals missed in 64 days | 0.3 | 0 | 0 | 0 | 3 | 43 | 919 |
| ... while another fire of theirs had food | 0 | 0 | 0 | 0 | 3 | 27 | 207 |
| Hungry beside a full store, minutes | 0 | 0 | 0 | 0 | 0.2 | 8 | 147 |

**One valley feeds about sixty people without fields.** That leaves farming a real reason to come. Beyond that people go hungry **beside a full store**: it
empties at dawn, fills again in the morning, and those who were on a trip eat when they get back.

## Losing the only master

One master builder in thirty people, 28 towns, killed on a certain day (**measured**):

| Killed | Days until there is another |
| --- | --- |
| On day 4, nobody taught | 92 |
| On day 48, others had worked beside them | 38 |
| On day 48, and learning beside somebody switched off | 51 |
| On day 4, in a town of ten | 101 |

Three in ten of those towns had a second master by day 48 already, and never had a gap. What stood stayed.

## The bad numbers

1. **Half the day is spare.** With everything full and one work in hand, thirty people rest through 49% of the daylight, and at the early design's food
   numbers through 61%. The jobs are too small for a town. It is not hidden: people sit by the fire. The big works have to be bigger, or more of them in hand at once. Making food harder still would hurt the first two, who rest through 5%.
2. **Every house was rough.** All 6 in 64 days. Beginners build before anybody is good. Either a town waits, or builders make them sound later, and the list does not say when.
3. **Hunters are scarce**: one in thirty by the end, against a wish of six. Meat is far away. The town was short of hides on about one night in a thousand. So the wish is wrong, or hunting
   gives too little else.
4. **Nobody was a master after 64 days** starting from nothing. In the early game the only masters are people who came from elsewhere.
5. **No trait, played by itself, grows in half the people.**
6. **The first list failed.** The hardy were told to go on when others sat down. They did 93 where others did 35, and everybody else learned less.
7. **Water is nearly free** near the river: 2.8% of the daylight.
8. **Adventurous finding is worth little here.** Everything in one valley was found within the 64 days by nearly any town. It has to earn its place in the far places and the next lands.

## Tests

### On every change

| Check | Fails when |
| --- | --- |
| The same seed and log, twice and in pieces | Any difference |
| Homepage, archive, `npm run check`, `npm run sweep` | One line differs |
| Every load in and out is counted | The sums do not meet |
| No promise without a living owner, none left at dawn | One is |
| A thing that needs a master | Anybody else can start it, or it moves with no master working |
| Practice and trait points | Out of range, or not whole |
| Nobody starts a fight, a place or a new crossing by themselves | Once |

### Simulated towns: thirty people, 200 valleys, 64 days, no player and a player who sometimes steps in

| Worry | Fails when | The model had |
| --- | --- | --- |
| Hungry beside a full store | More than 1 minute a town, in all | 0. At 100 people 147 |
| Resting while something is short | Over 1% of the daylight | 0.0% |
| All after the same thing | Over 1 trip in 100 finds nothing | 0 |
| Walking empty-handed | Over 55% of walking | 46% |
| Too much spare time | Over 35% of daylight at rest | 49%. **This fails today** |
| No spare time | Under 10%, with ten or more people | 42% at ten |
| Dry or cold nights | Over 1 in 100 | 0 |
| One best trait | A town of one trait does over 10% better than a mixed one | Hardy, 7%. Close |
| A useless trait | One of them does under 90% of the average | 98% |
| One job eats the others | Any job with nobody in more than one town in ten, or over 60% in one job | Not counted by town. On average hunters are 1 in 30. **Probably fails** |
| Losing a master means nothing | Another within 24 days | 38, taught |
| Losing a master is the end | None within 160 days | 101 |
| Watched and unwatched days | The goods brought in differ by over a tenth | Not run |
| The one alone across the river | Loses any health in 30 days left alone | Worked out, not run |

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
