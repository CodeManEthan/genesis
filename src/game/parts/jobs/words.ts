/** The lines the `Say`s of this part point at. */
export const text: Record<string, string> = {
  /* what a button says, and with a plus the small line below it */
  line: 'Catch fish', snare: 'Set traps', mend: 'Fix this house', 'mend+': 'Gives one more bed', bow: 'Make a bow', 'well-on': 'Finish the well', 'longhouse-on': 'Finish the long house', boat: 'Build a boat', net: 'Make a big net', well: 'Dig a well', longhouse: 'Build a long house',
  row: 'Row over river', 'row-with': 'Row with {name}', 'row-with+': 'Over the river', stow: 'Put {what} in boat',
  /* why not */
  'fished-out': 'No more fish today', 'no-game': 'No animals left today',
  'only-forager': 'Needs a farmer', 'only-hunter': 'Needs a hunter', 'only-fisher': 'Needs a fisher', 'only-builder': 'Needs a builder', 'only-smith': 'Needs a blacksmith',
  'best-forager': 'For master farmers', 'best-hunter': 'For master hunters', 'best-fisher': 'For master fishers', 'best-builder': 'For master builders',
  'best-forager++': 'Needs a farmer at level 10', 'best-hunter++': 'Needs a hunter at level 10', 'best-fisher++': 'Needs a fisher at level 10', 'best-builder++': 'Needs a builder at level 10',
  'level-forager': 'Needs level 5 in farming', 'level-hunter': 'Needs level 5 in hunting', 'level-fisher': 'Needs level 5 in fishing', 'level-builder': 'Needs level 5 in building', 'level-leader': 'Needs level 5 in leading', 'level-smith': 'Needs level 5 in toolmaking', 'needs-charisma': 'Needs somebody charismatic',
  'has-well': 'A well is near', 'no-room': 'No room here', 'no-cart': 'No carts in the boat', 'no-shore': 'Nowhere to land', 'has-net': 'There is a net already',
  /* what somebody is doing */
  fishing: 'Out fishing', snaring: 'Checking the traps', mending: 'Fixing a rough house', making: 'Making something special', emptying: 'Emptying the big net',
  /* what has happened */
  'is-forager': '{name} is a farmer now.', 'is-hunter': '{name} is a hunter now, and can make a bow.', 'is-fisher': '{name} is a fisher now, and can build a boat.', 'is-builder': '{name} is a builder now, and can build good houses.', 'is-leader': '{name} is a leader now.', 'is-smith': '{name} is a blacksmith now, and can make iron tools at a forge.', 'is-many': '{n} people in {town} have a profession now.',
  'can-forager': '{name} is at level 5 in farming, and could be a farmer.', 'can-hunter': '{name} is at level 5 in hunting, and could be a hunter.', 'can-fisher': '{name} is at level 5 in fishing, and could be a fisher.', 'can-builder': '{name} is at level 5 in building, and could be a builder.', 'can-leader': '{name} is at level 5 in leading.', 'can-smith': '{name} is at level 5 in toolmaking, and could be a blacksmith.', 'can-many': '{n} people in {town} are at level 5 now, and could take up a profession.',
  'master-forager': '{name} is a master farmer now.', 'master-hunter': '{name} is a master hunter now.', 'master-fisher': '{name} is a master fisher now, and can make a big net.', 'master-builder': '{name} is a master builder now, and can build a well, a long house and a stone bridge.', 'master-leader': '{name} is a master leader now.', 'master-smith': '{name} is a master blacksmith now. Their tools last longest.', 'master-many': '{n} people in {town} are masters now.',
  'lost-forager': '{name} was the only master farmer in {town}.', 'lost-hunter': '{name} was the only master hunter in {town}.',
  'lost-fisher': '{name} was the only master fisher in {town}. Nobody there can make a big net now. Those they have are still there.', 'lost-builder': '{name} was the only master builder in {town}. Nobody there can build a well, a long house or a stone bridge now. Those that were built still stand.',
  'boat-ready': 'A boat is ready.', 'bow-ready': '{name} has made a bow.', hauled: 'The big net is full: {n} fish lie beside it.', 'net-ready': 'The big net is in the water.', 'well-ready': 'There is water in the new well.', 'longhouse-ready': 'A long house stands in {town}.', 'longhouse-alone': 'A long house stands. Anybody can use it.',
};
