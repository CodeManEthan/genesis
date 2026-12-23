/** The lines the `Say`s of this part point at. */
export const text: Record<string, string> = {
  /* what the core says in this part's name */
  idle: 'Nothing to do just now', tap: 'On the way',
  /* acts */
  fell: 'Fell the tree', forage: 'Pick berries', fire: 'Light a fire', relight: 'Put wood on the fire', clear: 'Clear a way for a cart', spear: 'Cut a spear', hunt: 'Hunt',
  sack: 'Plait a sack from long grass', pack: 'Sew a backpack', 'build-cart': 'Build a cart',
  lift: 'Pick up {what}', put: 'Put {what} in', 'put-store': 'Put {what} in the store', 'put-cart': 'Put {what} in the cart', lay: 'Put {what} on the ground', hitch: 'Take the shaft', unhitch: 'Let go of the shaft', rest: 'Lie down here', 'rest-out': 'Lie down on the bare ground', 'take-up': 'Take the {what}',
  'build-cart-on': 'Go on with the cart', 'sack-out': 'Plait a sack, the torch goes out', 'take-up-out': 'Take the {what}, the torch goes out',
  /* why not */
  full: 'Hands full', needs: 'Needs {n} {what}', 'needs-hides': 'Needs {n} hides', 'in-arms': 'Pick up the {what} first', 'needs-spear': 'Needs a spear or bow', 'no-grass': 'Needs long grass', 'let-go': 'Let go of the cart first',
  /* on a spot that was picked */
  'no-room': 'Not on this ground', 'fire-near': 'A fire is near', 'in-the-way': 'Something is in the way', 'too-far': 'Too far from the {what}', 'no-path': 'No way there',
  'no-way': 'There is no way there with this much to carry.',
  /* what somebody is doing by themselves */
  home: 'Carrying things home', gather: 'Out for berries', wood: 'Getting wood', 'home-again': 'Going home', cart: 'Bringing the cart home', pile: 'Emptying the pile at the camp', tend: 'Seeing to the fire', sleep: 'Asleep', up: 'Getting up', 'by-fire': 'By the fire',
};
