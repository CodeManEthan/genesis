# Building it, and testing it without hands

## The order

Every step ends in something larger to play.

| Step | What you can do afterwards that you could not before | Leans on |
| --- | --- | --- |
| 0. The floor | Walk a valley with no towns, two people, one house, and switch between them | walk and valley branches joined |
| 1. The river, wading | Cross, light a fire, bring home a third person | 0 |
| 2. The river, tree and raft | Choose how to cross. The cart goes over | 1 |
| 3. Night, light and rest | Stay out, sit up, sleep. Three beds and a fourth person | 1 |
| 4. The boar | A first animal that can hurt you, in daylight, near home | 0, health |
| 5. The wolves' wood | Night over the river has teeth | 3, 4 |
| 6. Asking and leading | A group that follows. Orders that stand | 2, 5 |
| 7. The crag | Stone, and the bridge | 2 |
| 8. The black water | A reason to go out at night, oil, lamps | 3 |
| 9. The bog | Peat, fires that last | 3 |
| 10. The old tower | A bed half way | 3 |
| 11. The far meadow | A second home, the three marks, closing the game | 3, 6 and either 2 or 7 |

**Side by side.** The rules and the art of any one place can be made apart. 4 can go with 1 to 3. After 3, the crag, water, bog and tower are independent of each
other and can all be built at once. The wolves and leading should be one after the other.

**If only the first three steps are ever built**, it is still a game with a beginning.

## 1. Rule checks, on every change

| Check | Fails when |
| --- | --- |
| Homepage and archive | One line of `npm run check` or `npm run sweep` differs, or one pixel in `ab.mjs` |
| Same seed and log twice, and in Node and a browser | Any difference |
| A cut log is the start of a longer one | The earlier part differs |
| Every place can be reached and pointed at, 3,000 valleys | Any place missing (the tower excepted), unreachable, or hidden behind trees from 6 tiles off |
| River still divides the land | Any valley where it can be walked round |
| All ways through a place end it | Any way that cannot, by any size of group it promises |
| Leaving | Any place where walking off and coming back an hour later changes how it stands, unless the file says so |
| Time alone | Any place that ends, opens or gets worse when nobody touches it for 30 days, unless the file says so |
| Light | The drawn edge and the ruled edge differ by more than 2 pixels |

## 2. Simulated players, 3,000 valleys

Careful, careless, never carries a light, forgets one time in four, fights everything, touches nothing twice, always alone, always everybody, home by dark, camps, works by
night, random.

| Worry | Fails when | The small model had |
| --- | --- | --- |
| Bad luck kills | A careful player loses anybody in more than 0.5% of valleys | 0% |
| Nothing can hurt you | Players with no light lose somebody in fewer than 5% | 20% |
| A learner is crushed | Forgetting one time in four loses somebody in more than 5% | 1.0% |
| One right answer | Any way in more than 90% of the best plans on both speed and goods, or in fewer than 5% on both | Highest 93 and 87 (feet, four people), lowest 6 and 5 (wading, two people). Close at both ends |
| One right order | Any place second in more than 40% of the quickest plans | 23% |
| Hard ways are pointless | At any place, every other way is slower and poorer than the gentle one | True of the tower's roof. **This would fail today.** Smoking the den also loses, but two other ways there do not |
| Blood is free | Fighting everywhere is in more than 85% of the best plans | 80% for the boar. Close |
| Night is waiting | Unable to act for more than 5% of play | 2.3% |
| Night is nothing | The three habits finish within 5% of each other **and** bring home the same goods | 22.0, 23.6 and 24.1 minutes: 9%, same goods. Close |
| Too short | A player who knows everything finishes all eight in under 20 minutes | 25 |
| Alone is impossible | One person cannot finish in 1% of valleys | 0% |

## 3. Agents in a browser

They get the page, a screen and the controls, no documents, and are told only that they are somebody in a valley. Screens the size of a phone and of a
desk. Twenty runs for each step, ten different valleys.

| Asked afterwards, or watched | Fails when |
| --- | --- |
| "What is in your way?" after one minute | Fewer than 18 of 20 say the river |
| Somebody is across | Not within 10 minutes in 16 of 20 |
| Different answers | All 20 cross the same way |
| "Where is it safe?" shown a night picture | Fewer than 18 point inside the light |
| "What could you go to next?" after the river | Fewer than 16 can point at two places on the screen |
| "Why did that person get hurt?" | Fewer than 16 name the cause |
| Stuck | Any run with 2 minutes of keys that change nothing |
| Pictures of all eight places, day and night | Another agent cannot say what it is looking at |
| Speed | Under 50 frames a second on the desk, 30 on the phone, with 12 people and four fires |

## What none of this can tell

Whether it is pleasant to be slow here. Whether the stranger's fire makes somebody curious. Whether anybody cares when a person dies. Ten
minutes by hand, after step 1 and again after step 3, would say more about those than all of the above.
