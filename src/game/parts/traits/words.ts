import type { Trait, World } from '../../types.ts';

/** The lines the `Say`s of this part point at: a level that has been reached. */
export const text: Record<string, string> = {
  'adventurous-2': '{name} is known for going far.', 'adventurous-3': 'Nobody goes farther than {name}.',
  'hardy-2': '{name} is known for not giving up.', 'hardy-3': 'Nothing stops {name}.',
  'charismatic-2': 'People like to work beside {name}.', 'charismatic-3': 'People do their best beside {name}.',
};
/** What somebody is like, in a word, by level. */
export const LIKE: Record<Trait, readonly [string, string, string]> = {
  adventurous: ['Adventurous', 'Very adventurous', 'As adventurous as can be'],
  hardy: ['Hardy', 'Very hardy', 'As hardy as can be'],
  charismatic: ['Charismatic', 'Very charismatic', 'As charismatic as can be'],
};
/** What it costs, and what makes it grow. */
export const ABOUT: Record<Trait, { price: string; grows: string }> = {
  adventurous: { price: 'Gets hurt more', grows: 'by work far from home' },
  hardy: { price: 'Eats a second meal every few days', grows: 'by full days and work after dark' },
  charismatic: { price: 'A little slower at work alone', grows: 'by work beside others' },
};
/** What it is good for at a level. What only comes with another part is said once that part is there. */
export function goodAt(t: Trait, level: 1 | 2 | 3, rules: World['rules']): string[] {
  if (t === 'adventurous') return ['Walks faster'];
  if (t === 'charismatic') return ['Those beside them work quicker', ...(rules.lead ? ['More come along when asked'] : [])];
  return ['Hunger slows them less', ...(rules.work ? ['Works on past dusk'] : []), ...(level > 1 && rules.homes ? [level > 2 ? 'A night outside does no harm' : 'One bad night does no harm'] : [])];
}
