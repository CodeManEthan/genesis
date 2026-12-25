import { useEffect, useState } from 'react';
import { BUILDS, backOf, builtOf, isDown, isLine, madeOf, perOf, piecesOf, type Built } from '../../building.ts';
import { cellsOf, isGrown, loads, peopleIn } from '../../core.ts';
import { offers } from '../../offers.ts';
import { townAt, townName } from '../../page/towns.ts';
import { small } from '../../page/words.ts';
import type { Panel, PanelProps } from '../../page/types.ts';
import type { Good, Person, PersonId, Thing, ThingId, World } from '../../types.ts';
import { lying, roofless, thirsty } from './paint.ts';
import { gatesOf, treesAt } from './place.ts';

const names = (l: readonly Person[]): string => { const n = l.map((p) => p.name); return n.length > 6 ? `${n.slice(0, 5).join(', ')} and ${n.length - 5} more` : n.join(', '); };
const Row = ({ is, children }: { is: string; children: React.ReactNode }) => <div><dt>{is}</dt><dd>{children}</dd></div>;
const bedsOf = (w: Readonly<World>): Record<PersonId, ThingId> => (w.slices.homes as { beds?: Record<PersonId, ThingId> } | undefined)?.beds ?? {};

function House({ w, x }: { w: Readonly<World>; x: Thing }) {
  const here = peopleIn(w, x.land); const asleep = here.filter((p) => lying(p) === x.id); const beds = bedsOf(w); const whose = here.filter((p) => beds[p.id] === x.id);
  return <dl className="gl"><Row is="Beds">{x.beds ?? 0}{x.n.grade === 'rough' ? ', and one more when it is fixed' : ''}</Row>{whose.length > 0 && <Row is="Beds of">{names(whose)}</Row>}{asleep.length > 0 && <Row is="Asleep">{names(asleep)}</Row>}</dl>;
}
const WHAT: Record<Built, string> = { shelter: 'Little shelter', basket: 'Basket', store: 'Wooden store', barrel: 'Water barrel', sign: 'Town sign', house: 'House', cart: 'Cart', fire: 'Campfire', road: 'Road', stone: 'Stone road', fence: 'Fence', forge: 'Forge' };
const GOOD: Partial<Record<Good, string>> = { wood: 'Wood', withies: 'Sticks', stone: 'Stones' };
const steps = (n: number): string => `${n} ${n === 1 ? 'step' : 'steps'}`;
/** All of a road or a fence, what stands of it and what is only marked: how long it is, how much of it is there, and how many gates it has. */
function whole(w: Readonly<World>, x: Thing): { all: number; done: number; gates: number } {
  const all = new Set<number>(); const done = new Set<number>(); const gates = new Set<number>(); for (const y of offers.homes.lineOf(w as World, x)) { if (isDown(y)) continue; const n = y.kind === 'homes/site' ? Number(y.n.built ?? 0) : Infinity; cellsOf(y).forEach((c, i) => { all.add(c); if (i < n) done.add(c); }); for (const c of gatesOf(y)) gates.add(c); } return { all: all.size, done: done.size, gates: gates.size };
}
const Bar = ({ all, n, has = 0 }: { all: number; n: number; has?: number }) => <span className="gl-bar" aria-hidden="true">{Array.from({ length: all }, (_, i) => <i key={i} className={i < n ? 'on' : i < n + has ? 'wait' : ''} />)}</span>;
/** Whatever is marked: what it is to be, how far it is, and what is missing for it. */
function Site({ w, x }: { w: Readonly<World>; x: Thing }) {
  const n = Number(x.n.built ?? 0); const what = builtOf(x); const all = piecesOf(x); const at = peopleIn(w, x.land).filter((p) => { const s = p.plan?.steps[0]; return s?.do === 'act' && s.act.kind === 'homes/build' && s.act.on === x.id; }); const b = BUILDS[what]; const { of } = b; const who = at.length > 0 && <Row is={isDown(x) ? 'At it' : 'Building'}>{names(at)}</Row>;
  if (isDown(x)) { const back = Object.entries(backOf(what, all, Number(x.n.before ?? 0)))[0]; return <><p className="gl-say">Taking it down</p><dl className="gl"><Row is={WHAT[what]}><Bar all={all} n={n} /><span>{n} of {isLine(x) ? steps(all) : all} out</span></Row>{back && <Row is="Comes back">{back[1]} {GOOD[back[0] as Good]?.toLowerCase() ?? back[0]}</Row>}{who}</dl></>; }
  const per = perOf(b); const has = x.holds?.[of] ?? 0; const more = Math.max(0, (all - n) * per - has); const line = isLine(x) ? whole(w, x) : null; const trees = what === 'road' ? cellsOf(x).slice(n).reduce((k, c) => k + treesAt(w as World, x.land, c).length, 0) : 0;
  return <dl className="gl"><Row is={WHAT[what]}><Bar all={all} n={n} has={per ? Math.floor(has / per) : 0} /><span>{n} of {line ? steps(all) : all}</span></Row>{per > 0 && <Row is={GOOD[of] ?? of}>{has ? `${has} here` : 'none here'}{more > 0 ? `, ${more} more needed` : ''}</Row>}{!per && <Row is="Needs">nothing but work</Row>}{trees > 0 && <Row is="Trees">{trees} to cut first</Row>}{line && line.all > all && <Row is="All of it">{line.done} of {steps(line.all)}</Row>}{gatesOf(x).length > 0 && <Row is="Gate">comes here</Row>}{Number(x.n.first ?? 0) > 0 && <Row is="Order">put first</Row>}{who}</dl>;
}
/** A road or a fence that is there. */
function Line({ w, x }: { w: Readonly<World>; x: Thing }) {
  const { all, done, gates } = whole(w, x); const here = gatesOf(x).length; const what = madeOf(x)!; const long = <Row is={WHAT[what]}>{done < all ? `${done} of ${steps(all)}` : `${steps(all)} long`}</Row>;
  if (what !== 'fence') return <><dl className="gl">{long}</dl><p className="gl-say">{what === 'stone' ? 'Nothing is quicker to walk on, with a cart as well.' : 'Quicker to walk on than grass. Stones make it quicker still.'}</p></>;
  return <><dl className="gl">{long}{gates > 0 && <Row is={here ? 'Gate' : 'Gates'}>{here ? (gates > here ? `here, ${gates} in all` : 'here') : gates}</Row>}</dl><p className="gl-say">{gates ? 'Animals do not get through. People use the gate.' : 'Nobody gets through, neither people nor animals.'}</p></>;
}
function Barrel({ w, x }: { w: Readonly<World>; x: Thing }) {
  const n = loads(x.holds ?? {}); const all = x.town ? offers.life.eats(w as World, x.town) : 0;
  return <dl className="gl"><Row is="Water">{n ? `${n} ${n === 1 ? 'load' : 'loads'}` : 'empty'}</Row>{all > 0 && <Row is="At dusk">everybody drinks one, {all} in all. Whoever gets none wakes up tired</Row>}</dl>;
}
/** Of somebody: how they have slept, and whether there is a bed for them. */
function Rest({ v, p }: { v: PanelProps['v']; p: Person }) {
  const w = v.w; const at = lying(p); const bare = roofless(w, peopleIn(w, p.land)).has(p.id); const s = at !== undefined ? (!at ? 'asleep outside' : w.things[at]?.beds ? 'asleep in a house' : w.things[at]?.kind === 'homes/shelter' ? 'asleep in a shelter' : 'asleep by a fire') : p.worn ? 'tired. Works slower until they sleep in a bed or by a fire' : '';
  const parched = thirsty(w, p); return s || bare || parched ? <dl className="gl">{s && <Row is="Sleep">{s}</Row>}{parched && <Row is="Water">none last evening</Row>}{bare && <Row is="Bed">none in {isGrown(w, p) ? 'any house' : 'a house yet'}</Row>}</dl> : null;
}
const FEW_TOWNS = 2; // so many stand on the card at once; more of them come behind one button
/** Another town for somebody: a button for each that has a sign. Why it cannot be, and that nobody stays behind, is on it before it is pressed. */
function Moves({ w, p, give, words }: Pick<PanelProps, 'give' | 'words'> & { w: World; p: Person }) {
  const [open, setOpen] = useState(false); const [to, setTo] = useState(''); useEffect(() => { setOpen(false); setTo(''); }, [p.id]); const l = offers.homes.movesOf(w, p.id); const now = townName(w.towns[p.town]).replace(/^The/, 'the');
  const said = to && to === p.town ? <p className="gl-say" role="status">{p.name} lives in {now} now.</p> : null; if (!l.length) return said;
  return <>{said}<div className="gm">{l.length > FEW_TOWNS && !open ? <button data-do="homes/moves" onClick={() => setOpen(true)}><span>Move to ...</span></button> : l.map(({ town, say, whyNot }) => <button key={town} data-do="homes/move" data-what={town} className={whyNot ? 'no' : undefined} aria-disabled={!!whyNot} onClick={() => { if (whyNot) return; give('homes/move', { who: p.id, town }); setTo(town); setOpen(false); }}><span>{words(say)}{(whyNot || small(say)) && <small>{whyNot ? words(whyNot) : small(say)}</small>}</span></button>)}</div></>;
}
const FEW = ['Nobody', 'One', 'Two', 'Three', 'Four'];
/** From its card straight to bed, when it is time for that. */
const go: Panel['go'] = (v, picked) => { const x = v.w.things[picked as ThingId]; return x && v.me && offers.homes.canLie(v.w as World, v.me.id, x.id) ? { to: x.door ?? x.at, say: x.beds || x.kind === 'homes/shelter' ? 'Sleep there' : 'Sleep beside it', give: ['homes/lie', { at: x.id }] } : undefined; };
function Card(o: PanelProps) {
  const w = o.v.w; const p = w.people[o.picked as PersonId]; if (p) return <><Rest v={o.v} p={p} /><Moves w={w as World} p={p} give={o.give} words={o.words} /></>; const x = w.things[o.picked as ThingId]; if (!x) return null; const down = madeOf(x) || x.kind === 'homes/site' ? offers.homes.downOf(w as World, x) : undefined; return down ? <Site w={w} x={down} /> : <Whole w={w} x={x} />;
}
function Whole({ w, x }: { w: Readonly<World>; x: Thing }) {
  if (x.beds || x.kind === 'homes/shelter' || x.kind === 'hands/fire') return <>{x.beds ? <House w={w} x={x} /> : null}<p className="gl-say">{x.beds ? `${FEW[x.beds] ?? x.beds} can sleep in it.` : x.kind === 'homes/shelter' ? 'Two can sleep in it, dry and warm.' : 'Whoever sleeps beside it at night stays warm, as long as it burns.'}</p></>;
  return x.kind === 'homes/house' ? <House w={w} x={x} /> : x.kind === 'homes/site' ? <Site w={w} x={x} /> : x.kind === 'homes/barrel' ? <Barrel w={w} x={x} /> : x.kind === 'homes/road' || x.kind === 'homes/fence' ? <Line w={w} x={x} /> : null;
}
/** Of a town: beds against people. */
function Town({ v, picked }: PanelProps) {
  const t = townAt(v.w, picked); if (!t) return null; const w = v.w as World; const beds = offers.homes.beds(w, t.id); const n = offers.life.eats(w, t.id); if (!n) return null;
  return <dl className="gl"><Row is="Beds">{beds}, for {n} {n === 1 ? 'person' : 'people'}</Row></dl>;
}
export const panels: Panel[] = [{ slot: 'card', Show: Card, go, css: '.gm { display: grid; gap: 6px; margin-top: 6px; } .gw .gm button { min-height: 48px; padding: 4px 10px; text-align: center; font-size: 15px; } .gw-card .gl-say { margin: 0; } .gl-bar i.wait { background: none; box-shadow: inset 0 0 0 1px #a87a1e; }' }, { slot: 'town', Show: Town, css: '' }];
