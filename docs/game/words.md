# Words

What a button says and what every line of the game says, in one place, so that the same thing is called the same everywhere.
`node scripts/game/words.mjs` checks it, as part of `tidy`; with `--write` it writes the last column of the tables again and adds the rows that are missing.

## Rules

- **A button is two or three words** that a twelve-year-old knows at a glance: "Cut down tree", "Pull the cart", "Make a sack". Four words and 22 letters are the most, also with the longest name or thing in it.
- **The price stands small below it**, in as few words: what it takes, what it costs, what is let go of. It is a line of its own under the same key with a plus: `lie-out` and `lie-out+`. It gets the same values. What it costs in goods is put there by the page (`Offer.cost`), so the line does not say it again. Every price is there before the choice is made.
- **Below a button there are two lines at most**, of about twelve letters each, with the price in goods before them. What needs more is said on the card, or, for why something cannot be done, under the same key with two pluses: a press on the gray button says it.
- **No old words and no words of a craft.** `scripts/game/words.mjs` has the list. A word that has to be explained is the wrong word.
- **Two buttons that can be there together never read the same**, and are told apart by their few words alone: "Put wood in store", "Put wood on fire".
- **Why something cannot be done is a few words**, without a full stop: "Hands full", "Needs 4 wood, 1 here".
- **News, and what somebody is doing**, are short plain sentences. What a line says is true, always.
- **Nobody is called "you"**, nobody is the main one, and no line says how long food or anybody will last.
- **A price and its button name a thing alike**: "1 berry" below "Give 1 berry", never "1 food".
- **A key never changes** when its line does. Checks look for keys and not for words.

## Names

One name for each thing, here and on the screen. On the left is what the code calls it.

| Goods | Shown | Why |
| --- | --- | --- |
| `wood` | wood | |
| `food` | berries | One piece is "1 berry". "Food" is said of everything that can be eaten, and never of one good |
| `withies` | sticks | One word, wherever they come from: a bush in the woods, the river bank, the boar's bushes |
| `stone` | stone | |
| `peat` | peat | There is no plainer word for it, and its picture is beside it |
| `oil` | oil | |
| `iron` | iron | |
| `hide` | leather | "Hide" is also what somebody does behind a tree |
| `water` | water | |
| `meat` | raw meat | It feeds nobody, so no line calls it food |
| `seed` | tree seeds | One is "1 tree seed" |
| `roast` | cooked meat | |
| `fish` | fish | Eaten as it is |
| `gold` | gold | |

| Things and tools | Shown |
| --- | --- |
| `pack`, `sack` | backpack, sack |
| `yoke` | water pole |
| `pelt` (worn), `hide` (worn) | fur, leather |
| `line`, `mallet` | fishing line, hammer |
| `hands/heap`, `river/stack` | pile, pile of logs |
| `river/trunk` | log over the river |
| `boar/hurdle` | piece of fence |
| `wolves/post`, `night/post` | fire basket, lamp post |
| `wolves/den`, `wolves/great` | wolf den, big tree |
| `jobs/snare`, `jobs/run` | traps, animal tracks |
| `jobs/net` | big net |
| `work/road` | big road, only in older games |
| `homes/site` | house being built |

The map of the whole valley writes no name for a place. It names people, towns by the name on their sign, and "The camp" where there is no sign. A tap on a place still goes there. In lines and on cards the places are called:

| Places | In a line |
| --- | --- |
| `landing`, `over` | the river bank, the far river bank |
| `narrows` | the narrow river |
| `shallows` | the shallow water |
| `thicket` | the berry bushes |
| `den` | the far woods |
| `crag` | the rocks |
| `bog` | the swamp |
| `water`, `tower`, `meadow`, `camp` | the black water, the old tower, the far meadow, the camp |

| Professions and skills | Shown |
| --- | --- |
| `forager` | farmer, and the skill is farming |
| `hunter`, `fisher`, `builder`, `leader` | the same, and hunting, fishing, building, leading |
| `aim` | profession, from level 5 on |
| levels | "level 1" to "level 10". Whoever has the profession and level 10 is a master |
| what the town has somebody do for now | nothing: the screen never says it |

| How something is | Said |
| --- | --- |
| `worn` | tired |
| `rough`, `sound` | rough, well built; to mend it is to fix it |
| `dazed` | dizzy |
| a charge of the boar | he runs at them |

The three traits keep their names, Adventurous, Hardy and Charismatic: they are the names of three gifts, and each stands with its level and plain words for what it does.

## The lines

### life

| Key | What it is | Before | Now |
| --- | --- | --- | --- |
| `life/meet` | line | Get the two together. | Bring {a} and {b} together. {b} is {side}. |
| `life/met` | line | {a} and {b} have met. | {a} and {b} have met. |
| `life/carry` | button | Carry {name} to a bed or a fire | Carry {name} to bed |
| `life/carry-fire` | button |  | Carry {name} to fire |
| `life/carry-fire+` | below |  | No bed in reach |
| `life/carried` | line | Carried {name} home. | Carried {name} home. |
| `life/fetching` | line | Going to fetch {name} | Going to get {name} |
| `life/feeding` | line | Taking food to {name} | Bringing food to {name} |
| `life/nowhere` | why not | There is no bed and no burning fire to carry them to. | Needs a bed or a fire |
| `life/pulling` | why not | Let go of the shaft first. | Let go of cart first |
| `life/down` | line | {name} is down and cannot walk. | {name} cannot walk any more. |
| `life/mended` | line | {name} is on their feet again. | {name} can walk again. |
| `life/hungry` | line | {name} has had nothing to eat. | {name} has had nothing to eat. |
| `life/without` | line |  | No meal was left for {name} this morning. |
| `life/without-two` | line |  | No meal was left for {a} and {b} this morning. |
| `life/without-all` | line |  | No meal was left for {name} and others this morning. |
| `life/starved` | line | Went without food for too long. | Had no food for too long. |
| `life/lay-out` | line | Lay out all night, away from any bed or fire. | Nobody brought them to a bed or a fire all night. |
| `life/died` | line | {name} has died. | {name} has died. |
| `life/came` | line | {name} has come to live in {town}. | {name} has come to live in {town}. |

### hands

| Key | What it is | Before | Now |
| --- | --- | --- | --- |
| `hands/idle` | line | Nothing to do just now | Nothing to do right now |
| `hands/tap` | line | On the way | On the way |
| `hands/fell` | button | Fell the tree | Cut down tree |
| `hands/forage` | button | Pick berries | Pick berries |
| `hands/break` | button |  | Break off sticks |
| `hands/stone` | button |  | Pick up a stone |
| `hands/fire` | button | Light a fire | Light a fire |
| `hands/relight` | button | Put wood on the fire | Light it again |
| `hands/stoke` | line |  | Keep fire going |
| `hands/fire-away` | button |  | Take the fire away |
| `hands/cook` | line |  | Cook the raw meat |
| `hands/plant` | button |  | Plant a tree |
| `hands/plant+` | below |  | It grows slowly |
| `hands/axe` | button |  | Make an axe |
| `hands/clear` | button | Clear a way for a cart | Clear a path |
| `hands/clear+` | below |  | Lets a cart through |
| `hands/spear` | button | Cut a spear | Make a spear |
| `hands/pickaxe` | button |  | Stone pickaxe |
| `hands/pickaxe+` | below |  | Breaks iron |
| `hands/mallet` | button |  | Stone hammer |
| `hands/mallet+` | below |  | Builds quicker |
| `hands/sack` | button | Plait a sack from long grass | Make a sack |
| `hands/sack+` | below |  | Out of long grass |
| `hands/pack` | button | Sew a backpack | Make a backpack |
| `hands/pack-yoke` | button |  | Make a backpack |
| `hands/pack-yoke+` | below |  | No more water pole |
| `hands/lift` | button | Pick up {what} | Pick up {what} |
| `hands/lift-store` | button |  | Take out {what} |
| `hands/lift-store+` | below |  | {n} of {all} |
| `hands/lift-basket` | button |  | Take out {what} |
| `hands/lift-basket+` | below |  | {n} of {all} |
| `hands/lift-pile` | button |  | Take {what} from city |
| `hands/lift-pile+` | below |  | {n} of {all} |
| `hands/lift-cart` | button |  | Take {what} off cart |
| `hands/put` | button | Put {what} in | Put {what} on pile |
| `hands/put-store` | button | Put {what} in the store | Put {what} in store |
| `hands/put-forge` | line |  | Put in {what} |
| `hands/put-basket` | line |  | Put {what} in basket |
| `hands/put-cart` | button | Put {what} in the cart | Put {what} in cart |
| `hands/put-pile` | line |  | Give {what} to city |
| `hands/lay` | button | Put {what} on the ground | Put down {what} |
| `hands/tool-put` | button |  | Put away {what} |
| `hands/tool-take` | line |  | Get the {what} |
| `hands/tool-swap` | button |  | Take better {what} |
| `hands/tool-swap+` | below |  | The old one stays here |
| `hands/hitch` | button | Take the shaft | Pull the cart |
| `hands/unhitch` | button | Let go of the shaft | Let go of cart |
| `hands/rest` | button | Lie down here | Sleep here |
| `hands/rest-out` | button | Lie down on the bare ground | Sleep on the ground |
| `hands/take-up` | button | Take the {what} | Take the {what} |
| `hands/sack-out` | button | Plait a sack, the torch goes out | Make a sack |
| `hands/sack-out+` | below |  | The torch goes out |
| `hands/take-up-out` | button | Take the {what}, the torch goes out | Take the {what} |
| `hands/take-up-out+` | below |  | The torch goes out |
| `hands/forage-his` | button |  | Pick berries |
| `hands/forage-his+` | below |  | Boar: {n} health risk |
| `hands/fell-his` | button |  | Cut down tree |
| `hands/fell-his+` | below |  | Boar: {n} health risk |
| `hands/break-his` | button |  | Break off sticks |
| `hands/break-his+` | below |  | Boar: {n} health risk |
| `hands/broke` | line |  | The {what} of {name} broke. |
| `hands/full` | why not |  | Hands full |
| `hands/needs` | why not |  | Needs {n} {what} |
| `hands/needs-withies++` | longer why not |  | Needs {n} {what}. They come off any bush, there are many in the woods. |
| `hands/in-arms` | why not |  | Pick up {what} first |
| `hands/no-grass` | why not |  | Needs long grass |
| `hands/let-go` | why not |  | Let go of cart first |
| `hands/needs-spear` | why not | It takes a spear. | Needs a spear or bow |
| `hands/needs-axe` | why not |  | Needs an axe |
| `hands/needs-pickaxe` | why not |  | Needs a pickaxe |
| `hands/needs-fire` | line |  | Needs a burning fire |
| `hands/no-way` | why not | There is no way there with this much to carry. | Too much to carry |
| `hands/no-room` | line |  | Not on this ground |
| `hands/site-near` | line |  | Too close to what is being built |
| `hands/fire-near` | line |  | A fire is near |
| `hands/in-the-way` | line |  | Something in the way |
| `hands/too-far` | line |  | Too far from the {what} |
| `hands/no-path` | line |  | No way there |
| `hands/home` | line | Carrying things home | Carrying things home |
| `hands/gather` | line | Out for berries | Picking berries |
| `hands/wood` | line | Getting wood | Getting wood |
| `hands/sticks` | line |  | Getting sticks |
| `hands/stones` | line |  | Getting a stone |
| `hands/arming` | line |  | Making a tool |
| `hands/fire-lit` | line |  | Lighting a fire |
| `hands/home-again` | line | Going home | Going home |
| `hands/cart` | line | Bringing the cart home | Bringing the cart home |
| `hands/tend` | line | Seeing to the fire | Looking after the fire |
| `hands/sleep` | line | Asleep | Asleep |
| `hands/up` | line | Getting up | Getting up |
| `hands/by-fire` | line | By the fire | By the fire |

### river

| Key | What it is | Before | Now |
| --- | --- | --- | --- |
| `river/way-over` | line | The river cuts the valley in two. Find a way over that carries more than one load. | The river cuts the valley in two. Drop the big tree over it, or build a raft. |
| `river/way-log` | line |  | The river cuts the valley in two. Bring four wood to its narrow place and pull a log over. |
| `river/way-raft` | line |  | The river cuts the valley in two. Build a raft at its bank. |
| `river/trunk-lies` | line | A trunk lies over the river. Walk across it. | A log lies over the river. Walk across it. |
| `river/raft-lies` | line | A raft lies at the landing. Ride it over. | A raft is ready at the river bank. Ride it over. |
| `river/boat-lies` | line |  | There is a boat by the water. Row it over. |
| `river/bridge-stands` | line | A bridge stands over the river. Walk across it. | There is a bridge over the river. Walk across it. |
| `river/one-load` | line | Through the pale water one load is safe. The river takes the rest. | In the pale water only one load is safe: one wood, two stones or four sticks. The river takes the rest. |
| `river/high` | line |  | The river is high and brown. Nobody can walk through it. It goes down the next morning. |
| `river/rises` | line |  | The river is rising. In the morning nobody can walk through it. |
| `river/lay` | button | Fell it across, for feet but no cart | Drop tree over river |
| `river/lay+` | below |  | No carts on it |
| `river/drag` | button | Drag a trunk across, for feet but no cart | Pull log over river |
| `river/drag+` | below |  | No carts on it |
| `river/roll` | button | Roll the trunk away, and nobody gets over by it | Roll the log away |
| `river/roll+` | below |  | Then no way over |
| `river/withies` | button | Cut withies to tie a raft with | Cut sticks |
| `river/withies+` | below |  | For tying a raft |
| `river/lay-down` | button | Lay down all but one load | Put down extra loads |
| `river/lay-down+` | below |  | River: one load is safe |
| `river/tie` | button | Tie a raft, seven hours alone | Build a raft |
| `river/tie+` | below |  | Seven hours alone |
| `river/tie-rough` | button |  | Build a raft |
| `river/tie-rough+` | below |  | Ten hours alone |
| `river/ride` | button | Ride the raft over, three at most | Ride the raft |
| `river/ride+` | below |  | Three at most |
| `river/ride-rough` | button | Ride the raft over, two at most | Ride the raft |
| `river/ride-rough+` | below |  | Two at most |
| `river/bridge` | button | Build a bridge, twenty hours alone | Build a bridge |
| `river/bridge+` | below |  | Twenty hours alone |
| `river/wrong-side` | why not | It falls away from whoever fells it: go round to the side away from the water. | Stand on its other side |
| `river/four-at-it` | why not | Four are at it already. | Enough people here |
| `river/needs-stone` | why not | Stone by the narrows: {has} of {need}. | {has} of {need} stone here |
| `river/needs-master` | why not | It takes a master builder. | For master builders |
| `river/needs-master++` | longer why not |  | Needs a builder at level 10 |
| `river/on-it` | why not | Somebody is on it. | Somebody is on it |
| `river/tying` | line | Tying the raft | Building the raft |
| `river/building` | line | Building the bridge | Building the bridge |
| `river/landed` | line | Just over the river | Just over the river |
| `river/too-high-now` | line | Back from the high water | Back from the high water |
| `river/crossed` | line | {name} is over the river, by a way that carries more than one load. | {name} is over the river. Loads can be brought over there now. |
| `river/raft-ready` | line | A raft lies ready at the landing. | A raft is ready at the river bank. |
| `river/way-stands` | line | A way over the river stands. | There is a way over the river now. |
| `river/rising` | line | The river is rising. In the morning nobody can wade. | The river is rising. In the morning nobody can walk through it. |

### night

| Key | What it is | Before | Now |
| --- | --- | --- | --- |
| `night/sticks` | button | Tie a light from sticks | Make a stick torch |
| `night/sticks+` | below |  | Needs no wood |
| `night/sticks-lay` | button | Tie a light, lay down the {what} | Make a stick torch |
| `night/sticks-lay+` | below |  | Puts down {what} |
| `night/sticks-lay-load` | button | Tie a light, lay down sack and load | Make a stick torch |
| `night/sticks-lay-load+` | below |  | Puts down sack, load |
| `night/torch` | button | Light a torch | Light a torch |
| `night/torch-until` | button | Light a torch until morning | Light a torch |
| `night/torch-until+` | below |  | Burns until morning |
| `night/torch-lay` | button | Light a torch, lay down the {what} | Light a torch |
| `night/torch-lay+` | below |  | Puts down {what} |
| `night/douse` | button | Put the torch out | Put out torch |
| `night/feed` | button | Feed the fire from what lies here | Feed the fire |
| `night/feed-peat` | button | Put peat on the fire | Put peat on fire |
| `night/out` | button | Put the fire out | Put out fire |
| `night/out-post` | button | Put the lamp out | Put out lamp |
| `night/post` | button | Set a lamp post and light it | Set up a lamp |
| `night/post-oil` | button | Set a lamp post, light it with oil | Set up oil lamp |
| `night/fill` | button | Put wood in the lamp | Put wood in lamp |
| `night/fill-oil` | button | Fill the lamp with oil | Put oil in lamp |
| `night/post-near` | line |  | A lamp is near |
| `night/no-wood` | why not | There is no wood here for it. | No wood here |
| `night/home` | line | Going to the light | Going to the light |
| `night/dry` | line | Drying by the fire | Drying by the fire |
| `night/camp` | line | Making a fire for the night | Making a fire for the night |
| `night/sticks-in` | line |  | Breaking sticks for the night |
| `night/by-fire` | line | Asleep by the fire | Asleep by the fire |
| `night/wait` | line | Staying by their light | Staying by their light |
| `night/watch` | line | Sitting up with the fire | Sitting up with the fire |
| `night/tend` | line | Seeing to the fire | Looking after the fire |
| `night/filling` | line | Filling a lamp | Filling a lamp |
| `night/cold` | line | Was wet through in the cold of the night. | Was wet in the cold of the night. |
| `night/chilled` | line | {name} is wet and cold. A fire dries and warms. | {name} is wet and cold. A fire dries and warms. |
| `night/burnt-out` | line | {name}’s torch has burnt down. | {name}’s torch has burnt down. |
| `night/laid-out` | line | {name}’s torch went out as it was laid down. | {name} put the torch down, and it went out. |
| `night/stirred` | line | {name} woke and put wood on the fire. | {name} woke up and fed the fire. |

### homes

| Key | What it is | Before | Now |
| --- | --- | --- | --- |
| `homes/mark-shelter` | button |  | Little shelter |
| `homes/mark-shelter+` | below |  | Two can sleep in it |
| `homes/mark-basket` | button |  | Basket |
| `homes/mark-basket+` | below |  | A small store |
| `homes/mark-store` | button |  | Wooden store |
| `homes/mark-store+` | below |  | As big as eight baskets |
| `homes/mark-barrel` | button |  | Water barrel |
| `homes/mark-barrel+` | below |  | Holds water for twenty |
| `homes/mark-sign` | button |  | Town sign |
| `homes/mark-sign+` | below |  | Names this place |
| `homes/mark-forge` | button |  | Forge |
| `homes/mark-forge+` | below |  | A blacksmith works at it |
| `homes/mark-house` | button |  | House |
| `homes/mark-house+` | below |  | Three beds |
| `homes/mark-house-rough` | button |  | House |
| `homes/mark-house-rough+` | below |  | Only two beds |
| `homes/mark-cart` | button |  | Cart |
| `homes/mark-cart+` | below |  | Holds twelve armfuls |
| `homes/mark-cart-rough` | button |  | Cart |
| `homes/mark-cart-rough+` | below |  | Holds eight armfuls |
| `homes/build-shelter` | line |  | Build the shelter |
| `homes/build-basket` | line |  | Weave the basket |
| `homes/build-store` | line |  | Build the store |
| `homes/build-barrel` | line |  | Build the barrel |
| `homes/build-sign` | line |  | Put up the sign |
| `homes/build-house` | line |  | Build the house |
| `homes/build-cart` | line |  | Build the cart |
| `homes/build-fire` | line |  | Build the campfire |
| `homes/build-road` | line |  | Build the road |
| `homes/build-stone` | line |  | Lay the stones |
| `homes/build-fence` | line |  | Build the fence |
| `homes/build-forge` | line |  | Build the forge |
| `homes/down-shelter` | line |  | Take shelter down |
| `homes/down-basket` | line |  | Take basket down |
| `homes/down-store` | line |  | Take store down |
| `homes/down-barrel` | line |  | Take barrel down |
| `homes/down-sign` | line |  | Take sign down |
| `homes/down-house` | line |  | Take house down |
| `homes/down-fire` | line |  | Take campfire down |
| `homes/down-road` | line |  | Take road up |
| `homes/down-stone` | line |  | Take stones up |
| `homes/down-fence` | line |  | Take fence down |
| `homes/down-forge` | line |  | Take forge down |
| `homes/keep` | line |  | Let it stand |
| `homes/trees-first` | line |  | Cut the trees first |
| `homes/draw` | button | Draw water | Get water |
| `homes/drink` | button |  | Drink |
| `homes/drink+` | below |  | Lasts until morning |
| `homes/clear` | button | Take the stakes out | Take the mark away |
| `homes/stack` | button | Stack the wood here | Add {what} |
| `homes/pour` | button | Pour the water in | Put water in barrel |
| `homes/away-basket` | button |  | Take basket away |
| `homes/away-basket+` | below |  | What is in it stays here |
| `homes/away-shelter` | line |  | Take shelter away |
| `homes/away-sign` | line |  | Take sign away |
| `homes/away-barrel` | line |  | Take barrel away |
| `homes/away-forge` | button |  | Take forge away |
| `homes/away-forge+` | below |  | What is in it stays here |
| `homes/live` | button |  | Live here |
| `homes/move-to` | line |  | Move to {town} |
| `homes/move-to-camp` | line |  | Move to the camp |
| `homes/move-last` | button |  | Move to {town} |
| `homes/move-last+` | below |  | Nobody is left here then |
| `homes/move-last-camp` | button |  | Move to the camp |
| `homes/move-last-camp+` | below |  | Nobody is left here then |
| `homes/move-down` | line |  | Cannot walk now |
| `homes/move-group` | line |  | Is out with a group |
| `homes/move-no-way` | line |  | No dry way there |
| `homes/moving` | line |  | Moving to {town} |
| `homes/moving-camp` | line |  | Moving to the camp |
| `homes/move-morning` | line |  | Going there in the morning |
| `homes/moved-to` | line |  | {name} lives in {town} now. |
| `homes/live+` | below |  | With whoever follows |
| `homes/lie` | button | Lie down in the house | Sleep in the house |
| `homes/lie-shelter` | line |  | Sleep in the shelter |
| `homes/lie-fire` | button | Lie down by the fire | Sleep by the fire |
| `homes/lie-low` | button | Lie down by the fire. It may go out before morning, and then it gives no rest | Sleep by the fire |
| `homes/lie-low+` | below |  | No rest if it goes out |
| `homes/lie-low-wolves` | button |  | Sleep by the fire |
| `homes/lie-low-wolves+` | below |  | If it goes out: wolves |
| `homes/lie-out` | button | Lie down in the open. It takes {n} health and gives no rest | Sleep outside |
| `homes/lie-out+` | below |  | {n} health, no rest |
| `homes/lie-out-wolves` | button |  | Sleep outside |
| `homes/lie-out-wolves+` | below |  | {n} health, wolves near |
| `homes/lie-bare` | button | Lie down in the open. It gives no rest | Sleep outside |
| `homes/lie-bare+` | below |  | No rest |
| `homes/lie-late` | button | Lie down. Too little of the night is left for it to help | Lie down |
| `homes/lie-late+` | below |  | Too late for a good rest |
| `homes/nap` | button | Sleep in the house. It takes over five hours of daylight | Sleep in the house |
| `homes/nap+` | below |  | Over five hours |
| `homes/nap-shelter` | button |  | Sleep in the shelter |
| `homes/nap-shelter+` | below |  | Over five hours |
| `homes/nap-fire` | button | Sleep by the fire. It takes over five hours of daylight | Sleep by the fire |
| `homes/nap-fire+` | below |  | Over five hours |
| `homes/to-bed` | button | Go to bed in the house | Go to bed |
| `homes/to-bed+` | below |  | In the house |
| `homes/to-shelter` | button |  | Go to shelter |
| `homes/to-shelter+` | below |  | And sleep there |
| `homes/to-fire` | button | Go and lie down by the fire | Go sleep by fire |
| `homes/growl` | line |  | Wolves too close. Go to a light first |
| `homes/name-it` | line |  | Name it |
| `homes/needs-first` | line |  | Needs {what} |
| `homes/needs-first-withies++` | longer why not |  | Needs sticks. They come off any bush, there are many in the woods. |
| `homes/elbows` | why not | No elbow room just now. | Enough people here |
| `homes/no-open` | why not | It takes open ground, a few steps each way. | Needs more open ground |
| `homes/no-trees` | why not | There are trees in the way. | Trees in the way |
| `homes/no-near` | why not | Too near what stands here already. | No room here |
| `homes/no-way` | why not | It would be in somebody’s way. | Blocks the way |
| `homes/no-boar` | line |  | Too close to the boar |
| `homes/no-water` | line |  | Water in the way |
| `homes/no-same` | line |  | Already there |
| `homes/no-dry` | line |  | No dry way there yet |
| `homes/no-path` | line |  | Nobody gets there |
| `homes/no-more` | line |  | Too much for one plan |
| `homes/taking-down` | line |  | Taking it down |
| `homes/clearing` | line |  | Cutting trees for the road |
| `homes/sleep` | line | Asleep in a house | Asleep in a house |
| `homes/sheltered` | line |  | Asleep in a shelter |
| `homes/by-fire` | line | Asleep by the fire | Asleep by the fire |
| `homes/out` | line | Asleep in the open | Asleep outside |
| `homes/rested` | line | Catching up on sleep | Catching up on sleep |
| `homes/slow-alone` | line |  | Two are quicker than one. |
| `homes/slow-tired` | line |  | Slow, because tired. |
| `homes/slow-dark` | line |  | Slow in the dark. |
| `homes/timber` | line | Carrying timber | Bringing {what} to build with |
| `homes/building` | line | Putting up the next piece of a house | Building |
| `homes/marking` | line | Going to lay out a house | Marking the place |
| `homes/drinking` | line |  | Going to drink |
| `homes/up-fire` | line |  | The campfire burns. |
| `homes/up-road` | line |  | The road is ready. |
| `homes/up-stone` | line |  | The stone road is ready. |
| `homes/up-fence` | line |  | The fence is ready. |
| `homes/up` | line | A new house stands in {town}. | A new house stands in {town}. |
| `homes/up-camp` | line |  | A new house stands in the camp. |
| `homes/up-alone` | line | A new house stands, and it is anybody’s. | A new house stands. Anybody can use it. |
| `homes/up-shelter` | line |  | The little shelter is ready. Two can sleep in it. |
| `homes/up-basket` | line |  | The basket is ready. Everybody can put things in and take them out. |
| `homes/up-store` | line |  | The wooden store is ready. |
| `homes/up-barrel` | line |  | The barrel is ready. It needs water. |
| `homes/up-cart` | line |  | The cart is ready. |
| `homes/up-forge` | line |  | The forge is ready. A blacksmith can make iron tools at it. |
| `homes/up-sign` | line |  | The sign stands. It needs a name. |
| `homes/up-sign-of` | line |  | Another sign stands in {town}. |
| `homes/named` | line |  | This place is called {town} now. |
| `homes/moved` | line |  | {name} lives here now. |
| `homes/moved-all` | line |  | {name} and the others live here now. |
| `homes/sounder` | line | The rough house in {town} is sound now. | The rough house in {town} is fixed. |
| `homes/sounder-camp` | line |  | The rough house in the camp is fixed. |
| `homes/cold-night` | line | Slept in the open. | Slept outside. |
| `homes/mended` | line | Slept well. | Slept well. |
| `homes/woke-dry` | line | There was no water last evening. {name} is worn. | There was no water last evening. {name} is tired. |
| `homes/woke-dry-all` | line | There was not enough water last evening. {name} is worn, and not alone in it. | There was not enough water last evening. {name} is tired, and others are too. |
| `homes/water-short` | line | The barrel in {town} holds water for {n} of {all}. Whoever gets none wakes worn. | The barrel in {town} has water for {n} of {all}. Whoever gets none wakes up tired. |
| `homes/water-none` | line | The barrel in {town} is dry. Whoever gets no water at dusk wakes worn. | The barrel in {town} is empty. Whoever gets no water at dusk wakes up tired. |
| `homes/water-short-camp` | line |  | The barrel has water for {n} of {all}. Whoever gets none wakes up tired. |
| `homes/water-none-camp` | line |  | The barrel is empty. Whoever gets no water at dusk wakes up tired. |
| `homes/drink-yet` | line |  | {name} has not had water today. There is some at the river. |
| `homes/woke-up` | line | No sleep to speak of. {name} is worn. | {name} hardly slept and is tired. |
| `homes/woke-cold` | line | The fire went out in the night. {name} is worn. | The fire went out in the night. {name} is tired. |
| `homes/woke-out` | line | A night on the bare ground. {name} is worn. | {name} slept on the bare ground and is tired. |
| `homes/late-food` | line |  | There is too little to eat for the morning. Pick berries before it is late. |
| `homes/late-bed` | line |  | It is late. A bed in the house is free. |
| `homes/late-roof` | line |  | It is late. The shelter is dry and warm to sleep in. |
| `homes/late-fire` | line |  | It is late. Sleep by the fire. |
| `homes/late-more` | line |  | The fire is out before morning. Get more sticks to lay beside it. |
| `homes/late-feed` | line |  | The fire is out before morning. Put the sticks down beside it, and they are burnt while everybody sleeps. |
| `homes/late-light` | line |  | It is late. Light a fire to sleep by. |
| `homes/late-sticks` | line |  | It is late. Get sticks for a fire to sleep by. |
| `homes/go-on` | line | There is timber on the stack, and the house can go on. | Go on building. What it takes lies there. |
| `homes/go-on-short` | line |  | Go on building. {n} {what} still missing. |
| `homes/from-store` | line | The house needs timber. There is wood in the store. | Bring {what} from the store to what is being built. {n} {what} still missing. |
| `homes/to-stack` | line | The house needs timber on its stack. | Bring {what} to what is being built. {n} {what} still missing. |
| `homes/to-bush` | line |  | Sticks come off any bush, like the one at the mark. {n} {what} still missing. |
| `homes/to-barrel` | line | Take the water to the barrel. | Put the water in the barrel. |

### work

| Key | What it is | Before | Now |
| --- | --- | --- | --- |
| `work/day-heap` | line | Yesterday they mostly carried in what lay about. Nothing was short this morning. | Yesterday they mostly picked up what lay around. Nothing was missing this morning. |
| `work/day-heap-short` | line | Yesterday they mostly carried in what lay about. This morning {n} of {of} {what} were missing. | Yesterday they mostly picked up what lay around. Missing this morning: {n} of {of} {what}. |
| `work/day-fell` | line | Yesterday they mostly felled trees. Nothing was short this morning. | Yesterday they mostly cut down trees. Nothing was missing this morning. |
| `work/day-fell-short` | line | Yesterday they mostly felled trees. This morning {n} of {of} {what} were missing. | Yesterday they mostly cut down trees. Missing this morning: {n} of {of} {what}. |
| `work/day-gather` | line | Yesterday they mostly gathered berries. Nothing was short this morning. | Yesterday they mostly picked berries. Nothing was missing this morning. |
| `work/day-gather-short` | line | Yesterday they mostly gathered berries. This morning {n} of {of} {what} were missing. | Yesterday they mostly picked berries. Missing this morning: {n} of {of} {what}. |
| `work/day-line` | line | Yesterday they mostly fished. Nothing was short this morning. | Yesterday they mostly fished. Nothing was missing this morning. |
| `work/day-line-short` | line | Yesterday they mostly fished. This morning {n} of {of} {what} were missing. | Yesterday they mostly fished. Missing this morning: {n} of {of} {what}. |
| `work/day-snare` | line | Yesterday they mostly set snares. Nothing was short this morning. | Yesterday they mostly set traps. Nothing was missing this morning. |
| `work/day-snare-short` | line | Yesterday they mostly set snares. This morning {n} of {of} {what} were missing. | Yesterday they mostly set traps. Missing this morning: {n} of {of} {what}. |
| `work/day-water` | line | Yesterday they mostly fetched water. Nothing was short this morning. | Yesterday they mostly got water. Nothing was missing this morning. |
| `work/day-water-short` | line | Yesterday they mostly fetched water. This morning {n} of {of} {what} were missing. | Yesterday they mostly got water. Missing this morning: {n} of {of} {what}. |
| `work/day-withies` | line | Yesterday they mostly cut withies. Nothing was short this morning. | Yesterday they mostly broke off sticks. Nothing was missing this morning. |
| `work/day-withies-short` | line | Yesterday they mostly cut withies. This morning {n} of {of} {what} were missing. | Yesterday they mostly broke off sticks. Missing this morning: {n} of {of} {what}. |
| `work/day-stone` | line |  | Yesterday they mostly picked up stones. Nothing was missing this morning. |
| `work/day-stone-short` | line |  | Yesterday they mostly picked up stones. Missing this morning: {n} of {of} {what}. |
| `work/day-iron` | line |  | Yesterday they mostly broke iron. Nothing was missing this morning. |
| `work/day-iron-short` | line |  | Yesterday they mostly broke iron. Missing this morning: {n} of {of} {what}. |
| `work/day-gold` | line |  | Yesterday they mostly broke gold. Nothing was missing this morning. |
| `work/day-gold-short` | line |  | Yesterday they mostly broke gold. Missing this morning: {n} of {of} {what}. |
| `work/day-hunt` | line |  | Yesterday they mostly hunted. Nothing was missing this morning. |
| `work/day-hunt-short` | line |  | Yesterday they mostly hunted. Missing this morning: {n} of {of} {what}. |
| `work/day-cook` | line |  | Yesterday they mostly cooked meat. Nothing was missing this morning. |
| `work/day-cook-short` | line |  | Yesterday they mostly cooked meat. Missing this morning: {n} of {of} {what}. |
| `work/day-haul` | line | Yesterday they mostly hauled between the towns. Nothing was short this morning. | Yesterday they mostly carried goods between towns. Nothing was missing this morning. |
| `work/day-haul-short` | line | Yesterday they mostly hauled between the towns. This morning {n} of {of} {what} were missing. | Yesterday they mostly carried goods between towns. Missing this morning: {n} of {of} {what}. |
| `work/day-yard` | line | Yesterday they mostly worked on the yard. Nothing was short this morning. | Yesterday they mostly worked on the yard. Nothing was missing this morning. |
| `work/day-yard-short` | line | Yesterday they mostly worked on the yard. This morning {n} of {of} {what} were missing. | Yesterday they mostly worked on the yard. Missing this morning: {n} of {of} {what}. |
| `work/day-mend` | line | Yesterday they mostly made rough things sound. Nothing was short this morning. | Yesterday they mostly fixed rough things. Nothing was missing this morning. |
| `work/day-mend-short` | line | Yesterday they mostly made rough things sound. This morning {n} of {of} {what} were missing. | Yesterday they mostly fixed rough things. Missing this morning: {n} of {of} {what}. |
| `work/day-gear` | line | Yesterday they mostly made things to carry with. Nothing was short this morning. | Yesterday they mostly made things to carry with. Nothing was missing this morning. |
| `work/day-gear-short` | line | Yesterday they mostly made things to carry with. This morning {n} of {of} {what} were missing. | Yesterday they mostly made things to carry with. Missing this morning: {n} of {of} {what}. |
| `work/day-build` | line | Yesterday they mostly built houses. Nothing was short this morning. | Yesterday they mostly built houses. Nothing was missing this morning. |
| `work/day-build-short` | line | Yesterday they mostly built houses. This morning {n} of {of} {what} were missing. | Yesterday they mostly built houses. Missing this morning: {n} of {of} {what}. |
| `work/day-river` | line | Yesterday they mostly built at the river. Nothing was short this morning. | Yesterday they mostly built at the river. Nothing was missing this morning. |
| `work/day-river-short` | line | Yesterday they mostly built at the river. This morning {n} of {of} {what} were missing. | Yesterday they mostly built at the river. Missing this morning: {n} of {of} {what}. |
| `work/day-other` | line | Yesterday they mostly saw to other work. Nothing was short this morning. | Yesterday they mostly did other work. Nothing was missing this morning. |
| `work/day-other-short` | line | Yesterday they mostly saw to other work. This morning {n} of {of} {what} were missing. | Yesterday they mostly did other work. Missing this morning: {n} of {of} {what}. |
| `work/heap` | line | Fetching what lies there | Picking up what lies there |
| `work/fell` | line | Going to fell a tree | Going to cut down a tree |
| `work/gather` | line | Gathering berries | Picking berries |
| `work/line` | line | Fishing | Fishing |
| `work/snare` | line | Looking to the snares | Checking the traps |
| `work/water` | line | Fetching water | Getting water |
| `work/withies` | line | Cutting withies | Getting sticks |
| `work/stone` | line |  | Getting a stone |
| `work/iron` | line |  | Breaking iron |
| `work/gold` | line |  | Breaking gold |
| `work/equip` | line |  | Getting a tool |
| `work/tool` | line |  | Making a tool: {what} |
| `work/stoke` | line |  | Bringing things to the forge |
| `work/hunt` | line |  | Hunting deer |
| `work/cook` | line |  | Getting raw meat to cook |
| `work/home` | line | Bringing it home | Bringing it home |
| `work/pack` | line | Making a backpack for the walk | Making a backpack for the walk |
| `work/sack` | line | Tying a sack for the walk | Making a sack for the walk |
| `work/yoke` | line | Making a yoke | Making a water pole |
| `work/mend` | line | Making it sound | Fixing it |
| `work/yard` | line | Working on the yard | Working on the yard |
| `work/haul` | line | Taking {what} to {town} | Taking {what} to {town} |
| `work/haul-for` | line | Going to {town} for {what} | Going to {town} for {what} |
| `work/back` | line | Bringing {what} home | Bringing {what} home |
| `work/back-empty` | line | Walking home | Walking home |
| `work/stay` | line | Staying on this bank until it is light | Staying on this side until it is light |
| `work/yoke-make` | button | Make a yoke. It carries twice the water | Make a water pole |
| `work/yoke-make+` | below |  | Twice the water |
| `work/yard-more` | button | Put up a piece of the yard | Make the yard nicer |
| `work/food-first` | why not |  | Food comes first |
| `work/yard-more+` | below |  | Practice for a builder |

### lead

| Key | What it is | Before | Now |
| --- | --- | --- | --- |
| `lead/back` | line | Going back to the others | Going back to the others |
| `lead/work` | line | At work with the others | Working with the others |
| `lead/fell` | line | Felling with the others | Cutting down trees with the others |
| `lead/forage` | line | Picking berries with the others | Picking berries with the others |
| `lead/carry` | line | Carrying with the others | Carrying with the others |
| `lead/act` | line | At work with the others | Working with the others |
| `lead/lift` | line | Taking up a load with the others | Picking up a load with the others |
| `lead/put` | line | Laying down a load with the others | Putting down a load with the others |
| `lead/lay-down` | line | Laying down what the river would take | Putting down what the river would take |
| `lead/wait` | line | Waiting for the others | Waiting for the others |
| `lead/home` | line | Going in before dark | Going in before dark |
| `lead/goes-none` | line | They do as {name} does. When nobody steers {name}, they go home. | They do as {name} does. When {name} is left alone, they go home. |
| `lead/goes-fell` | line | When nobody steers {name}, the squad goes on felling by {where}. | When {name} is left alone, the squad goes on cutting down trees by {where}. |
| `lead/goes-fell-lies` | line | When nobody steers {name}, the squad goes on felling by {where}. The wood is left lying there. | When {name} is left alone, the squad goes on cutting down trees by {where}. The wood stays there. |
| `lead/goes-forage` | line | When nobody steers {name}, the squad goes on picking berries by {where}. | When {name} is left alone, the squad goes on picking berries by {where}. |
| `lead/goes-carry` | line | When nobody steers {name}, the squad goes on carrying {what} to {where}. | When {name} is left alone, the squad goes on carrying {what} to {where}. |
| `lead/goes-act` | line | When nobody steers {name}, the squad finishes the work by {where}. | When {name} is left alone, the squad finishes the work by {where}. |
| `lead/goes-go` | line | When nobody steers {name}, the squad goes to {where} and stays. | When {name} is left alone, the squad goes to {where} and stays. |
| `lead/goes-hold` | line | When nobody steers {name}, the squad stays by {where}. | When {name} is left alone, the squad stays by {where}. |
| `lead/is-none` | line | Back to what the town needs | Back to the usual work |
| `lead/is-fell` | line | Felling by {where} | Cutting down trees by {where} |
| `lead/is-fell-lies` | line | Felling by {where}. The wood is left lying there | Cutting down trees by {where}. The wood stays there |
| `lead/is-forage` | line | Picking berries by {where} | Picking berries by {where} |
| `lead/is-carry` | line | Carrying {what} to {where} | Carrying {what} to {where} |
| `lead/is-act` | line | At work by {where} | Working by {where} |
| `lead/is-go` | line | On the way to {where} | On the way to {where} |
| `lead/is-hold` | line | Staying by {where} | Staying by {where} |
| `lead/is-apart` | line | In for the night. Together again in the morning | Home for the night. Together again in the morning |
| `lead/is-with` | line | Going with {name}'s squad | Going with {name}'s squad |
| `lead/too-far` | why not | {name} is too far off to hear. | Too far away |
| `lead/young` | why not | {name} is still a child. | Still a child |
| `lead/is-down` | why not | {name} cannot walk. | Cannot walk |
| `lead/steered` | why not | Somebody is with {name} already. | Somebody is with {name} already |
| `lead/in-squad` | why not | {name} goes with somebody else. | With somebody else |
| `lead/hungry` | why not | {name} is too hungry. | Too hungry |
| `lead/weak` | why not | {name} is not well enough. | Not well enough |
| `lead/away` | why not | {name} is away with others. | Away with others |
| `lead/follows` | why not | {name} goes with others and asks nobody along. | {name} follows somebody else |
| `lead/full` | why not | No more would follow {name}. | No more will follow {name} |
| `lead/behind` | why not | {name} goes with this squad already. | Already with this squad |
| `lead/no-way` | why not | There is no way there. | No way there |
| `lead/nobody` | why not | Nobody there is free to come. | Nobody there is free |
| `lead/no-leader` | why not | Whoever could lead is out already, or not here. | No leader is free here |
| `lead/came-home` | line | {name}'s squad came home. | {name}'s squad came home. |
| `lead/finished` | line | {name}'s squad is done. | {name}'s squad is done. |
| `lead/hurt` | line | {who} lost health. | {who} got hurt. |
| `lead/fallen` | line | {who} cannot walk. | {who} cannot walk. |
| `lead/died` | line | {who} died. | {who} died. |
| `lead/no-tree` | line | No tree is left to fell there. | No trees are left there. |
| `lead/no-berries` | line | No berries grow there. | No berries grow there. |
| `lead/all-carried` | line | All the {what} was taken to {where}. | All the {what} is at {where} now. |
| `lead/nowhere-to-put` | line | There is no room left for the {what}. | There is no room left for the {what}. |
| `lead/work-done` | line | The work by {where} is done. | The work by {where} is done. |
| `lead/lacking` | line | Goods are lacking for the work by {where}. | Something is missing for the work by {where}. |
| `lead/no-leader-left` | line | Nobody is left to lead it. | Nobody is left to lead it. |

### boar

| Key | What it is | Before | Now |
| --- | --- | --- | --- |
| `boar/pick` | button | Pick two loads of berries | Pick from berry bush |
| `boar/pick+` | below |  | Gives two berries |
| `boar/pick-eats` | button | Pick two loads of berries while he eats | Pick from berry bush |
| `boar/pick-eats+` | below |  | Two berries, boar eats |
| `boar/pick-short` | button | Pick berries. He has nearly eaten, and then a charge costs {n} health | Pick from berry bush |
| `boar/pick-short+` | below |  | Boar eats. {n} health risk |
| `boar/pick-his` | button | Pick on his ground. A charge ends it and costs {n} health | Pick from berry bush |
| `boar/pick-his+` | below |  | Boar: {n} health risk |
| `boar/withies` | button | Cut withies here | Cut sticks off bush |
| `boar/withies-short` | button | Cut withies. He has nearly eaten, and then a charge costs {n} health | Cut sticks off bush |
| `boar/withies-short+` | below |  | Boar eats. {n} health risk |
| `boar/withies-his` | button | Cut withies on his ground. A charge ends it and costs {n} health | Cut sticks off bush |
| `boar/withies-his+` | below |  | Boar: {n} health risk |
| `boar/hurdle` | button | Set a hurdle against him, {n} to go | Put up a fence |
| `boar/hurdle+` | below |  | {n} pieces to go |
| `boar/hurdle-last` | button | Set the last hurdle | Put up a fence |
| `boar/hurdle-last+` | below |  | The last piece |
| `boar/hurdle-short` | button | Set a hurdle. He has nearly eaten, and then a charge costs {n} health | Put up a fence |
| `boar/hurdle-short+` | below |  | {n} health risk |
| `boar/hurdle-his` | button | Set a hurdle from his ground. A charge ends it and costs {n} health | Put up a fence |
| `boar/hurdle-his+` | below |  | {n} health risk |
| `boar/strike` | button | Thrust the spear, he needs {n} more | Hit boar with spear |
| `boar/strike+` | below |  | {n} hits left |
| `boar/strike-his` | button | Thrust the spear, he needs {n} more. Then he charges whoever stays: {h} health | Hit boar with spear |
| `boar/strike-his+` | below |  | {n} hits left, {h} health |
| `boar/strike-last` | button | Thrust the spear, the last one | Hit boar with spear |
| `boar/strike-last+` | below |  | The last hit |
| `boar/shoot` | button | Shoot from out of his reach, he needs {n} more | Shoot the boar |
| `boar/shoot+` | below |  | {n} hits left, no risk |
| `boar/wear` | button | Put on the {what} | Wear the {what} |
| `boar/wear-instead` | button | Put on the {what}, leave the {old} here | Wear the {what} |
| `boar/wear-instead+` | below |  | Puts down {old} |
| `boar/fill` | button | Fill the hole in | Fill the hole |
| `boar/feed` | button | Throw {what} to him | Throw {what} to boar |
| `boar/stunned` | line | The boar ran against something hard and is dazed. A spear gets in now. | The boar ran into something hard and is dizzy. A spear can hit him now. |
| `boar/needs-spear` | why not | It takes a spear in the hand. | Needs a spear |
| `boar/in-the-way` | why not | Somebody stands where it goes. | Somebody is in the way |
| `boar/from-the-grass` | why not | It is thrown from the grass. Here he would come right up. | From the grass only |
| `boar/at-the-ring` | why not | It is set from the ring on the ground. | Go to the ring first |
| `boar/not-dazed` | why not | Only while he is dazed, after he has run against something or somebody. | Only while he is dizzy |
| `boar/going-in` | line | Going in with a spear | Going in with a spear |
| `boar/fencing` | line | Fencing the boar off | Putting a fence round the boar |
| `boar/picking` | line | Picking from the thicket | Picking berries near the boar |
| `boar/filling` | line | Filling a hole in the field | Filling a hole in the field |
| `boar/berries` | line | The most berries grow where a boar stands. Nobody on the grass round him comes to harm. | Go and see the boar in the berries. The dug-up ground is his: he runs at whoever steps on it. |
| `boar/eating` | line |  | The boar is busy with the food. His berries can be picked now, on the side away from him. |
| `boar/edge` | line | The torn ground is his, the grass is safe. Tap him to see what can be done, and what it costs. | Throw the boar food or fence him in, then pick his berries. Tap him to see every way and its price. |
| `boar/on-his` | line | This torn ground is his. Off it, on the grass, he lets everybody be. | Step back onto the grass. This dug-up ground is the boar's. |
| `boar/begun` | line | The fence goes on from both ends to the middle. From behind it he can be left alone. | Go on with the fence round the boar, from both ends to the middle. |
| `boar/seen` | line | {name} sees a boar in the berries. The torn ground is his. On the grass nobody comes to harm. | {name} sees a boar in the berries. The dug-up ground is his: he runs at whoever steps on it. |
| `boar/ran-into` | line | The boar ran into {name}: {n} health. | The boar ran into {name}: {n} health. |
| `boar/turned` | line | The boar ran at {name}, and a good hunter turned him aside. | The boar ran at {name}, and somebody good at hunting turned him away. |
| `boar/charged` | line | The boar ran into them on his ground. | The boar ran into them on his ground. |
| `boar/fenced` | line | {name} has set the last hurdle. The bushes on this side of it are free. | {name} put up the last piece of the fence. The bushes on this side are free. |
| `boar/dead` | line | The boar is dead. {name} was there, and there is meat and a hide. | The boar is dead. {name} was there. There is raw meat and leather. |
| `boar/gone` | line | {name} drove the boar off with a torch. He does not come back. | {name} chased the boar off with a torch. He does not come back. |
| `boar/dug` | line | Something has dug up a field in the night. | Something dug up a field in the night. |
| `boar/card-stand` | line | He charges whoever stays on the torn ground, and nobody on the grass. | He runs at whoever stays on the dug-up ground, and at nobody on the grass. |
| `boar/card-round` | line | He goes round, to where nothing stands between him and somebody. | He goes round, to where nothing stands between him and somebody. |
| `boar/card-scrape` | line | He scrapes the ground, and will charge. On the grass nobody comes to harm. | He scrapes the ground and is about to run. Off the dug-up ground he lets people be. |
| `boar/card-charge` | line | He runs straight on, and does not turn. | He runs straight on and does not turn. |
| `boar/card-dazed` | line | He is dazed. A spear gets in now. | He is dizzy. A spear can hit him now. |
| `boar/card-eat` | line | He eats, and looks up only for somebody close by. | He eats, and only looks up for somebody close by. |
| `boar/card-back` | line | He goes back to where he lies. | He goes back to where he sleeps. |
| `boar/card-fenced` | line | He is fenced off. Behind the hurdles is nobody’s but his. | He is behind the fence. The ground on his side is still his. |
| `boar/brief-leave` | line |  | costs nothing |
| `boar/brief-feed` | line |  | one berry, meat or fish |
| `boar/brief-fence` | line |  | {n} wood, nobody gets hurt |
| `boar/brief-spear` | line |  | {n} hits, up to {h} health each |
| `boar/brief-torch` | line |  | {n} hits, then a torch |
| `boar/brief-torch-now` | line |  | hold a torch close |
| `boar/brief-bow` | line |  | takes time, nobody gets hurt |
| `boar/to-the-edge` | line | Go to the edge of his ground | Go to the edge |
| `boar/way-leave` | line | Leave him be | Leave him alone |
| `boar/cost-leave` | line | Costs nothing. Other berries grow in the woods. | Costs nothing. Other berries grow in the woods. |
| `boar/cost-leave-field` | line | A hole in a field some mornings, to be filled in. | Some mornings there is a hole in a field to fill. |
| `boar/way-feed` | line | Feed him | Feed him |
| `boar/cost-feed` | line | A load of food or meat at a time. While he eats, the bushes away from him are free. | One berry, meat or fish at a time. While he eats, the bushes away from him are free. |
| `boar/way-fence` | line | Fence him off | Fence him in |
| `boar/cost-fence` | line | {n} wood, each set from the ring on the ground, where nobody is hurt. Then three bushes are free. | {n} wood, each put up from the ring on the ground, where nobody gets hurt. Then three bushes are free. |
| `boar/way-spear` | line | Thrust a spear | Use a spear |
| `boar/cost-spear` | line | {n} to go, one each time he is dazed. Each up to {h} health, or none for whoever steps behind a tree as he scrapes: he runs into it. Meat and a hide. | {n} hits to go, one each time he is dizzy. Each up to {h} health, or none for whoever steps behind a tree when he scrapes: he runs into it. Gives raw meat and leather. |
| `boar/way-torch` | line | Drive him off | Chase him off |
| `boar/cost-torch` | line | {n} thrusts to go, each up to {h} health, then a torch held close. No meat, no hide. | {n} hits with a spear to go, each up to {h} health, then a torch held close. No meat, no leather. |
| `boar/cost-torch-now` | line | A torch in the hand, held close. No meat, no hide. | A torch in the hand, held close. No meat, no leather. |
| `boar/way-bow` | line | Shoot him | Shoot him |
| `boar/cost-bow` | line | Time. He keeps away from a bow, and nobody is hurt. There is meat and a hide. | Takes time. He stays away from a bow, and nobody gets hurt. Gives raw meat and leather. |

### wolves

| Key | What it is | Before | Now |
| --- | --- | --- | --- |
| `wolves/far-wood` | line | Wolves hunt from the far wood at night. Three fire baskets along its edge hold them: {n} of three burn. | Light three fire baskets along the far woods, to keep the wolves in at night. {n} of three burn. |
| `wolves/post` | button | Set a fire basket: {n} of three burn | Set up fire basket |
| `wolves/post+` | below |  | {n} of three burn |
| `wolves/fill` | button | Put wood in the fire basket | Put wood in basket |
| `wolves/fill+` | below |  | Keeps its fire going |
| `wolves/smoke` | button | Smoke the wolves out: {n} health between two | Smoke out the wolves |
| `wolves/smoke+` | below |  | {n} health between two |
| `wolves/hunt` | button | Hunt the wolves, {who} together: {n} health between them | Hunt the wolves |
| `wolves/hunt+` | below |  | {n} health for {who} |
| `wolves/hunt-few` | button | Hunt the wolves | Hunt the wolves |
| `wolves/hunt-late` | button |  | Hunt the wolves |
| `wolves/hunt-late+` | below |  | Awake: {n} health |
| `wolves/hunt-falls` | button |  | Hunt the wolves |
| `wolves/hunt-falls+` | below |  | {n} health, one falls |
| `wolves/smoke-late` | button |  | Smoke out the wolves |
| `wolves/smoke-late+` | below |  | Awake: {n} health |
| `wolves/smoke-falls` | button |  | Smoke out the wolves |
| `wolves/smoke-falls+` | below |  | {n} health, one falls |
| `wolves/block` | button | Shut the den: it saves the big trees, not the nights | Close the wolf den |
| `wolves/block+` | below |  | Nights are not safe |
| `wolves/fell` | button | Fell the great tree: it gives {n} wood | Cut down big tree |
| `wolves/fell+` | below |  | Gives {n} wood |
| `wolves/wear` | button | Put on the {what}: wolves are slower to bite | Put on {what} |
| `wolves/wear+` | below |  | Wolves bite less |
| `wolves/wear-lay` | button | Put on the {what}, lay down the {old} | Put on {what} |
| `wolves/wear-lay+` | below |  | Puts down {old} |
| `wolves/needs-stone` | why not | Stone at hand: {has} of {need}. Wood does too: {wood} of {need}. | Needs {need} wood or stone |
| `wolves/needs-stone++` | longer why not |  | Needs {need} stone or wood. Here: {has} stone, {wood} wood. |
| `wolves/needs-second` | why not | It takes a second one near the den with a burning torch. | Needs two with torches |
| `wolves/needs-second++` | longer why not |  | Needs a second person here with a torch. |
| `wolves/needs-torch` | why not | It takes a torch in the hand, or they come back. | Needs a torch |
| `wolves/needs-spears` | why not | It takes three in good health with spears, or two with a bow among them: {has} here. | Needs three with spears |
| `wolves/needs-spears++` | longer why not |  | Needs three with spears, or two and a bow. Here: {has}. |
| `wolves/asleep-under-it` | why not | The wolves still have this wood. Set lights along its edge, or see to the den. | Wolves still live here |
| `wolves/by-night` | why not | They are in there. The den can be shut from eight in the evening until four, while they are out. | From eight to four |
| `wolves/by-night++` | longer why not |  | Only from eight to four, at night. |
| `wolves/posting` | line | Setting a fire basket | Setting up a fire basket |
| `wolves/filling` | line | Filling a fire basket | Filling a fire basket |
| `wolves/felling` | line | Felling a great tree | Cutting down a big tree |
| `wolves/hunting` | line | Hunting with {name} | Hunting with {name} |
| `wolves/howl-held` | line | A howl from the far wood. They stay by their den, behind the fires. | Wolves howl in the far woods. The fires keep them in. |
| `wolves/hunt-waits` | line | The hunt waits: not enough spears near {name} any more. | The hunt has to wait: too few spears near {name}. |
| `wolves/smoke-waits` | line | The smoke waits: it needs a second one near {name}, with a burning torch. | The smoke has to wait: a second person with a torch must be near {name}. |
| `wolves/howl` | line | A howl from the far wood. They are out. | Wolves howl in the far woods. They are out. |
| `wolves/growl` | line | A growl, close to {name}. A step into light ends it. | A wolf growls close to {name}. Step into light and it stops. |
| `wolves/bitten` | line | Wolves bit {name}: health {n} of ten. In the light they let go. | Wolves bit {name}: health {n} of ten. In the light they let go. |
| `wolves/prints` | line | Wolf prints on this bank: they came over by the dry way. A light at the narrows keeps them back. | Wolf tracks on this side: they came over the river the dry way. A light where the river is narrow keeps them back. |
| `wolves/warned` | line |  | Wolves live on this side of the river. Whoever is left here at night without a fire or a roof can die, also while the game is closed. |
| `wolves/tracks` | line | Wolf tracks round the store of {town}. A light all night holds them, a roof too and they stay away. | Wolf tracks round {town}. A light all night keeps them out. With a roof too they stay away. |
| `wolves/closer` | line | The wolves come closer to {town}. Next they take food, unless a light burns all night. | The wolves come closer to {town}. Next they take food, unless a light burns all night. |
| `wolves/raid` | line | Wolves were in the store of {town}. Half the food is gone. | Wolves took half the food of {town}. |
| `wolves/raid-hurt` | line | Wolves came into {town} and bit {name}. | Wolves came into {town} and bit {name}. |
| `wolves/lit` | line | Three fires burn along the far wood. The wolves stay behind them, and the big trees can be felled. | Three fires burn along the far woods. The wolves stay behind them, and the big trees can be cut down. |
| `wolves/smoked` | line | Smoke fills the den, and both wolves run for the hills. | Smoke fills the wolf den, and both wolves run for the hills. |
| `wolves/hunted` | line | Both wolves are dead. Two pelts lie by the den. | Both wolves are dead. Two furs lie by the den. |
| `wolves/shut` | line | The den is shut. The big trees can be felled. On most nights the wolves still hunt here. | The wolf den is closed. The big trees can be cut down. On most nights the wolves still hunt here. |
| `wolves/bite` | line | Bitten by wolves in the dark. | Bitten by wolves in the dark. |
| `wolves/hunt-hurt` | line | Hurt in the wolf hunt. | Hurt in the wolf hunt. |
| `wolves/smoke-hurt` | line | Breathed the smoke. | Breathed the smoke. |
| `wolves/deed-lit` | line | Lit the edge of the far wood. | Lit the edge of the far woods. |
| `wolves/deed-smoked` | line | Smoked the wolves out. | Smoked out the wolves. |
| `wolves/deed-hunted` | line | Hunted the wolves. | Hunted the wolves. |
| `wolves/deed-shut` | line | Shut the wolves out of their den. | Closed the wolf den. |

### traits

| Key | What it is | Before | Now |
| --- | --- | --- | --- |
| `traits/adventurous-5` | line | {name} is known for going far. | {name} is known for going far. |
| `traits/adventurous-10` | line | Nobody goes farther than {name}. | Nobody goes farther than {name}. |
| `traits/hardy-5` | line | {name} is known for keeping on. | {name} is known for not giving up. |
| `traits/hardy-10` | line | Nothing wears {name} down. | Nothing stops {name}. |
| `traits/charismatic-5` | line | People like to work beside {name}. | People like to work beside {name}. |
| `traits/charismatic-10` | line | People do their best beside {name}. | People do their best beside {name}. |

### jobs

| Key | What it is | Before | Now |
| --- | --- | --- | --- |
| `jobs/line` | button | Fish with a line | Catch fish |
| `jobs/snare` | button | Set snares | Set traps |
| `jobs/mend` | button | Make it sound | Fix this house |
| `jobs/mend+` | below |  | Gives one more bed |
| `jobs/bow` | button | Make a bow | Make a bow |
| `jobs/well-on` | line |  | Finish the well |
| `jobs/longhouse-on` | line |  | Finish the long house |
| `jobs/boat` | button | Build a boat | Build a boat |
| `jobs/net` | button | Knot the great net | Make a big net |
| `jobs/well` | button | Dig a well | Dig a well |
| `jobs/longhouse` | button | Build a long house | Build a long house |
| `jobs/row` | button | Row over | Row over river |
| `jobs/row-with` | button | Row over with {name} | Row with {name} |
| `jobs/row-with+` | below |  | Over the river |
| `jobs/stow` | button | Put {what} in the boat | Put {what} in boat |
| `jobs/fished-out` | why not | No fish are left here. Some come back every morning. | No more fish today |
| `jobs/no-game` | why not | No game is left here. Some comes back every morning. | No animals left today |
| `jobs/only-forager` | why not | Only a master forager can. It takes {need}. | Needs a farmer |
| `jobs/only-hunter` | why not | Only a master hunter can. It takes {need}. | Needs a hunter |
| `jobs/only-fisher` | why not | Only a master fisher can. It takes {need}. | Needs a fisher |
| `jobs/only-builder` | why not | Only a master builder can. It takes {need}. | Needs a builder |
| `jobs/only-smith` | line |  | Needs a blacksmith |
| `jobs/best-forager` | line |  | For master farmers |
| `jobs/best-hunter` | line |  | For master hunters |
| `jobs/best-fisher` | why not |  | For master fishers |
| `jobs/best-builder` | why not |  | For master builders |
| `jobs/best-forager++` | longer why not |  | Needs a farmer at level 10 |
| `jobs/best-hunter++` | longer why not |  | Needs a hunter at level 10 |
| `jobs/best-fisher++` | longer why not |  | Needs a fisher at level 10 |
| `jobs/best-builder++` | longer why not |  | Needs a builder at level 10 |
| `jobs/level-forager` | why not |  | Needs level 5 in farming |
| `jobs/level-hunter` | why not |  | Needs level 5 in hunting |
| `jobs/level-fisher` | why not |  | Needs level 5 in fishing |
| `jobs/level-builder` | why not |  | Needs level 5 in building |
| `jobs/level-leader` | line |  | Needs level 5 in leading |
| `jobs/level-smith` | line |  | Needs level 5 in toolmaking |
| `jobs/needs-charisma` | line |  | Needs somebody charismatic |
| `jobs/has-well` | line |  | A well is near |
| `jobs/no-room` | why not | There is no room for it here. | No room here |
| `jobs/no-cart` | why not | A cart does not fit in the boat. | No carts in the boat |
| `jobs/no-shore` | why not | There is nowhere to land over there. | Nowhere to land |
| `jobs/has-net` | why not | There is a net here already. | There is a net already |
| `jobs/fishing` | line | Out fishing | Out fishing |
| `jobs/snaring` | line | Seeing to the snares | Checking the traps |
| `jobs/mending` | line | Making a rough house sound | Fixing a rough house |
| `jobs/making` | line | At work only a master can do | Making something special |
| `jobs/emptying` | line | Bringing in the net | Emptying the big net |
| `jobs/is-forager` | line |  | {name} is a farmer now. |
| `jobs/is-hunter` | line |  | {name} is a hunter now, and can make a bow. |
| `jobs/is-fisher` | line |  | {name} is a fisher now, and can build a boat. |
| `jobs/is-builder` | line |  | {name} is a builder now, and can build good houses. |
| `jobs/is-leader` | line |  | {name} is a leader now. |
| `jobs/is-smith` | line |  | {name} is a blacksmith now, and can make iron tools at a forge. |
| `jobs/is-many` | line |  | {n} people in {town} have a profession now. |
| `jobs/can-forager` | line |  | {name} is at level 5 in farming, and could be a farmer. |
| `jobs/can-hunter` | line |  | {name} is at level 5 in hunting, and could be a hunter. |
| `jobs/can-fisher` | line |  | {name} is at level 5 in fishing, and could be a fisher. |
| `jobs/can-builder` | line |  | {name} is at level 5 in building, and could be a builder. |
| `jobs/can-leader` | line |  | {name} is at level 5 in leading. |
| `jobs/can-smith` | line |  | {name} is at level 5 in toolmaking, and could be a blacksmith. |
| `jobs/can-many` | line |  | {n} people in {town} are at level 5 now, and could take up a profession. |
| `jobs/master-forager` | line | {name} is a master forager now, and can brew the waking draught. | {name} is a master farmer now. |
| `jobs/master-hunter` | line | {name} is a master hunter now, and can make a bow. | {name} is a master hunter now. |
| `jobs/master-fisher` | line | {name} is a master fisher now, and can build a boat and knot the great net. | {name} is a master fisher now, and can make a big net. |
| `jobs/master-builder` | line | {name} is a master builder now, and can build a well, a long house and a stone bridge. | {name} is a master builder now, and can build a well, a long house and a stone bridge. |
| `jobs/master-leader` | line |  | {name} is a master leader now. |
| `jobs/master-smith` | line |  | {name} is a master blacksmith now. Their tools last longest. |
| `jobs/master-many` | line | {n} people in {town} have become masters. | {n} people in {town} are masters now. |
| `jobs/lost-forager` | line | {name} was the only master forager in {town}. Nobody there can brew the waking draught now. | {name} was the only master farmer in {town}. |
| `jobs/lost-hunter` | line | {name} was the only master hunter in {town}. Nobody there can make a bow now. Those that were made are still there. | {name} was the only master hunter in {town}. |
| `jobs/lost-fisher` | line | {name} was the only master fisher in {town}. Nobody there can build a boat or knot a great net now. Those that were made are still there. | {name} was the only master fisher in {town}. Nobody there can make a big net now. Those they have are still there. |
| `jobs/lost-builder` | line | {name} was the only master builder in {town}. Nobody there can build a well, a long house or a stone bridge now. Those that were built still stand. | {name} was the only master builder in {town}. Nobody there can build a well, a long house or a stone bridge now. Those that were built still stand. |
| `jobs/boat-ready` | line | A boat lies ready. | A boat is ready. |
| `jobs/bow-ready` | line | {name} has made a bow. | {name} has made a bow. |
| `jobs/hauled` | line | The great net is full: {n} loads of fish lie beside it. | The big net is full: {n} fish lie beside it. |
| `jobs/net-ready` | line | The great net is out. | The big net is in the water. |
| `jobs/well-ready` | line | There is water in the new well. | There is water in the new well. |
| `jobs/longhouse-ready` | line | A long house stands in {town}. | A long house stands in {town}. |
| `jobs/longhouse-alone` | line | A long house stands, and it is anybody’s. | A long house stands. Anybody can use it. |

### family

| Key | What it is | Before | Now |
| --- | --- | --- | --- |
| `family/ask` | button |  | Talk to {name} |
| `family/give` | button |  | Give {n} {what} |
| `family/give+` | below |  | Comes along |
| `family/give-walks` | button |  | Give {n} {what} |
| `family/give-walks+` | below |  | Walks to camp |
| `family/give-no-bed` | button |  | Give {n} {what} |
| `family/give-no-bed+` | below |  | Comes, no bed yet |
| `family/gather` | line |  | Help gather |
| `family/bring` | line |  | Bring {n} {what} |
| `family/bring-more` | line |  | {had} of {n} {what} |
| `family/wants-builder` | line |  | {name} is good at building and wants {n} wood. Then they come along. |
| `family/wants-hunter` | line |  | {name} is good at hunting and wants {n} meat, raw or cooked. Then they come along. |
| `family/wants-fisher` | line |  | {name} is good at fishing and wants {n} fish. Then they come along. |
| `family/wants-forager` | line |  | {name} is good at farming and wants {n} {what}. Then they come along. |
| `family/needs-food` | line |  | Needs more food stored for a child |
| `family/to-camp` | line |  | Walking to the camp |
| `family/along` | line |  | Going along with {name} |
| `family/at-home` | line |  | Staying near home |
| `family/moves` | line |  | Moving to {town} |
| `family/joined` | line |  | {name} belongs to {town} now and follows. Lead them home. |
| `family/joined-walks` | line |  | {name} belongs to {town} now and walks there. |
| `family/joined-stays` | line |  | {name} belongs to {town} now, but finds no way there. |
| `family/how-builder` | line |  | cut down a tree |
| `family/how-hunter` | line |  | hunt a deer |
| `family/how-fisher` | line |  | fish by the wooden racks at the water |
| `family/how-forager` | line |  | pick berries in the woods |
| `family/found` | line |  | Found {name}. |
| `family/couple` | line |  | {a} and {b} are a couple now. |
| `family/born` | line |  | {name} is born. The parents are {a} and {b}. |
| `family/grown` | line |  | {name} is grown up now. |
| `family/grown-forager` | line |  | {name} is grown up now, and learned farming with {who}. |
| `family/grown-hunter` | line |  | {name} is grown up now, and learned hunting with {who}. |
| `family/grown-fisher` | line |  | {name} is grown up now, and learned fishing with {who}. |
| `family/grown-builder` | line |  | {name} is grown up now, and learned building with {who}. |

### deer

| Key | What it is | Before | Now |
| --- | --- | --- | --- |
| `deer/sneak` | button |  | Sneak closer |
| `deer/sneak+` | below |  | Quiet and slow |
| `deer/throw` | button |  | Throw spear |
| `deer/throw+` | below |  | It may miss |
| `deer/shoot` | button |  | Shoot deer |
| `deer/shoot+` | below |  | It may miss |
| `deer/needs-spear` | line |  | Needs a spear or bow |
| `deer/hunting` | line |  | Hunting deer |
| `deer/waiting` | line |  | Waiting for the deer |
| `deer/seen` | line |  | There are deer here. They run from anybody who comes fast. |
| `deer/hit` | line |  | {name} got a deer. |
| `deer/hit-rest` | line |  | {name} got a deer. What was too much lies on the ground. |
| `deer/miss` | line |  | Missed. The deer ran off. |
| `deer/ran` | line |  | The deer heard {name} and ran off. |
| `deer/card-eat` | line |  | It is eating. Now is the time to move. |
| `deer/card-up` | line |  | It heard something. Stand still until it eats again. |
| `deer/card-calm` | line |  | It is looking around. |
| `deer/card-walk` | line |  | It is walking. |
| `deer/card-run` | line |  | It is running away. Let it calm down. |
| `deer/card-dark` | line |  | It is too dark to hunt here. |
| `deer/way-near` | line |  | Get near |
| `deer/near-does` | line |  | Walk a little, stop, walk again. |
| `deer/near-sneak` | line |  | Or press “Sneak closer”. |
| `deer/card-over` | line |  | It is on the other side of the river. |
| `deer/way-fast` | line |  | Walk fast |
| `deer/fast-does` | line |  | They all run away. |
| `deer/way-get` | line |  | A deer gives |
| `deer/get-does` | line |  | two raw meat and one leather |
| `deer/go-near` | line |  | Go near them |

### iron

| Key | What it is | Before | Now |
| --- | --- | --- | --- |
| `iron/break` | button |  | Break iron |
| `iron/crowded` | line |  | Two are at it already |
| `iron/all-out` | line |  | The iron rock is used up. After a while there is iron again. |
| `iron/axe` | line |  | Make iron axe |
| `iron/pickaxe` | line |  | Make iron pickaxe |
| `iron/mallet` | line |  | Make iron hammer |
| `iron/spear` | line |  | Make iron spear |
| `iron/rod` | line |  | Make fishing pole |
| `iron/needs` | line |  | Needs {iron} iron, {wood} wood in it |
| `iron/busy` | line |  | Somebody works at it |
| `iron/made` | line |  | {name} has made an iron {what}. |
| `iron/why-food` | line |  | Getting food for the morning first |
| `iron/why-forge` | line |  | No forge yet |
| `iron/why-enough` | line |  | Enough tools for now |
| `iron/why-iron` | line |  | Iron must be brought first |
| `iron/why-wood` | line |  | Wood must be brought first |
| `iron/forge-1` | line |  | A blacksmith makes iron tools here. |
| `iron/forge-2` | line |  | An axe, a pickaxe or a hammer takes {iron} iron and {wood} wood. |
| `iron/forge-3` | line |  | A spear or a fishing pole takes {iron} iron and {wood} wood. |
| `iron/tools` | line |  | How many tools to keep in the stores. What people carry does not count. |
| `iron/tools-iron` | line |  | How many iron tools to keep in the stores. What people carry does not count. |
| `iron/nobody` | line |  | Nobody is set to become a blacksmith. |
| `iron/left` | line |  | {n} of {all} |
| `iron/what` | line |  | Break iron from it with a pickaxe. |
| `iron/heavy` | line |  | Iron is heavy: bare hands carry one piece, a cart twelve. |

### trade

| Key | What it is | Before | Now |
| --- | --- | --- | --- |
| `trade/break` | button |  | Break gold |
| `trade/crowded` | line |  | Two are at it already |
| `trade/rock` | line |  | Gold rock |
| `trade/rock-out` | line |  | Gold rock: used up for now |
| `trade/dry` | line |  | Dry ground: little to eat |
| `trade/on-road` | line |  | A cart stands on the road |
| `trade/nobody` | line |  | Nobody to send |
| `trade/no-cart` | line |  | No cart free |
| `trade/nothing` | line |  | Nothing is for sale |
| `trade/no-gold` | line |  | {town} has no gold |
| `trade/no-room` | line |  | {town} has no room |
| `trade/enough` | line |  | {town} has enough |
| `trade/waiting` | line |  | Waiting for a full load |
| `trade/on-way` | line |  | On the way to {town} |
| `trade/short` | line |  | Food is short here |
| `trade/little` | line |  | Little is left for the town |
| `trade/comes-home` | line |  | Bringing the cart home |
| `trade/leaves` | line |  | Leaving the cart here |
| `trade/back` | line |  | {name} sold {sold} in {town}, bought {bought}, and brought home {n} gold |
| `trade/back-paid` | line |  | {name} sold {sold} in {town}, bought {bought}, and paid {n} gold |
| `trade/back-even` | line |  | {name} sold {sold} in {town} and bought {bought} |
| `trade/back-sold` | line |  | {name} sold {sold} in {town} for {n} gold |
| `trade/back-bought` | line |  | {name} bought {bought} in {town} for {n} gold |
| `trade/joined` | line |  | {a} and {b} are joined. They can trade now. |
| `trade/joined-camp` | line |  | {a} and the camp are joined. They can trade now. |
| `trade/joined-camps` | line |  | Two camps are joined. They can trade now. |
| `trade/joins` | line |  | Joins {a} and {b} |
| `trade/missing` | line |  | {a} and {b}: {n} steps missing |
| `trade/missing-1` | line |  | {a} and {b}: 1 step missing |
| `trade/tax` | line |  | {n} of 10 to the city, {k} for the town |
| `trade/untaxed` | line |  | All of it for the town |
