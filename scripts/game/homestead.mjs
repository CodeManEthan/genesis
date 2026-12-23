// A place that is lived in, for checks that are about something else than the beginning: what a world used to begin with. A store with a little food, a house with three beds, a fire that burns until dusk, and a name.
// It is put into the world past the log, so whoever lives a log again lays it out again at the same tick.
import * as G from '../../dist/game/checks.js';

/** `lay`: what puts it there, for a world that is not in this process. `pile`: a second store by the camp, with food and wood, and a fire. `met`: the two have met already. */
export function homestead(w, bag = { parts: G.parts, refused: [], flow: {} }, { name = 'Alderford', house = true, fire = true, pile = false, met = false, holds = { food: 2 } } = {}, lay = (part, l) => G.apply(w, part, l, bag)) {
  const land = 'l0_0'; const t = Object.values(w.towns)[0]; const { home, camp } = w.lands[land].survey.places; const at = (c) => G.stand(w, land, c); const put = lay; const dusk = (Math.floor(w.t / G.DAY) * G.DAY) + 12 * G.HOUR;
  const store = `x${w.next}`; put('life', [{ do: 'thing', kind: 'life/store', land, at: at(home), more: { town: t.id, room: G.ROOM.store, holds: { ...holds } } }, { do: 'town', id: t.id, set: { store, at: at(home) } }]); put('homes', [{ do: 'town', id: t.id, set: { name } }]);
  let roof = null; if (house) { const c = G.houseSpot(w, land); roof = `x${w.next}`; put('homes', [{ do: 'thing', kind: 'homes/house', land, at: c ?? at(home - 3 * G.WIDE), more: { town: t.id, beds: 3, light: { r: 3, to: -1 }, ...(c === null ? {} : { shut: G.wallsOf(c), door: G.doorOf(c) }) } }]); }
  if (fire) put('hands', [{ do: 'thing', kind: 'hands/fire', land, at: at(home + 2), more: { town: t.id, light: { r: 7, to: dusk } } }]);
  let second = null; if (pile) { second = `x${w.next}`; put('life', [{ do: 'thing', kind: 'life/store', land, at: at(camp), more: { town: t.id, room: G.ROOM.store, holds: { food: 4, wood: 4 } } }]); put('hands', [{ do: 'thing', kind: 'hands/fire', land, at: at(camp + 2), more: { town: t.id, light: { r: 7, to: dusk } } }]); }
  if (met) put('life', [{ do: 'slice', value: { ...w.slices.life, met: 1 } }]);
  return { town: t.id, store, house: roof, pile: second };
}
