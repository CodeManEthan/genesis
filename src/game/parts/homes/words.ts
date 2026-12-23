/** The lines the `Say`s of this part point at. */
export const text: Record<string, string> = {
  /* what a button says, and with a plus the small line below it: what it gives. What it takes the page adds itself */
  'mark-shelter': 'Little shelter', 'mark-shelter+': 'Two can sleep in it', 'mark-basket': 'Basket', 'mark-basket+': 'A small store for all', 'mark-store': 'Wooden store', 'mark-store+': 'As big as eight baskets', 'mark-barrel': 'Water barrel', 'mark-barrel+': 'Water for twenty a day', 'mark-sign': 'Town sign', 'mark-sign+': 'Gives this place a name',
  'mark-house': 'House', 'mark-house+': 'Three beds', 'mark-house-rough': 'House', 'mark-house-rough+': 'Two beds, three by a builder', 'mark-cart': 'Cart', 'mark-cart+': 'Brings 24 wood at once', 'mark-cart-rough': 'Cart', 'mark-cart-rough+': 'Brings 16 wood at once',
  'build-shelter': 'Build the shelter', 'build-basket': 'Weave the basket', 'build-store': 'Build the store', 'build-barrel': 'Build the barrel', 'build-sign': 'Put up the sign', 'build-house': 'Build the house', 'build-cart': 'Build the cart',
  draw: 'Get water', drink: 'Drink', 'drink+': 'Once a day', clear: 'Cancel this', stack: 'Add {what}', pour: 'Put water in barrel',
  'away-basket': 'Take basket away', 'away-basket+': 'What is in it stays here', 'away-shelter': 'Take shelter away', 'away-sign': 'Take sign away', 'away-barrel': 'Take barrel away', live: 'Live here', 'live+': 'With whoever follows',
  lie: 'Sleep in the house', 'lie-shelter': 'Sleep in the shelter', 'lie-fire': 'Sleep by the fire', 'lie-low': 'Sleep by the fire', 'lie-low+': 'No rest if it goes out', 'lie-low-wolves': 'Sleep by the fire', 'lie-low-wolves+': 'If it goes out: wolves', 'lie-out': 'Sleep outside', 'lie-out+': '{n} health, no rest', 'lie-out-wolves': 'Sleep outside', 'lie-out-wolves+': '{n} health, wolves near', 'lie-bare': 'Sleep outside', 'lie-bare+': 'No rest', 'lie-late': 'Lie down', 'lie-late+': 'Too late for a good rest',
  nap: 'Sleep in the house', 'nap+': 'Over five hours', 'nap-shelter': 'Sleep in the shelter', 'nap-shelter+': 'Over five hours', 'nap-fire': 'Sleep by the fire', 'nap-fire+': 'Over five hours',
  'to-bed': 'Go to bed', 'to-bed+': 'In the house', 'to-shelter': 'Go to shelter', 'to-shelter+': 'And sleep there', 'to-fire': 'Go sleep by fire',
  growl: 'Wolves too close. Go to a light first', 'name-it': 'Name it',
  /* why not */
  'needs-first': 'Add {what} first', elbows: 'Enough people here',
  'no-open': 'Needs more open ground', 'no-trees': 'Trees in the way', 'no-near': 'No room here', 'no-way': 'Blocks the way',
  /* what somebody is doing by themselves */
  sleep: 'Asleep in a house', sheltered: 'Asleep in a shelter', 'by-fire': 'Asleep by the fire', out: 'Asleep outside', rested: 'Catching up on sleep', timber: 'Bringing {what} to build with', building: 'Building', marking: 'Marking the place', drinking: 'Going to drink',
  /* what has happened */
  up: 'A new house stands in {town}.', 'up-camp': 'A new house stands in the camp.', 'up-alone': 'A new house stands. Anybody can use it.', 'up-shelter': 'The little shelter is ready. Two can sleep in it.', 'up-basket': 'The basket is ready. Everybody can put things in and take them out.', 'up-store': 'The wooden store is ready.', 'up-barrel': 'The barrel is ready. It needs water.', 'up-cart': 'The cart is ready.', 'up-sign': 'The sign stands. It needs a name.', 'up-sign-of': 'Another sign stands in {town}.',
  named: 'This place is called {town} now.', moved: '{name} lives here now.', 'moved-all': '{name} and the others live here now.',
  sounder: 'The rough house in {town} is fixed.', 'sounder-camp': 'The rough house in the camp is fixed.', 'cold-night': 'Slept outside.', mended: 'Slept well.',
  'woke-dry': 'There was no water last evening. {name} is tired.', 'woke-dry-all': 'There was not enough water last evening. {name} is tired, and others are too.', 'water-short': 'The barrel in {town} has water for {n} of {all}. Whoever gets none wakes up tired.', 'water-none': 'The barrel in {town} is empty. Whoever gets no water at dusk wakes up tired.', 'water-short-camp': 'The barrel has water for {n} of {all}. Whoever gets none wakes up tired.', 'water-none-camp': 'The barrel is empty. Whoever gets no water at dusk wakes up tired.', 'drink-yet': '{name} has not had water today. There is some at the river.',
  'woke-up': '{name} hardly slept and is tired.', 'woke-cold': 'The fire went out in the night. {name} is tired.', 'woke-out': '{name} slept on the bare ground and is tired.',
  /* the story */
  'go-on': 'Go on building. What it takes lies there.', 'from-store': 'Bring {what} from the store to what is being built.', 'to-stack': 'Bring {what} to what is being built.', 'to-barrel': 'Put the water in the barrel.',
};
