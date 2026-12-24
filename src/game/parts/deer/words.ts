/** The lines the `Say`s of this part point at. */
export const text: Record<string, string> = {
  /* what a button says, and with a plus the small line below it */
  sneak: 'Sneak closer', 'sneak+': 'Quiet and slow', throw: 'Throw spear', 'throw+': 'It may miss', shoot: 'Shoot deer', 'shoot+': 'It may miss',
  /* why not */
  'needs-spear': 'Needs a spear or bow',
  /* what somebody is doing */
  hunting: 'Hunting deer', waiting: 'Waiting for the deer',
  /* what has happened */
  seen: 'There are deer here. They run from anybody who comes fast.', hit: '{name} got a deer.', 'hit-rest': '{name} got a deer. What was too much lies on the ground.', miss: 'Missed. The deer ran off.', ran: 'The deer heard {name} and ran off.',
  /* on the card */
  'card-eat': 'It is eating. Now is the time to move.', 'card-up': 'It heard something. Stand still until it eats again.', 'card-calm': 'It is looking around.', 'card-walk': 'It is walking.', 'card-run': 'It is running away. Let it calm down.', 'card-dark': 'It is too dark to hunt here.',
  'way-near': 'Get near', 'near-does': 'Walk a little, stop, walk again.', 'near-sneak': 'Or press “Sneak closer”.', 'card-over': 'It is on the other side of the river.', 'way-fast': 'Walk fast', 'fast-does': 'They all run away.', 'way-get': 'A deer gives', 'get-does': 'two raw meat and one leather', 'go-near': 'Go near them',
};
