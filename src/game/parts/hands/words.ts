/** The lines the `Say`s of this part point at. */
export const text: Record<string, string> = {
  /* what the core says in this part's name */
  idle: 'Nothing to do right now', tap: 'On the way',
  /* what a button says, and with a plus the small line below it: what it takes besides the goods, which the page shows by itself */
  fell: 'Cut down tree', forage: 'Pick berries', fire: 'Light a fire', relight: 'Put wood on fire', clear: 'Clear a path', 'clear+': 'Then a cart can get through', spear: 'Make a spear', hunt: 'Hunt animals',
  sack: 'Make a sack', 'sack+': 'Out of long grass', pack: 'Make a backpack', 'build-cart': 'Build a cart',
  lift: 'Pick up {what}', 'lift-store': 'Get {what} from store', 'lift-cart': 'Take {what} off cart', put: 'Put {what} on pile', 'put-store': 'Put {what} in store', 'put-cart': 'Put {what} in cart', lay: 'Put down {what}', hitch: 'Pull the cart', unhitch: 'Let go of cart',
  rest: 'Sleep here', 'rest-out': 'Sleep on the ground', 'take-up': 'Take the {what}',
  'sack-out': 'Make a sack', 'sack-out+': 'Out of long grass, the torch goes out', 'take-up-out': 'Take the {what}', 'take-up-out+': 'The torch goes out',
  'forage-his': 'Pick berries', 'forage-his+': 'If the boar runs at them: {n} health', 'fell-his': 'Cut down tree', 'fell-his+': 'If the boar runs at them: {n} health', 'hunt-his': 'Hunt animals', 'hunt-his+': 'If the boar runs at them: {n} health',
  'build-cart-on': 'Finish the cart', 'build-cart-rough': 'Build a cart', 'build-cart-rough+': 'Rough: room for {n}, not eight',
  /* why not */
  full: 'Hands full', needs: 'Needs {n} {what}', 'in-arms': 'Pick up {what} first', 'no-grass': 'Needs long grass', 'let-go': 'Let go of cart first', 'needs-spear': 'Needs a spear or bow', 'no-way': 'Too much to carry that way',
  /* why not on the spot that was picked */
  'no-room': 'Not on this ground', 'site-near': 'Too close to the new house', 'fire-near': 'A fire is near', 'in-the-way': 'Something in the way', 'too-far': 'Too far from the {what}', 'no-path': 'No way there',
  /* what somebody is doing by themselves */
  home: 'Carrying things home', gather: 'Picking berries', wood: 'Getting wood', 'home-again': 'Going home', cart: 'Bringing the cart home', pile: 'Emptying the pile at the camp', tend: 'Looking after the fire', sleep: 'Asleep', up: 'Getting up', 'by-fire': 'By the fire',
};
