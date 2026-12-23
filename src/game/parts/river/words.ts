/** The lines the `Say`s of this part point at. A button says what it takes: how long for one pair of hands, and what cannot go over. */
export const text: Record<string, string> = {
  /* the one line, by where whoever is being controlled stands */
  'way-over': 'The river cuts the valley in two. Find a way over that carries more than one load.',
  'trunk-lies': 'A trunk lies over the river. Walk across it.', 'raft-lies': 'A raft lies at the landing. Ride it over.', 'boat-lies': 'A boat lies by the water. Row it over.', 'bridge-stands': 'A bridge stands over the river. Walk across it.',
  'one-load': 'Through the pale water one load is safe. The river takes the rest.',
  'too-high': 'The river runs high. Nobody can wade before the next morning.',
  /* acts */
  lay: 'Fell it across, for feet but no cart', drag: 'Drag a trunk across, for feet but no cart', roll: 'Roll the trunk away, and nobody gets over by it', withies: 'Cut withies to tie a raft with', 'lay-down': 'Lay down all but one load',
  tie: 'Tie a raft, seven hours alone', ride: 'Ride the raft over, three at most', 'ride-rough': 'Ride the raft over, two at most', bridge: 'Build a bridge, twenty hours alone',
  /* why not */
  'wrong-side': 'It falls away from whoever fells it: go round to the side away from the water.',
  'needs-wood': 'Wood by the narrows: {has} of {need}.', 'needs-raft': 'By the landing: {wood} of {woods} wood, {withies} of {rods} withies.', 'four-at-it': 'Four are at it already.',
  'needs-stone': 'Stone by the narrows: {has} of {need}.', 'needs-master': 'It takes a master builder.', 'on-it': 'Somebody is on it.',
  /* what somebody is doing by themselves */
  tying: 'Tying the raft', building: 'Building the bridge', landed: 'Just over the river', 'too-high-now': 'Back from the high water',
  /* news */
  crossed: '{name} is over the river, by a way that carries more than one load.', 'raft-ready': 'A raft lies ready at the landing.', 'way-stands': 'A way over the river stands.', rising: 'The river is rising. In the morning nobody can wade.',
};
