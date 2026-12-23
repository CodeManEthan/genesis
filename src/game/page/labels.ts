/* The names over the wide view. A name stays by what it names: just off it, or a little aside with a short line to it, and where there is no room it is left out, the less important one first. Towns come first and always stand in the same spot; then the places, each where it was the last time; people move, and find a spot round the towns. They are words of the page, and a tap on a name is a tap on what it names. */
import type { Cam, Lens } from '../../camera.ts';
import type { Px } from './ground.ts';

export interface Label { key: string; text: string; x: number; y: number; kind: 'town' | 'place' | 'who' | 'me'; size?: number } // world pixels
export type Box = readonly [x0: number, y0: number, x1: number, y1: number];
const RANK = { town: 0, me: 1, who: 2, place: 3 } as const;
/** Pixels: how far a name may be from what it names, and from how far off it has a line to it. */
export const NEAR = 40; const LINE = 14; const WAITS = 700; // milliseconds that somebody's name stays where something else has come
const AIR = { x: 8, y: 4 } as const; // pixels between two names, or they read as one
const meets = (a: Box, b: Box): boolean => a[0] < b[2] + AIR.x && a[2] + AIR.x > b[0] && a[1] < b[3] + AIR.y && a[3] + AIR.y > b[1];
/** The point of a name that is nearest to what it names. */
const edgeOf = (b: Box, x: number, y: number): Px => [Math.max(b[0], Math.min(b[2], x)), Math.max(b[1], Math.min(b[3], y))];
const far = (b: Box, x: number, y: number): number => { const [u, v] = edgeOf(b, x, y); return Math.hypot(u - x, v - y); };
/** Where a name may go about its point, the best first: just off it, then beside it above and below, then a line further out. */
function spots(kind: Label['kind'], x: number, y: number, w: number, h: number): Px[] {
  const mid = x - w / 2, up = y - h - 5, under = y + 6, level = y - h / 2, right = x + 9, left = x - w - 9; if (kind === 'town') return [[mid, up], [mid, under], [right, level], [left, level]];
  const by: Px[] = [[right, level], [left, level], [right, up], [left, up], [right, under], [left, under]]; const out: Px[] = kind === 'place' ? [[mid, under], [mid, up], ...by] : [[mid, up], ...by, [mid, under]]; for (const d of [14, 28]) out.push([mid, up - d], [mid, under + d], [right + d, up], [left - d, up], [right + d, under], [left - d, under]); return out;
}
export function makeLabels(host: HTMLElement) {
  interface Tag { el: HTMLElement; w: number; h: number; spot: number; since: number; kind: Label['kind']; box?: Box }
  const tags = new Map<string, Tag>(); const kept = new Map<string, number>(); let laidFor = '';
  return {
    /** What no name may lie on, in CSS pixels: `solid` stands still, houses and fires; `bodies` are those who walk. */
    show(l: readonly Label[], lens: Lens, cam: Readonly<Cam>, solid: readonly Box[], bodies: readonly Box[], top: number, bottom: number): void {
      for (const [k, t] of tags) if (!l.some((x) => x.key === k)) { t.el.remove(); tags.delete(k); }
      const as = `${lens.vw} ${lens.vh} ${cam.zoom.toFixed(4)} ${Math.round(cam.cx)} ${Math.round(cam.cy)} ${top} ${bottom} ${solid.length} ${l.filter((x) => x.kind === 'town' || x.kind === 'place').map((x) => `${x.key}${x.text}`).join()}`; const anew = as !== laidFor; laidFor = as; const now = performance.now(); const names: { x: Label; b: Box; t: Tag }[] = [];
      const lay = (x: Label): void => {
        let t = tags.get(x.key); if (!t) { const el = document.createElement('span'); if (x.kind === 'place') el.dataset.place = x.key; el.dataset.name = x.key; host.append(el); t = { el, w: 0, h: 0, spot: kept.get(x.key) ?? -1, since: -1, kind: x.kind }; tags.set(x.key, t); } t.kind = x.kind;
        if (t.el.textContent !== x.text || !t.w) { t.el.className = `gw-tag ${x.kind === 'me' ? 'who' : x.kind}`; t.el.textContent = x.text; if (x.size) t.el.style.fontSize = `${x.size}px`; t.w = t.el.offsetWidth || 60; t.h = t.el.offsetHeight || 20; }
        const { w, h } = t; const X = (x.x - cam.cx) * cam.zoom, Y = (x.y - cam.cy) * cam.zoom; const walks = x.kind === 'who' || x.kind === 'me'; const at = spots(x.kind, X, Y, w, h);
        const box = (i: number): Box => { const px = Math.max(6, Math.min(lens.vw - w - 6, at[i][0])); return [px, at[i][1], px + w, at[i][1] + h]; }; const others = names.filter((n) => walks ? n.x.kind !== 'place' : true);
        const through = (b: Box): boolean => { const [u, v] = edgeOf(b, X, Y); return far(b, X, Y) > LINE && names.some((n) => [0.5, 0.8, 1].some((k) => far(n.b, u + (X - u) * k, v + (Y - v) * k) < 2)); }; /* a line never crosses another name */
        const clear = (i: number): boolean => { const b = box(i); return b[1] >= top && b[3] <= bottom && far(b, X, Y) <= NEAR && !others.some((n) => meets(b, n.b)); }; const free = (i: number): boolean => { const b = box(i); return clear(i) && !through(b) && !solid.some((q) => meets(b, q)) && (!walks || !bodies.some((q) => meets(b, q))); };
        const first = (ok: (i: number) => boolean): number => { for (let i = 0; i < at.length; i++) if (ok(i)) return i; return -1; };
        if (!walks) { if (anew) { const had = kept.get(x.key); t.spot = had !== undefined && free(had) ? had : first(free); if (t.spot < 0 && x.kind === 'town') t.spot = first(clear); if (t.spot >= 0) kept.set(x.key, t.spot); } }
        else { const held = t.spot >= 0; if (held && free(t.spot)) t.since = -1; else if (t.since < 0) t.since = now; if (!held || !clear(t.spot) || (t.since >= 0 && now - t.since > WAITS)) { t.since = -1; const apart = first((i) => free(i) && !names.some((n) => meets(box(i), n.b))); t.spot = apart >= 0 ? apart : first(free); if (t.spot < 0) t.spot = first(clear); if (t.spot >= 0) kept.set(x.key, t.spot); } } // somebody who walks past something keeps their side of it for a moment
        if (t.spot < 0) { t.box = undefined; return; } const b = box(t.spot); t.box = b; if (walks) for (let i = names.length - 1; i >= 0; i--) if (names[i].x.kind === 'place' && meets(b, names[i].b)) { names[i].t.box = undefined; names.splice(i, 1); } names.push({ x, b, t }); // no room for both: the place is left without its name, and can still be tapped
      };
      for (const x of [...l].filter((q) => q.kind === 'town' || q.kind === 'place').sort((a, b) => RANK[a.kind] - RANK[b.kind] || (a.key < b.key ? -1 : 1))) lay(x); for (const x of [...l].filter((q) => q.kind === 'who' || q.kind === 'me').sort((a, b) => RANK[a.kind] - RANK[b.kind] || (a.key < b.key ? -1 : 1))) lay(x);
      for (const t of tags.values()) if (!t.box) t.el.style.visibility = 'hidden'; for (const { x, b, t } of names) {
        const X = (x.x - cam.cx) * cam.zoom, Y = (x.y - cam.cy) * cam.zoom; const [u, v] = edgeOf(b, X, Y); const d = Math.hypot(X - u, Y - v); const { style } = t.el; style.visibility = 'visible'; style.transform = `translate(${Math.round(b[0])}px, ${Math.round(b[1])}px)`;
        t.el.classList.toggle('far', d > LINE); if (d > LINE) { style.setProperty('--u', `${Math.round(u - b[0])}px`); style.setProperty('--v', `${Math.round(v - b[1])}px`); style.setProperty('--d', `${Math.round(d - 4)}px`); style.setProperty('--a', `${Math.atan2(Y - v, X - u).toFixed(3)}rad`); }
      }
    },
    clear(): void { for (const t of tags.values()) t.el.remove(); tags.clear(); laidFor = ''; },
    /** The name that is written at a spot of the screen, with a little room round it for a thumb: of two the nearer. */
    at(x: number, y: number): string | null { let best: string | null = null; let bd = 10; for (const [k, t] of tags) if (t.box) { const d = far(t.box, x, y); if (d < bd) { bd = d; best = k; } } return best; },
  };
}
