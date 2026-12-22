/** The lines the `Say`s of this part point at. */
export const text: Record<string, string> = {
  /* acts. What a hand lets go of for a torch is said before it is chosen */
  sticks: 'Tie a light from sticks', 'sticks-lay': 'Tie a light, lay down the {what}', 'sticks-lay-load': 'Tie a light, lay down sack and load', torch: 'Light a torch', 'torch-until': 'Light a torch until morning', 'torch-lay': 'Light a torch, lay down the {what}', douse: 'Put the torch out',
  feed: 'Feed the fire from what lies here', 'feed-peat': 'Put peat on the fire', out: 'Put the fire out', 'out-post': 'Put the lamp out',
  post: 'Set a lamp post and light it', 'post-oil': 'Set a lamp post, light it with oil', fill: 'Put wood in the lamp', 'fill-oil': 'Fill the lamp with oil',
  /* why not */
  'two-wood': 'It takes two wood in the arms.', 'no-wood': 'There is no wood here for it.',
  /* what somebody is doing by themselves */
  home: 'Going to the light', dry: 'Drying by the fire', camp: 'Making a fire for the night', 'by-fire': 'Asleep by the fire', wait: 'Staying by their light', watch: 'Sitting up with the fire', tend: 'Seeing to the fire', filling: 'Filling a lamp',
  /* what has happened */
  cold: 'Was wet through in the cold of the night.', chilled: '{name} is wet and cold. A fire dries and warms.', 'burnt-out': '{name}\u2019s torch has burnt down.', 'laid-out': '{name}\u2019s torch went out as it was laid down.', stirred: '{name} woke and put wood on the fire.',
};
