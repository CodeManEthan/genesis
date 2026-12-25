# Family

Wave 5. People who live alone out in the valley and can be found, couples, and children. A tribe grows by all of them, and nobody presses a button for a child.

## What a player can do afterwards

See smoke across the river, go there, and find a fisher with fish on a line. Ask what they want, bring it, and walk home with them. See two who have shared a camp for some days sit down on one log, and later a small one by the store. Mark a house in time and see another child come. Send a child along with the best builder, and be that child once it is grown.

## Files

Owns `src/game/parts/family/` (`rules.ts`, `words.ts`, `art.ts`, `paint.ts`, `icons.ts`, `panel.tsx`, `sheet.tsx`) and `scripts/game/family.check.mjs`. The page is played by `scripts/game/tribe.mjs`.
**Reads:** the world, core, `founderNames` from `src/names.ts`, `offers.homes.beds`, `offers.life.met` and `starts`, `offers.jobs.jobOf`, `offers.boar.minds`, `offers.river.by` and `dry`. What closed hours change is asked of `closed.ts`: `pairing`, `bearing`, `joining`. **Offers:** none. `work` leaves a plan alone whose `slot` begins with `family/with-`.
**Slice:** `{ pairs: [PersonId, PersonId][]; of: Record<PersonId, [PersonId, PersonId]>; with: Record<PersonId, PersonId>; close: Record<LandId, Record<PersonId, [PersonId, number]>>; laid: Partial<Record<LandId, 1>> }`. In order: the couples, the lower number first; the parents of whoever was born here; whom a child goes along with; by land, whom somebody without a partner is most near to and for how many looks; the lands whose people to be found are set down. All empty when it is missing.

## The people to be found

| Kind | What it is |
| --- | --- |
| `family/loner` | Somebody alone by a small fire, `light: { r: 3, to: -1 }`, a small fire that warms nobody else and burns by itself. It lights the cells round it (`litAt`) and is no light of the camp: `lampsOf` leaves it out, so nobody lies down by it, cooks at it, feeds it or puts it out, and it keeps nothing off. It is gone when they come along. `n: { trade, wants, name, look, born, trait, asked }`, and for whoever is on the move `a`, `b`, `c`, `from`, `t0`. Not a person yet: they eat nothing, nothing happens to them, and they wait for as long as it takes |

1. **Where.** Laid down in the first moment that is lived in the home land, so that whoever and whatever a game begins with keep their numbers. Four to six, all four trades among them: one near on the bank of `home` (12 to 26 cells from it), one further off, one over the river near and one far, and up to two more, one on each side. On open grass with room round it that can be reached, 12 cells from the first camps, the thicket and the den, 10 from each other, off the boar's ground. Farmers and hunters by the woods, fishers by the water. Of these the fourth and the sixth are on the move: three spots, 6 to 12 cells apart. By day they go on to the next every third hour, unless somebody is within 14 cells or they have been asked. At night they have a fire like the others.
2. **What they want**, and the way to get it alone:

   | Trade | On the screen | Wants | Got by |
   | --- | --- | --- | --- |
   | `builder` | builder | wood | felling |
   | `hunter` | hunter | meat, raw or cooked | a deer |
   | `fisher` | fisher | fish | a line, at the water |
   | `forager` | farmer | berries, `food` in the code | picking in the woods |

   Two loads on the bank of home, and one of fish, which takes two minutes to catch. One over the river, where one load is all that gets through the shallows. Once they have been asked, their card says where it can be had. `WISHES` has a list for each trade. Meat is taken raw or cooked, the raw first, also one of each, and the price on the button names what goes.
3. **`family/ask`** `{ at }`, an entry: "Talk to Wren", for somebody grown within 3.3 cells on that bank. They say who they are and what they want, as news of weight 2, and their card says it from then on. It costs nothing. It is the first button, but after a bed at night, after what is being built close by, and after a deer in reach: whoever waits is still there afterwards. What is in full arms goes first where it is of use close by; talking needs no empty hands.
4. **`family/give`**, act, `own`, 30 ticks, on them: the price is on the button. When something is missing it is gray and says how much there is of how much. When the tribe has no free bed the small line says "Comes, no bed yet", and it can be pressed all the same. `join` to the town of whoever gave it, with the trait, the look, the age (5 to 11 years) and exactly 48 points in their trade, which is level 5. No profession is set: that is for the player. When whoever gave it is charismatic it counts for their nature (`traits/brought`). A hunter has the spear that was seen beside them. Then `lead/come`: they go with whoever found them. Where they cannot be taken along they walk to the middle of the camp by themselves (`family/home`, `heartOf`: the first basket or store, else where the camp began), over whatever way there is. It can be on the first morning, with no basket and before the two have met: they belong to the camp all the same, and neither of the two counts as met by it. It is said which of the two it is.
5. **Nobody comes by themselves,** open or closed.

## Couples and children

6. **A couple.** At 6 and at 21, when everybody is home, it is looked at who is within 12 cells of whom. Whoever has nobody keeps one other of their town in mind, the nearest, and counts: one more when they are near, one less when not. At six looks (`TOGETHER`), three days, the two are a couple, and it is said. Any two grown people can be one, also whoever is being controlled, and nobody chooses it; the first two only once they have met. Never a parent and their child, nor two who share a parent (`kin`). It ends when one dies or goes to live in another town.
   By day they are out at work, and where exactly is only known of a land that somebody looks at. With four looks a day the same town had its couples four days earlier when nobody watched.
7. **A child.** In the hour of 6, after the meals of the morning, so that the store card and what is eaten agree; one for each town at most: a couple, both there and on their feet, whose last child is four days old or more (`APART`), the one with the fewest children first; a free bed; and enough to eat. No chance and no other wait.
   - **A free bed:** the beds of the houses of the town (`HOUSES`: the house and the long house, and nothing that is only a roof for a night) are more than all its people, wherever they are, and its guests.
   - **Enough to eat:** three portions in the baskets and stores of the town together (`stock`), or in the arms of its people while there is none of either, for each of them and for the child, counted with the meal the others have just had: that meal and half of the next (`STORED`). Nobody of the town is hungry. And no more than three children for each grown person (`MOUTHS`). People bring berries into one small basket up to half of its room, five: enough for a first child of two, and not for a second.
   - When a bed is free, a couple could have a child and only the food is missing, the card of the camp says "Needs more food stored for a child" (`wantsFood`). The beds and the couples are asked first and the stores last, since they are summed over all of them.
   The child has the look of one parent, the trait of one of them in three of four, and a name nobody living has.
8. **Found people may be more than the beds.** Then no child comes until there is a bed for everybody and one more.
9. **The player's part is the houses:** nobody else decides where one goes. A good one has three beds.
10. **Closed:** couples and children by the same rules; whoever waits to be found joins nobody. It is said in `closed.ts` alone. A birth weighs 3, so the short account on coming back names it.

## Growing up

| Years of 48 days | What |
| --- | --- |
| 0 to 2 | Small. Stays by the house. Works at nothing |
| 2 to 5 | Goes along with somebody by day and carries one small load home |
| 5 | Grown. Can be controlled, and does everything |

How long people live is not settled. No rule here asks how old a grown person is, and nobody changes with the years.

11. **From two years on.** At every `hour` from 6 to 18, a child whose arms are empty and who is at nothing gets a plan with the slot `family/with-<person>`: whoever was named on its card (`family/with` `{ child, who }`), else a parent, else the first grown person of the town. If they have an act in their plan, on that bank, within 20 cells of the town, it goes there, watches, gathers one load of berries off a bush close by, or four sticks when it is with a builder and fewer than eight are left (`family/gather`), and brings it to the nearest basket or store with room. With no bush near, no basket yet or no room it only watches. It never brings wood, cuts no tree, makes no axe or spear, fetches nothing heavy and does not count among those who build (`isLight`, `isGrown`). While it has under 48 points in that trade it learns it. Else it stays near home. Never over water, never on the boar's ground, never where `threatens` says yes, never near a sighting, never in the dark.
12. **Moved apart.** At dawn a child with no parent in its town goes to live with the one there still is in that land.
13. **Grown.** At the dawn somebody born here turns five it is said, with whom they learned from.

**On the card:** of somebody to be found their trade and what they want; of anybody else the partner, the children, the parents; of a child whom it goes along with, and others it could.

## How it shows

Whoever waits to be found has the apron of their trade, their tool, and beside them what they work at: a plank on trestles, a hide in its frame, fish on a line, a bed of young plants. By day they are at it, they wave at whoever comes within 14 cells, they sit by the fire at night, and walk when they are on the move. Two of a couple who have nothing to do and are by each other sit on one log. Children are drawn by `drawChild`, in two sizes, with one small load: berries or sticks. All of it is on `sheet.tsx`.

## Measured

Two people who begin with nothing, in 20 valleys, and nobody looks. The script does what a player would: a basket and a shelter on the first morning, another basket when the card has said on three mornings that food is missing for a child, and houses as the table says.

| Houses | After 30 days | After 64 days | Beds, baskets |
| --- | --- | --- | --- |
| Each in time | 7 in the middle, 6 to 7 | 8, 7 to 8 | 11, 4 |
| One, and no more | 2 | 2 | 2, 1 |
| None | 2 | 2 | 0, 1 |

They are a couple on the third day. A free bed waits three days for a child. Nobody hungry, nobody dead. The first house of two people who have built nothing yet is a rough one with two beds, so with one house there is no child: it takes a second house, or that one made sound. Two grown people feed six children and no more, so it stops at eight until the first is grown after 240 days, or until somebody is found.

With one basket and houses in time, seven valleys of twelve had a first child. In the others sticks, stones, wood and seeds had taken so much of the room that four berries were in it and not five, and the card said what is missing.

**Tried and dropped:** the numbers this began with, three meals each in the store and one morning in 24: two people never had three meals each. Two meals each: it stopped at four people, since a town of four holds eight and a half. One meal each: nine or ten people, and somebody starved in three valleys of nine. One and a half without `MOUTHS`: one starved in twelve, by the ninth mouth. A chance for each couple and morning: near and far had their children on different days.

## Checks (`family.check.mjs`)

| Check | Fails when |
| --- | --- |
| Who can be found, 200 valleys | Fewer than four or more than six, a trade is missing, nobody near, nobody over the river; one in the water, on shut ground, out of reach, by the boar, the den or the first camps |
| Asked, given, and they follow, 24 | They can be given something before they were asked, the price is another, the button says nothing of the bed, they join another town, know nothing or stay behind |
| Nothing for nothing, 8 | Somebody comes for the wrong thing, for nothing, or by an entry alone |
| No room to follow, 40 | They stand there and do not come to the camp |
| Two together, 12 | A couple after a day, or none after ten; kin; two partners; a couple of one |
| Who lives apart, 6 | A couple of two who are never at one place; a second child within four days; none in time |
| No child without a bed, 18, open, far and closed | More people than beds of houses by birth, or a roof for a night counts, or nobody is born though one is free |
| One basket, 8 | A second child with one basket of five berries, or none with two baskets |
| Food in the arms, 6 | It does not count before there is a basket, or counts after; the card asks for food with no bed free, or says nothing when only food is missing |
| Only houses count, 6 | A shelter counts as a bed |
| Found on the first morning, 24 | They cannot be met without a basket or before the two have met, belong to nobody, leave their fire behind, or do not walk to the middle of the camp |
| The fire of somebody who waits, 24 | It is a light of the camp, has a button, or somebody lies or cooks at it |
| Whoever waits, 9, near, far and closed | One is gone or hurt after ten days |
| Told on coming back, 8 | The account does not name a birth |
| A child goes nowhere that threatens, 20 | It follows somebody there |
| What a child does, 10; berries or four sticks, 6 | Wood, stone, a tool or an act that takes somebody grown; out at 21; never in a bed at one |
| Enough to eat, 6 | One is born with two loads left for three, while somebody is hungry, or as the seventh of two; or none is with three |
| Closed for a night, a week, a year | Somebody who waited joins or is gone, or more are born than beds |
| Closed while something is given; a new partner; only children left | They join while it is closed; another child within four days; nobody grown is there after six days |
| Grown at five; small ones; learning; nature; left alone | As each row says |
| Who hunts takes meat raw or cooked, 8 | The price is not what goes, one raw and one cooked is not enough, or one piece is |
| A morning with 500 people | Over 5 ms, or it measures nothing: under 125 children, lists left as they were, or a town without a birth |
| Two people, houses in time, 30 days, 12 | More people than beds, one dead, hungry past 1 |

`node scripts/game/family.check.mjs grow <days> <from> <to> [houses|one|none]` measures how a tribe grows from nothing: each house in time, one house and no more, or none.

## Must not touch

Squads (`lead`), beds and sleep (`homes`), hunger and death (`life`), practice (`jobs`). No graves, no newcomers at the edge, no happiness, no courting to be played, no sickness.

## Open

- `MOUTHS`: three children for each grown person. Without it two people go hungry.
- Whoever is found over the river wants one load and not two.
- How long people live.
