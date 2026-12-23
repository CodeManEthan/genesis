/** The lines the `Say`s of this part point at. */
export const text: Record<string, string> = {
  /* what a button says, with its price */
  pick: 'Pick two loads of berries', 'pick-eats': 'Pick two loads of berries while he eats', 'pick-short': 'Pick berries. He has nearly eaten, and then a charge costs {n} health', 'withies-short': 'Cut withies. He has nearly eaten, and then a charge costs {n} health', 'hurdle-short': 'Set a hurdle. He has nearly eaten, and then a charge costs {n} health', 'pick-his': 'Pick on his ground. A charge ends it and costs {n} health',
  withies: 'Cut withies here', 'withies-his': 'Cut withies on his ground. A charge ends it and costs {n} health',
  hurdle: 'Set a hurdle against him, {n} to go', 'hurdle-last': 'Set the last hurdle', 'hurdle-his': 'Set a hurdle from his ground. A charge ends it and costs {n} health',
  strike: 'Thrust the spear, he needs {n} more', 'strike-his': 'Thrust the spear, he needs {n} more. Then he charges whoever stays: {h} health', 'strike-last': 'Thrust the spear, the last one', shoot: 'Shoot from out of his reach, he needs {n} more',
  wear: 'Put on the {what}', 'wear-instead': 'Put on the {what}, leave the {old} here', fill: 'Fill the hole in',
  feed: 'Throw {what} to him', stunned: 'The boar ran against something hard and is dazed. A spear gets in now.',
  /* why not */
  'arms-full': 'Both arms are full.', 'needs-wood': 'It takes wood in the arms, one load for each of the {n}.', 'needs-spear': 'It takes a spear in the hand.', 'in-the-way': 'Somebody stands where it goes.', 'from-the-grass': 'It is thrown from the grass. Here he would come right up.', 'at-the-ring': 'It is set from the ring on the ground.', 'not-dazed': 'Only while he is dazed, after he has run against something or somebody.',
  /* what somebody is doing by themselves */
  'going-in': 'Going in with a spear', fencing: 'Fencing the boar off', picking: 'Picking from the thicket', filling: 'Filling a hole in the field',
  /* the one line at the top */
  berries: 'The most berries grow where a boar stands. Nobody on the grass round him comes to harm.',
  edge: 'The torn ground is his, the grass is safe. Tap him to see what can be done, and what it costs.',
  'on-his': 'This torn ground is his. Off it, on the grass, he lets everybody be.',
  begun: 'The fence goes on from both ends to the middle. From behind it he can be left alone.',
  /* what has happened */
  seen: '{name} sees a boar in the berries. The torn ground is his. On the grass nobody comes to harm.', 'ran-into': 'The boar ran into {name}: {n} health.', turned: 'The boar ran at {name}, and a good hunter turned him aside.', charged: 'The boar ran into them on his ground.',
  fenced: '{name} has set the last hurdle. The bushes on this side of it are free.', dead: 'The boar is dead. {name} was there, and there is meat and a hide.', gone: '{name} drove the boar off with a torch. He does not come back.', dug: 'Something has dug up a field in the night.',
  /* his card: every way, and what it costs */
  'card-stand': 'He charges whoever stays on the torn ground, and nobody on the grass.', 'card-round': 'He goes round, to where nothing stands between him and somebody.', 'card-scrape': 'He scrapes the ground, and will charge. On the grass nobody comes to harm.', 'card-charge': 'He runs straight on, and does not turn.', 'card-dazed': 'He is dazed. A spear gets in now.', 'card-eat': 'He eats, and looks up only for somebody close by.', 'card-back': 'He goes back to where he lies.', 'card-fenced': 'He is fenced off. Behind the hurdles is nobody\u2019s but his.',
  'to-the-edge': 'Go to the edge of his ground', 'way-leave': 'Leave him be', 'cost-leave': 'Costs nothing. Other berries grow in the woods.',
  'cost-leave-field': 'A hole in a field some mornings, to be filled in.', 'way-feed': 'Feed him', 'cost-feed': 'A load of food or meat at a time. While he eats, the bushes away from him are free.',
  'way-fence': 'Fence him off', 'cost-fence': '{n} wood, each set from the ring on the ground, where nobody is hurt. Then three bushes are free.',
  'way-spear': 'Thrust a spear', 'cost-spear': '{n} to go, one each time he is dazed. Each up to {h} health, or none for whoever steps behind a tree as he scrapes: he runs into it. Meat and a hide.',
  'way-torch': 'Drive him off', 'cost-torch': '{n} thrusts to go, each up to {h} health, then a torch held close. No meat, no hide.', 'cost-torch-now': 'A torch in the hand, held close. No meat, no hide.',
  'way-bow': 'Shoot him', 'cost-bow': 'Time. He keeps away from a bow, and nobody is hurt. There is meat and a hide.',
};
