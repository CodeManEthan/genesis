/* What somebody has with them, and where they stand to make something: said once, so that every part asks for the same and in the same words.
 * Besides the load: one thing in the hand; the tools at the belt, one of each; one thing on the back. Everything else is load, or lies somewhere. */
import { FEEDS, GOODS, HIGH, WIDE, type Act, type Cell, type Effect, type Good, type Goods, type Person, type Rank, type Say, type Step, type Tool, type World } from './types.ts';
import { offers as ask } from './offers.ts';
import { apart2, bears, borne, holdsYet, loads, modeOf, openAt, placeOf, reach, sideOf, thingsOf } from './core.ts';

/** In the hand or on the belt: it is there when the work wants it, whatever else the hand holds. A torch only gives light in the hand, and a sack takes both. */
export const has = (p: Person, what: Tool): boolean => p.hand === what || (p.belt !== undefined && p.belt.includes(what));
/** Something to hunt with. A bow does for a hunt as well as a spear. */
export const armed = (p: Person): boolean => has(p, 'spear') || has(p, 'bow');
/** Both arms are full, or what is on their back with them: no tool can be used. */
export const full = (w: World, p: Person): boolean => loads(p.load) > 0 && borne(p.load) >= bears(w, p);
export const FULL: Say = { key: 'hands/full' };
/** What a child brings in: something to eat, raw or not, sticks and seeds. All else is too heavy for it. */
export const isLight = (g: Good): boolean => !!FEEDS[g] || g === 'meat' || g === 'withies' || g === 'seed';
/** Arms free for a tool in danger: whoever nobody steers lets go of the load when it comes to that. */
export const free = (w: World, p: Person): boolean => !p.by || !full(w, p);
/** A tool they have with them and the arms free to use it. */
export const wields = (w: World, p: Person, what: Tool): boolean => has(p, what) && free(w, p);
/** Whoever nobody steers and has to fight with full arms lets go of it all first, where they stand. Nobody does it for want of room: felling and gathering wait until the arms are free. */
export const frees = (w: World, p: Person): Effect[] => (p.by || !full(w, p) ? [] : [...GOODS.filter((k) => p.load[k]).map((what) => ({ do: 'goods', at: p.id, what, n: -p.load[what]! }) as const), { do: 'thing', kind: 'hands/heap', land: p.land, at: placeOf(w, p), more: { town: p.stays ?? p.town, ...(p.trip ? { trip: p.trip } : {}), holds: { ...p.load } } }]);
/** A new tool, or one from the ground or a store: into a free hand, else on the belt, so that a torch goes on burning. `made`: what is left of it; without it, it is of stone and new. */
export function takes(p: Person, what: Tool, made?: { level: Rank; left: number }): Effect {
  const kit = { ...p.kit }; delete kit[what]; if (made) kit[what] = { level: made.level, left: made.left };
  return { do: 'person', who: p.id, set: { ...(p.hand === null ? { hand: what } : { belt: [...(p.belt ?? []).filter((x) => x !== what), what] }), ...(made || p.kit?.[what] ? { kit } : {}) } };
}
/** A tool they have with them no more: broken, or put away. */
export function loses(p: Person, what: Tool): Effect {
  const kit = { ...p.kit }; delete kit[what]; return { do: 'person', who: p.id, set: { ...(p.hand === what ? { hand: null } : { belt: (p.belt ?? []).filter((x) => x !== what) }), ...(p.kit?.[what] ? { kit } : {}) } };
}

/** Why somebody cannot fell a tree here, one like any other or not: an axe they have with them, and the arms free for it. */
export const noAxe = (w: World, p: Person): Say | null => (!has(p, 'axe') ? { key: 'hands/needs-axe' } : full(w, p) ? FULL : null);
/** What comes of a tree besides its wood: a seed, into the pocket, or beside it when that is full, and one use off the axe. */
export function felled(w: World, p: Person): Effect[] {
  const pocket = holdsYet(w, p, 'seed') > 0; const lies: Effect = { do: 'thing', kind: 'hands/heap', land: p.land, at: placeOf(w, p), more: { town: p.stays ?? p.town, ...(p.trip ? { trip: p.trip } : {}), holds: { seed: 1 } } };
  return [...(pocket ? [{ do: 'goods', at: p.id, what: 'seed', n: 1 } as const] : [lies]), ...ask.hands.wears(w, p, 'axe')];
}

/** What a fire takes, to light it or to feed it: sticks before wood. */
export const FUEL: readonly (readonly [what: Good, n: number])[] = [['withies', 4], ['wood', 1]];
/** What a fire would get out of these goods, or null when there is not enough. */
export function fuelOf(g: Goods): Goods | null { for (const [what, n] of FUEL) if ((g[what] ?? 0) >= n) return { [what]: n }; return null; }

/** What is missing for making something: 'Needs 2 wood'. */
export const needs = (what: Good, n: number): Say => ({ key: 'hands/needs', with: { what, n } });

/** The same for what has to be in the arms: when so much lies within 5 cells, or on what they pull, 'Pick up the wood first'. Null when they have it. */
export function lack(w: World, p: Person, what: Good, n: number): Say | null {
  let k = p.load[what] ?? 0; if (k >= n) return null; const c = placeOf(w, p); const side = sideOf(w, p.land, c);
  for (const x of thingsOf(w, p.land)) if (x.holds?.[what] && (x.id === p.pulls || (!x.puller && apart2(x.at, c) <= 25 && sideOf(w, p.land, x.at) === side)) && (p.trip ? x.trip === p.trip : !x.trip && (!x.town || x.town === p.town || x.town === p.stays)) && (x.kind === 'life/store' || x.kind === 'hands/heap' || x.pull) && !ask.trade.onTrip(w, x)) k += x.holds[what]!;
  return k >= n ? { key: 'hands/in-arms', with: { what } } : needs(what, n);
}
/** The same for all that something takes: the first that is missing. */
export function lacks(w: World, p: Person, cost: Goods): Say | null { for (const g of GOODS) { const no = cost[g] ? lack(w, p, g, cost[g]) : null; if (no) return no; } return null; }
/** A fire: what it takes out of these arms, and why it cannot be. With nothing for it at hand it asks for sticks, which anybody can break off. */
export function kindling(w: World, p: Person): { cost: Goods; no: Say | null } {
  const has = fuelOf(p.load); if (has) return { cost: has, no: null }; for (const [what, n] of FUEL) { const no = lack(w, p, what, n); if (no?.key === 'hands/in-arms') return { cost: { [what]: n }, no }; } const [what, n] = FUEL[0]; return { cost: { [what]: n }, no: needs(what, n) };
}

/** The cell they stand on while they make something on `c`: their own if it is near enough, else the nearest one they can get to. `on`: they may stand on it themselves. */
export function standBy(w: World, p: Person, c: Cell, on: boolean, most = 4): Cell | null {
  const at = placeOf(w, p); const side = sideOf(w, p.land, c); const good = (x: Cell): boolean => apart2(x, c) <= most && (on || x !== c) && sideOf(w, p.land, x) === side; if (good(at)) return at;
  const near: Cell[] = []; const u = c % WIDE; const v = Math.floor(c / WIDE); const r = most >= 9 ? 3 : 2;
  for (let dv = -r; dv <= r; dv++) for (let du = -r; du <= r; du++) { const x = c + dv * WIDE + du; if (u + du >= 0 && u + du < WIDE && v + dv >= 0 && v + dv < HIGH && good(x) && openAt(w, p.land, x, modeOf(p))) near.push(x); }
  near.sort((a, b) => apart2(a, at) - apart2(b, at) || a - b); return near.find((x) => reach(w, p.land, at, x, modeOf(p)) && ask.river.dry(w, p.land, at, x)) ?? null; // nobody wades with what it is made of
}
/** The way there, if there is one to go, and then the work. */
export const goAnd = (w: World, p: Person, stand: Cell, act: Act): Step[] => [...(stand === placeOf(w, p) ? [] : [{ do: 'go', to: stand } as const]), { do: 'act', act }];
export const isCell = (c: unknown): c is Cell => Number.isInteger(c) && (c as number) >= 0 && (c as number) < WIDE * HIGH;
