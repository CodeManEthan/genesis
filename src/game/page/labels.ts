/* The names over the wide view. Each keeps the spot it was given: towns and places once for as long as the view stands still, people until something else is in the way. They are words of the page. A tap on the name of a town opens its card, one on the name of a place goes to the place, wherever there was room to write it. */
import type { Cam, Lens } from '../../camera.ts';
import type { Px } from './ground.ts';

export interface Label { key: string; text: string; x: number; y: number; kind: 'town' | 'place' | 'who'; size?: number } // world pixels
export type Box = readonly [x0: number, y0: number, x1: number, y1: number];
const RANK = { who: 0, town: 1, place: 2 } as const;
/** Where a name may go about its point, the best first: just off it, then a line further out. */
function spots(kind: Label['kind'], x: number, y: number, w: number, h: number): Px[] {
  const mid = x - w / 2, up = y - h - 5, under = y + 6, level = y - h / 2; const out: Px[] = kind === 'who' ? [[mid, up], [x + 9, level], [x - w - 9, level], [mid, under]] : kind === 'town' ? [[mid, up], [x + 9, level], [x - w - 9, level]] : [[mid, under], [mid, up], [x + 9, level], [x - w - 9, level]];
  for (const far of [0.6, 1.2, 1.9, 2.7]) out.push([mid, up - h * far], [mid, under + h * far], [x + 9, up - h * (far - 0.6)], [x - w - 9, up - h * (far - 0.6)], [x + 9, under + h * (far - 0.6)], [x - w - 9, under + h * (far - 0.6)]); return out;
}
const AIR = { x: 8, y: 4 } as const; // pixels between two names, or they read as one
const meets = (a: Box, b: Box): boolean => a[0] < b[2] + AIR.x && a[2] + AIR.x > b[0] && a[1] < b[3] + AIR.y && a[3] + AIR.y > b[1];
export function makeLabels(host: HTMLElement) {
  const tags = new Map<string, { el: HTMLElement; w: number; h: number; spot: number; since: number; box?: Box }>(); let laidFor = '';
  return {
    /** `solid`: what no name may lie on, in CSS pixels: houses, fires, where people stand. `edge`: how far down and up there is room. */
    show(l: readonly Label[], lens: Lens, cam: Readonly<Cam>, solid: readonly Box[], top: number, bottom: number): void {
      for (const [k, t] of tags) if (!l.some((x) => x.key === k)) { t.el.remove(); tags.delete(k); } const taken: Box[] = [];
      const as = `${lens.vw} ${lens.vh} ${cam.zoom.toFixed(4)} ${Math.round(cam.cx)} ${Math.round(cam.cy)} ${top} ${bottom} ${l.map((x) => `${x.key}${x.text}`).join()}`; const anew = as !== laidFor; laidFor = as;
      const all = [...l].sort((a, b) => (anew ? RANK[a.kind] - RANK[b.kind] : Number(a.kind === 'who') - Number(b.kind === 'who')) || (a.key < b.key ? -1 : 1)); // what stands still keeps its spot, and people find theirs round it
      for (const x of all) {
        let t = tags.get(x.key); if (!t) { const el = document.createElement('span'); el.className = `gw-tag ${x.kind}`; if (x.kind === 'place') el.dataset.place = x.key; host.append(el); t = { el, w: 0, h: 0, spot: 0, since: -1 }; tags.set(x.key, t); }
        if (t.el.textContent !== x.text || !t.w) { t.el.textContent = x.text; if (x.size) t.el.style.fontSize = `${x.size}px`; t.w = t.el.offsetWidth || 60; t.h = t.el.offsetHeight || 20; }
        const { w, h } = t; const at = spots(x.kind, (x.x - cam.cx) * cam.zoom, (x.y - cam.cy) * cam.zoom, w, h); const box = (i: number): Box => { const px = Math.max(6, Math.min(lens.vw - w - 6, at[i][0])); return [px, at[i][1], px + w, at[i][1] + h]; };
        const over = (i: number): boolean => taken.some((q) => meets(box(i), q)); const free = (i: number): boolean => { const b = box(i); return b[1] >= top && b[3] <= bottom && !taken.some((q) => meets(b, q)) && !solid.some((q) => meets(b, q)); };
        const now = performance.now(); const ok = x.kind !== 'who' || (t.spot >= 0 && free(t.spot)); if (ok) t.since = -1; else if (t.since < 0) t.since = now; // somebody who walks past something keeps their side of it
        if (anew || (!ok && (now - t.since > 700 || over(Math.max(0, t.spot))))) { t.since = -1; let i = 0; while (i < at.length && !free(i)) i++; t.spot = i < at.length ? i : -1; }
        const show = t.spot >= 0 || x.kind !== 'place'; const b = box(Math.max(0, t.spot)); if (show) for (const q of all) { const o = q.kind === 'place' && q !== x ? tags.get(q.key) : null; if (o?.box && taken.includes(o.box) && meets(b, o.box)) { taken.splice(taken.indexOf(o.box), 1); o.el.style.visibility = 'hidden'; } } /* no room for somebody: a place gives way */ t.el.style.visibility = show ? 'visible' : 'hidden'; t.box = b; if (show) { taken.push(b); t.el.style.transform = `translate(${Math.round(b[0])}px, ${Math.round(b[1])}px)`; } // a place whose name has no room anywhere near is left without, and can still be tapped
      }
    },
    clear(): void { for (const t of tags.values()) t.el.remove(); tags.clear(); laidFor = ''; },
    /** The name that is written at a spot of the screen, with a little room round it for a thumb. */
    at(x: number, y: number): string | null { for (const [k, t] of tags) if (t.box && t.el.style.visibility !== 'hidden' && x >= t.box[0] - 8 && x <= t.box[2] + 8 && y >= t.box[1] - 10 && y <= t.box[3] + 10) return k; return null; },
  };
}
