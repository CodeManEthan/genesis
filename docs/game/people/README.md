# The people

*This page can be read aloud. Everything after it is detail.*

Two people live in this valley at the start, one on each side of a river. One has the house. The other has the cart, with
food on it, a cover to sleep under, and a fire. They can see each other, and one of them waves. The player can be either of
them from the first minute and can change over at any time, so neither is the special one. Nobody has to bring them together.

Everybody is born with one gift, and only one. Some are adventurous. They walk faster and notice more, and when
something hits them it hits harder. Some are hardy. Cold, hunger and long days hardly slow them, and they eat more. Some
are charismatic. People come along when they ask, and everybody beside them works a little better, and on their own they
are a little slower. A gift grows when it is used and shrinks when it isn't. When the game begins the player picks the
gift of one of the first two.

A gift is not a job. There are four jobs to start with: forager, hunter, fisher and builder. Nobody hands them out. Whoever
spends their days fishing becomes a fisher. Anybody can do the simple things, and do them well. The middle things anybody can
try, but it takes them longer and what they make is rougher. A house built by beginners sleeps two where a good builder's
sleeps three. And a few things only a master can make at all: a stone bridge, a boat, a bow, a drink that puts somebody back
on their feet.

Becoming a master takes a long time alone and a third of that beside somebody who already is one. When a town loses its
only master and nobody was learning, everything they made still stands, and nobody can make another until somebody has
learned it again.

Whoever the player is being does the work with their own hands. Everybody else gets on by themselves. They look after
themselves first: warm, fed, rested. Then they do what they were asked, then what the town is short of, then their own job.
They say what they are going for before they go, so two people never walk to the same bush. They fill their hands before
turning back. When there is nothing to do, they sit by the fire, and the player can see it.

Everybody needs food, water and somewhere to sleep. There is no bar for water. There is a barrel by the door, and somebody
has to fill it. The farther the house is from the river, the more of the day that takes.

We let thirty of these people live by themselves in 160 valleys for 64 days. Nobody went hungry, and no trip was for
nothing. Two things were less good. In a town of thirty, half of the daylight was left over. And the gifts of 13 of the 30
never grew, because nobody was using them on purpose.

**Two questions**

1. **Should the first two begin on opposite banks, one with the house and one with the cart?** The pick is yes. It gives
   the river a reason to be crossed from both sides. The other way is both at home and a stranger across the water.
2. **Is it right that becoming a master alone takes about eight hours of play as that one person, and about three
   beside a master?** The pick is yes. Quicker makes everybody a master of something, and then losing one means nothing.

---

## The files

| | |
| --- | --- |
| [A person](person.md) | Every field, the three gifts, water, children, newcomers, what shows on the screen |
| [Jobs](jobs.md) | The four jobs, three levels of thing, teaching, the eight places |
| [When nobody is controlling them](alone.md) | The ordered list, and how somebody chooses |
| [The start](start.md) | Both starts tried, and which one holds up |
| [What it changes](changes.md) | Types and owners in the foundation, and each line in the briefs of the parts |
| [What the model showed, and the tests](model.md) | The numbers, the bad ones too, and what fails a build |

Numbers are guesses unless they say **measured**. Measured means the throwaway program described in [the model](model.md).
None of it was measured on people playing. In the other files a gift is called a **trait**.

## What this stands on

It goes on top of the joined design: its foundation, its floor and its river. The clock, the plans, the marks and most of a person are already
there and stay as they are. A day is **12 minutes while open, 390 seconds of it light**. [What it changes](changes.md) says line by line what has to be different, and which
three things have to be settled before the floor is built. The links to `../` files work once this folder is beside them.
The eight places are in [the places](../places.md) and the briefs there.

## What was tried and what became of it

| Idea | Verdict | Why |
| --- | --- | --- |
| A job grows from doing it and fades when left | **Kept, with two changes** | Left to itself it made 19 foragers, 11 builders and no fishers in a town of thirty (**measured**). So a beginner takes up what the town has fewest of. And whoever has once been good stays good: only mastery fades |
| Three levels of thing | **Kept** | It gives each job two or three things that need a certain living person |
| Learning beside a master | **Kept, and made stronger** | At twice the speed for good hands, a town that had been learning had a new master 22 days after losing its only one. At three times it was 45, and that is a loss worth fearing (**measured**) |
| A friend helps, a stranger looks after themselves | **Kept** | A friend is anybody who has come to live with us. No list of who likes whom |
| The first two on opposite banks | **Kept, with four changes** | See [the start](start.md) |
| The hardy go on when others sit down | **Dropped** | They did nearly three times as much as anybody else and left the rest nothing to learn on (**measured**) |
| A stat for water | **Dropped** | The barrel by the door already says it |
