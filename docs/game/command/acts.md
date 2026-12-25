# What was only ever done by hand

Part of [the design of telling people what to do](README.md). The code is that of `9912cee`; line numbers are of that commit.

`Person.by` and `steered` stand on 290 lines in 42 files. 19 are imports, 38 comments, 51 another `by`, 15 only the sender of an entry. The rest ask whether somebody is steered. All of those go, or ask something else. The two tables below leave none of the acts out.

**How it is told**, in the third column:

- **Hold** is the choice that opens over a thing or a place, for whoever is picked. The same choices stand in the strip after a plain tap, and for a building on its card. It is one step of `lead/order`.
- **Card** is a button on the card of the person, which a tap on the face in the strip opens.
- **Plan** is build mode: nobody has to be picked, and whoever is free does the work.
- **Alone** means that people do it unasked, as they do now.

## Every act

| Act | Who does it after this | How it is told |
| --- | --- | --- |
| **Hands** | | |
| Pick berries, break sticks, pick up a stone, fell a tree | Anybody, alone and told | Hold on the bush, stone or tree. They go on with it around that spot |
| Make an axe, a spear, a torch, a sack | Whoever is told, at any time. Also alone, when work needs one, and an order that needs one makes it first | "Make" in the strip opens the page. The button of the tree says "makes an axe first" |
| Pick up a heap, bring it home | Alone when it is the town's. Told for any heap | Hold on the heap: "Bring it home" |
| Put into a store, lay down, put a tool in, take one out, pour water, stack at a mark | Alone. Each is a part of some other job, and no order of its own | **Goes as a button.** `hands/lift`, `put`, `lay`, `tool-put`, `take-up`, `homes/pour`, `homes/stack` stay as steps |
| Bring something to a mark or a store that lacks it | Alone. Told, they fetch it wherever it is nearest | Hold on the mark: "Build this". On the store: "Bring food", "Bring wood" |
| Light a fire that stays | Whoever is told, or whoever builds the mark | Hold on open ground: "Light a fire". Or the plan |
| Feed a fire, light it again | Alone. A fire that was asked for stays one that stays, whoever feeds it | Hold on the fire: "Feed it" |
| Put a fire out, take it away | Whoever is free | Plan: take down. `night/out` goes |
| Cook a load | Alone, when there is raw meat and a fire burns. Told as well | Hold on the fire: "Cook the meat". They fetch the raw meat first |
| Plant a tree | Whoever is told | Hold on open ground: "Plant a tree", when somebody of theirs has a seed |
| Clear the gap | Whoever is told | Hold on the gap: "Clear a way" |
| Make a backpack, a yoke | Whoever is told, on the same page. A sack, a backpack or a yoke also alone, before a long haul, as `work` has it, and before an order to bring more than two armfuls | "Make" in the strip |
| Take a cart, leave it | Alone for a haul. Told as well | Hold on the cart: "Take it along". The next tap says where to |
| Rest, nap, sleep by choice of place | Alone. They know when they are tired | Hold on a bed, a shelter or a fire: "Sleep here" from 18 o'clock on, as today (`homes/rules.ts:95`, `:114`), and new: at any hour when they are hurt or worn |
| Eat, drink | Alone, always. There was never a button for eating | None. `homes/drink` goes as a button |
| Fill a load with water, `homes/draw` | Alone, for a barrel | Hold on the barrel: "Fill it" |
| Fish from the bank, `jobs/line`; look after a snare, `jobs/snare` | Fishers and hunters alone, anybody told | Hold on the fishing place: "Fish here". On the snare: "Empty it" |
| **Deer** | | |
| Sneak up, aim, throw, shoot | Hunters alone. Told, anybody grown | Hold on the deer: "Hunt it". One order: spear or bow first, then sneak, follow, throw, and again if it missed. `hunts` in `deer` does this today for people nobody steers. `deer/sneak` goes as an entry |
| **Boar** | | |
| Fight him with a spear | Only who is told | Hold on the boar: "Fight him", with the price of the whole fight in hearts. It is one order, and can be called off: see danger in the design, where the other way to do it stands too |
| Shoot him | Only who is told, with a bow | The same button says "Shoot him" |
| Feed him, pick behind his back, cut withies there | Only who is told | Hold on the boar: "Feed him from the grass". On a bush of his: "Pick here", with the price |
| The first piece of his fence | Only who is told. The others go on with it alone, as now | Hold on the boar or his ground: "Fence him in". The whole fence is one order |
| Fill a hole he dug | Alone | |
| Drive him off with a torch | Part of the fight. Whoever has one uses it at two hits | |
| Wear the hide, the pelt, the coat | Whoever brought it down, else whoever goes out most by night | Nothing to press. `boar/wear` and `wolves/wear` go as buttons |
| **Wolves** | | |
| The first watch fire at the edge of their wood | Only who is told. The other two, and feeding all three, go on alone as now | Hold on the wood's edge: "Light the edge" |
| Smoke out the den, hunt them | Only who is told, with enough people along | Hold on the den. Grey says "Needs two people" or "Needs three. Two go with Wren." The spears and torches are made first, by each who has none; two people are enough when one has a bow (`party`, `wolves/rules.ts:77`) |
| Lay wood down where a watch fire is to stand, `wolves/lay` | A step of the watch fires (`wolves/rules.ts:356`) | Nothing to press |
| Fell the great trees of that wood, once it is quiet, `wolves/fell` | Alone when the town lacks wood, as now (`:359`). Told, anybody | Hold on the tree: "Cut it down" |
| Close the den by night | Only who is told | Hold on the den: "Shut it in", with hearts. They wait nearby in the light until it is dark enough |
| **Night** | | |
| Tie a torch, put it out | Alone, before walking in the dark. When a step needs one, for them or for the one who helps, it is tied first, by day as well. Told, at any time | "Make" in the strip. `sticks` and `douse` go as buttons |
| Lamp posts: set one, feed it with wood, put it out | Setting: plan, by whoever is free. Feeding: alone, oil or wood | Plan, a piece called "Lamp". Putting one out goes; take it down instead |
| **River** | | |
| Fell the tall tree across the narrows | Only who is told | Hold on that tree: "Fell it across" |
| Drag a trunk to the water, roll it off again | Only who is told | Hold on the trunk |
| Begin a raft or a bridge | Only who is told. Others carry on alone, as now | Hold on the landing: "Tie a raft". On the narrows: "Build a bridge", grey for want of a builder at level 10 |
| Ride the raft, row the boat | Only who is told | Hold on the raft or the boat: "Ride over". The next tap or step says where to. No way that people look for knows a raft (`river` moves them), and it stays so: a tap on the other bank means wading or a dry way. Whoever has an order is not kept waiting for two hours on the other side (`river/rules.ts:255`, `:266`), and nobody with an order is taken along by chance (`goers`, `:105-114`). The raft they came by is their way back, and nobody else takes it over until they are home: on a day of high water nobody could wade |
| Cut withies, `river/withies` | A step of the raft | Nothing to press |
| Lay down what is in the arms before wading, `river/lay-down` | A step before wading, when it is more than one load | Nothing to press |
| Stow goods in the boat | A part of bringing something over | |
| Wade | Whoever is told, with one load. In daily routine only where somebody has crossed, as now | A tap on the other bank. The strip says "gets wet" |
| **People** | | |
| Ask somebody who waits to be found, and give them what they want | Only who is told | Hold on them: "Talk to them". Then "Bring what they want": fetches it, or gathers it, and gives it |
| Tell a child whom to go with | Nobody. Children go with a parent | **Goes.** `family/with` was three taps for something nobody missed |
| Carry somebody home who is down, feed them | Alone, whoever is free is nearest. Told as well, by anybody | Hold on whoever lies there: "Bring them home" |
| The waking draught | Nobody. **Goes** with the skills | |
| Take somebody along, send them home, go with another leader | Who is told, as many as their level gives | Hold on the other person: "Take Ash along" or "Go along with Ash". Card: "On their own again" |
| Take many along, `lead/raise` | A leader who is told | The strip of a leader: "Take more along" |
| Say that somebody may lead, `lead/yes`, `not-yet`, `no-more` | The player | With the skills it is a profession, set on the card, for the charismatic only; anybody leads up to five without it. Until they are in, the question stays as it is |
| Say what somebody becomes | The player | Card. Below level 5 it is a wish, from then on it counts. `jobs/aim` stops asking for somebody steered, which it still does on the skills branch |
| **What takes a profession** | | Levels as in the skills |
| Bow, boat | Told: a hunter from level 5 on, a fisher from level 5 on. Anybody may use them | "Make" in the strip: "Bow". Boat: hold on the water's edge |
| Net | A fisher at level 10, told | Hold on the water's edge |
| Well, long house | A builder at level 10, from a mark | Plan. Grey without one |
| Make a rough thing sound | Alone, builders | |
| **Homes and town** | | |
| Mark, take a mark away, take something down | The player; whoever is free does the work | Plan, where basket and cart are now pieces of the row as well. `homes/mark`, `clear` and `take-away` go as buttons |
| Name a town | The player | The sign, as now |
| Live in another town | Who is told, with all who go with them | Hold on that town's sign: "Live here" |
| "Keep this much here" | The player | The town's card, as now |
| Put up a yard | Nobody | **Goes.** `work/yard` was made to have something to press |
| **The foundation** | | |
| `world/be`, `world/walk`, `world/stop` | Nobody | **Go** |
| `world/go`, `world/act` | Who is told | A step of `lead/order` |
| `world/look` | The page | One entry for each land that comes into view |

## Every rule that asks who is steered

What each asks after this. Outside the page there are 255 lines. By what is left when nobody is steered: 74 only leave the steered one out ("not whoever is steered"), so the condition is struck and nothing else changes; 38 are rules that would go dead; 31 are acts nobody could do any more, or people who would be worse off; the other 112 are imports, comments, senders and other uses of the word. The 74 are struck without a row of their own. The rest that need an answer are here:

| Where | Asks today | Asks then |
| --- | --- | --- |
| `core.ts:20-28` `near` | Lands with somebody steered, and `looks` | `looks` alone |
| `night/rules.ts:389` and `homes/rules.ts:123` | Who is told that the cold took health | Anybody: it is harm |
| `core.ts:539`, `551`, `609-612`, `620`, `645`, `794`, `799`, `837-851` | Whose plan may be changed, who is steered next when one dies, letting go, the entries of the hand | All struck. An `ask` carries `who` |
| `boar/rules.ts:82` | He minds the steered, and whoever is at an act of `boar` | Whoever is at an act of `boar`, or was told to a spot on his ground |
| `boar/rules.ts:77`, `wolves/rules.ts:344-347`, `lead/rules.ts:411` | Only people led by somebody steered fight along | People whose leader was told to fight |
| `boar/rules.ts:114`, `125`; `deer/rules.ts:153`, `202`; `wolves/rules.ts:256`, `267`, `321`, `334`; `night/rules.ts:389`, `402`, `403`; `traits/rules.ts:115`; `hands/tools.ts:27` | News is weight 2 for the steered and 1 for all others, and 1 is never shown | Harm to anybody: 2. What an order came to: 2. All else: 1, on the card of the person |
| `boar/rules.ts:203`, `deer/rules.ts:161` | Says it when the steered one sees the boar or a deer for the first time. This is what sets the line off, and not a weight | When anybody of theirs in the land that is looked at does |
| `homes/rules.ts:356`, `358`; `life/rules.ts:153` | Warns when the steered one's water or food runs low | One line for each town, not one for each person |
| `homes/rules.ts:138` | How the steered one slept | On the card of the person |
| `hands/rules.ts:230-234`, `night/rules.ts:146` | A fire lit or fed by the steered stays | A fire that was told or marked stays (`data: 1` on the act). Feeding changes nothing |
| `hands/rules.ts:173`, `260`; `homes/rules.ts:273`; `night/rules.ts:158`; `family/rules.ts:239`; `boar/rules.ts:358`; `deer/rules.ts:188`; `jobs/rules.ts:265-269` | `me`, the steered one of whoever sends the entry | `e.who`, the person the order speaks of |
| `jobs/rules.ts:274` | The sender steers somebody of that town | Struck: the player may say it of anybody |
| `river/rules.ts:130` | The crossing counts for the steered or a squad | It counts for anybody of theirs who gets over by such a way |
| `river/rules.ts:105` `goers` | The steered are never taken over by somebody else's ride | Nobody with a `Stand` of their own is |
| `river/rules.ts:169` | Wading is looked at for the steered, always | For everybody with a `go`, as it is for the rest |
| `homes/rules.ts:58`, `hands/rules.ts:302-307` | Until the two have met, whoever is not steered stays in their own half | Whoever has no order stays in their own half |
| `homes/rules.ts:97-106`, `415`; `life/rules.ts:209`, `214`; `river/rules.ts:291`; `boar/rules.ts:351` | Goals and meals by the steered one | Goals by the camp. Meals at the hour for everybody |
| `homes/plan.ts:83` | Whose town a mark in empty land is | The nearest town within 22 cells, else the first |
| `life/rules.ts:107` | A squad with a steered leader who is awake is not called to help | Struck: a rescue goes before an order |
| `lead/rules.ts:248-316`, `423-427`, `517-521` (`doing`, `leftOff`, `beside`, `workOf`, `read`) | What a steered leader does with their own hands, and what the others copy from it | **Deleted.** An order is given, never read off |
| `lead/rules.ts:534` `keepsUp` | The leader is steered and up, or `night` is 1 | `night` is 1, which only a step that needs the dark sets, and no button |
| `night/rules.ts:326`, `331` | Nobody with a plan of `lead` or in a squad is called in before dark | Stays: `lead` calls in whoever has an order, one or many, by its own reckoning (`dusk`). The one place where this could go wrong is somebody with an order and a plan of another part, so both ask for a `Stand` and not for the plan |
| `night/rules.ts:287` | Sticks for a fire only where the town lacks beds, and never for whoever has a plan of `lead` or is in a squad | Stays: `lead` gives sticks and fire to whoever has an order and cannot get to a bed |
| `work/claims.ts:20-60`, `work/slice.ts:7` | What a steered one carries promises nothing | Struck |
| `page/*`, 35 lines | `me()` | Whoever is picked, which is the page's own business and never in the world |
