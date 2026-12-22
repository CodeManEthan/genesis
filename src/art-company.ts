/**
 * People and what takes more than one of them, or more than a pair of hands:
 * somebody carried, a sledge, and the small signs over a head that say what is
 * going on between two people.
 *
 * Same rules as `art-people.ts`: the state is the caller's, `phase` is the only
 * thing that moves, and nobody is special.
 */
import { PAL, shade, type Ctx, type Pt } from './art.ts';
import { PENNANT_GOLD, drawPerson, plotter, type Look, type PersonState, type Plot } from './art-people.ts';

const CLOTH = '#e9d6b0';
const LINEN = '#fdf8ef';
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/* --------------------------------- carried -------------------------------- */

const TROUSER = '#3b3550';
const BOOT = shade(PAL.woodDark, -0.35);

/** The head of somebody who is not holding it up, 5px wide, hanging or lying. */
function limpHead(r: Plot, l: Look, x: number, y: number, hang: boolean): void {
  const hair = l.age === 'old' ? shade(l.hair, 0.72) : l.hair;
  const over = l.head === 'hood' ? l.coat : l.head === 'kerchief' || l.head === 'wool' || l.head === 'cap' ? l.trim : hair;
  r(x, y, 5, 5, l.skin);
  if (hang) {
    r(x, y + 3, 5, 3, over);
    r(x - 1, y, 2, 5, over);
    r(x + 3, y + 2, 1, 1, shade(l.skin, -0.5));
    if (l.head === 'long' || l.head === 'braid') r(x + 1, y + 6, 3, 4, hair);
    if (l.head === 'curls') r(x - 2, y + 2, 9, 5, hair);
  } else {
    r(x - 2, y - 1, 3, 5, over);
    r(x, y - 1, 2, 2, over);
    r(x + 3, y + 1, 2, 1, shade(l.skin, -0.5));
    if (l.head === 'curls') r(x - 4, y - 2, 5, 7, hair);
  }
}

export interface CarriedState {
  /** Who carries, and who is carried. */
  by: Look;
  who: Look;
  faceRight?: boolean;
  moving?: boolean;
  phase?: number;
  leader?: boolean | string;
}

/** Whoever carries, as `drawCarried` draws them, for `drawMarker`. */
export const carrier = (s: CarriedState): PersonState => ({
  look: s.by, faceRight: s.faceRight ?? true, moving: s.moving, phase: s.phase ?? 0, load: 'shoulder', leader: s.leader,
});

/**
 * Somebody carried by one: across the shoulders, legs down in front, head and
 * arms hanging behind. The anchor is the ground under whoever carries.
 */
export function drawCarried(ctx: Ctx, x: number, y: number, s: CarriedState): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const right = s.faceRight ?? true;
  const c = carrier(s);
  drawPerson(ctx, px, py, c);
  const r = plotter(ctx, px, py, right);
  const p = s.phase ?? 0;
  const a = s.moving ? (Math.floor((p - Math.floor(p)) * 8) / 8 + 1 / 16) * Math.PI * 2 : 0;
  const t = (s.moving && Math.abs(Math.sin(a)) < 0.5 ? -1 : 0) - (s.by.tall ?? 0);
  const sway = s.moving && Math.sin(a) > 0 ? 1 : 0;
  const w = s.who;
  const main = w.cut === 'vest' ? w.trim : w.coat;
  const skirt = w.cut === 'skirt' || w.cut === 'apron' || w.cut === 'robe' || w.cut === 'cloak';
  const arm = w.cut === 'tunic' ? w.skin : shade(w.coat, -0.28);
  const low = skirt ? main : TROUSER;
  // Laid across like a log: the head and an arm hang behind the carrier, the
  // legs hang in front, and there is daylight between each of them.
  r(-12, -14 + t, 2, 7 + sway, arm);
  r(-12, -7 + t + sway, 2, 3, w.skin);
  limpHead(r, w, -18, -17 + t + sway, true);
  r(-14, -19 + t, 17, 6, main);
  r(-13, -20 + t, 14, 1, shade(main, 0.24));
  r(-14, -14 + t, 17, 1, shade(main, -0.28));
  r(3, -19 + t, 9, 5, low);
  r(3, -19 + t, 9, 1, shade(low, 0.2));
  r(11, -18 + t, 3, 9 + sway, low);
  r(11, -9 + t + sway, 5, 3, BOOT);
  r(8, -15 + t, 2, 4, shade(low, -0.2));
  r(8, -11 + t, 4, 3, BOOT);
  // Both hands up to hold on: a wrist one side, a knee the other.
  const own = s.by.cut === 'tunic' ? s.by.skin : shade(s.by.coat, -0.28);
  r(2, -13 + t, 4, 2, own);
  r(5, -15 + t, 2, 3, s.by.skin);
  r(-5, -13 + t, 3, 2, own);
  r(-6, -15 + t, 2, 3, s.by.skin);
  // The carrier's face stays clear of all of it.
  ctx.save();
  ctx.beginPath();
  const hat = 8;
  ctx.rect(right ? px - 3 : px - 5, py - 21 + t - hat, 9, hat + 6);
  ctx.clip();
  drawPerson(ctx, px, py, { ...c, leader: undefined });
  ctx.restore();
}

export interface StretcherState {
  front: Look;
  back: Look;
  who: Look;
  moving?: boolean;
  phase?: number;
  leader?: boolean | string;
}

/** The two at the ends, as `drawStretcher` draws them, for `drawMarker`. */
export function stretcherPair(ax: number, bx: number, s: StretcherState): { front: PersonState; back: PersonState } {
  const right = ax >= bx;
  const phase = s.phase ?? 0;
  const one = (look: Look, p: number): PersonState => ({ look, faceRight: right, moving: s.moving, phase: p, act: undefined });
  return { front: { ...one(s.front, phase), leader: s.leader }, back: one(s.back, phase + 0.5) };
}

/**
 * Somebody carried by two, on a blanket between two poles. (ax, ay) is the
 * ground under the one ahead and (bx, by) under the one behind; 44px apart is
 * right. For level or gently sloping ground on the screen.
 */
export function drawStretcher(ctx: Ctx, ax: number, ay: number, bx: number, by: number, s: StretcherState): void {
  const pair = stretcherPair(ax, bx, s);
  const right = ax >= bx;
  const front = () => drawPerson(ctx, ax, ay, pair.front);
  const back = () => drawPerson(ctx, bx, by, pair.back);
  if (ay < by) { front(); back(); } else { back(); front(); }
  const x0 = Math.round(bx);
  const n = Math.round(Math.abs(ax - bx));
  const r = plotter(ctx, x0, Math.round(by), right);
  const rise = (i: number) => Math.round(((ay - by) * i) / Math.max(1, n)) - 10;
  // The far pole, the blanket sagging, the near pole over it.
  for (let i = -5; i <= n + 5; i++) r(i, rise(i) - 2, 1, 1, PAL.woodDark);
  for (let i = 6; i <= n - 6; i++) {
    const sag = Math.round(3 * Math.sin(((i - 6) / (n - 12)) * Math.PI));
    r(i, rise(i) - 1, 1, 3 + sag, i % 7 === 3 ? shade(LINEN, -0.18) : LINEN);
  }
  const w = s.who;
  const main = w.cut === 'vest' ? w.trim : w.coat;
  // Feet first, as they are carried; the head towards whoever comes behind.
  const mid = Math.round(n / 2);
  const at = (i: number, dy: number, ww: number, h: number, c: string) => r(mid + i, rise(mid + i) + dy, ww, h, c);
  limpHead((dx, dy, ww, h, c) => r(dx, dy, ww, h, c), w, mid - 12, rise(mid - 12) - 6, false);
  at(-7, -6, 10, 5, main);
  at(-6, -7, 7, 1, shade(main, 0.2));
  at(2, -5, 9, 4, w.cut === 'skirt' || w.cut === 'robe' || w.cut === 'apron' || w.cut === 'cloak' ? main : TROUSER);
  at(11, -7, 2, 5, BOOT);
  at(-5, -8, 2, 3, w.cut === 'tunic' ? w.skin : shade(w.coat, -0.28)); // an arm across the chest
  at(-3, -8, 5, 2, w.cut === 'tunic' ? w.skin : shade(w.coat, -0.28));
  at(2, -8, 2, 2, w.skin);
  for (let i = -5; i <= n + 5; i++) {
    r(i, rise(i), 1, 1, PAL.woodLight);
    r(i, rise(i) + 1, 1, 1, PAL.wood);
  }
  // Hands on the poles.
  r(n - 3, rise(n) - 1, 3, 3, s.front.skin);
  r(1, rise(0) - 1, 3, 3, s.back.skin);
}

/**
 * How long is left for somebody who is down: a ring on the ground round them,
 * running out clockwise from the top as `left` goes from 1 to 0. Coral on ink,
 * so it is not the marker. Paint it before them, on their anchor.
 */
export function drawDownRing(ctx: Ctx, x: number, y: number, left: number): void {
  const px = Math.round(x);
  const py = Math.round(y) - 2;
  const k = clamp01(left);
  const n = 72;
  const seen = new Set<string>();
  for (const pass of [0, 1]) {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
      const ex = px + Math.round(Math.cos(a) * 25);
      const ey = py + Math.round(Math.sin(a) * 11);
      if (!pass) {
        ctx.fillStyle = 'rgba(52,44,72,0.55)';
        const key = `${ex},${ey}`;
        if (!seen.has(key)) ctx.fillRect(ex, ey, 2, 2);
        seen.add(key);
      } else if (i / n < k) {
        ctx.fillStyle = '#ff7d6e';
        ctx.fillRect(ex, ey, 2, 2);
      }
    }
  }
}

/* ---------------------------------- sledge -------------------------------- */

export interface SledgeState {
  /** How full, 0 to 1. */
  load: number;
  goods?: 'logs' | 'sacks' | 'stone';
  /** Who pulls it by the rope. Absent is a sledge left standing. */
  look?: Look;
  faceRight?: boolean;
  moving?: boolean;
  phase?: number;
  leader?: boolean | string;
}

/** Whoever pulls, as `drawSledge` draws them, for `drawMarker`. */
export const sledgePuller = (s: SledgeState & { look: Look }): PersonState => ({
  look: s.look, faceRight: s.faceRight ?? true, moving: s.moving, phase: s.phase ?? 0, act: 'pull', leader: s.leader,
});

/**
 * A sledge on two runners that curl up in front, and whoever has the rope over
 * a shoulder. No wheel and low to the ground. The anchor is the ground under
 * the person, as with the handcart; the sledge lies 14 to 46px behind.
 */
export function drawSledge(ctx: Ctx, x: number, y: number, s: SledgeState): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const right = s.faceRight ?? true;
  const r = plotter(ctx, px, py, right);
  const load = clamp01(s.load);
  const goods = s.goods ?? 'logs';
  ctx.fillStyle = PAL.shadow;
  ctx.fillRect(right ? px - 47 : px + 15, py, 33, 2);
  const runner = (dy: number, c: string, d: string) => {
    r(-46, -2 + dy, 28, 2, c);
    r(-46, dy, 28, 1, d);
    // The curl: up and back over itself, higher than the bed.
    const curl: Pt[] = [[-18, -3], [-16, -4], [-15, -6], [-14, -8], [-14, -10], [-15, -12], [-17, -13]];
    for (const [dx, y0] of curl) { r(dx, y0 + dy, 2, 3, c); r(dx + 1, y0 + dy + 2, 1, 1, d); }
  };
  runner(-3, PAL.woodDark, shade(PAL.woodDark, -0.3));
  for (const p of [-43, -33, -23]) r(p, -8, 2, 6, PAL.woodDark);
  // The bed: slats, with gaps when there is nothing on it.
  r(-46, -9, 28, 1, PAL.woodDark);
  for (let i = 0; i < 6; i++) r(-46 + i * 5, -10, 3, 2, i & 1 ? PAL.wood : PAL.woodLight);
  if (load > 0) {
    if (goods === 'logs') {
      const rows = Math.max(1, Math.round(load * 3));
      for (let i = 0; i < rows; i++) {
        const inset = i * 3;
        const yy = -14 - i * 5;
        r(-45 + inset, yy, 26 - inset * 2, 5, PAL.wood);
        r(-45 + inset, yy, 26 - inset * 2, 1, PAL.woodLight);
        r(-45 + inset, yy + 4, 26 - inset * 2, 1, PAL.woodDark);
        r(-47 + inset, yy, 3, 5, PAL.woodLight);
        r(-46 + inset, yy + 1, 1, 3, PAL.wood);
      }
      for (const p of [-38, -26]) r(p, -10 - rows * 5, 1, rows * 5, CLOTH);
    } else {
      const spots: Pt[] = [[-44, -10], [-35, -10], [-27, -10], [-40, -18], [-31, -18]];
      for (const [sx, sy] of spots.slice(0, Math.max(1, Math.round(load * 5)))) {
        if (goods === 'sacks') {
          r(sx, sy - 7, 8, 7, CLOTH);
          r(sx + 1, sy - 8, 6, 1, CLOTH);
          r(sx + 6, sy - 7, 2, 7, shade(CLOTH, -0.2));
          r(sx + 3, sy - 10, 3, 2, shade(CLOTH, 0.3));
          r(sx + 3, sy - 8, 3, 1, PAL.woodDark);
        } else {
          r(sx, sy - 8, 8, 8, PAL.stone);
          r(sx, sy - 8, 8, 2, shade(PAL.stone, 0.24));
          r(sx + 6, sy - 6, 2, 6, PAL.stoneDark);
          r(sx, sy - 1, 8, 1, PAL.stoneDark);
        }
      }
    }
  }
  for (const p of [-43, -33, -23]) { r(p, -8, 2, 6, PAL.wood); r(p, -8, 1, 6, PAL.woodLight); }
  runner(0, PAL.woodLight, PAL.woodDark);
  // The rope: over the shoulder, or slack on the grass.
  if (s.look) {
    drawPerson(ctx, px, py, sledgePuller({ ...s, look: s.look }));
    for (let i = 0; i <= 15; i++) r(-14 + i, Math.round(-10 - (i * 3) / 15), 1, 1, i & 1 ? CLOTH : shade(CLOTH, -0.3));
  } else {
    for (let i = 0; i <= 14; i++) r(-13 + i, Math.round(-8 + Math.min(8, i * 1.4)) - (i > 9 ? i - 9 : 0) % 3, 1, 1, i & 1 ? CLOTH : shade(CLOTH, -0.3));
  }
}

/* ---------------------------------- signs --------------------------------- */

/**
 * A small balloon over somebody's head. `talk` is three dots that come one by
 * one; `lead` is the leader's pennant, asked for and not yet given. The anchor
 * is the tail's end: `markerTip` of whoever says it is the right place.
 * `right` is the side it leans to. Give it to `shine` as well to read it at night.
 */
export function drawBalloon(ctx: Ctx, x: number, y: number, what: 'talk' | 'lead', phase = 0, right = true): void {
  const r = plotter(ctx, Math.round(x), Math.round(y), right);
  const wide = what === 'talk' ? 17 : 19;
  const high = what === 'talk' ? 9 : 16;
  const top = -high - 4;
  r(-3, top - 1, wide, high + 2, PAL.ink);
  r(-4, top, wide + 2, high, PAL.ink);
  r(-3, top, wide, high, LINEN);
  r(0, -5, 5, 2, PAL.ink);
  r(0, -3, 3, 2, PAL.ink);
  r(0, -1, 1, 1, PAL.ink);
  r(1, -5, 3, 2, LINEN);
  r(1, -3, 1, 1, LINEN);
  if (what === 'talk') {
    const n = 1 + (Math.floor(phase * 2.5) % 3);
    for (let i = 0; i < 3; i++) r(i * 5 - 1, top + 3, 3, 3, i < n ? PAL.ink : '#cfc8d8');
    return;
  }
  r(1, top + 2, 1, 13, PAL.woodDark);
  for (let i = 0; i < 11; i++) {
    const open = i > 7 ? i - 7 : 0;
    r(2 + i, top + 2, 1, 4 - open, PENNANT_GOLD);
    r(2 + i, top + 5 + open, 1, 4 - open, shade(PENNANT_GOLD, -0.2));
  }
}
