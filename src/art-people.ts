/**
 * People carrying and working.
 *
 * Everybody is drawn by the same code to the same frame: a grown person is 24px
 * tall with one-pixel features. Nobody has a mark of their own. Who leads is a
 * pennant, and who is being controlled is `drawMarker` in `marker.ts`; both are
 * put on from outside and can move to anybody.
 *
 * Every state comes from the caller: what is carried, how deep the water is,
 * whether the torch burns, who leads. Nothing here keeps a clock or a random
 * number. `phase` is the only thing that moves a figure:
 *
 *   walking    cycles of two steps, fed by ground covered
 *   working    one cycle is one swing, or one handful
 *   resting    seconds, for a breath
 *
 * The anchor of a figure is the ground between its feet. Nothing here touches
 * the DOM; it all paints straight into the frame buffer.
 */
import { PAL, shade, type Ctx } from './art.ts';

/* --------------------------------- looks --------------------------------- */

/** What is on the head, which is what tells two people apart at phone size. */
export type HeadWear =
  | 'straw' | 'hood' | 'cap' | 'kerchief' | 'topknot'
  | 'crop' | 'long' | 'curls' | 'braid' | 'bald' | 'wool' | 'felt';
/** The outline from the shoulders down. */
export type Cut =
  | 'coat' | 'cloak' | 'jacket' | 'skirt' | 'tunic'
  | 'apron' | 'vest' | 'robe' | 'poncho';
/** `small` is a child of about four, `child` one of about ten. */
export type Age = 'small' | 'child' | 'grown' | 'old';

export interface Look {
  head: HeadWear;
  cut: Cut;
  coat: string;
  /** Belt, scarf, hat band, kerchief: the second colour. */
  trim: string;
  skin: string;
  /** Hair when grown. Somebody old has gone grey from it by themselves. */
  hair: string;
  beard?: boolean;
  /** A band of the second colour round the neck. */
  scarf?: boolean;
  /** Extra leg, in pixels: 1 is tall, -1 is short. */
  tall?: number;
  /** Absent is grown. Change it and nothing else, and they are the same person
   * at another age. */
  age?: Age;
}

/**
 * Five people to begin with, no one of them special. Each differs from the
 * other four in headwear, outline AND colour, so losing any one of the three (a
 * hat behind a branch, colour at night) still leaves two. For more people than
 * this, ask `townLooks` in `townsfolk.ts`.
 */
export const LOOKS = {
  /** Straw brim and a long oatmeal coat. */
  straw: {
    head: 'straw', cut: 'coat', coat: '#d8c6a4', trim: '#3f8f7a',
    skin: '#f7e2c8', hair: '#8a5a3a', scarf: true,
  },
  /** Pointed hood and a green cloak to the shins. */
  hood: {
    head: 'hood', cut: 'cloak', coat: '#2f7f68', trim: '#c9e07a',
    skin: '#e9c39c', hair: '#4a3226',
  },
  /** Flat cap, full dark beard, broad ochre jacket. */
  cap: {
    head: 'cap', cut: 'jacket', coat: '#e0a040', trim: '#6b4a32',
    skin: '#f1d0ae', hair: '#5a3421', beard: true, tall: -1,
  },
  /** Rose kerchief, blue dress to the ground. */
  kerchief: {
    head: 'kerchief', cut: 'skirt', coat: '#4f86c6', trim: '#f58a7a',
    skin: '#d9a67c', hair: '#3b2a24',
  },
  /** Bare head with a knot of black hair, tall, violet tunic and bare arms. */
  topknot: {
    head: 'topknot', cut: 'tunic', coat: '#8f6fd1', trim: '#f0c75e',
    skin: '#9a6846', hair: '#2b2230', tall: 1,
  },
} as const satisfies Record<string, Look>;

export type LookName = keyof typeof LOOKS;

/** How much of a grown body each age has below the chin. The head is always
 * the grown one, which is what makes the short ones children. */
const BODY: Record<Age, number> = { small: 0.5, child: 0.74, grown: 1, old: 1 };
export const bodyOf = (l: Look): number => BODY[l.age ?? 'grown'];

const isOld = (l: Look) => l.age === 'old';
const hairOf = (l: Look) => (isOld(l) ? shade(l.hair, 0.72) : l.hair);
const hasSkirt = (l: Look) => l.cut === 'skirt' || l.cut === 'apron' || l.cut === 'robe';
const hasTails = (l: Look) => l.cut === 'cloak' || l.cut === 'coat';

/* --------------------------------- state --------------------------------- */

export type PersonView = 'side' | 'front' | 'back';

/** What the whole body is doing. Absent is upright: standing or walking. */
export type PersonAct =
  | 'chop' | 'gather' | 'hammer' | 'pull' | 'pole'
  | 'sleep' | 'sit' | 'tired' | 'hurt'
  | 'wave' | 'point' | 'warm' | 'talk' | 'ask' | 'eat' | 'down'
  | 'dig' | 'prise';

/** What is being carried. `shoulder` is the arm up with nothing on it: the
 * pose for one end of something longer than one person. */
export type PersonLoad = 'log' | 'sticks' | 'sack' | 'pack' | 'frame' | 'fish' | 'shoulder';

/** Poses that are only drawn from the side. */
const SIDE_ONLY: readonly (PersonAct | undefined)[] = ['hurt', 'pull', 'pole', 'warm', 'talk', 'ask', 'dig', 'prise'];

export interface PersonState {
  look: Look;
  faceRight?: boolean;
  /** Upright and unhurt only; every piece of work is seen from the side. */
  view?: PersonView;
  moving?: boolean;
  phase?: number;
  act?: PersonAct;
  load?: PersonLoad;
  /** A torch in the off hand: 0 is out, 1 is burning. Absent is no torch. */
  torch?: number;
  /** How much is tied to a pack `frame`, 0 to 1. Absent is full. */
  full?: number;
  /** A spear: `up` with its butt on the ground, `level` in both hands, point
   * first. Standing or walking, with no load and no torch. */
  spear?: 'up' | 'level';
  /** A boar's hide or a wolf's pelt over the shoulders. Upright or sitting. */
  worn?: 'hide' | 'pelt';
  /** Dripping, 0 to 1: dark cloth, drops, and a pool under them. */
  wet?: number;
  /** Gathering long grass, with a sheaf beside them in place of a basket and berries. */
  grass?: 1;
  /** How deep they stand. The anchor is then the water's surface. */
  wade?: 'knee' | 'waist';
  /** A pennant on their back: `true` for gold, or its colour. */
  leader?: boolean | string;
}

/** Pixels of a person below the surface, at each depth. */
export const WADE = { knee: 5, waist: 11 } as const;

export const PENNANT_GOLD = '#ffd24a';
export const FLAME = { deep: '#f2762f', mid: '#ff9a4d', pale: '#ffd98a', heart: '#fff6d8' } as const;

const CLOTH = '#e9d6b0';
const LINEN = '#fdf8ef';
const BLOOD = '#c4303a';

/** A rect in the figure's own frame: +x is the way they face. */
export interface Plot {
  (dx: number, dy: number, w: number, h: number, color: string): void;
  /** On a child: a full-size frame for the head whose face is at (hx, hy). */
  headAt?: (hx: number, hy: number) => Plot;
}

export const plotter = (ctx: Ctx, px: number, py: number, right: boolean): Plot =>
  (dx, dy, w, h, color) => {
    if (w <= 0 || h <= 0) return;
    ctx.fillStyle = color;
    ctx.fillRect(right ? px + dx : px - dx - w + 1, py + dy, w, h);
  };

/** The same frame for the body of somebody of any age: a child's is squeezed
 * towards the anchor, edge by edge, so that nothing parts company. */
function bodyPlot(ctx: Ctx, px: number, py: number, right: boolean, l: Look): Plot {
  const raw = plotter(ctx, px, py, right);
  const k = bodyOf(l);
  if (k === 1) return raw;
  const kx = (k + 1) / 2 - 0.06;
  const r: Plot = (dx, dy, w, h, color) => {
    const x0 = Math.round(dx * kx);
    const y0 = Math.round(dy * k);
    raw(x0, y0, Math.max(1, Math.round((dx + w) * kx) - x0), Math.max(1, Math.round((dy + h) * k) - y0), color);
  };
  r.headAt = (hx, hy) => {
    const ox = Math.round((hx + 2.5) * kx - 2.5) - hx;
    const oy = Math.round((hy + 5) * k) - 5 - hy;
    return (dx, dy, w, h, color) => raw(dx + ox, dy + oy, w, h, color);
  };
  return r;
}

/** 0..1 of a phase, for either sign. */
const frac = (p: number) => p - Math.floor(p);

/* --------------------------------- timber --------------------------------- */

/**
 * A round timber between two points, `th` pixels thick, lit along its upper
 * edge. (x0, y0) is the near end and shows its pale grain. Used for every log
 * that is carried, felled or lashed, so they are all the same timber.
 */
export function drawBeam(
  ctx: Ctx,
  x0: number, y0: number, x1: number, y1: number,
  th: number,
  bark: string = PAL.wood,
  grain: string = PAL.woodLight
): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const flat = Math.abs(dx) >= Math.abs(dy);
  const n = Math.max(1, Math.round(Math.max(Math.abs(dx), Math.abs(dy))));
  const dark = shade(bark, -0.34);
  const lit = shade(bark, 0.24);
  const half = Math.floor(th / 2);
  const low = Math.max(1, Math.round(th / 3));
  for (let i = 0; i <= n; i++) {
    const x = Math.round(x0 + (dx * i) / n);
    const y = Math.round(y0 + (dy * i) / n);
    const cut = i < 2;
    const put = (at: number, len: number, color: string) => {
      ctx.fillStyle = color;
      if (flat) ctx.fillRect(x, y - half + at, 1, len);
      else ctx.fillRect(x - half + at, y, len, 1);
    };
    put(0, th, cut ? grain : i % 9 === 5 ? shade(bark, -0.16) : bark);
    if (cut) {
      if (i === 1 && th > 3) put(1, th - 2, shade(grain, -0.2));
    } else {
      put(0, 1, lit);
      put(th - low, low, dark);
    }
  }
}

/* ---------------------------------- flame --------------------------------- */

/** A small flame standing on (x, y), `h` pixels high. Four frames a cycle. */
export function drawFlame(ctx: Ctx, x: number, y: number, h: number, phase: number): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const f = Math.floor(frac(phase) * 4);
  const lean = [0, 1, 0, -1][f];
  const top = Math.max(3, Math.round(h + [0, 1, -1, 0][f]));
  const w = Math.max(3, Math.round(h * 0.55) | 1);
  for (let i = 0; i < top; i++) {
    const k = i / top;
    const ww = Math.max(1, Math.round(w * (k < 0.35 ? 0.7 + k : (1 - k) * 1.5)));
    const off = k > 0.55 ? lean : 0;
    ctx.fillStyle = k > 0.7 ? FLAME.deep : FLAME.mid;
    ctx.fillRect(px - (ww >> 1) + off, py - i - 1, ww, 1);
    if (ww > 2 && k < 0.62) {
      const iw = Math.max(1, ww - 2);
      ctx.fillStyle = k < 0.3 ? FLAME.heart : FLAME.pale;
      ctx.fillRect(px - (iw >> 1) + off, py - i - 1, iw, 1);
    }
  }
}

/** A torch by itself, its foot at (x, y): in somebody's hand or in the ground. */
export function drawTorch(ctx: Ctx, x: number, y: number, lit: number, phase = 0, len = 9, flameOnly = false): void {
  const px = Math.round(x);
  const py = Math.round(y);
  if (!flameOnly) {
    ctx.fillStyle = PAL.woodDark;
    ctx.fillRect(px, py - len, 2, len);
  }
  if (lit > 0) {
    ctx.fillStyle = FLAME.deep;
    ctx.fillRect(px - 1, py - len - 3, 4, 4);
    drawFlame(ctx, px + 1, py - len - 1, 5 + 4 * Math.min(1, lit), phase);
    return;
  }
  // Out: the rag it is wound with, burnt ragged at the top, and a last wisp.
  const put = (dx: number, dy: number, w: number, h: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(px + dx, py - len + dy, w, h);
  };
  put(-1, -4, 4, 5, CLOTH);
  put(-1, -2, 4, 1, shade(CLOTH, -0.34));
  put(-1, 0, 4, 1, shade(CLOTH, -0.34));
  put(-1, -6, 4, 3, '#2f2a3c');
  put(0, -7, 2, 1, '#2f2a3c');
  put(2, -5, 1, 1, '#7d7686');
  put(1, -10, 1, 2, 'rgba(232,228,238,0.8)');
  put(2, -13, 1, 2, 'rgba(232,228,238,0.55)');
}

/** The foot of a carried torch, from the anchor and facing right. */
function torchFoot(s: PersonState): [dx: number, dy: number] {
  const k = bodyOf(s.look);
  const [dx, dy] = grownTorchFoot(s);
  return k === 1 ? [dx, dy] : [Math.round(dx * ((k + 1) / 2)), Math.round(dy * k)];
}
function grownTorchFoot(s: PersonState): [dx: number, dy: number] {
  if (s.act === 'sit') return [8, -5];
  if (s.act === 'tired') return [8, -9];
  const phase = s.phase ?? 0;
  const rise = strideOf(!!s.moving, phase).bob + breathOf(s) - (s.look.tall ?? 0);
  const side = (s.view ?? 'side') === 'side';
  return [side ? 8 : 7, -11 + rise + (s.wade ? WADE[s.wade] : 0)];
}
const TORCH_LEN = 11;

const breathOf = (s: PersonState): number =>
  !s.moving && Math.sin((s.phase ?? 0) * 1.9) > 0.6 ? 1 : 0;

/** The middle of a carried torch's flame, from the person's anchor. The pool of
 * light belongs on the ground under them; this is for a glow or a spark. */
export function torchAt(s: PersonState): [dx: number, dy: number] {
  const [dx, dy] = torchFoot(s);
  return [(s.faceRight ?? true) ? dx + 1 : -dx, dy - TORCH_LEN - 5];
}

const isLow = (s: PersonState): boolean =>
  s.act === 'sleep' || s.act === 'sit' || s.act === 'eat' || s.act === 'down';

/** The pennant where `drawPerson` puts it for somebody at (px, py). */
function leaderPole(ctx: Ctx, px: number, py: number, s: PersonState): void {
  const right = s.faceRight ?? true;
  const flag = s.leader === true ? PENNANT_GOLD : s.leader;
  if (!flag) return;
  const phase = s.phase ?? 0;
  const low = isLow(s);
  if (s.wade && !low) {
    drawPennant(ctx, px - (right ? 6 : -6), py + 6, flag, !right, phase);
    return;
  }
  const back = low ? 11 : s.load === 'pack' || s.load === 'sack' || s.load === 'frame' ? 14 : 6;
  drawPennant(ctx, px - (right ? back : -back), py - (low ? 0 : 5), flag, !right, phase, low ? 30 : 32);
}

/** Only the flame of whatever torch this person carries, exactly where
 * `drawPerson` put it, and a leader's pennant, dimly: draw it again over the
 * dark. */
export function drawPersonShine(ctx: Ctx, x: number, y: number, s: PersonState): void {
  if (s.leader) {
    // Dimmer than by day, so that it does not pass for a lamp.
    ctx.save();
    ctx.globalAlpha *= 0.6;
    leaderPole(ctx, Math.round(x), Math.round(y), s);
    ctx.restore();
  }
  if (!s.torch || !holdsTorch(s)) return;
  const [dx, dy] = torchFoot(s);
  const px = Math.round(x) + ((s.faceRight ?? true) ? dx : -dx - 1);
  drawTorch(ctx, px, Math.round(y) + dy, s.torch, (s.phase ?? 0) * 2, TORCH_LEN, true);
}

/** Both hands are taken in the other poses, so no torch is drawn in them. */
const holdsTorch = (s: PersonState): boolean =>
  s.torch !== undefined && (s.act === undefined || s.act === 'sit' || s.act === 'tired');

/* ---------------------------------- heads --------------------------------- */

/** `hx`, `hy` is the top left of the 5x5 face, in the figure's own frame. */
function head(
  r: Plot, l: Look, hx: number, hy: number, view: PersonView,
  shut = false, bare = false
): void {
  if (r.headAt) r = r.headAt(hx, hy);
  const { skin, coat, trim } = l;
  const hair = hairOf(l);
  const skinDark = shade(skin, -0.12);
  const wear = bare ? 'bare' : l.head;
  const side = view === 'side';
  const back = view === 'back';

  if (wear === 'curls') {
    // All round the face, wider than any hat but the straw one.
    r(hx - 2, hy - 3, side ? 7 : 9, 7, hair);
    r(hx - 1, hy - 4, side ? 5 : 7, 1, hair);
    r(hx - 3, hy - 1, 1, 4, hair);
    if (!side) r(hx + 7, hy - 1, 1, 4, hair);
  }
  if (wear === 'long' && !back) {
    if (side) r(hx - 2, hy, 3, 10, hair);
    else {
      r(hx - 2, hy, 9, 9, hair);
      r(hx - 2, hy + 8, 9, 1, shade(hair, -0.24));
    }
  }
  if (wear === 'topknot') r(side ? hx - 2 : hx + 1, hy - 4, 3, 3, hair);
  r(hx, hy, 5, 5, back && wear !== 'bald' ? hair : skin);
  if (back) r(hx + 1, hy + 4, 3, 1, skinDark);
  else if (side) {
    if (wear !== 'bald') r(hx, hy, 2, 4, hair);
    r(hx + 5, hy + 2, 1, 1, skinDark);
    if (!shut) r(hx + 3, hy + 2, 1, 1, PAL.ink);
    else r(hx + 3, hy + 3, 2, 1, skinDark);
    if (l.beard) {
      r(hx, hy + 3, 5, 2, hair);
      r(hx + 2, hy + 5, 3, 2, hair);
    }
  } else {
    if (wear !== 'kerchief' && wear !== 'bald') {
      r(hx, hy, 1, 2, hair);
      r(hx + 4, hy, 1, 2, hair);
    }
    if (!shut) {
      r(hx + 1, hy + 2, 1, 1, PAL.ink);
      r(hx + 3, hy + 2, 1, 1, PAL.ink);
    } else {
      r(hx, hy + 2, 2, 1, shade(skin, -0.5));
      r(hx + 3, hy + 2, 2, 1, shade(skin, -0.5));
    }
    if (l.beard) {
      r(hx, hy + 3, 5, 2, hair);
      r(hx + 1, hy + 5, 3, 2, hair);
    }
  }

  switch (wear) {
    case 'straw':
      r(hx - 3, hy - 1, 11, 1, trimStraw);
      r(hx - 2, hy, 9, 1, shade(trimStraw, -0.3));
      r(hx - 1, hy - 4, 7, 3, trimStraw);
      r(hx - 1, hy - 2, 7, 1, trim);
      r(hx + 5, hy - 4, 1, 2, shade(trimStraw, -0.18));
      break;
    case 'hood': {
      const d = shade(coat, -0.26);
      const t = shade(coat, 0.16);
      if (side) {
        r(hx - 1, hy - 2, 5, 1, t);
        r(hx - 2, hy - 1, 7, 2, coat);
        r(hx - 2, hy + 1, 3, 5, coat);
        r(hx - 4, hy - 1, 2, 3, d);
        r(hx - 5, hy + 1, 1, 2, d);
        r(hx + 4, hy + 1, 1, 1, trim);
      } else {
        r(hx + 1, hy - 4, 3, 1, t);
        r(hx, hy - 3, 5, 1, t);
        r(hx - 1, hy - 2, 7, 2, coat);
        r(hx - 2, hy, 2, 6, coat);
        r(hx + 5, hy, 2, 6, d);
        if (back) {
          r(hx, hy, 5, 5, coat);
          r(hx - 1, hy - 1, 1, 6, t);
          // The point of it hanging down, and the shadow where it ends.
          r(hx - 1, hy + 5, 7, 1, trim);
          r(hx + 1, hy + 6, 3, 2, d);
          r(hx + 2, hy + 8, 1, 2, d);
        } else r(hx, hy, 5, 1, d);
      }
      break;
    }
    case 'cap':
      r(hx - 1, hy - 3, 6, 1, shade(trim, 0.22));
      r(hx - 2, hy - 2, 8, 2, trim);
      if (side) r(hx + 4, hy, 4, 1, shade(trim, -0.3));
      else if (!back) r(hx - 1, hy, 7, 1, shade(trim, -0.3));
      break;
    case 'kerchief': {
      const d = shade(trim, -0.16);
      r(hx, hy - 2, 5, 1, trim);
      r(hx - 1, hy - 1, 7, 2, trim);
      // Pale dots, so that it is cloth and not hair.
      r(hx, hy - 1, 1, 1, LINEN);
      r(hx + 3, hy - 1, 1, 1, LINEN);
      if (side) {
        r(hx - 1, hy + 1, 3, 4, trim);
        r(hx - 1, hy + 4, 3, 1, d);
        r(hx - 3, hy + 3, 2, 3, d);
      } else if (back) {
        r(hx - 1, hy + 1, 7, 3, trim);
        r(hx + 1, hy + 4, 3, 3, d);
      } else {
        r(hx - 1, hy + 1, 1, 4, trim);
        r(hx + 5, hy + 1, 1, 4, d);
        r(hx + 1, hy + 5, 3, 2, d); // the knot, under the chin
      }
      break;
    }
    case 'topknot':
      r(hx, hy - 1, 5, 2, hair);
      r(side ? hx - 1 : hx + 1, hy - 2, 3, 1, trim);
      break;
    case 'crop':
      // Cut short and flat, with a parting.
      r(hx, hy - 2, 5, 1, shade(hair, 0.2));
      r(hx - 1, hy - 1, 6, 2, hair);
      if (back) r(hx, hy + 1, 5, 2, hair);
      break;
    case 'long':
      r(hx, hy - 2, 5, 1, shade(hair, 0.24));
      r(hx - 1, hy - 1, 7, 2, hair);
      r(hx - 1, hy, 6, 1, trim); // a band across the brow
      if (back) {
        r(hx - 1, hy + 1, 7, 9, hair);
        r(hx - 1, hy + 9, 7, 1, shade(hair, -0.24));
        r(hx + 2, hy + 1, 1, 8, shade(hair, -0.16));
      }
      break;
    case 'curls': {
      const h = shade(hair, 0.22);
      r(hx, hy - 4, 2, 1, h);
      r(hx + 3, hy - 3, 1, 1, h);
      r(hx - 2, hy - 2, 1, 1, h);
      if (back) {
        r(hx - 1, hy, 7, 5, hair);
        r(hx + 1, hy, 1, 1, h);
        r(hx + 4, hy + 2, 1, 1, h);
      } else if (!side) r(hx, hy - 1, 5, 1, hair);
      break;
    }
    case 'braid':
      r(hx, hy - 2, 5, 1, shade(hair, 0.2));
      r(hx - 1, hy - 1, 6 + (side ? 0 : 1), 2, hair);
      if (side) {
        r(hx - 2, hy + 2, 2, 2, hair);
        r(hx - 3, hy + 4, 2, 7, hair);
        r(hx - 3, hy + 6, 2, 1, shade(hair, -0.3));
        r(hx - 3, hy + 10, 2, 2, trim);
      } else if (back) {
        r(hx + 1, hy + 4, 3, 8, hair);
        r(hx + 1, hy + 6, 3, 1, shade(hair, -0.3));
        r(hx + 1, hy + 9, 3, 1, shade(hair, -0.3));
        r(hx + 1, hy + 11, 3, 2, trim);
      } else {
        r(hx + 5, hy + 1, 2, 8, hair);
        r(hx + 5, hy + 4, 2, 1, shade(hair, -0.3));
        r(hx + 5, hy + 8, 2, 2, trim);
      }
      break;
    case 'bald':
      r(hx, hy - 1, 5, 1, skin);
      r(hx + 1, hy - 1, 2, 1, shade(skin, 0.4)); // the shine on it
      if (side) r(hx - 1, hy + 1, 2, 3, hair);
      else if (back) r(hx - 1, hy + 2, 7, 2, hair);
      else {
        r(hx - 1, hy + 1, 1, 3, hair);
        r(hx + 5, hy + 1, 1, 3, hair);
      }
      break;
    case 'wool':
      // Knitted, turned up at the brow, with a bobble.
      r(hx + 1, hy - 6, 3, 2, LINEN);
      r(hx, hy - 4, 5, 1, trim);
      r(hx - 1, hy - 3, 7, 2, trim);
      r(hx - 1, hy - 1, 7, 2, LINEN);
      r(hx - 1, hy, 7, 1, shade(LINEN, -0.16));
      break;
    case 'felt':
      // Tall and dark, with a narrow level brim.
      r(hx, hy - 6, 5, 5, trim);
      r(hx, hy - 6, 5, 1, shade(trim, 0.24));
      r(hx, hy - 2, 5, 1, LINEN);
      r(hx - 2, hy - 1, 9, 1, trim);
      r(hx - 2, hy, 9, 1, shade(trim, -0.3));
      break;
    case 'bare':
      r(hx, hy - 1, 5, 2, hair);
      r(hx - 1, hy, 1, 3, hair);
      break;
  }
}
const trimStraw = '#ffe9a8';

/** A bandage round a bare head, with the mark coming through it. */
function bandage(r: Plot, hx: number, hy: number): void {
  r(hx - 1, hy, 7, 2, LINEN);
  r(hx - 2, hy + 1, 1, 3, LINEN);
  r(hx + 2, hy, 2, 2, BLOOD);
}

/* ---------------------------------- body ---------------------------------- */

const TROUSER = PAL.ink;
const TROUSER_FAR = shade(PAL.ink, -0.2);
const BOOT = shade(PAL.woodDark, -0.35);

interface Stride { sn: number; cs: number; bob: number; moving: boolean }

function strideOf(moving: boolean, phase: number): Stride {
  // Eight frames a cycle for everybody, so two people walk in one step.
  const a = moving ? (Math.floor(frac(phase) * 8) / 8 + 1 / 16) * Math.PI * 2 : 0;
  const sn = moving ? Math.sin(a) : 0;
  const cs = moving ? Math.cos(a) : 0;
  return { sn, cs, bob: moving && Math.abs(sn) < 0.5 ? -1 : 0, moving };
}

function legSide(r: Plot, up: number, bob: number, reach: number, lift: number, cloth: string): void {
  const fx = Math.round(reach);
  const mid = Math.round(reach / 2);
  r(-1, -7 + bob - up, 2, 3 + up, cloth);
  r(mid - 1, -5 + bob, 2, 3 - bob - lift, cloth);
  r(fx - 1, -2 - lift, 3, 2, BOOT);
}

function legs(r: Plot, l: Look, view: PersonView, s: Stride): void {
  const up = l.tall ?? 0;
  if (view === 'side') {
    if (s.moving) {
      legSide(r, up, s.bob, -4 * s.sn, s.cs < -0.3 ? 2 : 0, TROUSER_FAR);
      legSide(r, up, s.bob, 4 * s.sn, s.cs > 0.3 ? 2 : 0, TROUSER);
    } else {
      legSide(r, up, 0, -1, 0, TROUSER_FAR);
      legSide(r, up, 0, 1, 0, TROUSER);
    }
    return;
  }
  const one = (dx: number, k: number, c: number) => {
    // Under a long hem a boot lifted by two would be gone.
    const lift = s.moving && c > 0.3 ? (l.cut === 'cloak' || hasSkirt(l) ? 0 : 1) : 0;
    const fy = s.moving ? Math.round((view === 'back' ? -1 : 1) * k * 1.4) : 0;
    r(dx, -6 + s.bob - up, 2, 5 - s.bob - lift + fy + up, TROUSER);
    r(dx, -2 - lift + fy, 2, 2, BOOT);
  };
  one(-2, s.sn, s.cs);
  one(1, -s.sn, -s.cs);
}

/** Shoulders to hem. `t` is the row offset every part above the hip shares. */
function torso(r: Plot, l: Look, view: PersonView, t: number, s: Stride, lean = 0): void {
  const { trim } = l;
  const coat = l.cut === 'vest' ? l.trim : l.coat;
  const lit = shade(coat, 0.2);
  const dark = shade(coat, -0.24);
  const deep = shade(coat, -0.42);
  const side = view === 'side';
  const flare = s.moving && Math.abs(s.sn) > 0.5 ? 1 : 0;
  const sway = s.moving ? (s.sn > 0.5 ? 1 : s.sn < -0.5 ? -1 : 0) : 0;
  /** Skirts and hems hang from the hip, so they do not bob with the chest. */
  const hem = (top: number, h: number, w0: number, w1: number, c: string, c2: string) => {
    for (let i = 0; i < h; i++) {
      const w = Math.round(w0 + ((w1 - w0) * i) / Math.max(1, h - 1)) + (side ? flare : Math.abs(sway));
      const x = side ? -Math.ceil(w / 2) - (flare ? 1 : 0) : -Math.floor(w / 2) + (sway < 0 ? -1 : 0);
      r(x, top + i, w, 1, i === h - 1 ? c2 : c);
    }
  };
  if (l.cut === 'coat') hem(-8 + t, 3, side ? 7 : 9, side ? 7 : 9, dark, deep);
  if (l.cut === 'cloak') hem(-10 + t, 7, side ? 7 : 8, side ? 10 : 11, dark, deep);
  if (l.cut === 'skirt' || l.cut === 'apron') hem(-9 + t, 8 - Math.min(0, t), side ? 6 : 7, side ? 9 : 10, coat, dark);
  if (l.cut === 'robe') hem(-9 + t, 8 - Math.min(0, t), side ? 7 : 8, side ? 7 : 8, coat, trim);
  if (l.cut === 'tunic') hem(-8 + t, 2, side ? 6 : 7, side ? 6 : 7, dark, trim);
  if (l.cut === 'jacket') hem(-8 + t, 2, side ? 7 : 9, side ? 7 : 9, coat, dark);

  const broad = l.cut === 'jacket' ? 1 : 0;
  if (side) {
    r(-3 + lean, -15 + t, 6 + broad, 4, coat);
    r(-3, -11 + t, 6 + broad, 4, coat);
    r(-3 + lean, -15 + t, 1, 4, dark);
    r(-3, -11 + t, 1, 3, dark);
    r(2 + broad + lean, -14 + t, 1, 3, lit);
  } else {
    r(-3 - broad, -15 + t, 7 + broad * 2, 7, coat);
    r(3 + broad, -15 + t, 1, 7, dark);
    r(-3 - broad, -14 + t, 1, 5, lit);
  }
  if (l.cut === 'poncho') {
    // A blanket with a hole in it: out past the elbows, and a stripe round it.
    for (let i = 0; i < 10; i++) {
      const w = (side ? 7 : 9) + (i >> 1);
      const x = side ? -Math.ceil(w / 2) : -(w >> 1);
      r(x, -15 + t + i, w, 1, i === 5 || i === 6 ? trim : i === 9 ? dark : coat);
      r(x, -15 + t + i, 1, 1, side ? dark : lit);
    }
  } else if (l.cut !== 'cloak') {
    r(side ? -3 : -3 - broad, -9 + t, (side ? 6 : 7) + broad * (side ? 1 : 2), 1, l.cut === 'skirt' || l.cut === 'robe' ? trim : PAL.woodDark);
  } else {
    if (view !== 'back') r(side ? 1 : 0, -14 + t, 1, 10, trim);
    else {
      // From behind: two folds and a pale hem, so it is cloth with somebody in it.
      r(-2, -7 + t, 1, 4, deep);
      r(2, -7 + t, 1, 4, deep);
      r(-5, -4 + t, 11, 1, trim);
    }
  }
  if (view === 'front' && l.cut === 'coat') r(0, -14 + t, 1, 5, dark);
  if (l.cut === 'apron' && view !== 'back') {
    // Bib and front, pale, over the dress.
    r(side ? 0 : -2, -13 + t, side ? 3 : 5, 4, LINEN);
    r(side ? 0 : -3, -9 + t, side ? 4 : 7, 7 - Math.min(0, t), LINEN);
    r(side ? 0 : -3, -3, side ? 4 : 7, 1, trim);
  }
  if (l.cut === 'apron' && view === 'back') {
    r(-1, -10 + t, 3, 2, LINEN); // the bow of it
    r(-1, -8 + t, 1, 3, LINEN);
    r(1, -8 + t, 1, 3, LINEN);
  }
  if (l.cut === 'vest' && view === 'front') r(0, -15 + t, 1, 6, l.coat);
  if (l.scarf) {
    r(side ? -2 + lean : -3, -16 + t, side ? 5 : 7, 1, trim);
    if (side) r(-4 + lean, -16 + t, 2, 1, trim);
  }
}

/** The colour of an arm: sleeves, except where the cut leaves it bare. */
const sleeve = (l: Look, far = false) =>
  l.cut === 'tunic' ? shade(l.skin, far ? -0.22 : -0.06)
    : l.cut === 'vest' ? shade(l.coat, far ? -0.24 : -0.06)
      : shade(l.coat, far ? -0.42 : -0.28);

/* ----------------------------- ground and marks --------------------------- */

function groundShadow(ctx: Ctx, px: number, py: number, k = 1): void {
  const w = Math.round(9 * k);
  ctx.fillStyle = PAL.shadow;
  ctx.fillRect(px - (w >> 1), py - 1, w, 3);
}

/**
 * The leader's pennant: a pole with its foot at (x, y) and a swallow-tailed
 * flag at 34px, half as high again as the person under it, so it stands clear
 * of a crowd and of a hat. `away` is the side it streams to.
 */
export function drawPennant(
  ctx: Ctx, x: number, y: number, color: string = PENNANT_GOLD,
  streamRight = true, phase = 0, len = 34
): void {
  const r = plotter(ctx, Math.round(x), Math.round(y), streamRight);
  const wave = Math.floor(frac(phase) * 4) % 2;
  r(0, -len, 1, len, PAL.woodDark);
  r(0, -len - 1, 1, 1, trimStraw);
  const flag = (pad: number, main: string, low: string) => {
    for (let i = 0; i < 12; i++) {
      const dy = i > 5 ? wave : 0;
      const open = i > 8 ? i - 8 : 0;
      const top = -len + dy;
      if (!open) r(1 + i, top - pad, 1, 7 + pad * 2, main);
      else {
        r(1 + i, top - pad, 1, 3 - open + 1 + pad, main);
        r(1 + i, top + 3 + open - pad + (pad ? 1 : 0), 1, 4 - open + pad, main);
      }
      if (!pad && !open) r(1 + i, top + 5, 1, 2, low);
    }
  };
  flag(1, PAL.ink, PAL.ink);
  flag(0, color, shade(color, -0.2));
}

/* ---------------------------------- loads --------------------------------- */

/**
 * A pack frame: poles and rungs on the back with a shelf at the hips, and
 * short logs and a roll tied on as it fills. Empty it has a coil of cord.
 */
function frame(r: Plot, view: PersonView, t: number, full: number): void {
  const side = view === 'side';
  const n = Math.round(Math.max(0, Math.min(1, full)) * 5);
  if (side) {
    // Close against the back, with a short shelf and a brace under the load.
    const top = n ? -12 - n * 5 : -22;
    r(-6, top + t, 2, -5 - top, PAL.woodLight);
    r(-6, top + t, 1, -5 - top, PAL.wood);
    const deep = n ? 9 : 6;
    r(-4 - deep, -7 + t, deep, 2, PAL.wood); // the shelf the load stands on
    r(-4 - deep, -5 + t, deep, 1, PAL.woodDark);
    if (!n) {
      for (let i = 0; i < 4; i++) r(-7 - (i >> 1), -14 + t + i * 2, 1, 2, PAL.wood);
      // The strap over the shoulder, and a coil of cord hung on the pole.
      r(-9, -20 + t, 3, 4, CLOTH);
      r(-8, -19 + t, 1, 2, PAL.woodDark);
    }
    for (let i = 0; i < n; i++) {
      // Log ends, seen square on, in a stack.
      const y = -12 + t - i * 5;
      const c = i === 4 ? '#b7553f' : PAL.wood;
      r(-13 + (i & 1), y, 7, 5, shade(c, -0.3));
      r(-12 + (i & 1), y, 5, 4, i === 4 ? c : PAL.woodLight);
      r(-11 + (i & 1), y + 1, 3, 2, i === 4 ? '#d4775c' : shade(PAL.woodLight, -0.22));
    }
    if (n > 1) r(-14, -12 + t - (n - 1) * 5, 1, n * 5, CLOTH);
    return;
  }
  if (view === 'back') {
    // From behind: a few short logs across the back and no higher than the
    // shoulders, so that the head and the coat's hem still say who is under it.
    const logs = Math.ceil(n * 0.6);
    for (const x of [-5, 5]) r(x, -18 + t, 1, 13, PAL.woodLight);
    for (let i = 0; i < 3; i++) r(-4, -16 + t + i * 4, 9, 1, PAL.woodDark);
    for (let i = 0; i < logs; i++) {
      const y = -10 + t - i * 4;
      const out = [3, 2, 3][i];
      const c = i & 1 ? PAL.wood : shade(PAL.wood, -0.14);
      r(-5 - out, y, 11 + out * 2, 4, c);
      r(-5 - out, y, 11 + out * 2, 1, shade(c, 0.26));
      r(-5 - out, y + 3, 11 + out * 2, 1, shade(c, -0.3));
      r(-5 - out, y, 2, 4, PAL.woodLight);
      r(4 + out, y, 2, 4, PAL.woodLight);
      r(-3, y, 1, 4, CLOTH);
      r(3, y, 1, 4, CLOTH);
    }
    r(-6, -6 + t, 13, 1, PAL.wood);
    return;
  }
  // Square on: two horns over the shoulders, and short logs lying across them,
  // each its own length, with daylight between. Nothing hangs below the elbow.
  const w = 6;
  const foot = -10;
  for (const x of [-w, w]) {
    r(x, -31 + t, 1, 31 + foot, PAL.woodLight);
    r(x + 1, -31 + t, 1, 31 + foot, PAL.woodDark);
  }
  for (let i = 0; i < 4; i++) r(-w, -29 + t + i * 6, w * 2 + 1, 1, PAL.woodDark);
  for (let i = 0; i < n; i++) {
    const y = -12 + t - i * 5;
    const out = [5, 3, 6, 4, 2][i];
    const c = i === 4 ? '#b7553f' : i & 1 ? PAL.wood : shade(PAL.wood, -0.14);
    r(-w - out, y, w * 2 + out * 2 + 1, 4, c);
    r(-w - out, y, w * 2 + out * 2 + 1, 1, shade(c, 0.26));
    r(-w - out, y + 3, w * 2 + out * 2 + 1, 1, shade(c, -0.3));
    r(-w - out, y, 2, 4, i === 4 ? '#d4775c' : PAL.woodLight);
    r(w + out - 1, y, 2, 4, i === 4 ? '#d4775c' : PAL.woodLight);
    r(-3, y, 1, 4, CLOTH);
    r(4, y, 1, 4, CLOTH);
  }
}

/** A big fish, head first, `w` long: held across both arms. */
function bigFish(r: Plot, x: number, y: number): void {
  const c = '#8fa9bd';
  r(x + 2, y - 1, 13, 1, shade(c, -0.36));
  r(x + 1, y, 17, 2, shade(c, -0.12));
  r(x + 1, y + 2, 17, 2, '#dfeaf0');
  r(x + 3, y + 4, 12, 1, '#dfeaf0');
  r(x + 18, y + 1, 2, 2, c);
  r(x + 16, y, 1, 1, PAL.ink);
  r(x + 13, y, 1, 4, shade(c, -0.36)); // the gill
  r(x + 7, y - 3, 4, 2, shade(c, -0.36));
  r(x - 3, y - 2, 3, 2, shade(c, -0.36)); // the tail, forked
  r(x - 1, y, 3, 3, shade(c, -0.12));
  r(x - 3, y + 3, 3, 2, shade(c, -0.36));
}

/** A skin over the shoulders. The hide is dark brown with a ridge of bristles;
 * the pelt is grey and shaggy, with a paw in front and the tail hanging. */
function worn(r: Plot, kind: 'hide' | 'pelt', view: PersonView, t: number): void {
  const boar = kind === 'hide';
  const c = boar ? '#5d3d30' : '#8d90a6';
  const d = shade(c, -0.36);
  const l = boar ? '#a87550' : '#e4e5ee';
  if (view === 'side') {
    // Over the back to the knee, ragged, the outline broken all the way down.
    r(-6, -16 + t, 9, 3, c);
    r(-7, -14 + t, 6, 10, c);
    for (let i = 0; i < 5; i++) r(-8 - (i & 1), -15 + t + i * 2, 2, 1, boar ? PAL.ink : l);
    for (let i = 0; i < 3; i++) r(-7 + i * 2, -4 + t, 1, 2, i & 1 ? d : c);
    r(-4, -12 + t, 1, 5, d);
    // The head of it on the shoulder, in front: that is what says whose it was.
    beast(r, boar, 1, -16 + t);
    if (!boar) {
      r(-10, -7 + t, 3, 4, c); // the tail
      r(-11, -4 + t, 3, 4, c);
      r(-11, t, 2, 2, l);
    }
    return;
  }
  if (view === 'back') {
    // Spread out like a skin on a wall: four paws, a stripe down the middle.
    r(-6, -16 + t, 13, 10, c);
    r(-8, -15 + t, 2, 4, c);
    r(7, -15 + t, 2, 4, c);
    r(-7, -8 + t, 3, 4, c);
    r(5, -8 + t, 3, 4, c);
    r(-8, -12 + t, 2, 1, l);
    r(7, -12 + t, 2, 1, l);
    r(-7, -5 + t, 3, 1, l);
    r(5, -5 + t, 3, 1, l);
    r(0, -15 + t, 1, 9, boar ? PAL.ink : d);
    for (let i = 0; i < 4; i++) { r(-1, -15 + t + i * 2, 1, 1, boar ? PAL.ink : d); r(1, -14 + t + i * 2, 1, 1, boar ? PAL.ink : d); }
    r(-1, -6 + t, 3, boar ? 2 : 6, c);
    if (!boar) r(-1, -1 + t, 3, 2, l);
    return;
  }
  r(-7, -16 + t, 15, 3, c);
  r(-7, -16 + t, 15, 1, l);
  r(-7, -13 + t, 3, 8, c);
  r(5, -13 + t, 3, 8, c);
  for (const x of [-7, 5]) { r(x, -5 + t, 1, 2, d); r(x + 2, -5 + t, 1, 2, d); }
  beast(r, boar, 1, -14 + t);
}

/** The head left on a skin: grey with ears for a wolf, a snout and tusks for a
 * boar. */
function beast(r: Plot, boar: boolean, x: number, y: number): void {
  const c = boar ? '#5d3d30' : '#8d90a6';
  if (boar) {
    r(x - 1, y - 1, 2, 2, PAL.ink);
    r(x - 1, y + 1, 5, 4, c);
    r(x, y + 5, 4, 2, '#c98f7e');
    r(x - 1, y + 4, 1, 2, LINEN);
    r(x + 4, y + 4, 1, 2, LINEN);
    r(x, y + 2, 1, 1, PAL.ink);
    r(x + 3, y + 2, 1, 1, PAL.ink);
    return;
  }
  r(x - 1, y - 1, 1, 2, shade(c, -0.36));
  r(x + 3, y - 1, 1, 2, shade(c, -0.36));
  r(x - 1, y + 1, 5, 3, c);
  r(x, y + 4, 3, 2, '#e4e5ee');
  r(x + 1, y + 6, 1, 1, PAL.ink);
  r(x - 1, y + 2, 1, 1, PAL.ink);
  r(x + 3, y + 2, 1, 1, PAL.ink);
}

const STEEL = '#eef2f4';
/** Butt on the ground at `x`, the point well over anybody's head. */
function spearUp(r: Plot, x: number, t: number): void {
  r(x, -32 + t, 1, 32 - t, PAL.woodLight);
  r(x + 1, -32 + t, 1, 32 - t, PAL.woodDark);
  r(x - 1, -34 + t, 4, 2, CLOTH);
  r(x - 1, -38 + t, 4, 4, PAL.stoneDark);
  r(x - 1, -38 + t, 2, 4, STEEL);
  r(x, -41 + t, 2, 3, STEEL);
}
/** Held at the hip, point first. */
function spearLevel(r: Plot, t: number): void {
  for (let i = 0; i < 31; i++) r(-12 + i, -9 + t - (i >> 3), 1, 2, i % 6 ? PAL.woodLight : PAL.woodDark);
  r(17, -14 + t, 2, 4, CLOTH);
  r(19, -15 + t, 4, 5, PAL.stoneDark);
  r(19, -15 + t, 4, 2, STEEL);
  r(23, -14 + t, 3, 2, STEEL);
}

function loadBehind(r: Plot, load: PersonLoad | undefined, view: PersonView, t: number, full = 1): void {
  if (load === 'pack') {
    if (view === 'side') {
      r(-11, -21 + t, 8, 14, PAL.wood);
      r(-11, -21 + t, 8, 2, PAL.woodLight);
      r(-11, -8 + t, 8, 1, PAL.woodDark);
      r(-11, -15 + t, 8, 1, PAL.woodDark);
      r(-12, -13 + t, 2, 4, shade(PAL.wood, 0.12)); // a side pocket
      r(-12, -25 + t, 10, 4, '#b7553f'); // the blanket roll on top
      r(-12, -25 + t, 10, 1, '#d4775c');
      r(-10, -25 + t, 1, 4, CLOTH);
      r(-5, -25 + t, 1, 4, CLOTH);
      r(-12, -9 + t, 2, 4, PAL.stoneDark); // the pan
    } else if (view === 'front') {
      r(-7, -20 + t, 15, 12, PAL.wood);
      r(-7, -20 + t, 1, 12, PAL.woodLight);
      r(-8, -25 + t, 17, 4, '#b7553f');
      r(-8, -25 + t, 17, 1, '#d4775c');
      r(8, -12 + t, 2, 4, PAL.stoneDark);
    }
  }
  if (load === 'frame' && view !== 'back') frame(r, view, t, full);
  if (load === 'sack' && view === 'front') {
    r(1, -21 + t, 9, 9, CLOTH);
    r(2, -22 + t, 7, 1, CLOTH);
    r(8, -20 + t, 2, 8, shade(CLOTH, -0.2));
  }
  if (load === 'sticks' && view === 'back') sticks(r, -12, -11 + t, 25);
}

/** Cut branches laid together and tied: uneven ends, a band round the middle. */
function sticks(r: Plot, x: number, y: number, w: number): void {
  const row = (dy: number, in0: number, in1: number, c: string, e: string) => {
    r(x + in0, y + dy, w - in0 - in1, 1, c);
    r(x + in0, y + dy, 1, 1, e);
    r(x + w - in1 - 1, y + dy, 1, 1, e);
  };
  row(-1, 3, 2, PAL.woodDark, PAL.woodLight);
  row(0, 0, 3, PAL.wood, PAL.woodLight);
  row(1, 2, 0, PAL.woodDark, PAL.woodLight);
  row(2, 1, 2, PAL.wood, PAL.woodLight);
  row(3, 3, 1, PAL.woodDark, PAL.woodLight);
  r(x + (w >> 1), y - 1, 2, 5, CLOTH);
}

function loadFront(
  ctx: Ctx, r: Plot, l: Look, load: PersonLoad | undefined, view: PersonView, t: number,
  px: number, py: number, right: boolean, full = 1
): void {
  const arm = sleeve(l);
  if (load === 'frame') {
    if (view === 'back') {
      frame(r, view, t, full);
      head(r, l, -2, -20 + t, view);
    } else if (view === 'front') {
      r(-2, -15 + t, 1, 6, PAL.woodDark);
      r(2, -15 + t, 1, 6, PAL.woodDark);
    } else r(0, -15 + t, 1, 5, PAL.woodDark);
  }
  if (load === 'fish') {
    if (view === 'back') {
      r(-12, -10 + t, 4, 3, '#8fa9bd');
      r(8, -11 + t, 5, 4, '#8fa9bd');
    } else {
      r(-1, -13 + t, 4, 2, arm);
      bigFish(r, view === 'side' ? -5 : -9, -11 + t);
      r(2, -8 + t, 3, 2, arm);
      r(5, -8 + t, 2, 2, l.skin);
      if (view === 'front') r(-5, -8 + t, 3, 2, l.skin);
    }
  }
  const { skin } = l;
  if (load === 'log' && view === 'side') {
    const at = (dx: number) => (right ? px + dx : px - dx);
    const k = bodyOf(l);
    drawBeam(ctx, at(14 * k), py + (-16 + t) * k, at(-15 * k), py + (-13 + t) * k, k < 1 ? 4 : 5);
  }
  if (load === 'log' && view !== 'side') {
    // End on: a disc on the shoulder, and the rest of it running away behind.
    for (let i = 5; i >= 0; i--) {
      r(2 + (view === 'front' ? i >> 1 : 0), -17 + t - i, 6, 6, i ? PAL.wood : PAL.woodLight);
      if (i) r(7 + (view === 'front' ? i >> 1 : 0), -17 + t - i, 1, 6, PAL.woodDark);
    }
    r(3, -16 + t, 4, 4, shade(PAL.woodLight, -0.2));
    r(4, -15 + t, 2, 2, PAL.woodLight);
  }
  if ((load === 'log' || load === 'shoulder') && view === 'side') {
    r(0, -13 + t, 2, 3, arm);
    r(2, -14 + t, 2, 3, arm);
    r(3, -16 + t, 2, 3, skin);
  } else if (load === 'log' || load === 'shoulder') {
    r(5, -12 + t, 2, 3, arm);
    r(5, -13 + t, 3, 2, skin);
  }
  if (load === 'sticks') {
    if (view === 'side') {
      r(-1, -13 + t, 4, 2, arm);
      sticks(r, r.headAt ? -7 : -4, -13 + t, r.headAt ? 24 : 17);
      r(3, -10 + t, 4, 2, arm);
      r(7, -11 + t, 2, 3, skin);
    } else if (view === 'front') {
      // Low across the belly and longer than they are wide, on both forearms.
      r(-6, -14 + t, 2, 5, arm);
      r(5, -14 + t, 2, 5, arm);
      sticks(r, -12, -10 + t, 25);
      r(-6, -7 + t, 3, 2, skin);
      r(4, -7 + t, 3, 2, skin);
    }
  }
  if (load === 'sack') {
    const d = shade(CLOTH, -0.2);
    if (view === 'side') {
      r(-10, -21 + t, 7, 1, CLOTH);
      r(-12, -20 + t, 9, 9, CLOTH);
      r(-11, -11 + t, 7, 1, d);
      r(-12, -19 + t, 1, 8, d);
      r(-9, -18 + t, 1, 5, d);
      r(-4, -19 + t, 3, 3, CLOTH);
      r(-1, -17 + t, 2, 2, d); // the neck of it, over the shoulder
      r(0, -14 + t, 2, 3, arm);
      r(1, -17 + t, 2, 3, arm);
      r(1, -18 + t, 2, 2, skin);
    } else if (view === 'back') {
      // Low on the back, so the head and the hat stand over it.
      r(-2, -14 + t, 5, 7, CLOTH);
      r(-3, -12 + t, 7, 5, CLOTH);
      r(-2, -7 + t, 5, 1, d);
      r(3, -12 + t, 1, 5, d);
      r(-1, -11 + t, 1, 3, d);
      r(2, -17 + t, 3, 3, CLOTH);
      r(2, -15 + t, 3, 1, PAL.woodDark); // tied, and held at the shoulder
      r(4, -18 + t, 2, 2, skin);
      r(5, -16 + t, 2, 4, arm);
    } else {
      r(4, -14 + t, 2, 3, arm);
      r(3, -16 + t, 2, 2, skin);
    }
  }
  if (load === 'pack') {
    if (view === 'side') {
      r(0, -15 + t, 1, 5, PAL.woodDark); // the strap
    } else if (view === 'front') {
      r(-2, -15 + t, 1, 6, PAL.woodDark);
      r(2, -15 + t, 1, 6, PAL.woodDark);
    } else {
      // The head stands over the roll, and both boots show under the pack.
      // Narrower than the shoulders, so there is somebody on both sides of it.
      r(-3, -14 + t, 7, 7, PAL.wood);
      r(-3, -14 + t, 7, 1, PAL.woodLight);
      r(-3, -11 + t, 7, 1, PAL.woodDark);
      r(-3, -7 + t, 7, 1, PAL.woodDark);
      r(0, -11 + t, 1, 2, PAL.woodLight);
      r(-4, -16 + t, 9, 2, '#b7553f');
      r(-4, -16 + t, 9, 1, '#d4775c');
      r(-2, -16 + t, 1, 2, CLOTH);
      r(2, -16 + t, 1, 2, CLOTH);
    }
  }
}

/* --------------------------------- upright -------------------------------- */

function upright(ctx: Ctx, px: number, py: number, s: PersonState): void {
  const l = s.look;
  const right = s.faceRight ?? true;
  const side = SIDE_ONLY.includes(s.act) || (s.view ?? 'side') === 'side';
  const view: PersonView = side ? 'side' : s.view!;
  const phase = s.phase ?? 0;
  const moving = !!s.moving;
  const r = bodyPlot(ctx, px, py, right, l);
  const st = strideOf(moving, phase);
  const breath = breathOf(s);
  const up = l.tall ?? 0;
  const t = st.bob + breath - up;
  // Somebody old carries the head low and ahead of the feet.
  const stoop = isOld(l) ? 1 : 0;
  const lean = s.act === 'pull' ? 2 : s.act === 'warm' ? 1 : s.act === 'dig' ? 2 : stoop && side ? 2 : 0;
  const stick = stoop && s.act === undefined && !s.load && s.torch === undefined && !s.wade && !s.spear;
  const armed = s.act === undefined && !s.load && s.torch === undefined ? s.spear : undefined;
  const arm = sleeve(l);
  const far = sleeve(l, true);
  const deep = s.wade === 'waist';
  const { skin } = l;
  const swing = Math.round(2.6 * st.sn);

  loadBehind(r, s.load, view, t, s.full);
  if (s.act === 'hurt') {
    // One boot off the ground, bound at the shin; the crutch does its work.
    legSide(r, up, st.bob, moving ? 2 * st.sn : 1, 0, TROUSER);
    r(-4, -5, 3, 2, TROUSER_FAR);
    r(-6, -5, 2, 3, LINEN);
    r(-7, -3, 2, 2, BOOT);
  } else legs(r, l, view, st);

  /* the far arm */
  if (s.act === 'dig' || s.act === 'prise') {
    // Both hands are on the shaft, drawn below.
  } else if (side && (s.act === 'warm' || s.act === 'ask')) {
    r(2, -12 + t, 5, 2, far);
    r(7, -14 + t, 2, 4, shade(skin, -0.12));
  } else if (armed && side) {
    r(2, -13 + t, 4, 2, far);
  } else if (side && holdsTorch(s)) r(2, -14 + t, 4, 2, far);
  else if (side && deep) {
    r(2, -16 + t, 4, 2, far);
    r(6, -17 + t, 2, 2, skin);
  } else if (side && s.act === 'pull') {
    r(-5, -12 + t, 4, 2, far);
  } else if (side && s.act !== 'hurt' && s.act !== 'pole' && s.load !== 'sticks' && s.load !== 'fish') {
    r(swing - 1, -13 + t, 2, 4, far);
    r(swing - 1, -9 + t, 2, 1, shade(skin, -0.12));
  }

  torso(r, l, view, t, st, lean);
  // The round of an old back, over the line of the shoulders.
  if (stoop && side && !s.load) r(-4, -14 + t, 2, 5, shade(l.coat, -0.24));

  if (s.worn && !s.load) worn(r, s.worn, view, t);

  /* the near arm, or both of them seen square on */
  if (s.act === 'wave' || s.act === 'point') {
    // The one that hangs. The other is drawn over the head, further down.
    if (!side) {
      r(-5, -14 + t, 2, 5, arm);
      r(-5, -9 + t, 2, 1, skin);
    }
  } else if (s.act === 'dig') {
    // Down: the blade in the ground ahead. Up: a cut brick coming out on it.
    const up = frac(phase) < 0.5;
    const y = t + (up ? -4 : 0);
    for (let i = 0; i < 14; i++) r(1 + (i >> 1), -17 + y + i, 1, 1, PAL.woodLight), r(2 + (i >> 1), -17 + y + i, 1, 1, PAL.woodDark);
    r(-1, -18 + y, 4, 1, PAL.wood); // the crosspiece at the top
    r(7, -4 + y, 4, up ? 6 : 5, PAL.stoneDark);
    r(7, -4 + y, 1, 5, STEEL);
    if (up) { r(8, -8 + y, 7, 4, '#3a2820'); r(8, -8 + y, 7, 1, '#6b4a38'); }
    r(-1, -14 + t, 3, 2, arm);
    r(1, -16 + y, 2, 2, skin);
    r(1, -12 + t, 4, 2, arm);
    r(4, -10 + y, 2, 2, skin);
  } else if (s.act === 'prise') {
    // Hanging on the high end of a pole, its foot under whatever is to go.
    const push = Math.sin(phase * 3) > 0 ? 1 : 0;
    for (let i = 0; i < 27; i++) {
      r(-7 + i, -19 + t + push + Math.round((i * (19 - push)) / 27), 1, 2, i % 6 ? PAL.woodLight : PAL.wood);
      r(-7 + i, -17 + t + push + Math.round((i * (19 - push)) / 27), 1, 1, PAL.woodDark);
    }
    r(-2, -14 + t, 3, 2, arm);
    r(-3, -17 + t + push, 2, 3, skin);
    r(1, -14 + t, 3, 2, arm);
    r(3, -13 + t + push, 2, 3, skin);
  } else if (s.act === 'warm') {
    // Both palms held flat to the heat, closing and opening a little.
    const rub = Math.sin(phase * 3) > 0 ? 1 : 0;
    r(-1, -14 + t, 3, 3, arm);
    r(2, -12 + t + rub, 6, 2, arm);
    r(8, -15 + t + rub, 2, 5, skin);
    r(10, -14 + t + rub, 1, 2, skin);
  } else if (s.act === 'talk') {
    // A hand that goes with the words: out and open, then back.
    const out = Math.sin(phase * 5) > 0;
    r(0, -14 + t, 2, 4, arm);
    r(1, -11 + t, 5, 2, arm);
    if (out) {
      r(6, -13 + t, 3, 2, arm);
      r(9, -15 + t, 2, 3, skin);
      r(11, -14 + t, 1, 1, skin);
    } else {
      r(5, -14 + t, 2, 3, arm);
      r(5, -16 + t, 2, 2, skin);
    }
  } else if (s.act === 'ask') {
    // One hand on the heart, the other held out open.
    r(-2, -14 + t, 2, 4, arm);
    r(-1, -11 + t, 3, 2, arm);
    r(2, -13 + t, 2, 3, skin);
  } else if (armed === 'level') {
    r(-5, -13 + t, 3, 3, arm);
    spearLevel(r, t);
    r(-4, -10 + t, 2, 3, skin);
    r(1, -13 + t, 4, 2, arm);
    r(5, -12 + t, 2, 3, skin);
  } else if (armed && !side) {
    r(-5, -14 + t, 2, 5, arm);
    r(-5, -9 + t, 2, 1, skin);
    spearUp(r, 7, t);
    r(4, -14 + t, 3, 2, far);
    r(6, -14 + t, 3, 3, skin);
  } else if (s.act === 'hurt') {
    r(-2, -14 + t, 6, 1, LINEN); // the sling
    r(-1, -13 + t, 5, 3, LINEN);
    r(0, -12 + t, 4, 1, shade(LINEN, -0.2));
    r(4, -12 + t, 1, 2, skin);
  } else if (s.act === 'pull') {
    r(-3, -14 + t, 3, 2, arm);
    r(-6, -12 + t, 4, 2, arm);
    r(-7, -11 + t, 2, 2, skin);
  } else if (s.act === 'pole') {
    r(1, -14 + t, 4, 2, arm);
    r(5, -15 + t, 2, 2, skin);
    r(1, -11 + t, 4, 2, arm);
    r(5, -11 + t, 2, 2, skin);
  } else if (stick) {
    // One hand on a stick, planted a little ahead; the other hangs.
    const at = side ? 7 : 6;
    const foot = moving ? Math.round(st.sn * 2) : 0;
    r(at + (side ? foot >> 1 : 0), -12 + t, 1, 12 - t, PAL.woodDark);
    r(at - 1 + (side ? foot >> 1 : 0), -13 + t, 3, 1, PAL.wood);
    if (side) {
      r(1, -13 + t, 3, 2, arm);
      r(3, -12 + t, 3, 2, arm);
      r(6 + (foot >> 1), -12 + t, 2, 2, skin);
    } else {
      r(-5, -13 + t, 2, 5, arm);
      r(-5, -8 + t, 2, 1, skin);
      r(4, -13 + t, 2, 3, far);
      r(5, -11 + t, 2, 2, skin);
    }
  } else if (!s.load || s.load === 'pack' || s.load === 'frame') {
    if (side && deep) {
      r(-2, -15 + t, 2, 2, arm);
      r(-5, -17 + t, 3, 2, arm);
      r(-7, -18 + t, 2, 2, skin);
    } else if (side) {
      r(-swing, -14 + t, 2, 5, arm);
      r(-swing + (st.sn < 0 ? 1 : 0), -9 + t, 2, 1, skin);
    } else if (deep) {
      r(-7, -16 + t, 4, 2, arm);
      r(-9, -17 + t, 2, 2, skin);
      if (s.torch === undefined) {
        r(4, -16 + t, 4, 2, far);
        r(8, -17 + t, 2, 2, skin);
      }
    } else {
      const k = moving ? Math.round(st.sn * 1.4) : 0;
      const w = l.cut === 'jacket' ? 1 : 0;
      r(-5 - w, -14 + t, 2, 5 - k, arm);
      r(-5 - w, -9 + t - k, 2, 1, skin);
      if (s.torch === undefined) {
        r(4 + w, -14 + t, 2, 5 + k, far);
        r(4 + w, -9 + t + k, 2, 1, shade(skin, -0.12));
      }
    }
  } else if (!side && s.torch === undefined && (s.load === 'log' || s.load === 'sack' || s.load === 'shoulder')) {
    r(-5, -14 + t, 2, 5, arm);
    r(-5, -9 + t, 2, 1, skin);
  }

  const hurt = s.act === 'hurt';
  head(r, l, -2 + lean, -20 + t + stoop, view, false, hurt);
  if (hurt) {
    bandage(r, -2, -20 + t);
    // Whatever was on the head is round the neck, so they are still themselves.
    r(-4, -16 + t, 7, 2, l.trim);
    r(-5, -15 + t, 2, 3, shade(l.trim, -0.16));
    // The crutch, from the armpit to the ground a little ahead.
    r(4, -15 + t, 5, 1, PAL.woodDark);
    r(6, -14 + t, 1, 14 - t, PAL.wood);
    r(5, -9 + t, 2, 2, skin);
  }
  loadFront(ctx, r, l, s.load, view, t, px, py, right, s.full);
  if (armed === 'up' && side) {
    spearUp(r, 7, t);
    r(6, -14 + t, 3, 3, skin);
  }
  if (s.act === 'talk') r(2, -16 + t + stoop, 2, 1, Math.sin(phase * 5) > 0 ? '#7a2f3a' : shade(skin, -0.2));
  if (s.act === 'wave') {
    // Right up past any hat, swinging from the elbow.
    const w = [-2, 0, 2, 0][Math.floor(frac(phase * 1.2) * 4)];
    const x = side ? 2 : 4;
    r(x, -15 + t, 3, 2, arm);
    r(x + 2, -18 + t, 2, 4, arm);
    r(x + 3 + (w >> 1), -21 + t, 2, 4, arm);
    r(x + 3 + w, -24 + t, 2, 3, skin);
    r(x + 2 + w, -25 + t, 1, 1, skin); // the thumb
    // Two short strokes beside it: it is moving.
    if (w <= 0) r(x + 7, -25 + t, 1, 2, LINEN);
    if (w <= 0) r(x + 8, -23 + t, 1, 2, LINEN);
    if (w > 0) r(x, -26 + t, 1, 2, LINEN);
  }
  if (s.act === 'point') {
    // Up a little, and the hand no thicker than the sleeve.
    r(side ? 1 : 3, -15 + t, 3, 3, arm);
    r(4, -16 + t, 3, 2, arm);
    r(7, -17 + t, 3, 2, arm);
    r(10, -18 + t, 2, 2, skin);
    r(12, -19 + t, 3, 1, skin);
  }
  // A log rides the far shoulder, so the face stays clear of it.
  if (s.load === 'log' && side) head(r, l, -2 + lean, -20 + t + stoop, view);

  if (s.act === 'pole') {
    // Down in front, hand over hand; the foot of it walks aft with the push.
    const k = frac(phase);
    const foot = Math.round(9 - k * 9);
    const n = 38;
    for (let i = 0; i <= n; i++) {
      r(Math.round(6 + ((foot - 6) * i) / n) , -27 + t + i, 1, 1, i % 2 ? PAL.woodLight : PAL.wood);
      r(Math.round(6 + ((foot - 6) * i) / n) + 1, -27 + t + i, 1, 1, PAL.woodDark);
    }
  }
  if (s.torch !== undefined && holdsTorch(s)) {
    const [dx, dy] = torchFoot({ ...s, wade: undefined });
    r(side ? 5 : 4, -15 + t, 3, 2, far);
    drawTorch(ctx, right ? px + dx : px - dx - 1, py + dy, s.torch, phase * 2, TORCH_LEN);
    r((side ? 8 : 7) - 1, -16 + t, 3, 2, skin);
  }
}

/* ------------------------------ work and rest ----------------------------- */

function chop(ctx: Ctx, px: number, py: number, s: PersonState): void {
  const l = s.look;
  const r = bodyPlot(ctx, px, py, s.faceRight ?? true, l);
  const k = frac(s.phase ?? 0);
  const raised = k < 0.625;
  const up = l.tall ?? 0;
  const t = (raised ? 0 : 1) - up;
  const st = strideOf(false, 0);
  legSide(r, up, 0, -3, 0, TROUSER_FAR);
  legSide(r, up, 0, 3, 0, TROUSER);
  torso(r, l, 'side', t, st, raised ? 0 : 1);
  head(r, l, -2 + (raised ? 0 : 1), -20 + t, 'side');
  const arm = sleeve(l);
  if (raised) {
    r(0, -17 + t, 2, 4, arm);
    r(-1, -18 + t, 2, 2, l.skin);
    for (let i = 0; i < 8; i++) r(-1 - i, -19 + t - (i >> 1), 1, 2, i % 3 ? PAL.wood : PAL.woodDark);
    r(-10, -26 + t, 3, 5, PAL.stoneDark);
    r(-11, -27 + t, 1, 7, '#eef2f4');
  } else {
    r(1, -13 + t, 5, 2, arm);
    r(6, -13 + t, 2, 2, l.skin);
    for (let i = 0; i < 8; i++) r(6 + i, -13 + t + (i >> 2), 1, 2, i % 3 ? PAL.wood : PAL.woodDark);
    r(12, -13 + t, 3, 5, PAL.stoneDark);
    r(15, -14 + t, 1, 7, '#eef2f4');
    const f = Math.floor((k - 0.625) * 13);
    r(13 - f, -15 - f, 1, 1, '#fff3c4');
    r(11 - f * 2, -10 - f, 2, 1, PAL.woodLight);
  }
}

function gather(ctx: Ctx, px: number, py: number, s: PersonState): void {
  const l = s.look;
  const r = bodyPlot(ctx, px, py, s.faceRight ?? true, l);
  const down = frac(s.phase ?? 0) < 0.5;
  const arm = sleeve(l);
  const dark = shade(l.coat, -0.24);
  const y = down ? 0 : -3;
  legSide(r, 0, 0, -2, 0, TROUSER_FAR);
  legSide(r, 0, 0, 1, 0, TROUSER);
  if (s.grass) {
    // What has been cut, laid in a sheaf.
    for (let i = 0; i < 4; i++) r(-17 + (i & 1), -1 - i, 11 - i, 1, i % 2 ? '#c9b45e' : '#e6d488');
    r(-12, -4, 2, 4, PAL.woodDark);
  } else {
    // The basket on the ground behind, half full of what has been picked.
    r(-16, -6, 9, 6, PAL.wood);
    r(-16, -4, 9, 1, PAL.woodDark);
    r(-16, -1, 9, 1, PAL.woodDark);
    r(-17, -7, 11, 1, PAL.woodLight);
    r(-15, -9, 7, 2, PAL.leafDark);
    r(-14, -9, 2, 2, '#c4304a');
    r(-11, -10, 2, 2, '#c4304a');
    r(-9, -8, 2, 1, '#f08aa0');
  }
  // Bent double from the hip.
  if (hasSkirt(l)) r(-5, -9, 7, 8, l.coat);
  if (hasTails(l)) r(-5, -10, 6, 6, dark);
  r(-5, -12, 6, 5, l.coat);
  r(-1, -13 + (down ? 1 : -1), 6, 5, l.coat);
  r(-5, -8, 10, 1, dark);
  r(-4, -12, 5, 1, shade(l.coat, 0.2));
  head(r, l, 4, -14 + y + (down ? 2 : 0), 'side');
  if (down) {
    r(3, -8, 2, 5, arm);
    r(4, -4, 2, 2, l.skin);
  } else {
    r(3, -10, 2, 4, arm);
    r(4, -7, 2, 2, l.skin);
    r(4, -10, 3, 3, s.grass ? '#e6d488' : PAL.leafDark);
    r(5, -9, 1, 1, s.grass ? '#c9b45e' : '#c4304a');
  }
  if (s.grass) {
    for (let i = 0; i < 5; i++) r(6 + i * 2, -5 - ((i * 3) % 4), 1, 5 + ((i * 3) % 4), i % 2 ? '#c9b45e' : '#a9b25a');
    return;
  }
  // What they are picking.
  r(8, -4, 1, 4, PAL.leafDark);
  r(6, -3, 6, 2, PAL.leafDark);
  r(7, -6, 4, 3, PAL.leaf[1]);
  r(7, -5, 1, 1, '#c4304a');
  r(10, -4, 2, 2, '#c4304a');
}

function hammer(ctx: Ctx, px: number, py: number, s: PersonState): void {
  const l = s.look;
  const r = bodyPlot(ctx, px, py, s.faceRight ?? true, l);
  const k = frac(s.phase ?? 0);
  const raised = k < 0.6;
  const arm = sleeve(l);
  // Kneeling: one shin along the ground, one knee up.
  r(-7, -2, 6, 2, TROUSER_FAR);
  r(-8, -3, 2, 3, BOOT);
  r(-1, -6, 5, 3, TROUSER);
  r(2, -4, 2, 3, TROUSER);
  r(2, -1, 4, 1, BOOT);
  const st = strideOf(false, 0);
  // The upright torso, let down by the length of a shin.
  r(-4, -7, 6, 3, shade(l.coat, -0.24));
  if (hasSkirt(l) || l.cut === 'cloak') r(-6, -6, 8, 5, hasSkirt(l) ? l.coat : shade(l.coat, -0.24));
  torso(r, { ...l, cut: 'tunic', trim: l.cut === 'tunic' ? l.trim : shade(l.coat, -0.3) }, 'side', 4, st, 1);
  head(r, l, 0, -16, 'side');
  // The peg being driven, and a plank under it.
  r(6, -2, 13, 2, PAL.woodLight);
  r(6, 0, 13, 1, PAL.woodDark);
  r(12, raised ? -7 : -5, 2, raised ? 5 : 3, PAL.wood);
  if (raised) {
    r(1, -13, 2, 3, arm);
    r(2, -17, 2, 4, arm);
    r(2, -19, 2, 2, l.skin);
    r(0, -21, 1, 1, PAL.woodLight);
    r(1, -20, 1, 1, PAL.woodLight);
    r(-1, -22, 1, 1, PAL.woodLight);
    r(-5, -26, 4, 6, PAL.stoneDark);
    r(-5, -26, 4, 1, '#eef2f4');
  } else {
    r(2, -11, 5, 2, arm);
    r(7, -11, 2, 2, l.skin);
    // The haft level, the head across it and flat on the peg.
    r(8, -11, 5, 2, PAL.woodDark);
    r(11, -13, 4, 8, PAL.stoneDark);
    r(11, -13, 4, 1, '#eef2f4');
    r(11, -6, 4, 1, PAL.ink);
    r(9, -7, 1, 1, '#fff3c4');
    r(16, -8, 1, 1, '#fff3c4');
    r(17, -5, 2, 1, '#fff3c4');
  }
}

/** Lying down, under their own coat for a blanket. The anchor is the middle. */
function sleep(ctx: Ctx, px: number, py: number, s: PersonState): void {
  const l = s.look;
  const r = bodyPlot(ctx, px, py, s.faceRight ?? true, l);
  const breath = Math.sin((s.phase ?? 0) * 1.4) > 0.2 ? 1 : 0;
  const d = shade(l.coat, -0.24);
  // The rolled sack under the head.
  r(5, -4, 13, 4, LINEN);
  r(5, -1, 13, 1, shade(LINEN, -0.24));
  // The head on it, turned to us with the eyes shut: their own head, so it is
  // still plain who it is.
  head(r, l, 8, -9, 'front', true, l.head === 'straw' || l.head === 'cap' || l.head === 'felt');
  // The blanket: a low hill from the chin to the toes.
  r(-13, -6, 19, 6, l.coat);
  r(-12, -7, 4, 1, l.coat);
  r(-6, -7 - breath, 11, 2 + breath, l.coat);
  r(-6, -7 - breath, 11, 1, shade(l.coat, 0.2));
  r(-13, -1, 19, 1, d);
  r(-13, -6, 1, 6, d);
  r(-8, -5, 1, 4, d);
  r(5, -7, 2, 7, shade(l.coat, 0.34));
  if (l.head === 'straw') {
    // The hat, on their belly, going up and down with it.
    r(-7, -8 - breath, 11, 1, trimStraw);
    r(-7, -7 - breath, 11, 1, shade(trimStraw, -0.3));
    r(-5, -12 - breath, 7, 4, trimStraw);
    r(-5, -9 - breath, 7, 1, l.trim);
  }
  if (l.head === 'felt') {
    r(-6, -8 - breath, 9, 1, shade(l.trim, -0.3));
    r(-4, -13 - breath, 5, 5, l.trim);
    r(-4, -10 - breath, 5, 1, LINEN);
  }
  if (l.head === 'cap') {
    r(-5, -10 - breath, 7, 3, l.trim);
    r(-7, -8 - breath, 3, 1, shade(l.trim, -0.3));
  }
}

/** Sitting on the ground, hands out to whatever is in front of them. */
function sit(ctx: Ctx, px: number, py: number, s: PersonState, reach = true): void {
  const l = s.look;
  const right = s.faceRight ?? true;
  const r = bodyPlot(ctx, px, py, right, l);
  const breath = Math.sin((s.phase ?? 0) * 1.9) > 0.6 ? 1 : 0;
  const arm = sleeve(l);
  const y = 7 + breath;
  if (hasTails(l)) r(-6, -5, 7, 5, shade(l.coat, -0.24));
  r(-3, -9 + breath, 6, 9 - breath, l.coat);
  r(-3, -9 + breath, 1, 9 - breath, shade(l.coat, -0.24));
  if (hasSkirt(l)) {
    r(-3, -5, 9, 5, l.coat);
    r(-3, -1, 10, 1, shade(l.coat, -0.24));
    r(7, -1, 2, 1, BOOT);
  } else {
    // Knees up.
    r(0, -4, 4, 3, TROUSER_FAR);
    r(3, -7, 3, 3, TROUSER);
    r(5, -5, 2, 4, TROUSER);
    r(5, -2, 4, 2, BOOT);
  }
  if (l.scarf) r(-2, -9 + breath, 5, 1, l.trim);
  if (s.worn) {
    const c = s.worn === 'hide' ? '#6b4433' : '#8d90a6';
    r(-5, -10 + breath, 7, 8, c);
    r(-5, -10 + breath, 6, 1, shade(c, 0.3));
    r(-5, -2, 1, 2, c);
    r(-3, -2, 1, 2, c);
  }
  head(r, l, -2, -20 + y, 'side');
  if (!reach) return;
  if (s.torch === undefined) {
    r(1, -7 + breath, 2, 2, arm);
    r(2, -9 + breath, 6, 2, arm);
    r(8, -10 + breath, 2, 2, l.skin);
  } else {
    r(1, -8 + breath, 6, 2, arm);
    const [dx, dy] = torchFoot(s);
    drawTorch(ctx, right ? px + dx : px - dx - 1, py + dy, s.torch, (s.phase ?? 0) * 2, TORCH_LEN);
    r(7, -9 + breath, 3, 2, l.skin);
  }
}

/** Sitting with a bowl in the lap, a spoon going up to the mouth and back. */
function eat(ctx: Ctx, px: number, py: number, s: PersonState): void {
  const l = s.look;
  sit(ctx, px, py, s, false);
  const r = bodyPlot(ctx, px, py, s.faceRight ?? true, l);
  const up = frac((s.phase ?? 0) * 0.5) < 0.45;
  const arm = sleeve(l);
  r(2, -7, 4, 2, arm);
  // The bowl, big and pale, and what steams in it.
  r(5, -9, 8, 1, LINEN);
  r(6, -10, 6, 1, '#c9743c');
  r(5, -8, 8, 2, '#8b93a3');
  r(6, -6, 6, 2, '#6d7486');
  r(7, -4, 4, 1, PAL.ink);
  r(9, -14, 1, 2, 'rgba(255,255,255,0.75)');
  r(11, -17, 1, 2, 'rgba(255,255,255,0.55)');
  r(5, -8, 2, 2, l.skin);
  if (up) {
    r(1, -8, 2, 2, arm);
    r(3, -10, 2, 3, arm);
    r(4, -11, 2, 2, l.skin);
    r(4, -13, 1, 3, PAL.woodDark);
    r(3, -13, 2, 1, PAL.woodDark);
  } else {
    r(7, -9, 2, 2, l.skin);
    r(8, -12, 1, 4, PAL.woodDark);
  }
}

/**
 * Down, and not by choice: face down where they fell, one arm thrown out, a leg
 * bent, the hat rolled away. No pillow and no blanket, which is what `sleep`
 * has. The anchor is the middle.
 */
function down(ctx: Ctx, px: number, py: number, s: PersonState): void {
  const l = s.look;
  const r = bodyPlot(ctx, px, py, s.faceRight ?? true, l);
  const main = l.cut === 'vest' ? l.trim : l.coat;
  const d = shade(main, -0.24);
  const arm = sleeve(l);
  const heave = Math.sin((s.phase ?? 0) * 2.2) > 0.5 ? 1 : 0;
  // Legs: one straight out, one crooked.
  r(-15, -3, 9, 2, TROUSER_FAR);
  r(-17, -4, 3, 3, BOOT);
  r(-11, -6, 6, 2, TROUSER);
  r(-12, -9, 2, 4, TROUSER);
  r(-14, -10, 3, 2, BOOT);
  if (hasSkirt(l) || hasTails(l)) {
    r(-10, -6, 7, 6, d);
    r(-11, -5, 1, 4, d);
  }
  // The back, humped at the shoulders.
  r(-6, -6 - heave, 12, 6 + heave, main);
  r(-1, -7 - heave, 6, 1, main);
  r(-6, -6 - heave, 11, 1, shade(main, 0.2));
  r(-6, -1, 12, 1, d);
  if (l.scarf) r(5, -6, 1, 5, l.trim);
  // One arm flung forward, flat, the hand open; the other under them.
  r(3, -2, 6, 2, arm);
  r(9, -2, 7, 2, arm);
  r(16, -2, 3, 2, l.skin);
  // The head, cheek to the ground, hair up.
  const h = r.headAt ? r.headAt(6, -6) : r;
  const hair = hairOf(l);
  h(6, -6, 5, 5, l.skin);
  h(5, -7, 5, 3, l.head === 'bald' ? l.skin : hair);
  h(5, -5, 2, 4, hair);
  h(9, -3, 1, 1, shade(l.skin, -0.5));
  if (l.head === 'curls') h(4, -9, 7, 3, hair);
  if (l.head === 'long' || l.head === 'braid') h(1, -8, 6, 3, hair);
  if (l.head === 'topknot') h(3, -9, 3, 3, hair);
  if (l.head === 'hood') { h(4, -7, 5, 6, main); h(2, -6, 2, 3, d); }
  if (l.head === 'kerchief') { h(4, -7, 5, 5, l.trim); h(2, -5, 2, 2, shade(l.trim, -0.16)); }
  // What was on it, on its side a little way off.
  const hat = { straw: trimStraw, cap: l.trim, wool: l.trim, felt: l.trim }[l.head as 'straw'];
  if (hat) {
    r(20, -2, 11, 1, hat);
    r(20, -1, 11, 1, shade(hat, -0.3));
    r(22, -6, 7, 4, hat);
    r(22, -3, 7, 1, l.head === 'straw' ? l.trim : LINEN);
  }
}

/** Water running out of somebody: a pool where they stand and drops falling. */
function drips(ctx: Ctx, px: number, py: number, s: PersonState, front: boolean): void {
  const w = Math.max(0, Math.min(1, s.wet ?? 0));
  const k = bodyOf(s.look);
  const put = (dx: number, dy: number, ww: number, h: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(px + dx, py + dy, ww, h);
  };
  if (!front) {
    if (s.moving) return;
    const r = Math.round(6 + 5 * w);
    put(-r + 2, -1, r * 2 - 3, 4, '#5fa9dc');
    put(-r, 0, r * 2 + 1, 2, '#5fa9dc');
    put(-r + 3, 0, 5, 1, '#bfe4f7');
    return;
  }
  const n = Math.round(3 + w * 6);
  for (let i = 0; i < n; i++) {
    const fall = frac((s.phase ?? 0) * 1.1 + i * 0.37);
    const side = i % 2 ? 1 : -1;
    const x = side * (5 + ((i * 5) % 4)) - (side < 0 ? 1 : 0);
    const y = Math.round((-17 + ((i * 7) % 9)) * k + fall * 13);
    if (y > 0) continue;
    put(x, y, 1, 1, '#eaf7ff');
    put(x, y + 1, 1, 2, '#4f9bd6');
  }
}

/** Bent over with both hands on the knees, or trudging with the head down. */
function tired(ctx: Ctx, px: number, py: number, s: PersonState): void {
  const l = s.look;
  const right = s.faceRight ?? true;
  const r = bodyPlot(ctx, px, py, right, l);
  const phase = s.phase ?? 0;
  const st = strideOf(!!s.moving, phase);
  const heave = Math.sin(phase * (s.moving ? 0 : 3.4)) > 0 ? 1 : 0;
  const arm = sleeve(l);
  const y = 4 + heave + st.bob;
  if (s.moving) legs(r, l, 'side', { ...st, sn: st.sn * 0.6 });
  else {
    r(-3, -7, 2, 5, TROUSER_FAR);
    r(-4, -2, 3, 2, BOOT);
    r(0, -7, 4, 2, TROUSER);
    r(2, -5, 2, 3, TROUSER);
    r(1, -2, 4, 2, BOOT);
  }
  if (hasSkirt(l)) r(-5, -9, 8, 8, l.coat);
  if (hasTails(l)) r(-6, -10, 6, 6, shade(l.coat, -0.24));
  r(-4, -12 + (heave >> 1), 6, 5, l.coat);
  r(-2, -15 + heave, 6, 5, l.coat);
  r(-4, -12, 1, 4, shade(l.coat, -0.24));
  r(-2, -15 + heave, 5, 1, shade(l.coat, 0.2));
  if (s.moving) {
    // Arms hanging straight down in front, swinging for nothing.
    r(3, -11 + st.bob, 2, 6, arm);
    r(3, -5 + st.bob, 2, 2, l.skin);
  } else {
    r(2, -11 + heave, 2, 4, arm);
    r(3, -8, 2, 2, l.skin);
  }
  head(r, l, 3, -20 + y, 'side', true);
  // Sweat, off the brow and off the back of the neck.
  const k = frac(phase * 0.55);
  const drop = (dx: number, dy: number) => {
    r(dx, dy, 1, 1, LINEN);
    r(dx, dy + 1, 1, 2, '#4f9bd6');
  };
  drop(11, -15 + Math.floor(k * 9));
  drop(0, -19 + Math.floor(frac(k + 0.5) * 5));
  if (s.torch !== undefined) {
    const [dx, dy] = torchFoot(s);
    drawTorch(ctx, right ? px + dx : px - dx - 1, py + dy, s.torch, phase * 2, TORCH_LEN);
  }
}

/* --------------------------------- people --------------------------------- */

/**
 * Anybody, doing anything on the lists above.
 *
 * `x`,`y` is the ground between the feet, or the middle of somebody asleep, or
 * the water's surface for somebody wading. The upright figure is 24px tall and
 * stays inside 17px either side; a leader's pennant reaches 38 up.
 */
export function drawPerson(ctx: Ctx, x: number, y: number, s: PersonState): void {
  if (s.wet) {
    const { wet, ...dry } = s;
    const k = 0.1 + 0.26 * Math.min(1, wet);
    const l = s.look;
    drips(ctx, Math.round(x), Math.round(y), s, false);
    drawPerson(ctx, x, y, {
      ...dry, look: { ...l, coat: shade(l.coat, -k), trim: shade(l.trim, -k), hair: shade(l.hair, -k) },
    });
    drips(ctx, Math.round(x), Math.round(y), s, true);
    return;
  }
  const px = Math.round(x);
  const py = Math.round(y);
  const l = s.look;
  const right = s.faceRight ?? true;
  const flag = !!s.leader;
  const low = isLow(s);
  const phase = s.phase ?? 0;

  if (s.wade && !low) {
    const d = Math.round(WADE[s.wade] * bodyOf(l));
    const dry: PersonState = { ...s, wade: undefined, leader: undefined };
    // Below the surface: the same figure, seen dimly.
    ctx.save();
    ctx.beginPath();
    ctx.rect(px - 40, py + 1, 81, d + 2);
    ctx.clip();
    ctx.globalAlpha *= 0.26;
    upright(ctx, px, py + d, { ...dry, act: dry.act === 'hurt' ? 'hurt' : undefined });
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.rect(px - 60, py - 80, 121, 81);
    ctx.clip();
    if (flag) leaderPole(ctx, px, py, s);
    figure(ctx, px, py + d, { ...dry, wade: s.wade });
    ctx.restore();
    // The surface closing round them, and the water they push ahead.
    const w = s.wade === 'waist' ? 9 : 6;
    const k = Math.floor(frac(phase) * 4);
    ctx.fillStyle = PAL.waterFoam;
    ctx.fillRect(px - w + 2, py, w * 2 - 3, 1);
    ctx.fillRect(px - w, py + 1, 3, 1);
    ctx.fillRect(px + w - 2, py + 1, 3, 1);
    ctx.fillRect(px - w + 2, py + 3, w * 2 - 3, 1);
    const r = plotter(ctx, px, py, right);
    r(w + 2 + (k & 1), 1, 2, 1, PAL.waterFoam);
    r(-w - 4 - k, 2, 4, 1, PAL.waterFoam);
    r(-w - 8 - k, 4, 3, 1, PAL.waterLight);
    return;
  }

  if (low) {
    const [x0, w] = s.act === 'sleep' || s.act === 'down' ? [-14, 29] : [-6, 14];
    ctx.fillStyle = PAL.shadow;
    ctx.fillRect(px + x0, py - 1, w, 3);
  } else groundShadow(ctx, px, py, bodyOf(l));
  if (flag) leaderPole(ctx, px, py, s);
  figure(ctx, px, py, s);
}

/** The body alone: no shadow and no pennant. `py` is the ground, in water too. */
export function figure(ctx: Ctx, px: number, py: number, s: PersonState): void {
  switch (s.act) {
    case 'chop': return chop(ctx, px, py, s);
    case 'gather': return gather(ctx, px, py, s);
    case 'hammer': return hammer(ctx, px, py, s);
    case 'sleep': return sleep(ctx, px, py, s);
    case 'sit': return sit(ctx, px, py, s);
    case 'eat': return eat(ctx, px, py, s);
    case 'down': return down(ctx, px, py, s);
    case 'tired': return tired(ctx, px, py, s);
    default: break;
  }
  return upright(ctx, px, py, s);
}

/* ------------------------------- two and one ------------------------------ */

export interface LongLogState {
  /** Who walks ahead, and who walks behind. */
  front: Look;
  back: Look;
  moving?: boolean;
  phase?: number;
  leader?: boolean | string;
  /** Which of the two leads. The one in front, if not said. */
  leads?: 'front' | 'back';
}

/** The two under the log, each as `drawLongLog` draws them: what `drawMarker`
 * needs to be put on one of them, at that one's end of the log. */
export function longLogPair(
  ax: number, ay: number, bx: number, by: number, s: LongLogState
): { front: PersonState; back: PersonState } {
  const steep = Math.abs(ay - by) > Math.abs(ax - bx) * 1.4;
  const view: PersonView = steep ? (ay > by ? 'front' : 'back') : 'side';
  const phase = s.phase ?? 0;
  const one = (look: Look, p: number, who: 'front' | 'back'): PersonState => ({
    look, faceRight: ax >= bx, view, moving: s.moving, phase: p, load: 'shoulder',
    leader: (s.leads ?? 'front') === who ? s.leader : undefined,
  });
  // Half a cycle apart, so the log rides level.
  return { front: one(s.front, phase, 'front'), back: one(s.back, phase + 0.5, 'back') };
}

/**
 * Two people with one long log between them, on their shoulders.
 *
 * (ax, ay) is the ground under the one in front, (bx, by) under the one behind;
 * 26 to 34px apart looks right. Both face from b to a. Whoever is further up
 * the screen is drawn first, then the log, then the other.
 */
export function drawLongLog(
  ctx: Ctx, ax: number, ay: number, bx: number, by: number, s: LongLogState
): void {
  const dx = ax - bx;
  const dy = ay - by;
  const right = dx >= 0;
  const len = Math.hypot(dx, dy) || 1;
  const steep = Math.abs(dy) > Math.abs(dx) * 1.4;
  const phase = s.phase ?? 0;
  const pair = longLogPair(ax, ay, bx, by, s);
  const front = () => drawPerson(ctx, ax, ay, pair.front);
  const back = () => drawPerson(ctx, bx, by, pair.back);
  const ux = dx / len;
  const uy = dy / len;
  const lift = -15;
  const over = 9;
  const sh = steep ? 5 : 0;
  const log = () => drawBeam(
    ctx,
    ax + ux * over + sh, ay + uy * over + lift,
    bx - ux * over + sh, by - uy * over + lift,
    5
  );
  if (steep) {
    if (dy > 0) { back(); log(); front(); } else { front(); log(); back(); }
    return;
  }
  if (ay < by) { front(); back(); } else { back(); front(); }
  log();
  // The hands come over the log.
  for (const [x, y, l] of [[ax, ay, s.front], [bx, by, s.back]] as const) {
    const r = plotter(ctx, Math.round(x), Math.round(y), right);
    r(3, -14 - (l.tall ?? 0), 2, 3, l.skin);
    const bob = strideOf(!!s.moving, l === s.front ? phase : phase + 0.5).bob;
    head(r, l, -2, -20 + bob - (l.tall ?? 0), 'side');
  }
}

export interface HandcartState {
  /** How full, 0 to 1. 0 shows the boards of the bed. */
  load: number;
  goods?: 'logs' | 'sacks';
  /** Who pulls it. Absent is a cart left standing, shafts on the ground. */
  look?: Look;
  faceRight?: boolean;
  moving?: boolean;
  phase?: number;
  leader?: boolean | string;
}

/** Whoever pulls, as `drawHandcart` draws them, for `drawMarker`. */
export const cartPuller = (s: HandcartState & { look: Look }): PersonState => ({
  look: s.look, faceRight: s.faceRight ?? true, moving: s.moving, phase: s.phase ?? 0, act: 'pull', leader: s.leader,
});

/**
 * A handcart and whoever is between its shafts.
 *
 * `x`,`y` is the ground under the person; the cart trails 34px behind. With
 * nobody pulling, it is the ground under the shaft ends, and the cart is where
 * it would have been. The wheel turns with the phase, so it rolls as far as
 * they walk.
 */
export function drawHandcart(ctx: Ctx, x: number, y: number, s: HandcartState): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const right = s.faceRight ?? true;
  const r = plotter(ctx, px, py, right);
  const load = Math.max(0, Math.min(1, s.load));
  const phase = s.phase ?? 0;
  const goods = s.goods ?? 'logs';
  const down = s.look ? 0 : 1;

  ctx.fillStyle = PAL.shadow;
  ctx.fillRect(right ? px - 35 : px + 11, py - 1, 25, 3);

  // The far side of the bed and the dark inside it.
  r(-34, -16, 23, 7, PAL.woodDark);
  r(-33, -15, 21, 4, shade(PAL.woodDark, -0.35));
  for (const p of [-34, -23, -12]) r(p, -18, 1, 5, PAL.wood);

  // What is in it, standing higher as it fills.
  const h = Math.round(load * 16);
  if (h > 0) {
    if (goods === 'logs') {
      const rows = Math.max(1, Math.round(load * 4));
      for (let i = 0; i < rows; i++) {
        const inset = i > 2 ? 5 : i > 1 ? 3 : 0;
        const yy = -18 - i * 4;
        const bark = shade(PAL.woodDark, i % 2 ? -0.02 : 0.1);
        r(-33 + inset, yy, 23 - inset * 2, 4, bark);
        r(-33 + inset, yy, 23 - inset * 2, 1, shade(bark, 0.24));
        r(-33 + inset, yy + 3, 23 - inset * 2, 1, shade(bark, -0.34));
        r(-36 + inset, yy, 3, 4, PAL.woodLight);
        r(-35 + inset, yy + 1, 1, 2, PAL.wood);
      }
      if (rows > 2) {
        r(-27, -18 - (rows - 1) * 4, 1, rows * 4, CLOTH);
        r(-19, -18 - (rows - 1) * 4, 1, rows * 4, CLOTH);
      }
    } else {
      const spots: [number, number][] = [
        [-33, -11], [-26, -11], [-19, -11], [-29, -17], [-22, -17], [-26, -23],
      ];
      for (const [sx, sy] of spots.slice(0, Math.max(1, Math.round(load * 6)))) {
        r(sx, sy - 6, 7, 7, CLOTH);
        r(sx + 1, sy - 7, 5, 1, CLOTH);
        r(sx + 5, sy - 6, 2, 7, shade(CLOTH, -0.2));
        r(sx + 2, sy - 9, 3, 2, shade(CLOTH, 0.3));
        r(sx + 2, sy - 7, 3, 1, PAL.woodDark);
      }
    }
  }

  // The near side: two rails and the bed under them.
  r(-35, -10, 25, 3, PAL.wood);
  r(-35, -10, 25, 1, PAL.woodLight);
  r(-35, -7, 25, 1, PAL.woodDark);
  for (const p of [-35, -23, -11]) r(p, -16, 1, 7, PAL.woodLight);
  r(-35, -14, 25, 1, PAL.woodLight);

  // Shafts: up to the hands, or down on the grass.
  for (let i = 0; i < 12; i++) {
    r(-10 + i, down ? -8 + Math.round((i * 7) / 11) : -9 - (i >> 2), 1, 2, i % 5 ? PAL.wood : PAL.woodDark);
  }

  // One tall wheel, on the near side.
  const wx = -23;
  const wy = -6;
  const rad = 6;
  for (let yy = -rad; yy <= rad; yy++) {
    for (let xx = -rad; xx <= rad; xx++) {
      const d = Math.hypot(xx, yy);
      if (d > rad + 0.4) continue;
      if (d > rad - 1.1) r(wx + xx, wy + yy, 1, 1, PAL.ink);
    }
  }
  const a0 = phase * Math.PI * 0.9;
  for (let k = 0; k < 6; k++) {
    const a = a0 + (k / 6) * Math.PI * 2;
    for (let q = 1; q < rad; q++) {
      r(wx + Math.round(Math.cos(a) * q), wy + Math.round(Math.sin(a) * q), 1, 1, PAL.woodDark);
    }
  }
  r(wx - 1, wy - 1, 2, 2, PAL.woodLight);

  if (s.look) drawPerson(ctx, px, py, cartPuller({ ...s, look: s.look }));
}
