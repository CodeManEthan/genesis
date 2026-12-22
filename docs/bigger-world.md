# The bigger world

A valley that grows the way it does now, with a much larger country round it
that gets more dangerous the farther out you go. You walk it as the founder,
gather people, and lead them out. Whatever they get past stays open, and new
towns grow there.

It is a separate way to play, on its own page. The homepage valley and the page
of past days are not touched.

**What the first stage lets you do.** You wake at seven in the morning on the
doorstep of the first house, in the same valley the homepage builds that day.
On one side of the valley stands an old wood nobody has ever cut through, and
there are wolves in it. You go round the town and ask people to come with you.
You lead them to the trees and set them cutting a road. When the wolves come
you call everybody in close, because people standing together can face them down
and people on their own cannot. People can die, and so can you. When the road
comes out on the far side there is open ground, and within a few hours a new
town is going up on it. Close the page and it is all still there tomorrow.

After that, the stages add land on every side, then a high country with a gorge
and stones that walk, then a bog with things living in it, and then country that
goes on for as long as you keep pushing out.

**Five questions for you.**

1. If the founder dies, should somebody from the town pick up the axe and carry
   on in the same world? I recommend yes. Your grave stays where you fell, and
   the world keeps everything you built.
2. Once you have won a piece of land, should it be yours for good? I recommend
   yes. People can die out there, but land you have opened stays open.
3. When you are away, should the towns grow a little without you, with nothing
   bad able to happen? I recommend yes: one extra night's growth, however long
   you were gone.
4. Should the first enemy be wolves, with stranger things farther out? I
   recommend yes, so the world gets odder the farther you walk.
5. Should you have one world that you keep, instead of a new one every date? I
   recommend one kept world, named for the day you started it, with a way to
   start another whenever you like.

The rest of this document is the detail behind that page.

---

Numbers marked **measured** were taken for this document from the code on
`main`, or from throwaway experiments built on it. Numbers marked **guess** have
not been tested by anything. The measuring machine was a four-core cloud
container drawing without a graphics card, so treat its drawing times as rough.

## 1. What it is like to play

One second at the keyboard is one minute in the world, so a day is 24 minutes.
Main already has that speed, as its slowest playback setting.

### The first five minutes

It is seven in the morning. You are standing outside the first house. There is
one town, and about fourteen people live in it (**measured** over 100 valleys:
never fewer than 10, typically 14).

You walk through the yard. A line at the bottom of the screen says ten of them
would come if you asked. You press Come, and the ones near you put down what
they are doing and fall in behind. Four stay, because a town always keeps four.
You take eight.

It is half a minute's walk to the edge of the valley. The trees there are twice
the height of anything at home, and the ground under them is dark. A row of
stakes runs in between the trunks. You stand at the first stake and press Work,
and eight people spread out in pairs and start cutting. The first big tree
leans, cracks and goes over.

Then there is a howl, off to the right. You have about eight seconds. You press
Stand. Everybody drops what they are doing and closes up round you. Four wolves
come out of the trees and circle. Eight people and you is enough. The wolves
look for somebody on their own, find nobody, and go back in.

You press Work again. It is not yet noon.

### The first hour

You learn that standing costs time, and time matters because of the dark. With
eight people the road takes about eleven hours, so starting at eight in the
morning brings you out at about seven in the evening. At eight it is dark, and
each wolf then needs twice as many people to face it. Lose an hour anywhere and
you have a choice: walk everyone home and sleep, or push on by torchlight.

Say you lose the hour, and push on. Somebody is still walking back with a log
when the howl comes, and you call Stand too late. A wolf has them down. You have
about twenty seconds to reach them. You get there, and they are hurt but alive.
The next time you do not get there, and the ledger writes a name.

> Wren went back for the saw. The pack was between Wren and the light.

You go home with seven, sleep, and wake at six. Two more people have come to
each town in the night. You take ten this time, and before noon the last tree
falls and there is light on the other side. The road runs through. You walk out
into open meadow no one has stood in.

By mid-afternoon the first house of the new town has its roof on. You did not
place it. It builds itself, the way everything here does. But it is there
because you got ten people through that wood.

### What happens tomorrow

You open the page and the world says how things stand:

> Morning, the fourth day. Eleven more people in the valley. The mill at the new
> town is up. Nothing came in the night.

That is what you see if you went to sleep in a town before closing the page. The
same towns and the same road are there, along with the grave beside the road.
The world does not run on while you are away, and nothing is attacked. If a real
day or more has passed, the next dawn brings one extra night's worth of people,
whether you were gone for a night or a month.

You always come back to exactly the moment you left, wolves and all. Leaving is
not a way out of a fight.

## 2. The world

![The valley in the middle, high dry country to the north, bog to the south, and the river running through all three](bigger-world/1-valley-and-country.png)

*The valley and the eight lands round it, drawn by the project's renderer from
the September `sketch/rings` code, with its river join repaired.*

### Shape

The world is a grid of **lands**, each exactly the size of today's valley. The
valley is the middle one. The eight lands round it are the first ring, the
sixteen round those are the second, and so on with no outer edge.

Walking across a land takes about a minute, or half that on a made road
(**measured** from the founder's two speeds on main). So the first ring is a
stroll and the third is a real journey.

What each land is comes from the seed alone, following the September sketch: the
river comes down out of high country on one side and runs away into bog on the
other, with old wood and ordinary country between. Past the second ring that
plan has nothing new to say, so high country, bog and wood come round again in
seeded patches several lands wide.

### What each distance is like

| Distance | The country | What is there | People to be safe, by day / in the dark |
| --- | --- | --- | --- |
| Home | The day's own valley | Nothing dangerous, ever | – |
| First ring | Old wood, high country, bog, some easy land | Packs of four; stone walkers; drowners | 6 / 14 |
| Second ring | The same, wider and harder | Packs of six; walkers in pairs | 10 / 22 |
| Third ring | Two hard things in one land | Packs of eight | 14 / too many to bring |
| Farther | Patches of all of it, repeating | Packs of ten, and no larger | 18 / too many to bring |

The last column follows from one rule in section 3. A party is never more
than 24, so from the third ring on nobody is safe in the dark without a fire. That
is what makes the far country feel far without anything having to grow without
limit. Pack sizes past the first ring are a **guess**.

Every hard land has the same bones: open ground in the middle with room for
towns, and one hard thing all the way round it. So there is no walking in by the
back, whichever neighbour you come from. The hard thing really blocks: the old
wood is choked with thorn between the trunks, the gorge is a gorge, and the bog
swallows anyone more than a few steps off firm ground. On main trees do not stop
the founder at all, so this blocking is new. A land counts as **opened** at the
moment a finished road touches its open middle.

Some lands in the first ring have no hard thing, so there is always somewhere
gentle to go.

### Land is made only when you reach it

A land is a pure function of the seed and its place on the grid, and it never
looks at its neighbours. So it can be made when you get near it, thrown away,
and made again exactly the same. Nothing about unvisited land is stored. Only
what was *done* there is saved.

Making the ground and trees of one land takes about 3 ms (**measured**).

### New towns come out of the existing generator

The generator already knows how to make good towns, but only as part of a whole
valley. So a new land borrows. It builds another valley from its own seed, lifts
one town out of it with its name, houses, wells and founder, sets it down in the
clearing, and plays that town's own events from the hour you broke through.

This was tried and it works: picture 4 is a borrowed town seven hours after the
road reached it. Building the donor valley and its day takes about 33 ms, once
per town (**measured**). A typical borrowed town has four roofs and eight people
and is finished about two and a half hours after it is founded (**measured** on
the third town of 100 valleys). That is small, so each land gets one town the
day you break through and a second the next day.

## 3. Danger

### The one rule

> **Two people standing together can face down one wolf. The founder counts as
> two. In the dark, a wolf counts as two.**

Four wolves by day need eight: six people and you. The same four at night need
sixteen: fourteen people and you. There are no health bars and no hidden dice. If
somebody dies, you saw why.

A wolf goes for whoever has the fewest people near them. If the group round that
person is big enough, it holds back, and after a few seconds it gives up. If
not, it bites. Three seconds of that and the person is down. Somebody who
reaches them within twenty seconds gets them up again, hurt. If nobody comes,
they die. A hurt person still counts as one when everybody stands, works at half
pace, and goes down after one second instead of three.

The axe drives a wolf off for a few seconds. It only kills a wolf that is being
faced down, so fighting alone does not work and fighting together does.
New packs come until eight wolves are dead, and then that wood is quiet for good.

**This rule was tested.** A small stand-in played the job of cutting the road,
60 times for each party size, with a founder who calls Stand at every howl and
never runs away:

| People, starting at 8:15 | Road finished in one go | Average deaths | Hours taken |
| --- | --- | --- | --- |
| 4 | never | 0.7 | – |
| 5 | never | 0.7 | – |
| 6 | 58% | 0.4 | 14.7 |
| 8 | every time | 0 | 10.7 |
| 10 | every time | 0 | 8.7 |

When the road was not finished, it was because the founder died. The other
comparisons matter as much:

- Starting at six in the evening, eight people finished 80% of the time and six
  finished 7%. Eight do better than the rule's fourteen suggests because a pack
  rarely arrives all at once. Fourteen is the number that never lost anybody.
- Working straight through every howl was quicker, but eight people finished
  only 52% of the time and lost about one person a run. Ten finished 83%.
- The first version of the rule let the axe kill any wolf in two blows. Ignoring
  the wolves then beat standing together, so that version is gone.

The stand-in shows the numbers hang together. It does not show that this is fun.
It never retreats, which a real player will. It left out two details above: that
a hurt person goes down faster, and that the founder can help cut. It also shows
a weakness: with
eight people by day, calling Stand at every howl is always right, so there is
nothing to decide. The answer to try first is that some howls are only howls.
Standing for those wastes daylight, and the wolves you can see between the trunks
tell you which is which. That is a **guess**.

### The three hard places

Each kind of country has one thing in the ground that stops you and one thing
alive that wants you gone.

**The old wood, and wolves.**

![People cutting a road through giant trees by day, with three wolves watching from between the trunks](bigger-world/2-cutting-the-ride.png)

- *To pass:* cut a road through about thirty big trees. Each takes about two
  hours for one person, so more hands are quicker. These trees are too big for
  the founder's axe. When you stand at the works you count as one more pair of
  hands, and that is all, so nobody opens a wood alone in a day.
- *What it costs:* about eleven hours for eight people.
- *How people die:* alone, at the edge of the light.

![The party closed up round the founder with torches at dusk, wolves circling](bigger-world/3-standing-at-dusk.png)

**The high country, a gorge, and stone walkers.**

![People on ropes pulling at a huge walking stone beside a half-built bridge over a dark gorge](bigger-world/5-stone-walker-at-the-gorge.png)

Some of the standing stones out here are not standing. A walker is four times
the height of a person, slow, and nothing frightens it.

- *To pass:* twelve people for nine hours to raise a bridge. A bridge frame
  cannot be lifted by fewer than twelve, not counting you, so this is the one
  place that turns you back until your towns are bigger.
- *The walker:* it comes to stop the bridge. Twelve people on ropes can pull it
  down in about two minutes. Its shadow falls on the ground two seconds before
  its arm does, and anyone still in the shadow is killed.
- *What it leaves:* cut stone. The next bridge takes half the hours.

**The bog, and drowners.**

![A line of people laying a path across a bog at dusk, with pale hands rising from pools beside them](bigger-world/6-causeway-at-dusk.png)

- *To pass:* sixteen people for fourteen hours, laying a path.
- *Drowners:* hands in the black pools beside the path. They leave a crowd
  alone and take the last person in the line. Whoever is held can be pulled free
  by anybody who turns back within ten seconds.
- *Rain:* a storm sinks whatever was laid that day and not finished.

The numbers of people and hours for the gorge and the bog come from the
September `sketch/frontier` notes. How walkers and drowners behave is a
**guess** until stages 3 and 4 test them the way the wolves were tested.

### Where it is safe

Home is safe. A town is safe from its first house. A finished road is safe, day
and night, but a road still being cut is not, however long it is. From
stage 4, so is the circle of light round a fire you have lit. Everywhere else is
not. That is the whole rule, and the lamps already show it at night.

### What death means

**When one of your people dies,** they are gone for good. The ledger gives their
name and what they were doing. Their town has one fewer. New people come at two
a town each dawn, whether you slept or not, until there are three for every
roof. People out with you still count as living in their town, so emptying a town
does not bring more. Losing four people on a
bad afternoon is roughly one night's arrivals at a valley with two towns, and
much less than one night's at a full valley of six. It hurts today and heals.

**When the founder goes down,** anyone nearby can get you up within twenty
seconds, the same as you can for them. This is the best reason not to go out
alone. If nobody comes, you die. A cairn with your hat on it marks the spot, for
as long as the world lasts. Anyone still on their feet runs for home and gets
there. Anyone already down dies with you. The world then passes to six the next
morning, the towns having worked through the night as usual, and somebody from the
biggest town picks up the axe, with their own name, and you are them.

**What is never lost:** land, finished roads, towns, and trees already felled. A
road half cut is still half cut when you come back to it.

**The world cannot end.** No town ever lends its last four people, and towns
fill up again. If a new founder has to be one of those four, another settler
comes at the next dawn. There is always somebody to be next.

## 4. The loop

![The founder and five people on the new road where it leaves the old wood, a new town ahead and a cairn behind](bigger-world/4-the-town-behind-the-wood.png)

1. **Towns grow people.** At seven on the first morning about ten can be spared.
   By noon it is about fifteen, by six in the evening about twenty-four, and by
   midnight about thirty-one, out of fifty-five living there (all **measured**,
   the middle of 100 valleys). After the first day the dawn arrivals take over.
2. **You gather them.** Come calls everyone within a few steps who can be
   spared. A big party means walking to more than one town.
3. **It costs the towns something.** A town with fewer than five people left at
   home builds at half speed until they are back. Newcomers still arrive on
   time, so calling people early does not mean fewer people later. Main already
   gives a town a second building crew only when it has more than four people,
   so the line sits where the valley already puts it.
4. **You lead them out** and they get past something, or they do not.
5. **It opens.** A road, open ground, a town, then a second. Those towns grow
   people too, close to the next hard thing, so you no longer walk home for
   them.
6. **It gives you something.** From stage 3, a town in old wood makes everyone
   cut a third faster, a town in high country halves the hours a bridge takes,
   and a town at the bog has peat, so fires last all night. That gives you a
   reason to choose one direction over another.

Then the next one out is harder, and you have more to bring to it.

**You cannot get stuck.** Every gate is a number of people. People always grow
back, and the most anything asks for
is eighteen, while a typical home valley can spare about thirty after one day.

**It does not run away with you either.** The party stops at 24 because that is
about as many as you can watch at once. After that, having more people means
having them in more places, not having a bigger crowd.

## 5. What you can do

Main has walking and the axe. The whole design adds five actions, four of them
in stage 1.

| Action | Key | What it does | Stage |
| --- | --- | --- | --- |
| **Come** | C | Everyone near you who can be spared follows. In a town, pressed again, it lets them go, and each walks back to their own town. | 1 |
| **Work** | E | Your people start on whatever is here to be done: cut, build, lay, or pull. | 1 |
| **Stand** | Q | Everybody stops and closes up round you. | 1 |
| **Sleep** | Z | In a town, passes the time until six in the morning. The hurt get better. | 1 |
| **Fire** | B | Lights a fire. Inside its light, night counts as day. | 4 |

The axe stays on F. Beside an ordinary tree it fells the tree, and beside a wolf
it swings at the wolf.

Come, Work and Stand are the game. The skill is choosing between the last two.

`/play` can only be walked with a keyboard today: there is no way to walk or use
the axe by touch. Stage 1 needs a thumb stick and buttons for a phone.

There is no build menu and no list of stores. You never say where a house goes.

## 6. Saving

### One clock

On `/play` today, the walk is saved in ticks, sixty a second, and each felled
tree is saved with the hour of the day it fell. When the page loads, the walk is
replayed against the valley as it is at that moment, and the README says plainly
that on a live page this is only roughly right. That is fine for a stroll. It is
not good enough when a wall in the wrong place decides whether somebody lived.

So the bigger world runs on one clock. **One tick is one second of world time.**
The buildings, the wolves, your people and your keys all move on it. Pausing
stops the ticks. Midnight is just another tick: the day number goes up, and each
day's weather comes from the seed and that number, so a stormy first day does not
repeat for ever. The log is what you pressed and on which tick, and nothing
else: which tree or which wolf follows from the state of the world. Sleeping and
coming back after time away are entries too. The page reads the real clock and
writes the entry; the world itself never reads a clock.

The rule on main carries over: the world is a function of the seed and the log.

### Where it is kept

A day of play is about 3 to 5 KB (**measured** by writing out a made-up day of
key presses in main's own format). Main's link stops at 1,024 key changes, and
that made-up day had between 1,154 and 2,057, so a link cannot hold even one
day. The save lives in the browser on your device instead, with a button to save
it to a file and another to open one. A hundred days is about half a megabyte.
Some browsers, iPhones
among them, may clear a page's storage after a week or so without a visit, so
the page asks for lasting storage and reminds you to keep a file. Without the
file, a cleared browser loses the world. A phone and a laptop have separate
worlds. Only one tab can play a world at a time, and starting another keeps the
first. Opening an old file does undo what happened since; it is your world, and
nothing tries to prevent that.

### Opening it quickly

Replaying one full day of walking takes just under a second (**measured**), and
the people and wolves add roughly a tenth of a second (**estimated** from the
stand-in's cost per step). A month-old world would take half a minute to open.
So the save also keeps a **full copy** of the world, taken at each dawn and
again whenever the page is hidden or closed: everybody and where they stand, who
is hurt, every wolf, every half-cut tree, every town, the graves, and the tick.
Opening the world loads the latest copy.

The copy is only a shortcut, and a test holds it to that: replaying the whole
log must give exactly the same copy, byte for byte.

It also solves a problem every later stage would have. If a rule changes, an old
log would replay into a different world, and somebody who lived might turn out
to have died. So the save records which rules it was played under. When they
change, the world carries on from its latest copy, which is the moment you left,
and nothing before that is replayed.

Three more things have to be pinned down for a world that is kept:

- **The land itself.** Trees are saved by number, and one change to the map
  generator would renumber them all. The rule that past days never change already
  forbids that, but nothing tests it. Stage 1 adds a fingerprint of a set of
  valleys, so a change that moves a tree fails the check.
- **The date.** Main recognises a seed as a date for only fourteen days, and
  after that its season and its inherited ruin change. The save keeps the start
  date and works both out from that.
- **Different browsers.** The generator uses sines and square roots, which
  browsers may round differently in the last digit. Every position is rounded to
  a fixed grid before the wolves and people use it, and the same log is tested in
  two browsers.

## 7. How it is built

### Keeping it fast

What a larger world costs the renderer as it is today, at walking zoom on a
1440 by 900 screen (**measured**, with the September ring code merged onto main):

| | Valley | Valley + 1 ring | Valley + 2 rings |
| --- | --- | --- | --- |
| Time to draw a frame | 3.3 ms | 3.1 ms | 3.5 ms |
| Time to paint the land at load | 144 ms | 534 ms | 1,201 ms |
| Size of the two full-size pictures it keeps | 17 MB | 89 MB | 220 MB |
| Finding the tree in reach, sixty times a second | 0.06 ms | 0.32 ms | 0.92 ms |

A frame at walking zoom does not get slower as the world grows, because only
what is on screen is drawn. What grows is the painting at load and the memory,
because the renderer paints the whole world into two large pictures before the
first frame.

- **Stage 1 needs no new renderer.** The valley and one land together load in
  150 to 200 ms, keep about 29 MB, and draw in 3 to 4 ms with forty people and
  eight wolves on screen, on both a laptop-sized and a phone-sized canvas
  (**measured**). A real phone will be slower and has not been tried.
- **Stage 2 paints in pieces.** Each piece is one square of the grid the ground
  is already divided into. A test version painted a piece in 0.8 ms, or 1.3 ms
  for a slow one, and drew the 70 pieces that fill a screen in 0.5 ms
  (**measured**, for ground and trees only). Pieces are painted just ahead of
  you, two a frame, and the oldest thrown away beyond 400, which is about 64 MB
  however large the world gets.
- **Zooming right out** is the one slow view: 15 ms a frame with a single ring.
  The far view becomes a small drawn map, one little picture a land.
- **Felling.** Main rebuilds the day and repaints everything each time the
  founder fells a tree. Thirty of those on the way through a wood would be thirty
  hitches. The renderer already sets aside a stump and a log for any tree a road
  is due to clear, so the wood's road lists its trees that way and nothing needs
  repainting.
- **Lookups** such as the nearest tree and what is underfoot check only nearby
  squares, not the whole world.

### Protecting the homepage and the archive

- The game is a new page, `/far`, with its own component. `TheGenesis`, `/`,
  `/days` and `/play` keep their code.
- The world rules go in new files. `timeline.ts` is not changed. The half-speed
  town is a clock laid over that town's finished list of events, in the new files.
- `gen.ts`, `types.ts` and `art.ts` gain rows for the new kinds of ground and new
  drawings, added at the end, and a few private tables are exported. No existing
  row or random draw moves.
- The generator hands out shared maps and keeps the last four. Borrowed valleys
  use its uncached form, the merged map is always a new one, and borrowed names
  get a prefix so they cannot collide with home.
- `scene.ts` has to gain a few things. Each is an extra argument that does
  nothing when it is left out, which is how the founder was added.
- Every stage must leave `npm run check` output identical to the line, pass
  `npm run sweep`, and
  leave every captured frame in `site/scripts/ab.mjs` identical to the pixel. That
  script only looks at `/` today, so stage 1 adds `/play` and `/days` to it.
- New art goes on the `/catalog` page, with its coverage notes, in the same
  change. The README, the build list and the package exports gain the new files.
- A new `npm run check:far` holds the tests for this world, kept apart so the
  existing output never moves.

### Stage 1: the old wood

**You can play:** everything on the first page. One valley, one wood, wolves, a
new town, death, sleep, and a save.

**What changes**
- `src/far.ts`: the wood and the clearing beyond it, the borrowed town, and the
  merged map.
- `src/party.ts`: people, wolves, work, death, and the one clock, all in whole
  numbers, for the reason given in section 6.
- `src/farlog.ts`: the save, the full copy, and the file.
- `src/FarCountry.tsx` and the `/far` page, with touch controls.
- `scene.ts`: a way to draw extra figures and lights, and a sky hour separate
  from the valley's hour. Today one number drives both, and on the second day
  the valley must stay finished while the sun still comes up.
- Art: a wolf, a torch, a cairn, and the giant trees from `sketch/frontier`.

**How it is tested**
- The same log gives the same world, and stopping and reloading at any moment,
  mid-fight included, gives the same world as playing straight through.
- The party-size table in section 3 becomes a test. In one day, without
  retreating, eight people must get through, and four, or the founder alone,
  must not. Four people coming back day after day may, and that is fine.
- Over 200 seeds, the founder can walk to the wood on the first morning before
  any bridge is built. A river-free side is reachable in 197 of 200 today
  (**measured**). For the other three, the wood goes on whichever side can be
  reached.
- No death without a warning howl first, and nobody attacked where it is safe.

**What is risky**
- *Whether it is fun.* The rule adds up on paper, but standing is too often the
  obvious choice. Whether calling Stand at the
  right moment feels good can only be learned by playing, so the first thing to
  build is a bare version with plain ground, eight people and four wolves.
- *Seeing people in the wood.* The first sketch planted the giants thickly and
  the party vanished completely under the leaves. In the pictures above the wood
  is thinner, and nothing tall grows just below the road. Keeping that true
  everywhere is a rule for how the wood is planted.
- *The day after.* The valley was built to last one day. Crops, haystacks, deer
  and the ferry all read the same clock, and each has to be told which hour it
  wants on the second day.
- *The crowd in town.* The renderer never draws more than about eight people in a
  town, however many live there. Calling ten out means some have to come out of a
  doorway.

### Stage 2: land on every side

**You can play:** all eight lands round the valley, in any order, with new towns
that grow their own people. The map gets visibly bigger every evening.

**What changes:** the world plan and river from `sketch/rings`; the renderer
paints in pieces; the small map; a second town in each land.

**How it is tested:** a land is the same whether made first, last, or twice.
Walking a loop of all eight lands stays under the memory limit. The pictures of
`/`, `/play` and `/days` do not change.

**What is risky:** this is the largest change to the renderer in the plan. Trees
that cross from one piece to the next, and people walking behind them, are where
it will go wrong. Two faults in the September sketch also need fixing: the
country changes along ruler-straight lines, and the river forks where it leaves
the valley, because its old straight end is still painted under the new bend.

### Stage 3: the high country

**You can play:** the gorge, the first thing that needs twelve people; the stone
walker; and lands that give something back.

**How it is tested:** the same kind of table as the wolves. Twelve who get out
of the shadow win; twelve who stand still lose people; eleven cannot raise a
bridge frame.

**What is risky:** pulling down a giant has to look like people doing it
together. The picture above is the target.

### Stage 4: the bog and the dark

**You can play:** the bog, drowners, fires, and the second ring. Storms and mist
start to matter out here.

**How it is tested:** a table again, plus a check that no hour of any night is
unsafe inside firelight.

**What is risky:** losing the last in line can feel unfair. The pools must be
visible and the call for help loud. Floods and droughts are painted into the
river when the land is made, so out here the river has to be able to change from
one day to the next.

### Stage 5: as far as you like

**You can play:** the third ring and everything past it. A list of every founder
you have been, how far each one got, and where they lie.

**How it is tested:** a made-up player goes ten rings out, and memory, frame time
and opening time stay flat.

**What is risky:** sameness. If the tenth ring plays like the fourth, the answer
is a new kind of country, and there is room in the plan for one.

## 8. What was decided, and what only you can decide

### Decided for you

Any of these can be changed by saying so.

- A day is 24 minutes, and there is no fast-forward except sleep.
- You start at seven in the morning, when there are people to ask.
- Your people do the work. You lead, chop and rescue.
- The party stops at 24.
- No hidden dice. The September notes gave each crossing a daily chance of
  killing somebody; here people die only from something you could see.
- The home valley is always safe.
- The enemies are not people.
- Wolves can be killed, and there are always more farther out.
- You can pause to look around, but not give orders while paused.

### Kept and dropped from the September sketches

All five were started before main had a founder, and none was ever settled. None
of them merges cleanly now, so what is kept is copied over by hand.

| Sketch | Kept | Dropped, and why |
| --- | --- | --- |
| `sketch/rings` | The grid of lands, high country upstream and bog downstream, making a land without looking at its neighbours, the four new kinds of ground | Painting the whole world at once: too much memory by the second ring. The straight borders and the forked river are faults to fix. |
| `sketch/frontier` | The gorge, bog and wood, their numbers for the gorge and bog, the giant trees and the bridge art | The rule that nothing out there is an enemy: danger you can see coming, and gather people against, is the heart of this design. The daily dice. Twenty people for eighteen hours in the wood: too much for a first morning with ten to spare. Loose rock as a fourth obstacle: it plays like the bog. |
| `sketch/verbs` | Raising a crew and leading them, now Come. The finding that five people is where a town gets its second crew. | Choosing which house goes up next, and staking roads: they pull you back to town when the game is outside it. |
| `sketch/input-seam` | Its idea, that the world is a function of the seed and the log | The code. Main took the idea and has a better version. |
| `sketch/half-hour` | One second to a minute; a town that empties when you call people; no manager's screen | The founder cannot die: here lives are at stake, yours included. Buildings vanish every midnight: here the world is meant to keep getting larger. Four minutes at the start with nothing to do. |

### Only you can decide

The five questions on the first page, in the same order: what happens when the
founder dies, whether land can be lost, what happens while you are away, whether
wolves come first, and whether you keep one world.

The first and the fifth are the hardest to change later, because they shape the
save.

## 9. Still open

- Whether calling Stand is a real choice or an obvious one. This is the first
  thing stage 1 has to find out.
- How walkers and drowners behave in play. Only the wolves have been tried.
- How a real phone copes. Only a phone-sized canvas on a server has been tried.
- Painting in pieces with figures walking behind trees that cross two pieces. The
  test version had ground and trees only.
- The three valleys in 200 where the river cuts off every easy side.
- How quickly towns should fill over many days. Two people a town each dawn is a
  **guess**, and it sets the pace of everything after the first week.
