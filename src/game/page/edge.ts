/* Where the land runs out. Past the last cell the wood goes on over hill after hill, thinner and paler, until there is only mist: on every side, further than any screen looks.
 * It is painted once, when a valley is made, and never again: on the land's own layer close by, and at half the size on one picture under it for the rest. Both come out of the same strokes, so there is no line between them. */
import { PAL, mix, shade, type Ctx, type Sprite } from '../../art.ts';
import type { Season } from '../../daytype.ts';
import { strip, type GenesisScene } from '../../scene.ts';

export const RIM = { x: 1480, y: 1760, k: 2 } as const; // world pixels to each side of the middle, and to one pixel of the picture
const ROW = 74, STRIP = 8, GRID = { x: 25, y: 17 } as const; const LEVELS = 7;
const MIST: Record<Season, string> = { spring: '#d6ecdf', summer: '#d2e9dc', autumn: '#ecdfcd', winter: '#e9f0f5' };
const WOODS: readonly [string, number][] = [['fir', 5], ['pine', 4], ['oak', 2], ['birch', 1], ['hedgerow', 1], ['blossom', 0.35]];

/* ---- the lie of the land: a number out of a place, and smooth between places ---- */
const dice = (x: number, y: number, n = 0): number => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(n + 7, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const soft = (k: number): number => k * k * (3 - 2 * k); const clamp = (k: number): number => Math.max(0, Math.min(1, k));
function noise(x: number, y: number, n: number): number { const i = Math.floor(x), j = Math.floor(y); const a = soft(x - i), b = soft(y - j); const p = dice(i, j, n) * (1 - a) + dice(i + 1, j, n) * a, q = dice(i, j + 1, n) * (1 - a) + dice(i + 1, j + 1, n) * a; return p * (1 - b) + q * b; }

/** What the painting needs to know of one place. `out`: how far past the land, uneven, so that nothing about it is straight. */
export function rimAt(s: Pick<GenesisScene, 'x0' | 'y0' | 'x1' | 'y1'>, x: number, y: number): { out: number; mist: number } {
  const dx = Math.max(s.x0 - x, 0, x - s.x1), dy = Math.max(s.y0 - y, 0, y - s.y1); const d = Math.hypot(dx, dy * 1.1); if (d <= 0) return { out: 0, mist: 0 };
  const out = Math.max(0, d + (noise(x / 170, y / 90, 1) - 0.5) * 150 * Math.min(1, d / 70)); const m = clamp((out - 40) / 900); return { out, mist: Math.min(1, soft(m) * 0.8 + m * 0.2 + (noise(x / 260, y / 120, 2) - 0.5) * 0.3 * Math.min(1, m * 5)) };
}
/** The crest of one hill after another, from the top down. */
const crest = (row: number, x: number): number => Math.round(row * ROW + (noise(x / 210, row * 3.7, 3) - 0.5) * 76 + (noise(x / 64, row * 5.1, 4) - 0.5) * 18);

/** The wood in the colour it has from far off, once for each step into the mist. */
function paled(make: (w: number, h: number) => Ctx, l: readonly Sprite[], mist: string, level: number): Sprite[] {
  return l.map((sp) => { const g = make(sp.c.width, sp.c.height); g.drawImage(sp.c, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = level / LEVELS; g.fillStyle = mist; g.fillRect(0, 0, sp.c.width, sp.c.height); return { c: g.canvas, ox: sp.ox, oy: sp.oy }; });
}

/** Paint it, a piece at a time. `make` gives an empty canvas: only the stage may have one. */
export function* finishEdge(s: GenesisScene, season: Season, make: (w: number, h: number) => Ctx, near: Ctx, rim: { x: number; y: number; k: number } = RIM): Generator<void, void, void> {
  const mist = MIST[season]; const W = s.layer.width, H = s.layer.height; // the ground as it is at the edge
  let r = 0, g0 = 0, b = 0; const spots = 24; for (let i = 0; i < spots; i++) { const k = i / spots; const at = i % 2 ? [k * W, i % 4 === 1 ? 170 : H - 170] : [i % 4 ? 170 : W - 170, k * H]; const d = near.getImageData(Math.floor(at[0]), Math.floor(at[1]), 1, 1).data; r += d[0]; g0 += d[1]; b += d[2]; }
  const green = `#${[r, g0, b].map((v) => Math.round(v / spots).toString(16).padStart(2, '0')).join('')}`; const pale = Array.from({ length: LEVELS + 1 }, (_, i) => Object.fromEntries(WOODS.map(([k]) => [k, i ? paled(make, s.pools[k], mist, i) : s.pools[k]])) as Record<string, Sprite[]>); yield;
  const big = make((rim.x * 2) / rim.k, (rim.y * 2) / rim.k); big.fillStyle = mist; big.fillRect(0, 0, big.canvas.width, big.canvas.height); big.setTransform(1 / rim.k, 0, 0, 1 / rim.k, rim.x / rim.k, rim.y / rim.k); big.imageSmoothingEnabled = true;
  near.setTransform(1, 0, 0, 1, -s.lx, -s.ly); near.imageSmoothingEnabled = false; const lx1 = s.lx + W, ly1 = s.ly + H;
  const river = s.map.river; const px = (p: readonly number[]): [number, number] => [(p[0] - p[1]) * 16, (p[0] + p[1]) * 8]; const ends = river.length > 1 ? ([[river[1], river[0]], [river[river.length - 2], river[river.length - 1]]] as const).map(([a, z]) => { const d = Math.hypot(z[0] - a[0], z[1] - a[1]) || 1; return [z, [z[0] + ((z[0] - a[0]) / d) * 70, z[1] + ((z[1] - a[1]) / d) * 70]] as [[number, number], [number, number]]; }) : [];
  const wet = (x: number, y: number): boolean => ends.some(([a, z]) => { const [ax, ay] = px(a), [zx, zy] = px(z); const dx = zx - ax, dy = (zy - ay) * 2; const k = clamp(((x - ax) * dx + (y - ay) * 2 * dy) / (dx * dx + dy * dy)); return Math.hypot(x - ax - dx * k, (y - ay) * 2 - dy * k) < 74; });
  const shut = (y: number, c: (g: Ctx) => void): void => { c(big); if (y > s.ly - 90 && y < ly1 + 90) c(near); };

  /* the hills, each lit along its crest and going down into the mist of the next hollow */
  const from = Math.floor(-rim.y / ROW) - 1, to = Math.ceil(rim.y / ROW) + 1;
  for (let row = from; row <= to; row++) {
    if ((row - from) % 6 === 5) yield; const tone = shade(green, -0.05 - 0.09 * dice(row, 9));
    for (let x = -rim.x; x < rim.x; x += STRIP) {
      const y = crest(row, x + 4), low = crest(row + 1, x + 4); if (low <= y) continue; const mid = (y + low) / 2; if (x > s.x0 && x < s.x1 && mid > s.y0 + 40 && mid < s.y1 - 40) continue; // nothing of it can be seen
      for (const [k0, k1, up, fog] of [[0, 0.1, 0.16, 0], [0.1, 0.4, 0.04, 0], [0.4, 0.72, -0.05, 0.1], [0.72, 1, -0.08, 0.26]] as const) {
        const a = Math.round(y + (low - y) * k0), z = Math.round(y + (low - y) * k1); if (z <= a) continue; const q = rimAt(s, x + 4, (a + z) / 2); const m = Math.min(1, q.mist + fog * Math.min(1, q.out / 260)); const col = mix(shade(tone, up), mist, m);
        big.fillStyle = col; big.fillRect(x, a, STRIP, z - a); const cover = clamp((q.out - 30) / 130); if (cover > 0 && x + STRIP > s.lx && x < lx1 && z > s.ly && a < ly1) { near.globalAlpha = cover; near.fillStyle = col; near.fillRect(x, a, STRIP, z - a); near.globalAlpha = 1; }
      }
    }
  }
  yield;
  /* the river goes on between them, a tile at a time, and is lost in the same mist */
  const rw = s.map.riverWidth; for (const [a, z] of ends) { const n = Math.hypot(z[0] - a[0], z[1] - a[1]); const ux = (z[0] - a[0]) / n, uy = (z[1] - a[1]) / n; const at = (k: number): [number, number] => { const o = Math.sin(k * 0.3) * 0.9 * Math.min(1, k / 9); return [a[0] + ux * k - uy * o, a[1] + uy * k + ux * o]; };
    for (let k = 0; k < n; k++) { const from2 = at(Math.max(0, k - 0.12)), to2 = at(k + 1); const [x, y] = px(from2); const { mist: m, out } = rimAt(s, x, y); if (m > 0.97) break; if (out <= 0) continue; for (const [w, col] of [[rw + 0.75, PAL.sand], [rw + 0.34, shade(PAL.sand, -0.12)], [rw, PAL.waterDeep], [rw * 0.76, PAL.water], [rw * 0.34, PAL.waterLight]] as const) shut(y, (c) => strip(c, [from2, to2], w, mix(col, mist, m))); }
  }
  yield;

  /* the wood on them, from the back to the front */
  const all = WOODS.reduce((n, [, k]) => n + k, 0); const i1 = Math.ceil(rim.x / GRID.x), j1 = Math.ceil(rim.y / GRID.y);
  for (let j = -j1; j <= j1; j++) {
    if ((j + j1) % 16 === 15) yield; const l: [number, number, number][] = []; for (let i = -i1; i <= i1; i++) l.push([i * GRID.x + (dice(i, j, 11) - 0.5) * GRID.x * 1.3, j * GRID.y + (dice(i, j, 12) - 0.5) * GRID.y * 1.6, i]); l.sort((a, z) => a[1] - z[1]);
    for (const [x, y, i] of l) {
      if (x > s.x0 - 6 && x < s.x1 + 6 && y > s.y0 - 4 && y < s.y1 + 4) continue; const q = rimAt(s, x, y); if (q.mist > 0.93 || wet(x, y)) continue;
      const row = Math.floor(y / ROW); let up = 1; for (let k = row - 1; k <= row + 2; k++) { const d = y - crest(k, x); if (d >= -3) up = d / ROW; } const thick = (0.42 + 0.4 * noise(x / 150, y / 80, 5)) * (up < 0.4 ? 1.25 : 0.62) * (1 - q.mist * 0.35); if (dice(i, j, 13) > thick) continue;
      let k = dice(i, j, 14) * all; let kind = WOODS[0][0]; for (const [name, n] of WOODS) { if (k < n) { kind = name; break; } k -= n; } const set = pale[Math.min(LEVELS, Math.round(q.mist * LEVELS))][kind]; const sp = set[Math.floor(dice(i, j, 15) * set.length)]; const bx = Math.round(x - sp.ox), by = Math.round(y - sp.oy);
      shut(y, (c) => c.drawImage(sp.c, bx, by));
    }
  }
  s.rim = { c: big.canvas, x: -rim.x, y: -rim.y, k: rim.k }; s.beyond = mist;
}
