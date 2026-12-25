/** The lines the `Say`s of this part point at. */
export const text: Record<string, string> = {
  /* what a button says, and with a plus the small line below it */
  ask: 'Talk to {name}', give: 'Give {n} {what}', 'give+': 'Comes along', 'give-walks': 'Give {n} {what}', 'give-walks+': 'Walks to camp', 'give-no-bed': 'Give {n} {what}', 'give-no-bed+': 'Comes, no bed yet', gather: 'Help gather',
  /* why not */
  bring: 'Bring {n} {what}', 'bring-more': '{had} of {n} {what}',
  /* what they say they want */
  'wants-builder': '{name} is good at building and wants {n} wood. Then they come along.', 'wants-hunter': '{name} is good at hunting and wants {n} meat, raw or cooked. Then they come along.', 'wants-fisher': '{name} is good at fishing and wants {n} fish. Then they come along.', 'wants-forager': '{name} is good at farming and wants {n} {what}. Then they come along.',
  /* on the card of a camp or a town */
  'needs-food': 'Needs more food stored for a child',
  /* what somebody is doing */
  'to-camp': 'Walking to the camp', along: 'Going along with {name}', 'at-home': 'Staying near home', moves: 'Moving to {town}',
  /* what has happened */
  joined: '{name} belongs to {town} now and follows. Lead them home.', 'joined-walks': '{name} belongs to {town} now and walks there.', 'joined-stays': '{name} belongs to {town} now, but finds no way there.',
  /* where it can be had */
  'how-builder': 'cut down a tree', 'how-hunter': 'hunt a deer', 'how-fisher': 'fish by the wooden racks at the water', 'how-forager': 'pick berries in the woods',
  found: 'Found {name}.', couple: '{a} and {b} are a couple now.', born: '{name} is born. The parents are {a} and {b}.',
  grown: '{name} is grown up now.', 'grown-forager': '{name} is grown up now, and learned farming with {who}.', 'grown-hunter': '{name} is grown up now, and learned hunting with {who}.', 'grown-fisher': '{name} is grown up now, and learned fishing with {who}.', 'grown-builder': '{name} is grown up now, and learned building with {who}.',
};
