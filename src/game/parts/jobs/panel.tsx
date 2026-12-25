import { useEffect, useRef, useState } from 'react';
import { feeds, isDark, isGrown, peopleOf, stock, storesOf, thingsOf } from '../../core.ts';
import { BUILDS, builtOf, isDown, perOf } from '../../building.ts';
import type { Panel, PanelProps } from '../../page/types.ts';
import { JOBS, MEAL, type Job, type Person, type PersonId, type Say, type ThingId, type World } from '../../types.ts';
import { townAt } from '../../page/towns.ts';
import { JOB, SKILL } from '../../page/words.ts';
import { offers as others } from '../../offers.ts';
import { muchOf } from './paint.ts';
import { deniedTo, priceOf, siteGrade } from './rules.ts';

const Row = ({ is, rest, children }: { is: string; rest?: 1; children: React.ReactNode }) => <div className={rest && 'gw-rest'}><dt>{is}</dt><dd>{children}</dd></div>;
const big = (t: string): string => t.replace(/^./, (c) => c.toUpperCase());
const a = (t: string): string => (/^[aeiou]/.test(t) ? `an ${t}` : `a ${t}`);
/** What each is for, on the button that sets it. */
const FOR: Record<Job, string> = { forager: 'Picks berries, plants trees', hunter: 'Meat and leather', fisher: 'Fish and boats', builder: 'Good houses and roads', leader: 'Takes many along', smith: 'Makes tools, works a forge' };
/** What comes with a level: up to 4 for whoever is learning, from 5 on for whoever is it, and for a master. */
const GIVES: Record<Job, readonly [learning: string, is: string, master: string]> = {
  forager: ['Faster at berries and planting with each level', 'Much faster at berries and planting', 'Nobody is faster at berries and planting'],
  hunter: ['Hits more often and gets closer to deer with each level', 'Can make a bow. Brings 3 meat from a deer', 'Can make a bow. Brings 4 meat from a deer'],
  fisher: ['Fishes faster with each level', 'Can build a boat', 'Can build a boat and make a big net'],
  builder: ['Builds faster with each level', 'Builds good houses and fixes rough ones', 'Builds good houses, a well, a long house and a stone bridge'],
  leader: ['Takes more people along with each level', 'Can lead a squad', 'Can lead a squad'],
  smith: ['Learns by making tools', 'Can make iron tools at a forge', 'Makes the best iron tools'],
};
/** Is the next morning's food still missing? Without a store nobody can keep any for the others. */
const short = (w: World, p: Person): boolean => { const t = p.stays ?? p.town; return storesOf(w, t).length > 0 && feeds(stock(w, t)) < others.life.eats(w, t) * MEAL; };
const names = (l: readonly string[]): string => (l.length > 4 ? `${l.slice(0, 3).join(', ')} and ${l.length - 3} more` : l.join(', '));
/** The page's own keys step from person to person, so this choice has keys of its own: J, then a number. */
const hasKeys = (): boolean => !matchMedia('(hover: none) and (pointer: coarse)').matches;
/** Why somebody is not at the work that was set for them just now, or null. */
function waits(w: World, p: Person, words: (s: Say) => string): string | null {
  if (p.aim === 'smith') { if (!w.rules.work || p.by || p.trip || p.squad || p.down !== null || isDark(w.t) || /^work\/(tool|stoke)$/.test(p.plan?.why.key ?? '')) return null; const why = others.iron.idle(w, p, short(w, p)); return why && words({ key: `iron/why-${why}` }); }
  const { aim } = p; if (!w.rules.work || p.by || p.trip || !aim || p.squad || !p.plan || p.plan.trade === aim || p.down !== null || isDark(w.t)) return null; const town = p.stays ?? p.town; const some = (kind: string, least = 1): boolean => thingsOf(w, p.land, kind).some((x) => Number(x.n.left ?? 1) >= least && !x.n.down);
  if (aim === 'leader') return 'Nobody is with them yet'; if (aim === 'fisher' && !some('jobs/reach')) return 'Nothing to fish'; if (aim === 'hunter' && !some('jobs/run', 3) && !some('deer/deer')) return 'Nothing to hunt'; if (aim !== 'builder') return short(w, p) ? 'Getting food for the morning first' : null;
  const sites = others.homes.atWork(w, town); if (!sites.length) return 'Nothing to build'; if (short(w, p)) return 'Getting food for the morning first'; const wants = sites.map((x) => BUILDS[builtOf(x)].of); return sites.some((x, i) => isDown(x) || !perOf(BUILDS[builtOf(x)]) || x.holds?.[wants[i]]) ? null : `${wants[0] === 'withies' ? 'Sticks' : big(wants[0])} must be brought first`;
}
/** The profession or what they are to become, every other skill above 1, and the choice. What it costs and why it cannot be is said on each button before it is pressed. */
function Trade({ v, p, give, words }: { v: PanelProps['v']; p: Person; give: PanelProps['give']; words(s: Say): string }) {
  const [open, setOpen] = useState(false); const [said, setSaid] = useState(''); const w = v.w as World; const grown = isGrown(w, p); const may = grown && v.me?.town === p.town && (!p.by || p.id === v.me.id);
  const level = (j: Job): number => others.jobs.level(w, p.id, j); const is = others.jobs.profession(w, p.id); const wish = is ? null : p.aim;
  const ask = (job: Job | null): void => {
    if (job === p.aim) { setOpen(false); return; } if (job && deniedTo(p, job)) return; give('jobs/aim', { who: p.id, job }); setOpen(false);
    setSaid(!job ? `${p.name} has no profession now.` : level(job) >= 5 ? `${p.name} is ${a(JOB[job])} now.` : `${p.name} is learning to be ${a(JOB[job])}, and will be one at level 5.`);
  };
  const onKey = useRef<(k: string) => void>(() => {}); onKey.current = (k) => { if (!may) return; if (k === 'j') setOpen(!open); else if (open && /^[1-9]$/.test(k) && Number(k) <= JOBS.length + 1) ask(JOBS[Number(k) - 1] ?? null); };
  useEffect(() => { const f = (e: KeyboardEvent): void => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) onKey.current(e.key.toLowerCase()); }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, []);
  const box = useRef<HTMLDivElement>(null); useEffect(() => { if (open) box.current?.scrollIntoView({ block: 'nearest' }); }, [open]); // the last row of the card lies over what is below it
  if (!grown) return null; const keys = hasKeys(); const wait = waits(w, p, words); const now = is ?? wish; const rest = JOBS.filter((j) => j !== now && level(j) > 1);
  const gives = now && (now === 'leader' ? `Up to ${others.lead.most(w, p.id)} come along` : GIVES[now][is ? (level(now) === 10 ? 2 : 1) : 0]);
  return <>{!open && <dl className="gl"><Row is="Profession">{is ? `${big(JOB[is])}, level ${level(is)}` : wish ? `Learning to be ${a(JOB[wish])}. ${big(SKILL[wish])} ${level(wish)} of 5` : 'None yet'}</Row>{wait && <Row is="Now">{wait}</Row>}{gives && <Row is="Can do">{gives}</Row>}{rest.length > 0 && <Row is="Skills">{rest.map((j) => `${big(SKILL[j])} ${level(j)}`).join(', ')}</Row>}</dl>}
    {may && <div className="gj" ref={box} data-numbers={open ? '' : undefined}>{said && !open && <p role="status">{said}</p>}{!open ? <button data-do="profession" onClick={() => setOpen(true)}><span>{p.aim ? 'Change profession' : 'Choose profession'}</span>{keys && <kbd>J</kbd>}</button> : <>
      <p>{is ? `${p.name} is ${a(JOB[is])}. One profession each. Another one needs level 5 in it first.` : 'One profession each. They learn by doing the work. At level 5 it becomes their profession, and they can go on to 10.'}</p>
      {[...JOBS, null].map((j, i) => { const no = j && deniedTo(p, j); const price = priceOf(p, j); const on = p.aim === j; const small = [no ? words(no) : on && is ? `Level ${level(is)}` : j ? FOR[j] : 'Does what is needed, up to level 5', price && !no ? price.from > price.to ? `${big(SKILL[price.job])} drops from ${price.from} to ${price.to}` : `Some ${SKILL[price.job]} is lost` : ''].filter(Boolean);
        return <button key={i} data-job={j ?? 'none'} className={no ? 'no' : on ? 'main' : undefined} aria-pressed={on} aria-disabled={!!no} onClick={() => ask(j)}><span>{j ? big(JOB[j]) : 'No profession'}{small.map((t) => <small key={t}>{t}</small>)}</span>{keys && !no && <kbd>{i + 1}</kbd>}</button>; })}<button onClick={() => setOpen(false)}>Not now</button></>}</div>}</>;
}
function Card(o: PanelProps) {
  const w = o.v.w as World; const p = w.people[o.picked as PersonId]; if (p) return <Trade key={p.id} v={o.v} p={p} give={o.give} words={o.words} />; const x = w.things[o.picked as ThingId]; const { me } = o.v; if (!x) return null;
  if (x.kind === 'homes/site') { const house = (x.n.what ?? 'house') === 'house'; if (!house && x.n.what !== 'cart') return null; const [bad, good] = house ? ['with two beds', 'with three beds'] : ['and holds sixteen wood', 'and holds twenty-four wood']; const g = siteGrade(w, x, me ? (w.people[me.id] ?? null) : null); return <dl className="gl">{g && <Row is="Will be">{g === 'rough' ? `rough, ${bad}` : `well built, ${good}`}</Row>}{g === 'rough' && <Row is="Better" rest={1}>with a builder there for a fourth of the work it is well built, {good}</Row>}</dl>; }
  if (x.kind === 'homes/house' && x.n.grade === 'rough') return <dl className="gl"><Row is="Made">roughly, with no builder there. A builder can fix it and needs no wood</Row></dl>;
  if (x.kind === 'jobs/reach') return <dl className="gl"><Row is="Fish">{{ none: 'none. Some come back every morning', few: 'a few', many: 'plenty' }[muchOf(x)]}</Row></dl>;
  if (x.kind === 'jobs/run') return <dl className="gl"><Row is="Animals">{{ none: 'none. Some come back every morning', few: 'a few', many: 'plenty' }[muchOf(x)]}</Row></dl>;
  if (x.kind === 'jobs/boat') return <dl className="gl"><Row is="Takes">two people over, or one and the room of four wood</Row></dl>;
  if (x.kind === 'jobs/net') return <dl className="gl"><Row is="Catch">fish lie beside it every morning</Row></dl>;
  if (x.kind === 'jobs/well') return <dl className="gl"><Row is="Water">as much as anybody needs</Row></dl>;
  if (x.kind === 'jobs/longhouse') return <dl className="gl"><Row is="Beds">{x.beds ?? 0}</Row></dl>; return null;
}
/** Of a town: who has which profession, and at what level. */
function Town({ v, picked }: PanelProps) {
  const w = v.w as World; const t = townAt(w, picked); if (!t) return null; const all = peopleOf(w, t.id); const rows = JOBS.flatMap((j) => { const n = all.filter((p) => others.jobs.is(w, p.id, j)).map((p) => [p.name, others.jobs.level(w, p.id, j)] as const).sort((x, y) => y[1] - x[1]).map(([name, level]) => `${name} ${level}`); return n.length ? [<Row key={j} is={`${big(JOB[j])}${n.length > 1 ? 's' : ''}`}>{names(n)}</Row>] : []; });
  return rows.length ? <dl className="gl">{rows}</dl> : null;
}
export const panels: Panel[] = [{ slot: 'card', Show: Card, css: '.gw-card:has(.gj[data-numbers]) > :is(.gw-row, .gw-below) { display: none; } .gj { display: grid; grid-template-columns: repeat(auto-fit, minmax(148px, 1fr)); gap: 6px; margin-top: 6px; scroll-margin-bottom: 14px; } .gj p, .gj button:last-child, .gj [data-job=none] { grid-column: 1 / -1; } .gj p { margin: 0; font-size: 14px; line-height: 1.3; } .gw .gj button { min-height: 48px; padding: 4px; text-align: center; font-size: 15px; } .gw .gj [data-job] { position: relative; } .gw .gj [data-job] kbd { position: absolute; top: 3px; right: 3px; margin: 0; padding: 2px 4px; } .gj small { display: block; font-size: 13px; line-height: 1.2; }' }, { slot: 'town', Show: Town, css: '' }];
