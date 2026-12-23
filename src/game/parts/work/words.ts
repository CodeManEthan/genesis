/** What a town's hours went on yesterday, for the line of the morning. */
const DAYS: Readonly<Record<string, string>> = {
  heap: 'picked up what lay around', fell: 'cut down trees', gather: 'picked berries', line: 'fished', snare: 'set traps', hunt: 'hunted', water: 'got water', withies: 'cut twigs', haul: 'carried goods between towns', way: 'built the big road',
  yard: 'worked on the yard', mend: 'fixed rough things', gear: 'made things to carry with', build: 'built houses', river: 'built at the river', other: 'did other work',
};
const days = Object.fromEntries(Object.entries(DAYS).flatMap(([k, l]) => [[`day-${k}`, `Yesterday they mostly ${l}. Nothing was missing this morning.`], [`day-${k}-short`, `Yesterday they mostly ${l}. Missing this morning: {n} of {of} {what}.`]]));
/** The lines the `Say`s of this part point at. */
export const text: Record<string, string> = {
  ...days,
  /* what somebody is doing by themselves */
  heap: 'Picking up what lies there', fell: 'Going to cut down a tree', gather: 'Picking berries', line: 'Fishing', snare: 'Checking the traps', hunt: 'Hunting deer', water: 'Getting water', withies: 'Cutting twigs', home: 'Bringing it home',
  pack: 'Making a backpack for the walk', sack: 'Making a sack for the walk', yoke: 'Making a water pole', mend: 'Fixing it', yard: 'Working on the yard', way: 'Building the big road', 'way-load': 'Getting loads for the big road',
  haul: 'Taking {what} to {town}', 'haul-for': 'Going to {town} for {what}', back: 'Bringing {what} home', 'back-empty': 'Walking home', stay: 'Staying on this side until it is light',
  /* what a button says, and with a plus the small line below it */
  'yoke-make': 'Make a water pole', 'yoke-make+': 'Twice the water', 'way-lay': 'Build the big road', 'way-lay+': 'Four wood or stone', 'yard-more': 'Make the yard nicer', 'food-first': 'Food comes first', 'yard-more+': 'Practice for a builder',
  /* why not */
  'needs-loads': 'Needs wood or stone', 'needs-loads++': 'Needs four wood or four stone, {n} here.', elbows: 'Enough people here',
};
