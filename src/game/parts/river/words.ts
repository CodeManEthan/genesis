/** The lines the `Say`s of this part point at. A button says what it takes: how long for one pair of hands, and what cannot go over. */
export const text: Record<string, string> = {
  /* the one line, by where whoever is being controlled stands */
  'way-over': 'The river cuts the valley in two. Find a way over that carries more than one load.',
  'trunk-lies': 'A log lies over the river. Walk across it.', 'raft-lies': 'A raft is ready at the river bank. Ride it over.', 'boat-lies': 'There is a boat by the water. Row it over.', 'bridge-stands': 'There is a bridge over the river. Walk across it.',
  'one-load': 'In the pale water only one load is safe. The river takes the rest.',
  'too-high': 'The river is high. Nobody can walk through it before the next morning.',
  /* what a button says, and with a plus the small line below it: how long for one pair of hands, and what cannot go over */
  lay: 'Drop tree over river', 'lay+': 'To walk on, but no carts', drag: 'Pull log over river', 'drag+': 'To walk on, but no carts', roll: 'Roll the log away', 'roll+': 'Then nobody can cross on it', withies: 'Cut twigs', 'withies+': 'For tying a raft', 'lay-down': 'Put down extra loads', 'lay-down+': 'Only one load is safe in the river',
  tie: 'Build a raft', 'tie+': 'Seven hours alone', ride: 'Ride the raft', 'ride+': 'Three at most', 'ride-rough': 'Ride the raft', 'ride-rough+': 'Two at most', bridge: 'Build a bridge', 'bridge+': 'Twenty hours alone',
  /* why not */
  'wrong-side': 'Stand on its other side',
  'needs-wood': 'Needs {need} wood, {has} here', 'needs-raft': 'Here: {wood} of {woods} wood, {withies} of {rods} twigs', 'four-at-it': 'Enough people here',
  'needs-stone': 'Needs {need} stone, {has} here', 'needs-master': 'Needs a master builder', 'on-it': 'Somebody is on it',
  /* what somebody is doing by themselves */
  tying: 'Building the raft', building: 'Building the bridge', landed: 'Just over the river', 'too-high-now': 'Back from the high water',
  /* news */
  crossed: '{name} is over the river. The way there carries more than one load.', 'raft-ready': 'A raft is ready at the river bank.', 'way-stands': 'There is a way over the river now.', rising: 'The river is rising. In the morning nobody can walk through it.',
};
