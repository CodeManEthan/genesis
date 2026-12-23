import { type Act, type Entry, type Kind, type PartName, type Part, type Plan, type LandId, type Person, type PersonId, type Step, type Tick, type World } from './types.ts';
import { MOST_AWAY, apply, hash, hourOf, live, person } from './core.ts';

/** The small part of a save, written every few seconds. The world itself lies beside it, in three texts that take turns. */
export interface Save {
  format: 1; id: string; dev: string; // names the page makes up once: for the world (1 to 12 small letters and digits), and for this device
  seed: number; rules: Partial<Record<PartName, number>>;
  copies: { slot: 0 | 1 | 2; t: Tick; sum: number }[]; // the last three, newest last
  t: Tick; // how far the world has been lived; the log alone does not say
  tail: string; last: Tick; // the log since the newest copy, and the tick of its last entry
  old: { n: number; from: Tick; log: string }; // the piece of the older log that is being filled. Never needed to open
  closedAt: number | null; // real milliseconds. The page sets it to now with every small text it writes
}
/** Texts to hand to `PhoneBridge.save`, one after the other and in this order. The save itself is always the last. */
export type Texts = [name: string, text: string][];
export interface Written { save: Save; texts: Texts }
export type Opened = { ok: true; world: World; save: Save; texts: Texts; lost: number } | { ok: false; why: 'newer' | 'damaged' }; // lost: ticks an older copy had to give up. texts: write these before going on

const plain = person('p0', '', 0, 0, 'hardy', 't0', 'l0_0', 0, 0) as unknown as Record<string, unknown>;
/** What a person is made of, in the order it is written down: a save names none of these. Whatever is new goes at the end, and nothing ever changes its place. */
const KEYS = ['id', 'name', 'born', 'look', 'trait', 'traitPoints', 'practice', 'today', 'aim', 'town', 'land', 'u', 'v', 'health', 'hunger', 'ate', 'toil', 'fed', 'rep', 'deeds', 'hand', 'wear', 'back', 'load', 'pulls', 'wetTo', 'woke', 'worn', 'down', 'squad', 'stays', 'trip', 'by', 'mask', 'plan', 'lived', 'belt', 'kit'] as const satisfies readonly (keyof Person)[];
const all: Exclude<keyof Person, (typeof KEYS)[number]> extends never ? true : never = true; void all; // it does not compile while one of them is missing
/** A plan in short: what it is made of in its order, a walk as `[to]`, taking and putting as a list, an act as the act alone, and a number for how often the step before it comes again. One that is made in another order is written as it is, so that it opens as it was. */
type Short = [from: Plan['from'], why: Plan['why'] | string, steps: unknown[], gone: number, start: number, slot?: string | 0, trade?: Plan['trade']];
function shortly(p: Plan): Short | Plan {
  let k = 0; for (const x in p) if (x !== PLAN[k++]) { if (k !== 6 || x !== 'trade') return p; k++; } if (k < 5) return p;
  const steps: unknown[] = []; let was: Step | null = null; let times = 0; const over = () => { if (times) steps.push(times); times = 0; };
  for (const s of p.steps) {
    if (was?.do === 'act' && s.do === 'act' && (was.act === s.act || (was.act.on === s.act.on && was.act.kind === s.act.kind && JSON.stringify(was) === JSON.stringify(s)))) { times++; continue; } over(); was = s; const { do: what } = s;
    steps.push(what === 'act' && inOrder(s, ACT) ? s.act : what === 'go' && inOrder(s, GO) ? [s.to] : (what === 'take' || what === 'put') && inOrder(s, LOAD) ? [what, s.at, s.what, s.n] : s);
  } over(); let one = 0; for (const x in p.why) one += x === 'key' ? 1 : 9;
  const l: Short = [p.from, one === 1 ? p.why.key : p.why, steps, p.gone, p.start]; if (p.trade !== undefined) l.push(p.slot ?? 0, p.trade); else if (p.slot !== undefined) l.push(p.slot); return l;
}
const ACT = ['do', 'act']; const GO = ['do', 'to']; const LOAD = ['do', 'at', 'what', 'n']; const inOrder = (s: object, l: readonly string[]): boolean => { let i = 0; for (const k in s) if (k !== l[i++]) return false; return i === l.length; };
const PLAN = ['from', 'why', 'steps', 'gone', 'start', 'slot', 'trade'];
function atLength(l: Short | Plan): Plan {
  if (!Array.isArray(l)) return l; const [from, why, short, gone, start, slot, trade] = l; const steps: Step[] = [];
  for (const x of short) if (typeof x === 'number') { const s = steps[steps.length - 1]; if (s?.do === 'act') for (let i = 0; i < x; i++) steps.push({ do: 'act', act: { ...s.act } }); } else if (!Array.isArray(x)) steps.push((x as Step).do ? (x as Step) : { do: 'act', act: x as Act }); else steps.push(x.length === 1 ? { do: 'go', to: x[0] } : { do: x[0], at: x[1], what: x[2], n: x[3] });
  return { from, why: typeof why === 'string' ? { key: why as Kind } : why, steps, gone, start, ...(slot ? { slot } : {}), ...(trade ? { trade } : {}) };
}
/** The whole world as text. Of a person only what is not plain: thousands of people, and most of them well, fed and with empty hands. First a number that says which of `KEYS` follow, a bit for each. `named`: as it was written before, with every name, for whoever compares an old copy with itself. */
export function worldText(w: World, named = false): string {
  const people = (Object.keys(w.people) as PersonId[]).map((i) => { const p = w.people[i] as unknown as Record<string, unknown>; const o: Record<string, unknown> = {}; const l: unknown[] = [0]; let bits = 0;
    for (let i = 0, bit = 1; i < KEYS.length; i++, bit *= 2) { const k = KEYS[i]; const v = p[k]; const e = plain[k]; if (v === e) continue; if (typeof v === 'object' && v && typeof e === 'object' && e && !Object.keys(v).length) continue; if (named) o[k] = v; else { bits += bit; l.push(k === 'plan' && v ? shortly(v as Plan) : v); } } if (named) return o; l[0] = bits; return l; });
  return JSON.stringify({ ...w, people });
}
export function worldFrom(text: string): World {
  const w = JSON.parse(text) as Omit<World, 'people'> & { people: (Partial<Person> | unknown[])[] }; const people: World['people'] = {};
  for (const l of w.people) { const p: Record<string, unknown> = { ...plain, practice: {}, today: {}, deeds: [], load: {} }; if (Array.isArray(l)) { let bits = l[0] as number; for (let i = 0, k = 1; bits; i++, bits = Math.floor(bits / 2)) if (bits % 2) p[KEYS[i]] = KEYS[i] === 'plan' && l[k] ? atLength(l[k++] as Short) : l[k++]; } else Object.assign(p, l); people[p.id as PersonId] = p as unknown as Person; } return { ...w, people };
}

const A = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';
/** Ticks since the last entry, five bits a letter, then one letter for a heading, or '!' and JSON to the end of the line. */
export function encode(log: readonly Entry[], from: Tick): string {
  let t = from; let out = '';
  for (const e of log) {
    let n = e.t - t; t = e.t; let s = A[n & 31]; while ((n >>= 5) > 0) s = A[(n & 31) + 32] + s;
    const { t: _, ...rest } = e; void _;
    out += s + (e.k === 'world/walk' && e.by === 'u1' ? '.' + A[e.d as number] : '!' + JSON.stringify(rest) + '\n');
  }
  return out;
}
/** What can be read, or null. Never throws, and never gives an entry at `to` or past it: a short text cannot ask for a long life. */
export function decode(s: string, from: Tick, to: Tick): Entry[] | null {
  const out: Entry[] = []; let t = from; let i = 0;
  while (i < s.length) {
    let n = 0; let v = A.indexOf(s[i++]); let len = 1;
    while (v >= 32) { n = n * 32 + v - 32; v = i < s.length ? A.indexOf(s[i++]) : -1; if (++len > 7) return null; }
    if (v < 0) return null; t += n * 32 + v; if (t >= to) return null;
    const c = s[i++];
    if (c === '.') { const d = A.indexOf(s[i++] ?? '?'); if (d < 0 || d > 16) return null; out.push({ t, by: 'u1', k: 'world/walk', d }); }
    else if (c === '!') { const end = s.indexOf('\n', i); if (end < 0) return null; try { const e = JSON.parse(s.slice(i, end)); if (typeof e?.k !== 'string' || !/^u\d+$/.test(e.by)) return null; out.push({ ...e, t }); } catch { return null; } i = end + 1; }
    else return null;
  }
  return out;
}
const head = (s: Save): [string, string] => [s.id, JSON.stringify(s)];
/** A copy into the slot that holds the oldest. Were the machine to stop halfway, the other two are whole. */
function copy(s: Save, w: World): Written {
  const used = s.copies.map((c) => c.slot); const slot = ([0, 1, 2] as const).find((k) => !used.includes(k)) ?? s.copies[0].slot; const text = worldText(w);
  const save: Save = { ...s, t: w.t, rules: w.rules, copies: [...s.copies.filter((c) => c.slot !== slot), { slot, t: w.t, sum: hash(text) }], tail: '', last: w.t };
  return { save, texts: [[`${s.id}-${slot}`, text], head(save)] };
}
export const newSave = (id: string, dev: string, w: World): Written => copy({ format: 1, id, dev, seed: w.seed, rules: w.rules, copies: [], t: w.t, tail: '', last: w.t, old: { n: 0, from: w.t, log: '' }, closedAt: null }, w);
/** Add what has been lived since the last call. The page calls it every 5 seconds, after every act, and when hidden. */
export function put(s: Save, w: World, fresh: readonly Entry[]): Written { // `fresh`: entries already lived, so every one is before w.t
  const save = { ...s, t: w.t, tail: s.tail + encode(fresh, s.last), last: fresh.length ? fresh[fresh.length - 1].t : s.last }; return { save, texts: [head(save)] };
}
/** Take a full copy: about once a minute of play, when hidden, before an absence and after it, after a new land. */
export function pack(s: Save, w: World): Written {
  const from = s.copies[s.copies.length - 1].t; const log = s.old.log + (s.tail ? `${from}:${s.tail}\n\n` : ''); const full = log.length > 16_000;
  const r = copy({ ...s, old: full ? { n: s.old.n + 1, from: w.t, log: '' } : { ...s.old, log } }, w); if (full) r.texts.unshift([`${s.id}-log-${s.old.n}`, JSON.stringify({ from: s.old.from, to: w.t, log })]); return r;
}
/** The most a tail may ask for. A copy is taken every minute or two, so an honest tail is far under it. */
export const MOST_TAIL = 10 * 1200;
/** Is it a world from the first letter to the last, and of this save? */
function whole(text: string | null, s: Save): World | null { try { const w = text ? worldFrom(text) : null; return w && w.seed === s.seed && Number.isInteger(w.t) && (worldText(w) === text || worldText(w, true) === text) ? w : null; } catch { return null; } }
/** `text` is the save, `slots` the texts of its three copies, null where there is none. Never throws.
 * `loose`: the last resort, when no copy is the one the save speaks of, as after two windows on one world have taken turns in the slots. The newest copy that is whole goes on; the log beside it belongs to another, and a new piece is begun. */
export function open(text: string, slots: readonly (string | null)[], parts: readonly Part[], loose = false): Opened {
  try {
    let s = JSON.parse(text) as Save; if (s.format !== 1 || parts.some((p) => (s.rules[p.name] ?? 0) > p.version)) return { ok: false, why: 'newer' };
    if (loose) {
      const l = ([0, 1, 2] as const).flatMap((slot) => { const w = whole(slots[slot], s); return w ? [{ slot, t: w.t, sum: hash(slots[slot]!), rules: w.rules }] : []; }).sort((a, b) => a.t - b.t); const best = l[l.length - 1]; if (!best) return { ok: false, why: 'damaged' }; if (parts.some((p) => (best.rules[p.name] ?? 0) > p.version)) return { ok: false, why: 'newer' };
      s = { ...s, copies: l.map(({ slot, t, sum }) => ({ slot, t, sum })), t: best.t, last: best.t, tail: '', old: { n: s.old.n + 1, from: best.t, log: '' } };
    }
    for (let i = s.copies.length - 1; i >= 0; i--) {
      const c = s.copies[i]; const had = slots[c.slot]; if (!had || hash(had) !== c.sum) continue;
      const w = worldFrom(had); let raised = false; const bag = { parts, refused: [], flow: {} };
      // the old rules are gone, so slices are brought up to date first and the tail is lived by the new ones
      for (const p of parts) {
        const was = w.rules[p.name] ?? 0; if (was === p.version) continue; raised = true;
        if (p.upgrade) w.slices[p.name] = p.upgrade(w.slices[p.name], was, w); w.rules[p.name] = p.version;
        if (!was && p.land) for (const l of Object.keys(w.lands).sort() as LandId[]) apply(w, p.name, p.land(w, l), bag); // a part this world has not met lays out its places
      }
      const newest = i === s.copies.length - 1; const log = newest && s.t > c.t && s.t - c.t <= MOST_TAIL ? decode(s.tail, c.t, s.t) : null;
      if (log && !log.some((e) => e.k === 'world/away' || e.k === 'world/survey')) live(w, log, s.t, parts); // after either the page packs at once
      const lost = Math.max(0, s.t - w.t); if (!raised && !lost && newest && !loose) return { ok: true, world: w, lost, save: { ...s, last: log?.at(-1)?.t ?? c.t }, texts: [] };
      const next = pack({ ...s, copies: s.copies.slice(0, i + 1), t: w.t, tail: log && !lost ? s.tail : '' }, w); return { ok: true, world: w, lost, ...next };
    }
  } catch { /* whatever is wrong with it, it does not open */ }
  return { ok: false, why: 'damaged' };
}
/** How many hours of the world pass while the game is closed. Under 20 minutes, none. Then three days for each real day
 * for a week, then half a day for each, and always on to the next 7 in the morning. */
export function awayHours(t: Tick, closedAt: number | null, now: number): number {
  if (closedAt === null) return 0;
  const min = Math.floor((now - closedAt) / 60_000); if (!(min >= 20)) return 0;
  const WEEK = 7 * 24 * 60; const h = Math.floor(Math.min(min, WEEK) / 20) + Math.floor(Math.max(0, min - WEEK) / 120);
  const to = (31 - ((hourOf(t) + h) % 24)) % 24; return Math.min(MOST_AWAY, h + to);
}
