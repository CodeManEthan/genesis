# 3. The wolves' wood

## What you see, and why you want it

From the far bank: the tallest, darkest trees on the map, about 14 tiles beyond the landing (**measured**). Straight, hard
timber, which is what a second house, a hoist or a roof on the tower is made of. There were about 50 trees within four tiles of the
den in the middle valley (**measured**).

You usually hear it first. On the first evening something howls over there. Go near by day and you find a trodden path,
bones, and a hole under a bank with two shapes asleep in it.

## Ways through

| | Light the edge | Smoke them out | Hunt them | Block the den |
| --- | --- | --- | --- | --- |
| When | Day | Day, while they sleep | Day | **Night**, while they are out |
| Who | Anybody | Two | Three or more | Anybody, with torches |
| Needs | 9 loads, 140 hand-seconds | 9 loads, 160 hand-seconds | Spears, 60 hand-seconds | 3 loads of stone or logs, 60 hand-seconds |
| Price | Fuel for the posts | 2 health between you | about 6 health between three, less with more people | Your nerve |
| What becomes of them | They keep the deep wood and stay out of the light | They leave the valley | They are dead | They leave the wood and still roam at night |
| Also gives | A lit way into the wood | The wood | The wood, two warm pelts, and a name for whoever led | The wood |

**What is in the way:** an axe within 8 tiles of the den wakes them, day or night. Ears up at the first stroke, a growl at the third, and then they come for whoever is chopping. A torch guards the one who holds it, and nobody can swing an axe while holding one. So you can walk through the wood by day, and you cannot take its timber until you have dealt with them.

Everything a wolf does can be read. They never step into light. At night they leave four people together alone. Smoking them out is no quicker than lighting the edge and costs blood (**measured**). What it buys is quiet nights for good, which the model does not count.

## Step by step

**Light the edge.** Post, fire basket, five tiles, another post. Each one lit moves the edge of the dark back. Fell inside it.

**Smoke.** Carry green wood to the hole while they sleep. One lights it, one stands on the uphill side with a torch. They
come out coughing, bite if anybody is in the way, and run for the edge of the land.

**Hunt.** Three at least. One in front with a torch, the rest at the sides. They go for whoever stands apart.

**Block.** Wait on the bank until they pass you, going to water. Walk to the den with a torch each and roll stones into it.

## When is it over?

When the posts are lit, or the den is empty or shut.

## If you leave it

They keep to the far bank and hunt deer. They follow anybody who is out there after dark, alone and without a light: see
[night](night.md). **With the game closed:** nothing, unless people of yours sleep on the far bank without a roof or a
lasting light.

## What is different afterwards

- **Wolves gone:** quiet nights over the river. More deer, and deer eat young corn, so far fields want a fence.
- **Wolves kept behind light:** you hear them most nights. No deer trouble.

Neither is the right answer, and the difference is one you can see.

## What is drawn

**Reused:** `buildTree` kinds 1 and 6, `buildDeer`, `buildCampfire`, `buildLamp`, `drawSmoke`, `glowSprite`; from the
frontier sketch `buildDeepwoodTree`, `buildDeepwoodFell`, `bakeDeepwoodFloor`. The fox (`src/art.ts:4013`) is the pattern
to follow for size and poses.
**New:** the wolf (asleep, walking, watching, biting), a pair of eyes in the dark, the den open and blocked, a fire basket on
a post, prints on the ground, a pelt worn.

## Rules

1. The den is the densest wood 11 to 30 tiles from the landing on the far bank.
2. From dusk to dawn they range over the far bank.
3. Alone or up to three together, in the dark, with no light: eyes show at once, a growl at 10 seconds, the first bite at
   28, then 2 health every 8 seconds, always to the healthiest. Stepping into any light stops it.
4. Four or more people together, or any flame in a hand, and they keep their distance.
5. Chopping within 8 tiles of a live den wakes them, however many you are, unless the tree stands inside a lit post's ring. This rule was added after the model, which only charged for the four ways.
6. Smoked or hunted wolves are gone for good. Blocked-out wolves lose the wood and keep the night.
