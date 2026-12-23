/** The lines the `Say`s of this part point at. */
export const text: Record<string, string> = {
  /* what the core says in this part's name */
  back: 'Going back to the others', work: 'Working with the others',
  /* what somebody of a squad is doing */
  fell: 'Cutting down trees with the others', forage: 'Picking berries with the others', carry: 'Carrying with the others', act: 'Working with the others', lift: 'Picking up a load with the others', put: 'Putting down a load with the others',
  'lay-down': 'Putting down what the river would take', wait: 'Waiting for the others', home: 'Going in before dark',
  /* what the squad does when nobody is with it to say */
  'goes-none': 'They do as {name} does. When {name} is left alone, they go home.', 'goes-fell': 'When {name} is left alone, the squad goes on cutting down trees by {where}.', 'goes-fell-lies': 'When {name} is left alone, the squad goes on cutting down trees by {where}. The wood stays there.', 'goes-forage': 'When {name} is left alone, the squad goes on picking berries by {where}.',
  'goes-carry': 'When {name} is left alone, the squad goes on carrying {what} to {where}.', 'goes-act': 'When {name} is left alone, the squad finishes the work by {where}.', 'goes-go': 'When {name} is left alone, the squad goes to {where} and stays.', 'goes-hold': 'When {name} is left alone, the squad stays by {where}.',
  /* the same for a squad nobody steers */
  'is-none': 'Back to what the town needs', 'is-fell': 'Cutting down trees by {where}', 'is-fell-lies': 'Cutting down trees by {where}. The wood stays there', 'is-forage': 'Picking berries by {where}', 'is-carry': 'Carrying {what} to {where}', 'is-act': 'Working by {where}', 'is-go': 'On the way to {where}', 'is-hold': 'Staying by {where}', 'is-apart': 'Home for the night. Together again in the morning', 'is-with': 'Going with {name}\'s squad',
  /* the question */
  should: 'Should {name} lead?',
  /* why somebody does not come along: it stands small on the button */
  'too-far': 'Too far away', young: 'Still a child', 'is-down': 'Cannot walk', steered: 'Somebody is with {name} already', 'in-squad': 'With somebody else', hungry: 'Too hungry', weak: 'Not well enough', away: 'Away with others', follows: '{name} follows somebody else', full: 'No more will follow {name}', behind: 'Already with this squad', 'no-way': 'No way there', nobody: 'Nobody there is free', 'no-leader': 'No leader is free here',
  /* news */
  'came-home': '{name}\'s squad came home.', finished: '{name}\'s squad is done.', leads: '{name} is a leader now.', 'leads-no-more': '{name} is no leader any more.',
  /* why */
  hurt: '{who} got hurt.', fallen: '{who} cannot walk.', died: '{who} died.', 'no-tree': 'No trees are left there.', 'no-berries': 'No berries grow there.', 'all-carried': 'All the {what} is at {where} now.', 'nowhere-to-put': 'There is no room left for the {what}.', 'work-done': 'The work by {where} is done.', lacking: 'Something is missing for the work by {where}.', 'no-leader-left': 'Nobody is left to lead it.',
};
/** The places of a land in the middle of a line. */
export const WHERE: Record<string, string> = { home: 'the first houses', landing: 'the river bank', narrows: 'the narrow river', shallows: 'the shallow water', over: 'the far river bank', thicket: 'the berry bushes', den: 'the far woods', crag: 'the rocks', bog: 'the swamp', water: 'the black water', tower: 'the old tower', meadow: 'the far meadow', camp: 'the camp' };
