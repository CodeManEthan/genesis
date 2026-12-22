# Testing

Three kinds of checking run by themselves, and each step of building has to
pass them. At the end this file says what they cannot tell.

Numbers called limits are guesses until the real game has run once. After that they are set from what it measures. Those
marked **measured** come from the throwaway model described in [the world and time](world-and-time.md).

## 1. Rule tests

Run on every change, in under a minute. Each part has its own script, and one command runs them all side by side.

| Check | How | Fails when |
| --- | --- | --- |
| Same world twice | Live 40 worlds for 20 years, twice | Any difference |
| Saved copy | The same, stopping to save and open again every 77 days | Any difference |
| Away is the same as watching | One absence entry against living those days one at a time | Any difference, apart from what the fairness rules say |
| A shorter log is the start of a longer one | Cut the log at 100 places | The earlier days differ |
| Different machines | The same worlds in Node, Chromium, Firefox and WebKit | The check sums differ |
| Old saves | A kept shelf of saves from every released version | One does not open, or loses a town |
| Nothing from nothing | Count every sack, tool and person in and out each day | The sums do not meet |
| The promise | A town that says "will hold" is raided | It is ever broken into |
| Fair absence | Leave 500 worlds for a week, two months and a year | More than one town lost, home lost, or under two thirds of a lost town's people get out |
| Signs | Every raid, and every stage of a great danger | One came without its sign, at least 8 days before. The Cough's daily spread is the one exception, and it stands still while you are away |
| Orders that make no sense | Random bytes in the log | It throws, or changes the world |
| The homepage, `/play` and past days | `npm run check` and pixel captures from before and after | One line or one pixel differs |
| The catalog | Every kind of picture a part can draw | One is missing from its catalog sheet |

## 2. Simulated players

Small programs that play by habit, for thousands of worlds, sixty years each, with time away. They only see what a
player sees.

| Player | Habit |
| --- | --- |
| Nobody | Never gives an order |
| Steady | Builds ahead of need, starts a town when one is full |
| Hasty | Starts towns as early as allowed |
| Careful | Walls and stores first |
| Builder of one city | Never starts a second town |
| Fighter | Iron, arms and guards first |
| Farmer | Food and growth, no guards |
| Fusser | Settles six people every season, never sets a charter |
| Delegator | Sets charters, never settles a person |
| Weekend | Two long sittings a week and away between |
| Minute a day | One matter answered and gone |
| Gone for two months | Steady, then away, then back |
| Muddled | Random answers, half the time |

### The numbers that fail a build

| Worry | Number | Limit | In the model (**measured**) |
| --- | --- | --- | --- |
| **Broken** | Worlds that die out, Steady | under 1% | 0 of 24 |
| | Deaths from hunger, share of all deaths, Steady | under 5% | 0.4% |
| | Year Steady reaches 100 people | 9 to 14 | 11.3 |
| | One day of rules at 1,000 people | under 4 ms here | 0.1 in the model; 1.5 at 1,259 people in the foundation's first trial |
| **Too easy** | Nobody reaches a second town | never | never |
| | Builder of one city reaches the Host | under 5% | never passed 300 people |
| | Steady beats the Host the first time | 40 to 70% | not modelled whole |
| | Raids that get in, Steady | 3 to 15% | 5% |
| **Unfair** | Worlds broken into during a week away, Careful | under 10% | 5% |
| | Deaths with no sign beforehand | 0 | not counted |
| | Weekend's people at year 20 against Steady's | at least 80% | not run |
| **Only one good way** | Best habit's wins against the third best | within 20 points | not run |
| | Share of works that are the same in the ten best worlds | under 60% | not run |
| | Each charter lean chosen by some winning player | all five | not run |
| | Each great danger: the intended answer | 70 to 95% win | see [danger](danger.md) |
| | Each great danger: fighters only, or one town only | under 25% win | see [danger](danger.md) |
| **Fussing pays too well** | Fusser over Delegator at 10 people | 5 to 20% | 5% |
| | The same at 600 people | under 1% | 0.1% |
| **Dull** | Longest stretch open, at the usual pace, with nothing worth deciding (a matter, an empty works line, somebody without a trade, a land to look at) | under 8 minutes | not run |
| | Matters where the default is the best answer | 30 to 60% | not run |
| | Matters whose answer changes nothing a year later | under 25% | not run |
| **Nothing to notice** | Ordinary sickness, deaths a world in sixty years | 5 to 20 | 1, too low |

A build that fails a limit does not land. A limit can only be changed in a change of its own that says why.

**How long.** The model lives sixty years, up to about 1,200 people, in about a fifth of a second (**measured**).
Two hundred worlds for each of thirteen players would be two or three minutes across four cores. The real rules will be
slower, perhaps five times. So every change runs 20 worlds each, and
the full thousands run each night.

## 3. Agents who play the real thing

Agents open the game in a real browser, at phone size with touch and at desktop size, knowing nothing but a goal. They
play, take pictures, and say where they were bored, lost or cheated.

**The goals** stay the same from build to build:

1. You have just found this. See what it is. Stop when you want to stop. (15 minutes)
2. Get ten people through a winter.
3. Start a second town somewhere you think is wise, and say why there.
4. You are leaving for a week. Get ready. Then the week passes, and you open it again.
5. Your king has died. Do what you think best.
6. Here is a realm with something coming. Find out what it is and what to do.

Goals 3 to 6 open from kept saves, so every build is played from the same point. Before the parts they need are built,
they are left out and said to be.

**Playing cold.** Each agent is new, gets no documents and no source, and may only use what is on the screen: look at it,
tap, drag, type and wait. No reading the page's insides. Two agents play each goal at each size.

**What makes reports comparable:**

- **The same worlds.** Three fixed seeds, the same clock, the same saves.
- **The game keeps the count, not the agent.** It writes down, by itself: taps, orders, seconds with nothing to decide,
  matters answered and left, pages opened and closed at once, taps that did nothing, and time to the first order.
- **One form.** What happened in five lines. Then every moment that was *bored*, *lost* or *cheated*, each with a time, a
  picture, what they expected and what happened. Then "What did you think that sign meant?" for each sign seen, marked
  right or wrong against the rules.
- **Side by side.** A third agent, not told which is newer, gets the reports and pictures of the last build and this one,
  and says which is clearer, and where. Twice, with the order swapped. If the two disagree, it counts as no difference.
- **An old build every time.** One kept build is played again with each new one. If its score moves, the players have
  changed and not the game.

**What fails a build:** no agent gives an order within two minutes on goal 1; more than one sign in five is misread; any
*cheated* that the rules confirm; anything cut off, covered or too small to tap on a phone; the page stops or stutters
under the drawing limits in [the foundation](foundation.md).

Reports go in one folder by build, with the counts in one table that only grows.

## 4. What none of this can tell

- **Whether it is fun.** An agent can say it had nothing to do for four minutes. It cannot be charmed.
- **Whether you care** when somebody you have looked after for a month dies.
- **Whether a notice in the evening** is welcome or a nuisance.
- **Whether you would come back tomorrow.** A program comes back because it was told to.
- **Whether a phone feels good in the hand**, warm or slow. A browser at phone size is not a phone.
- Agents that play are likely kinder, more patient and more thorough readers than people are. When they say "clear", believe
  it less than when they say "lost".

## 5. The least that answers it

Something to look at. After each wave of building:

- **A ninety-second film** of one world, made by the game from its own log, with no words over it.
- **One question** at the end: "Which moment would you have wanted to be there for?"

If there is an answer, that wave works. If there is none, the next wave waits until the reason is found. Four waves means about six
minutes of watching in all.

When the second wave is done, one more thing is worth having: the game left on a phone for a week, with nothing asked. The game's own count
shows whether it was opened.
