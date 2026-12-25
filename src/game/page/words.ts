/* A `Say` made into words, and the names of what the parts only number. Nobody here is called anything but their name, and nothing is said about how long anybody lives. */
import { FEEDS, GOODS, type Good, type Goods, type Job, type Offer, type Person, type Say, type Thing, type Trait, type World } from '../types.ts';
import { PARTS } from '../parts/all.ts';
import { offers as ask } from '../offers.ts';

const GOOD: Record<Good, string> = { wood: 'wood', food: 'berries', withies: 'sticks', stone: 'stone', peat: 'peat', oil: 'oil', iron: 'iron', hide: 'leather', water: 'water', meat: 'raw meat', seed: 'tree seeds', roast: 'cooked meat', fish: 'fish' };
/** What somebody holds in the hand, wears or carries on the back, by the name the rules have for it. */
const GEAR: Record<string, string> = { line: 'fishing line', mallet: 'hammer', pack: 'backpack', yoke: 'water pole', pelt: 'fur' };
/** A word of the rules as it is shown: 'hide' is leather, and '2 wood, 1 withies' is '2 wood, 1 stick'. A name stays as it is. */
export const plain = (v: string | number): string => { const one = (x: string): string => (Object.hasOwn(GOOD, x) ? GOOD[x as Good] : Object.hasOwn(GEAR, x) ? GEAR[x] : x); return typeof v === 'number' ? String(v) : /^\d+ [a-z]+(, \d+ [a-z]+)*$/.test(v) ? v.replace(/[a-z]+/g, one) : one(v); };
/** One of them is '1 stick', '1 berry'. */
export const single = (t: string): string => t.replace(/\b1 (stick|tree seed)s\b/g, '1 $1').replace(/\b1 berries\b/g, '1 berry');
export const goodName = (g: Good): string => GOOD[g];
/** '4 wood, 2 berries', what is eaten last. */
export const holdings = (h: Goods | undefined): string => single(GOODS.filter((g) => h?.[g]).sort((a, b) => Number(!!FEEDS[a]) - Number(!!FEEDS[b])).map((g) => `${h![g]} ${GOOD[g]}`).join(', '));
export const TRAIT: Record<Trait, { name: string; is: string }> = {
  adventurous: { name: 'Adventurous', is: 'quick on their feet' }, hardy: { name: 'Hardy', is: 'hunger slows them less' }, charismatic: { name: 'Charismatic', is: 'easy to follow' },
};
export const JOB: Record<Job, string> = { forager: 'farmer', hunter: 'hunter', fisher: 'fisher', builder: 'builder', leader: 'leader' };
/** The skill that goes with each. */
export const SKILL: Record<Job, string> = { forager: 'farming', hunter: 'hunting', fisher: 'fishing', builder: 'building', leader: 'leading' };
/** Their profession, once they are it. What the town has given them for now is none. */
export const jobOf = (w: World, p: Person): string | null => { const j = ask.jobs.profession(w, p.id); return j && JOB[j]; };

export function words(s: Say): string {
  const [part, key] = s.key.split('/'); const l = (PARTS as Record<string, { part: { text?: Record<string, string> } }>)[part]?.part.text?.[key] ?? `${key.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase())}`;
  return single(l.replace(/\{(\w+)\}/g, (_, k: string) => { const v = s.with?.[k]; return v === undefined ? '' : k === 'town' && v === '' ? 'the camp' : plain(v); }).replace(/^the camp/, 'The camp')); // a town without a name is a camp
}
/** The small line below a button, the price or what it takes: in `words.ts` of a part it has the key of the button and a plus, 'lie-out' and 'lie-out+'. Empty when there is none. */
export const small = (s: Say): string => { const [part, key] = s.key.split('/'); return (PARTS as Record<string, { part: { text?: Record<string, string> } }>)[part]?.part.text?.[`${key}+`] === undefined ? '' : words({ ...s, key: `${s.key}+` as Say['key'] }); };
/** Why not, as a press on the gray button says it: with two pluses there is a longer line than fits on the button, and one for a single good goes before it, 'needs-withies++'. */
export const whyNot = (s: Say): string => { const [part, key] = s.key.split('/'); const text = (PARTS as Record<string, { part: { text?: Record<string, string> } }>)[part]?.part.text; const more = [`${key}-${s.with?.what}++`, `${key}++`].find((k) => text?.[k] !== undefined); return words(more === undefined ? s : { ...s, key: `${part}/${more}` as Say['key'] }); };
/** The small line of a square: why not, or the price: '1 wood · the torch goes out'. */
export function under(o: Offer): string {
  if (o.whyNot) return words(o.whyNot); const goods = GOODS.filter((g) => o.cost?.[g]).map((g) => `${o.cost![g]} ${goodName(g)}`).map(single).join(', '); const more = small(o.say); return goods && more ? `${goods} · ${more.replace(/^./, (c) => c.toLowerCase())}` : goods || more;
}
/** What is written while a town is planned. */
export const PLAN = {
  open: 'Build', done: 'Done', title: 'Plan the town', takes: 'What the plan takes', work: 'Costs nothing', there: 'at camp', red: 'Red will not be built', gap: 'There is a gap', round: 'No way round', away: 'Take away', stay: 'Let it stand', first: 'First', up: 'One up', down: 'One down', left: 'One left', right: 'One right',
  begin: 'Pull something on to the ground', beginKeys: 'Pull something on to the ground, or press 1 to 8', touch: 'Touch the ground and pull it into place', draw: 'Draw a line on the ground', keysPiece: 'Arrows move it, E puts it there, Q stops', keysStart: 'Arrows move the start, E begins the line', keysLine: 'Arrows draw the line, E ends it, Q stops',
  names: { shelter: 'Shelter', house: 'House', store: 'Store', barrel: 'Barrel', fire: 'Campfire', sign: 'Town sign', road: 'Road', fence: 'Fence' },
  built: { shelter: 'Shelter', basket: 'Basket', house: 'House', store: 'Store', barrel: 'Barrel', cart: 'Cart', fire: 'Campfire', sign: 'Town sign', road: 'Road', stone: 'Stone road', fence: 'Fence' },
  is: { marked: 'only marked', begun: 'half built', stands: 'stands', down: 'comes down' },
} as const;
/** How wide a text is about, in letters as wide as an n: the page asks this many times a second, and the checks have no screen. */
const wide = (t: string): number => { let n = 0; for (const c of t) n += 'ijlt.,:;\'!|'.includes(c) ? 0.55 : c === ' ' ? 0.5 : 'fr'.includes(c) ? 0.65 : 'mwMW'.includes(c) ? 1.5 : 1; return n; };
/** How many lines a text takes when so many letters go into one. */
export const linesOf = (t: string, most: number): number => { let n = t ? 1 : 0, at = 0; for (const w of t.split(' ')) { const k = wide(w); if (at && at + 0.5 + k > most) { n++; at = k; } else at += (at ? 0.5 : 0) + k; } return n; };
/** So many letters go into a line below a square button, and into one on the pages behind More and Make; and so many lines there are at most. */
export const LINE = { square: 11.5, page: 14.5, most: 2 } as const;
export const thingName = (x: Thing): string => { const [part, kind] = x.kind.split('/'); if (kind === 'loner') return String(x.n.name); if (kind === 'store') return x.n.basket ? 'Basket' : 'Store'; if (kind === 'lying') return plain(x.n.what ?? 'Something').replace(/^./, (c) => c.toUpperCase()); return (PARTS as Record<string, { part: { things?: Record<string, { label: string }> } }>)[part]?.part.things?.[kind]?.label ?? (kind === 'house' ? 'House' : kind.replace(/^./, (c) => c.toUpperCase())); };
/** 'Early morning', for a line that has no room for a clock. */
export const hourName = (h: number): string => (h < 5 ? 'Deep night' : h < 7 ? 'Dawn' : h < 11 ? 'Morning' : h < 14 ? 'Midday' : h < 17 ? 'Afternoon' : h < 18 ? 'Evening' : h < 20 ? 'Dusk' : h < 23 ? 'Night' : 'Deep night');
