/* What is in something, how full it is, and what is left of a tool: the same few rows on the card of a person, a basket, a store and a cart. */
import type { ReactNode } from 'react';
import { borne, filled } from '../core.ts';
import { SIZE, type Goods, type Made, type Offer, type Rank, type Thing, type Tool, type World } from '../types.ts';
import type { PanelProps } from './types.ts';
import { saidOf } from './towns.ts';
import { holdings, plain } from './words.ts';

export const Row = ({ is, children }: { is: string; children: ReactNode }) => <div><dt>{is}</dt><dd>{children}</dd></div>;
/** 'Room for 3 wood or 12 sticks': what still fits, in what is carried most. */
export function roomWords(free: number, forge = false): string {
  if (forge) { const n = Math.floor(free); return n < 1 ? 'Full' : `Room for ${n < SIZE.iron ? '' : `${Math.floor(n / SIZE.iron)} iron or `}${n} wood`; }
  const wood = Math.floor(free), sticks = Math.floor(free / SIZE.withies); return sticks <= 0 ? 'Full' : wood < 1 ? `Room for ${sticks} ${sticks === 1 ? 'stick' : 'sticks'}` : `Room for ${wood} wood or ${sticks} sticks`;
}
/** How full, as a line that fills up, and in words. */
export const Full = ({ has, room, forge }: { has: number; room: number; forge?: boolean }) => { const k = room > 0 ? Math.min(1, has / room) : 1; return <><span className={`gl-fill${room - has < SIZE.withies ? ' full' : ''}`} aria-hidden="true"><i style={{ width: `${Math.round(k * 100)}%` }} /></span><span>{roomWords(room - has, forge)}</span></>; };
export const Holding = ({ is, of, room }: { is: string; of: Goods; room: number }) => <><Row is={is}>{holdings(of) || 'nothing'}</Row>{room > 0 && <Row is="How full"><Full has={borne(of)} room={room} /></Row>}</>;

const USES: Partial<Record<Tool, readonly [one: string, more: string]>> = { axe: ['tree', 'trees'], spear: ['hunt', 'hunts'], pickaxe: ['load', 'loads'], mallet: ['piece', 'pieces'], rod: ['catch', 'catches'] };
/** 'Stone axe: 7 trees left'. */
export function toolLine(what: Tool, made: { level: Rank; left: number } | null): string {
  const u = USES[what]; const name = `${u && made ? (what === 'rod' ? '' : made.level > 1 ? 'Iron ' : 'Stone ') : ''}${plain(what)}`.replace(/^./, (c) => c.toUpperCase()); return u && made ? `${name}: ${made.left} ${made.left === 1 ? u[0] : u[1]} left` : name;
}
/** What lies in a basket, a store or a cart: the goods, how full it is, and each tool, with a button for whoever stands beside it. */
export function Inside({ v, x, offers, give, words }: { x: Thing } & Pick<PanelProps, 'v' | 'offers' | 'give' | 'words'>) {
  const take = (i: number): Offer | undefined => offers.find((o) => o.give?.k === 'hands/tool-take' && (o.give.d as { at?: unknown }).at === x.id && (o.give.d as { i?: unknown }).i === i);
  return <><dl className="gl"><Row is="In it">{holdings(saidOf(v.w as World, x.town, x.holds)) || (x.tools?.length ? 'only tools' : 'nothing yet')}</Row>{x.room !== undefined && <Row is="How full"><Full has={filled(x)} room={x.room} forge={x.kind === 'homes/forge'} /></Row>}</dl>
    {!!x.tools?.length && <ul className="gl-tools">{x.tools.map((m: Made, i) => { const o = take(i); return <li key={i}><span>{toolLine(m.what, m)}</span>{o && <button data-do="hands/tool-take" className={o.whyNot ? 'no' : 'quiet'} aria-disabled={!!o.whyNot} onClick={() => { if (!o.whyNot) give(o.give!.k, o.give!.d); }}>{o.whyNot ? words(o.whyNot) : 'Take'}</button>}</li>; })}</ul>}</>;
}
export const INSIDE_CSS = `
.gl-fill { display: inline-block; width: 74px; height: 10px; align-self: center; background: #d8cfc0; } .gl-fill i { display: block; height: 100%; background: #2f7f68; } .gl-fill.full i { background: #c9862a; }
.gl-tools { list-style: none; margin: 4px 0 0; padding: 0; display: grid; gap: 4px; } .gl-tools li { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 30px; } .gw .gl-tools button { min-width: 74px; text-align: center; background: #efe6d6; } .gw .gl-tools button.no { background: #e6dfd0; }
`;
