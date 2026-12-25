/** The lines the `Say`s of this part point at. A button says what it takes: how long for one pair of hands, and what cannot go over. */
export const text: Record<string, string> = {
  /* the one line, by where whoever is being controlled stands */
  'way-over': 'The river cuts the valley in two. Drop the big tree over it, or build a raft.', 'way-log': 'The river cuts the valley in two. Bring four wood to its narrow place and pull a log over.', 'way-raft': 'The river cuts the valley in two. Build a raft at its bank.',
  'trunk-lies': 'A log lies over the river. Walk across it.', 'raft-lies': 'A raft is ready at the river bank. Ride it over.', 'boat-lies': 'There is a boat by the water. Row it over.', 'bridge-stands': 'There is a bridge over the river. Walk across it.',
  'one-load': 'In the pale water only one load is safe: one wood, two stones or four sticks. The river takes the rest.',
  high: 'The river is high and brown. Nobody can walk through it. It goes down the next morning.', rises: 'The river is rising. In the morning nobody can walk through it.',
  /* what a button says, and with a plus the small line below it: how long for one pair of hands, and what cannot go over */
  lay: 'Drop tree over river', 'lay+': 'No carts on it', drag: 'Pull log over river', 'drag+': 'No carts on it', roll: 'Roll the log away', 'roll+': 'Then no way over', withies: 'Cut sticks', 'withies+': 'For tying a raft', 'lay-down': 'Put down extra loads', 'lay-down+': 'River: one load is safe',
  tie: 'Build a raft', 'tie+': 'Seven hours alone', 'tie-rough': 'Build a raft', 'tie-rough+': 'Ten hours alone', ride: 'Ride the raft', 'ride+': 'Three at most', 'ride-rough': 'Ride the raft', 'ride-rough+': 'Two at most', bridge: 'Build a bridge', 'bridge+': 'Twenty hours alone',
  /* why not */
  'wrong-side': 'Stand on its other side',
  'four-at-it': 'Enough people here',
  'needs-stone': '{has} of {need} stone here', 'needs-master': 'For master builders', 'needs-master++': 'Needs a builder at level 10', 'on-it': 'Somebody is on it',
  /* what somebody is doing by themselves */
  tying: 'Building the raft', building: 'Building the bridge', landed: 'Just over the river', 'too-high-now': 'Back from the high water',
  /* news */
  crossed: '{name} is over the river. Loads can be brought over there now.', 'raft-ready': 'A raft is ready at the river bank.', 'way-stands': 'There is a way over the river now.', rising: 'The river is rising. In the morning nobody can walk through it.',
};
