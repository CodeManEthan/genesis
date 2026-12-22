import { pickOf } from '../../core.ts';

/** The lines the `Say`s of this part point at. */
export const text: Record<string, string> = {
  meet: 'Get the two together.',
  met: '{a} and {b} have met.',
  carry: 'Carry {name} to a bed or a fire',
  carried: 'Carried {name} home.',
  fetching: 'Going to fetch {name}',
  feeding: 'Taking food to {name}',
  nowhere: 'There is no bed and no burning fire to carry them to.',
  pulling: 'Let go of the shaft first.',
  down: '{name} is down and cannot walk.',
  mended: '{name} is on their feet again.',
  hungry: '{name} has had nothing to eat.',
  starved: 'Went without food for too long.',
  'lay-out': 'Lay out all night, away from any bed or fire.',
  died: '{name} has died.',
  came: '{name} has come to live in {town}.',
};

/** What people here are called. */
export const NAMES: readonly string[] = [
  'Wren', 'Ash', 'Rowan', 'Linden', 'Hazel', 'Robin', 'Sorrel', 'Finch', 'Bryn', 'Marlow', 'Tansy', 'Perrin', 'Isley', 'Corin', 'Merle', 'Quill',
  'Sage', 'Teasel', 'Alder', 'Bracken', 'Ember', 'Fern', 'Heron', 'Jory', 'Kestrel', 'Lark', 'Moss', 'Nettle', 'Oriel', 'Pip', 'Reed', 'Sparrow',
  'Thorne', 'Umber', 'Vale', 'Willow', 'Yarrow', 'Arden', 'Birch', 'Clover', 'Dale', 'Elder', 'Flint', 'Gale', 'Hollis', 'Ives', 'Juniper', 'Larkin',
];
/** One name by chance that none of `taken` has, as long as there is one. */
export function nameFor(seed: number, what: string, when: number, taken: readonly string[] = []): string {
  const free = NAMES.filter((n) => !taken.includes(n)); const l = free.length ? free : NAMES; return l[pickOf(seed, 'life/name', what, when, l.length)];
}
/** The two for `life/begin`, and for `life/begin-again` on a later day. */
export function firstNames(seed: number, day = 0): [string, string] { const a = nameFor(seed, 'first', day); return [a, nameFor(seed, 'second', day, [a])]; }
/** What the same two look like: two different ones of the four looks from 0 to 3. */
export function firstLooks(seed: number, day = 0): [number, number] { const a = pickOf(seed, 'life/look', 'first', day, 4); return [a, (a + 1 + pickOf(seed, 'life/look', 'second', day, 3)) % 4]; }
