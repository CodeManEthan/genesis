/** The lines the `Say`s of this part point at. A button says what it takes before it is pressed. */
export const text: Record<string, string> = {
  /* the one line */
  'far-wood': 'Light three fire baskets along the far woods, to keep the wolves in at night. {n} of three burn.',
  /* what a button says, and with a plus the small line below it: what it takes besides the goods */
  post: 'Set up fire basket', 'post+': '{n} of three burn', fill: 'Put wood in basket', 'fill+': 'Keeps its fire going',
  smoke: 'Smoke out the wolves', 'smoke+': '{n} health between two', hunt: 'Hunt the wolves', 'hunt+': '{n} health for {who}',
  'hunt-few': 'Hunt the wolves', 'hunt-late': 'Hunt the wolves', 'hunt-late+': 'Awake: {n} health', 'hunt-falls': 'Hunt the wolves', 'hunt-falls+': '{n} health, one falls',
  'smoke-late': 'Smoke out the wolves', 'smoke-late+': 'Awake: {n} health', 'smoke-falls': 'Smoke out the wolves', 'smoke-falls+': '{n} health, one falls',
  block: 'Close the wolf den', 'block+': 'Nights are not safe', fell: 'Cut down big tree', 'fell+': 'Gives {n} wood',
  wear: 'Put on {what}', 'wear+': 'Wolves bite less', 'wear-lay': 'Put on {what}', 'wear-lay+': 'Puts down {old}',
  /* why not */
  'needs-stone': 'Needs {need} wood or stone', 'needs-stone++': 'Needs {need} stone or wood. Here: {has} stone, {wood} wood.',
  'needs-second': 'Needs two with torches', 'needs-second++': 'Needs a second person here with a torch.', 'needs-torch': 'Needs a torch',
  'needs-spears': 'Needs three with spears', 'needs-spears++': 'Needs three with spears, or two and a bow. Here: {has}.',
  'asleep-under-it': 'Wolves still live here', 'by-night': 'From eight to four', 'by-night++': 'Only from eight to four, at night.',
  /* what somebody is doing by themselves */
  posting: 'Setting up a fire basket', filling: 'Filling a fire basket', felling: 'Cutting down a big tree', hunting: 'Hunting with {name}',
  /* what has happened */
  'howl-held': 'Wolves howl in the far woods. The fires keep them in.',
  'hunt-waits': 'The hunt has to wait: too few spears near {name}.', 'smoke-waits': 'The smoke has to wait: a second person with a torch must be near {name}.',
  howl: 'Wolves howl in the far woods. They are out.', growl: 'A wolf growls close to {name}. Step into light and it stops.', bitten: 'Wolves bit {name}: health {n} of ten. In the light they let go.',
  prints: 'Wolf tracks on this side: they came over the river the dry way. A light where the river is narrow keeps them back.',
  warned: 'Wolves live on this side of the river. Whoever is left here at night without a fire or a roof can die, also while the game is closed.',
  tracks: 'Wolf tracks round {town}. A light all night keeps them out. With a roof too they stay away.', closer: 'The wolves come closer to {town}. Next they take food, unless a light burns all night.', raid: 'Wolves took half the food of {town}.', 'raid-hurt': 'Wolves came into {town} and bit {name}.',
  lit: 'Three fires burn along the far woods. The wolves stay behind them, and the big trees can be cut down.', smoked: 'Smoke fills the wolf den, and both wolves run for the hills.', hunted: 'Both wolves are dead. Two furs lie by the den.', shut: 'The wolf den is closed. The big trees can be cut down. On most nights the wolves still hunt here.',
  /* how somebody was hurt */
  bite: 'Bitten by wolves in the dark.', 'hunt-hurt': 'Hurt in the wolf hunt.', 'smoke-hurt': 'Breathed the smoke.',
  /* what somebody is known for */
  'deed-lit': 'Lit the edge of the far woods.', 'deed-smoked': 'Smoked out the wolves.', 'deed-hunted': 'Hunted the wolves.', 'deed-shut': 'Closed the wolf den.',
};
