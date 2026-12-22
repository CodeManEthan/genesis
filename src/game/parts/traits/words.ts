import type { Trait, World } from '../../types.ts';

/** The lines the `Say`s of this part point at: a level that has been reached. */
export const text: Record<string, string> = {
  'adventurous-2': '{name} is known for going far.', 'adventurous-3': 'Nobody goes farther than {name}.',
  'hardy-2': '{name} is known for keeping on.', 'hardy-3': 'Nothing wears {name} down.',
  'charismatic-2': 'People like to work beside {name}.', 'charismatic-3': 'People do their best beside {name}.',
};
/** What somebody is like, in a word, by level. */
export const LIKE: Record<Trait, readonly [string, string, string]> = {
  adventurous: ['Adventurous', 'Very adventurous', 'As adventurous as they come'],
  hardy: ['Hardy', 'Very hardy', 'As hardy as they come'],
  charismatic: ['Charismatic', 'Very charismatic', 'As charismatic as they come'],
};
/** What shows it on the body, what it costs, and what makes it grow. */
export const ABOUT: Record<Trait, { sign: string; price: string; grows: string }> = {
  adventurous: { sign: 'a feather', price: 'Every hurt goes deeper', grows: 'by work far from home' },
  hardy: { sign: 'bare arms', price: 'Eats a second meal every few days', grows: 'by full days, more by work after dark' },
  charismatic: { sign: 'a sash', price: 'Slower at work with nobody beside them', grows: 'by work beside others' },
};
/** What it is good for at a level. What only comes with another part is said once that part is there. */
export function goodAt(t: Trait, level: 1 | 2 | 3, rules: World['rules']): string[] {
  if (t === 'adventurous') return ['Walks faster'];
  if (t === 'charismatic') return ['Whoever works beside them is quicker', ...(rules.lead ? ['More people come along when asked'] : [])];
  return ['Hunger slows them less', ...(rules.work ? ['Works on past dusk'] : []), ...(level === 3 && rules.homes ? ['A night in the open does them no harm'] : level > 1 && rules.homes ? ['One bad night does not wear them out'] : [])];
}
