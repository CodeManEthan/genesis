/* The wolves' wood: two wolves on the far bank, what light does to them, and four ways to settle it. */
import {
  HIGH, HOUR, WIDE,
  type Act, type Cell, type Effect, type Goal, type Good, type Goods, type Kind, type LandId, type Offer, type Part, type Person, type PersonId, type Plan, type Say, type Step, type Survey, type Task, type Thing, type ThingId, type Tick, type Town, type World,
} from '../../types.ts';
import { EDIBLE, HEAD, along, apart2, dayOf, gridOf, heartOf, hourOf, isDark, isGrown, lampsOf, litAt, mayWorsen, near as nearLands, openAt, peopleIn, pickOf, placeOf, reach, sideOf, stand, steered, storeBy, storesOf, thingsOf, whereIs } from '../../core.ts';
import { fencesIn, isRoof } from '../../building.ts';
import { harms, quiet, threatens } from '../../closed.ts';
import { FULL, armed, felled, free, frees, full, has as hasTool, needs, noAxe } from '../../having.ts';
import { offers as others } from '../../offers.ts';
import { text } from './words.ts';

/* The bank they have threatens whoever is left there, open or closed alike: closed.ts says so, and that on this side nobody is hurt while the game is closed. Where nobody looks they hunt by the hour. */

/* ---- how hard they are. Seconds in the dark ---- */
const GROWL = 10; const BITE = 28; const AGAIN = 20; // a growl, the first bite, every one after it
const WARM = 48; const SELDOM = 40; // the first bite through a hide, a pelt or a coat, and the later ones through a pelt or a coat
const SECOND = 20; // ticks
const EYES = 8; const CLOSE = 5; // cells off, with eyes only and after the growl
const SIDE = 3; // but no further than this to the left or the right: a phone shows four, and nobody is warned by what they can't see
const RESTS = HOUR; // after somebody went down
const LOOKS = 80; // ticks they look at whoever got into light, before they turn to somebody else
const LINGER = 160; // ticks they stay and watch the edge of a light

/* ---- the sizes of things ---- */
const BURNS = 6600; const LOW = HOUR; const POST = 3; const ARMS = 2; const SMOKE = 9; const BLOCK = 3; const TIMBER = 10; const GREATS = 6;
const STEP = 1600; // hundredths of a tick a second: a cell every 8 ticks
const EDGE = 196; const OVER = 128; const HOUSES = 72; // squared cells: behind the lights; about the narrows; never this near a town, or a store before the two have met

const HOME: LandId = 'l0_0';
/** `state`: 0 they have the bank, 1 they are kept behind light, 2 they are shut out of the den, 3 they are gone. `who`: seconds each person has been in reach. `prints`: 1 once they have been over the river. `warned`: it has been said once what this area does to whoever is left there. */
export interface Rec { state: 0 | 1 | 2 | 3; who: Record<PersonId, number>; rest: Tick; prints: 0 | 1; warned?: 1 }
export type Slice = Record<LandId, Rec>;
const NONE: Slice = {};
export const sliceOf = (w: Readonly<World>): Slice => (w.slices.wolves as Slice | undefined) ?? NONE;
const keep = (w: World, land: LandId, r: Partial<Rec>): Effect => ({ do: 'slice', value: { ...sliceOf(w), [land]: { ...sliceOf(w)[land], ...r } } });
const say = (key: string, more?: Say['with']): Say => ({ key: `wolves/${key}`, ...(more ? { with: more } : {}) });
const no = (id: string): number => Number(id.slice(1));
const burns = (w: World, x: Thing): boolean => !!x.light && (x.light.to < 0 || x.light.to > w.t);
const at = (u: number, v: number): Cell => v * WIDE + u;

/* ---- what the land has, worked out once for each survey ---- */
interface Wood { den: Cell; bank: Set<Cell>; spots: Cell[]; greats: Survey['trees']; legs: Cell[]; edge: Cell; lair: Cell; prints: Cell | null }
const woods = new WeakMap<Survey, Wood | null>();
/** The den, the dry ground that hangs together with it, and what lies in it: the three spots for lights, the great trees, the places they walk between. Null when the land has no den. */
export function woodOf(w: Readonly<World>, land: LandId): Wood | null {
  const s = w.lands[land].survey; const had = woods.get(s); if (had !== undefined) return had; const { den: hole, over, narrows } = s.places; if (hole === undefined) { woods.set(s, null); return null; }
  const g = gridOf(w, land).ground; const dry = (c: Cell): boolean => g[c] === '.' || g[c] === 'w' || g[c] === ';'; const side = sideOf(w, land, hole);
  const close = (c: Cell, ok: (x: Cell) => boolean): Cell | null => { let best: Cell | null = null; let bd = 1e9; const u = c % WIDE; const v = Math.floor(c / WIDE); /* in rings, until no nearer one can come; of two as near the smaller number */ for (let r = 0; r < Math.max(WIDE, HIGH) && r * r <= bd; r++) for (let b = Math.max(0, v - r); b <= Math.min(HIGH - 1, v + r); b++) { const step = r && Math.abs(b - v) !== r ? 2 * r : 1; for (let a = u - r; a <= u + r; a += step) { if (a < 0 || a >= WIDE) continue; const x = b * WIDE + a; const d = apart2(x, c); if ((d < bd || (d === bd && best !== null && x < best)) && ok(x)) { best = x; bd = d; } } } return best; };
  const den = dry(hole) ? hole : close(hole, (x) => dry(x) && sideOf(w, land, x) === side) ?? hole;
  const bank = new Set<Cell>([den]); const got = new Uint8Array(WIDE * HIGH); got[den] = 1; const grow = (x: Cell): void => { if (!got[x] && dry(x) && sideOf(w, land, x) === side) { got[x] = 1; bank.add(x); } }; for (const c of bank) { const u = c % WIDE; if (u < WIDE - 1) grow(c + 1); if (u > 0) grow(c - 1); if (c < WIDE * (HIGH - 1)) grow(c + WIDE); if (c >= WIDE) grow(c - WIDE); }
  const on = (c: Cell): Cell => (got[c] ? c : close(c, (x) => got[x] > 0) ?? den); const du0 = den % WIDE; const dv0 = Math.floor(den / WIDE); const inside = (u: number, v: number): Cell => at(Math.max(2, Math.min(WIDE - 3, u)), Math.max(2, Math.min(HIGH - 3, v)));
  const to = over ?? narrows ?? at(WIDE >> 1, HIGH >> 1); const du = (to % WIDE) - du0; const dv = Math.floor(to / WIDE) - dv0; const across = Math.abs(du) >= Math.abs(dv); const way = across ? Math.sign(du) || 1 : Math.sign(dv) || 1;
  const spots: Cell[] = []; for (const k of [-7, 0, 7]) { const c = across ? inside(du0 + 10 * way, dv0 + k) : inside(du0 + k, dv0 + 10 * way); const x = close(c, (y) => got[y] > 0 && spots.every((z) => apart2(z, y) >= 16)); spots.push(x ?? on(c)); }
  const seen = new Set<Cell>(); const greats: Survey['trees'] = []; for (const t of s.trees.filter((x) => x[2] && bank.has(x[1]) && apart2(x[1], den) > 4).sort((a, b) => apart2(a[1], den) - apart2(b[1], den) || a[0] - b[0])) if (greats.length < GREATS && !seen.has(t[1])) { seen.add(t[1]); greats.push(t); }
  const rim = close(den, (x) => got[x] > 0 && (x % WIDE <= 2 || x % WIDE >= WIDE - 3 || x < WIDE * 3 || x >= WIDE * (HIGH - 3))) ?? [...bank].reduce((a, b) => (apart2(b, den) > apart2(a, den) ? b : a), den);
  const out: Wood = { den, bank, spots, greats, legs: [on(to), ...(narrows === undefined ? [] : [on(narrows)]), den], edge: rim, lair: on(across ? inside(du0 - 6 * way, dv0 + 1) : inside(du0 + 1, dv0 - 6 * way)), prints: narrows === undefined || sideOf(w, land, narrows) === side ? null : narrows };
  woods.set(s, out); return out;
}

/* ---- what lies ready ---- */
type Holder = { id: ThingId | PersonId; at: Cell; g: Goods };
/** What anybody at the act has in their arms, and heaps and carts within 4 cells, on that bank: nearest first, then by number. */
function toHand(w: World, land: LandId, c: Cell): Holder[] {
  const side = sideOf(w, land, c); const out: Holder[] = []; const add = (id: Holder['id'], x: Cell, g: Goods, far: number): void => { if (apart2(x, c) <= far && sideOf(w, land, x) === side) out.push({ id, at: x, g }); };
  for (const p of peopleIn(w, land)) if (p.down === null && (p.load.wood || p.load.stone)) add(p.id, placeOf(w, p), p.load, 9);
  for (const x of thingsOf(w, land)) if (x.holds && (x.kind === 'hands/heap' || (x.pull && !others.trade.onTrip(w, x)))) add(x.id, whereIs(w, x), x.holds, 16);
  return out.sort((a, b) => apart2(a.at, c) - apart2(b.at, c) || no(a.id) - no(b.id));
}
const sum = (l: Holder[], what: Good): number => l.reduce((n, h) => n + (h.g[what] ?? 0), 0);
function pay(l: Holder[], what: Good, need: number): Effect[] { const out: Effect[] = []; let n = need; for (const h of l) { const k = Math.min(n, h.g[what] ?? 0); if (k > 0) { out.push({ do: 'goods', at: h.id, what, n: -k }); n -= k; } } return out; }

/* ---- who is there ---- */
const about = (w: World, land: LandId, c: Cell, far: number): Person[] => peopleIn(w, land).filter((p) => p.down === null && isGrown(w, p) && apart2(placeOf(w, p), c) <= far && sideOf(w, land, placeOf(w, p)) === sideOf(w, land, c));
interface Party { who: Person[]; enough: boolean; shares: [Person, number][]; price: number }
/** Those who would hunt from here, and what it takes from each of them. */
export function party(w: World, land: LandId, den: Cell, awake = false): Party {
  const l = about(w, land, den, 64); const who = l.filter((p) => armed(p) && free(w, p) && p.health > 4); const n = who.length; const enough = n >= (who.some((p) => hasTool(p, 'bow')) ? 2 : 3);
  let price = n >= 5 ? 4 : n === 4 ? 5 : 6; if (l.some((p) => p.hand === 'torch')) price -= 2; if (awake) price += AWAKE; if (w.rules.jobs) { const best = who.reduce((n, p) => Math.max(n, others.jobs.level(w, p.id, 'hunter')), 1); price -= best > 9 ? 2 : best > 4 ? 1 : 0; }
  const left = who.map((p) => ({ p, health: p.health, n: 0 })); if (n) for (let k = 0; k < price; k++) { const x = left.reduce((a, b) => (b.health > a.health || (b.health === a.health && no(b.p.id) < no(a.p.id)) ? b : a)); x.health--; x.n++; }
  const shares = left.filter((x) => x.n).map((x): [Person, number] => [x.p, x.n]); return { who, enough, shares, price: shares.reduce((k, [p, m]) => k + m + (p.trait === 'adventurous' ? 1 : 0), 0) }; // whoever is adventurous pays one more for every hurt, and the button says so
}
/** The second one for the smoke: the nearest with a torch who is not the one who lights it. */
const second = (w: World, p: Person, den: Cell): Person | null => about(w, p.land, den, 64).filter((q) => q.id !== p.id && q.hand === 'torch').sort((a, b) => apart2(placeOf(w, a), den) - apart2(placeOf(w, b), den) || no(a.id) - no(b.id))[0] ?? null;

/** What the smoke takes from the two of them: `each`, and one more from whoever is adventurous. */
const smokeCost = (p: Person, q: Person | null, each = 1): number => 2 * each + (p.trait === 'adventurous' ? 1 : 0) + (q?.trait === 'adventurous' ? 1 : 0);

const AWAKE = 2; // health more, for a hunt or the smoke, while they are not asleep in the den
/** From 8 to 16 they sleep. */
const sleeps = (w: World): boolean => { const h = hourOf(w.t); return h >= 8 && h < 16; };
/** `data` of a hunt or of the smoke is 1 when it was begun while they were awake: the price is the one that the button said, however late the work ends. */
const awakeIn = (act: Act): boolean => act.data === 1;
/** Would it leave somebody lying there? */
const fells = (l: readonly [Person, number][]): boolean => l.some(([p, n]) => p.health - n - (p.trait === 'adventurous' ? 1 : 0) <= 2);
const shuts = (w: World): boolean => { const h = hourOf(w.t); return h >= 20 || h < 4; };
const postAt = (w: World, land: LandId, spot: Cell): Thing | null => thingsOf(w, land, 'wolves/post').find((x) => x.at === spot) ?? null;
const lights = (w: World, land: LandId): number => thingsOf(w, land, 'wolves/post').filter((x) => burns(w, x)).length;
const mine = (p: Person): Partial<Thing> => (p.trip ? { town: null, trip: p.trip } : { town: p.stays ?? p.town });

/* ---- what can be done from here ---- */
function offersFor(w: World, p: Person): Offer[] {
  if (p.down !== null || !isGrown(w, p)) return []; const { land } = p; const r = sliceOf(w)[land]; const wood = r && woodOf(w, land); if (!wood) return []; const c = placeOf(w, p); if (!wood.bank.has(c)) return [];
  const out: Offer[] = []; const add = (what: string, act: Omit<Act, 'kind'>, rank: number, more: Partial<Offer> = {}): void => { out.push({ act: { kind: `wolves/${what}`, ...act }, say: say(what), ...more, rank: more.whyNot ? 9 : rank }); };
  const short = (has: number, need: number): Partial<Offer> => (has < need ? { whyNot: needs('wood', need) } : {});
  for (const x of thingsOf(w, land, 'wolves/post')) if (apart2(x.at, c) <= 5 && x.light!.to - w.t < LOW) add('fill', { on: x.id, need: 20 }, r.state === 3 ? 7 : 2, { is: 'light', cost: { wood: 1 }, ...(sum(toHand(w, land, x.at), 'wood') ? {} : { whyNot: needs('wood', 1) }) });
  if (r.state === 0) for (const spot of wood.spots) if (apart2(spot, c) <= 5 && !postAt(w, land, spot)) add('post', { on: spot, need: 933, trade: 'builder' }, 2, { say: say('post', { n: lights(w, land) }), cost: { wood: POST }, ...short(sum(toHand(w, land, spot), 'wood'), POST) });
  if (r.state < 2 && apart2(wood.den, c) <= 9) {
    const by = toHand(w, land, wood.den); const late = !sleeps(w); const night = shuts(w); const when = late ? { data: 1 } : {}; const each = late ? 1 + AWAKE / 2 : 1; const q = second(w, p, wood.den);
    const smoke = (): Partial<Offer> => { const has = sum(by, 'wood'); return has < SMOKE ? short(has, SMOKE) : q ? {} : { whyNot: say('needs-second') }; };
    add('smoke', { on: wood.den, need: 3200, trade: 'hunter', ...when }, 3, { hurts: 1, say: say(q && fells([[p, each], [q, each]]) ? 'smoke-falls' : late ? 'smoke-late' : 'smoke', { n: smokeCost(p, q, each) }), cost: { wood: SMOKE }, ...smoke() });
    const h = party(w, land, wood.den, late); add('hunt', { on: wood.den, need: 1200, trade: 'hunter', ...when }, 3, { hurts: 1, say: h.enough ? say(fells(h.shares) ? 'hunt-falls' : late ? 'hunt-late' : 'hunt', { who: h.who.length, n: h.price }) : say('hunt-few'), ...(armed(p) && full(w, p) ? { whyNot: FULL } : !h.enough || !h.who.some((q) => q.id === p.id) ? { whyNot: say('needs-spears', { has: h.who.length }) } : {}) });
    const stone = sum(by, 'stone'); const logs = sum(by, 'wood'); const what: Good = stone >= BLOCK || logs < BLOCK ? 'stone' : 'wood';
    add('block', { on: wood.den, need: 1200, trade: 'builder' }, 2, { cost: { [what]: BLOCK }, ...(!night ? { whyNot: say('by-night') } : p.hand !== 'torch' ? { whyNot: say('needs-torch') } : stone < BLOCK && logs < BLOCK ? { whyNot: say('needs-stone', { has: stone, wood: logs, need: BLOCK }) } : {}) });
  }
  let tree: Thing | null = null; for (const x of thingsOf(w, land, 'wolves/great')) if (apart2(x.at, c) <= 5 && (!tree || apart2(x.at, c) < apart2(tree.at, c))) tree = x;
  if (tree) add('fell', { on: tree.id, need: 360, trade: 'builder' }, 4, { say: say('fell', { n: TIMBER }), ...(!r.state ? { whyNot: say('asleep-under-it') } : noAxe(w, p) ? { whyNot: noAxe(w, p)! } : {}) });
  for (const x of thingsOf(w, land, 'wolves/pelt')) if (apart2(x.at, c) <= 5 && x.n.what !== p.wear) { add('wear', { on: x.id, need: 40, own: 1 }, 3, { say: p.wear ? say('wear-lay', { what: x.n.what, old: p.wear }) : say('wear', { what: x.n.what }) }); break; }
  return out;
}

/* ---- the work is done ---- */
/** Everything an act needs, asked for the last time. False keeps the work. */
function ready(w: World, p: Person, act: Act): boolean {
  const r = sliceOf(w)[p.land]; const wood = r && woodOf(w, p.land); if (!wood) return false; const by = (c: Cell): Holder[] => toHand(w, p.land, c);
  switch (act.kind) {
    case 'wolves/post': return r.state !== 0 || !!postAt(w, p.land, act.on as Cell) || sum(by(act.on as Cell), 'wood') >= POST;
    case 'wolves/fill': { const x = w.things[act.on as ThingId]; return !x || sum(by(x.at), 'wood') >= 1; }
    case 'wolves/smoke': return r.state > 1 || (sum(by(wood.den), 'wood') >= SMOKE && !!second(w, p, wood.den));
    case 'wolves/hunt': { const h = party(w, p.land, wood.den); return r.state > 1 || (h.enough && h.who.some((q) => q.id === p.id)); }
    case 'wolves/block': return r.state > 1 || (shuts(w) && p.hand === 'torch' && (sum(by(wood.den), 'stone') >= BLOCK || sum(by(wood.den), 'wood') >= BLOCK));
    case 'wolves/fell': return r.state > 0 && !noAxe(w, p);
  }
  return true;
}
/** It is settled, one way or another: said, and remembered of everybody who took part. */
function settled(w: World, p: Person, land: LandId, state: Rec['state'], how: string, with_: readonly Person[]): Effect[] {
  const who = [p, ...with_.filter((q) => q.id !== p.id)]; const gone = state === 3 ? w.sightings.filter((x) => x.land === land && x.id.startsWith('wolves/')).map((x): Effect => ({ do: 'unsight', id: x.id })) : [];
  const late = state < 2 ? [] : peopleIn(w, land).filter((q) => q.id !== p.id && q.plan?.from === 'wolves' && !q.by && q.plan.steps.some((x) => x.do === 'act' && x.act.kind === 'wolves/hunt')).map((q): Effect => ({ do: 'plan', who: q.id, plan: null })); // nobody goes on to an empty den
  return [keep(w, land, { state, who: {} }), ...late, ...who.map((q, i): Effect => ({ do: 'deed', who: q.id, n: i ? 1 : 3, say: say(`deed-${how}`) })), { do: 'news', weight: 3, who: who.map((q) => q.id), at: woodOf(w, land)!.den, land, say: say(how) }, ...gone];
}
/** The three lights, once this one burns too. */
function edgeLit(w: World, p: Person, spot: Cell, wood: Wood): Effect[] {
  if (sliceOf(w)[p.land].state !== 0 || !wood.spots.every((s) => { const x = postAt(w, p.land, s); return s === spot || (x && burns(w, x)); })) return [];
  const by = wood.spots.map((s) => w.people[`p${postAt(w, p.land, s)?.n.by ?? 0}` as PersonId]).filter((q) => q); return settled(w, p, p.land, 1, 'lit', [...new Set(by)]);
}
const denOf = (w: World, land: LandId): Thing | null => thingsOf(w, land, 'wolves/den')[0] ?? null;
function done(w: World, p: Person, act: Act): Effect[] {
  const { land } = p; const r = sliceOf(w)[land]; const wood = r && woodOf(w, land); if (!wood) return []; const c = placeOf(w, p); const den = denOf(w, land); const near = (x: Cell, far: number): boolean => apart2(x, c) <= far && sideOf(w, land, x) === sideOf(w, land, c); const by = (x: Cell): Holder[] => toHand(w, land, x);
  switch (act.kind) {
    case 'wolves/lay': return p.load.wood ? [{ do: 'goods', at: p.id, what: 'wood', n: -p.load.wood }, { do: 'thing', kind: 'hands/heap', land, at: c, more: { town: null, holds: { wood: p.load.wood } } }] : []; // nobody's, so that it is not carried home again
    case 'wolves/post': {
      const spot = act.on as Cell; const l = by(spot); if (r.state !== 0 || !wood.spots.includes(spot) || !near(spot, 9) || postAt(w, land, spot) || sum(l, 'wood') < POST) return [];
      return [...pay(l, 'wood', POST), { do: 'thing', kind: 'wolves/post', land, at: spot, more: { ...mine(p), light: { r: 5, to: w.t + BURNS }, n: { by: no(p.id) } } }, ...edgeLit(w, p, spot, wood)];
    }
    case 'wolves/fill': {
      const x = w.things[act.on as ThingId]; if (x?.kind !== 'wolves/post' || x.land !== land || !near(x.at, 9) || x.light!.to - w.t >= 2 * LOW) return []; const l = by(x.at); if (!sum(l, 'wood')) return [];
      return [...pay(l, 'wood', 1), { do: 'burn', id: x.id, ticks: BURNS }, { do: 'set', id: x.id, set: { n: { by: no(p.id) } } }, ...edgeLit(w, p, x.at, wood)];
    }
    case 'wolves/smoke': {
      const l = by(wood.den); const q = second(w, p, wood.den); if (r.state > 1 || !den || !near(den.at, 16) || !q || sum(l, 'wood') < SMOKE) return [];
      return [...pay(l, 'wood', SMOKE), ...[p, q].map((x): Effect => ({ do: 'hurt', who: x.id, n: awakeIn(act) ? 1 + AWAKE / 2 : 1, how: say('smoke-hurt') })), ...settled(w, p, land, 3, 'smoked', [q]), { do: 'set', id: den.id, set: { n: { used: 0, smoke: w.t } } }, ...thingsOf(w, land, 'wolves/wolf').map((x): Effect => ({ do: 'set', id: x.id, set: { n: { is: 'run', from: x.at, t0: w.t, who: '' } } }))];
    }
    case 'wolves/hunt': {
      const h = party(w, land, wood.den, awakeIn(act)); if (r.state > 1 || !den || !near(den.at, 16) || !h.enough || !h.who.some((q) => q.id === p.id)) return [];
      return [...h.who.flatMap((q) => frees(w, q)), ...h.shares.map(([q, n]): Effect => ({ do: 'hurt', who: q.id, n, how: say('hunt-hurt') })), ...settled(w, p, land, 3, 'hunted', h.who), { do: 'set', id: den.id, set: { n: { used: 0 } } }, ...thingsOf(w, land, 'wolves/wolf').map((x): Effect => ({ do: 'gone', id: x.id })),
        ...[stand(w, land, den.at + 2), stand(w, land, den.at + WIDE - 1)].map((x): Effect => ({ do: 'thing', kind: 'wolves/pelt', land, at: x, more: { n: { what: 'pelt' } } }))];
    }
    case 'wolves/block': {
      const l = by(wood.den); const what: Good = sum(l, 'stone') >= BLOCK ? 'stone' : 'wood'; if (r.state > 1 || !den || !near(den.at, 16) || !shuts(w) || p.hand !== 'torch' || sum(l, what) < BLOCK) return [];
      return [...pay(l, what, BLOCK), { do: 'set', id: den.id, set: { n: { shut: 1, used: 0, with: what } } }, ...settled(w, p, land, 2, 'shut', about(w, land, den.at, 9))];
    }
    case 'wolves/fell': { const x = w.things[act.on as ThingId]; return !r.state || x?.kind !== 'wolves/great' || x.land !== land || !near(x.at, 11) || noAxe(w, p) ? [] : [{ do: 'gone', id: x.id }, { do: 'thing', kind: 'hands/heap', land, at: c, more: { ...mine(p), holds: { wood: TIMBER } } }, ...felled(w, p)]; }
    case 'wolves/wear': {
      const x = w.things[act.on as ThingId]; if (x?.kind !== 'wolves/pelt' || x.land !== land || !near(x.at, 11)) return []; const old = p.wear;
      return [{ do: 'gone', id: x.id }, { do: 'person', who: p.id, set: { wear: x.n.what as Person['wear'] } }, ...(old ? [{ do: 'thing', kind: 'wolves/pelt', land, at: x.at, more: { n: { what: old } } } as const] : [])];
    }
  }
  return [];
}

/* ---- at night ---- */
/** The day whose night this is. */
const tonight = (w: World): number => dayOf(w.t);
/** Shut out of the den they hunt on two nights of three. */
const prowls = (w: World, land: LandId, r: Rec, day: number): boolean => r.state < 2 || (r.state === 2 && pickOf(w.seed, 'wolves', land, day, 3) !== 0);
const crossing = (w: World, land: LandId): boolean => others.river.crossings(w, land).some((x) => x.way?.beast);
const overs = new WeakMap<Survey, { stamp: number; can: boolean }>();
/** Do they get from the den on to the home bank, past the fences there? A fence across the end of a trunk leaves them a few cells beside the water: with less than a quarter of that bank they are not over. */
function getsOver(w: World, land: LandId, wood: Wood): boolean {
  if (!fencesIn(w, land)) return true; const { survey, stamp } = w.lands[land]; const had = overs.get(survey); if (had?.stamp === stamp) return had.can; const { beast } = gridOf(w, land).pace; const far = sideOf(w, land, wood.den); let all = 0; let n = 0;
  for (let c = 0; c < beast.length; c++) if (beast[c] && sideOf(w, land, c) !== far) { all++; if (reach(w, land, wood.den, c, 'beast')) n++; } const can = n * 4 >= all; overs.set(survey, { stamp, can }); return can;
}
/** Is it one of the nights on which they come over a dry way? Only from the open bank, never from behind the lights. */
const comesOver = (w: World, land: LandId, r: Rec, wood: Wood, day: number): boolean => r.state !== 1 && prowls(w, land, r, day) && pickOf(w.seed, 'wolves/over', land, day, 3) === 0 && crossing(w, land) && getsOver(w, land, wood);
/** Does somebody live there, with a store or a house? A fire on the ground, or a basket, keeps nothing away by itself. */
const settledIn = (w: World, t: Town): boolean => storesOf(w, t.id).some((x) => !x.n.basket) || others.homes.beds(w, t.id) > 0;
/** The cells they hunt in tonight; null when they hunt nowhere. */
function range(w: World, land: LandId, r: Rec, wood: Wood): ((c: Cell) => boolean) | null {
  const day = tonight(w); if (!prowls(w, land, r, day)) return null; const { bank, den, prints } = wood; const homes = Object.values(w.towns).filter((t) => t.land === land && settledIn(w, t)).map((t) => heartOf(w, t)); const wild = (c: Cell): boolean => harms(w, land, c) && !quiet(w, land, c) && homes.every((x) => apart2(x, c) > HOUSES);
  const far = (c: Cell): boolean => bank.has(c) && (r.state !== 1 || apart2(c, den) <= EDGE) && wild(c); // where people live, on either bank, nobody is hunted, nor on the quiet ground where one of the two may begin over there
  if (prints === null || !r.prints || !comesOver(w, land, r, wood, day) || litAt(w, land, prints)) return far;
  return (c) => far(c) || (!bank.has(c) && apart2(c, prints) <= OVER && sideOf(w, land, c) === sideOf(w, land, prints) && wild(c));
}
/** A cell off somebody, by one of the sixteen headings. Null off the land. */
function off(c: Cell, k: number, far: number): Cell | null { const [hu, hv] = HEAD[k]; const u = (c % WIDE) + Math.max(-SIDE, Math.min(SIDE, Math.floor((hu * far + 512) / 1024))); const v = Math.floor(c / WIDE) + Math.floor((hv * far + 512) / 1024); return u >= 0 && v >= 0 && u < WIDE && v < HIGH ? at(u, v) : null; }
/** Where they stand about somebody, `far` cells off or as much nearer as it takes: dark, open to them, on that bank. */
function round(w: World, land: LandId, p: PersonId, c: Cell, far: number, n: number): Cell[] {
  const out: Cell[] = []; const first = pickOf(w.seed, 'wolves/side', p, tonight(w), HEAD.length); const side = sideOf(w, land, c);
  for (let d = far; d > 0 && out.length < n; d--) for (let i = 0; i < HEAD.length && out.length < n; i++) { const x = off(c, (first + i) % HEAD.length, d); if (x !== null && !out.includes(x) && openAt(w, land, x, 'beast') && sideOf(w, land, x) === side && !litAt(w, land, x) && reach(w, land, x, c, 'beast')) out.push(x); }
  return out;
}
/** Everybody they could get at now, and where each of them is. */
function within(w: World, land: LandId, r: Rec, wood: Wood): [Person, Cell][] {
  if (w.t < r.rest) return []; const all = peopleIn(w, land); if (!all.length) return []; const may = range(w, land, r, wood); if (!may) return [];
  const l: [Person, Cell][] = []; const up: Cell[] = []; for (const p of all) if (p.down === null) { const c = placeOf(w, p); up.push(c); if (may(c)) l.push([p, c]); } if (!l.length) return [];
  const full = up.length > 3 ? new Map<number, Cell[]>() : null; /* whoever is beside them counts, also on ground where nobody is hunted */ if (full) for (const c of up) { const k = (Math.floor(c / WIDE) >> 2) * WIDE + ((c % WIDE) >> 2); const o = full.get(k); if (o) o.push(c); else full.set(k, [c]); }
  const alone = (c: Cell): boolean => { if (!full) return true; const u = (c % WIDE) >> 2; const v = Math.floor(c / WIDE) >> 2; let n = -1; for (let dv = -1; dv <= 1; dv++) for (let du = -1; du <= 1; du++) for (const x of full.get((v + dv) * WIDE + u + du) ?? []) if (apart2(x, c) <= 16 && ++n >= 3) return false; return true; };
  const beds = thingsOf(w, land).filter(isRoof);
  return l.filter(([p, c]) => alone(c) && !litAt(w, land, c) && !beds.some((x) => apart2(x.at, c) <= 9) && openAt(w, land, c, 'beast') > 0 && reach(w, land, wood.den, c, 'beast') && round(w, land, p.id, c, 1, 1).length > 0);
}
const first = (p: Person): number => (p.wear ? WARM : BITE);
const bites = (p: Person, n: number): boolean => { const k = n - first(p); return k >= 0 && k % (p.wear === 'pelt' || p.wear === 'coat' ? SELDOM : AGAIN) === 0; };

const wolvesOf = (w: World, land: LandId): readonly Thing[] => thingsOf(w, land, 'wolves/wolf');
/** A wolf is somewhere else now, or does something else. Nothing is sent when nothing changes. */
function put(w: World, x: Thing, to: Cell, is: string, who: PersonId | '' = '', leg = Number(x.n.leg ?? 0)): Effect[] {
  if (x.at === to && x.n.is === is && x.n.who === who && x.n.leg === leg) return []; return [{ do: 'set', id: x.id, set: { at: to, n: { is, from: x.at, t0: w.t, who, leg } } }];
}
/** The nearest dark cell they can step back to, on that bank. */
function shade(w: World, land: LandId, c: Cell, not: Cell | null = null): Cell | null {
  const side = sideOf(w, land, c); for (let d = 0; d <= 16; d++) for (let i = 0; i < HEAD.length; i++) { const x = off(c, i, d); if (x !== null && x !== not && openAt(w, land, x, 'beast') && sideOf(w, land, x) === side && !litAt(w, land, x) && reach(w, land, x, c, 'beast')) return x; } return null;
}
/** Nobody is in reach. They watch the edge of a light for a while, then walk between the den, the landing over there and the narrows. */
function wander(w: World, land: LandId, r: Rec, wood: Wood): Effect[] {
  const [a, b] = wolvesOf(w, land); if (!a) return []; const out: Effect[] = []; const watching = (x: Thing): boolean => x.n.is === 'watch' && w.t - Number(x.n.t0) < LINGER && !litAt(w, land, x.at);
  if (a.n.who || a.n.is === 'bite') { // whoever they were after is in the light: a step back, and they look, from where a phone shows them if there is such a place: below rather than above, where the words are
    const p = w.people[a.n.who as PersonId]; const c = p && p.land === land && p.down === null ? placeOf(w, p) : null; const l = c !== null && sideOf(w, land, c) === sideOf(w, land, a.at) && apart2(c, a.at) <= 144 ? round(w, land, p.id, c, EYES, 8).sort((x, y) => Math.floor(y / WIDE) - Math.floor(x / WIDE)).slice(0, 2) : []; return [a, b].flatMap((x, i) => (x ? put(w, x, l[i] ?? shade(w, land, x.at, i ? l[0] ?? a.at : null) ?? wood.den, 'watch') : []));
  }
  if (watching(a) && (!b || watching(b))) return [];
  const may = (c: Cell): boolean => !litAt(w, land, c) && (r.state !== 1 || !wood.bank.has(a.at) || apart2(c, wood.den) <= EDGE || apart2(c, wood.den) < apart2(a.at, wood.den)); const leg = Number(a.n.leg ?? 0) % wood.legs.length; let to = a.at; let next = leg;
  if (a.at === stand(w, land, wood.legs[leg], 'beast')) next = (leg + 1) % wood.legs.length; if (fencesIn(w, land)) for (let i = 0; i < wood.legs.length && !reach(w, land, a.at, wood.legs[next], 'beast'); i++) next = (next + 1) % wood.legs.length; const c = along(w, land, a.at, wood.legs[next], STEP, 'beast'); if (may(c)) to = c; else next = (next + 1) % wood.legs.length;
  if (litAt(w, land, to)) to = shade(w, land, to) ?? wood.den; out.push(...put(w, a, to, to === a.at ? 'stand' : 'walk', '', next));
  if (b) { const c2 = to === a.at ? b.at : a.at; const d = !litAt(w, land, c2) && c2 !== to ? c2 : shade(w, land, b.at, to) ?? wood.den; out.push(...put(w, b, d, d === b.at ? 'stand' : 'walk', '', next)); } return out;
}
/** Once a second in the dark: who is in reach, how long they have been, and what comes of it. */
function prowl(w: World, land: LandId, r: Rec, wood: Wood): Effect[] {
  if (!prowls(w, land, r, tonight(w))) return home(w, land, r, wood); const l = within(w, land, r, wood); const pack = wolvesOf(w, land);
  if (!l.length) return [...(Object.keys(r.who).length ? [keep(w, land, { who: {} })] : []), ...wander(w, land, r, wood)];
  const n = new Map(l.map(([p]) => [p.id, r.who[p.id] === undefined ? 0 : r.who[p.id] + 1])); const now = pack[0]?.n.who; // they stay with whoever they are after
  const lead = pack[0]; if (lead && (now ? !l.some(([q]) => q.id === now) : lead.n.is === 'watch' && w.t - Number(lead.n.t0) < LOOKS && !litAt(w, land, lead.at))) return [keep(w, land, { who: Object.fromEntries([...n].map(([i, k]): [PersonId, number] => [i, Math.min(k, GROWL - 1)]).sort((a, b) => no(a[0]) - no(b[0]))) }), ...wander(w, land, r, wood)]; // that one is in the light now: a step back, and a long look, before they turn to anybody else
  const [p, c] = l.find(([q]) => q.id === now) ?? l.reduce((a, b) => { const x = n.get(a[0].id)!; const y = n.get(b[0].id)!; return y > x || (y === x && (b[0].health > a[0].health || (b[0].health === a[0].health && no(b[0].id) < no(a[0].id)))) ? b : a; });
  if (now !== p.id) n.set(p.id, Math.min(n.get(p.id)!, GROWL)); // they have turned to somebody else, who hears it first
  for (const [q, x] of l) if (q !== p && apart2(x, c) > EYES * EYES) n.set(q.id, 0); // the wolves are not there
  const k = n.get(p.id)!; const bite = bites(p, k); const cells = round(w, land, p.id, c, bite ? 1 : k >= GROWL ? CLOSE : EYES, 2); const out: Effect[] = pack.flatMap((x, i) => put(w, x, cells[i] ?? shade(w, land, x.at, cells[0]) ?? wood.den, bite && !i ? 'bite' : k >= GROWL ? 'growl' : 'watch', p.id));
  const left = p.health - 1 - (p.trait === 'adventurous' ? 1 : 0); const tell = (key: string, more: Say['with'] = {}): Effect => ({ do: 'news', weight: p.by ? 2 : 1, who: [p.id], at: c, land, say: say(key, { name: p.name, ...more }) }); let who: Rec['who'] = Object.fromEntries([...n].sort((a, b) => no(a[0]) - no(b[0]))); let rest = r.rest;
  if (k === GROWL) out.push(tell('growl')); if ((k === GROWL || bite) && p.plan?.steps[0]?.do === 'sleep') out.push({ do: 'move', who: p.id, land, at: c }); // a growl wakes whoever sleeps there, and so does every bite
  if (bite) { out.push({ do: 'hurt', who: p.id, n: 1, how: say('bite') }); if (left <= 2) { who = {}; rest = w.t + RESTS; } else out.push(tell('bitten', { n: left })); }
  return [...out, keep(w, land, { who, rest })];
}
/** The same for an hour of the dark that nobody looks at: they turn to one of those without a light or a roof, and what the seconds of it come to is taken at once. */
function hunts(w: World, land: LandId, r: Rec, wood: Wood): Effect[] {
  const l = prowls(w, land, r, tonight(w)) ? within(w, land, r, wood) : []; if (!l.length) return Object.keys(r.who).length ? [keep(w, land, { who: {} })] : [];
  const had = (p: Person): number => r.who[p.id] ?? -1; const [p, c] = l.reduce((a, b) => (had(b[0]) > had(a[0]) || (had(b[0]) === had(a[0]) && (b[0].health > a[0].health || (b[0].health === a[0].health && no(b[0].id) < no(a[0].id)))) ? b : a));
  const was = Math.max(0, had(p)); const now = had(p) < 0 ? 0 : was + HOUR / SECOND; let n = 0; for (let k = was + 1; k <= now; k++) if (bites(p, k)) n++; const each = 1 + (p.trait === 'adventurous' ? 1 : 0); n = Math.min(n, Math.ceil((p.health - 2) / each)); const falls = p.health - n * each <= 2; // whoever is down is let be
  const who = Object.fromEntries(l.map(([q, x]): [PersonId, number] => [q.id, q === p ? now : apart2(x, c) > EYES * EYES ? 0 : Math.min(GROWL, Math.max(0, had(q)))]).sort((a, b) => no(a[0]) - no(b[0])));
  return [...(n ? [{ do: 'move', who: p.id, land, at: c }, { do: 'hurt', who: p.id, n, how: say('bite') }, ...(falls ? [] : [{ do: 'news', weight: was < first(p) || p.by ? 2 : 1, who: [p.id], at: c, land, say: say('bitten', { name: p.name, n: p.health - n * each }) }])] as Effect[] : []), keep(w, land, falls && n ? { who: {}, rest: w.t + RESTS } : { who })];
}
/** The first time anybody comes to where somebody can be hurt who is left there: said once for the area. */
function warns(w: World, land: LandId): Effect[] {
  if (sliceOf(w)[land].warned) return []; const p = peopleIn(w, land).find((q) => threatens(w, land, placeOf(w, q))); if (!p) return [];
  return [keep(w, land, { warned: 1 }), { do: 'news', weight: 3, who: [p.id], at: placeOf(w, p), land, say: say('warned') }];
}
/** By day, and on nights they stay in: to the den, or to where they lie since it was shut. */
function home(w: World, land: LandId, r: Rec, wood: Wood, atOnce = false): Effect[] {
  const lair = r.state === 2 ? wood.lair : wood.den; const out: Effect[] = Object.keys(r.who).length ? [keep(w, land, { who: {} })] : [];
  wolvesOf(w, land).forEach((x, i) => { const bed = i && wood.bank.has(lair + 1) ? lair + 1 : lair; if (x.at === bed && x.n.is === 'sleep') return; const to = atOnce ? bed : along(w, land, x.at, bed, 2 * STEP, 'beast'); out.push(...put(w, x, to === x.at ? bed : to, to === bed || to === x.at ? 'sleep' : 'run')); }); return out;
}
/** Smoked out: away over the nearest edge of the land. */
function flee(w: World, land: LandId, wood: Wood): Effect[] { return wolvesOf(w, land).flatMap((x) => { const to = along(w, land, x.at, wood.edge, 3 * STEP, 'beast'); return x.at === wood.edge || to === x.at ? [{ do: 'gone', id: x.id } as const] : put(w, x, to, 'run'); }); }
/** A light has come to where a wolf stands, between two seconds: it steps back at once. */
function shy(w: World, land: LandId): Effect[] { const l = wolvesOf(w, land); return l.flatMap((x, i) => (litAt(w, land, x.at) ? put(w, x, shade(w, land, x.at, i ? l[0].at : null) ?? x.at, 'watch', (x.n.who ?? '') as PersonId | '') : [])); }

/* ---- what is there from the beginning ---- */
/** The den, two wolves and the great trees. Laid on the first tick or hour that is lived and not with the survey: who and what the game begins with keep their numbers. */
function laid(w: World, land: LandId): Effect[] {
  if (sliceOf(w)[land]) return []; const wood = woodOf(w, land); if (!wood) return []; const { den, greats, bank } = wood; const gone = new Set(w.lands[land].felled);
  const out: Effect[] = [{ do: 'slice', value: { ...sliceOf(w), [land]: { state: 0, who: {}, rest: 0, prints: 0 } } satisfies Slice }, { do: 'thing', kind: 'wolves/den', land, at: den, more: { n: { shut: 0, used: 1 } } }];
  for (const c of [den, bank.has(den + 1) ? den + 1 : den]) out.push({ do: 'thing', kind: 'wolves/wolf', land, at: c, more: { n: { is: 'sleep', from: c, t0: w.t, who: '', leg: 0 } } });
  const kept = new Set(greats.map((t) => t[0])); for (const [id, c] of w.lands[land].survey.trees) { const du = Math.abs((c % WIDE) - (den % WIDE)); const dv = Math.floor(c / WIDE) - Math.floor(den / WIDE); if (du <= 3 && dv >= -1 && dv <= 6 && !kept.has(id) && !gone.has(id)) out.push({ do: 'fell', land, tree: id }); } // the ground before the den is trodden bare: it can be seen who lies there
  for (const [id, c] of greats) if (!gone.has(id)) out.push({ do: 'fell', land, tree: id }, { do: 'thing', kind: 'wolves/great', land, at: c, more: { n: { tree: id } } }); return out;
}

/* ---- a town that sleeps unprotected ---- */
/** Asked at 21: does something give light there until five? A torch that goes by does not. */
const tillMorning = (w: World, land: LandId, c: Cell): boolean => lampsOf(w, land).some((x) => x.light && (x.light.to < 0 || x.light.to - w.t >= 8 * HOUR) && apart2(x.at, c) <= x.light.r * x.light.r);
const FOOD: readonly Good[] = ['meat', ...EDIBLE]; // raw meat feeds nobody but them
function visits(w: World, land: LandId, r: Rec, wood: Wood): Effect[] {
  const out: Effect[] = []; const roofs = thingsOf(w, land).filter(isRoof); const fences = !!fencesIn(w, land); const gets = (c: Cell): boolean => !fences || reach(w, land, wood.den, c, 'beast');
  for (const t of Object.values(w.towns)) {
    const at = heartOf(w, t); if (t.land !== land || sideOf(w, land, at) !== sideOf(w, land, wood.den) || !threatens(w, land, at) || !gets(at)) { const old = w.sightings.find((x) => x.id === `wolves/at-${t.id}`); if (old) out.push({ do: 'unsight', id: old.id }); continue; } const id: Kind = `wolves/at-${t.id}`; const s = w.sightings.find((x) => x.id === id); const out2 = r.state === 3 || (r.state === 1 && apart2(at, wood.den) > EDGE);
    const m = out2 ? null : others.away.marks(w, t.id); if (!m || (m.roof && m.nights >= 1)) { if (s) out.push({ do: 'unsight', id }); continue; } if (!prowls(w, land, r, tonight(w))) continue;
    const news = (key: string, more: Say['with'] = {}, who: PersonId[] = []): Effect => ({ do: 'news', weight: 2, who, at, land, say: say(key, { town: t.name, ...more }) });
    if (!s) { out.push({ do: 'sight', id, land, at, town: t.id, say: say('tracks', { town: t.name }) }, news('tracks')); continue; }
    if (m.nights >= 1 || tillMorning(w, land, at) || !mayWorsen(w, id) || s.step >= 3) continue; out.push({ do: 'worse', id });
    if (s.step === 0) out.push(news('closer')); else if (s.step === 1) { let took = false; for (const x of storesOf(w, t.id)) if (gets(x.at)) for (const what of FOOD) if (x.holds?.[what]) { took = true; out.push({ do: 'goods', at: x.id, what, n: -Math.ceil(x.holds[what]! / 2) }); } if (took) out.push(news('raid')); }
    else { const p = peopleIn(w, land).filter((q) => (q.stays ?? q.town) === t.id && q.down === null && q.health > 4 && threatens(w, land, placeOf(w, q)) && gets(placeOf(w, q)) && !litAt(w, land, placeOf(w, q)) && !roofs.some((x) => apart2(x.at, placeOf(w, q)) <= 9)).reduce<Person | null>((a, b) => (!a || b.health > a.health ? b : a), null); if (p) out.push({ do: 'hurt', who: p.id, n: 2, how: say('bite') }, news('raid-hurt', { name: p.name }, [p.id])); }
  }
  return out;
}

/* ---- by the clock ---- */
function tick(w: World, land: LandId): Effect[] {
  const r = sliceOf(w)[land]; if (!r) return laid(w, land); if (w.t % SECOND && !isDark(w.t)) return []; const wood = woodOf(w, land); if (!wood) return []; if (r.state === 3) return w.t % SECOND ? [] : flee(w, land, wood); const dark = isDark(w.t); if (w.t % SECOND === 0) { const l = warns(w, land); if (l.length) return l; }
  if (w.t % SECOND) return shy(w, land); const join = dark ? [] : [...joined(w, land, wood), ...missed(w, land, wood)]; return [...join, ...(dark ? prowl(w, land, r, wood) : home(w, land, r, wood))];
}
function hour(w: World, land: LandId, near: boolean): Effect[] {
  const r = sliceOf(w)[land]; if (!r) return laid(w, land); const wood = woodOf(w, land); if (!wood) return []; const out: Effect[] = []; const h = hourOf(w.t);
  if (r.state < 3) { const l = warns(w, land); if (l.length) return l; }
  if (!near) out.push(...(r.state === 3 ? wolvesOf(w, land).map((x): Effect => ({ do: 'gone', id: x.id })) : isDark(w.t) ? [...home(w, land, { ...r, who: {} }, wood, true), ...hunts(w, land, r, wood)] : home(w, land, r, wood, true)));
  if (h === 19 && near && prowls(w, land, r, tonight(w))) { const p = steered(w).find((q) => q.land === land); out.push({ do: 'news', weight: p && wood.bank.has(placeOf(w, p)) ? 2 : 1, who: [], at: wood.den, land, say: say(r.state === 1 ? 'howl-held' : 'howl') }); }
  if (h === 21) out.push(...visits(w, land, r, wood)); return out;
}
/** Prints in the mud for a day, after a night on which they were over the river. The first ones that somebody could see are the warning, with a line of words: from then on they hunt on this bank too. */
function dawn(w: World, land: LandId): Effect[] {
  const r = sliceOf(w)[land]; const wood = r && woodOf(w, land); if (!wood) return []; const out: Effect[] = thingsOf(w, land, 'wolves/prints').map((x) => ({ do: 'gone', id: x.id })); const c = wood.prints;
  if (c === null || !comesOver(w, land, r, wood, tonight(w) - 1) || thingsOf(w, land, '*').some((x) => x.light && (x.light.to < 0 || x.light.to >= w.t) && apart2(x.at, c) <= x.light.r * x.light.r)) return out;
  return [...out, { do: 'thing', kind: 'wolves/prints', land, at: c, more: { n: { t0: w.t } } }, ...(r.prints || !nearLands(w).includes(land) ? [] : [keep(w, land, { prints: 1 }), { do: 'news', weight: 2, who: [], at: c, land, say: say('prints') } satisfies Effect])];
}

/* ---- people nobody steers ---- */
/** Whoever is steered is at the hunt or the smoke, and somebody it takes has gone: said once an hour, for the work can't end like that. */
function missed(w: World, land: LandId, wood: Wood): Effect[] {
  return steered(w).flatMap((p): Effect[] => {
    const s = p.plan?.steps[0]; if (p.land !== land || s?.do !== 'act') return []; const h = s.act.kind === 'wolves/hunt' ? party(w, land, wood.den) : null; const key = h && !(h.enough && h.who.some((q) => q.id === p.id)) ? 'hunt-waits' : s.act.kind === 'wolves/smoke' && !second(w, p, wood.den) ? 'smoke-waits' : null;
    return !key || w.news.some((n) => n.say.key === `wolves/${key}` && w.t - n.t < HOUR) ? [] : [{ do: 'news', weight: 2, who: [p.id], at: wood.den, land, say: say(key, { name: p.name }) }];
  });
}
/** Those with a spear or a bow in the squad of whoever is steered go and hunt with them. */
function joined(w: World, land: LandId, wood: Wood): Effect[] {
  const out: Effect[] = [];
  for (const p of steered(w)) {
    const s = p.plan?.steps[0]; const q = p.squad && w.squads[p.squad]; if (!q || q.who[0] !== p.id || p.land !== land || s?.do !== 'act' || s.act.kind !== 'wolves/hunt') continue; const c = placeOf(w, p);
    for (const i of q.who) { const x = w.people[i]; if (!x || x.by || x.down !== null || !armed(x) || !isGrown(w, x) || x.land !== land || x.plan?.from === 'wolves' || apart2(placeOf(w, x), c) > 144) continue; out.push({ do: 'plan', who: i, plan: { from: 'wolves', why: say('hunting', { name: p.name }), steps: [{ do: 'go', to: stand(w, land, wood.den) }, { do: 'act', act: s.act }], gone: 0, start: placeOf(w, x), trade: 'hunter' } satisfies Plan }); }
  }
  return out;
}
/** What somebody has begun they go on with: the other lights, and the great trees once it is safe under them. */
function tasks(w: World, town: Town): Task[] {
  const { land } = town; const r = sliceOf(w)[land]; const wood = r && woodOf(w, land); if (!wood) return []; const out: Task[] = []; const middle = heartOf(w, town);
  const task = (id: string, key: string, steps: Step[], rank: number): Task => ({ id: `wolves/${id}`, town: town.id, why: say(key), steps, hands: 2, rank, trade: 'builder' }); const posts = thingsOf(w, land, 'wolves/post');
  if (r.state === 0 && posts.length) for (const spot of wood.spots) {
    const x = postAt(w, land, spot); if (x && x.light!.to - w.t >= LOW) continue; const store = storeBy(w, town.id, spot, 'wood', 'has') ?? storesOf(w, town.id)[0]; if (!store) break; const via = others.river.by(w, land, store.at, spot); if (!via || !reach(w, land, store.at, spot)) continue;
    /* what is missing goes there first, two at a time, and nobody begins before it is all there */
    const lies = toHand(w, land, spot).reduce((n, h) => n + (h.id[0] === 'x' ? h.g.wood ?? 0 : 0), 0); const lack = Math.max(0, (x ? 1 : POST) - lies); const n = Math.min(ARMS, lack); if ((store.holds?.wood ?? 0) < n) break; const to = stand(w, land, spot);
    const act: Act = lack > n ? { kind: 'wolves/lay', on: to, need: 0, own: 1 } : x ? { kind: 'wolves/fill', on: x.id, need: 20 } : { kind: 'wolves/post', on: spot, need: 933, trade: 'builder' }; const go = (c: Cell): Step => ({ do: 'go', to: c });
    out.push({ ...task(`post-${land}`, x ? 'filling' : 'posting', [go(store.at), ...(n ? [{ do: 'take', at: store.id, what: 'wood', n } as const] : []), ...via.map(go), go(to), { do: 'act', act }, ...[...via].reverse().map(go)], 5), hands: 1 }); break;
  }
  if (r.state > 0 && sideOf(w, land, middle) === sideOf(w, land, wood.den) && others.work.lacks(w, town.id).wood) for (const x of thingsOf(w, land, 'wolves/great')) if (apart2(x.at, middle) <= 1600) out.push({ ...task(`fell-${x.id}`, 'felling', [{ do: 'go', to: stand(w, land, x.at) }, { do: 'act', act: { kind: 'wolves/fell', on: x.id, need: 360, trade: 'builder' } }], 6), tool: 'axe' });
  return out;
}
/** The first of the three spots with no fire on it, the middle one before the others, as long as they have the bank. */
function goal(w: World): Goal | null { const wood = w.lands[HOME] && sliceOf(w)[HOME]?.state === 0 ? woodOf(w, HOME) : null; if (!wood) return null; const dark = [1, 0, 2].map((i) => wood.spots[i]).filter((c) => { const x = postAt(w, HOME, c); return !x || !burns(w, x); }); if (dark.length === 3 && !thingsOf(w, HOME, 'homes/house').length) return null; /* a house comes first */ return { say: say('far-wood', { n: 3 - dark.length }), land: HOME, at: dark[0] ?? wood.spots[1], ...(dark.length < 3 ? { now: 1 as const } : {}) }; }

/** Is there anybody left to fear in this land? */
const roam = (w: World, land: LandId): boolean => { const r = sliceOf(w)[land]; return !!r && r.state < 3; };

export const part: Part = {
  name: 'wolves', version: 2, text,
  things: { den: { label: 'Wolf den' }, wolf: { label: 'Wolf' }, great: { label: 'Big tree' }, post: { label: 'Fire basket' }, prints: { label: 'Wolf tracks' }, pelt: { label: 'Something to wear' } },
  offers: offersFor, ready, done, tasks, tick, hour, dawn, goal,
};
/** Have they come so close to somebody that they growl? A light ends it. */
const after = (w: World, who: PersonId): boolean => { const p = w.people[who]; return !!p && (sliceOf(w)[p.land]?.who[who] ?? -1) >= GROWL; };
/** The three spots for lights: nothing is laid on them. */
const keeps = (w: World, land: LandId): readonly Cell[] => woodOf(w, land)?.spots ?? [];
export const offers = { roam, after, keeps };
