/* One game in the hand: the world, the log that has not been written yet, and the save behind both. It knows no page and no canvas.
 * Everything goes through `phone-bridge.ts`. A save that is refused is said, and the last good one stays what it was. */
import type { PhoneBridge, PhoneSave } from '../../phone-bridge.ts';
import { generateMap } from '../../gen.ts';
import type { GenesisMap } from '../../types.ts';
import { awayBegin, awayEnd, awayOn, dayOf, hash, isGrown, live, newWorld, peopleOf, steered, type Bag } from '../core.ts';
import { landSeed, surveyOf } from '../land/survey.ts';
import { wildMap } from '../land/wild.ts';
import { parts } from '../parts/all.ts';
import { firstNames } from '../parts/life/words.ts';
import { awayHours, newSave, open, pack, put, type Save } from '../save.ts';
import type { Entry, LandId, News, Person, PersonId, Survey, Trait, World } from '../types.ts';
import type { Clock } from './clock.ts';

export interface Listed { id: string; name: string; when: number }
/** The two, which of them is played, and the gift. What they build has no name until somebody puts up a sign. */
export interface Begin { names: [string, string]; who: 0 | 1; trait: Trait }
/** What came of a long absence, told once. */
export interface Passed { days: number; hours: number; news: News[] }
/** Why a world is not there: written by a newer version, or none of its copies is whole. `texts`: what there is of it, to be kept. */
export interface Lost { id: string; name: string; why: 'newer' | 'damaged'; texts: [string, string][] }

/* ---- the land, as it is measured and as it is drawn ---- */
const drawn = new Map<string, GenesisMap>();
export function mapOf(w: World, land: LandId): GenesisMap {
  const k = `${w.seed} ${land}`; let m = drawn.get(k); if (!m) { if (drawn.size > 8) drawn.clear(); m = wildMap(generateMap(landSeed(w.seed, land)), w.lands[land].survey); drawn.set(k, m); } return m;
}
/** The first two entries of a world: the land, and the two people in it. */
const firstEntries = (seed: number, map: GenesisMap, d: Begin): Entry[] => [{ t: 0, by: 'u0', k: 'world/survey', d: surveyOf(map) }, { t: 0, by: 'u0', k: 'life/begin', d }];
/** A valley before anybody has been chosen, for the first screen to show. Nothing of it is ever kept. */
export function preview(seed: number): { w: World; map: GenesisMap; begin: Omit<Begin, 'who' | 'trait'>; two: [Person, Person] } {
  const map = generateMap(seed); const begin = { names: firstNames(seed) }; const w = newWorld(seed, parts); live(w, firstEntries(seed, map, { ...begin, who: 0, trait: 'hardy' }), 2, parts);
  const l = peopleOf(w); drawn.set(`${seed} l0_0`, wildMap(map, w.lands.l0_0.survey)); return { w, map, begin, two: [l[0], l[1]] };
}

const list = (s: PhoneSave | null): Listed[] => { try { const l = JSON.parse(s?.text ?? '[]') as unknown; return Array.isArray(l) ? l.filter((x): x is Listed => !!x && typeof x.id === 'string' && /^[a-z0-9]{1,12}$/.test(x.id) && typeof x.name === 'string' && typeof x.when === 'number') : []; } catch { return []; } };

const PARTING = 'genesis-parting';
/** What a closing page left for this world, if it is further on than `than`. Taken once: played on from anything else, it would be another history. */
function parted(id: string, than: string | undefined): string[] {
  try { const text = localStorage.getItem(PARTING); if (!text) return []; localStorage.removeItem(PARTING); const a = JSON.parse(text) as Save; const b = than ? (JSON.parse(than) as Save) : null; return a.id === id && (!b || (a.dev === b.dev && a.t > b.t)) ? [text] : []; } catch { return []; }
}

export interface Session {
  w: World; bag: Bag; id: string; name: string;
  /** Something is done by a player, or by the page itself: it is lived at the next tick and written with the next save. */
  give(k: Entry['k'], d: unknown, by?: 'u0' | 'u1'): void;
  waiting(): boolean; // something has been given and not been lived yet
  run(ticks: number): void;
  /** Write what is new, and with `full` a whole copy. One at a time: whoever asks meanwhile gets the next one. Resolves true when it is safely down. */
  store(full?: boolean): Promise<boolean>;
  /** The small text at once, in the browser's own small store, for a page that is gone before a database answers. The app waits for `store` instead. */
  parting(): void;
  sincePack(): number; // ticks lived since the last copy
  trouble(): boolean; // the last save was refused
  elsewhere(): boolean; // another window has gone on with this world: here it stands still, and nothing of it is written any more
  texts(): { log: string; state: string }; // for a report: the small text, and the newest copy
  /** After a while away: how many hours to live, 0 for none. `pass` lives them a day at a time, and `show` is asked between two days. */
  away(): number; pass(hours: number, show: (day: number, of: number) => Promise<boolean>): Promise<Passed | null>;
}

export function makeSession(phone: PhoneBridge, clock: Clock, w: World, save: Save, name: string, fresh: Entry[] = []): Session {
  const bag: Bag = { parts, refused: [], flow: {} }; let good = save; let next: Entry[] = []; let bad = false; let copyText = ''; let busy: Promise<boolean> | null = null; let again: { full: boolean; p: Promise<boolean> } | null = null; let passing = false; let packed = w.t; let head: string | null = null; let other = false;
  const stamp = (): Save => ({ ...good, closedAt: clock.now() });
  async function write(full: boolean): Promise<boolean> {
    if (passing || other) return false;
    /* the first text written here takes the world over; if it is not the last one the next time, another window has done the same since */
    if (head !== null && !phone.inApp) { const now = await phone.load(save.id).then((x) => x?.text, () => undefined); if (now !== undefined && now !== head) { other = true; return false; } }
    const n = fresh.length; const small = put(stamp(), w, fresh); const wr = full ? pack(small.save, w) : small; const at = w.t;
    try { for (const [k, text] of wr.texts) await phone.save(k, text); } catch { bad = true; return false; }
    good = wr.save; head = wr.texts[wr.texts.length - 1][1]; fresh.splice(0, n); bad = false; if (full) { packed = at; copyText = wr.texts.find(([k]) => /-\d$/.test(k))?.[1] ?? copyText; } return true;
  }
  const s: Session = {
    w, bag, id: save.id, name,
    give(k, d, by = 'u1') { next.push({ t: 0, by, k, d } as Entry); },
    waiting: () => next.length > 0,
    run(ticks) {
      if (ticks < 1 || passing || other) return; const now = next.map((e) => ({ ...e, t: s.w.t })); next = []; live(s.w, now, s.w.t + ticks, parts, bag); fresh.push(...now); bag.refused.length = 0;
    },
    store(full = false) {
      if (!busy) { busy = write(full).finally(() => { busy = null; }); return busy; }
      if (again) { again.full ||= full; return again.p; } const mine = { full, p: Promise.resolve(false) }; mine.p = busy.then(() => { again = null; return s.store(mine.full); }); again = mine; return mine.p;
    },
    parting() { if (phone.inApp || passing || other) return; try { localStorage.setItem(PARTING, put(stamp(), s.w, fresh).texts[0][1]); } catch { /* the last text in the database is a few seconds old */ } },
    sincePack: () => s.w.t - packed, trouble: () => bad, elsewhere: () => other,
    texts: () => ({ log: put(stamp(), s.w, fresh).texts[0][1], state: copyText || pack(put(stamp(), s.w, fresh).save, s.w).texts.find(([k]) => /-\d$/.test(k))![1] }),
    away: () => awayHours(s.w.t, good.closedAt, clock.now()),
    async pass(hours, show) {
      if (busy) await busy; const from = s.w.t; const who = steered(s.w)[0]?.id ?? null; const e: Entry = { t: from, by: 'u0', k: 'world/away', d: hours } as Entry; passing = true; next = [];
      awayBegin(s.w, bag); for (let h = 0; h < hours; h += 24) { awayOn(s.w, Math.min(24, hours - h), bag); if (!(await show(Math.floor(h / 24) + 1, Math.ceil(hours / 24)))) return null; } awayEnd(s.w); // left again halfway: it is lived from the beginning the next time
      passing = false; fresh.push(e); await s.store(true); const p = who && s.w.people[who]; const can = (x: Person): boolean => x.down === null && isGrown(s.w, x); const be = p && can(p) ? p : peopleOf(s.w).find(can); if (be) s.give('world/be', be.id as PersonId);
      return { hours, days: dayOf(s.w.t) - dayOf(from), news: s.w.news.filter((n) => n.t >= from && n.weight >= 1) };
    },
  };
  return s;
}

/** A new world, with whoever was chosen in it. All three first entries are lived and packed before anything is stored. */
export function newGame(phone: PhoneBridge, clock: Clock, seed: number, d: Begin): Session {
  const id = clock.id(), dev = clock.id(); const map = generateMap(seed); const w = newWorld(seed, parts); const first = newSave(id, dev, w).save; const log = firstEntries(seed, map, d); drawn.set(`${seed} l0_0`, wildMap(map, log[0].d as Survey));
  live(w, log, 1, parts); const l = peopleOf(w); const be: Entry = { t: 1, by: 'u1', k: 'world/be', d: l[d.who].id }; live(w, [be], 2, parts);
  const full = pack(put({ ...first, closedAt: clock.now() }, w, [...log, be]).save, w); const s = makeSession(phone, clock, w, full.save, d.names.join(' and ')); return s; // a valley is listed by the two it began with
}
export async function worlds(phone: PhoneBridge): Promise<Listed[]> { try { return list(await phone.load('worlds')).sort((a, b) => b.when - a.when); } catch { return []; } }
export async function remember(phone: PhoneBridge, x: Listed): Promise<void> { const l = await worlds(phone); await phone.save('worlds', JSON.stringify([x, ...l.filter((y) => y.id !== x.id)])); }

/** Open a world by its id. If a newer version of the game wrote it, whatever an older one left beside it is tried. */
export async function openGame(phone: PhoneBridge, clock: Clock, x: Listed): Promise<Session | Lost> {
  const names = [x.id, ...[0, 1, 2].map((k) => `${x.id}-${k}`)]; const got: (PhoneSave | null)[] = []; for (const n of names) got.push(await phone.load(n).catch(() => null));
  const every = (p: PhoneSave | null): string[] => (p ? [p.text, ...p.others.map((o) => o.text)] : []); let why: Lost['why'] = 'damaged';
  const heads = [...(phone.inApp ? [] : parted(x.id, got[0]?.text)), ...every(got[0])];
  for (const loose of [false, true]) for (const text of heads) {
    let sums: (number | undefined)[] = []; try { const c = (JSON.parse(text) as Save).copies; sums = [0, 1, 2].map((k) => c.find((q) => q.slot === k)?.sum); } catch { continue; }
    const slots = [1, 2, 3].map((k) => { const all = every(got[k]); return all.find((t) => hash(t) === sums[k - 1]) ?? all[0] ?? null; });
    const r = open(text, slots, parts, loose); if (!r.ok) { if (r.why === 'newer') why = 'newer'; continue; }
    for (const [k, t] of r.texts) await phone.save(k, t); return makeSession(phone, clock, r.world, r.save, x.name);
  }
  return { id: x.id, name: x.name, why, texts: names.flatMap((n, i): [string, string][] => (got[i] ? [[n, got[i]!.text]] : [])) };
}
