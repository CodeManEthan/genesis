import { useLayoutEffect, useRef, useState } from 'react';
import { isGrown, peopleOf, storesOf } from '../../core.ts';
import { offers } from '../../offers.ts';
import { cardPic, lookOf } from '../../page/crowd.ts';
import { goodPic } from '../../page/icon.ts';
import { Full, Inside, Row } from '../../page/Inside.tsx';
import { goldIn, townAt, townName } from '../../page/towns.ts';
import type { Panel, PanelProps, Pic } from '../../page/types.ts';
import { holdings } from '../../page/words.ts';
import { ROOM, SIZE, type Person, type Thing, type ThingId, type Town, type TownId, type World } from '../../types.ts';
import { TOOL_PICS, icons } from './icons.ts';
import { MOST, PRICE, WARES, isGood, type Ware } from './price.ts';

const { trade } = offers; const GOLD_STEP = 10; const FACES = 9; // people at once under "Who goes"
const NAME: Record<Ware, string> = { wood: 'Wood', stone: 'Stone', food: 'Berries', fish: 'Fish', peat: 'Peat', roast: 'Cooked meat', hide: 'Leather', oil: 'Oil', iron: 'Iron', spear: 'Iron spear', rod: 'Fishing pole', axe: 'Iron axe', pickaxe: 'Iron pickaxe', mallet: 'Iron hammer' };
const picOf = (x: Ware): Pic => (isGood(x) ? goodPic(x) : TOOL_PICS[x as keyof typeof TOOL_PICS]);
const stepOf = (x: Ware): number => (isGood(x) ? 5 : 1);
const low = (t: string): string => t.replace(/^./, (c) => c.toLowerCase()); const list = (l: readonly Ware[]): string => l.map((x) => low(NAME[x])).join(', ');
/** How much of it lies in some places: a good, or tools of iron; every fishing pole is of iron. */
const amount = (l: readonly Thing[], x: Ware): number => l.reduce((n, s) => n + (isGood(x) ? s.holds?.[x] ?? 0 : (s.tools ?? []).filter((m) => m.what === x && (x === 'rod' || m.level > 1)).length), 0);
const Gold = ({ n, Picture }: { n: number; Picture: PanelProps['Picture'] }) => <span className="tg" data-gold={n}><Picture pic={goodPic('gold')} scale={2} /><b>{n}</b><span> gold</span></span>;

/** What was pressed counts from the press, before the world has answered. */
function usePressed(clock: number) {
  const sent = useRef<Record<string, { n: number; at: number }>>({});
  return { of: (k: string, is: number): number => { const s = sent.current[k]; if (s && s.n !== is && clock - s.at < 2) return s.n; delete sent.current[k]; return is; }, set: (k: string, n: number): void => { sent.current[k] = { n, at: clock }; } };
}
/** A number with less and more. Each button says what comes of it before it is pressed; `says` is the whole line for whoever cannot see it. */
function Less({ is, to, no, id, what, small, says, press }: { is: '−' | '+'; to: number; no: boolean; id: string; what?: string; small: string; says: string; press(n: number): void }) {
  return <button className="by" data-do={id} data-what={what} aria-disabled={no} aria-label={says} onClick={() => { if (!no) press(to); }}><b>{is}</b><small>{small}</small></button>;
}

/** Above all else on the card of a town: that food is short, and once it is joined the way to its trade. */
function Top({ v, picked, words, open, Picture }: PanelProps) {
  const w = v.w as World; const t = townAt(w, picked); if (!t) return null; const short = trade.short(w, t.id); const joined = trade.joined(w, t.id).length > 0; const says = joined ? trade.says(w, t.id) : null; const little = joined ? trade.little(w, t.id) : null; if (!short && !joined) return null;
  return <div className="tt">{short && <p className="tt-short">{words(short)}</p>}{little && <p className="tt-short">{words(little)}</p>}{joined && <button data-do="trade/open" onClick={() => open('trade')}><Picture pic={icons['trade/open']} scale={2} /><span>Trade{says && <small>{words(says)}</small>}</span></button>}</div>;
}

/** The page of a town's trade: what is going on, and the three things that can be chosen. */
function Page(o: PanelProps) { const t = townAt(o.v.w, o.picked); return t && trade.joined(o.v.w as World, t.id).length ? <All key={t.id} {...o} t={t} /> : <p className="gw-none">No road joins this town to another one any more.</p>; }
const PARTS = [['roads', 'Roads'], ['wares', 'Sell and buy'], ['who', 'Who goes']] as const;
/** Which of the three an answer to the line on top is found in. */
const MEANS: Record<string, (typeof PARTS)[number][0]> = { 'trade/nobody': 'who', 'trade/nothing': 'wares', 'trade/no-gold': 'wares', 'trade/no-room': 'wares', 'trade/enough': 'wares' };
function All(o: PanelProps & { t: Town }) {
  const { v, t, words, Picture } = o; const w = v.w as World; const box = useRef<HTMLDivElement>(null); const says = trade.says(w, t.id); const little = trade.little(w, t.id); const joined = trade.joined(w, t.id); const crew = trade.crewOf(w, t.id); const n = WARES.filter((x) => trade.taxOf(w, t.id, x) || trade.buysOf(w, t.id, x)).length; const free = joined.filter((x) => trade.open(w, t.id, x)).length;
  const state: Record<(typeof PARTS)[number][0], string> = { roads: free ? `${free} open` : 'all closed', wares: n ? `${n} set` : 'nothing set', who: crew.length ? `${crew.length} of ${MOST.crew}` : 'nobody yet' }; const means = says && MEANS[says.key];
  /* also when it is another town's: it begins at its top */ useLayoutEffect(() => { const s = box.current?.closest('section'); if (!s) return; s.scrollTop = 0; if (!s.contains(document.activeElement)) box.current?.querySelector<HTMLElement>('nav button')?.focus({ preventScroll: true }); }, []);
  const to = (k: string): void => { const el = box.current?.querySelector<HTMLElement>(`[data-part=${k}]`); el?.scrollIntoView({ block: 'start' }); el?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true }); };
  return <div className="tp" ref={box}>
    <div className="tp-top"><p className="tp-says" role="status" data-says={says?.key}><Gold n={goldIn(w, t.id) ?? 0} Picture={Picture} /><b>{says ? words(says) : 'Joined'}</b>{little && <small>{words(little)}</small>}</p>
      <nav aria-label="Trade">{PARTS.map(([k, name]) => <button key={k} data-do={`trade/to-${k}`} className={means === k ? 'next' : undefined} onClick={() => to(k)}><span>{name}</span><small>{state[k]}</small></button>)}</nav></div>
    <Roads {...o} joined={joined} /><Wares {...o} /><Who {...o} crew={crew} />
  </div>;
}

/** What a town sells or wants: the picture and the name of each. */
const Things = ({ is, l, Picture }: { is: 'Sells' | 'Wants'; l: readonly Ware[]; Picture: PanelProps['Picture'] }) => <p className="tp-deal" data-deal={is}><span>{is}:</span>{l.length ? l.map((x) => <span key={x} data-ware={x}><Picture pic={picOf(x)} scale={1} />{low(NAME[x])}</span>) : <span>nothing yet</span>}</p>;
/** Each joined town with its gold, what it sells and wants, the way to its own page, and whether it is open for trade or closed. */
function Roads({ v, t, give, pick, open: go, joined, Picture }: PanelProps & { t: Town; joined: readonly TownId[] }) {
  const w = v.w as World; const now = usePressed(v.clock);
  return <div className="tp-part" role="region" aria-label="Roads" data-part="roads"><h3>Roads</h3><p>A cart goes when one town sells what the other one wants.</p><ul className="tp-roads">{joined.map((id) => { const b = w.towns[id]; if (!b) return null; const open = now.of(id, trade.open(w, t.id, id) ? 1 : 0) === 1; const name = townName(b); const pile = trade.pileOf(w, id); return (
    <li key={id} data-town={id}><Picture pic={icons[open ? 'trade/road' : 'trade/road closed']} scale={2} /><div><b>{name}</b><small><Gold n={goldIn(w, id) ?? 0} Picture={Picture} />{open ? 'Joined, open' : 'Joined, closed'}</small>
      <Things is="Sells" l={WARES.filter((x) => trade.taxOf(w, id, x) || (pile && amount([pile], x)))} Picture={Picture} /><Things is="Wants" l={WARES.filter((x) => trade.buysOf(w, id, x))} Picture={Picture} /></div>
      <button data-do="trade/see" data-what={id} onClick={() => { pick(id); go('trade'); }}>Trade: {name.replace(/^The/, 'the')}</button>
      <button data-do={open ? 'trade/close' : 'trade/reopen'} data-what={id} aria-label={`${open ? 'Close road' : 'Open road'} to ${name}`} onClick={() => { now.set(id, open ? 0 : 1); give('trade/road', { a: t.id, b: id, open: open ? 0 : 1 }); }}>{open ? 'Close road' : 'Open road'}</button></li>); })}</ul></div>;
}

/** The tax on what is there, and how many of each are to be bought. */
function Wares({ v, t, give, words, Picture }: PanelProps & { t: Town }) {
  const w = v.w as World; const now = usePressed(v.clock); const [seen] = useState(() => ({ tax: new Set<Ware>(), buy: new Set<Ware>() })); const [more, setMore] = useState<'tax' | 'buy' | null>(null);
  /* what a press opens is brought into view, and then the line that comes of it */ const box = useRef<HTMLDivElement>(null); const next = useRef<string | null>(null); useLayoutEffect(() => { const el = next.current ? box.current?.querySelector<HTMLElement>(next.current) : null; next.current = null; if (!el) return; (el.matches('button') ? el : el.querySelector<HTMLElement>('button:not([aria-disabled=true])'))?.focus({ preventScroll: true }); el.scrollIntoView({ block: el.matches('.tp-pick') ? 'start' : 'nearest' }); }, [more]);
  const stores = storesOf(w, t.id); const pile = trade.pileOf(w, t.id); const taxOf = (x: Ware): number => now.of(`tax ${x}`, trade.taxOf(w, t.id, x)); const buysOf = (x: Ware): number => (taxOf(x) ? 0 : now.of(`buy ${x}`, trade.buysOf(w, t.id, x)));
  for (const x of WARES) { if (taxOf(x) || (!buysOf(x) && (amount(stores, x) || (pile && amount([pile], x))))) seen.tax.add(x); if (buysOf(x)) seen.buy.add(x); } /* a line that has been there stays while the page is open, or the next tap would land on another one */
  const taxed = WARES.filter((x) => seen.tax.has(x)), bought = WARES.filter((x) => seen.buy.has(x) && !taxOf(x)), kept = WARES.filter((x) => taxOf(x)); const tax = (x: Ware, n: number): void => { now.set(`tax ${x}`, n); give('trade/tax', { town: t.id, what: x, n }); }, buy = (x: Ware, n: number): void => { now.set(`buy ${x}`, n); give('trade/buy', { town: t.id, what: x, n }); };
  const line = (x: Ware, n: number): string => (n ? words({ key: 'trade/tax', with: { n, k: MOST.tax - n } }) : words({ key: 'trade/untaxed' })); const sent = trade.wantsGold(w, t.id); const gold = now.of('gold', sent); const fetch = (n: number): void => { now.set('gold', n); give('trade/gold', { town: t.id, n }); };
  const pick = (k: 'tax' | 'buy', has: readonly Ware[], set: (x: Ware) => void) => (more === k
    ? <div className="tp-pick">{WARES.filter((x) => !has.includes(x)).map((x) => { const no = k === 'buy' && taxOf(x) > 0; return <button key={x} data-do={`trade/add-${k}`} data-what={x} aria-disabled={no} className={no ? 'no' : undefined} onClick={() => { if (no) return; seen[k].add(x); next.current = `.tp-${k} [data-ware=${x}]`; setMore(null); set(x); }}><Picture pic={picOf(x)} scale={2} /><span>{NAME[x]}<small>{no ? 'It is sold' : k === 'tax' ? line(x, 1) : `${PRICE[x]} gold each`}</small></span></button>; })}<button onClick={() => { next.current = `[data-do="trade/more-${k}"]`; setMore(null); }}><span>Not now</span></button></div>
    : has.length < WARES.length && <button className="wide" data-do={`trade/more-${k}`} onClick={() => { next.current = '.tp-pick'; setMore(k); }}>{k === 'tax' ? 'Tax something else' : 'Buy something else'}</button>);
  return <div className="tp-part" role="region" aria-label="Sell and buy" data-part="wares" ref={box}><h3>Sell and buy</h3>{pile && <p>City’s pile: {[holdings({ ...pile.holds, gold: undefined }), ...WARES.filter((x) => !isGood(x) && amount([pile], x)).map((x) => `${amount([pile], x)} ${low(NAME[x])}`)].filter(Boolean).join(', ') || 'nothing to sell yet'}</p>}
    <h4>Tax</h4><p>So many of ten go to the city. Only that is sold. It comes from what is brought in from now on, not from what is in the store.</p>
    <ul className="tp-tax">{taxed.map((x) => { const n = taxOf(x); const stops = !n && buysOf(x) > 0; return (
      <li key={x} data-ware={x}><Picture pic={picOf(x)} scale={2} /><div><b>{NAME[x]}: </b><span>{line(x, n)}</span><small>{PRICE[x]} gold each</small></div>
        <Less is="−" id="trade/tax-less" what={x} to={n - 1} no={n <= 0} small={n <= 0 ? 'No tax' : line(x, n - 1)} says={`${NAME[x]}: ${line(x, Math.max(0, n - 1))}`} press={(k) => tax(x, k)} />
        <Less is="+" id="trade/tax-more" what={x} to={n + 1} no={n >= MOST.tax} small={n >= MOST.tax ? 'The most' : `${line(x, n + 1)}${stops ? ', and none is bought' : ''}`} says={`${NAME[x]}: ${line(x, Math.min(MOST.tax, n + 1))}`} press={(k) => tax(x, k)} /></li>); })}</ul>{pick('tax', taxed, (x) => { if (!taxOf(x)) tax(x, 1); })}
    <h4>Buy</h4><p>So many the stores are to have. Gold from the city’s pile pays for them.</p>{kept.length > 0 && <p data-not={kept.join(' ')}>Not on this list, because of the tax: {list(kept)}.</p>}
    <ul className="tp-buy">{bought.map((x) => { const n = buysOf(x), d = stepOf(x); const has = amount(stores, x); const less = Math.max(0, n - d), most = Math.min(MOST.buy, n + d); const all = Math.max(0, n - has) * PRICE[x]; return (
      <li key={x} data-ware={x}><Picture pic={picOf(x)} scale={2} /><div><b>{NAME[x]}: </b><span className={has < n ? 'low' : ''}>{has} here, {n || 'none'} wanted</span><small>{PRICE[x]} gold each{all > 0 && `, ${all} gold for ${n - has} more`}</small></div>
        <Less is="−" id="trade/buy-less" what={x} to={less} no={n <= 0} small={n <= 0 ? 'none' : less ? `have ${less}` : 'buy none'} says={`${NAME[x]}: have ${less}`} press={(k) => buy(x, k)} />
        <Less is="+" id="trade/buy-more" what={x} to={most} no={n >= MOST.buy} small={n >= MOST.buy ? 'the most' : `have ${most}`} says={`${NAME[x]}: have ${most}, ${PRICE[x]} gold each`} press={(k) => buy(x, k)} /></li>); })}</ul>{pick('buy', bought, (x) => buy(x, stepOf(x)))}
    <h4>Gold</h4><ul><li data-ware="gold"><Picture pic={goodPic('gold')} scale={2} /><div><b>Break gold</b><small>{gold ? `People go for it until the city has ${gold}` : 'Nobody goes for it by themselves'}</small></div>
      <Less is="−" id="trade/gold-less" to={Math.max(0, gold - GOLD_STEP)} no={gold <= 0} small={gold > GOLD_STEP ? `until ${gold - GOLD_STEP}` : 'none'} says={`Break gold until the city has ${Math.max(0, gold - GOLD_STEP)}`} press={fetch} />
      <Less is="+" id="trade/gold-more" to={Math.min(MOST.gold, gold + GOLD_STEP)} no={gold >= MOST.gold} small={gold >= MOST.gold ? 'the most' : `until ${gold + GOLD_STEP}`} says={`Break gold until the city has ${Math.min(MOST.gold, gold + GOLD_STEP)}`} press={fetch} /></li></ul>
  </div>;
}

/** Who does the runs: the adventurous stand first, since they walk fastest, and among them those who are furthest in it. */
function Who({ v, t, give, crew, Picture }: PanelProps & { t: Town; crew: readonly string[] }) {
  const w = v.w as World; const now = usePressed(v.clock); const [all, setAll] = useState(false); const rank = (p: Person): number => (p.trait === 'adventurous' ? 0 : 100) + 10 - offers.traits.level(w, p.id); const num = (p: Person): number => Number(p.id.slice(1));
  const l = peopleOf(w, t.id).filter((p) => isGrown(w, p)).sort((a, b) => rank(a) - rank(b) || num(a) - num(b)); const on = (p: Person): boolean => now.of(p.id, crew.includes(p.id) ? 1 : 0) === 1; const n = l.filter(on).length; const shown = all ? l : l.filter((p, i) => i < FACES || on(p));
  const why = (p: Person): string => (p.down !== null ? 'cannot walk' : p.hunger >= 2 ? 'too hungry now' : p.squad ? 'out with a squad' : p.by ? 'played right now' : p.trait === 'adventurous' ? 'walks fastest' : '');
  return <div className="tp-part" role="region" aria-label="Who goes" data-part="who"><h3>Who goes</h3><p>Up to three, and only for the trips of {townName(t).replace(/^The/, 'the')}. In the morning one of them takes a cart to the other town, sells and buys there, and brings it all home.</p>
    <div className="tp-who">{shown.map((p) => { const is = on(p); const no = !is && n >= MOST.crew; return <button key={p.id} data-do="trade/who" data-what={p.id} aria-pressed={is} aria-disabled={no} className={no ? 'no' : undefined} onClick={() => { if (no) return; now.set(p.id, is ? 0 : 1); give('trade/who', { town: t.id, who: p.id, on: is ? 0 : 1 }); }}>
      <span className="tp-face"><Picture pic={cardPic(lookOf(w, p), p.trait, offers.traits.level(w, p.id))} scale={2} crop={[-11, -30, 22, 32]} /></span><b>{p.name}</b><small>{is ? 'Goes' : no ? 'Three is the most' : why(p) || 'Can go'}</small>{is && why(p) && <small>{why(p)}</small>}</button>; })}</div>
    {!all && shown.length < l.length && <button className="wide" data-do="trade/more-who" onClick={() => setAll(true)}>More people</button>}{!l.length && <p>Nobody grown lives here.</p>}</div>;
}

/** What lies in the city's pile: goods and tools in one half of it, gold in the other. */
function Card(o: PanelProps) {
  const x = o.v.w.things[o.picked as ThingId]; if (x?.kind !== 'trade/pile') return null; const { gold = 0, ...goods } = x.holds ?? {}; const half = (x.room ?? 0) / 2; const t = x.town ? o.v.w.towns[x.town] : undefined;
  return <><Inside v={o.v} x={{ ...x, holds: goods, room: undefined }} offers={o.offers} give={o.give} words={o.words} /><dl className="gl"><Row is="Gold">{gold}</Row>{half > 0 && <Row is="How full"><Full has={Object.entries(goods).reduce((n, [g, k]) => n + (k ?? 0) * SIZE[g as keyof typeof SIZE], (x.tools?.length ?? 0) * ROOM.tool)} room={half} /></Row>}</dl><p>Only what lies here is sold. Nobody eats from it or builds with it.</p>
    {t && trade.joined(o.v.w as World, t.id).length > 0 && <button data-do="trade/town" onClick={() => o.pick(t.id)}>To {townName(t).replace(/^The/, 'the')}</button>}</>;
}

const css = `
.gw .tt { display: grid; gap: 6px; } .gw .tt p.tt-short { color: #b3372f; font-weight: 600; } .gw .tt button { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 54px; padding: 4px 12px; background: #f0c75e; } .gw .tt small { font-size: 13px; }
.tg { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; } .gw-card h2 .tg, .gw-card h2 .tg b { font-size: 16px; } .gw-card h2 .tg { margin-left: 10px; vertical-align: bottom; }
.gw-over section:has(.tp) { max-height: calc(100% - 24px); scroll-padding: 176px 0 calc(var(--b) + 50px); } .gw-over section:has(.tp) > header { position: sticky; top: -14px; z-index: 3; height: 56px; margin: -14px -16px 0; padding: 4px 16px 0; background: #fdf8ef; }
.gw-over section:has(.tp) > .gw-below { bottom: calc(var(--b) * -1 - 4px); height: calc(var(--b) + 38px); margin: calc(var(--b) * -1 - 38px) -16px 0; z-index: 2; pointer-events: auto; background: #fdf8ef; box-shadow: 0 -2px 0 0 #e3d2b2; } .gw-over section:has(.tp) > .gw-below span { bottom: calc(var(--b) + 7px); } .tp { display: grid; gap: 14px; } .tp-top { position: sticky; top: 42px; z-index: 2; display: grid; gap: 8px; margin: 0 -16px; padding: 2px 16px 8px; background: #fdf8ef; box-shadow: 0 2px 0 0 #e3d2b2; }
.gw .tp-says { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 14px; font-size: 17px; } .gw .tp .tp-says small { flex: 1 1 100%; color: #b3372f; font-size: 15px; } .gw .tp-says .tg > span { font-size: 15px; }
.tp nav { display: grid; grid-template-columns: 1fr 1.25fr 1fr; gap: 8px; } .gw .tp nav button { padding: 4px 4px; text-align: center; font-size: 15px; line-height: 1.2; } .gw .tp nav button.next { background: #f0c75e; } .tp-part { min-width: 0; display: grid; gap: 8px; align-content: start; }
.gw .tp h3, .gw .tp h4 { margin: 0; line-height: 1.25; } .gw .tp h3 { font-size: 18px; border-top: 2px solid #e3d2b2; padding-top: 10px; } .gw .tp .tp-top + .tp-part h3 { border-top: 0; padding-top: 0; } .gw .tp h4 { font-size: 16px; margin-top: 4px; } .gw .tp p { font-size: 15px; line-height: 1.3; } .gw .tp-part > p, .gw .tp small { color: #5f5872; }
.tp ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; } .tp li { display: grid; grid-template-columns: 34px 1fr 72px 72px; gap: 8px; align-items: center; min-height: 54px; } .tp li > div { min-width: 0; font-size: 15px; line-height: 1.25; } .tp li > canvas { justify-self: center; } .tp .low { color: #b3372f; } .tp-buy li > div > span { display: inline-block; }
.gw .tp button.by { min-height: 52px; padding: 2px; text-align: center; line-height: 1.1; } .gw .tp button.by b { font-size: 20px; line-height: 20px; } .gw .tp button.by small { font-size: 12.5px; } .gw .tp button[aria-disabled=true] { color: #8d869b; background: #f2ecdf; cursor: default; } .gw .tp button[aria-disabled=true] small { color: inherit; }
.gw .tp .tp-tax li > div { grid-column: 2 / -1; } .gw .tp .tp-tax button.by { padding: 4px 8px; } .gw .tp .tp-tax button.by:nth-of-type(1) { grid-column: 1 / 3; } .gw .tp .tp-tax li { grid-template-columns: 34px calc(50% - 46px) 1fr; }
.gw .tp .tp-roads li { grid-template-columns: 34px calc(50% - 46px) 1fr; } .gw .tp .tp-roads li > canvas { align-self: start; margin-top: 4px; } .gw .tp .tp-roads li > div { grid-column: 2 / -1; } .gw .tp .tp-roads button:nth-of-type(1) { grid-column: 1 / 3; } .gw .tp p.tp-deal, .tp-deal > span { display: flex; flex-wrap: wrap; align-items: center; gap: 0 10px; } .gw .tp p.tp-deal { font-size: 14px; margin-top: 3px; } .tp-deal > span { gap: 4px; } .tp-deal > span:first-child { color: #5f5872; } .gw .tp .tp-roads small { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 10px; } .gw .tp .tp-roads button { min-width: 0; padding: 4px 6px; text-align: center; font-size: 15px; line-height: 1.2; overflow-wrap: anywhere; } .gw .tp button.wide { width: 100%; text-align: center; }
.tp-pick { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; } .gw .tp-pick button { display: flex; align-items: center; gap: 8px; padding: 4px 8px; font-size: 15px; line-height: 1.2; }
.tp-who { display: grid; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: 8px; } .gw .tp-who button { display: grid; justify-items: center; align-content: start; gap: 2px; padding: 6px 4px; text-align: center; line-height: 1.2; } .gw .tp-who button b { overflow-wrap: anywhere; } .tp-face { background: #8ed09f; border-radius: 8px; padding: 2px 6px; }
.gw .tp-who button[aria-pressed=true] { background: #1f7a5e; color: #fff; } .gw .tp-who button[aria-pressed=true] small { color: #fff; }
@media (max-height: 520px) { .tp-top { position: static; } .gw-over section:has(.tp) { scroll-padding-top: 64px; } }
@media (min-width: 900px) { .gw-over section:has(.tp) { max-width: 800px; } .gw-over section:has(.tp) > .gw-below { bottom: -18px; } .tp-part { min-width: 0; display: grid; gap: 8px; align-content: start; } .gw .tp-part[data-part=wares] > ul { grid-template-columns: 1fr 1fr; column-gap: 24px; } .tp-pick { grid-template-columns: repeat(4, 1fr); } }
`;
export const panels: Panel[] = [{ slot: 'top', Show: Top, css }, { slot: 'page', Show: Page, css: '' }, { slot: 'card', Show: Card, css: '' }];
