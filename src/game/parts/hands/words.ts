/** The lines the `Say`s of this part point at. */
export const text: Record<string, string> = {
  /* what the core says in this part's name */
  idle: 'Nothing to do right now', tap: 'On the way',
  /* what a button says, and with a plus the small line below it: what it takes besides the goods, which the page shows by itself */
  fell: 'Cut down tree', forage: 'Pick berries', break: 'Break off sticks', stone: 'Pick up a stone', fire: 'Light a fire', relight: 'Light it again', stoke: 'Keep fire going', 'fire-away': 'Take the fire away', cook: 'Cook the raw meat', plant: 'Plant a tree', 'plant+': 'It grows slowly', axe: 'Make an axe', clear: 'Clear a path', 'clear+': 'Lets a cart through', spear: 'Make a spear', pickaxe: 'Stone pickaxe', 'pickaxe+': 'Breaks iron', mallet: 'Stone hammer', 'mallet+': 'Builds quicker',
  sack: 'Make a sack', 'sack+': 'Out of long grass', pack: 'Make a backpack', 'pack-yoke': 'Make a backpack', 'pack-yoke+': 'No more water pole',
  lift: 'Pick up {what}', 'lift-store': 'Take out {what}', 'lift-store+': '{n} of {all}', 'lift-basket': 'Take out {what}', 'lift-basket+': '{n} of {all}', 'lift-pile': 'Take {what} from city', 'lift-pile+': '{n} of {all}', 'lift-cart': 'Take {what} off cart', put: 'Put {what} on pile', 'put-store': 'Put {what} in store', 'put-forge': 'Put in {what}', 'put-basket': 'Put {what} in basket', 'put-cart': 'Put {what} in cart', 'put-pile': 'Give {what} to city', lay: 'Put down {what}', 'tool-put': 'Put away {what}', 'tool-take': 'Get the {what}', 'tool-swap': 'Take better {what}', 'tool-swap+': 'The old one stays here', hitch: 'Pull the cart', unhitch: 'Let go of cart',
  rest: 'Sleep here', 'rest-out': 'Sleep on the ground', 'take-up': 'Take the {what}',
  'sack-out': 'Make a sack', 'sack-out+': 'The torch goes out', 'take-up-out': 'Take the {what}', 'take-up-out+': 'The torch goes out',
  'forage-his': 'Pick berries', 'forage-his+': 'Boar: {n} health risk', 'fell-his': 'Cut down tree', 'fell-his+': 'Boar: {n} health risk',
  'break-his': 'Break off sticks', 'break-his+': 'Boar: {n} health risk',
  broke: 'The {what} of {name} broke.',
  /* why not */
  full: 'Hands full', needs: 'Needs {n} {what}', 'needs-withies++': 'Needs {n} {what}. They come off any bush, there are many in the woods.', 'in-arms': 'Pick up {what} first', 'no-grass': 'Needs long grass', 'let-go': 'Let go of cart first', 'needs-spear': 'Needs a spear or bow', 'needs-axe': 'Needs an axe', 'needs-pickaxe': 'Needs a pickaxe', 'needs-fire': 'Needs a burning fire', 'no-way': 'Too much to carry',
  /* why not on the spot that was picked */
  'no-room': 'Not on this ground', 'site-near': 'Too close to what is being built', 'fire-near': 'A fire is near', 'in-the-way': 'Something in the way', 'too-far': 'Too far from the {what}', 'no-path': 'No way there',
  /* what somebody is doing by themselves */
  home: 'Carrying things home', gather: 'Picking berries', wood: 'Getting wood', sticks: 'Getting sticks', stones: 'Getting a stone', arming: 'Making a tool', 'fire-lit': 'Lighting a fire', 'home-again': 'Going home', cart: 'Bringing the cart home', tend: 'Looking after the fire', sleep: 'Asleep', up: 'Getting up', 'by-fire': 'By the fire',
};
