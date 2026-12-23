/** The lines the `Say`s of this part point at. */
export const text: Record<string, string> = {
  /* what the core says in this part's name */
  idle: 'Nothing to do just now', tap: 'On the way',
  /* acts */
  fell: 'Fell the tree', forage: 'Pick berries', fire: 'Light a fire', relight: 'Put wood on the fire', clear: 'Clear a way for a cart', spear: 'Cut a spear', hunt: 'Hunt',
  sack: 'Plait a sack from long grass', pack: 'Sew a backpack', 'build-cart': 'Build a cart',
  lift: 'Pick up {what}', put: 'Put {what} in', 'put-store': 'Put {what} in the store', 'put-cart': 'Put {what} in the cart', lay: 'Put {what} on the ground', hitch: 'Take the shaft', unhitch: 'Let go of the shaft', rest: 'Lie down here', 'rest-out': 'Lie down on the bare ground', 'take-up': 'Take the {what}',
  'spear-out': 'Cut a spear, the torch goes out', 'sack-out': 'Plait a sack, the torch goes out', 'take-up-out': 'Take the {what}, the torch goes out',
  'forage-his': 'Pick berries', 'forage-his+': 'His ground: a charge costs {n} health', 'fell-his': 'Fell the tree', 'fell-his+': 'His ground: a charge costs {n} health', 'hunt-his': 'Hunt', 'hunt-his+': 'His ground: a charge costs {n} health',
  'build-cart-rough': 'Build a cart', 'build-cart-rough+': 'Rough: room for {n} and not 8',
  /* why not */
  'needs-wood': 'Wood here: {has} of {need}.', 'needs-hide': 'Hides here: {has} of {need}.', 'wood-in-arms': 'It takes wood in the arms.', 'needs-spear': 'It takes a spear or a bow.', 'arms-full': 'Both arms are full.', 'no-way': 'There is no way there with this much to carry.',
  /* what somebody is doing by themselves */
  home: 'Carrying things home', gather: 'Out for berries', wood: 'Getting wood', 'home-again': 'Going home', cart: 'Bringing the cart home', pile: 'Emptying the pile at the camp', tend: 'Seeing to the fire', sleep: 'Asleep', up: 'Getting up', 'by-fire': 'By the fire',
};
