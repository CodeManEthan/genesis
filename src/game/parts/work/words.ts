/** What a town's hours went on yesterday, for the line of the morning. */
const DAYS: Readonly<Record<string, string>> = {
  heap: 'carried in what lay about', fell: 'felled trees', gather: 'gathered berries', line: 'fished', snare: 'set snares', water: 'fetched water', withies: 'cut withies', haul: 'hauled between the towns', way: 'laid the great way',
  yard: 'worked on the yard', mend: 'made rough things sound', gear: 'made things to carry with', build: 'built houses', river: 'built at the river', other: 'saw to other work',
};
const days = Object.fromEntries(Object.entries(DAYS).flatMap(([k, l]) => [[`day-${k}`, `Yesterday they mostly ${l}. Nothing was short this morning.`], [`day-${k}-short`, `Yesterday they mostly ${l}. This morning {n} of {of} {what} were missing.`]]));
/** The lines the `Say`s of this part point at. */
export const text: Record<string, string> = {
  ...days,
  /* what somebody is doing by themselves */
  heap: 'Fetching what lies there', fell: 'Going to fell a tree', gather: 'Gathering berries', line: 'Fishing', snare: 'Looking to the snares', water: 'Fetching water', withies: 'Cutting withies', home: 'Bringing it home',
  pack: 'Making a backpack for the walk', sack: 'Tying a sack for the walk', yoke: 'Making a yoke', mend: 'Making it sound', yard: 'Working on the yard', way: 'Laying the great way', 'way-load': 'Getting loads for the great way',
  haul: 'Taking {what} to {town}', 'haul-for': 'Going to {town} for {what}', back: 'Bringing {what} home', 'back-empty': 'Walking home', stay: 'Staying on this bank until it is light',
  /* what a button says */
  'yoke-make': 'Make a yoke. It carries twice the water', 'way-lay': 'Lay this stretch of the great way', 'yard-more': 'Put up a piece of the yard',
  /* why not */
  'needs-wood': 'A yoke takes wood as well.', 'needs-loads': 'It takes four loads of wood, or four of stone, lying beside it. {n} are there.', elbows: 'No elbow room just now.',
};
