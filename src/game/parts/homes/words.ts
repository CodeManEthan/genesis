/** The lines the `Say`s of this part point at. */
export const text: Record<string, string> = {
  /* what a button says, and with a plus the small line below it: what it takes and what it gives */
  mark: 'Start a house', 'mark+': '{n} wood, sixteen hours alone', build: 'Build the house', 'build+': 'One wood for each piece', draw: 'Get water', clear: 'Cancel this house', stack: 'Add wood to house', pour: 'Put water in barrel',
  lie: 'Sleep in the house', 'lie-fire': 'Sleep by the fire', 'lie-low': 'Sleep by the fire', 'lie-low+': 'It may go out: then no rest', 'lie-low-wolves': 'Sleep by the fire', 'lie-low-wolves+': 'It may go out, and wolves are near', 'lie-out': 'Sleep outside', 'lie-out+': '{n} health, no rest', 'lie-out-wolves': 'Sleep outside', 'lie-out-wolves+': '{n} health, and wolves are near', 'lie-bare': 'Sleep outside', 'lie-bare+': 'No rest', 'lie-late': 'Lie down', 'lie-late+': 'Too late for a good rest',
  nap: 'Sleep in the house', 'nap+': 'Over five hours of daylight', 'nap-fire': 'Sleep by the fire', 'nap-fire+': 'Over five hours of daylight',
  'to-bed': 'Go to bed', 'to-bed+': 'In the house', 'to-fire': 'Go sleep by fire',
  'mark-rough': 'Start a house', 'mark-rough+': '{n} wood, sixteen hours alone. Rough: two beds, not three',
  growl: 'Wolves too close. Go to a light first',
  /* why not */
  'needs-timber': 'Add wood to it first', elbows: 'Enough people here',
  laid: 'A house is started', 'no-fire': 'Too far from home',
  'no-open': 'Needs more open ground', 'no-trees': 'Trees in the way', 'no-near': 'Too close to something', 'no-way': 'Blocks the way',
  /* what somebody is doing by themselves */
  sleep: 'Asleep in a house', 'by-fire': 'Asleep by the fire', out: 'Asleep outside', rested: 'Catching up on sleep', timber: 'Bringing wood for a house', building: 'Building a house', marking: 'Going to start a house', water: 'Getting water', pouring: 'Filling the barrel',
  /* what has happened */
  up: 'A new house stands in {town}.', 'up-alone': 'A new house stands. Anybody can use it.', sounder: 'The rough house in {town} is fixed.', 'no-room': 'There is no good place for another house near {town}.', 'cold-night': 'Slept outside.', mended: 'Slept well.',
  'woke-dry': 'There was no water last evening. {name} is tired.', 'woke-dry-all': 'There was not enough water last evening. {name} is tired, and others are too.', 'water-short': 'The barrel in {town} has water for {n} of {all}. Whoever gets none wakes up tired.', 'water-none': 'The barrel in {town} is empty. Whoever gets no water at dusk wakes up tired.', 'woke-up': '{name} hardly slept and is tired.', 'woke-cold': 'The fire went out in the night. {name} is tired.', 'woke-out': '{name} slept on the bare ground and is tired.',
  /* the story */
  roof: 'Build a house, so that everybody has a bed.', 'go-on': 'There is wood at the new house. It can be built on.', 'from-store': 'The new house needs wood. There is some in the store.', 'to-stack': 'The new house needs wood.', 'to-barrel': 'Put the water in the barrel.',
};
