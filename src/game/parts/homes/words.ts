/** The lines the `Say`s of this part point at. */
export const text: Record<string, string> = {
  /* what a button says */
  mark: 'Lay out a house here. It takes {n} loads of wood and sixteen hours of work, less with help', build: 'Build on. Each piece takes a load of wood', draw: 'Draw water', clear: 'Take the stakes out', stack: 'Stack the wood here', pour: 'Pour the water in',
  lie: 'Lie down in the house', 'lie-fire': 'Lie down by the fire', 'lie-low': 'Lie down by the fire. It may go out before morning, and then it gives no rest', 'lie-out': 'Lie down in the open. It takes {n} health and gives no rest', 'lie-bare': 'Lie down in the open. It gives no rest', 'lie-late': 'Lie down. Too little of the night is left for it to help',
  nap: 'Sleep in the house. It takes over five hours of daylight', 'nap-fire': 'Sleep by the fire. It takes over five hours of daylight',
  'to-bed': 'Go to bed in the house', 'to-fire': 'Go and lie down by the fire',
  'mark-rough': 'Lay out a house here. It takes {n} loads of wood and sixteen hours of work, less with help. Built by them it comes out rough, with two beds and not three', 'mark-rough+': '{n} wood, rough: 2 beds, not 3',
  growl: 'Wolves are too close. Get into light first',
  /* why not */
  'needs-timber': 'It takes a load of wood on the stack.', elbows: 'No elbow room just now.',
  'no-open': 'It takes open ground, a few steps each way.', 'no-trees': 'There are trees in the way.', 'no-near': 'Too near what stands here already.', 'no-way': 'It would be in somebody’s way.',
  /* what somebody is doing by themselves */
  sleep: 'Asleep in a house', 'by-fire': 'Asleep by the fire', out: 'Asleep in the open', rested: 'Catching up on sleep', timber: 'Carrying timber', building: 'Putting up the next piece of a house', marking: 'Going to lay out a house', water: 'Fetching water', pouring: 'Filling the barrel',
  /* what has happened */
  up: 'A new house stands in {town}.', 'up-alone': 'A new house stands, and it is anybody’s.', sounder: 'The rough house in {town} is sound now.', 'no-room': 'There is no good ground for another house near {town}.', 'cold-night': 'Slept in the open.', mended: 'Slept well.',
  'woke-dry': 'There was no water last evening. {name} is worn.', 'woke-dry-all': 'There was not enough water last evening. {name} is worn, and not alone in it.', 'water-short': 'The barrel in {town} holds water for {n} of {all}. Whoever gets none wakes worn.', 'water-none': 'The barrel in {town} is dry. Whoever gets no water at dusk wakes worn.', 'woke-up': 'No sleep to speak of. {name} is worn.', 'woke-cold': 'The fire went out in the night. {name} is worn.', 'woke-out': 'A night on the bare ground. {name} is worn.',
  /* the story */
  roof: 'Build a house, so that everybody has a bed.', 'go-on': 'There is timber on the stack, and the house can go on.', 'from-store': 'The house needs timber. There is wood in the store.', 'to-stack': 'The house needs timber on its stack.', 'to-barrel': 'Take the water to the barrel.',
};
