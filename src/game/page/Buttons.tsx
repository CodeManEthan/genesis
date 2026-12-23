/* The square buttons: a picture, two or three words, and the price. Where they stand is all in the style at the end, in three ways; every square has a number, and a number keeps its place. */
import type { ReactNode } from 'react';
import type { Good, Offer } from '../types.ts';
import { goodPic, isGood } from './icon.ts';
import { goodOf, iconOf, kindOf, ownIcon } from './icon-of.ts';
import { Picture } from './Picture.tsx';
import { small, words } from './words.ts';

/** Where the buttons are: along the bottom, down the side, or round the thumb. */
export const PLACES = ['row', 'column', 'curve'] as const;
export type Where = (typeof PLACES)[number];
/** The keys for them, in their order. No digits: the panels use those. */
export const KEYS = 'EQRTY';

/** How many lines a text takes at so many letters to a line. */
const lines = (t: string, wide: number): number => { let n = t ? 1 : 0, at = 0; for (const w of t.split(' ')) { if (at && at + 1 + w.length > wide) { n++; at = w.length; } else at += (at ? 1 : 0) + w.length; } return n; };
/** What it takes, as small pictures of the goods. */
function Price({ o }: { o: Offer }): ReactNode {
  const l = Object.entries(o.cost ?? {}).filter((x): x is [Good, number] => !!x[1] && isGood(x[0])); if (!l.length) return null;
  return <em className="gb-price" aria-label={`takes ${l.map(([g, n]) => `${n} ${g}`).join(', ')}`}>{l.map(([g, n]) => <span key={g} aria-hidden="true">{n}<Picture pic={goodPic(g)} scale={1} /></span>)}</em>;
}
/** One square. `slot`: its number; without one it stands in a list and is as high as it has to be. `narrow`: six in one row on a phone. `finger`: a thumb or a mouse, and not a key while the button had the focus. */
export function Square({ o, slot, narrow, k, main, begun = 0, hold, act }: { o: Offer; slot?: number; narrow?: boolean; k?: string; main?: boolean; begun?: number; hold?(): void; act(finger: boolean): void }) {
  const say = words(o.say); const no = o.whyNot ? words(o.whyNot) : ''; const under = no || small(o.say); const kind = kindOf(o); const price = !no && Object.values(o.cost ?? {}).some((n) => n); const high = lines(say, narrow ? 9 : 12) * 12.5 + lines(under, narrow ? 10 : 13) * 11 + (price ? 13 : 0); const longest = Math.max(...say.split(' ').map((x) => x.length));
  return (
    <button className={`gb${slot === undefined ? '' : ` s${slot}`}${no ? ' no' : main ? ' main' : ''}${longest > 8 ? ' tight' : ''}${slot !== undefined && high > (narrow ? 60 : 54) ? ' packed' : ''}`} aria-disabled={!!no} data-do={kind} data-what={goodOf(o) ?? undefined} data-line={o.say.key} data-key={k && `Key${k}`} data-plain={ownIcon(o) ? undefined : ''} onPointerDown={hold} onClick={(e) => act(e.detail > 0)}>
      <Picture pic={iconOf(o)} scale={slot !== undefined && high > 44 ? 1 : 2} /><b>{say}</b>{price && <Price o={o} />}{under && <small>{under}</small>}{begun > 0 && <i title={`${begun}% done`}><u style={{ width: `${begun}%` }} /></i>}{k && <kbd>{k}</kbd>}
    </button>
  );
}
/** A square that is always the same: Make, More. */
export function Plain({ slot, k, name, pic, act, id }: { slot: number; k?: string; name: string; pic: Parameters<typeof Picture>[0]['pic']; act(): void; id: string }) {
  return <button className={`gb own s${slot}`} data-do={id} data-key={k && `Key${k}`} onClick={act}><Picture pic={pic} scale={2} /><b>{name}</b>{k && <kbd>{k}</kbd>}</button>;
}

/* The lengths: --w and --h are one square, --g the gap, --x and --y how many squares in from the corner of the right thumb. Beside the ring in its corner there is room for three in a row; without it, or on a wide screen, for six. */
export const BUTTONS_CSS = `
.gw { --frame: 0 -2px 0 0 #4b3a35, 0 2px 0 0 #4b3a35, -2px 0 0 0 #4b3a35, 2px 0 0 0 #4b3a35, inset 0 2px 0 0 #fffaf0, inset 0 -3px 0 0 #e3d2b2; --ink: #4b3a35; --wood: #f4e8d0; --wood2: #e3d2b2; --w: clamp(56px, calc((100vw - 174px) / 3), 74px); --h: 84px; --g: 8px; --in: max(12px, env(safe-area-inset-right)); }
.gw .gb { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; width: 100%; min-width: 48px; min-height: 48px; padding: 4px 2px 3px; text-align: center; border-radius: 0; color: var(--ink); background: var(--wood); box-shadow: 0 -2px 0 0 var(--ink), 0 2px 0 0 var(--ink), -2px 0 0 0 var(--ink), 2px 0 0 0 var(--ink), inset 0 2px 0 0 #fffaf0, inset 0 -3px 0 0 var(--wood2), 0 5px 6px rgba(31,28,45,.28); }
.gb canvas { flex: none; } .gb b { font-size: 12px; line-height: 12.5px; font-weight: 650; letter-spacing: -.1px; text-wrap: balance; } .gb.tight b { font-size: 11px; letter-spacing: -.3px; } .gb.packed { gap: 0; } .gb.packed b { font-size: 10.5px; line-height: 11px; letter-spacing: -.3px; } .gw .gb small { font-size: 10.5px; line-height: 11px; color: #6b5a52; letter-spacing: -.1px; text-wrap: balance; }
.gb-price { display: flex; gap: 5px; font-style: normal; font-size: 11px; line-height: 12px; font-weight: 600; } .gb-price span { display: flex; gap: 1px; } .gb > i { position: absolute; left: 5px; right: 5px; bottom: 4px; height: 4px; background: #cdbb9a; } .gb > i u { border-radius: 0; }
.gw .gb kbd { position: absolute; left: 2px; top: 2px; margin: 0; border: 0; padding: 2px; font-size: 10px; } .gw .gb.main { color: #2c4a33; background: #bfe3b4; box-shadow: 0 -2px 0 0 var(--ink), 0 2px 0 0 var(--ink), -2px 0 0 0 var(--ink), 2px 0 0 0 var(--ink), inset 0 2px 0 0 #e3f6d8, inset 0 -3px 0 0 #8fc48a, 0 5px 6px rgba(31,28,45,.28); }
.gw .gb.no { background: #d9d3c8; color: #5d5663; box-shadow: 0 -2px 0 0 #8b8490, 0 2px 0 0 #8b8490, -2px 0 0 0 #8b8490, 2px 0 0 0 #8b8490, inset 0 2px 0 0 #e8e4da; } .gb.no canvas:first-child { filter: grayscale(1) opacity(.6); } .gb.no small { color: #5d5663; } .gw .gb.own { background: #e9d7b0; }
.gw .gb:active:not(.no) { transform: translateY(2px); } .gw.night .gb:not(.no), .gw.night .gw-head button, .gw.night .gw-side > *, .gw.night .gw-lines > * { filter: brightness(.88); }
.gw-sq > .gb { position: absolute; right: calc(var(--in) + var(--x) * (var(--w) + var(--g))); bottom: calc(var(--b) + var(--y) * (var(--h) + var(--g))); width: var(--w); height: var(--h); pointer-events: auto; } .gw.flip .gw-sq > .gb { right: auto; left: calc(var(--in) + var(--x) * (var(--w) + var(--g))); }
.gb.s0 { --x: 0; --y: 0; } .gb.s1 { --x: 1; --y: 0; } .gb.s2 { --x: 0; --y: 1; } .gb.s3 { --x: 1; --y: 1; } .gb.s4 { --x: 2; --y: 1; } .gb.s5 { --x: 2; --y: 0; }
.gw[data-ring=off][data-where=row] { --w: min(74px, calc((100vw - 24px - 40px) / 6)); --h: 92px; } .gw[data-ring=off][data-where=row] .gb { --y: 0; } .gw[data-ring=off] .gb.s2 { --x: 2; } .gw[data-ring=off] .gb.s3 { --x: 3; } .gw[data-ring=off] .gb.s4 { --x: 4; } .gw[data-ring=off] .gb.s5 { --x: 5; }
.gw[data-where=column] { --w: 80px; --h: min(86px, calc((100vh - 178px) / 6)); } .gw[data-where=column] .gb { --x: 0 !important; } .gw[data-where=column] .gb.s1 { --y: 1; } .gw[data-where=column] .gb.s2 { --y: 2; } .gw[data-where=column] .gb.s3 { --y: 3; } .gw[data-where=column] .gb.s4 { --y: 4; } .gw[data-where=column] .gb.s5 { --y: 5; }
.gw[data-where=curve] .gb.s0 { --x: 0; --y: 0; } .gw[data-where=curve] .gb.s1 { --x: 1; --y: 0; } .gw[data-where=curve] .gb.s2 { --x: 0; --y: 1; } .gw[data-where=curve] .gb.s3 { --x: 2; --y: .08; } .gw[data-where=curve] .gb.s4 { --x: 1.3; --y: 1.12; } .gw[data-where=curve] .gb.s5 { --x: .6; --y: 2.16; }
.gb-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(98px, 1fr)); gap: 12px 10px; padding: 4px 2px 8px; } .gw .gb-grid .gb { min-height: 96px; padding: 7px 5px 6px; } .gb-grid .gb b { font-size: 13px; line-height: 14px; } .gw .gb-grid .gb small { font-size: 12px; line-height: 13px; }
@media (max-height: 560px) { .gw[data-where=column] { --w: 78px; --h: min(86px, calc((100vh - 90px) / 3)); } .gw[data-where=column] .gb.s1 { --y: 1; } .gw[data-where=column] .gb.s3 { --x: 1 !important; --y: 0; } .gw[data-where=column] .gb.s4 { --x: 1 !important; --y: 1; } .gw[data-where=column] .gb.s5 { --x: 1 !important; --y: 2; } }
/* the same frame round everything that lies on the valley */
.gw .gw-head button, .gw-lines > *, .gw-line, .gw-doing, .gw-put, .gw-card, .gw-over section, .gw-mid, .gw-first { border-radius: 0 !important; box-shadow: var(--frame), 0 5px 8px rgba(31,28,45,.22); } .gw .gw-lines > button.news { box-shadow: 0 -2px 0 0 #4b3a35, 0 2px 0 0 #4b3a35, -2px 0 0 0 #4b3a35, 2px 0 0 0 #4b3a35, inset 0 2px 0 0 #fbe3a0, inset 0 -3px 0 0 #d9a83c; } .gw .gw-lines > p.tip { box-shadow: 0 -2px 0 0 #28233a, 0 2px 0 0 #28233a, -2px 0 0 0 #28233a, 2px 0 0 0 #28233a; }
.gw .gw-side > button, .gw .gw-doing button, .gw .gw-put button, .gw .gw-card button:not(.x), .gw .gw-over button:not(.x):not(.gb), .gw .gw-mid button, .gw .gw-first button { border-radius: 0; } .gw .gw-side > button { box-shadow: 0 -2px 0 0 #174f3e, 0 2px 0 0 #174f3e, -2px 0 0 0 #174f3e, 2px 0 0 0 #174f3e; }
`;
