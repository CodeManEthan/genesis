/** The lines the `Say`s of this part point at. */
export const text: Record<string, string> = {
  break: 'Break gold', crowded: 'Two are at it already',
  /* what a tap says */
  rock: 'Gold rock', 'rock-out': 'Gold rock: used up for now', dry: 'Dry ground: little to eat',
  /* the one line above a town's trade, the first that fits */
  'on-road': 'A cart stands on the road', nobody: 'Nobody to send', 'no-cart': 'No cart free', nothing: 'Nothing is for sale', 'no-gold': '{town} has no gold', 'no-room': '{town} has no room', enough: '{town} has enough', waiting: 'Waiting for a full load', 'on-way': 'On the way to {town}',
  short: 'Food is short here', little: 'Little is left for the town',
  /* what somebody does who is on a trip, and the line of news when they are back */
  'comes-home': 'Bringing the cart home', leaves: 'Leaving the cart here',
  back: '{name} sold {sold} in {town}, bought {bought}, and brought home {n} gold', 'back-paid': '{name} sold {sold} in {town}, bought {bought}, and paid {n} gold', 'back-even': '{name} sold {sold} in {town} and bought {bought}', 'back-sold': '{name} sold {sold} in {town} for {n} gold', 'back-bought': '{name} bought {bought} in {town} for {n} gold',
  /* once, when a road has joined two towns */
  joined: '{a} and {b} are joined. They can trade now.', 'joined-camp': '{a} and the camp are joined. They can trade now.', 'joined-camps': 'Two camps are joined. They can trade now.',
  /* while a road is drawn */
  joins: 'Joins {a} and {b}', missing: '{a} and {b}: {n} steps missing', 'missing-1': '{a} and {b}: 1 step missing',
  /* of ten that come in */
  tax: '{n} of 10 to the city, {k} for the town', untaxed: 'All of it for the town',
};
