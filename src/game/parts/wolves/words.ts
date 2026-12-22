/** The lines the `Say`s of this part point at. A button says what it takes before it is pressed. */
export const text: Record<string, string> = {
  /* the one line */
  'far-wood': 'Wolves hunt from the far wood at night. Three fire baskets along its edge, set by day, hold them: {n} of three burn.',
  /* acts */
  post: 'Set a fire basket: {n} of three burn', fill: 'Put wood in the fire basket',
  smoke: 'Smoke the wolves out: {n} health between two', hunt: 'Hunt the wolves, {who} together: {n} health between them',
  'hunt-few': 'Hunt the wolves',
  block: 'Shut the den: it saves the big trees, not the nights', fell: 'Fell the great tree: it gives {n} wood',
  wear: 'Put on the {what}: wolves are slower to bite', 'wear-lay': 'Put on the {what}, lay down the {old}',
  /* why not */
  'needs-wood': 'Wood at hand, in arms, heaps and carts: {has} of {need}.', 'needs-stone': 'Stone at hand: {has} of {need}. Wood does too: {wood} of {need}.', 'no-wood': 'There is no wood here for it.',
  'needs-second': 'It takes a second one near the den with a burning torch.', 'needs-torch': 'It takes a torch in the hand, or they come back.',
  'needs-spears': 'It takes three in good health with spears, or two with a bow among them: {has} here.',
  'asleep-under-it': 'The wolves still have this wood. Set lights along its edge, or see to the den.', 'by-day': 'Too early or too late. Smoke or spears: from eight in the morning until four in the afternoon.', 'by-night': 'They are in there. The den can be shut from eight in the evening until four, while they are out.',
  /* what somebody is doing by themselves */
  posting: 'Setting a fire basket', filling: 'Filling a fire basket', felling: 'Felling a great tree', hunting: 'Hunting with {name}',
  /* what has happened */
  'howl-held': 'A howl from the far wood. They stay by their den, behind the fires.',
  'hunt-waits': 'The hunt waits: not enough spears near {name} any more.', 'smoke-waits': 'The smoke waits: it needs a second one near {name}, with a burning torch.',
  howl: 'A howl from the far wood. They are out.', growl: 'A growl, close to {name}. A step into light ends it.', bitten: 'Wolves bit {name}: health {n} of ten. In the light they let go.',
  prints: 'Wolf prints on this bank: they came over by the dry way. A light at the narrows keeps them back.',
  tracks: 'Wolf tracks round the store of {town}. A light all night holds them, a roof too and they stay away.', closer: 'The wolves come closer to {town}. Next they take food, unless a light burns all night.', raid: 'Wolves were in the store of {town}. Half the food is gone.', 'raid-hurt': 'Wolves came into {town} and bit {name}.',
  lit: 'Three fires burn along the far wood. The wolves stay behind them, and the big trees can be felled.', smoked: 'Smoke fills the den, and both wolves run for the hills.', hunted: 'Both wolves are dead. Two pelts lie by the den.', shut: 'The den is shut. The big trees can be felled. On most nights the wolves still hunt here.',
  /* how somebody was hurt */
  bite: 'Bitten by wolves in the dark.', 'hunt-hurt': 'Hurt in the wolf hunt.', 'smoke-hurt': 'Breathed the smoke.',
  /* what somebody is known for */
  'deed-lit': 'Lit the edge of the far wood.', 'deed-smoked': 'Smoked the wolves out.', 'deed-hunted': 'Hunted the wolves.', 'deed-shut': 'Shut the wolves out of their den.',
};
