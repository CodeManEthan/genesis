/* The buttons for what can be done, kept from changing under a finger. A button that can still be pressed keeps its place. Another one takes a free place, or the first place once they have gone some steps or have done something, or when it cannot wait. A place whose button has just changed does nothing for a moment. What a press means is what is written on the button as the finger comes down; the page takes it from there and not from here. */
import type { Offer } from '../types.ts';

const WAIT = 350, LONGEST = 900, LATE = 250; // milliseconds: a change has to last this long before it is shown; how long it may be put off; so long after a change a key still means what was there before
/** So long a place does nothing once its button has become another; so long after a button has gone it still counts as the one before. */
export const DEAF = 600; const PAST = 3000;
export interface Buttons { own: (Offer | null)[]; rest: Offer[] }
export interface Moment {
  t: number;
  /** A finger is on a button: nothing changes. */
  pressed: boolean;
  /** Nothing can be done just now, as while they work: the places are kept for afterwards. */
  hidden: boolean;
  /** They have gone some steps, or have done something, since the last time. */
  anew: boolean;
  /** Somebody else is played. */
  other?: boolean;
}
/** Of two that read the same, the first. */
const once = (all: readonly Offer[], read: (o: Offer) => string): Offer[] => { const seen = new Set<string>(); return all.filter((o) => { const k = read(o); return !seen.has(k) && !!seen.add(k); }); };
const good = (o: Offer): unknown => o.say.with?.what;
/** Does `b` undo what `a` did? Taking and laying down again, taking from a store and putting back into it. */
export const undoes = (a: Offer, b: Offer): boolean => (a.is === 'lift' ? b.is === 'lay' || (b.is === 'put' && b.act.on === a.act.on) : (a.is === 'put' || a.is === 'lay') && b.is === 'lift' && (good(a) === undefined || good(b) === undefined || good(a) === good(b)));
/** What can stay in its place for now. A bed that comes before all else does not wait behind work, and what is needed somewhere does not wait behind laying it down: `lay` sees to these two. */
const waits = (o: Offer): boolean => !!o.whyNot || (o.rank ?? 5) > 1 || o.is === 'lay' || o.is === 'put';

export function makeSteady(read: (o: Offer) => string, most: number) {
  let now: Buttons = { own: [], rest: [] }; let want = ''; let since = 0; let began = 0; let live: readonly Offer[] = []; let old: { own: Buttons['own']; t: number } | null = null; let seen = false; let did: { o: Offer; i: number } | null = null; let anew = false;
  const was: { k: string; t: number }[] = [], turned: number[] = []; // what each place held last and until when; when it last became another
  const names = (b: Buttons): string => `${b.own.map((o) => (o ? `${read(o)}${o.whyNot ? '-' : ''}` : '')).join('|')}/${b.rest.length}`; const fresh = (o: Offer | null): Offer | null => o && (live.find((q) => read(q) === read(o)) ?? o);
  /** The places as they are to be: at most `most`, and when there is more to do the last of them is for "more", which has the rest. */
  function lay(l: Offer[], first: boolean): Buttons {
    const n = l.length > most ? most - 1 : most; const own: Buttons['own'] = Array.from({ length: n }, (_, i) => { const o = now.own[i]; return (o && l.find((q) => read(q) === read(o))) || null; });
    const wrong = (o: Offer, i: number): boolean => !!did && did.i === i && undoes(did.o, o); const top = l.slice(0, n);
    for (const o of l) {
      if (own.includes(o)) continue; let i = own.findIndex((q, i) => !q && !wrong(o, i)); if (i < 0 && top.includes(o)) i = own.reduce((b, q, i) => (q && !top.includes(q) && !wrong(o, i) && (b < 0 || l.indexOf(q) > l.indexOf(own[b]!)) ? i : b), -1); // what matters more goes before what matters least
      if (i >= 0) own[i] = o;
    }
    const ready = l.filter((o) => !o.whyNot && !wrong(o, 0)); const best = ready.find((o) => !o.hurts || o === l[0]) ?? ready[0], had = own[0]; const again = !!did && did.i === 0 && !!had && read(had) === read(did.o);
    if (best && best !== had && (!waits(best) || (best.is === 'sleep' && best === l[0] && !had?.is) || (had?.is === 'lay' && best.is !== 'lay' && !best.hurts && !best.whyNot && (!!best.uses || !!best.cost)) || (first && !(again && !had!.whyNot)))) { const i = own.indexOf(best); own[0] = best; if (i > 0) own[i] = had && !wrong(had, i) ? had : null; else if (had && !own.includes(had)) { const j = own.findIndex((q, j) => j > 0 && !q); if (j > 0) own[j] = had; } }
    /* what is gray for full hands stands beside what frees them, where nothing that can be pressed has to go for it */
    if (own[0]?.is === 'lay') { const i = own.findIndex((o) => o?.whyNot?.key === 'hands/full'); const by = own[1]; if (i > 1 && (!by || by.whyNot || !now.own.some((o) => o && read(o) === read(by)))) { own[1] = own[i]; own[i] = by ?? null; } }
    return { own, rest: l.filter((o) => !own.includes(o)) };
  }
  function set(b: Buttons, t: number): void {
    const l = [...b.own.map((o) => (o ? read(o) : '')), ...Array.from({ length: most - b.own.length }, () => (b.rest.length ? '+' : ''))]; l.forEach((k, i) => { const w = was[i]; if (k && w && w.k !== k && t - w.t < PAST) turned[i] = t; if (k) was[i] = { k, t }; }); now = b;
  }
  return {
    show(all: readonly Offer[], m: Moment): Buttons {
      const { t } = m; if (m.other) { now = { own: [], rest: [] }; was.length = turned.length = 0; did = null; old = null; } if (m.anew) anew = true;
      if (m.hidden) { seen = false; want = ''; return { own: [], rest: [] }; }
      live = all; const back = !seen; seen = true; const next = lay(once(all, read), anew || back); const k = names(next);
      if (k === names(now) || back || (anew && !m.pressed)) { if (back || k !== names(now)) old = back ? null : { own: now.own, t }; want = ''; set(next, t); if (!m.pressed) anew = false; return now; }
      if (!want) began = t; if (want !== k) { want = k; since = t; }
      if (!m.pressed && (t - since >= WAIT || t - began >= LONGEST)) { want = ''; old = { own: now.own, t }; set(next, t); return now; }
      const own = now.own.map(fresh); return { own, rest: now.rest.map((o) => fresh(o)!) };
    },
    /** This one was pressed, or something else was done: what undoes it does not come to the same place, until they have gone some steps. */
    did(o: Offer | null): void { const i = o ? now.own.findIndex((q) => q && read(q) === read(o)) : -1; did = o && i >= 0 ? { o, i } : null; },
    /** Has the button in this place just become another? `most - 1` is also the place of "more". */
    young: (i: number, t: number): boolean => t - (turned[i] ?? -1e9) < DEAF,
    /** What a key means at `t`: a hand is slower than the picture. Nothing while the place is young. */
    key(i: number, t: number): Offer | undefined { if (old && t - old.t < LATE) return fresh(old.own[i] ?? null) ?? undefined; return t - (turned[i] ?? -1e9) < DEAF ? undefined : fresh(now.own[i] ?? null) ?? undefined; },
  };
}
