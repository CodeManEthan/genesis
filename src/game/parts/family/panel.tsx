import type { Panel, PanelProps } from '../../page/types.ts';
import { apart2, isGrown, openAt, peopleOf, placeOf, reach, sideOf } from '../../core.ts';
import { WIDE, type Person, type PersonId, type ThingId, type World } from '../../types.ts';
import { SKILL } from '../../page/words.ts';
import { townAt } from '../../page/towns.ts';
import { called, childrenOf, guideOf, isSmall, lonerOf, parentsOf, partnerOf, wantsFood } from './rules.ts';

const Row = ({ is, children }: { is: string; children: React.ReactNode }) => <div><dt>{is}</dt><dd>{children}</dd></div>;
const names = (w: World, l: readonly PersonId[]): string => l.map((i) => w.people[i]?.name).filter(Boolean).join(' and ');
/** Of whoever can be found: their trade and what they want. Of somebody of the tribe: partner, parents, children. Of a child: whom it goes along with. */
function Card({ v, picked, give, words }: PanelProps) {
  const w = v.w as World; const x = w.things[picked as ThingId]; if (x?.kind === 'family/loner') { const l = lonerOf(x); return <dl className="gl"><Row is="Is">alone, and good at {SKILL[l.trade]}</Row><Row is="Wants">{l.asked ? `${l.wants} ${called(l)}, then comes along` : 'ask them'}</Row>{l.asked && <Row is="How">{words({ key: `family/how-${l.trade}` })}</Row>}</dl>; }
  const p = w.people[picked as PersonId]; if (!p) return null; const pair = partnerOf(w, p.id); const of = names(w, parentsOf(w, p.id)); const young = names(w, childrenOf(w, p.id)); const tiny = isSmall(w, p); const child = !isGrown(w, p) && !tiny; const guide = child ? guideOf(w, p) : null; const mine = v.me && (v.me.stays ?? v.me.town) === p.town;
  if (!pair && !of && !young && !child && !tiny) return null; const others: Person[] = child && mine ? peopleOf(w, p.town).filter((q) => isGrown(w, q) && q.id !== guide).slice(0, 6) : [];
  return <><dl className="gl">{tiny && <Row is="Age">very small, stays at home</Row>}{pair && <Row is="Couple">with {w.people[pair]?.name}</Row>}{young && <Row is="Children">{young}</Row>}{of && <Row is="Parents">{of}</Row>}{guide && <Row is="Goes with">{w.people[guide]?.name}</Row>}</dl>
    {others.length > 0 && <div className="gw-row gw-rest">{others.map((q) => <button key={q.id} className="quiet" data-do="family/with" onClick={() => give('family/with', { child: p.id, who: q.id })}>Go with {q.name}</button>)}</div>}</>;
}
const go: Panel['go'] = (v, picked) => { const w = v.w as World; const x = w.things[picked as ThingId]; if (x?.kind !== 'family/loner') return undefined; const c = v.me && placeOf(w, v.me); /* beside them, or one would stand in front of the other */ let to = x.at; let best = Infinity; for (let dv = -1; dv <= 1; dv++) for (const du of [-3, -2, 2, 3]) { const q = x.at + dv * WIDE + du; const d = c === null ? 9 : apart2(c, q); if (d < best && openAt(w, x.land, q) && reach(w, x.land, x.at, q) && sideOf(w, x.land, q) === sideOf(w, x.land, x.at)) { best = d; to = q; } } return c === to ? null : { to, say: `Go to ${String(x.n.name)}` }; };
/** Of a camp or a town: a bed is free, and only food is missing for a child. */
function Room({ v, picked, words }: PanelProps) { const w = v.w as World; const t = townAt(w, picked); return t && wantsFood(w, t.id) ? <p className="gl-say">{words({ key: 'family/needs-food' })}</p> : null; }
export const panels: Panel[] = [{ slot: 'card', Show: Card, go, css: '' }, { slot: 'town', Show: Room, css: '' }];
