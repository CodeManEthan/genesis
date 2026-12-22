import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Panel, PanelProps } from '../../page/types.ts';
import { GOODS, type Good, type PlaceName, type Town, type World } from '../../types.ts';
import { offers as others0 } from '../../offers.ts';
import { goodPic, knotPic } from './art.ts';
import { brought, eatsOf, heldOf, lengthTo, linesOf, MEALS, overRiver, pegTop, placesOf, sliceOf, stretches, wayOf } from './rules.ts';

const STEP = 6; const LINES = 6; const LAID = ['', ', one side wider', ', both sides wider', ', as wide as it gets'] as const;
const NAME: Record<Good, string> = { wood: 'Wood', food: 'Meals', withies: 'Withies', stone: 'Stone', peat: 'Peat', oil: 'Oil', iron: 'Iron', hide: 'Hides', water: 'Water', meat: 'Meat' };
const PLACE: Partial<Record<PlaceName, string>> = { camp: 'The camp', shallows: 'The shallows', crag: 'The crag', bog: 'The bog', water: 'The black water', tower: 'The old tower', meadow: 'The far meadow' };
const townOf = (w: Readonly<World>, picked: PanelProps['picked']): Town | undefined => w.towns[picked as Town['id']] ?? Object.values(w.towns).find((t) => t.store === picked);

/** What a town keeps: a line for each good, what is there against its number, and the number moved by six. */
function Keeps({ v, t, give, Picture, words }: PanelProps & { t: Town }) {
  const w = v.w as World; const by = sliceOf(w).by[t.id] ?? {}; const lines = linesOf(w, t); const people = eatsOf(w, t.id); const [more, setMore] = useState(false); const told = sliceOf(w).line[t.id]; const met = others0.life.met(w);
  const sent = useRef<Partial<Record<Good, { n: number; at: number }>>>({}); const hush = useRef(-9); // seconds of the page: what was pressed counts from the press, before the world has answered
  const nOf = (g: Good): number => { const is = lines.find((k) => k.what === g)?.n ?? 0; const s = sent.current[g]; if (s && s.n !== is && v.clock - s.at < 2) return s.n; delete sent.current[g]; return is; };
  const shown = GOODS.filter((g) => by[g] === 1 || lines.some((k) => k.what === g)); const others = GOODS.filter((g) => g !== 'meat' && !shown.includes(g)); // a line that was taken to nothing stays where it is, or the next tap would land on another one
  const set = (g: Good, n: number): void => { if (v.clock - hush.current < 0.35) return; sent.current[g] = { n, at: v.clock }; give('work/keep', { town: t.id, what: g, n }); };
  const row = (g: Good) => {
    const n = nOf(g); const has = heldOf(w, t.id, g); const top = pegTop(g, people); const mine = by[g] === 1; const none = n > has && !brought(w, t, g); const share = n ? Math.min(100, Math.floor((has * 100) / n)) : 100; const name = NAME[g]; const full = n >= top || (!n && lines.length >= LINES);
    return (
      <li key={g}>
        {mine ? <button className="knot" aria-label={`${name}: set by hand. Leave it to the town`} onClick={() => { delete sent.current[g]; give('work/keep', { town: t.id, what: g, n: -1 }); }}><Picture pic={goodPic(g)} scale={2} /><Picture pic={knotPic} scale={2} /></button> : <Picture pic={goodPic(g)} scale={2} />}
        <div><b>{name}</b> <span className={has < n ? 'low' : ''}>{has}, keep {n}</span><span className="wk-bar" aria-hidden="true"><i style={{ width: `${share}%` }} className={share < 50 ? 'low' : ''} /></span>
          <small>{none ? 'Nobody can bring it yet' : mine ? 'By hand. The knot undoes it' : g === MEALS ? `${people} ${people === 1 ? 'eats' : 'eat'} one each a day` : 'The town sees to it'}</small></div>
        <button className="by" aria-disabled={n <= 0} onClick={() => { if (n > 0) set(g, Math.max(0, n - STEP)); }} aria-label={`${name}: keep ${Math.min(n, STEP)} less`}>−{STEP}</button>
        <button className="by" aria-disabled={full} onClick={() => { if (!full) set(g, Math.min(top, n + STEP)); }} aria-label={`${name}: keep ${STEP} more`}>+{STEP}</button>
      </li>
    );
  };
  return (
    <section className="wk" aria-label="What the town keeps">
      <h3>What the town keeps <kbd>K</kbd></h3>{told && <p>{words(told)}</p>}{!met && <p>The two have not met yet. Until then each sees to themselves.</p>}<p>When nothing is short they go on, and bring in more than the number.</p>
      <ul>{shown.map(row)}</ul>
      {others.length > 0 && lines.length < LINES && (more
        ? <div className="wk-pick">{others.map((g) => <button key={g} onClick={() => { set(g, STEP); hush.current = v.clock; }}><Picture pic={goodPic(g)} scale={2} /><span>{NAME[g]}, {STEP}</span></button>)}</div>
        : <button className="wide" onClick={() => setMore(true)}>Keep something else as well</button>)}
    </section>
  );
}
/** Where the great way goes, what is left of it, and where else it could go, each with its price. */
function Great({ v, t, give }: PanelProps & { t: Town }) {
  const w = v.w as World; const y = wayOf(w, t.id); const [open, setOpen] = useState(false); const places = useMemo(() => (open ? placesOf(w, t).map((to) => ({ to, n: lengthTo(w, t, to), far: overRiver(w, t, to) })) : []), [open, w.lands[t.land]?.stamp, t.id]);
  const left = y.to ? stretches(w, t).length : 0; const begun = y.laid.length > 0 || y.done.length > 0 || y.wide > 0; if (!open && !y.to && !begun && !placesOf(w, t).length) return null;
  return (
    <section className="wk" aria-label="The great way">
      <h3>The great way</h3>
      <p>{y.to && left ? `To ${PLACE[y.to]!.replace('The ', 'the ')}${LAID[y.wide]}: ${left} ${left === 1 ? 'stretch' : 'stretches'} still to lay.` : begun ? 'Laid as far as it was asked for.' : 'Nobody is laying one yet. It is quicker to walk on, and carts get through the woods on it.'}</p>
      {open && <small>A stretch takes four loads of wood or stone, and 16 hours of one person's work, or 4 of four people. One in four of the town goes to it. What was begun on another way stays as it is until that way is chosen again.</small>}
      {open ? <div className="wk-pick" role="radiogroup" aria-label="Where it goes first">{places.map(({ to, n, far }) => <button key={to} role="radio" aria-checked={y.to === to} aria-disabled={!n} onClick={() => n > 0 && give('work/toward', { town: t.id, place: to })}><span>{PLACE[to]}<small>{n ? `${n} ${n === 1 ? 'stretch' : 'stretches'}, ${n * 4} loads${far ? ', to the river' : ''}` : 'Laid'}</small></span></button>)}</div>
        : <button className="wide" onClick={() => setOpen(true)}>{y.to ? 'Send it somewhere else' : 'Say where it goes first'}</button>}
    </section>
  );
}
/** By the keys: the page takes Tab for the next person, so K steps into the panel, and from there Tab goes from button to button. */
function Show(o: PanelProps) {
  const t = townOf(o.v.w, o.picked); const box = useRef<HTMLDivElement>(null); const at = useRef(-1); const all = (): HTMLButtonElement[] => [...(box.current?.querySelectorAll('button') ?? [])];
  useEffect(() => { const f = (e: KeyboardEvent): void => { if (e.key.toLowerCase() !== 'k' || e.ctrlKey || e.metaKey || e.altKey || !box.current) return; all()[0]?.focus(); e.preventDefault(); }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, []);
  useLayoutEffect(() => { if (at.current < 0 || document.activeElement !== document.body) return; const l = all(); l[Math.min(at.current, l.length - 1)]?.focus(); }); // the button that had it is gone: the one in its place has it now
  if (!t || !eatsOf(o.v.w, t.id)) return null;
  return (
    <div ref={box} onFocus={(e) => { at.current = all().indexOf(e.target as unknown as HTMLButtonElement); }} onBlur={(e) => { if (e.relatedTarget) at.current = -1; }} onPointerDown={() => { at.current = -1; }}
      onKeyDown={(e) => { if (e.key === 'Escape') at.current = -1; if (e.key !== 'Tab') return; const l = all(); const i = l.indexOf(document.activeElement as HTMLButtonElement); if (i < 0) return; e.stopPropagation(); e.preventDefault(); l[(i + (e.shiftKey ? l.length - 1 : 1)) % l.length].focus(); }}>
      <Keeps key={`k${t.id}`} {...o} t={t} /><Great key={`g${t.id}`} {...o} t={t} /></div>
  );
}
const css = `
.gw-card:has(.wk) > header { position: sticky; top: -12px; z-index: 2; background: #fdf8ef; margin-top: -12px; padding: 12px 0 4px; }
.wk { display: grid; gap: 6px; border-top: 1px solid #e6dfd0; padding-top: 8px; margin-top: 4px; } .gw .wk h3 { margin: 0; font-size: 16px; line-height: 1.25; } .gw .wk p { font-size: 15px; color: #5f5872; }
.wk ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; } .wk li { display: grid; grid-template-columns: 48px 1fr 50px 50px; gap: 6px; min-height: 52px; align-items: center; } .wk li > div { min-width: 0; } .wk .low { color: #b3372f; }
.wk-bar { display: block; height: 6px; margin-top: 3px; border-radius: 3px; background: #d8cfc0; overflow: hidden; } .wk-bar i { display: block; height: 100%; background: #2f7f68; } .wk-bar i.low { background: #b3372f; } .wk small { color: #5f5872; } .wk li small { display: block; font-size: 13px; line-height: 1.3; }
.gw .wk button.by { padding: 0; text-align: center; min-width: 50px; } .gw.touch .wk kbd { display: none; } .gw .wk button[aria-disabled=true] { color: #8d869b; background: #f2ecdf; cursor: default; } .gw .wk button.wide { width: 100%; text-align: center; }
.wk li > canvas, .wk li > img, .wk li > svg { justify-self: center; } .gw .wk button.knot { display: grid; justify-items: center; align-content: center; gap: 2px; width: 48px; min-width: 48px; min-height: 48px; padding: 0; } .wk-pick { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; } .gw .wk-pick button { display: flex; align-items: center; gap: 8px; padding: 6px 10px; }
`;
export const panels: Panel[] = [{ slot: 'town', Show, css }];
