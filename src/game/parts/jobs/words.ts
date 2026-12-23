/** The lines the `Say`s of this part point at. */
export const text: Record<string, string> = {
  /* what a button says, and with a plus the small line below it */
  line: 'Catch fish', snare: 'Set traps', mend: 'Fix this house', 'mend+': 'Then it has one more bed', draught: 'Give {name} medicine', 'draught+': 'Then they can walk again', bow: 'Make a bow', 'bow-out': 'Make a bow', 'bow-out+': 'The torch goes out', 'bow-spear': 'Make a bow', 'bow-spear+': 'Puts down the spear', boat: 'Build a boat', net: 'Make a big net', well: 'Dig a well', longhouse: 'Build a long house',
  row: 'Row over river', 'row-with': 'Row with {name}', 'row-with+': 'Over the river', stow: 'Put {what} in boat',
  /* why not */
  'arms-full': 'Hands full', 'fished-out': 'No fish left until morning', 'no-game': 'No animals left until morning',
  'only-forager': 'Needs a master gatherer', 'only-hunter': 'Needs a master hunter', 'only-fisher': 'Needs a master fisher', 'only-builder': 'Needs a master builder', 'only-good': 'Needs a good builder',
  short: 'Needs {need}. Here: {has}', 'one-a-day': 'Already made one today', 'no-room': 'No room here', 'no-cart': 'No carts in the boat', 'no-shore': 'Nowhere to land over there', 'has-net': 'There is a net already',
  /* what somebody is doing */
  fishing: 'Out fishing', snaring: 'Checking the traps', mending: 'Fixing a rough house', brewing: 'Bringing medicine', making: 'Doing master work', emptying: 'Emptying the big net',
  /* what has happened */
  'good-forager': '{name} is a good gatherer now.', 'good-hunter': '{name} is a good hunter now.', 'good-fisher': '{name} is a good fisher now.', 'good-builder': '{name} is a good builder now.', 'good-many': '{n} people in {town} are good at their work now.',
  'master-forager': '{name} is a master gatherer now, and can make medicine.', 'master-hunter': '{name} is a master hunter now, and can make a bow.', 'master-fisher': '{name} is a master fisher now, and can build a boat and make a big net.', 'master-builder': '{name} is a master builder now, and can build a well, a long house and a stone bridge.', 'master-many': '{n} people in {town} are masters now.',
  'lost-forager': '{name} was the only master gatherer in {town}. Nobody there can make medicine now.', 'lost-hunter': '{name} was the only master hunter in {town}. Nobody there can make a bow now. The bows they have are still there.',
  'lost-fisher': '{name} was the only master fisher in {town}. Nobody there can build a boat or make a big net now. Those they have are still there.', 'lost-builder': '{name} was the only master builder in {town}. Nobody there can build a well, a long house or a stone bridge now. Those that were built still stand.',
  woken: '{name} got medicine and is up again.', drank: 'Got medicine.', 'boat-ready': 'A boat is ready.', 'bow-ready': '{name} has made a bow.', hauled: 'The big net is full: {n} loads of fish lie beside it.', 'net-ready': 'The big net is in the water.', 'well-ready': 'There is water in the new well.', 'longhouse-ready': 'A long house stands in {town}.', 'longhouse-alone': 'A long house stands. Anybody can use it.',
};
