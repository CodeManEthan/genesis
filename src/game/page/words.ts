/* A `Say` made into words, and the names of what the parts only number. Nobody here is called anything but their name, and nothing is said about how long anybody lives. */
import { FEEDS, GOODS, type Good, type Goods, type Job, type Person, type PlaceName, type Say, type Thing, type Trait } from '../types.ts';
import { PARTS } from '../parts/all.ts';

const GOOD: Record<Good, string> = { wood: 'wood', food: 'food', withies: 'twigs', stone: 'stone', peat: 'peat', oil: 'oil', iron: 'iron', hide: 'leather', water: 'water', meat: 'meat' };
/** What somebody holds in the hand, wears or carries on the back, by the name the rules have for it. */
const GEAR: Record<string, string> = { line: 'fishing line', mallet: 'hammer', pack: 'backpack', yoke: 'water pole', pelt: 'fur' };
/** A word of the rules as it is shown: 'hide' is leather, and '2 wood, 1 withies' is '2 wood, 1 twigs'. A name stays as it is. */
export const plain = (v: string | number): string => { const one = (x: string): string => (Object.hasOwn(GOOD, x) ? GOOD[x as Good] : Object.hasOwn(GEAR, x) ? GEAR[x] : x); return typeof v === 'number' ? String(v) : /^\d+ [a-z]+(, \d+ [a-z]+)*$/.test(v) ? v.replace(/[a-z]+/g, one) : one(v); };
/** One of them is 'one twig'. */
export const single = (t: string): string => t.replace(/\b1 twigs\b/g, '1 twig');
export const goodName = (g: Good): string => GOOD[g];
/** '4 wood, 2 food', what is eaten last. */
export const holdings = (h: Goods | undefined): string => single(GOODS.filter((g) => h?.[g]).sort((a, b) => Number(!!FEEDS[a]) - Number(!!FEEDS[b])).map((g) => `${h![g]} ${GOOD[g]}`).join(', '));
export const TRAIT: Record<Trait, { name: string; is: string }> = {
  adventurous: { name: 'Adventurous', is: 'quick on their feet' }, hardy: { name: 'Hardy', is: 'hunger slows them less' }, charismatic: { name: 'Charismatic', is: 'easy to follow' },
};
export const JOB: Record<Job, string> = { forager: 'gatherer', hunter: 'hunter', fisher: 'fisher', builder: 'builder' };
/** What they were asked to take up, else what they have done most. */
export const jobOf = (p: Person): string | null => { if (p.aim) return JOB[p.aim]; let best: Job | null = null; for (const k in p.practice) if ((p.practice[k as Job] ?? 0) > (best ? p.practice[best]! : 0)) best = k as Job; return best && JOB[best]; };
export const PLACE: Partial<Record<PlaceName, string>> = { shallows: 'The shallow water', crag: 'The rocks', bog: 'The swamp', water: 'The black water', tower: 'The old tower', meadow: 'The far meadow', camp: 'The camp' };

PLACE.den = 'The far wood';

export function words(s: Say): string {
  const [part, key] = s.key.split('/'); const l = (PARTS as Record<string, { part: { text?: Record<string, string> } }>)[part]?.part.text?.[key] ?? `${key.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase())}`;
  return single(l.replace(/\{(\w+)\}/g, (_, k: string) => { const v = s.with?.[k]; return v === undefined ? '' : plain(v); }));
}
/** The small line below a button, the price or what it takes: in `words.ts` of a part it has the key of the button and a plus, 'lie-out' and 'lie-out+'. Empty when there is none. */
export const small = (s: Say): string => { const [part, key] = s.key.split('/'); return (PARTS as Record<string, { part: { text?: Record<string, string> } }>)[part]?.part.text?.[`${key}+`] === undefined ? '' : words({ ...s, key: `${s.key}+` as Say['key'] }); };
export const thingName = (x: Thing): string => { const [part, kind] = x.kind.split('/'); if (kind === 'lying') return plain(x.n.what ?? 'Something').replace(/^./, (c) => c.toUpperCase()); return (PARTS as Record<string, { part: { things?: Record<string, { label: string }> } }>)[part]?.part.things?.[kind]?.label ?? (kind === 'house' ? 'House' : kind.replace(/^./, (c) => c.toUpperCase())); };
/** 'Early morning', for a line that has no room for a clock. */
export const hourName = (h: number): string => (h < 5 ? 'Deep night' : h < 7 ? 'Dawn' : h < 11 ? 'Morning' : h < 14 ? 'Midday' : h < 17 ? 'Afternoon' : h < 18 ? 'Evening' : h < 20 ? 'Dusk' : h < 23 ? 'Night' : 'Deep night');
