import { BUILDS, builtOf, piecesOf } from '../../building.ts';
import { isGrown, loads, peopleIn } from '../../core.ts';
import { offers } from '../../offers.ts';
import { townAt } from '../../page/towns.ts';
import type { Panel, PanelProps } from '../../page/types.ts';
import type { Person, PersonId, Thing, ThingId, World } from '../../types.ts';
import { lying, roofless, thirsty } from './paint.ts';

const names = (l: readonly Person[]): string => { const n = l.map((p) => p.name); return n.length > 6 ? `${n.slice(0, 5).join(', ')} and ${n.length - 5} more` : n.join(', '); };
const Row = ({ is, children }: { is: string; children: React.ReactNode }) => <div><dt>{is}</dt><dd>{children}</dd></div>;
const bedsOf = (w: Readonly<World>): Record<PersonId, ThingId> => (w.slices.homes as { beds?: Record<PersonId, ThingId> } | undefined)?.beds ?? {};

function House({ w, x }: { w: Readonly<World>; x: Thing }) {
  const here = peopleIn(w, x.land); const asleep = here.filter((p) => lying(p) === x.id); const beds = bedsOf(w); const whose = here.filter((p) => beds[p.id] === x.id);
  return <dl className="gl"><Row is="Beds">{x.beds ?? 0}{x.n.grade === 'rough' ? ', and one more when it is fixed' : ''}</Row>{whose.length > 0 && <Row is="Beds of">{names(whose)}</Row>}{asleep.length > 0 && <Row is="Asleep">{names(asleep)}</Row>}</dl>;
}
function Site({ w, x }: { w: Readonly<World>; x: Thing }) {
  const n = Number(x.n.built ?? 0); const at = peopleIn(w, x.land).filter((p) => { const s = p.plan?.steps[0]; return s?.do === 'act' && s.act.kind === 'homes/build' && s.act.on === x.id; }); const { of } = BUILDS[builtOf(x)]; const all = piecesOf(x); const has = x.holds?.[of] ?? 0;
  return <dl className="gl"><Row is="Built"><span className="gl-bar" aria-hidden="true">{Array.from({ length: all }, (_, i) => <i key={i} className={i < n ? 'on' : i < n + has ? 'wait' : ''} />)}</span><span>{n} of {all}</span></Row><Row is={of === 'wood' ? 'Wood' : 'Sticks'}>{has ? `${has} here` : 'none here'}</Row>{at.length > 0 && <Row is="Building">{names(at)}</Row>}</dl>;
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
const FEW = ['Nobody', 'One', 'Two', 'Three', 'Four'];
/** From its card straight to bed, when it is time for that. */
const go: Panel['go'] = (v, picked) => { const x = v.w.things[picked as ThingId]; return x && v.me && offers.homes.canLie(v.w as World, v.me.id, x.id) ? { to: x.door ?? x.at, say: x.beds || x.kind === 'homes/shelter' ? 'Sleep there' : 'Sleep beside it', give: ['homes/lie', { at: x.id }] } : undefined; };
function Card(o: PanelProps) {
  const w = o.v.w; const p = w.people[o.picked as PersonId]; if (p) return <Rest v={o.v} p={p} />; const x = w.things[o.picked as ThingId];
  if (x && (x.beds || x.kind === 'homes/shelter' || x.kind === 'hands/fire')) return <>{x.beds ? <House w={w} x={x} /> : null}<p className="gl-say">{x.beds ? `${FEW[x.beds] ?? x.beds} can sleep in it.` : x.kind === 'homes/shelter' ? 'Two can sleep in it, dry and warm.' : 'Whoever sleeps beside it at night stays warm, as long as it burns.'}</p></>;
  return x?.kind === 'homes/house' ? <House w={w} x={x} /> : x?.kind === 'homes/site' ? <Site w={w} x={x} /> : x?.kind === 'homes/barrel' ? <Barrel w={w} x={x} /> : null;
}
/** Of a town: beds against people. */
function Town({ v, picked }: PanelProps) {
  const t = townAt(v.w, picked); if (!t) return null; const w = v.w as World; const beds = offers.homes.beds(w, t.id); const n = offers.life.eats(w, t.id); if (!n) return null;
  return <dl className="gl"><Row is="Beds">{beds}, for {n} {n === 1 ? 'person' : 'people'}</Row></dl>;
}
export const panels: Panel[] = [{ slot: 'card', Show: Card, go, css: '.gw-card .gl-say { margin: 0; } .gl-bar i.wait { background: none; box-shadow: inset 0 0 0 1px #a87a1e; }' }, { slot: 'town', Show: Town, css: '' }];
