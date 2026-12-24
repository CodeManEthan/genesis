/* The square buttons: a picture, two or three words, and the price. Where they stand is all in the style at the end, in three ways; every square has a number, and a number keeps its place. Make is next to the first, so that it never stands by itself, and the second is above the first: what is gray for full hands and what frees them are side by side. */
import type { Offer } from '../types.ts';
import { goodPic } from './icon.ts';
import { BROUGHT, makes, priceOf } from './making.ts';
import { goodOf, iconOf, kindOf, ownIcon } from './icon-of.ts';
import { Picture } from './Picture.tsx';
import { LINE, goodName, linesOf, single, small, under, words } from './words.ts';

/** Where the buttons are: along the bottom, down the side, or round the thumb. */
export const PLACES = ['row', 'column', 'curve'] as const;
export type Where = (typeof PLACES)[number];
/** The keys for them, in their order. No digits: the panels use those. */
export const KEYS = 'EQRTY';

/** One square. `slot`: its number; without one it stands in a list and is as high as it has to be. `narrow`: six in one row on a phone. `young`: it has just taken this place, and a finger does nothing yet. `finger`: a thumb or a mouse, and not a key while the button had the focus. */
export function Square({ o, slot, narrow, k, main, begun = 0, young, hold, act, meant }: { o: Offer; meant?: boolean; young?: boolean; slot?: number; narrow?: boolean; k?: string; main?: boolean; begun?: number; hold?(): void; act(finger: boolean): void }) {
  const say = words(o.say); const no = o.whyNot ? words(o.whyNot) : ''; const kind = kindOf(o); /* on a page of its own the price is pictures, and the line below is for what is missing */ const price = slot === undefined ? priceOf(o.cost) : []; const line = slot !== undefined ? under(o) : no || small(o.say) || (kind === 'homes/mark' && price.length ? BROUGHT : ''); const high = linesOf(say, narrow ? 8 : 9.5) * 12.5 + linesOf(line, LINE.square) * 11; const longest = Math.max(...say.split(' ').map((x) => x.length));
  return (
    <button className={`gb${slot === undefined ? '' : ` s${slot}`}${no ? ' no' : main ? ' main' : ''}${longest > 8 ? ' tight' : ''}${slot !== undefined && high > (narrow ? 60 : 54) ? ' packed' : ''}`} aria-disabled={!!no} data-do={kind} data-what={goodOf(o) ?? undefined} data-makes={slot === undefined ? makes(o) : undefined} data-meant={meant ? '' : undefined} data-hurts={o.hurts ? '' : undefined} data-line={o.say.key} data-key={k && `Key${k}`} data-young={young ? '' : undefined} data-plain={ownIcon(o) ? undefined : ''} onPointerDown={hold} onClick={(e) => act(e.detail > 0)}>
      <Picture pic={iconOf(o)} scale={slot !== undefined && high > 44 ? 1 : 2} /><b>{say}</b>{price.length > 0 && <span className="gb-price" title={price.map(([g, n]) => single(`${n} ${goodName(g)}`)).join(', ')}>{price.map(([g, n]) => <span key={g} data-good={g}>{n}<Picture pic={goodPic(g)} scale={2} /></span>)}</span>}{line && <small>{line}</small>}{begun > 0 && <i title={`${begun}% done`}><u style={{ width: `${begun}%` }} /></i>}{k && <kbd>{k}</kbd>}
    </button>
  );
}
/** A square that is always the same: Make, More. */
export function Plain({ slot, k, name, pic, act, id, young, hold, meant }: { slot: number; meant?: boolean; young?: boolean; k?: string; name: string; pic: Parameters<typeof Picture>[0]['pic']; hold?(): void; act(finger: boolean): void; id: string }) {
  return <button className={`gb own s${slot}`} data-do={id} data-meant={meant ? '' : undefined} data-young={young ? '' : undefined} data-key={k && `Key${k}`} onPointerDown={hold} onClick={(e) => act(e.detail > 0)}><Picture pic={pic} scale={2} /><b>{name}</b>{k && <kbd>{k}</kbd>}</button>;
}

/* The lengths: --w and --h are one square, --g the gap, --x and --y how many squares in from the corner of the right thumb. Beside the ring in its corner there is room for three in a row; without it, or on a wide screen, for six. */
export const BUTTONS_CSS = `
.gw { --frame: 0 -2px 0 0 #4b3a35, 0 2px 0 0 #4b3a35, -2px 0 0 0 #4b3a35, 2px 0 0 0 #4b3a35, inset 0 2px 0 0 #fffaf0, inset 0 -3px 0 0 #e3d2b2; --ink: #4b3a35; --wood: #f4e8d0; --wood2: #e3d2b2; --w: clamp(56px, calc((100vw - 174px) / 3), 74px); --h: 84px; --g: 8px; --in: max(12px, env(safe-area-inset-right)); }
.gw .gb { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; width: 100%; min-width: 48px; min-height: 48px; padding: 4px 2px 3px; text-align: center; border-radius: 0; color: var(--ink); background: var(--wood); box-shadow: 0 -2px 0 0 var(--ink), 0 2px 0 0 var(--ink), -2px 0 0 0 var(--ink), 2px 0 0 0 var(--ink), inset 0 2px 0 0 #fffaf0, inset 0 -3px 0 0 var(--wood2), 0 5px 6px rgba(31,28,45,.28); }
.gb canvas { flex: none; } .gb b { font-size: 12px; line-height: 12.5px; font-weight: 650; letter-spacing: -.1px; text-wrap: balance; } .gb.tight b { font-size: 11px; letter-spacing: -.3px; } .gw .gb.packed { gap: 0; padding: 2px 2px 7px; } .gb.packed b { font-size: 10.5px; line-height: 10.5px; letter-spacing: -.3px; } .gw .gb.packed small { line-height: 10.5px; } .gb.packed canvas { margin: -2px 0 -1px; } .gw .gb small { font-size: 10.5px; line-height: 11px; color: #6b5a52; letter-spacing: -.1px; text-wrap: balance; }
.gb > i { position: absolute; left: 0; right: 0; bottom: 0; height: 4px; background: #cdbb9a; } .gb > i u { border-radius: 0; }
.gw .gb kbd { position: absolute; left: 2px; top: 2px; margin: 0; border: 0; padding: 2px; font-size: 10px; } .gw .gb.main { color: #2c4a33; background: #bfe3b4; box-shadow: 0 -2px 0 0 var(--ink), 0 2px 0 0 var(--ink), -2px 0 0 0 var(--ink), 2px 0 0 0 var(--ink), inset 0 2px 0 0 #e3f6d8, inset 0 -3px 0 0 #8fc48a, 0 5px 6px rgba(31,28,45,.28); }
.gw .gb.no { background: #d9d3c8; color: #5d5663; box-shadow: 0 -2px 0 0 #8b8490, 0 2px 0 0 #8b8490, -2px 0 0 0 #8b8490, 2px 0 0 0 #8b8490, inset 0 2px 0 0 #e8e4da; } .gb.no canvas:first-child { filter: grayscale(1) opacity(.6); } .gb.no small { color: #5d5663; } .gw .gb.own { background: #e9d7b0; }
.gw .gb:active:not(.no) { transform: translateY(2px); } .gw.night .gb:not(.no), .gw.night .gw-head button, .gw.night .gw-side > *, .gw.night .gw-lines > * { filter: brightness(.88); }
.gw-sq > .gb { position: absolute; right: calc(var(--in) + var(--x) * (var(--w) + var(--g))); bottom: calc(var(--b) + var(--y) * (var(--h) + var(--g))); width: var(--w); height: var(--h); pointer-events: auto; } .gw.flip .gw-sq > .gb { right: auto; left: calc(var(--in) + var(--x) * (var(--w) + var(--g))); }
.gb.s0 { --x: 0; --y: 0; } .gb.s1 { --x: 0; --y: 1; } .gb.s2 { --x: 2; --y: 0; } .gb.s3 { --x: 1; --y: 1; } .gb.s4 { --x: 2; --y: 1; } .gb.s5 { --x: 1; --y: 0; }
.gw[data-ring=off][data-where=row] { --w: min(74px, calc((100vw - 24px - 40px) / 6)); --h: 92px; } .gw[data-ring=off][data-where=row] .gb { --y: 0; } @media (max-width: 469px) { .gw[data-ring=off][data-where=row] .gw-sq small { font-size: 9px; letter-spacing: -.35px; } } .gw[data-ring=off] .gb.s1 { --x: 2; } .gw[data-ring=off] .gb.s2 { --x: 3; } .gw[data-ring=off] .gb.s3 { --x: 4; } .gw[data-ring=off] .gb.s4 { --x: 5; } .gw[data-ring=off] .gb.s5 { --x: 1; }
.gw[data-where=column] .gb.s1 { --x: 0; --y: 1; } .gw[data-where=column] .gb.s2 { --x: 0; --y: 2; } .gw[data-where=column] .gb.s3 { --x: 0; --y: 3; } .gw[data-where=column] .gb.s4 { --x: 1; --y: 1; } .gw[data-where=column] .gb.s5 { --x: 1; --y: 0; }
.gw[data-where=curve] .gb.s0 { --x: 0; --y: 0; } .gw[data-where=curve] .gb.s1 { --x: 0; --y: 1; } .gw[data-where=curve] .gb.s2 { --x: 1.04; --y: 1.04; } .gw[data-where=curve] .gb.s3 { --x: 2; --y: .08; } .gw[data-where=curve] .gb.s4 { --x: .4; --y: 2.08; } .gw[data-where=curve] .gb.s5 { --x: 1; --y: 0; }
.gb-price { display: flex; flex-wrap: wrap; justify-content: center; gap: 0 8px; } .gb-price > span { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; line-height: 24px; font-weight: 650; } .gw .gb.no .gb-price canvas { filter: grayscale(1) opacity(.6); } .gw .gb[data-meant] { animation: gb-meant 1.1s steps(2, jump-none) infinite; } @keyframes gb-meant { to { background: #ffe38a; } } @media (prefers-reduced-motion: reduce) { .gw .gb[data-meant] { animation: none; background: #ffe38a; } }
.gw .gb-told { margin: 0 2px 8px; font-size: 14px; line-height: 1.35; color: #5f5872; } .gb-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(98px, 1fr)); gap: 12px 10px; padding: 4px 2px 8px; } .gw .gb-grid .gb { min-height: 96px; padding: 7px 5px 6px; } .gb-grid .gb b { font-size: 13px; line-height: 14px; } .gw .gb-grid .gb small { font-size: 12px; line-height: 13px; }
@media (max-height: 560px) { .gw[data-where=column] { --w: 78px; --h: min(86px, calc((100vh - 90px) / 3)); } .gw[data-where=column] .gb.s3 { --x: 1; --y: 1; } .gw[data-where=column] .gb.s4 { --x: 1; --y: 2; } }
/* the same frame round everything that lies on the valley */
.gw .gw-head button, .gw-lines > *, .gw-line, .gw-doing, .gw-put, .gw-card, .gw-over section, .gw-mid, .gw-first { border-radius: 0 !important; box-shadow: var(--frame), 0 5px 8px rgba(31,28,45,.22); } .gw .gw-lines > button.news { box-shadow: 0 -2px 0 0 #4b3a35, 0 2px 0 0 #4b3a35, -2px 0 0 0 #4b3a35, 2px 0 0 0 #4b3a35, inset 0 2px 0 0 #fbe3a0, inset 0 -3px 0 0 #d9a83c; } .gw .gw-lines > p.tip { box-shadow: 0 -2px 0 0 #28233a, 0 2px 0 0 #28233a, -2px 0 0 0 #28233a, 2px 0 0 0 #28233a; }
.gw .gw-side > button, .gw .gw-doing button, .gw .gw-put button, .gw .gw-card button:not(.x), .gw .gw-over button:not(.x):not(.gb), .gw .gw-mid button, .gw .gw-first button { border-radius: 0; } .gw .gw-side > button { box-shadow: 0 -2px 0 0 #174f3e, 0 2px 0 0 #174f3e, -2px 0 0 0 #174f3e, 2px 0 0 0 #174f3e; }
`;
