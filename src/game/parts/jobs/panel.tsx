import { useEffect, useRef, useState } from 'react';
import { feeds, isDark, isGrown, peopleOf, stock, storesOf, thingsOf } from '../../core.ts';
import { BUILDS, builtOf, isDown, perOf } from '../../building.ts';
import type { Panel, PanelProps } from '../../page/types.ts';
import { JOBS, MEAL, type Job, type Person, type PersonId, type ThingId, type World } from '../../types.ts';
import { townAt } from '../../page/towns.ts';
import { JOB } from '../../page/words.ts';
import { offers as others } from '../../offers.ts';
import { best, muchOf, standing } from './paint.ts';
import { siteGrade } from './rules.ts';

const Row = ({ is, rest, children }: { is: string; rest?: 1; children: React.ReactNode }) => <div className={rest && 'gw-rest'}><dt>{is}</dt><dd>{children}</dd></div>;
const LEARNS: Record<Job, string> = { forager: 'learning to farm', hunter: 'learning to hunt', fisher: 'learning to fish', builder: 'learning to build' };
/** What they can make that others cannot. */
const CAN: Record<Job, readonly [good: string, master: string]> = {
  forager: ['faster at berries than most', 'medicine, which gets somebody up who cannot walk'], hunter: ['faster at hunting than most', 'a bow'],
  fisher: ['faster at fishing than most', 'a boat and a big net'], builder: ['good houses, and fixes rough ones', 'a well, a long house and a stone bridge'],
};
/** Is the next morning's food still missing? Without a store nobody can keep any for the others. */
const short = (w: World, p: Person): boolean => { const t = p.stays ?? p.town; return storesOf(w, t).length > 0 && feeds(stock(w, t)) < others.life.eats(w, t) * MEAL; };
const names = (l: readonly Person[]): string => (l.length > 4 ? `${l.slice(0, 3).map((p) => p.name).join(', ')} and ${l.length - 3} more` : l.map((p) => p.name).join(', '));

/** The page's own keys step from person to person, so this choice has keys of its own: J, then a number. */
const hasKeys = (): boolean => !matchMedia('(hover: none) and (pointer: coarse)').matches;
/** Why somebody who was asked to build is not at it just now, or null. */
function waits(w: World, p: Person): string | null {
  if (!w.rules.work || p.by || p.aim !== 'builder' || !others.jobs.asked(w, p.id) || p.plan?.trade === 'builder' || isDark(w.t)) return null; const town = p.stays ?? p.town; const sites = others.homes.atWork(w, town);
  if (!sites.length) return 'nothing is begun that needs a builder'; if (short(w, p)) return 'gets food for the morning first'; const wants = sites.map((x) => BUILDS[builtOf(x)].of); return sites.some((x, i) => isDown(x) || !perOf(BUILDS[builtOf(x)]) || x.holds?.[wants[i]]) ? null : `${wants[0] === 'withies' ? 'sticks' : wants[0]} must be brought first`;
}
function Trade({ v, p, give }: { v: PanelProps['v']; p: Person; give: PanelProps['give'] }) {
  const [open, setOpen] = useState(false); const [said, setSaid] = useState(''); const w = v.w as World; const grown = isGrown(w, p); const may = grown && p.down === null && p !== v.me && !!w.rules.work && v.me?.town === p.town && (!p.by || p.id === v.me.id); const ask = (job: Job | null): void => { give('jobs/aim', { who: p.id, job }); setOpen(false); setSaid(job ? (short(w, p) ? `${p.name} says yes, and gets food first.` : `${p.name} says yes, and begins as soon as there is such work.`) : `${p.name} does as they like.`); };
  const onKey = useRef<(k: string) => void>(() => {}); onKey.current = (k) => { if (!may) return; if (k === 'j') setOpen(!open); else if (open && k >= '1' && k <= '5') ask(JOBS[Number(k) - 1] ?? null); };
  useEffect(() => { const f = (e: KeyboardEvent): void => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) onKey.current(e.key.toLowerCase()); }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, []);
  const box = useRef<HTMLDivElement>(null); useEffect(() => { if (open) box.current?.scrollIntoView({ block: 'nearest' }); }, [open]); // the last row of the card lies over what is below it
  if (!grown) return null; const { is, learns } = standing(w, p); const b = best(p); const keys = hasKeys(); const wait = waits(w, p);
  return <>{!open && <dl className="gl"><Row is="Work">{is === 'beginner' ? (learns ? `a beginner, ${LEARNS[learns]}` : 'a beginner at everything') : `a ${is}${learns ? `, ${LEARNS[learns]}` : ''}`}</Row>{wait && <Row is="Building">{wait}</Row>}{b && <Row is="Can do" rest={1}>{CAN[b.job][b.level - 1]}</Row>}</dl>}
    {may && <div className="gj" ref={box} data-numbers={open ? '' : undefined}>{said && !open && <p role="status">{said}</p>}{!open ? <button onClick={() => setOpen(true)}><span>Give {p.name} a job</span>{keys && <kbd>J</kbd>}</button> : <>
      <p>Somebody new gets good after some days, and twice as fast beside somebody good. They forget a little of what they do best now.</p>
      {[...JOBS, null].map((j, i) => <button key={i} className={p.aim === j ? 'main' : undefined} aria-pressed={p.aim === j} onClick={() => ask(j)}><span>{j ? JOB[j].replace(/^./, (c) => c.toUpperCase()) : 'As they like'}</span>{keys && <kbd>{i + 1}</kbd>}</button>)}<button onClick={() => setOpen(false)}>Not now</button></>}</div>}</>;
}
function Card(o: PanelProps) {
  const w = o.v.w as World; const p = w.people[o.picked as PersonId]; if (p) return <Trade key={p.id} v={o.v} p={p} give={o.give} />; const x = w.things[o.picked as ThingId]; const { me } = o.v; if (!x) return null;
  if (x.kind === 'homes/site') { const house = (x.n.what ?? 'house') === 'house'; if (!house && x.n.what !== 'cart') return null; const [bad, good] = house ? ['with two beds', 'with three beds'] : ['and holds sixteen wood', 'and holds twenty-four wood']; const g = siteGrade(w, x, me ? (w.people[me.id] ?? null) : null); return <dl className="gl">{g && <Row is="Will be">{g === 'rough' ? `rough, ${bad}` : `well built, ${good}`}</Row>}{g === 'rough' && <Row is="Better" rest={1}>with a good builder there for a fourth of the work it is well built, {good}</Row>}</dl>; }
  if (x.kind === 'homes/house' && x.n.grade === 'rough') return <dl className="gl"><Row is="Made">roughly, by somebody new to it. A good builder can fix it and needs no wood</Row></dl>;
  if (x.kind === 'jobs/reach') return <dl className="gl"><Row is="Fish">{{ none: 'none. Some come back every morning', few: 'a few', many: 'plenty' }[muchOf(x)]}</Row></dl>;
  if (x.kind === 'jobs/run') return <dl className="gl"><Row is="Animals">{{ none: 'none. Some come back every morning', few: 'a few', many: 'plenty' }[muchOf(x)]}</Row></dl>;
  if (x.kind === 'jobs/boat') return <dl className="gl"><Row is="Takes">two people over, or one and the room of four wood</Row></dl>;
  if (x.kind === 'jobs/net') return <dl className="gl"><Row is="Catch">fish lie beside it every morning</Row></dl>;
  if (x.kind === 'jobs/well') return <dl className="gl"><Row is="Water">as much as anybody needs</Row></dl>;
  if (x.kind === 'jobs/longhouse') return <dl className="gl"><Row is="Beds">{x.beds ?? 0}</Row></dl>; return null;
}
/** Of a town: who is good at what. */
function Town({ v, picked }: PanelProps) {
  const w = v.w as World; const t = townAt(w, picked); if (!t) return null; const all = peopleOf(w, t.id).flatMap((p) => { const b = best(p); return b ? [{ p, ...b }] : []; }); if (!all.length) return null;
  return <dl className="gl">{([2, 1] as const).map((level) => { const l = JOBS.flatMap((j) => { const n = all.filter((x) => x.level === level && x.job === j).map((x) => x.p); return n.length ? [`${JOB[j]}${n.length > 1 ? 's' : ''}: ${names(n)}`] : []; }); return l.length ? <Row key={level} is={level === 2 ? 'Masters' : 'Good'}>{l.join('. ')}</Row> : null; })}</dl>;
}
export const panels: Panel[] = [{ slot: 'card', Show: Card, css: '.gj { display: grid; grid-template-columns: repeat(auto-fit, minmax(104px, 1fr)); gap: 6px; margin-top: 6px; scroll-margin-bottom: 78px; } .gj p, .gj button:only-of-type { grid-column: 1 / -1; } .gj p { margin: 0; font-size: 14px; line-height: 1.3; } .gw .gj button { min-height: 48px; padding: 4px 6px; text-align: center; font-size: 15px; }' }, { slot: 'town', Show: Town, css: '' }];
