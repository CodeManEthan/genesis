/** The lines the `Say`s of this part point at. */
export const text: Record<string, string> = {
  /* what a button says */
  mark: 'Lay out a house here. It takes {n} loads of wood', build: 'Build', draw: 'Draw water', clear: 'Take the stakes out', stack: 'Stack the wood here', pour: 'Pour the water in',
  lie: 'Lie down in the house', 'lie-fire': 'Lie down by the fire', 'lie-low': 'Lie down by the fire. It may go out before morning, and nobody wakes rested then', 'lie-out': 'Lie down in the open. It hurts, and nobody wakes rested',
  /* why not */
  'needs-timber': 'It takes a load of wood on the stack.', elbows: 'No elbow room just now.',
  /* what somebody is doing by themselves */
  sleep: 'Asleep in a house', 'by-fire': 'Asleep by the fire', out: 'Asleep in the open', rested: 'Catching up on sleep', timber: 'Carrying timber', building: 'Building a house', marking: 'Going to lay out a house', water: 'Fetching water', pouring: 'Filling the barrel',
  /* what has happened */
  up: 'A new house stands in {town}.', 'up-alone': 'A new house stands, and it is anybody’s.', sounder: 'The rough house in {town} is sound now.', 'no-room': 'There is no good ground for another house near {town}.', 'cold-night': 'Slept in the open.', mended: 'Slept well.',
  /* the story */
  roof: 'Build a house, so that everybody has a bed.',
};
