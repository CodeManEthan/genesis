/* The buttons for a squad: on the card of somebody, on the card of a town, and on the line. An order that needs a place is followed by a tap on the ground, or by the arrows and Enter. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { MOST_SQUAD, isGrown, lineOf, steered } from '../../core.ts';
import { offers } from '../../offers.ts';
import { cellAt, cellPx } from '../../page/ground.ts';
import { townAt } from '../../page/towns.ts';
import type { Panel, PanelProps, View } from '../../page/types.ts';
import { HIGH, WIDE, type Cell, type LandId, type Person, type PersonId, type Say, type Squad, type SquadId, type Town, type TownId, type World } from '../../types.ts';
import { comes, follow, free, grows, headOf, joins, ledBy, question, reached, sliceOf, tells, type Does, type Stand } from './rules.ts';

type Told = 'go' | 'hold' | 'fell' | 'forage';
const PLACED: readonly [Told, string, string][] = [['go', 'Go somewhere', 'send them'], ['fell', 'Cut trees', 'cut trees'], ['forage', 'Pick berries', 'pick berries']];
/** How many can be asked for: some, and all there are. */
const sizes = (most: number): number[] => [...[5, 10, 20].filter((k) => k < most), ...(most > 0 ? [most] : [])];
const byKeys = (): boolean => !window.matchMedia('(hover: none) and (pointer: coarse)').matches;

/** A row of buttons, with a number on each where there are keys. `no`: why not, instead of what it does. */
interface Button { name: string; note?: string; no?: string | null; main?: boolean; on?: boolean; act(): void }
/** The last keys that were given numbers: only the first block on a card has them. */
function Buttons({ of, keys = false, three = false, from = 1 }: { of: readonly Button[]; keys?: boolean; three?: boolean; from?: number }) {
  const now = useRef(of); now.current = of; const has = keys && byKeys();
  useEffect(() => { if (!has) return; const f = (e: KeyboardEvent): void => { if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || document.querySelector('.gw-card [data-numbers]')) return; /* a list that was opened by a key has the numbers while it is open */ const b = now.current[Number(e.key) - from]; if (!/^[1-9]$/.test(e.key) || !b) return; e.preventDefault(); e.stopPropagation(); if (!b.no) b.act(); }; window.addEventListener('keydown', f, true); return () => window.removeEventListener('keydown', f, true); }, [has, from]);
  return <div className={`ld-row${three && !has ? ' three' : ''}`}>{of.map((b, i) => <button key={b.name} className={b.no ? 'no' : b.main ? 'main' : 'quiet'} aria-disabled={!!b.no} aria-pressed={b.on} onClick={() => { if (!b.no) b.act(); }}><span>{b.name}{(b.no || b.note) && <small>{b.no ?? b.note}</small>}</span>{has && !b.no && i + from < 10 && <kbd>{i + from}</kbd>}</button>)}</div>;
}

/* ---- a place, by a tap or by the keys ---- */
const boxOf = (v: View): { x0: number; y0: number; x1: number; y1: number } | null => (v as View & { box?: { x0: number; y0: number; x1: number; y1: number } }).box ?? null;
/** The card draws in to one line and waits for a place. A tap picks it, a drag still moves the view. */
function Aim({ v, name, why, done, close }: { v: View; name: string; why(c: Cell): string | null; done(c: Cell): void; close(): void }) {
  const live = useRef({ v, why, done, close }); live.current = { v, why, done, close }; const [no, setNo] = useState<string | null>(null); const [spot, setSpot] = useState<Cell | null>(null); const at = useRef<Cell | null>(null); const el = useRef<HTMLDivElement>(null);
  const canvas = (): HTMLCanvasElement | null => el.current?.closest('.gw')?.querySelector('canvas') ?? null;
  useEffect(() => {
    const began = performance.now(); const cv = canvas(); if (!cv) return; let from: [number, number, number] | null = null; let many = 0;
    const take = (c: Cell): void => { const w = live.current.why(c); if (w) setNo(w); else live.current.done(c); };
    const down = (e: PointerEvent): void => { if (e.target !== cv) return; many++; from = many === 1 && performance.now() - began > 350 ? [e.pointerId, e.clientX, e.clientY] : null; };
    const up = (e: PointerEvent): void => {
      if (e.target !== cv) return; many = Math.max(0, many - 1); const f = from; from = null; const b = boxOf(live.current.v); if (e.type !== 'pointerup' || Math.hypot(e.clientX - (f?.[1] ?? e.clientX), e.clientY - (f?.[2] ?? e.clientY)) >= 9) return;
      e.stopPropagation(); cv.dispatchEvent(new PointerEvent('pointercancel', { pointerId: e.pointerId })); // the page forgets the finger, and nobody is picked or sent by it
      if (!f || f[0] !== e.pointerId || !b) return; const r = cv.getBoundingClientRect(); take(cellAt(b.x0 + ((e.clientX - r.left) / r.width) * (b.x1 - b.x0), b.y0 + ((e.clientY - r.top) / r.height) * (b.y1 - b.y0)));
    };
    const WAYS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const key = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); live.current.close(); return; } const way = WAYS[e.key]; if (!way && e.key !== 'Enter') return; if (e.key === 'Enter' && e.target instanceof HTMLElement && e.target.closest('.ld-aim button')) return; e.preventDefault(); e.stopPropagation(); const b = boxOf(live.current.v); if (!b) return; const c = at.current ?? cellAt((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2);
      if (e.key === 'Enter') { if (at.current !== null) take(c); else setSpot(at.current = c); return; } const step = Math.max(1, Math.round((b.x1 - b.x0) / 640)); const [x, y] = cellPx(c); const u = Math.max(0, Math.min(WIDE - 1, (c % WIDE) + way[0] * step)), t = Math.max(0, Math.min(HIGH - 1, Math.floor(c / WIDE) + way[1] * step)); const to = t * WIDE + u; const [X, Y] = cellPx(to); if (x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1 || (X >= b.x0 && X <= b.x1 && Y >= b.y0 && Y <= b.y1)) setSpot(at.current = to); setNo(null);
    };
    window.addEventListener('pointerdown', down, true); window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', up, true); window.addEventListener('keydown', key, true);
    return () => { window.removeEventListener('pointerdown', down, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', up, true); window.removeEventListener('keydown', key, true); };
  }, []);
  let ring: ReactNode = null; const b = boxOf(v); const cv = canvas(); if (spot !== null && b && cv) { const r = cv.getBoundingClientRect(); const [x, y] = cellPx(spot); ring = <i className="ld-ring" style={{ left: r.left + ((x - b.x0) / (b.x1 - b.x0)) * r.width, top: r.top + ((y - b.y0) / (b.y1 - b.y0)) * r.height }} />; }
  return <div className="ld-aim" role="status" ref={el}><p><b>Tap where to {name}</b>{no ? <small className="bad">{no}</small> : byKeys() ? <small>Or the arrows, and Enter</small> : null}</p><button className="quiet" onClick={close}>Back</button>{ring}</div>;
}

/* ---- the order of a squad ---- */
/** Why a place will not do, or null. */
const unfitFor = (o: PanelProps, h: Person, d: Told) => (c: Cell): string | null => { const w = o.v.w as World; const no: Say | null = !reached(w, h, c) ? { key: 'lead/no-way' } : d === 'fell' || d === 'forage' ? grows(w, h.land, c, d) : null; return no && o.words(no); };
/** What was chosen goes at once; what needs a place asks for it first. What is seldom wanted is one press further, so that the page's own buttons under these stay on the card. */
function Orders({ o, q, st, more = [], less }: { o: PanelProps; q: Squad; st: Stand | null; more?: readonly Button[]; less?: ReactNode }) {
  const w = o.v.w as World; const h = w.people[q.who[0]]; const [aim, setAim] = useState<Told | null>(null); const [rest, setRest] = useState(false); const night = st?.night ?? 0;
  const give = (d: Told | 'on' | 'none', at: Cell | null, n: 0 | 1 = night): void => o.give('lead/order', { squad: q.id, do: d, at, night: n });
  if (aim) return <Aim v={o.v} name={PLACED.find(([d]) => d === aim)![2]} why={unfitFor(o, h, aim)} done={(c) => { give(aim, c); setAim(null); }} close={() => setAim(null)} />;
  const does: Does = st?.do ?? 'none'; const on = does !== 'none' && does !== 'hold';
  const seldom: Button[] = [...(does !== 'none' ? [{ name: 'At night too', note: 'they are tired in the morning', on: night === 1, act: () => give(on ? 'on' : 'hold', null, night ? 0 : 1) }] : []), ...more];
  if (rest) return <><Buttons keys of={[...seldom, { name: 'Back', act: () => setRest(false) }]} />{less}</>;
  return <Buttons keys three of={[...PLACED.map(([d, name]): Button => ({ name, act: () => setAim(d) })), does === 'hold' && st?.was ? { name: 'Go on', act: () => give('on', null) } : { name: 'Stay here', on: does === 'hold', act: () => give('hold', null) }, { name: 'Send home', note: 'the work ends', act: () => give('none', null) }, ...(seldom.length || less ? [{ name: 'More', on: night === 1, act: () => setRest(true) }] : [])]} />;
}
/** How many come with somebody, those of the squads behind theirs too. */
function allWith(w: World, q: Squad): number { let n = q.who.length; const under = new Set<SquadId>([q.id]); for (const [s] of lineOf(w, q.land)) if (s.under && under.has(s.under)) { under.add(s.id); n += s.who.length; } return n; }
const goesWith = (w: World, q: Squad): Person | null => (q.under && w.squads[q.under] ? w.people[w.squads[q.under].who[0]] : null);

/** Should they lead? What they did, what it would mean, and the two answers. */
function Question({ o, p }: { o: PanelProps; p: Person }) {
  const deeds = [...new Set(p.deeds.map((d) => o.words(d.say).replace(/\.$/, '')))].slice(-3).join('. '); // the same thing done twice is said once
  return <><p className="ld-say">{deeds && `${deeds}. `}<b>{o.words({ key: 'lead/should', with: { name: p.name } })}</b> <span>Then up to {MOST_SQUAD - 1} people can come along with {p.name}, and not only one. This can be undone.</span></p><Buttons keys of={[{ name: `Yes, ${p.name} leads`, main: true, act: () => o.give('lead/yes', { who: p.id }) }, { name: 'Not yet', note: 'asked again after a good deed', act: () => o.give('lead/not-yet', { who: p.id }) }]} /></>;
}

/* ---- on the card of somebody ---- */
function Card(o: PanelProps) {
  const w = o.v.w as World; const p = w.people[o.picked as PersonId]; const me = o.v.me; const [calls, setCalls] = useState(false); useEffect(() => setCalls(false), [o.picked]); if (!p) return null; const s = sliceOf(w); const leads = s.leaders.includes(p.id); const q = ledBy(w, p.id); const st = s.stands[p.id] ?? null;
  if (question(w, p.land)?.id === p.id && me?.land === p.land) return <div className="ld"><Question o={o} p={p} /></div>;
  const with_ = p.squad && !q ? w.people[w.squads[p.squad].who[0]] : null; const room = follow(w, p) - (q ? q.who.length - 1 : 0); const more: Button[] = []; const side: Button[] = [];
  if (p !== me && me && me.down === null && p.down === null) {
    const mine = ledBy(w, me.id); if (with_ === me) more.push({ name: offers.homes.beds(w, p.stays ?? p.town) > 0 ? 'Go home' : 'Go to the camp', note: `${p.name} leaves the squad`, act: () => o.give('lead/part', { who: p.id }) });
    else if (!q && !(with_ && with_ !== me && p.squad === me.squad)) { const why = comes(w, me, p); /* from too far off the page has a button to go to them */ if (why?.key !== 'lead/too-far') more.push({ name: 'Come along', main: !why, no: why && o.words(why), act: () => o.give('lead/come', { who: p.id }) }); }
    if (leads && s.leaders.includes(me.id) && !(with_ === me) && (!me.squad || mine)) { const behind = !!mine && !!q && mine.under === q.id; const why = behind ? null : joins(w, me, p); side.push({ name: behind ? 'Leave their squad' : `Go with ${p.name}`, note: behind ? undefined : mine ? 'the whole squad' : 'as one of the squad', no: why && o.words(why), act: () => o.give('lead/with', { leader: behind ? null : p.id }) }); }
  }
  if (!q && !leads && !more.length) return null; const n = q ? allWith(w, q) : 0; const up = q && goesWith(w, q);
  const here = leads && p.down === null && (!p.squad || q) && !p.trip && room > 0 ? free(w, p) : -1; const raise = sizes(Math.min(here, room)); // -1: nobody can be called by them now
  if (calls && raise.length) return <div className="ld"><p className="ld-say"><b>How many should come?</b> <span>They do no other work then.</span></p><Buttons keys of={[...raise.map((k): Button => ({ name: k === here ? `All ${k}` : String(k), act: () => { o.give('lead/raise', { leader: p.id, n: k }); setCalls(false); } })), { name: 'Back', act: () => setCalls(false) }]} /></div>;
  if (here >= 0) side.push({ name: q ? 'Call more' : 'Call people', note: here ? `${here} ${here === 1 ? 'is' : 'are'} free` : undefined, no: here ? null : o.words({ key: 'lead/nobody' }), act: () => setCalls(true) });
  const less = leads ? <button className="ld-less" onClick={() => o.give('lead/no-more', { who: p.id })}>{p.name} stops leading</button> : undefined;
  return <div className="ld">
    {q && <p className="ld-say">{up ? o.words({ key: 'lead/is-with', with: { name: up.name } }) + '. ' : ''}<b>{n} together.</b> {st && !up && (p.by || st.do !== 'none') && <span>{o.words(tells(w, p.id, st, !!p.by))}{p.by ? '' : '.'}{st.night ? ' At night too.' : ''}</span>}</p>}
    {!p.squad && st?.rests === 1 && st.do !== 'none' && <p className="ld-say">{o.words(tells(w, p.id, st, false))}.</p>}
    {q && !p.trip ? <Orders key={q.id} o={o} q={q} st={st} more={[...more, ...side]} less={less} /> : (more.length > 0 || side.length > 0) && <Buttons keys of={[...more, ...side]} />}
    {!(q && !p.trip) && less}
  </div>;
}

/* ---- on the card of a town ---- */
function TownCard(o: PanelProps) {
  const w = o.v.w as World; const t: Town | undefined = townAt(w, o.picked); const [n, setN] = useState<number | null>(null); const [open, setOpen] = useState(false); const [aim, setAim] = useState<Told | null>(null); useEffect(() => { setOpen(false); setAim(null); setN(null); }, [o.picked]);
  if (!t || !sliceOf(w).leaders.some((i) => (w.people[i]?.stays ?? w.people[i]?.town) === t.id)) return null; const h = headOf(w, t); const here = h ? free(w, h) : 0; const no = !h ? o.words({ key: 'lead/no-leader' }) : !here ? o.words({ key: 'lead/nobody' }) : null;
  const out = lineOf(w, t.land).map(([q]) => q).filter((q) => { const x = w.people[q.who[0]]; return (x.stays ?? x.town) === t.id && !q.under && !x.trip; }).slice(0, 3); // a press on one opens the card of whoever leads it
  if (!open || !h || !here) return <div className="ld"><Buttons keys of={[...out.map((q): Button => { const x = w.people[q.who[0]]; const st = sliceOf(w).stands[x.id]; return { name: `${x.name}'s squad`, note: st && !x.by ? o.words(tells(w, x.id, st, false)) : undefined, act: () => o.pick(x.id) }; }), { name: 'Send a squad', note: h ? `${h.name} would lead, ${here} are free` : undefined, no, act: () => setOpen(true) }]} /></div>;
  const send = (d: Told, c: Cell): void => { o.give('lead/send', { town: t.id, n, do: d, at: c, night: 0 }); setOpen(false); setAim(null); setN(null); };
  if (aim) return <Aim v={o.v} name={PLACED.find(([d]) => d === aim)![2]} why={unfitFor(o, h, aim)} done={(c) => send(aim, c)} close={() => setAim(null)} />;
  if (n === null) return <div className="ld"><p className="ld-say"><b>How many go with {h.name}?</b> <span>They do no other work then.</span></p><Buttons keys of={[...sizes(Math.min(here, follow(w, h))).map((k): Button => ({ name: k === here ? `All ${k}` : String(k), act: () => setN(k) })), { name: 'Back', act: () => setOpen(false) }]} /></div>;
  return <div className="ld"><p className="ld-say"><b>{Math.min(n, here)} go with {h.name}.</b> <span>What should they do?</span></p><Buttons keys of={[...PLACED.map(([d, name]): Button => ({ name, act: () => setAim(d) })), { name: 'Back', act: () => setN(null) }]} /></div>;
}

/* ---- on the line ---- */
/** The question, or in one line what the squad of whoever is steered goes on with once it is left alone. A press on it opens the three answers. */
function OnLine(o: PanelProps) {
  const w = o.v.w as World; const me = o.v.me ?? steered(w)[0] ?? null; const [open, setOpen] = useState(false); const q = me && ledBy(w, me.id); const id = q?.id; useEffect(() => setOpen(false), [id]); if (!me || me.down !== null) return null;
  const p = question(w, me.land as LandId); if (p && isGrown(w, p)) return <div className="ld ld-line"><Question o={o} p={p} /></div>;
  const st = sliceOf(w).stands[me.id]; if (!q || q.under || !st || st.do === 'none' || me.trip) return null; const hold = st.do === 'hold'; const give = (d: 'on' | 'hold', night: 0 | 1) => (): void => { o.give('lead/order', { squad: q.id, do: d, at: null, night }); setOpen(false); };
  return <div className="ld ld-line"><button className="ld-told" aria-expanded={open} onClick={() => setOpen(!open)}>{o.words(tells(w, me.id, st, true))}{st.night ? ' At night too.' : ''}</button>{open && <Buttons keys of={[...(hold && !st.was ? [] : [{ name: 'Go on', on: !hold, act: give('on', st.night) }]), { name: 'Stay here', on: hold, act: give('hold', st.night) }, { name: 'At night too', note: 'they are tired in the morning', on: st.night === 1, act: give(hold ? 'hold' : 'on', st.night ? 0 : 1) }]} />}</div>;
}

const CSS = `.gw-card:has([data-numbers]) .ld-row kbd { display: none; } .ld { display: grid; gap: 8px; } .gw .ld-say { font-size: 15px; } .ld-say span { color: #5f5872; } .ld-row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; } .ld-row:not(.three) > :last-child:nth-child(odd):not(:first-child) { grid-column: 1 / -1; } .ld-row.three { grid-template-columns: 1fr 1fr 1fr; gap: 6px; } .gw .ld-row.three button { padding: 4px 8px; font-size: 15px; } .gw .ld-row button { display: flex; align-items: center; justify-content: space-between; min-height: 48px; padding: 5px 12px; line-height: 1.2; } .gw .ld-row button.quiet { background: #efe6d6; } .gw .ld-row button.main { min-height: 48px; justify-content: space-between; } .gw .ld-row button[aria-pressed=true] { box-shadow: inset 0 0 0 2px #1f7a5e; } .ld-row small { color: #5f5872; } .ld-row .main small { color: #fff; }
.gw button.ld-less { background: none; color: #6a6380; font-weight: 400; padding: 0 2px; justify-self: start; text-decoration: underline; }
.gw-card:has(.ld-aim) > header, .gw-card:has(.ld-aim) .gw-andmore, .gw-card:has(.ld-aim) > .gw-row, .gw-card:has(.ld-aim) > div:not(:has(.ld-aim)) { display: none; } .ld:has(.ld-aim) > :not(.ld-aim) { display: none; } .ld-aim { display: flex; align-items: center; gap: 12px; justify-content: space-between; } .gw .ld-aim button.quiet { background: #efe6d6; } .ld-aim .bad { color: #b3372f; font-weight: 600; } .gw .ld-aim p { font-size: 16px; }
.ld-ring { position: fixed; z-index: 9; width: 30px; height: 18px; margin: -9px 0 0 -15px; border: 3px solid #f0c75e; border-radius: 50%; box-shadow: 0 0 0 2px #413a55, inset 0 0 0 1px #413a55; pointer-events: none; } .ld-line { flex: none; width: 100%; padding: 9px 12px 12px; border-radius: 12px; background: rgba(253,248,239,.96); } .gw-lines:has(> .ld-line > .ld-say) > .gw-goal:not(.bad) { display: none; } /* a question takes the place of the other lines until it is answered: with them it lies over whoever is being controlled */ .ld-line:has(> .ld-told) { padding: 0; } .ld-line:has(> .ld-told) > .ld-row { padding: 0 10px 10px; } .gw .ld-line p.ld-say { font-size: 14px; line-height: 1.25; order: 0; width: auto; max-width: none; margin: 0; padding: 0; background: none; } .gw button.ld-told { background: none; min-height: 48px; padding: 6px 14px; text-align: left; font-weight: 400; }`;
export const panels: Panel[] = [{ slot: 'card', Show: Card, css: CSS }, { slot: 'town', Show: TownCard, css: '' }, { slot: 'line', Show: OnLine, css: CSS }];
