import type { PersonState } from '../../../art-people.ts';
import { loads, peopleIn, whereIs } from '../../core.ts';
import { offers } from '../../offers.ts';
import { cellPx, letterAt } from '../../page/ground.ts';
import type { Painter, Shift, Stamp, View } from '../../page/types.ts';
import { JOB } from '../../page/words.ts';
import { JOBS, WIDE, type Job, type Level, type Person, type Thing, type World } from '../../types.ts';
import { ROW, mate, over, wellSpot } from './rules.ts';
import { FINE, levelAt, type Fine } from './table.ts';
import { BOW, BOWL, NOOSE, ROD, begunPic, boatPic, both, longPic, netPic, reachPic, runPic, trade, wellPic, type Much } from './art.ts';

const LEVELS = ['', 'good', 'master'] as const;
/** What somebody is best at, if they are good at anything. */
export function best(p: Person): { job: Job; level: Level } | null { let b: Job | null = null; for (const j of JOBS) if ((p.practice[j] ?? 0) > (b ? p.practice[b]! : 0)) b = j; const level = b ? levelAt(p.practice[b]!) : 0; return b && level ? { job: b, level } : null; }
/** 'Good builder, learning to fish'. */
export const standing = (w: World, p: Person): { is: string; learns: Job | null } => { const b = best(p); const aim = offers.jobs.jobOf(w, p.id); return { is: b ? `${LEVELS[b.level]} ${JOB[b.job]}` : 'beginner', learns: aim && (!b || aim !== b.job) ? aim : null }; };

/** Where somebody stands, in pixels of the valley. */
const feet = (p: Person): [number, number] => { const [x, y] = cellPx(0); return [x - 8 + Math.floor(p.u / 256), y - 4 + Math.floor(p.v / 512)]; };
function person(v: View, p: Person): Partial<PersonState> & Shift {
  const ride = seen(v).rides.get(p.id); if (ride) { const [bx, by] = afloat(v, ride); const [px, py] = feet(p); const rows = ride.by === p.id; const right = cellPx(ride.to)[0] >= cellPx(ride.from)[0]; return { dx: bx - px + (rows ? -10 : 12) * (right ? 1 : -1), dy: by - py - 4, ...(p.down === null ? { faceRight: right, act: rows ? 'pole' : 'sit', phase: (v.clock * 0.8) % 1 } : {}) }; }
  if (p.down !== null) return {}; const b = best(p); const s = p.mask ? undefined : p.plan?.steps[0]; const out: Partial<PersonState> & Shift = {}; let held: Shift['over'];
  if (s?.do === 'act' && s.act.kind.startsWith('jobs/')) {
    const x = typeof s.act.on === 'string' ? v.w.things[s.act.on] : null; const to = x ? whereIs(v.w as World, x) : (s.act.on as number); const du = (to % WIDE) - Math.floor(p.u / 4096); if (du) out.faceRight = du > 0;
    const what = s.act.kind.slice(5); if (what === 'line') { out.act = 'sit'; const right = towardsWater(v, to); out.faceRight = right; held = ROD; const [wx, wy] = cellPx(to); const [px, py] = feet(p); out.dx = wx + (right ? 9 : -9) - px; out.dy = wy + ((Number(p.id.slice(1)) % 3) - 1) * 5 + 3 - py; } else if (what === 'snare') { out.act = 'sit'; held = NOOSE; } else if (what === 'draught') held = BOWL; else if (what === 'row') out.act = 'pole'; else out.act = 'hammer'; out.phase = (v.clock * (what === 'line' ? 0.25 : 1.2) + p.look * 0.137) % 1;
  }
  if ((p.hand ?? p.belt?.[0]) === 'bow' && s?.do !== 'sleep') held = both(held, BOW); const over = both(b ? trade(b.job, b.level) : undefined, held); if (over) out.over = over; return out;
}
const WET = '~:=';
/** Is the water to the right of the spot, or to the left? */
function towardsWater(v: View, c: number): boolean { for (const r of [0, WIDE, -WIDE]) for (let d = 1; d < 6; d++) for (const k of [1, -1]) if (WET.includes(letterAt(v.w as World, v.land, c + k * d + r))) return k > 0; return true; }

export const muchOf = (x: Thing): Much => { const n = Number(x.n.left ?? 0); return x.kind === 'jobs/run' ? (n < 3 ? 'none' : n < 9 ? 'few' : 'many') : n < 1 ? 'none' : n < 4 ? 'few' : 'many'; };
function things(v: View, x: Thing): Stamp[] {
  if (v.reach === 'wide' && (x.kind === 'jobs/reach' || x.kind === 'jobs/run')) return []; const [px, py] = cellPx(x.at); const at = (pic: Stamp['pic']): Stamp[] => [{ pic, x: px, y: py }];
  const wet = (): number => (towardsWater(v, x.at) ? 1 : -1); if (x.kind === 'jobs/reach') return [{ pic: reachPic(muchOf(x)), x: px - 9 * wet(), y: py }]; if (x.kind === 'jobs/run') return at(runPic(muchOf(x))); if (x.kind === 'jobs/boat') { const pic = boatPic(Math.min(4, loads(x.holds ?? {}))); for (const r of seen(v).rides.values()) if (r.boat === x.id) { const [bx, by] = afloat(v, r); return [{ pic, x: bx, y: by }]; } return at(pic); } if (x.kind === 'jobs/net') return [{ pic: netPic(), x: px + 42 * wet(), y: py + 6 }]; /* out in the water, one pole on the bank */ if (x.kind === 'jobs/well') return at(wellPic());
  const n = inside(v).get(x.id) ?? 0; return at(longPic(v.dark > 0.3, n > 4 ? 2 : n ? 1 : 0, n ? Math.floor(v.clock * 5) % 8 : -1));
}
/** How many lie in each long house, and the masters' work that is begun: looked at once in half a second. */
interface Ride { boat: string; by: string; from: number; to: number }
/** Where a boat is that is being rowed over. */
const afloat = (v: View, r: Ride): [number, number] => { const k = Math.min(1, (v.w.done[`${r.by}|jobs/row`] ?? 0) / (ROW * 100)); const [ax, ay] = cellPx(r.from); const [bx, by] = cellPx(r.to); return [Math.round(ax + (bx - ax) * k), Math.round(ay + (by - ay) * k)]; };
interface Seen { rides: Map<string, Ride>; t: number; land: string; within: Map<string, number>; begun: Stamp[] } const kept = new WeakMap<object, Seen>();
function seen(v: View): Seen {
  const old = kept.get(v.w); if (old && old.land === v.land && v.w.t >= old.t && v.w.t - old.t < 10) return old; const m: Seen = { t: v.w.t, land: v.land, within: new Map(), begun: [], rides: new Map() };
  if (v.things.some((x) => x.kind === 'jobs/boat')) for (const p of peopleIn(v.w as World, v.land)) { const s = p.plan?.steps[0]; if (s?.do !== 'act' || s.act.kind !== 'jobs/row') continue; const x = v.w.things[s.act.on as Thing['id']]; const to = x ? over(v.w as World, v.land, x.at) : null; if (!x || to === null) continue; const r: Ride = { boat: x.id, by: p.id, from: x.at, to }; m.rides.set(p.id, r); const q = mate(v.w as World, p, x); if (q) m.rides.set(q.id, r); }
  if (v.things.some((x) => x.kind === 'jobs/longhouse')) for (const p of peopleIn(v.w as World, v.land)) { const s = p.plan?.steps[0]; if (s?.do === 'sleep' && s.at) m.within.set(s.at, (m.within.get(s.at) ?? 0) + 1); }
  for (const k in v.w.done) { const [land, kind, on] = k.split('|'); if (land !== v.land || !kind?.startsWith('jobs/')) continue; const what = kind.slice(5) as Fine; if (what !== 'boat' && what !== 'net' && what !== 'well' && what !== 'longhouse') continue; const c = on[0] === 'x' ? v.w.things[on as Thing['id']]?.at : Number(on); if (c === undefined) continue; const [x, y] = cellPx(what === 'well' ? wellSpot(v.w as World, v.land, c) ?? c : c); m.begun.push({ pic: begunPic(what, Math.min(3, Math.floor((v.w.done[k] / (FINE[what].need * 100)) * 4))), x, y }); }
  kept.set(v.w, m); return m;
}
const inside = (v: View): Map<string, number> => seen(v).within;

export const painters: Painter[] = [{ kinds: ['jobs/reach', 'jobs/run', 'jobs/boat', 'jobs/net', 'jobs/well', 'jobs/longhouse'], things, person, ground: (v) => (v.reach === 'wide' ? [] : seen(v).begun) }];
