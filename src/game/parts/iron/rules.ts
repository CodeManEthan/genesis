/* Iron: rocks to break it from. */
import { type Act, type Cell, type Effect, type LandId, type Offer, type Part, type Person, type Say, type Thing, type Tool, type TownId, type World } from '../../types.ts';
import { apart2, fitsIn, holdsYet, isGrown, peopleIn, placeOf, sideOf, thingsOf } from '../../core.ts';
import { FULL, has } from '../../having.ts';
import { offers as others } from '../../offers.ts';
import { REACH, ROCKS, backIn, besides, breaking, laidIn, loadsIn, taken } from './rocks.ts';
import { MAKES, atForge, fits, forgeAt, forged, forgesOf, idle, ironFor, isForging, kept, linesOf, makes, oneEach, short, woodFor, worksAt } from './forge.ts';
import { text } from './words.ts';

/** `laid`: the lands whose rocks are laid out. `keep`: how many of each tool a town keeps, only what the player has set.
 *  A world from before this part has neither. Nothing that was saved in it means anything else now: tools of stone stay as they are, with what is left of them; nobody has any toolmaking, and nobody is a blacksmith; no number for tools is set. Its rocks are laid on the first tick, clear of all that stands or is marked. */
export interface Slice { laid: LandId[]; keep: Record<TownId, Partial<Record<Tool, number>>> }
const NEW: Slice = { laid: [], keep: {} };
export const sliceOf = (w: Readonly<World>): Slice => ({ ...NEW, ...(w.slices.iron as Partial<Slice> | undefined) });
const say = (key: string, w0?: Say['with']): Say => ({ key: `iron/${key}`, ...(w0 ? { with: w0 } : {}) });

/* ---- the rocks ---- */
/** Laid once in each land, on the first tick or hour that is lived there: who and what a game begins with keep their numbers, and in an old world they come to stand clear of all that is there. */
function layOut(w: World, land: LandId): Effect[] {
  if ((w.slices.iron as Slice | undefined)?.laid?.includes(land) || !Object.keys(w.towns).length) return []; const s = sliceOf(w); return [{ do: 'slice', value: { ...s, laid: [...s.laid, land] } satisfies Slice }, ...laidIn(w, land)];
}
const breaks = (x: Thing): Act => ({ kind: 'iron/break', on: x.id, need: ROCKS.need, own: 1 });
/** The rock an act is at, when it still stands and they are beside it. */
function rockAt(w: World, p: Person, act: Act): Thing | null { const x = typeof act.on === 'string' ? w.things[act.on] : undefined; const c = placeOf(w, p); return x?.kind === 'iron/rock' && x.land === p.land && loadsIn(x) > 0 && apart2(x.at, c) <= REACH && sideOf(w, p.land, x.at) === sideOf(w, p.land, c) ? x : null; }
/** Where a piece goes: on the cart they pull, else into the arms. Null: neither has room. */
const roomFor = (w: World, p: Person): Thing | Person | null => { const cart = p.pulls ? w.things[p.pulls] : undefined; return cart && fitsIn(cart, 'iron') > 0 ? cart : holdsYet(w, p, 'iron') > 0 ? p : null; };

function offersFor(w: World, p: Person): Offer[] {
  if (p.down !== null || !isGrown(w, p)) return []; const out: Offer[] = []; const c = placeOf(w, p); const side = sideOf(w, p.land, c);
  for (const x of thingsOf(w, p.land, 'iron/rock')) if (loadsIn(x) > 0 && apart2(x.at, c) <= REACH && sideOf(w, p.land, x.at) === side) { const no = !has(p, 'pickaxe') ? { key: 'hands/needs-pickaxe' } as const : !roomFor(w, p) ? FULL : breaking(w, x, p) >= ROCKS.hands ? say('crowded') : null; out.push({ act: breaks(x), say: say('break'), rank: no ? 6 : 3, ...(no ? { whyNot: no } : {}) }); }
  return [...out, ...atForge(w, p)];
}
const ready = (w: World, p: Person, act: Act): boolean => (act.kind === 'iron/break' ? !!rockAt(w, p, act) && has(p, 'pickaxe') && !!roomFor(w, p) : isForging(act.kind) ? !!forgeAt(w, p, act) : true);
function done(w: World, p: Person, act: Act): Effect[] {
  if (act.kind === 'iron/break') { const x = rockAt(w, p, act); const to = roomFor(w, p); if (!x || !to || !has(p, 'pickaxe')) return []; const last = loadsIn(x) === 1; return [taken(w, x), { do: 'goods', at: to.id, what: 'iron', n: 1 }, ...others.hands.wears(w, p, 'pickaxe'), ...(last ? [{ do: 'news', weight: 1, who: [p.id], at: x.at, land: p.land, say: say('all-out') } satisfies Effect] : [])]; }
  return isForging(act.kind) ? forged(w, p, act) : [];
}

export const part: Part = {
  name: 'iron', version: 1, text, things: { rock: { label: 'Iron rock' } },
  entry: (w, e) => (e.k === 'iron/keep' ? kept(w, e.by, e.d as Parameters<typeof kept>[2], sliceOf(w)) : []),
  offers: offersFor, ready, done, tick: (w, land) => { const first = layOut(w, land); return first.length || !thingsOf(w, land, 'homes/forge').length ? first : oneEach(w, peopleIn(w, land)); }, hour: (w, land) => { const first = layOut(w, land); return first.length ? first : backIn(w, land); },
};
export const ironOffers = {
  rocks: (w: World, land: LandId): Thing[] => thingsOf(w, land, 'iron/rock').filter((x) => loadsIn(x) > 0),
  places: (x: Thing): readonly Cell[] => besides(x.at),
  breaks,
  /** How quick somebody is at it with the pickaxe they have, in hundredths. */
  pace: (p: Person): number => others.hands.LEVELS.pickaxe[p.kit?.pickaxe?.level ?? 1].speed,
  /** How many more loads can be begun there by somebody who isn't at it yet: none when two are. */
  room: (w: World, x: Thing, but?: Person): number => (breaking(w, x, but) >= ROCKS.hands ? 0 : loadsIn(x)),
  /* the forge, for whoever plans the work */
  MAKES, forgesOf, makes, short, ironFor, woodFor, worksAt, idle, linesOf, fits,
};
export const offers = ironOffers;
