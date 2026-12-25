import type { Trait, World } from '../../types.ts';

/** The lines the `Say`s of this part point at: a level that has been reached. */
export const text: Record<string, string> = {
  'adventurous-5': '{name} is known for going far.', 'adventurous-10': 'Nobody goes farther than {name}.',
  'hardy-5': '{name} is known for not giving up.', 'hardy-10': 'Nothing stops {name}.',
  'charismatic-5': 'People like to work beside {name}.', 'charismatic-10': 'People do their best beside {name}.',
};
/** What it costs, and what makes it grow. */
export const ABOUT: Record<Trait, { price: string; grows: string }> = {
  adventurous: { price: 'Gets hurt more', grows: 'by work far from home' },
  hardy: { price: 'Eats a second meal every few days', grows: 'by full days and work after dark' },
  charismatic: { price: 'A little slower at work alone', grows: 'by work beside others, bringing a group home, and finding people' },
};
/** What it is good for at a level. What only comes with another part is said once that part is there. `leading`: past 5 in it nobody more comes along for what they are like. */
export function goodAt(t: Trait, level: number, rules: World['rules'], leading = 1): string[] {
  if (t === 'adventurous') return ['Walks faster', ...(level > 4 && rules.night ? ['Walks on through the night'] : [])];
  if (t === 'charismatic') return ['Those beside them work quicker', ...(rules.lead && leading < 6 ? [`Can take ${level > 9 ? 'three' : level > 4 ? 'two' : 'one'} more along than others`] : []), ...(rules.jobs ? ['Can become a leader'] : [])];
  return ['Hunger slows them less', ...(rules.work ? ['Works on past dusk'] : []), ...(level > 4 && rules.homes ? [level > 9 ? 'A night outside does no harm' : 'One bad night does no harm'] : [])];
}
