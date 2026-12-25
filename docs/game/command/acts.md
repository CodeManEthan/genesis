# What was only ever done by hand

Part of [the design of telling people what to do](README.md). The code is that of `9912cee`; line numbers are of that commit.

`Person.by` and `steered` stand on 290 lines in 42 files. 19 are imports, 38 comments, 51 another `by`, 15 only the sender of an entry. **167 lines ask whether somebody is steered.** All of them go, or ask something else. The two tables below leave none of the acts out.

**How it is told**, in the third column:

- **Hold** is the choice that opens over a thing or a place, for whoever is picked. The same choices stand in the card after a plain tap. It is one step of `lead/order`.
- **Card** is a button on the card of the person.
- **Plan** is build mode: nobody has to be picked, and whoever is free does the work.
- **Alone** means that people do it unasked, as they do now.

## Every act

| Act | Who does it after this | How it is told |
| --- | --- | --- |
| **Hands** | | |
| Pick berries, break sticks, pick up a stone, fell a tree | Anybody, alone and told | Hold on the bush, stone or tree. They go on with it around that spot |
| Make an axe or a spear | Anybody, alone, when work needs one. An order that needs one makes it first | Nothing to press. The button of the tree says "makes an axe first" |
| Pick up a heap, bring it home | Alone when it is the town's. Told for any heap | Hold on the heap: "Bring it home" |
| Put into a store, lay down, put a tool in, take one out, pour water, stack at a mark | Alone. Each is a part of some other job, and no order of its own | **Goes as a button.** `hands/lift`, `put`, `lay`, `tool-put`, `take-up`, `homes/pour`, `homes/stack` stay as steps |
| Bring something to a mark or a store that lacks it | Alone. Told, they fetch it wherever it is nearest | Hold on the mark: "Build this". On the store: "Bring food", "Bring wood" |
| Light a fire that stays | Whoever is told, or whoever builds the mark | Hold on open ground: "Light a fire". Or the plan |
| Feed a fire, light it again | Alone. A fire that was asked for stays one that stays, whoever feeds it | Hold on the fire: "Feed it" |
| Put a fire out, take it away | Whoever is free | Plan: take down. `night/out` goes |
| Cook a load | Alone, when there is raw meat and a fire burns. Told as well | Hold on the fire: "Cook the meat". They fetch the raw meat first |
| Plant a tree | Whoever is told | Hold on open ground: "Plant a tree", when somebody of theirs has a seed |
| Clear the gap | Whoever is told | Hold on the gap: "Clear a way" |
| Make a sack, a backpack, a yoke | Alone, before a long haul, as `work` has it, and before an order to bring more than two armfuls | Nothing to press |
| Take a cart, leave it | Alone for a haul. Told as well | Hold on the cart: "Take it along". The next tap says where to |
| Rest, nap, sleep by choice of place | Alone. They know when they are tired | Hold on a bed, a shelter or a fire: "Sleep here" from two hours before dark, or when they are hurt or worn |
| Eat, drink | Alone, always. There was never a button for eating | None. `homes/drink` goes as a button |
| **Deer** | | |
| Sneak up, aim, throw, shoot | Hunters alone. Told, anybody grown | Hold on the deer: "Hunt it". One order: spear or bow first, then sneak, follow, throw, and again if it missed. `hunts` in `deer` does this today for people nobody steers. `deer/sneak` goes as an entry |
| **Boar** | | |
| Fight him with a spear | Only who is told | Hold on the boar: "Fight him", with the price in hearts. The whole fight is one act, see danger in the design |
| Shoot him | Only who is told, with a bow | The same button says "Shoot him" |
| Feed him, pick behind his back, cut withies there | Only who is told | Hold on the boar: "Feed him from the grass". On a bush of his: "Pick here", with the price |
| The first piece of his fence | Only who is told. The others go on with it alone, as now | Hold on the boar or his ground: "Fence him in". The whole fence is one order |
| Fill a hole he dug | Alone | |
| Drive him off with a torch | Part of the fight. Whoever has one uses it at two hits | |
| Wear the hide, the pelt, the coat | Whoever brought it down, else whoever goes out most by night | Nothing to press. `boar/wear` and `wolves/wear` go as buttons |
| **Wolves** | | |
| The first watch fire at the edge of their wood | Only who is told. The other two, and feeding all three, go on alone as now | Hold on the wood's edge: "Light the edge" |
| Smoke out the den, hunt them | Only a leader who is told, with enough people along | Hold on the den. Grey says "Needs two people" or "Needs three with spears" |
| Close the den by night | Only who is told | Hold on the den: "Shut it in". They wait nearby in the light until it is dark enough |
| **Night** | | |
| Tie a torch, put it out | Alone, before walking in the dark | Nothing to press. `night/torch`, `sticks` and `douse` go as buttons |
| Lamp posts: set one, feed it with wood, put it out | Setting: plan, by whoever is free. Feeding: alone, oil or wood | Plan, a piece called "Lamp". Putting one out goes; take it down instead |
| **River** | | |
| Fell the tall tree across the narrows | Only who is told | Hold on that tree: "Fell it across" |
| Drag a trunk to the water, roll it off again | Only who is told | Hold on the trunk |
| Begin a raft or a bridge | Only who is told. Others carry on alone, as now | Hold on the landing: "Tie a raft". On the narrows: "Build a bridge", grey for want of a master |
| Ride the raft, row the boat | Whoever is told to a place that is quickest reached so | Nothing to press: a tap on the other bank. A raft was no way for walking; now it is one for whoever was told, never for daily routine |
| Stow goods in the boat | A part of bringing something over | |
| Wade | Whoever is told, with one load. In daily routine only where somebody has crossed, as now | A tap on the other bank. The flag shows a drop of water: they get wet |
| **People** | | |
| Ask somebody who waits to be found, and give them what they want | Only who is told | Hold on them: "Talk to them". Then "Bring what they want": fetches it, or gathers it, and gives it |
| Tell a child whom to go with | Nobody. Children go with a parent | **Goes.** `family/with` was three taps for something nobody missed |
| Carry somebody home who is down, feed them | Alone, whoever is free is nearest. Told as well, by anybody | Hold on whoever lies there: "Bring them home" |
| The waking draught | A master alone, when somebody is down and they have the food | Nothing to press |
| Take somebody along, send them home, go with another leader | Who is told | Hold on the other person while the leader is picked: "Come along with …". Card: "On their own again" |
| Say what somebody becomes | The player | Card. `jobs/aim` no longer asks for somebody steered |
| **What only a master makes** | | |
| Bow, net, boat | A master, told | Card of the master: "Make a bow". Net and boat: hold on the water's edge |
| Well, long house | A master, from a mark | Plan. Grey without one |
| Make a rough thing sound | Alone, builders | |
| **Homes and town** | | |
| Mark, take a mark away, take something down | The player; whoever is free does the work | Plan. `homes/mark`, `clear` and `take-away` go as buttons |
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
| `core.ts:539`, `551`, `609-612`, `620`, `645`, `794`, `799`, `837-851` | Whose plan may be changed, who is steered next when one dies, letting go, the entries of the hand | All struck. An `ask` carries `who` |
| `boar/rules.ts:82` | He minds the steered, and whoever is at an act of `boar` | Whoever is at an act of `boar`, or was told to a spot on his ground |
| `boar/rules.ts:77`, `wolves/rules.ts:344-347`, `lead/rules.ts:411` | Only people led by somebody steered fight along | People whose leader was told to fight |
| `boar/rules.ts:114`, `125`, `203`; `deer/rules.ts:153`, `161`, `202`; `wolves/rules.ts:256`, `267`, `321`, `334`; `night/rules.ts:389`, `402`, `403`; `homes/rules.ts:138`, `356`, `358`; `life/rules.ts:153`; `traits/rules.ts:115`; `hands/tools.ts:27` | News is weight 2 for the steered and 1 for all others, and 1 is never shown | Harm to anybody: 2. What an order came to: 2. All else: 1, on the card of the person |
| `hands/rules.ts:230-234`, `night/rules.ts:146` | A fire lit or fed by the steered stays | A fire that was told or marked stays (`data: 1` on the act). Feeding changes nothing |
| `hands/rules.ts:173`, `260`; `homes/rules.ts:273`; `night/rules.ts:158`; `family/rules.ts:239`; `boar/rules.ts:358`; `deer/rules.ts:188`; `jobs/rules.ts:265-269` | `me`, the steered one of whoever sends the entry | `e.who`, the person the order speaks of |
| `jobs/rules.ts:274` | The sender steers somebody of that town | Struck: the player may say it of anybody |
| `river/rules.ts:130` | The crossing counts for the steered or a squad | It counts for anybody of theirs who gets over by such a way |
| `river/rules.ts:169` | Wading is looked at for the steered, always | For everybody with a `go`, as it is for the rest |
| `homes/rules.ts:58`, `hands/rules.ts:302-307` | Until the two have met, whoever is not steered stays in their own half | Whoever has no order stays in their own half |
| `homes/rules.ts:97-106`, `415`; `life/rules.ts:209`, `214`; `river/rules.ts:291`; `boar/rules.ts:351` | Goals and meals by the steered one | Goals by the camp. Meals at the hour for everybody |
| `homes/plan.ts:83` | Whose town a mark in empty land is | The nearest town within 22 cells, else the first |
| `life/rules.ts:107` | A squad with a steered leader who is awake is not called to help | Struck: a rescue goes before an order |
| `lead/rules.ts:248-316`, `423-427`, `517-521` (`doing`, `leftOff`, `beside`, `workOf`, `read`) | What a steered leader does with their own hands, and what the others copy from it | **Deleted.** An order is given, never read off |
| `lead/rules.ts:534` `keepsUp` | The leader is steered and up, or `night` is 1 | `night` is 1 |
| `night/rules.ts:326`, `331` | Nobody with a plan of `lead` is called in before dark | Struck: they are called in like everybody, unless `night` is 1 |
| `work/claims.ts:20-60`, `work/slice.ts:7` | What a steered one carries promises nothing | Struck |
| `page/*`, 35 lines | `me()` | Whoever is picked, which is the page's own business and never in the world |
