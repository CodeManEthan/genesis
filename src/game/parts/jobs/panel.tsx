import { useState } from 'react';
import { isGrown, peopleOf } from '../../core.ts';
import { offers } from '../../offers.ts';
import type { Panel, PanelProps } from '../../page/types.ts';
import { JOBS, type Job, type Person, type PersonId, type ThingId, type TownId, type World } from '../../types.ts';
import { best, muchOf, standing } from './paint.ts';

const Row = ({ is, children }: { is: string; children: React.ReactNode }) => <div><dt>{is}</dt><dd>{children}</dd></div>;
const LEARNS: Record<Job, string> = { forager: 'learning to forage', hunter: 'learning to hunt', fisher: 'learning to fish', builder: 'learning to build' };
/** What they can make that others cannot. */
const CAN: Record<Job, readonly [good: string, master: string]> = {
  forager: ['quicker at berries than most', 'the waking draught, which gets somebody up who cannot walk'], hunter: ['quicker at game than most', 'a bow'],
  fisher: ['quicker at fish than most', 'a boat, and the great net'], builder: ['sound houses, and making rough ones sound', 'a well, a long house and a stone bridge'],
};
const names = (l: readonly Person[]): string => (l.length > 4 ? `${l.slice(0, 3).map((p) => p.name).join(', ')} and ${l.length - 3} more` : l.map((p) => p.name).join(', '));

function Trade({ v, p, give }: { v: PanelProps['v']; p: Person; give: PanelProps['give'] }) {
  const [open, setOpen] = useState(false); const w = v.w as World; if (!isGrown(w, p)) return null; const { is, learns } = standing(w, p); const b = best(p); const asked = p.aim;
  return <><dl className="gl"><Row is="Work">{is === 'beginner' ? (learns ? `a beginner, ${LEARNS[learns]}` : 'a beginner at everything') : `a ${is}${learns ? `, ${LEARNS[learns]}` : ''}`}</Row>{b && <Row is="Makes">{CAN[b.job][b.level - 1]}</Row>}</dl>
    {!!w.rules.work && <div className="gj">{!open ? <button className="quiet" onClick={() => setOpen(true)}>Ask {p.name} to take something up</button> : <>
      <p>It takes some days at it to get good, and half as long beside somebody who is. What they know already fades a little.</p>
      {JOBS.map((j) => <button key={j} className={asked === j ? 'main' : 'quiet'} aria-pressed={asked === j} onClick={() => { give('jobs/aim', { who: p.id, job: j }); setOpen(false); }}>{j.replace(/^./, (c) => c.toUpperCase())}</button>)}
      <button className="quiet" onClick={() => { give('jobs/aim', { who: p.id, job: null }); setOpen(false); }}>As they like</button></>}</div>}</>;
}
function Card(o: PanelProps) {
  const w = o.v.w as World; const p = w.people[o.picked as PersonId]; if (p) return <Trade key={p.id} v={o.v} p={p} give={o.give} />; const x = w.things[o.picked as ThingId]; const { me } = o.v; if (!x) return null;
  if (x.kind === 'homes/site') { const g = me && offers.jobs.makes(w, me.id, 'homes/build'); return <dl className="gl">{g && <Row is="As it goes">{g === 'rough' ? 'it turns out rough, with beds for two. With somebody good at building there for a fourth of the work it is sound, with beds for three' : 'it turns out sound, with beds for three'}</Row>}</dl>; }
  if (x.kind === 'homes/house' && x.n.grade === 'rough') return <dl className="gl"><Row is="Made">roughly, by somebody new to it. A good builder can make it sound with no more wood</Row></dl>;
  if (x.kind === 'jobs/reach') return <dl className="gl"><Row is="Fish">{{ none: 'none. Some come back every morning', few: 'a few', many: 'plenty' }[muchOf(x)]}</Row></dl>;
  if (x.kind === 'jobs/run') return <dl className="gl"><Row is="Game">{{ none: 'none. Some comes back every morning', few: 'a little', many: 'plenty' }[muchOf(x)]}</Row></dl>;
  if (x.kind === 'jobs/boat') return <dl className="gl"><Row is="Takes">two people over, or one and four loads</Row></dl>;
  if (x.kind === 'jobs/net') return <dl className="gl"><Row is="Catch">lies beside it every morning</Row></dl>;
  if (x.kind === 'jobs/well') return <dl className="gl"><Row is="Water">as much as is wanted, for anybody</Row></dl>;
  if (x.kind === 'jobs/longhouse') return <dl className="gl"><Row is="Beds">{x.beds ?? 0}</Row></dl>; return null;
}
/** Of a town: who is good at what. */
function Town({ v, picked }: PanelProps) {
  const w = v.w as World; const t = w.towns[picked as TownId] ?? Object.values(w.towns).find((q) => q.store === picked); if (!t) return null; const all = peopleOf(w, t.id).flatMap((p) => { const b = best(p); return b ? [{ p, ...b }] : []; }); if (!all.length) return null;
  return <dl className="gl">{([2, 1] as const).map((level) => { const l = JOBS.flatMap((j) => { const n = all.filter((x) => x.level === level && x.job === j).map((x) => x.p); return n.length ? [`${j}${n.length > 1 ? 's' : ''}: ${names(n)}`] : []; }); return l.length ? <Row key={level} is={level === 2 ? 'Masters' : 'Good'}>{l.join('. ')}</Row> : null; })}</dl>;
}
export const panels: Panel[] = [{ slot: 'card', Show: Card, css: '.gj { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 6px; } .gj p, .gj button:last-child, .gj button:first-child:last-child { grid-column: 1 / -1; font-size: 14px; } .gw .gj button { text-align: center; }' }, { slot: 'town', Show: Town, css: '' }];
