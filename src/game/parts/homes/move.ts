/* Moving to another town because the player says so: who can go where, and the walk there. They belong there at once, take their meals along, and walk by day. */
import { DAY, FEEDS, GOODS, HOUR, MEAL, type Good, type Goods, type Person, type PersonId, type Plan, type Say, type Step, type Thing, type Town, type TownId, type World } from '../../types.ts';
import { EDIBLE, apart2, cost, feeds, fitsIn, headsOf, heartOf, holdsYet, isDark, isGrown, placeOf, reach, sideOf, stand, stock, storesOf, thingsOf } from '../../core.ts';
import { dryWay, townsIn } from './place.ts';

/** Who is on the way to the town they belong to now, and which one they came from. `packed`: they have been at its store, and do not turn back to it. */
export type Moving = Record<PersonId, { from: TownId; packed?: 1 }>;
const THERE = 36; // squared cells: so near to the middle of a town they have come to it
const SPENT = 45; // hundredths of the pace: what the slowest walk with full arms still makes
const say = (key: string, w?: Say['with']): Say => ({ key: `homes/${key}`, ...(w ? { with: w } : {}) });

export const signed = (w: World, t: Town): boolean => thingsOf(w, t.land, 'homes/sign').some((x) => x.town === t.id);
/** The way to a town with dry feet: the places to go by over the river, or null when there is none. */
function wayTo(w: World, p: Person, t: Town): readonly number[] | null { const c = placeOf(w, p); const to = heartOf(w, t); return p.land === t.land && reach(w, p.land, c, to) ? dryWay(w, p.land, stand(w, p.land, c), stand(w, p.land, to)) : null; }
/** Why somebody cannot move to a town now, or null. */
export function cannotMove(w: World, p: Person, t: Town): Say | null { return p.down !== null ? say('move-down') : p.trip || p.squad ? say('move-group') : wayTo(w, p, t) === null ? say('move-no-way') : null; }
/** The towns somebody grown can be told to move to: every other one of the land that has a sign, the button's own words, and why it is gray. */
export function movesOf(w: World, who: PersonId): { town: TownId; say: Say; whyNot?: Say }[] {
  const p = w.people[who]; if (!p || !isGrown(w, p)) return []; const last = headsOf(w, p.town) <= 1;
  return townsIn(w, p.land).filter((t) => t.id !== p.town && signed(w, t)).map((t) => { const no = cannotMove(w, p, t); return { town: t.id, say: t.name ? say(last ? 'move-last' : 'move-to', { town: t.name }) : say(last ? 'move-last-camp' : 'move-to-camp'), ...(no ? { whyNot: no } : {}) }; });
}

/** What the others of them who are on their way out are about to take. */
function promised(w: World, p: Person, from: TownId, moving: Moving): Goods {
  const n: Goods = {}; for (const i of Object.keys(moving) as PersonId[]) { const q = w.people[i]; if (q && q !== p && moving[i].from === from) for (const s of q.plan?.steps ?? []) if (s.do === 'take') n[s.what] = (n[s.what] ?? 0) + s.n; } return n;
}
/** By way of the nearest store of the town they leave: what is not food goes into it, and what is over two days of meals for those who stay comes along, as much as they can hold. */
function packs(w: World, p: Person, from: TownId, moving: Moving): { S: Thing; steps: Step[] } | null {
  const t = w.towns[from]; if (!t || t.land !== p.land) return null; const c = placeOf(w, p); const side = sideOf(w, p.land, c); const S = [...storesOf(w, from)].filter((x) => sideOf(w, p.land, x.at) === side && reach(w, p.land, c, x.at)).sort((a, b) => Number(feeds(b.holds ?? {}) > 0) - Number(feeds(a.holds ?? {}) > 0) || apart2(a.at, c) - apart2(b.at, c) || Number(a.id.slice(1)) - Number(b.id.slice(1)))[0]; if (!S) return null;
  const steps: Step[] = []; const load = { ...p.load }; const lay = (g: Good): void => { const n = Math.min(load[g] ?? 0, fitsIn(S, g)); if (n > 0) { steps.push({ do: 'put', at: S.id, what: g, n }); load[g] = load[g]! - n; if (!load[g]) delete load[g]; } }; for (const g of GOODS) if (!FEEDS[g] && g !== 'seed' && g !== 'water') lay(g);
  const gone = promised(w, p, from, moving); let over = feeds(stock(w, from)) - feeds(gone) - 2 * MEAL * headsOf(w, from); const q = { ...p, load, pulls: null }; for (const g of [...EDIBLE].reverse()) { const n = Math.min((S.holds?.[g] ?? 0) - (gone[g] ?? 0), Math.floor(over / FEEDS[g]!), holdsYet(w, q, g)); if (n > 0) { steps.push({ do: 'take', at: S.id, what: g, n }); load[g] = (load[g] ?? 0) + n; over -= n * FEEDS[g]!; } } return steps.length ? { S, steps } : null;
}
/** What whoever is moving does next: the walk while there is daylight for it, and a rest until the morning when there is none. Null for everybody else, and in the dark. */
export function moves(w: World, p: Person, moving: Moving | undefined, start = placeOf(w, p)): Plan | null {
  const off = moving?.[p.id]; const t = off && w.towns[p.town]; if (!t || p.land !== t.land || p.stays || isDark(w.t)) return null; const c = start; const heart = heartOf(w, t); const plan = (key: string, steps: Step[]): Plan => ({ from: 'homes', why: t.name || key !== 'moving' ? say(key, { town: t.name }) : say('moving-camp'), steps, gone: 0, start: c });
  const there: Step = { do: 'act', act: { kind: 'homes/settled', on: stand(w, p.land, heart), need: 1, own: 1 } }; if (apart2(c, heart) <= THERE && sideOf(w, p.land, c) === sideOf(w, p.land, heart)) return plan('moving', [there]);
  const near = off.packed ? null : packs(w, p, off.from, moving!); const at = near ? near.S.at : c; const by = reach(w, p.land, at, heart) ? dryWay(w, p.land, stand(w, p.land, at), stand(w, p.land, heart)) : null; if (by === null) return null;
  let far = near ? cost(w, p.land, c, at) : 0; let a = at; for (const b of [...by, heart]) { far += cost(w, p.land, a, b); a = b; } if (((w.t + HOUR) % DAY) + Math.ceil(far / SPENT) > 13 * HOUR) return plan('move-morning', [...(p.pulls ? [{ do: 'unhitch' } as const] : []), { do: 'wait', ticks: 300 }]); // they are there before it is dark, or go in the morning
  return plan('moving', [...(p.pulls ? [{ do: 'unhitch' } as const] : []), ...(near ? [{ do: 'go', to: at } as const, ...near.steps, { do: 'act', act: { kind: 'homes/packed', on: near.S.id, need: 1, own: 1 } } as const] : []), ...[...by, heart].map((to) => ({ do: 'go', to }) as const), there]);
}
/** Those who are there, or are no more, are out of the list. */
export function arrived(w: World, land: string, moving: Moving): Moving | undefined {
  const l = Object.entries(moving).filter(([i]) => { const p = w.people[i as PersonId]; const t = p && w.towns[p.town]; return p && t && !(p.land === land && p.land === t.land && apart2(placeOf(w, p), heartOf(w, t)) <= THERE); }); return l.length === Object.keys(moving).length ? moving : l.length ? Object.fromEntries(l) as Moving : undefined;
}
