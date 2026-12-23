/** The lines the `Say`s of this part point at. */
export const text: Record<string, string> = {
  /* what a button says, and with a plus the small line below it. What a hand lets go of for a torch is said before it is chosen */
  sticks: 'Make a stick torch', 'sticks+': 'Needs no wood', 'sticks-lay': 'Make a stick torch', 'sticks-lay+': 'Puts down {what}', 'sticks-lay-load': 'Make a stick torch', 'sticks-lay-load+': 'Puts down sack, load',
  torch: 'Light a torch', 'torch-until': 'Light a torch', 'torch-until+': 'Burns until morning', 'torch-lay': 'Light a torch', 'torch-lay+': 'Puts down {what}', douse: 'Put out torch',
  feed: 'Feed the fire', 'feed+': 'With what lies here', 'feed-peat': 'Put peat on fire', out: 'Put out fire', 'out-post': 'Put out lamp',
  post: 'Set up a lamp', 'post-oil': 'Set up oil lamp', fill: 'Put wood in lamp', 'fill-oil': 'Put oil in lamp',
  /* why not */
  'post-near': 'A lamp is near', 'no-wood': 'No wood here',
  /* what somebody is doing by themselves */
  home: 'Going to the light', dry: 'Drying by the fire', camp: 'Making a fire for the night', 'sticks-in': 'Breaking sticks for the night', 'by-fire': 'Asleep by the fire', wait: 'Staying by their light', watch: 'Sitting up with the fire', tend: 'Looking after the fire', filling: 'Filling a lamp',
  /* what has happened */
  cold: 'Was wet in the cold of the night.', chilled: '{name} is wet and cold. A fire dries and warms.', 'burnt-out': '{name}\u2019s torch has burnt down.', 'laid-out': '{name} put the torch down, and it went out.', stirred: '{name} woke up and fed the fire.',
};
