import { useRef } from 'react';
import { INSIDE_CSS, Inside } from '../../page/Inside.tsx';
import { townAt } from '../../page/towns.ts';
import type { Panel, PanelProps } from '../../page/types.ts';
import { feeds, peopleOf, stock, storesOf } from '../../core.ts';
import { offers } from '../../offers.ts';
import { MEAL, type ThingId, type Town, type World } from '../../types.ts';
import { MAKES, TOP, idle, linesOf, worksAt, type Kept } from './forge.ts';
import { icons } from './icons.ts';
import { ROCKS, loadsIn } from './rocks.ts';

/** How much is left in a rock, and what it takes. */
function Rock({ x, words }: { x: World['things'][ThingId]; words: PanelProps['words'] }) {
  return <><dl className="gl"><div><dt>Iron in it</dt><dd>{words({ key: 'iron/left', with: { n: loadsIn(x), all: ROCKS.loads } })}</dd></div></dl><p>{words({ key: 'iron/what' })}</p><p>{words({ key: 'iron/heavy' })}</p></>;
}
/** What lies in a forge, and who is at it. */
function Forge({ x, v, words, give, offers }: PanelProps & { x: World['things'][ThingId] }) {
  const p = worksAt(v.w as World, x); return <>{p && <dl className="gl"><div><dt>At work</dt><dd>{p.name}</dd></div></dl>}<Inside v={v} x={x} offers={offers} give={give} words={words} /><p>{words({ key: 'iron/forge-1' })}</p><p>{words({ key: 'iron/forge-2', with: MAKES.axe.cost })}</p><p>{words({ key: 'iron/forge-3', with: MAKES.spear.cost })}</p></>;
}
function Card(o: PanelProps) { const x = o.v.w.things[o.picked as ThingId]; return x?.kind === 'homes/forge' ? <Forge {...o} x={x} /> : x?.kind === 'iron/rock' && loadsIn(x) ? <Rock x={x} words={o.words} /> : null; }

const NAME: Record<Kept, string> = { axe: 'Axes', pickaxe: 'Pickaxes', mallet: 'Hammers', spear: 'Spears', rod: 'Fishing poles' };
/** How many of each tool a town keeps in its stores: a line for each, what is there against its number, and the number moved by one. */
function Tools({ v, t, give, Picture, words }: PanelProps & { t: Town }) {
  const w = v.w as World; const lines = linesOf(w, t.id); const sent = useRef<Partial<Record<Kept, { n: number; at: number }>>>({}); // what was pressed counts from the press, before the world has answered
  const nOf = (what: Kept, is: number): number => { const s = sent.current[what]; if (s && s.n !== is && v.clock - s.at < 2) return s.n; delete sent.current[what]; return is; };
  const set = (what: Kept, n: number): void => { sent.current[what] = { n, at: v.clock }; give('iron/keep', { town: t.id, what, n }); };
  /* red numbers and nothing being made: why not */ const them = peopleOf(w, t.id).filter((p) => p.aim === 'smith' && p.down === null && !p.by); const food = feeds(stock(w, t.id)) < offers.life.eats(w, t.id) * MEAL; const stuck = them.map((p) => ({ p, why: idle(w, p, food) })); const why = !lines.some((l) => l.has < l.n) ? null : !them.length ? (peopleOf(w, t.id).some((p) => p.aim === 'smith') ? null : words({ key: 'iron/nobody' })) : stuck.every((s) => s.why) ? `${stuck[0].p.name}: ${words({ key: `iron/why-${stuck[0].why}` })}` : null;
  return (
    <section className="ir" aria-label="Tools">
      <h3>Tools</h3><p>{words({ key: lines[0].iron ? 'iron/tools-iron' : 'iron/tools' })}</p>
      <ul>{lines.map((l) => { const n = nOf(l.what, l.n); const name = NAME[l.what]; return (
        <li key={l.what}><Picture pic={icons[`iron/${l.what}`]} scale={2} /><div><b>{name}: <span className={l.has < n ? 'low' : ''}>{l.has} of {n}</span></b>{l.iron && l.stone > 0 && <small>and {l.stone} of stone</small>}</div>
          <button data-do={`less-${l.what}`} aria-disabled={n <= 0} onClick={() => { if (n > 0) set(l.what, n - 1); }} aria-label={`${name}: one less`}>−1</button>
          <button data-do={`more-${l.what}`} aria-disabled={n >= TOP} onClick={() => { if (n < TOP) set(l.what, n + 1); }} aria-label={`${name}: one more`}>+1</button></li>); })}</ul>{why && <p>{why}</p>}
    </section>
  );
}
function Show(o: PanelProps) { const t = townAt(o.v.w, o.picked); return t && storesOf(o.v.w as World, t.id).length ? <Tools key={t.id} {...o} t={t} /> : null; }
const css = `
.ir { display: grid; gap: 6px; border-top: 1px solid #e6dfd0; padding-top: 8px; margin-top: 4px; } .gw .ir h3 { margin: 0; font-size: 16px; line-height: 1.25; } .gw .ir p { font-size: 15px; color: #5f5872; }
.ir ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; } .ir li { display: grid; grid-template-columns: 48px 1fr 50px 50px; gap: 6px; min-height: 48px; align-items: center; } .ir li > div { min-width: 0; } .ir li > canvas { justify-self: center; } .ir .low { color: #b3372f; } .ir small { display: block; font-size: 13px; color: #5f5872; }
.gw .ir button { padding: 0; min-width: 50px; min-height: 48px; text-align: center; } .gw .ir button[aria-disabled=true] { color: #8d869b; background: #f2ecdf; cursor: default; }
`;
export const panels: Panel[] = [{ slot: 'card', Show: Card, css: '' }, { slot: 'town', Show, css }];
