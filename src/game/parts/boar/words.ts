/** The lines the `Say`s of this part point at. */
export const text: Record<string, string> = {
  /* what a button says, with its price */
  pick: 'Pick two loads of berries', 'pick-eats': 'Pick two loads of berries while he eats', 'pick-his': 'Pick on his ground. A charge costs {n} health',
  withies: 'Cut withies here', 'withies-his': 'Cut withies on his ground. A charge costs {n} health',
  hurdle: 'Set a hurdle against him, {n} to go', 'hurdle-last': 'Set the last hurdle', 'hurdle-his': 'Set a hurdle from his ground. A charge costs {n} health',
  strike: 'Thrust the spear, he needs {n} more', 'strike-last': 'Thrust the spear, the last one', shoot: 'Shoot from out of his reach, he needs {n} more',
  wear: 'Put on the {what}', 'wear-instead': 'Put on the {what}, leave the {old} here', fill: 'Fill the hole in',
  /* why not */
  'arms-full': 'Both arms are full.', 'needs-wood': 'It takes a wood in the arms, and {n} for all that is open.', 'needs-spear': 'It takes a spear in the hand.',
  /* what somebody is doing by themselves */
  fencing: 'Fencing the boar off', picking: 'Picking from the thicket', filling: 'Filling a hole in the field',
  /* the one line at the top */
  berries: 'The most berries grow where a boar stands. He comes after nobody.',
  edge: 'The torn ground is his, the grass is safe. Tap him to see what can be done, and what it costs.',
  'on-his': 'This torn ground is his. Off it, on the grass, he lets everybody be.',
  begun: 'The fence goes on from both ends to the middle. From behind it he can be left alone.',
  /* what has happened */
  seen: '{name} sees a boar in the berries. The torn ground is his. On the grass nobody comes to harm.', 'ran-into': 'The boar ran into {name}: {n} health.', turned: 'The boar ran at {name}, and a good hunter turned him aside.', charged: 'The boar ran into them on his ground.',
  fenced: '{name} has set the last hurdle. The bushes on this side of it are free.', dead: 'The boar is dead. {name} was there, and there is meat and a hide.', gone: '{name} drove the boar off with a torch. He does not come back.', dug: 'Something has dug up a field in the night.',
  /* his card: every way, and what it costs */
  'card-stand': 'He stands in the best berries and comes after nobody. The torn ground is his.', 'card-scrape': 'He scrapes the ground, and will charge. On the grass nobody comes to harm.', 'card-charge': 'He runs straight on, and does not turn.', 'card-dazed': 'He is dazed. A spear gets in now.', 'card-eat': 'He eats, and looks up only for somebody close by.', 'card-back': 'He goes back to where he lies.', 'card-fenced': 'He is fenced off. Behind the hurdles is nobody\u2019s but his.',
  'way-leave': 'Leave him be', 'cost-leave': 'Nothing. Berries grow in the woods as well, one load at a time.',
  'way-feed': 'Feed him', 'cost-feed': 'Food or meat laid down near him, a load at a time. While he eats, the bushes away from him are free.',
  'way-fence': 'Fence him off', 'cost-fence': '{n} wood in all, and nobody is hurt from the grass. Three bushes are free from then on.',
  'way-spear': 'Take spears to him', 'cost-spear': '{n} more thrusts, one each time he is dazed. For somebody alone each may cost {h} health. Behind a tree it costs none: he runs into it. There is meat and a hide.',
  'way-torch': 'Drive him off', 'cost-torch': 'Two thrusts, then a torch held close. No meat and no hide.',
};
