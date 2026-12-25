/** The lines the `Say`s of this part point at. */
export const text: Record<string, string> = {
  /* what a button says, and with a plus the small line below it: its price */
  pick: 'Pick from berry bush', 'pick+': 'Gives two berries', 'pick-eats': 'Pick from berry bush', 'pick-eats+': 'Two berries, boar eats', 'pick-short': 'Pick from berry bush', 'pick-short+': 'Boar eats. {n} health risk', 'pick-his': 'Pick from berry bush', 'pick-his+': 'Boar: {n} health risk',
  withies: 'Cut sticks off bush', 'withies-short': 'Cut sticks off bush', 'withies-short+': 'Boar eats. {n} health risk', 'withies-his': 'Cut sticks off bush', 'withies-his+': 'Boar: {n} health risk',
  hurdle: 'Put up a fence', 'hurdle+': '{n} pieces to go', 'hurdle-last': 'Put up a fence', 'hurdle-last+': 'The last piece', 'hurdle-short': 'Put up a fence', 'hurdle-short+': '{n} health risk', 'hurdle-his': 'Put up a fence', 'hurdle-his+': '{n} health risk',
  strike: 'Hit boar with spear', 'strike+': '{n} hits left', 'strike-his': 'Hit boar with spear', 'strike-his+': '{n} hits left, {h} health', 'strike-last': 'Hit boar with spear', 'strike-last+': 'The last hit', shoot: 'Shoot the boar', 'shoot+': '{n} hits left, no risk',
  wear: 'Wear the {what}', 'wear-instead': 'Wear the {what}', 'wear-instead+': 'Puts down {old}', fill: 'Fill the hole',
  feed: 'Throw {what} to boar', stunned: 'The boar ran into something hard and is dizzy. A spear can hit him now.',
  /* why not */
  'needs-spear': 'Needs a spear', 'in-the-way': 'Somebody is in the way', 'from-the-grass': 'From the grass only', 'at-the-ring': 'Go to the ring first', 'not-dazed': 'Only while he is dizzy',
  /* what somebody is doing by themselves */
  'going-in': 'Going in with a spear', fencing: 'Putting a fence round the boar', picking: 'Picking berries near the boar', filling: 'Filling a hole in the field',
  /* the one line at the top */
  berries: 'Go and see the boar in the berries. The dug-up ground is his: he runs at whoever steps on it.',
  eating: 'The boar is busy with the food. His berries can be picked now, on the side away from him.',
  edge: 'Throw the boar food or fence him in, then pick his berries. Tap him to see every way and its price.',
  'on-his': 'Step back onto the grass. This dug-up ground is the boar\'s.',
  begun: 'Go on with the fence round the boar, from both ends to the middle.',
  /* what has happened */
  seen: '{name} sees a boar in the berries. The dug-up ground is his: he runs at whoever steps on it.', 'ran-into': 'The boar ran into {name}: {n} health.', turned: 'The boar ran at {name}, and somebody good at hunting turned him away.', charged: 'The boar ran into them on his ground.',
  fenced: '{name} put up the last piece of the fence. The bushes on this side are free.', dead: 'The boar is dead. {name} was there. There is raw meat and leather.', gone: '{name} chased the boar off with a torch. He does not come back.', dug: 'Something dug up a field in the night.',
  /* his card: every way, and what it costs */
  'card-stand': 'He runs at whoever stays on the dug-up ground, and at nobody on the grass.', 'card-round': 'He goes round, to where nothing stands between him and somebody.', 'card-scrape': 'He scrapes the ground and is about to run. Off the dug-up ground he lets people be.', 'card-charge': 'He runs straight on and does not turn.', 'card-dazed': 'He is dizzy. A spear can hit him now.', 'card-eat': 'He eats, and only looks up for somebody close by.', 'card-back': 'He goes back to where he sleeps.', 'card-fenced': 'He is behind the fence. The ground on his side is still his.',
  /* his card in short: the same ways, each in one line */
  'brief-leave': 'costs nothing', 'brief-feed': 'one berry, meat or fish', 'brief-fence': '{n} wood, nobody gets hurt', 'brief-spear': '{n} hits, up to {h} health each', 'brief-torch': '{n} hits, then a torch', 'brief-torch-now': 'hold a torch close', 'brief-bow': 'takes time, nobody gets hurt',
  'to-the-edge': 'Go to the edge', 'way-leave': 'Leave him alone', 'cost-leave': 'Costs nothing. Other berries grow in the woods.',
  'cost-leave-field': 'Some mornings there is a hole in a field to fill.', 'way-feed': 'Feed him', 'cost-feed': 'One berry, meat or fish at a time. While he eats, the bushes away from him are free.',
  'way-fence': 'Fence him in', 'cost-fence': '{n} wood, each put up from the ring on the ground, where nobody gets hurt. Then three bushes are free.',
  'way-spear': 'Use a spear', 'cost-spear': '{n} hits to go, one each time he is dizzy. Each up to {h} health, or none for whoever steps behind a tree when he scrapes: he runs into it. Gives raw meat and leather.',
  'way-torch': 'Chase him off', 'cost-torch': '{n} hits with a spear to go, each up to {h} health, then a torch held close. No meat, no leather.', 'cost-torch-now': 'A torch in the hand, held close. No meat, no leather.',
  'way-bow': 'Shoot him', 'cost-bow': 'Takes time. He stays away from a bow, and nobody gets hurt. Gives raw meat and leather.',
};
