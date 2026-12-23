/** The lines the `Say`s of this part point at. */
export const text: Record<string, string> = {
  /* what the core says in this part's name */
  back: 'Going back to the others', work: 'At work with the others',
  /* what somebody of a squad is doing */
  fell: 'Felling with the others', forage: 'Picking berries with the others', carry: 'Carrying with the others', act: 'At work with the others', lift: 'Taking up a load with the others', put: 'Laying down a load with the others',
  'lay-down': 'Laying down what the river would take', wait: 'Waiting for the others', home: 'Going in before dark',
  /* what the squad does when nobody is with it to say */
  'goes-none': 'They do as {name} does. When nobody steers {name}, they go home.', 'goes-fell': 'When nobody steers {name}, the squad goes on felling by {where}.', 'goes-fell-lies': 'When nobody steers {name}, the squad goes on felling by {where}. The wood is left lying there.', 'goes-forage': 'When nobody steers {name}, the squad goes on picking berries by {where}.',
  'goes-carry': 'When nobody steers {name}, the squad goes on carrying {what} to {where}.', 'goes-act': 'When nobody steers {name}, the squad finishes the work by {where}.', 'goes-go': 'When nobody steers {name}, the squad goes to {where} and stays.', 'goes-hold': 'When nobody steers {name}, the squad stays by {where}.',
  /* the same for a squad nobody steers */
  'is-none': 'Back to what the town needs', 'is-fell': 'Felling by {where}', 'is-fell-lies': 'Felling by {where}. The wood is left lying there', 'is-forage': 'Picking berries by {where}', 'is-carry': 'Carrying {what} to {where}', 'is-act': 'At work by {where}', 'is-go': 'On the way to {where}', 'is-hold': 'Staying by {where}', 'is-apart': 'In for the night. Together again in the morning', 'is-with': 'Going with {name}\'s squad',
  /* the question */
  should: 'Should {name} lead?',
  /* why somebody does not come along */
  'too-far': '{name} is too far off to hear.', young: '{name} is still a child.', 'is-down': '{name} cannot walk.', steered: 'Somebody is with {name} already.', 'in-squad': '{name} goes with somebody else.', hungry: '{name} is too hungry.', weak: '{name} is not well enough.', away: '{name} is away with others.', follows: '{name} goes with others and asks nobody along.', full: 'No more would follow {name}.', behind: '{name} goes with this squad already.', 'no-way': 'There is no way there.', nobody: 'Nobody there is free to come.', 'no-leader': 'Whoever could lead is out already, or not here.',
  /* news */
  'came-home': '{name}\'s squad came home.', finished: '{name}\'s squad is done.', leads: '{name} leads from now on.', 'leads-no-more': '{name} leads no more.',
  /* why */
  hurt: '{who} lost health.', fallen: '{who} cannot walk.', died: '{who} died.', 'no-tree': 'No tree is left to fell there.', 'no-berries': 'No berries grow there.', 'all-carried': 'All the {what} was taken to {where}.', 'nowhere-to-put': 'There is no room left for the {what}.', 'work-done': 'The work by {where} is done.', lacking: 'Goods are lacking for the work by {where}.', 'no-leader-left': 'Nobody is left to lead it.',
};
/** The places of a land in the middle of a line. */
export const WHERE: Record<string, string> = { home: 'the first houses', landing: 'the landing', narrows: 'the narrows', shallows: 'the shallows', over: 'the far landing', thicket: 'the thicket', den: 'the far wood', crag: 'the crag', bog: 'the bog', water: 'the black water', tower: 'the old tower', meadow: 'the far meadow', camp: 'the camp' };
