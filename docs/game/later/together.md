> Set aside. Room is left for it (every entry in the log says who gave it), and nothing is built for it. Its clock is older than the one in use.

# Playing together

Several people look after one world and face what comes together. There is no order in the game that harms another
player's town, and none will be added. This is built last. It is written down now so that nothing built earlier closes
the door on it. All numbers here are guesses.

## 1. What it is like

Two friends share a valley. The first speaks for the home town and the one by the ford, the second for the iron town on the
high ground. The first sees the other's roofs and their smoke, and whoever they are controlling walking about in it. One evening the beacon there is lit.
The first one's phone says so. They decide how many to send, knowing their own harvest is in three days.

Everything that makes one player's towns lean on each other makes two players' towns do the same: iron on one side and
corn on the other, a road between, a channel that only works if every town on the river digs it, a line of beacons
that all have to burn. The Host comes on three roads, which suits up to three groups of players.

## 2. Who decides what

- **Each town has one player who speaks for it.** They set its charter and its works and answer its matters.
- **A new town belongs to whoever founded it.** Any town can be handed over or asked for.
- **People can move between players' towns.** Both players have to say yes.
- **A crown's towns can belong to different players.** The crown belongs to whoever speaks for its city.
- **For a great danger or the Host**, each player commits their own people. Nobody commits anybody else's.
- **When somebody leaves**, for a week or for good, their towns run by their charters, just as they do for one player. After
  thirty real days another player may take them on, and the first can ask for them back.

## 3. Whose clock

Alone, time runs quickly while the player is there. With several people that would mean one of them living through years the
others never saw. So a shared world:

- runs at the **closed pace**, a season a real day, whenever only some of its players are there. They can walk, look,
  give orders and answer matters. The days are simply long.
- runs at the **open pace** when everybody is there and agrees, or when those missing have said "go on without me".
- goes to the slow pace after seven real days with nobody there at all.

"While the player is away" in the fairness rules becomes "while everybody is away". The full season's notice of a raid goes to whoever
speaks for that town, and to its neighbours if there is a road or a beacon.

This is the part most likely to feel wrong. A shared evening might need its own answer. See [the questions](README.md).

## 4. How it works underneath

The world is a function of its seed and its log, so players do not have to send each other the world. They only have to
agree on the log.

1. **One small service keeps the log.** It takes each order, gives it a place in the line and a day, and sends it to
   everybody. It never needs to know the rules of the game. When the world has
   to wait for its players, as on the eve of a great danger, the players' devices tell it so. When
   everybody has been away, the first device back lives the time that passed, and the others check that they agree.
2. **An order counts from the next day.** With a day lasting at least a minute, a slow connection changes nothing.
3. **The service also writes the days.** In a shared world no phone's clock is trusted. The day is moved on
   in one place, by the service.
4. **Every device works out the same world.** Every so often each sends a short sum of its world. If one differs, it
   fetches a full copy and carries on.
5. **Where people are walking** is sent for show only. It is never in the log.
6. **Everybody runs the same rules.** A change of rules is an entry in the log, at the start of a day. A device that does
   not know the new rules says "please update" and waits.
7. **Offline.** A player's orders are kept and sent when they are back. If their day has passed, they count from the day they
   arrive. The player is told which ones came late.

A log grows by perhaps a hundred short lines in an evening of play, a few kilobytes. The service is small and cheap.

## 5. What has to be true from the first day

| Now | Because later |
| --- | --- |
| Every order says who gave it | Two people's orders share one log |
| Every order says which day it counts from, never "now" | They may arrive late or out of line |
| The world has a list of players, with one in it today | Towns need somebody to belong to |
| Each town says who speaks for it | The same |
| How many days have been lived is kept beside the log, and no rule reads a clock | One place has to be able to move it on |
| Rules use whole numbers only | Different phones must agree exactly |
| The rules have a check sum of the whole world | A difference has to be noticed |
| Nothing about walking, the camera or the screen is in the world | It would make every device disagree |

## 6. Being safe with other people

A player joins a world by a link from somebody they know. There is no public list. Players talk in a dozen set phrases tied to
places ("Help here", "I can send ten", "Leave the road shut") and there is no open chat. That also keeps an app store's rules simple. The person
who began a world can take somebody out of it. That person's towns stay and run themselves.

## 7. The order to build it

1. Two copies of the game on one machine, sharing a log through a file. This checks that they always agree.
2. The service, and joining by link, for two players.
3. Notices from another player's towns.
4. More than two. Try four first. Eight or nine towns is about two each.
