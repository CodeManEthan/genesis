/* Doing things with several people: who comes along, what they do beside whoever leads them, and what a squad goes on with when nobody steers its leader. */
import {
  HIGH, HOUR, SIZE, WIDE,
  type Act, type Cell, type Effect, type Good, type Goods, type Kind, type LandId, type Order, type Part, type PartEntry, type Person, type PersonId, type Plan, type Say, type Squad, type SquadId, type Step, type Survey, type Thing, type ThingId, type Town, type TownId, type World,
} from '../../types.ts';
import { EDIBLE, HEAD, MOST_SQUAD, apart2, bears, borne, cost, doneKey, fitsIn, gridOf, holdsYet, hourOf, isDark, isGrown, lampsOf, lineOf, litAt, loads, near, openAt, peopleIn, peopleOf, placeOf, ranked, reach, sideOf, slotOf, stand, steered, still, storeBy, storesOf, thingsOf, whereIs } from '../../core.ts';
import { BUILDS, builtOf, isRoof } from '../../building.ts';
import { has } from '../../having.ts';
import { offers as others } from '../../offers.ts';
import { WHERE, text } from './words.ts';

export type Does = 'fell' | 'forage' | 'carry' | 'act' | 'go' | 'hold' | 'none';
/** What a squad was told, or what was read off its leader. `who`: all who belong to it, the leader first; some of them may be apart from it for now. */
export interface Stand {
  who: PersonId[]; do: Does; land: LandId; at: Cell; // cells and things are of that land: in another one the order says nothing
  act?: Act; what?: Good; from?: ThingId; to?: ThingId; // `from` and `what` alone: something was taken there and not put down yet
  night: 0 | 1; rests: 0 | 1; // goes on through the dark; apart until it is called together again
  well: number; // the health of all of them together when it was last looked at
  put?: number; // for 'act': what `World.done` held for it when last looked at
  said?: 1; // it was ordered and not read off, so it holds however far off the leader is
  amid?: string; // what the leader was at when that was said: going on with it is no new order
  had?: Goods; // what the leader had in the arms when last looked at, to see what was laid on the ground
  still?: 1; // the leader, steered, stood there with nothing to do a second ago: only then do the others lift and lay down by what is in the leader's arms
  with?: PersonId; // whose squad this one goes with, to find each other again in the morning
  was?: Pick<Stand, 'do' | 'at' | 'act' | 'what' | 'from' | 'to' | 'said'>; // what it was at before it was told to stay
}
/** `asked`: the reputation at which it was said not yet. */
export interface Slice { leaders: PersonId[]; asked: Record<PersonId, number>; stands: Record<PersonId, Stand> }
const EMPTY: Slice = { leaders: [], asked: {}, stands: {} };
export const sliceOf = (w: Readonly<World>): Slice => (w.slices.lead as Slice | undefined) ?? EMPTY;

/* ---- what squads do while the game is closed ----
 * The foundation decides nothing about it. This is this part's own choice, it stands here and nowhere else, and it may change:
 * a squad goes on with its order as it does whenever its leader is left alone, with a night's rest each day. Nobody begins anything new, and nothing is asked. */
const CLOSED = { goesOn: true, asks: false };
const goesOn = (w: World): boolean => w.away === null || CLOSED.goesOn;
const asks = (w: World): boolean => w.away === null || CLOSED.asks;

const CALL = 64; const GATHER = 196; const CLOSE = 25; // squared cells: to be heard, to be called together again, to lift and lay down beside the leader
const TREES = 100; const BUSHES = 36; const LEFT = 196; // how far from its spot a squad fells and picks; how far off the leader has left it
const LONG = 400; // ticks of work that others can help with
const PLACES = 4; // how many have room at one piece of work, whoever leads them counted. Nobody is told a number: the others stay in the ranks
const TURN = 40; // ticks: how often a squad that nobody steers is looked at, one half of them a second after the other half
const turnOf = (i: PersonId): number => (num(i) % 2) * 20;
const FILL = 2 * HOUR; // how much a far squad is given to do at a time
const BERRIES: Good = 'food'; const SAFE = 1; // room: what is safe in the shallows
export const KNOWN = 3; // the reputation at which it can be asked whether somebody should lead

const num = (id: string): number => Number(id.slice(1)); const NONE: never[] = [];
const say = (key: Kind, more?: Say['with']): Say => (more ? { key, with: more } : { key });
const same = (w: World, land: LandId, a: Cell, b: Cell): boolean => sideOf(w, land, a) === sideOf(w, land, b);
const isLeader = (w: Readonly<World>, i: PersonId): boolean => sliceOf(w).leaders.includes(i);
const squadOf = (w: Readonly<World>, i: PersonId): Squad | null => { const s = w.people[i]?.squad; return s ? w.squads[s] : null; };
/** The squad somebody leads, or null. */
export const ledBy = (w: Readonly<World>, i: PersonId): Squad | null => { const q = squadOf(w, i); return q && q.who[0] === i ? q : null; };
/** How many can go with somebody. */
export const follow = (w: World, p: Person): number => (isLeader(w, p.id) ? MOST_SQUAD - 1 : p.trait === 'charismatic' ? 1 + others.traits.level(w, p.id) : 1);
/** The one all of a line go with, from any squad in it. */
function topOf(w: Readonly<World>, q: Squad): Squad { let t = q; for (let k = 0; t.under && w.squads[t.under] && k < 60; k++) t = w.squads[t.under]; return t; }
const wide = (n: number): number => (n > 12 ? 6 : 3);

/* ---- the slice, copied only where something in it is new ---- */
interface Draft { s: Slice; new: boolean; next: number; off: Set<SquadId> } // `next`: the number the next squad gets. `off`: those that are being dismissed
const draft = (w: World): Draft => ({ s: sliceOf(w), new: false, next: w.next, off: new Set() });
/** Whoever is gone leads nobody, and nothing is asked about them any more. Looked at when there are other people than before; a list that was seen has nobody in it who is gone. */
const seen = new WeakSet<readonly Person[]>();
function forgets(w: World, d: Draft): void {
  const all = peopleOf(w); if (seen.has(all)) return; seen.add(all); const { leaders, asked: said } = d.s; if (leaders.every((i) => w.people[i]) && Object.keys(said).every((i) => w.people[i as PersonId])) return;
  const s = fresh(d); s.leaders = leaders.filter((i) => w.people[i]); s.asked = Object.fromEntries(Object.entries(said).filter(([i]) => w.people[i as PersonId])) as Slice['asked'];
}
const fresh = (d: Draft): Slice => { if (!d.new) { d.s = { leaders: d.s.leaders, asked: d.s.asked, stands: { ...d.s.stands } }; d.new = true; } return d.s; };
const put = (d: Draft, i: PersonId, st: Stand | null): void => { if (d.s.stands[i] === st) return; const s = fresh(d); if (st) s.stands[i] = st; else delete s.stands[i]; };
const kept = (d: Draft): Effect[] => (d.new ? [{ do: 'slice', value: d.s }] : []);
const wellOf = (w: World, who: readonly PersonId[]): number => { let n = 0; for (const i of who) n += w.people[i]?.health ?? 0; return n; };
/** Others belong to it now. Nobody was hurt by that, so what they had is taken off and what the new ones have is added. */
const withWho = (w: World, st: Stand, who: PersonId[]): Stand => ({ ...st, who, well: st.well - wellOf(w, st.who.filter((x) => !who.includes(x))) + wellOf(w, who.filter((x) => !st.who.includes(x))) });
/** Whoever comes along with one belongs to no other squad any more. */
function belongs(w: World, d: Draft, to: PersonId, who: readonly PersonId[]): void { for (const i in d.s.stands) { const st = d.s.stands[i as PersonId]; if (i !== to && who.some((x) => x !== i && st.who.includes(x))) put(d, i as PersonId, withWho(w, st, st.who.filter((x) => x === i || !who.includes(x)))); } }

/* ---- where ---- */
/** A spot in words: the nearest place of the land, or a town that is nearer. */
export function whereOf(w: Readonly<World>, land: LandId, c: Cell): string {
  let best = WHERE.home; let bd = Infinity; for (const [k, at] of Object.entries(w.lands[land].survey.places)) { const d = apart2(at, c); if (d < bd && (k !== 'camp' || d < 64)) { best = WHERE[k]; bd = d; } }
  for (const t of Object.values(w.towns)) if (t.land === land && apart2(t.at, c) <= bd) { best = t.name || WHERE.camp; bd = apart2(t.at, c); } return best;
}
/** What a squad does or will do, for the line and the cards. `alone`: said of the time when nobody is with it. */
export function tells(w: Readonly<World>, leader: PersonId, st: Stand, alone: boolean): Say {
  const name = w.people[leader]?.name ?? ''; const land = w.people[leader]?.land; if (!land) return say('lead/goes-none', { name }); const to = st.do === 'carry' && st.to ? w.things[st.to] : null; const where = whereOf(w, land, to ? to.at : st.at); const lies = st.do === 'fell' && !st.to ? '-lies' : '';
  if (!alone && st.rests && st.do !== 'none') return say('lead/is-apart'); return { key: `lead/${alone ? 'goes' : 'is'}-${st.do}${lies}`, with: { name, where, ...(st.what ? { what: st.what } : {}) } };
}

/* ---- who comes along ---- */
/** Why somebody cannot be asked along by anybody at all, or null. */
function unfit(w: World, p: Person, trip: Person['trip'] = null): Say | null {
  const no = (key: string): Say => ({ key: `lead/${key}`, with: { name: p.name } });
  return p.by ? no('steered') : p.down !== null ? no('is-down') : !isGrown(w, p) ? no('young') : p.trip !== trip ? no('away') : p.squad ? no('in-squad') : p.hunger >= 2 ? no('hungry') : p.health <= 6 ? no('weak') : null;
}
/** Why `p` does not come along with `me`, or null when they do. */
export function comes(w: World, me: Person, p: Person): Say | null {
  const why = unfit(w, p, me.trip); if (why) return why; const a = placeOf(w, me); const b = placeOf(w, p); const q = squadOf(w, me.id);
  if (p.land !== me.land || apart2(a, b) > CALL || !same(w, me.land, a, b)) return say('lead/too-far', { name: p.name });
  if (q && q.who[0] !== me.id) return say('lead/follows', { name: me.name }); return (q ? q.who.length - 1 : 0) >= follow(w, me) ? say('lead/full', { name: me.name }) : null;
}
/** Why whoever is steered does not go with another leader, or null when they do. The same question for the card and for the entry. */
export function joins(w: World, me: Person, h: Person): Say | null {
  const no = (key: string, name: string): Say => ({ key: `lead/${key}`, with: { name } }); const mine = squadOf(w, me.id); const q = squadOf(w, h.id);
  if (h.down !== null) return no('is-down', h.name); if (h.trip) return no('away', h.name); if (me.trip) return no('away', me.name); if (!asked(w, me, h)) return no('too-far', h.name); if (mine && mine.who[0] !== me.id) return no('follows', me.name); if (q && q.who[0] !== h.id) return no('in-squad', h.name);
  if (mine) { for (let u = q, k = 0; u && k < 60; u = (u.under && w.squads[u.under]) || null, k++) if (u === mine) return no('behind', h.name); return null; } return h.by ? no('steered', h.name) : q && q.who.length >= MOST_SQUAD ? no('full', h.name) : null;
}
/** The first `n` of a town who are free to come: whoever has no task first, then the nearest, then by number. */
function raised(w: World, leader: Person, town: TownId, n: number): PersonId[] {
  const c = placeOf(w, leader); return peopleIn(w, leader.land).filter((p) => p !== leader && (p.stays ?? p.town) === town && !unfit(w, p, leader.trip)).map((p) => ({ i: p.id, s: p.plan?.slot ? 1 : 0, d: apart2(placeOf(w, p), c) })).sort((a, b) => a.s - b.s || a.d - b.d || num(a.i) - num(b.i)).slice(0, n).map((x) => x.i);
}
/** How many of their town would come to somebody who may lead, for the card. */
export const free = (w: World, p: Person): number => raised(w, p, p.stays ?? p.town, MOST_SQUAD - 1).length;
/** Is somebody close enough to be spoken to, on the same bank? */
export const asked = (w: World, me: Person, p: Person): boolean => me.land === p.land && apart2(placeOf(w, me), placeOf(w, p)) <= CALL && same(w, me.land, placeOf(w, me), placeOf(w, p));
/** Whom a town sends: its own leader if they may lead, else whoever may and is best known. */
export function headOf(w: World, t: Town): Person | null {
  let best: Person | null = null; for (const i of sliceOf(w).leaders) { const p = w.people[i]; if (!p || (p.stays ?? p.town) !== t.id || p.land !== t.land || p.by || p.squad || p.trip || p.down !== null) continue; if (p.id === t.leader) return p; if (!best || p.rep > best.rep || (p.rep === best.rep && num(p.id) < num(best.id))) best = p; }
  return best;
}
/** About whom it is asked whether they should lead, in the land of whoever is steered: the best known first. One at a time, and nothing while the game is closed. */
export function question(w: World, land: LandId): Person | null {
  if (!asks(w)) return null; const s = sliceOf(w); let best: Person | null = null;
  for (const p of peopleIn(w, land)) if (p.rep >= KNOWN && (!best || p.rep > best.rep) && p.rep > (s.asked[p.id] ?? 0) && !s.leaders.includes(p.id) && isGrown(w, p)) best = p; return best;
}

/* ---- what the land has near a spot. The same whenever it is asked ---- */
const woods = new WeakMap<Survey, Map<Cell, Survey['trees']>>(); const downs = new WeakMap<number[], Set<number>>();
/** The trees within ten cells of a spot and on its bank, the nearest first. Not a tall one by the narrows: that is somebody's way over. */
function treesBy(w: World, land: LandId, c: Cell): Survey['trees'] {
  const s = w.lands[land].survey; let m = woods.get(s); if (!m) woods.set(s, m = new Map()); let l = m.get(c); if (l) return l; const na = s.places.narrows; if (m.size > 200) m.clear();
  m.set(c, l = s.trees.filter(([, at, tall]) => apart2(at, c) <= TREES && same(w, land, at, c) && !(tall && na !== undefined && apart2(at, na) <= 11)).sort((a, b) => apart2(a[1], c) - apart2(b[1], c) || a[0] - b[0])); return l;
}
/** The same, with those that somebody has planted: they come and go, so nothing is kept of them. */
function woodBy(w: World, land: LandId, c: Cell): Survey['trees'] { const own = others.hands.trees(w, land).filter(([, at]) => apart2(at, c) <= TREES && same(w, land, at, c)); return own.length ? [...treesBy(w, land, c), ...own].sort((a, b) => apart2(a[1], c) - apart2(b[1], c) || a[0] - b[0]) : treesBy(w, land, c); }
/** Trees that are down. The list only grows, so the set is brought up to its length. */
function felled(w: World, land: LandId): Set<number> { const l = w.lands[land].felled; let s = downs.get(l); if (!s) downs.set(l, s = new Set()); for (let i = s.size; i < l.length; i++) s.add(l[i]); return s; }
/** The cells with berries within six cells of a spot and on its bank, the nearest first. Not those the boar minds about. */
function bushesBy(w: World, land: LandId, c: Cell): Cell[] {
  const g = gridOf(w, land).ground; const u = c % WIDE; const v = Math.floor(c / WIDE); const l: Cell[] = [];
  for (let dv = -6; dv <= 6; dv++) for (let du = -6; du <= 6; du++) { if (du * du + dv * dv > BUSHES || u + du < 0 || u + du >= WIDE || v + dv < 0 || v + dv >= HIGH) continue; const x = c + dv * WIDE + du; if (g[x] === 'w' && openAt(w, land, x) && same(w, land, x, c) && !others.boar.minds(w, land, x)) l.push(x); }
  return l.sort((a, b) => apart2(a, c) - apart2(b, c) || a - b);
}

/** Is there anything of it by a spot? For the card, before the order is given. */
export function grows(w: World, land: LandId, c: Cell, what: 'fell' | 'forage'): Say | null { if (what === 'forage') return bushesBy(w, land, c).length ? null : say('lead/no-berries'); const gone = felled(w, land); return woodBy(w, land, c).some(([id]) => !gone.has(id)) ? null : say('lead/no-tree'); }

/* ---- what is spoken for: everybody in a land is looked at once, and only when somebody is given something to do ---- */
interface Counts { takes: Map<string, number>; puts: Map<ThingId, number>; at: Map<string, number> }
interface Claims { arming: boolean; trees: Set<Cell>; cells: Set<Cell>; readonly n: Counts; bushes: Map<Cell, Cell[]>; none: Set<string>; add(steps: readonly Step[]): void } // `arming`: somebody is getting an axe. `bushes`: those of a spot, looked up once. `none`: orders by which there is nothing left to begin: what is spoken for only grows
const count = <K>(m: Map<K, number>, k: K, n: number): void => { m.set(k, (m.get(k) ?? 0) + n); };
/** What somebody does who gets an axe, out of a store or by making one. */
const ARMING = new Set<Kind>(['hands/break', 'hands/stone', 'hands/axe', 'hands/tool-take']); const GETS = new Set<Kind>(['hands/axe', 'hands/tool-take']);
const spots = (c: Claims, steps: readonly Step[]): void => { for (const s of steps) if (s.do === 'act') { if (s.act.kind === 'hands/fell') c.trees.add(s.act.on as Cell); else if (s.act.kind === 'hands/forage') c.cells.add(s.act.on as Cell); else if (GETS.has(s.act.kind)) c.arming = true; } };
function counts(c: Counts, steps: readonly Step[]): void {
  let first = true; for (const s of steps) if (s.do === 'act') { const { act } = s; if (first && !act.own && act.kind !== 'hands/fell' && act.kind !== 'hands/forage') { count(c.at, `${act.kind}|${act.on}`, 1); first = false; } } else if (s.do === 'take') count(c.takes, `${s.at}|${s.what}`, s.n); else if (s.do === 'put') count(c.puts, s.at, s.n);
}
/** How much is spoken for is counted only if somebody asks for it: most orders need the spots alone. */
function claims(w: World, land: LandId): Claims {
  const plans: (readonly Step[])[] = []; let n: Counts | null = null; const c: Claims = { arming: false, trees: new Set(), cells: new Set(), bushes: new Map(), none: new Set(), get n() { if (!n) { n = { takes: new Map(), puts: new Map(), at: new Map() }; for (const l of plans) counts(n, l); } return n; }, add(l) { spots(c, l); if (n) counts(n, l); else plans.push(l); } };
  for (const p of peopleIn(w, land)) if (p.plan) c.add(p.plan.steps); return c;
}
const spoken = new WeakMap<World, { t: number; by: Map<LandId, Claims> }>();
/** The same for everybody near who is given something in one tick: what is handed out is added to it as it goes. Not for a far land, which lives an hour at a time while many ticks go by here. */
function claimsNow(w: World, land: LandId): Claims { let m = spoken.get(w); if (!m || m.t !== w.t) spoken.set(w, m = { t: w.t, by: new Map() }); let c = m.by.get(land); if (!c) m.by.set(land, c = claims(w, land)); return c; }
/** How many pieces more of it go in there, with what others are on the way with. */
const roomIn = (x: Thing, what: Good, c?: Claims): number => fitsIn(x, what) - (c?.n.puts.get(x.id) ?? 0);
const freeOf = (x: Thing, what: Good, c: Claims): number => (x.holds?.[what] ?? 0) - (c.n.takes.get(`${x.id}|${what}`) ?? 0);

/* ---- giving somebody something to do ---- */
/** About how long a walk takes, in ticks, with something in the arms: by air, since it only says how much to give at a time. */
const stroll = (a: Cell, b: Cell): number => { const du = Math.abs((a % WIDE) - (b % WIDE)); const dv = Math.abs(Math.floor(a / WIDE) - Math.floor(b / WIDE)); return 9 * Math.max(du, dv) + 4 * Math.min(du, dv); };
const go = (to: Cell): Step => ({ do: 'go', to });
/** Laid down where they stand: all but so many loads. */
const down = (on: Cell, keep: number): Step => ({ do: 'act', act: { kind: 'hands/down', on, need: 0, own: 1, data: keep } });
const HOME = ['lead/back', 'lead/home']; // what is no work
const works = (p: Person): boolean => p.plan?.from === 'lead' && !HOME.includes(p.plan.why.key);
/** What an act is done to: where a thing is, or the cell. Null when the thing is gone. */
const spotOf = (w: World, a: Act): Cell | null => { if (typeof a.on === 'number') return a.on; const x = w.things[a.on]; return x ? whereIs(w, x) : null; };
/** Places for those who help, round the spot where the leader stood to it, and no farther from the work than that: what a part asked of the leader holds for them too. */
function stands(w: World, land: LandId, at: Cell, act: Act): Cell[] {
  const on = spotOf(w, act); if (on === null || act.kind === 'river/lay') return [at]; const { gap } = w.lands[land].survey; const far = (c: Cell): number => (act.kind === 'hands/clear' ? gap.cells.reduce((n, x) => Math.min(n, apart2(x, c)), 1e9) : apart2(on, c)); const most = Math.max(far(at), 4); const l = [at];
  const u = at % WIDE; for (let dv = -2; dv <= 2; dv++) for (let du = -2; du <= 2; du++) { const c = at + dv * WIDE + du; if (!(du || dv) || du * du + dv * dv > 5 || u + du < 0 || u + du >= WIDE || c < 0 || c >= WIDE * HIGH) continue; if (openAt(w, land, c) && !'~:='.includes(gridOf(w, land).ground[c]) && same(w, land, c, at) && far(c) <= most) l.push(c); }
  return [at, ...l.slice(1).sort((a, b) => (apart2(a, at) >= 2 ? 0 : 1) - (apart2(b, at) >= 2 ? 0 : 1) || far(a) - far(b) || a - b)];
}
interface Hand { p: Person; at: Cell; steps: Step[]; ticks: number; load: Goods; axe: boolean } // as they will be once they have done what they have been given
/** The next round of an order for one of them, or null when there is none to be had. */
function round(w: World, land: LandId, st: Stand, h: Hand, c: Claims, most: number): { steps: Step[]; ticks: number; at: Cell; load: Goods } | null {
  const { p } = h; const to = st.to ? w.things[st.to] : null; const full = borne(h.load); const arms = (what: Good, dry: boolean): number => dry ? Math.floor(bears(w, p, what) / SIZE[what]) : Math.max(1, Math.floor(SAFE / SIZE[what])); /* the water leaves one piece, whatever its size */
  const bring = (x: Thing, what: Good, n: number): { steps: Step[]; at: Cell } => { const at = whereIs(w, x); return { steps: [go(at), { do: 'put', at: x.id, what, n }], at }; };
  const lay: Step[] = full && !(st.do === 'forage' && EDIBLE.some((k) => h.load[k])) && !(st.what && h.load[st.what]) && !(st.do === 'fell' && h.load.wood) ? [down(h.at, 0)] : [];
  switch (st.do) {
    case 'fell': {
      const left = to ? roomIn(to, 'wood', c) : 0; if (to && left > 0) {
        if (h.load.wood) { const b = bring(to, 'wood', h.load.wood); return { ...b, ticks: stroll(h.at, b.at), load: {} }; } let best: Thing | null = null; const toAt = whereIs(w, to);
        for (const x of thingsOf(w, land, 'hands/heap')) if (x !== to && !x.trip && apart2(x.at, st.at) <= TREES && same(w, land, x.at, st.at) && apart2(x.at, toAt) > 4 && freeOf(x, 'wood', c) > 0 && (!best || apart2(x.at, h.at) < apart2(best.at, h.at))) best = x;
        if (best) { const n = Math.min(arms('wood', others.river.dry(w, land, best.at, toAt)), freeOf(best, 'wood', c), left); const b = bring(to, 'wood', n); if (n > 0) return { steps: [...lay, go(best.at), { do: 'take', at: best.id, what: 'wood', n }, ...b.steps], ticks: stroll(h.at, best.at) + stroll(best.at, b.at) + 20, at: b.at, load: {} }; }
      }
      const key = `fell${st.at}`; if (c.none.has(key)) return null; const gone = felled(w, land); const trees = woodBy(w, land, st.at); if (!h.axe) { // no tree without one. They get theirs one after another
        if (h.steps.length || c.arming || !trees.some(([id, at]) => !gone.has(id) && !c.trees.has(at))) return null; if (lay.length) return { steps: lay, ticks: 5, at: h.at, load: {} }; const steps = others.hands.arm(w, p, 'axe'); if (!steps?.length) return null; const end = steps.reduce((at, s) => (s.do === 'go' ? s.to : at), h.at); return { steps, ticks: stroll(h.at, end) + 400, at: end, load: h.load };
      }
      for (const [id, at] of trees) if (!gone.has(id) && !c.trees.has(at) && reach(w, land, at, st.at)) return { steps: [go(at), { do: 'act', act: { kind: 'hands/fell', on: at, need: 120, data: id, trade: 'builder' } }], ticks: stroll(h.at, at) + 120, at, load: h.load };
      c.none.add(key); return null;
    }
    case 'forage': {
      const key = `forage${st.at}`; if (!full && c.none.has(key)) return null; const town = p.stays ?? p.town; const s = to && roomIn(to, BERRIES, c) > 0 ? to : storeBy(w, town, st.at, BERRIES, 'room'); if (!s && !full && st.who.length && storesOf(w, town).length) return null; /* what goes in nowhere nobody picks */ const home = s && s.land === land && reach(w, land, st.at, whereIs(w, s)) ? s : null; const one = home && !others.river.dry(w, land, st.at, whereIs(w, home)); const n = Math.min(Math.floor(arms(BERRIES, !one) - (lay.length ? 0 : full)), home && !full ? Math.max(0, roomIn(home, BERRIES, c)) : 99);
      const home2 = (k: number): { steps: Step[]; at: Cell } => (home ? { steps: [go(whereIs(w, home)), ...EDIBLE.flatMap((what): Step[] => { const m = (h.load[what] ?? 0) + (what === BERRIES ? k : 0); return m ? [{ do: 'put', at: home.id, what, n: m }] : []; })], at: whereIs(w, home) } : { steps: [], at: h.at });
      if (n <= 0) { const b = home2(0); return b.steps.length ? { ...b, ticks: stroll(h.at, b.at), load: {} } : null; }
      let l = c.bushes.get(st.at); if (!l) c.bushes.set(st.at, l = bushesBy(w, land, st.at)); for (const at of l) if (!c.cells.has(at) && reach(w, land, at, st.at)) { const b = home2(n); return { steps: [...lay, go(at), ...Array.from({ length: n }, (): Step => ({ do: 'act', act: { kind: 'hands/forage', on: at, need: 1800, own: 1, trade: 'forager' } })), ...b.steps], ticks: stroll(h.at, at) + n * 1800 + stroll(at, b.at), at: b.at, load: home ? {} : { [BERRIES]: n } }; }
      c.none.add(key); return null;
    }
    case 'carry': {
      const from = st.from ? w.things[st.from] : null; const { what } = st; if (!to || !what) return null; const b0 = whereIs(w, to); const room = roomIn(to, what, c); if (h.load[what]) { const b = bring(to, what, h.load[what]!); return { ...b, ticks: stroll(h.at, b.at), load: {} }; }
      if (!from) return null; const a0 = whereIs(w, from); const dry = others.river.dry(w, land, a0, b0); const n = Math.min(arms(what, dry), freeOf(from, what, c), room); if (n <= 0) return null; const b = bring(to, what, n);
      const steps: Step[] = [...lay, go(a0), { do: 'take', at: from.id, what, n }, ...b.steps]; let ticks = stroll(h.at, a0) + stroll(a0, b0) + 20; let at = b0; const back = returns(w, from, to, what); // and not with empty arms on the way back
      if (back) { const m = Math.min(arms(back[0], dry), roomIn(from, back[0], c), freeOf(to, back[0], c), back[1] - (c.n.takes.get(`${to.id}|${back[0]}`) ?? 0)); if (m > 0) { steps.push({ do: 'take', at: to.id, what: back[0], n: m }, go(a0), { do: 'put', at: from.id, what: back[0], n: m }); ticks += stroll(a0, b0); at = a0; } }
      return { steps, ticks, at, load: {} };
    }
    case 'act': {
      const act = st.act; if (!act || (c.n.at.get(`${act.kind}|${act.on}`) ?? 0) >= PLACES || spotOf(w, act) === null || (w.rules.jobs && others.jobs.makes(w, p.id, act.kind) === null)) return null; /* what only a master can end is not for the others */ const l = stands(w, land, st.at, act); const at = l.find((x) => !c.cells.has(x)) ?? st.at; c.cells.add(at);
      const thing = typeof act.on === 'string'; const k = thing ? Math.max(1, Math.min(8, Math.floor((most * PLACES) / act.need))) : 1; return { steps: [go(at), ...Array.from({ length: k }, (): Step => ({ do: 'act', act }))], ticks: 1e6, at, load: h.load };
    }
  }
  return null;
}
/** What the first store lacks and the second can spare, between two towns. */
function returns(w: World, from: Thing, to: Thing, what: Good): [Good, number] | null {
  if (!from.town || !to.town || from.town === to.town || from.kind !== 'life/store' || to.kind !== 'life/store') return null; const lacks = others.work.lacks(w, from.town); const spare = others.work.spare(w, to.town);
  for (const k in lacks) if (k !== what && spare[k as Good] && to.holds?.[k as Good]) return [k as Good, Math.min(lacks[k as Good]!, spare[k as Good]!)]; return null;
}
/** How much longer somebody's plan takes, about. */
function remains(w: World, p: Person): Hand {
  let at = placeOf(w, p); let ticks = 0; for (const s of p.plan?.steps ?? NONE) if (s.do === 'go') { ticks += stroll(at, s.to); at = s.to; } else ticks += s.do === 'act' ? Math.max(0, s.act.need - Math.floor((w.done[doneKey(p, s.act)] ?? 0) / 100)) : s.do === 'wait' ? s.ticks : 10; return { p, at, steps: [...(p.plan?.steps ?? NONE)], ticks, load: {}, axe: has(p, 'axe') || !!p.plan?.steps.some((s) => s.do === 'act' && GETS.has(s.act.kind)) };
}
/** Work for all of these, a round for each in turn, until each has `most` ticks of it or there is no more. What each is to do, with the steps they have already. */
function deal(w: World, land: LandId, st: Stand, who: readonly Person[], most: number, c: Claims): Hand[] {
  const l = who.map((p): Hand => (works(p) && p.plan!.why.key !== 'lead/wait' ? remains(w, p) : { p, at: placeOf(w, p), steps: [], ticks: 0, load: p.load, axe: has(p, 'axe') })); const open = new Set(l.filter((h) => !h.steps.length || h.ticks < HOUR));
  for (let k = 0; k < 20 && open.size; k++) for (const h of open) { if (h.steps.length && h.ticks >= most) { open.delete(h); continue; } const r = round(w, land, st, h, c, most); if (!r) { open.delete(h); continue; } c.add(r.steps); h.steps.push(...r.steps); h.ticks += r.ticks; h.at = r.at; h.load = r.load; h.axe ||= r.steps.some((s) => s.do === 'act' && GETS.has(s.act.kind)); if (most === 1) open.delete(h); }
  return l;
}
const WHY: Partial<Record<Does, Kind>> = { fell: 'lead/fell', forage: 'lead/forage', carry: 'lead/carry', act: 'lead/act' };
const plan = (w: World, p: Person, why: Kind, steps: Step[]): Plan => ({ from: 'lead', why: { key: why }, steps: p.pulls ? [{ do: 'unhitch' }, ...steps] : steps, gone: 0, start: placeOf(w, p) });
const give = (who: PersonId, what: Plan | null): Effect => ({ do: 'plan', who, plan: what });
/** Work by the order for whoever of them has none or little, as effects. */
const handOut = (w: World, land: LandId, st: Stand, who: readonly Person[], most: number, c: Claims): Effect[] => deal(w, land, st, who, most, c).flatMap((h) => (!h.steps.length || (works(h.p) && h.steps.length === h.p.plan!.steps.length) ? [] : [give(h.p.id, plan(w, h.p, WHY[st.do]!, h.steps))]));

/* ---- beside a leader who is steered ---- */
type Doing = { do: 'walk' | 'fell' | 'forage' | 'act' | 'lift' | 'put' | 'still'; act?: Act; at?: ThingId; what?: Good };
/** What whoever leads is at, as those behind them see it. */
function doing(me: Person): Doing {
  if (me.mask) return { do: 'walk' }; const s = me.plan?.steps[0]; if (!s) return { do: 'still' };
  if (s.do === 'go') return { do: 'walk' }; if (s.do === 'take' || s.do === 'put') return { do: s.do === 'take' ? 'lift' : 'put', at: s.at, what: s.what };
  if (s.do !== 'act') return { do: 'still' }; const { act } = s; return act.kind === 'hands/fell' ? { do: 'fell', act } : act.kind === 'hands/forage' ? { do: 'forage', act } : !act.own && (act.need >= LONG || act.kind === 'homes/build') ? { do: 'act', act } : { do: 'still' };
}
/** Is what one of them is doing something the leader has left off? What everybody does alone, felling and picking, is finished while the leader is near. */
function leftOff(w: World, me: Person, at: Cell, d: Doing, p: Person): boolean {
  let to: Cell | null = null; if (p.plan!.steps.some((s) => s.do === 'act' && ARMING.has(s.act.kind))) return !!d.act && d.act.kind !== 'hands/fell'; // an axe is got to the end
  for (const s of p.plan!.steps) if (s.do === 'act' && s.act.kind !== 'hands/down') { if (s.act.kind === 'hands/fell' || s.act.kind === 'hands/forage') { if (d.act && d.act.kind !== s.act.kind) return true; to = s.act.on as Cell; break; } return d.do !== 'act' || d.act!.kind !== s.act.kind || d.act!.on !== s.act.on; } else if (s.do === 'take' || s.do === 'put') { const x = w.things[s.at]; if (!x) return true; to = whereIs(w, x); break; } else if (s.do === 'go') to = s.to;
  return to !== null && apart2(to, at) > TREES;
}
const theirs = (p: Person, x: Thing): boolean => (p.trip || x.trip ? x.trip === p.trip : !x.town || x.town === p.town || x.town === p.stays);
/** The squads of a land with those that go with each: the first one gives the order for all. */
function bands(w: World, land: LandId): Squad[][] { const out: Squad[][] = []; for (const [q, front] of lineOf(w, land)) if (front) out[out.length - 1].push(q); else out.push([q]); return out; }
/** Those of a band who do as this squad's leader does: its own people and the squads behind it, but for those behind somebody nearer who is steered. */
const ofIts = (w: World, band: readonly Squad[], q: Squad): Squad[] => band.filter((b) => { for (let u: Squad | null = b, k = 0; u && k < 60; u = (u.under && w.squads[u.under]) || null, k++) { if (u === q) return true; if (w.people[u.who[0]].by) return false; } return false; });
/** Whoever of a band can be given something: nobody steers them, they can walk, and they are at nothing of their own. */
const idle = (w: World, band: readonly Squad[], more: (p: Person) => boolean = () => false): Person[] => { const out: Person[] = []; for (const q of band) for (const i of q.who) { const p = w.people[i]; if (!p.by && p.down === null && !still(w, p) && (ranked(w, p) || (p.plan?.why.key === 'lead/back') || more(p))) out.push(p); } return out; };
function beside(w: World, land: LandId, band: readonly Squad[], me: Person, st: Stand | undefined, claimed: () => Claims): Effect[] {
  const out: Effect[] = []; const at = placeOf(w, me); const d = doing(me);
  for (const q of band) for (const i of q.who) { const p = w.people[i]; if (p !== me && !p.by && works(p) && leftOff(w, me, at, d, p)) { const to = slotOf(w, q, i); out.push(give(i, { from: 'lead', why: { key: 'lead/back' }, steps: [go(to)], gone: 0, start: placeOf(w, p) })); } }
  if (d.do === 'walk') return out; const l = idle(w, band).filter((p) => p !== me); if (!l.length) return out;
  if (d.do === 'fell' || d.do === 'forage') { const free = l.filter((p) => apart2(placeOf(w, p), at) <= 400); return [...out, ...handOut(w, land, { who: NONE, do: d.do, land, at, night: 0, rests: 0, well: 0 }, free, 1, claimed()).flatMap((e) => near1(e, d.do as Does))]; }
  if (d.do === 'act') { const c = claimed(); for (const p of l) c.cells.add(placeOf(w, me)); return [...out, ...handOut(w, land, { who: NONE, do: 'act', land, at, act: { ...d.act! }, night: 0, rests: 0, well: 0 }, l, 1, c)]; }
  /* the same goods into every pair of arms, and out of them again */
  const by = thingsOf(w, land).filter((x) => (x.holds || x.room) && !x.puller && theirs(me, x) && apart2(x.at, at) <= CLOSE && same(w, land, x.at, at)); if (!by.length) return out; const c = claimed(); by.sort((a, b) => apart2(a.at, at) - apart2(b.at, at) || num(a.id) - num(b.id));
  const what = d.do === 'lift' ? d.what! : (Object.keys(me.load) as Good[]).find((k) => k !== 'seed'); if (d.do === 'still' && !st?.still) return out; const lifts = d.do === 'lift' || (d.do === 'still' && what); const taken = d.do === 'lift' ? d.at : st?.from;
  for (const p of l) {
    if (lifts) {
      if (borne(p.load) || p.pulls || !what) continue; const x = by.find((y) => (y.kind === 'hands/heap' || y.id === taken) && freeOf(y, what, c) > 0); if (!x) break; const n = Math.min(freeOf(x, what, c), holdsYet(w, p, what)); if (n <= 0) continue;
      const steps: Step[] = [go(x.at), { do: 'take', at: x.id, what, n }]; c.add(steps); out.push(give(p.id, plan(w, p, 'lead/lift', steps)));
    } else if (borne(p.load) && !(me.pulls && loads(w.things[me.pulls]?.holds ?? {}))) {
      const steps: Step[] = []; for (const k of Object.keys(p.load) as Good[]) { const x = by.find((y) => (y.kind === 'life/store' || y.kind === 'hands/heap' || (y.kind === 'homes/site' && k === BUILDS[builtOf(y)].of) || (y.kind === 'homes/barrel' && k === 'water')) && roomIn(y, k, c) > 0); if (x) steps.push(go(x.at), { do: 'put', at: x.id, what: k, n: Math.min(p.load[k]!, roomIn(x, k, c)) }); }
      if (steps.length) { c.add(steps); out.push(give(p.id, plan(w, p, 'lead/put', steps))); }
    }
  }
  return out;
}
/** Beside a leader nobody walks home with every load: they pick one and stay, and whoever has full arms stays in the ranks. */
const near1 = (e: Effect, d: Does): Effect[] => { if (d !== 'forage' || e.do !== 'plan' || !e.plan) return [e]; const k = e.plan.steps.findIndex((s) => s.do === 'act' && s.act.kind === 'hands/forage'); return k < 0 ? [] : [{ ...e, plan: { ...e.plan, steps: e.plan.steps.slice(0, k + 1) } }]; };
/** Is the head about to wade, or wading already? */
function wades(w: World, q: Squad): boolean { const c = q.trail[0]; const g = gridOf(w, q.land).ground; if (g[c] === ':' && openAt(w, q.land, c) === 70) return true; const [hu, hv] = HEAD[q.face - 1]; for (let k = 1; k <= 3; k++) { const x = c + Math.trunc((hv * k) / 700) * WIDE + Math.trunc((hu * k) / 700); if (g[x] === ':' && openAt(w, q.land, x) === 70) return true; } return false; }
/** Whoever in the ranks has more than the room of one wood lays the rest down before the water takes it. */
function lightened(w: World, land: LandId, band: readonly Squad[]): Effect[] {
  if (!wades(w, band[0])) return NONE; const h = w.people[band[0].who[0]]; const o = band[0].order.do; if (h.by ? !h.mask && h.plan?.steps[0]?.do !== 'go' : o !== 'go') return NONE; const out: Effect[] = []; const g = gridOf(w, land).ground;
  for (const q of band) for (const i of q.who) { const p = w.people[i]; if (!ranked(w, p) || borne(p.load) <= SAFE) continue; const c = placeOf(w, p); if (g[c] !== ':') out.push(give(i, plan(w, p, 'lead/lay-down', [down(c, 1)]))); } return out;
}

/* ---- what the order is, read off whoever leads ---- */
const HARM = /^(boar|wolves)\//; // nothing of that is gone on with
const workOf = (p: Person): string | undefined => { const s = p.by ? p.plan?.steps[0] : undefined; return s?.do === 'act' ? `${s.act.kind}|${s.act.on}` : undefined; };
/** The order as what a steered leader is doing now makes it. The same one comes back when nothing in it is new. */
function read(w: World, me: Person, st: Stand): Stand {
  const c = placeOf(w, me); const s = me.plan?.steps[0]; let n = st; const set = (more: Partial<Stand>): void => { n = { ...n, ...more }; for (const k in n) if (n[k as keyof Stand] === undefined) delete n[k as keyof Stand]; };
  const begun = (more: Partial<Stand>): void => set({ land: me.land, act: undefined, what: undefined, from: undefined, to: undefined, put: undefined, said: undefined, was: undefined, amid: undefined, ...more });
  const laid = (x: Thing, what: Good): void => { if (((n.do === 'fell' && what === 'wood') || (n.do === 'forage' && EDIBLE.includes(what))) && !(n.from && n.what === what)) { if (n.to !== x.id) set({ to: x.id }); } else if (n.from && n.what === what && n.from !== x.id && (n.do !== 'carry' || n.to !== x.id)) begun({ do: 'carry', at: whereIs(w, w.things[n.from] ?? x), what, from: n.from, to: x.id }); };
  const amid = !!n.amid && workOf(me) === n.amid; if (n.amid && !amid) set({ amid: undefined });
  if (s?.do === 'act' && !amid) {
    const { act } = s; const on = act.on as Cell; if (act.kind === 'hands/fell' || act.kind === 'hands/forage') { const k = act.kind === 'hands/fell' ? 'fell' : 'forage'; if (n.do !== k || n.at !== on || n.said || n.from) begun({ do: k, at: on, ...(n.do === k && n.to ? { to: n.to } : {}) }); }
    else if (!act.own && (act.need >= LONG || act.kind === 'river/lay' || act.kind === 'homes/build') && !HARM.test(act.kind)) { const put = w.done[doneKey(me, act)] ?? 0; if (n.do !== 'act' || n.act?.kind !== act.kind || n.act.on !== act.on) begun({ do: 'act', at: c, act: { ...act }, put }); else if ((n.put ?? 0) < put && put - n.put! >= 5000) set({ put }); } // where they stand to it, not what it is done to: the way over is begun beside the tree and not at the narrows
  } else if (s?.do === 'take') { const x = w.things[s.at]; const own = x && ((n.do === 'fell' && s.what === 'wood') || (n.do === 'forage' && EDIBLE.includes(s.what))) && x.kind === 'hands/heap' && apart2(x.at, n.at) <= TREES; if (x && !own && !(n.from === x.id && n.what === s.what)) set({ from: x.id, what: s.what, ...(n.do === 'carry' ? { do: 'none', to: undefined } : {}) }); }
  else if (s?.do === 'put') { const x = w.things[s.at]; if (x) laid(x, s.what); }
  /* something laid on the ground makes no plan: it is seen by what is gone from the arms and lies there now */
  const had = st.had ?? {}; const now = me.load; let other = false; for (const k of new Set([...Object.keys(had), ...Object.keys(now)]) as Set<Good>) if ((had[k] ?? 0) !== (now[k] ?? 0)) { other = true; if ((now[k] ?? 0) < (had[k] ?? 0) && s?.do !== 'put') { const x = thingsOf(w, me.land, 'hands/heap').find((y) => y.at === c && y.holds?.[k]); if (x) laid(x, k); } }
  if (other) set({ had: { ...now } }); if (w.t % 20 === 0) { const rest = !me.plan && !me.mask; if (rest !== !!n.still) set({ still: rest ? 1 : undefined }); }
  if (!n.said && ['fell', 'forage', 'act'].includes(n.do) && apart2(c, n.at) > LEFT && (n.do === 'act' || !borne(me.load))) begun({ do: 'none', at: c }); return n;
}

/* ---- when an order is over ---- */
/** Why there is nothing more to do by it, or null. */
function over(w: World, land: LandId, band: readonly Squad[], st: Stand): Say | null {
  const what = st.what ?? 'wood'; const done = (): Say => say('lead/work-done', { where: whereOf(w, land, st.at) }); const to = st.to ? w.things[st.to] : null; const holding = !!to && roomIn(to, what) > 0 && (st.do === 'carry' || st.do === 'fell') && band.some((q) => q.who.some((i) => w.people[i].load[what] && w.people[i].down === null)); if (holding) return null; // what is in their arms is brought there first
  switch (st.do) {
    case 'fell': { if (st.to && !to) return done(); if (to && roomIn(to, 'wood') <= 0) return say('lead/nowhere-to-put', { what: 'wood' }); const gone = felled(w, land); if (woodBy(w, land, st.at).some(([id, at]) => !gone.has(id) && reach(w, land, at, st.at))) return null; if (to && thingsOf(w, land, 'hands/heap').some((x) => x !== to && !x.trip && x.holds?.wood && apart2(x.at, st.at) <= TREES && same(w, land, x.at, st.at) && apart2(x.at, whereIs(w, to)) > 4)) return null; return say('lead/no-tree'); }
    case 'forage': { if (!bushesBy(w, land, st.at).length) return say('lead/no-berries'); const h = w.people[band[0].who[0]]; const l = storesOf(w, h.stays ?? h.town); return !l.length || (to && roomIn(to, BERRIES) > 0) || l.some((x) => roomIn(x, BERRIES) > 0) ? null : say('lead/nowhere-to-put', { what: BERRIES }); }
    case 'carry': { const from = st.from ? w.things[st.from] : null; if (!to) return done(); if (!from?.holds?.[what]) return say('lead/all-carried', { what, where: whereOf(w, land, whereIs(w, to)) }); return roomIn(to, what) <= 0 ? say('lead/nowhere-to-put', { what }) : null; }
    case 'act': {
      const act = st.act!; if (typeof act.on === 'string' && !w.things[act.on]) return done(); const now = w.done[`${land}|${act.kind}|${act.on}`] ?? 0; if (now >= act.need * 100) return say('lead/lacking', { where: whereOf(w, land, st.at) }); if (typeof act.on === 'string') return null;
      return now < (st.put ?? 0) || (st.put === undefined && !now && !band.some((q) => q.who.some((i) => w.people[i].plan?.steps.some((s) => s.do === 'act' && s.act.kind === act.kind && s.act.on === act.on)))) ? done() : null;
    }
  }
  return null;
}
/** Houses of theirs and fires that burn into the night, the nearest by the way there. */
function shelter(w: World, p: Person, c: Cell, l: readonly Thing[]): { at: Cell; k: number; bed: boolean } | null {
  const side = sideOf(w, p.land, c); let best: { at: Cell; k: number; bed: boolean } | null = null; for (const x of [...l].filter((y) => !isRoof(y) || y.town === p.town || y.town === p.stays).sort((a, b) => apart2(a.at, c) - apart2(b.at, c) || num(a.id) - num(b.id)).slice(0, 6)) { if (sideOf(w, p.land, x.at) !== side && !others.river.dry(w, p.land, c, x.at)) continue; const k = cost(w, p.land, c, x.at); if (reach(w, p.land, c, x.at) && (!best || k < best.k)) best = { at: x.at, k, bed: isRoof(x) }; }
  return best;
}
const lights = (w: World, land: LandId): Thing[] => { const h = hourOf(w.t); const to = w.t + Math.max(1, (h < 6 ? 0 : 20 - h)) * HOUR; const all = lampsOf(w, land).filter((x) => isRoof(x) || (x.light && x.light.r >= 7 && (x.light.to < 0 || x.light.to > w.t))); const l = all.filter((x) => isRoof(x) || x.light!.to < 0 || x.light!.to > to); return l.length ? l : all; };
const RING = [[2, 0], [2, 2], [0, 2], [-2, 2], [-2, 0], [-2, -2], [0, -2], [2, -2]] as const;
function besideLight(w: World, p: Person, to: { at: Cell; bed: boolean }): Cell { if (to.bed) return stand(w, p.land, to.at); const [du, dv] = RING[num(p.id) % 8]; const c = to.at + dv * WIDE + du; return openAt(w, p.land, c) && same(w, p.land, c, to.at) ? c : stand(w, p.land, to.at); }
/** Each to the nearest light or house. What the river would take is laid down first. */
function homeward(w: World, land: LandId, who: readonly PersonId[]): Effect[] {
  const l = lights(w, land); return who.flatMap((i) => { const p = w.people[i]; if (!p || p.by || p.down !== null || p.land !== land) return []; const c = placeOf(w, p); const to = shelter(w, p, c, l); if (!to) return works(p) ? [give(i, null)] : []; const at = besideLight(w, p, to); return at === c ? [give(i, null)] : [give(i, plan(w, p, 'lead/home', [go(at)]))]; });
}
/** Everybody of a band goes their own way. Each squad in it keeps in mind which one it goes with; only the first keeps its order. Whoever may not lead has a squad only as long as the order. */
function apart(w: World, d: Draft, band: readonly Squad[], keep: boolean): Effect[] {
  const top = band[0].who[0]; for (const q of band) {
    d.off.add(q.id);
    const i = q.who[0]; const st = d.s.stands[i]; if (!st) continue; const above = q.under && w.squads[q.under] ? w.squads[q.under].who[0] : undefined; if (!keep && i === top && !isLeader(w, i)) { put(d, i, null); continue; }
    const n: Stand = { ...st, who: st.who.filter((x) => w.people[x]), rests: 1, ...(above ? { with: above } : {}) }; if (!above) delete n.with; if (!keep || i !== top) { n.do = 'none'; for (const k of ['act', 'what', 'from', 'to', 'put', 'said', 'was'] as const) delete n[k]; } put(d, i, n);
  }
  return [...band].reverse().map((q) => ({ do: 'dismiss', id: q.id }));
}
/** The order is over: it is said why, and they are on their own again. Whoever is still carrying brings it there first. */
function finish(w: World, d: Draft, band: readonly Squad[], st: Stand, why: Say, news: Kind): Effect[] {
  const h = w.people[band[0].who[0]]; const out: Effect[] = [{ do: 'news', weight: 2, who: [h.id], at: placeOf(w, h), land: h.land, say: say(news, { name: h.name }), why }]; const hurt = news === 'lead/came-home'; const all = band.flatMap((q) => q.who); out.push(...apart(w, d, band, false));
  if (hurt) out.push(...homeward(w, h.land, all)); else if (st.do === 'act') for (const i of all) { const p = w.people[i]; if (!p.by && works(p)) out.push(give(i, null)); } return out;
}
/** Called together: whoever belongs to it and may come, and the squads that go with it, the hindmost first. */
function call(w: World, d: Draft, i: PersonId, ok: (p: Person) => boolean): { out: Effect[]; id: SquadId | null; who: PersonId[] } {
  const st = d.s.stands[i]; const lead = w.people[i]; const none = { out: [], id: null, who: [] }; if (!st || !lead || lead.down !== null || lead.squad) return none; const out: Effect[] = []; const over: SquadId[] = []; const all: PersonId[] = [];
  const most = st.with ? MOST_SQUAD - 1 : follow(w, lead); put(d, i, { ...st, rests: 0 }); for (const k in d.s.stands) if (d.s.stands[k as PersonId].with === i && d.s.stands[k as PersonId].rests && k !== i) { const sub = w.people[k as PersonId]; if (!sub || sub.by || !ok(sub)) continue; const r = call(w, d, k as PersonId, ok); if (r.id) { out.push(...r.out); over.push(r.id); all.push(...r.who); } }
  const who = st.who.slice(1).filter((x) => { const p = w.people[x]; return p && !p.squad && !p.by && p.down === null && p.land === lead.land && !p.trip && ok(p); }).slice(0, most); if (!who.length && !over.length) { put(d, i, st); return none; }
  const id: SquadId = `s${d.next++}`; out.push({ do: 'muster', leader: i, who, order: orderOf(w, lead, st), wide: wide(who.length + 1), ...(over.length ? { over } : {}) }); const up = st.who.filter((x) => w.people[x] && w.people[x].down === null); put(d, i, { ...st, who: up, rests: 0, night: 0, well: wellOf(w, up) }); return { out, id, who: [i, ...who, ...all] }; // whoever cannot walk this morning was hurt before it began
}
/** The foundation's order for what a squad was told: it walks them where they are sent, and for work each has a plan of their own. */
const orderOf = (w: World, lead: Person, st: Stand): Order => (!lead.by && (st.do === 'go' || st.do === 'hold') ? (placeOf(w, lead) === stand(w, lead.land, st.at) ? { do: 'hold' } : { do: 'go', to: stand(w, lead.land, st.at) }) : { do: 'follow' });
const WORK: readonly Does[] = ['fell', 'forage', 'carry', 'act'];

/* ---- by themselves ---- */
function next(w: World, p: Person): Plan | null {
  const st = sliceOf(w).stands[p.id]; const q = st && !st.rests && !p.trip ? ledBy(w, p.id) : null; if (!st || !q || st.do === 'none' || st.land !== p.land || q.order.do !== 'follow' || !goesOn(w)) return null; if (!WORK.includes(st.do)) return plan(w, p, 'lead/wait', [{ do: 'wait', ticks: 40 }]); const isNear = near(w).includes(p.land);
  const h = deal(w, p.land, st, [p], isNear ? 1 : FILL, isNear ? claimsNow(w, p.land) : claims(w, p.land))[0]; return h.steps.length ? plan(w, p, WHY[st.do]!, h.steps) : plan(w, p, 'lead/wait', [{ do: 'wait', ticks: isNear ? TURN + ((turnOf(p.id) - (w.t % TURN) + TURN) % TURN) : HOUR }]);
}

/* ---- once a second near, and once an hour everywhere ---- */
/** Whoever leads now is not whoever led: the order passes on. A squad that goes with another stays with it, whoever is at its head. */
function passOn(w: World, land: LandId, d: Draft): Effect[] {
  const out: Effect[] = []; const stands = d.s.stands; for (const i of Object.keys(stands) as PersonId[]) {
    const st = d.s.stands[i]; if (!st) continue; const p = w.people[i]; const q = p ? ledBy(w, i) : null; if ((p ? p.land : st.land) !== land) continue; if (q || (st.rests && p && p.down === null)) continue;
    const left = st.who.filter((x) => x !== i && w.people[x]); const behind = (Object.keys(d.s.stands) as PersonId[]).filter((k) => k !== i && d.s.stands[k].with === i && w.people[k]?.down === null && w.people[k].land === land).sort((a, b) => num(a) - num(b));
    const follows = (to: PersonId): void => { for (const k in d.s.stands) if (k !== to && d.s.stands[k as PersonId].with === i) put(d, k as PersonId, { ...d.s.stands[k as PersonId], with: to }); };
    if (st.rests) { // apart: to whoever of them may lead, or else to the first of those who went with it
      const heir = left.find((x) => isLeader(w, x) && !d.s.stands[x] && w.people[x].down === null); if (!heir && !behind.length) { if (!p) put(d, i, null); continue; }
      put(d, i, null); if (heir) { put(d, heir, { ...st, who: [heir, ...left.filter((x) => x !== heir)] }); follows(heir); continue; } const first = d.s.stands[behind[0]]; const n: Stand = { ...st, who: first.who, well: first.well }; if (st.with) n.with = st.with; else delete n.with; put(d, behind[0], n); follows(behind[0]); continue;
    }
    const m = st.who.map((x) => (x === i ? null : squadOf(w, x))).find((x) => x && st.who.includes(x.who[0]) && !d.s.stands[x.who[0]]); put(d, i, null);
    /** The first of the squads that went with it has the order now, and the others go with that one. */
    const handed = (): boolean => {
      const all = behind.filter((k) => ledBy(w, k)); if (!all.length) return false; const top = ledBy(w, all[0])!; const first = d.s.stands[all[0]]; const n: Stand = { ...st, who: first.who, well: first.well }; if (!st.with) delete n.with; put(d, all[0], n); follows(all[0]); d.off.add(top.id); for (const k of all.slice(1)) { const b = ledBy(w, k)!; if (b.under && b.under !== m?.id) continue; d.off.add(b.id); out.push({ do: 'squad', id: b.id, under: top.id, order: { do: 'follow' } }); } if (!w.people[all[0]].by) out.push({ do: 'squad', id: top.id, under: null, order: orderOf(w, w.people[all[0]], n) }); return true;
    };
    if (!m) { // nobody of their own is left together
      if (handed()) continue;
      const low = st.who.find((x) => !w.people[x] || w.people[x].down !== null); const up = st.who.map((x) => w.people[x]).find((x) => x && x.down === null); if (st.do === 'none' || !low || !up || p?.by) continue; const name = w.people[low]?.name ?? w.dead.find((x) => x.id === low)?.name ?? up.name;
      out.push({ do: 'news', weight: 2, who: [up.id], at: placeOf(w, up), land, say: say('lead/came-home', { name: p?.name ?? w.dead.find((x) => x.id === i)?.name ?? up.name }), why: say(w.people[low] ? 'lead/fallen' : 'lead/died', { who: name }) }, ...homeward(w, land, st.who.filter((x) => !w.people[x]?.squad))); continue;
    }
    const h = w.people[m.who[0]]; if (isLeader(w, h.id) || m.under) { put(d, h.id, { ...st, who: [...m.who], well: wellOf(w, m.who) }); follows(h.id); continue; }
    d.off.add(m.id); out.push({ do: 'news', weight: 2, who: [h.id], at: placeOf(w, h), land, say: say('lead/came-home', { name: st.who[0] === i && p ? p.name : w.dead.find((x) => x.id === i)?.name ?? h.name }), why: say('lead/no-leader-left') }, { do: 'dismiss', id: m.id }, ...homeward(w, land, m.who)); handed();
  }
  return out;
}
/** Those who are together are written down first, the others behind them. Somebody who has died is kept until the hour has asked who was hurt. */
function synced(w: World, d: Draft, i: PersonId, q: Squad): Stand { const st = d.s.stands[i]; if (q.who.every((x, k) => st.who[k] === x)) return st; const n = withWho(w, st, [...q.who, ...st.who.filter((x) => !q.who.includes(x))].slice(0, Math.max(q.who.length, 1 + (q.under ? MOST_SQUAD - 1 : follow(w, w.people[i]))))); put(d, i, n); return n; }
/** Who of a line was hurt since the last hour, and how it is said. Null: nobody. */
function harmed(w: World, d: Draft, band: readonly Squad[]): Say | null {
  let worse: Say | null = null; for (const b of band) { const st = d.s.stands[b.who[0]]; if (!st) continue; const gone = st.who.find((x) => !w.people[x]); const dead = gone && w.dead.find((x) => x.id === gone); if (dead) return say('lead/died', { who: dead.name }); const l = st.who.map((x) => w.people[x]).filter(Boolean); const low = l.find((x) => x.down !== null); if (low) return say('lead/fallen', { who: low.name }); if (!worse && wellOf(w, st.who) < st.well) worse = say('lead/hurt', { who: l.reduce((a, b2) => (b2.health < a.health ? b2 : a)).name }); }
  return worse;
}
function look(w: World, land: LandId, d: Draft, isNear: boolean, all: () => readonly Squad[][], claimed: () => Claims): Effect[] {
  const out: Effect[] = []; const hourly = w.t % HOUR === 0; const h = hourOf(w.t); const k = w.t % TURN;
  for (const i of Object.keys(d.s.stands) as PersonId[]) {
    let st = d.s.stands[i]; const p = w.people[i]; if (!st || !p || p.land !== land || p.trip) continue; const q = ledBy(w, i); if (q && d.off.has(q.id)) continue;
    if (q && !w.people[topOf(w, q).who[0]].by) for (const x of q.who) { const a = w.people[x]; const f = a.by ? undefined : a.plan?.steps[0]; if (f?.do === 'act' && HARM.test(f.act.kind) && (x === i || works(a))) out.push(give(x, null)); } // nobody goes on with a fight they were led into
    if (isNear && !hourly && !p.by && k !== turnOf(i)) continue; if (st.land !== land) put(d, i, st = { who: st.who, land, at: placeOf(w, p), night: 0, rests: st.rests, well: st.well, ...(st.with ? { with: st.with } : {}), ...(p.by ? { do: 'none' } : { do: 'hold', said: 1 }) }); // over an edge: they stay where they came to
    if (st.rests) { // apart: until morning, or until whoever leads is up and near
      if (q) { put(d, i, { ...st, rests: 0 }); continue; } if ((st.with && d.s.stands[st.with]?.rests) || !goesOn(w)) continue;
      if (hourly && !isNear && h === 6 && st.do !== 'none' && !p.by) { const r = call(w, d, i, () => true); out.push(...r.out); if (r.id && WORK.includes(st.do)) out.push(...handOut(w, land, d.s.stands[i], r.who.map((x) => w.people[x]), FILL, claimed())); continue; }
      if (hourly && h === 6 && (st.do !== 'none' || p.by)) { out.push(...call(w, d, i, () => true).out); continue; }
      if (p.by && !hourly && !others.homes.asleep(w, i)) { const c = placeOf(w, p); out.push(...call(w, d, i, (x) => apart2(placeOf(w, x), c) <= GATHER && !others.homes.asleep(w, x.id)).out); } continue;
    }
    if (!q) continue; st = synced(w, d, i, q);
    if (hourly && h === 6) { // the night is over, and whoever was not up yet when the others were called comes after them
      if (st.night) put(d, i, st = { ...st, night: 0 }); const late = st.who.filter((x) => { const a = w.people[x]; return a && !a.squad && !a.by && a.down === null && a.land === land && !a.trip && !a.pulls; }).slice(0, MOST_SQUAD - q.who.length); if (late.length) out.push({ do: 'squad', id: q.id, add: late, wide: wide(q.who.length + late.length) });
    }
    if (q.under && w.squads[q.under]?.land === land) { if (p.by && !hourly) { const n = read(w, p, st); if (n !== st) put(d, i, { ...n, do: 'none' }); } continue; } if (!hourly && !p.by && st.with && !ledBy(w, st.with)) continue; // whoever led them all is gone: the hour passes the order on
    const band = all().find((b) => b[0] === q); if (!band) continue; // the first of them has the order for all
    if (p.by) {
      if (others.homes.asleep(w, i)) { out.push(...apart(w, d, band, true)); continue; } if (hourly) continue; if (q.order.do !== 'follow' && q.order.do !== 'camp') out.push({ do: 'squad', id: q.id, order: { do: 'follow' } });
      const n = read(w, p, st); const who = n.who.some((x) => !w.people[x]) ? n.who.filter((x) => w.people[x]) : n.who; const well = wellOf(w, who); if (n !== st || well !== st.well || who !== st.who) put(d, i, { ...n, who, well }); continue;
    }
    if (st.do === 'none' || !goesOn(w)) { out.push(...apart(w, d, band, st.do !== 'none')); for (const b of band) for (const x of b.who) if (works(w.people[x])) out.push(give(x, null)); continue; }
    if (hourly) {
      const why = harmed(w, d, band); if (why) { out.push(...finish(w, d, band, st, why, 'lead/came-home')); continue; } for (const b of band) { const own = d.s.stands[b.who[0]]; const well = own ? wellOf(w, own.who) : 0; if (own && own.well !== well) put(d, b.who[0], { ...own, well }); } st = d.s.stands[i];
    }
    if (WORK.includes(st.do) && (hourly || (st.do === 'act' && typeof st.act?.on === 'number') || ((w.t - k) / TURN) % 3 === (num(i) >> 1) % 3)) { const why = over(w, land, band, st); if (why) { out.push(...finish(w, d, band, st, why, 'lead/finished')); continue; } if (st.do === 'act' && typeof st.act!.on === 'number') { const now = w.done[`${land}|${st.act!.kind}|${st.act!.on}`] ?? 0; if (now && (st.put === undefined || now - st.put >= 5000)) put(d, i, st = { ...st, put: now }); } }
    if (hourly) {
      if (!st.night && dusk(w, land, p, h)) { out.push(...apart(w, d, band, true), ...homeward(w, land, band.flatMap((b) => b.who))); continue; }
    }
    if (st.night && isDark(w.t) && p.hand !== 'torch' && works(p) && !litAt(w, land, placeOf(w, p))) out.push(give(i, null)); // `night` ties them a torch before they go on: what is half done is kept
    const o = orderOf(w, p, st); if (o.do === 'follow' ? q.order.do !== 'follow' : q.order.do === 'follow') out.push(...(p.plan ? [give(i, null)] : NONE), { do: 'squad', id: q.id, order: o }); if (!WORK.includes(st.do) || (isNear && hourly)) continue;
    const l = idle(w, ofIts(w, band, q), (x) => !isNear && works(x)); const who = isNear ? l.filter((x) => x !== p) : l; if (who.length) out.push(...handOut(w, land, st, who, isNear ? 1 : FILL, claimed()));
  }
  return out;
}
/** Is it time to go in? By the way to the nearest shelter from where the leader is, as `night` reckons it for those who are alone. */
function dusk(w: World, land: LandId, p: Person, h: number): boolean { if (h < 6 || h > 18) return true; if (h < 15) return false; if (h === 18) return true; const to = shelter(w, p, placeOf(w, p), lights(w, land)); return !!to && Math.floor(to.k / 70) > (18 - h) * HOUR; }

/* ---- what is asked for ---- */
const isCell = (c: unknown): c is Cell => Number.isInteger(c) && (c as number) >= 0 && (c as number) < WIDE * HIGH;
const TOLD = ['go', 'hold', 'fell', 'forage', 'on', 'none'] as const;
type Told = { do: (typeof TOLD)[number]; at: Cell | null; night: 0 | 1 };
const goodTold = (d: any): boolean => TOLD.includes(d.do) && (d.night === 0 || d.night === 1) && (isCell(d.at) || ((d.do === 'on' || d.do === 'none' || d.do === 'hold') && (d.at === null || d.at === undefined)));
/** The spot meant by a tap: where the head can get to. Null: nowhere near there. */
const meant = (w: World, p: Person, at: Cell | null | undefined): Cell | null => { const c = placeOf(w, p); if (at === null || at === undefined) return c; if (!openAt(w, p.land, at) && !openAt(w, p.land, stand(w, p.land, at))) return null; const to = stand(w, p.land, at); return reach(w, p.land, c, to) ? to : null; };
export const reached = (w: World, p: Person, at: Cell): boolean => meant(w, p, at) !== null;
/** What becomes of an order that was given. Null when it cannot be. */
function told(w: World, lead: Person, st: Stand, e: Told): Stand | null {
  const base: Stand = { who: st.who, do: 'none', land: lead.land, at: st.at, night: e.night, rests: st.rests, well: wellOf(w, st.who), ...(st.with ? { with: st.with } : {}), ...(st.had ? { had: st.had } : {}) }; const at0 = workOf(lead); if (at0 && e.do !== 'none') base.amid = at0;
  if (e.do === 'on') return st.do === 'none' || st.land !== lead.land ? null : st.do === 'hold' && st.was ? { ...base, ...st.was } : { ...st, night: e.night }; const at = meant(w, lead, e.at); if (at === null) return null; if (e.do === 'none') return { ...base, at };
  if (e.do === 'hold') { const was = WORK.includes(st.do) ? { do: st.do, at: st.at, ...(st.act ? { act: st.act } : {}), ...(st.what ? { what: st.what } : {}), ...(st.from ? { from: st.from } : {}), ...(st.to ? { to: st.to } : {}), ...(st.said ? { said: st.said } : {}) } : st.was; return { ...base, do: 'hold', at, said: 1, ...(was ? { was } : {}) }; }
  return { ...base, do: e.do, at, said: 1 };
}
const startStand = (w: World, who: PersonId[], at: Cell): Stand => ({ who, do: 'none', land: w.people[who[0]].land, at, night: 0, rests: 0, well: wellOf(w, who) });
function entry(w: World, e: PartEntry & { by: string }): Effect[] {
  const x = e.d as any; if (!x || typeof x !== 'object') return []; const person = (i: unknown): Person | null => (typeof i === 'string' && Object.hasOwn(w.people, i) ? w.people[i as PersonId] : null); const page = e.by === 'u0'; const me = page ? null : steered(w).find((p) => p.by === e.by) ?? null; const d = draft(w); const s = d.s;
  const more = (h: Person, who: PersonId[]): Effect[] => { // these come along with somebody who has a squad or has none yet
    const q = ledBy(w, h.id); const at = placeOf(w, h); const st = s.stands[h.id]; const all = [...new Set([...(q?.who ?? [h.id]), ...who])]; belongs(w, d, h.id, who); const n: Stand = st ? { ...st, rests: 0, who: [...all, ...st.who.filter((i) => w.people[i] && !all.includes(i))].slice(0, Math.max(all.length, 1 + follow(w, h))) } : startStand(w, all, at); n.well = wellOf(w, n.who); if (!h.by && n.do === 'none') Object.assign(n, { do: 'hold', land: h.land, at, said: 1 }); put(d, h.id, n);
    return [q ? { do: 'squad', id: q.id, add: who, wide: wide(all.length) } : { do: 'muster', leader: h.id, who, order: orderOf(w, h, n), wide: wide(all.length) }, ...kept(d)];
  };
  const order = (q: Squad, t: Told): Effect[] => {
    const h = w.people[q.who[0]]; const st = s.stands[h.id] ?? startStand(w, [...q.who], placeOf(w, h)); const n = told(w, h, st, t); if (!n) return []; const band = bands(w, q.land).find((b) => b.includes(q)) ?? [q]; const own = [q, ...band.filter((b) => { for (let u = b.under, k2 = 0; u && k2 < 60; u = w.squads[u]?.under ?? null, k2++) if (u === q.id) return true; return false; })]; // and those that go with it
    if (n.do === 'none') { if (!s.stands[h.id]) put(d, h.id, n); put(d, h.id, n); const out = apart(w, d, own, false); if (h.by) put(d, h.id, null); for (const b of own) for (const i of b.who) if (!w.people[i].by && works(w.people[i])) out.push(give(i, null)); return [...out, ...kept(d)]; }
    put(d, h.id, n); const out: Effect[] = [{ do: 'squad', id: q.id, order: orderOf(w, h, n), ...(q.under ? { under: null } : {}) }]; if (q.under) { const m = { ...n }; delete m.with; put(d, h.id, m); } // an order of its own takes it out of the line
    if (!h.by) for (const b of own) for (const i of b.who) if (works(w.people[i])) out.push(give(i, null)); return [...out, ...kept(d)];
  };
  switch (e.k) {
    case 'lead/come': { const p = person(x.who); return me && me.down === null && p && p !== me && !comes(w, me, p) ? more(me, [p.id]) : []; }
    case 'lead/raise': { const h = person(x.leader); if (!h || !isLeader(w, h.id) || h.down !== null || (h.squad && !ledBy(w, h.id)) || !Number.isInteger(x.n) || x.n < 1 || x.n > MOST_SQUAD - 1) return []; const who = raised(w, h, h.stays ?? h.town, Math.min(x.n, MOST_SQUAD - (ledBy(w, h.id)?.who.length ?? 1))); return who.length ? more(h, who) : []; }
    case 'lead/part': { const p = person(x.who); const q = p && squadOf(w, p.id); if (!p || !q || p.trip) return []; if (q.who[0] === p.id) return [{ do: 'squad', id: q.id, drop: [p.id] }, ...(!p.by && works(p) ? [give(p.id, null)] : [])]; belongs(w, d, p.id, [p.id]); const h = q.who[0]; const st = d.s.stands[h]; if (st) { const who = st.who.filter((i) => i !== p.id); if (q.who.length <= 2 && !Object.values(w.squads).some((y) => y.under === q.id)) put(d, h, null); else put(d, h, { ...st, who, well: wellOf(w, who) }); } return [{ do: 'squad', id: q.id, drop: [p.id] }, ...(!p.by && p.plan?.from === 'lead' ? [give(p.id, null)] : []), ...kept(d)]; }
    case 'lead/order': { const q = typeof x.squad === 'string' && Object.hasOwn(w.squads, x.squad) ? w.squads[x.squad as SquadId] : null; return q && goodTold(x) && !w.people[q.who[0]].trip ? order(q, x) : []; }
    case 'lead/send': {
      const t = typeof x.town === 'string' && Object.hasOwn(w.towns, x.town) ? w.towns[x.town as TownId] : null; const h = t && headOf(w, t); if (!t || !h || !Number.isInteger(x.n) || x.n < 1 || x.n > MOST_SQUAD - 1 || !goodTold(x) || x.do === 'on' || x.do === 'none') return []; const who = raised(w, h, t.id, x.n); if (!who.length) return [];
      const n = told(w, h, startStand(w, [h.id, ...who], placeOf(w, h)), x); if (!n) return []; belongs(w, d, h.id, [h.id, ...who]); put(d, h.id, n); return [{ do: 'muster', leader: h.id, who, order: orderOf(w, h, n), wide: wide(who.length + 1) }, give(h.id, null), ...kept(d)];
    }
    case 'lead/with': {
      if (!me || me.down !== null || me.trip) return []; const mine = squadOf(w, me.id); if (mine && mine.who[0] !== me.id) return [];
      if (x.leader === null) { if (!mine?.under) return []; const st = s.stands[me.id]; if (st?.with) { const n = { ...st }; delete n.with; put(d, me.id, n); } return [{ do: 'squad', id: mine.id, under: null }, ...kept(d)]; }
      const h = person(x.leader); if (!h || h === me || !isLeader(w, h.id) || !isLeader(w, me.id) || joins(w, me, h)) return []; const q = squadOf(w, h.id);
      if (mine?.under && q && mine.under === q.id) return entry(w, { ...e, d: { leader: null } }); if (!mine) return more(h, [me.id]);
      const st = s.stands[me.id]; if (st) put(d, me.id, { ...st, with: h.id }); if (q) return [{ do: 'squad', id: mine.id, under: q.id, order: { do: 'follow' } }, ...kept(d)];
      put(d, h.id, { ...startStand(w, [h.id], placeOf(w, h)), do: 'hold', said: 1 }); return [{ do: 'muster', leader: h.id, who: [], order: { do: 'hold' }, over: [mine.id] }, { do: 'squad', id: mine.id, order: { do: 'follow' } }, ...kept(d)];
    }
    case 'lead/yes': case 'lead/not-yet': {
      const p = person(x.who); if (!p || !isGrown(w, p) || s.leaders.includes(p.id) || (!page && (p.rep < KNOWN || p.rep <= (s.asked[p.id] ?? 0)))) return []; const n = fresh(d);
      if (e.k === 'lead/yes') { n.leaders = [...n.leaders, p.id].sort((a, b) => num(a) - num(b)); return [...kept(d), { do: 'news', weight: 1, who: [p.id], at: placeOf(w, p), land: p.land, say: say('lead/leads', { name: p.name }) }]; } n.asked = { ...n.asked, [p.id]: p.rep }; return kept(d);
    }
    case 'lead/no-more': {
      const p = person(x.who); if (!p || !s.leaders.includes(p.id)) return []; const n = fresh(d); n.leaders = n.leaders.filter((i) => i !== p.id); n.asked = { ...n.asked, [p.id]: p.rep }; const most = p.trait === 'charismatic' ? 1 + others.traits.level(w, p.id) : 1; const q = ledBy(w, p.id); const drop = q ? q.who.slice(1 + most) : [];
      const st = n.stands[p.id]; if (st) put(d, p.id, { ...st, who: st.who.slice(0, 1 + most), well: wellOf(w, st.who.slice(0, 1 + most)) }); return [...(q && drop.length ? [{ do: 'squad', id: q.id, drop, wide: wide(1 + most) } as const] : []), ...drop.filter((i) => works(w.people[i]) && !w.people[i].by).map((i) => give(i, null)), ...kept(d), { do: 'news', weight: 1, who: [p.id], at: placeOf(w, p), land: p.land, say: say('lead/leads-no-more', { name: p.name }) }];
    }
    case 'lead/over': {
      const q = page && typeof x.squad === 'string' && Object.hasOwn(w.squads, x.squad) ? w.squads[x.squad as SquadId] : null; if (!q || typeof x.land !== 'string' || !Object.hasOwn(w.lands, x.land) || !isCell(x.at)) return []; const c = q.trail[0]; const go2 = (bands(w, q.land).find((b) => b.includes(q)) ?? [q]).filter((b) => { if (b === q) return true; if (apart2(b.trail[0], c) > GATHER) return false; for (let u = b.under; u; u = w.squads[u]?.under ?? null) if (u === q.id) return true; return false; });
      return go2.map((b) => ({ do: 'cross', id: b.id, land: x.land as LandId, at: x.at as Cell }));
    }
    case 'lead/muster': {
      const h = person(x.leader); if (!page || !h || h.down !== null || !Array.isArray(x.who)) return []; const who = [...new Set(x.who as unknown[])].map(person).filter((p): p is Person => !!p && p !== h && p.down === null && p.land === h.land).map((p) => p.id).slice(0, MOST_SQUAD - 1); if (!who.length) return []; const st = s.stands[h.id]; belongs(w, d, h.id, who); const all = [h.id, ...who]; put(d, h.id, { ...(st ?? startStand(w, all, placeOf(w, h))), who: all, rests: 0, well: wellOf(w, all) });
      return [{ do: 'muster', leader: h.id, who, order: { do: 'follow' }, wide: wide(all.length) }, ...kept(d)];
    }
  }
  return [];
}

export const part: Part = {
  name: 'lead', version: 2, things: {}, text, entry, next,
  tick(w, land) {
    if (!seen.has(peopleOf(w))) { const d0 = draft(w); forgets(w, d0); if (d0.new) return kept(d0); } if (w.t % 5) return NONE; const k = w.t % 20; const squads = Object.keys(w.squads).length > 0; const { stands: st } = sliceOf(w); if (!squads && !(k === 0 && Object.keys(st).length)) return NONE; const out: Effect[] = [];
    let l: Squad[][] | null = null; const all = (): Squad[][] => (l ??= bands(w, land)); const claimed = (): Claims => claimsNow(w, land); // each looked up once, and only if somebody asks
    const d = draft(w);
    for (const p of steered(w)) { // what is taken up and laid down is over within ten ticks, so it is looked for more often than the rest
      if (p.land !== land || !p.squad) continue; const q = ledBy(w, p.id); if (!q || q.order.do === 'camp') continue; const s = d.s.stands[p.id]; const now = p.plan?.steps[0]?.do; if (k && s && !s.rests && (now === 'take' || now === 'put')) { const n = read(w, p, s); if (n !== s) put(d, p.id, n); }
      if (w.t % 10 === 0 || now === 'take' || now === 'put') { const b = all().find((y) => y.includes(q)); if (b && !others.homes.asleep(w, p.id)) out.push(...beside(w, land, ofIts(w, b, q), p, d.s.stands[p.id], claimed)); }
    }
    if (squads && w.t % 10 === 5) for (const b of all()) out.push(...lightened(w, land, b));
    if (k === 0) out.push(...look(w, land, d, true, all, claimed)); out.push(...kept(d)); return out;
  },
  hour(w, land, isNear) {
    const d = draft(w); forgets(w, d); if (!Object.keys(sliceOf(w).stands).length) return kept(d); const out = passOn(w, land, d); let l: Squad[][] | null = null; let c: Claims | null = null;
    out.push(...look(w, land, d, isNear, () => (l ??= bands(w, land)), () => (c ??= isNear ? claimsNow(w, land) : claims(w, land)))); out.push(...kept(d)); return out;
  },
};
export const offers = {
  mayLead: isLeader, why: comes, joins, question,
  /** Not to be sent to bed or home at dusk: whoever leads them is steered and up, or they were told to go on through the night. */
  keepsUp(w: World, who: PersonId): boolean { let q = squadOf(w, who); if (!q || q.order.do === 'camp') return false; q = topOf(w, q); const h = w.people[q.who[0]]; if (h.by) return !others.homes.asleep(w, h.id); const st = sliceOf(w).stands[h.id]; return !!st && !st.rests && st.night === 1; },
};
