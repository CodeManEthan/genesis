/* The three signs of what somebody is like, on the body itself: a feather in the hat, bare arms with broad shoulders, a sash.
 * All of it is painted over a figure that is already there, load and all, and has to look as if it lay behind whatever is carried. So before a sign is put down, what is there is read:
 * the figure is drawn twice more off the screen, once as it is, which tells what another painter has laid over it, and once in colours of its own, which tell cloth from an arm, a hat or a load.
 * Off the screen means no canvas either: a figure is nothing but rectangles, and they are filled into a list of numbers. It happens once for a picture, and the picture is kept. */
import { PAL, shade, type Ctx } from '../../../art.ts';
import { WADE, bodyOf, drawPerson, type Look, type PersonState } from '../../../art-people.ts';
import type { Trait } from '../../types.ts';
import type { Pic, Shift } from '../../page/types.ts';

type Over = NonNullable<Shift['over']>;
/** Two sizes and not three: on somebody 24 pixels tall the middle one cannot be told from either. Small up to level 4, large from 5 on. */
export type Size = 0 | 1;
export const sizeOf = (level: number): Size => (level > 4 ? 1 : 0);

const PLUME = { white: '#fffdf6', low: '#c4bccb', tip: '#2f6fd0', edge: '#4a4460' } as const;
const SASH = { red: '#e0263c', low: '#a3142c', lit: '#ffd76a' } as const;

/* ---- what is there ---- */
const L = 36, UP = 46, W = 73, H = 56; // the piece of the picture that is looked at, round the foot
/** Colours no load and no tool has. */
const DYE = { coat: '#18c44e', trim: '#2050e8', skin: '#e818c8', hair: '#10a8a0' } as const;
const NONE = 0, CLOTH = 1, SLEEVE = 2, LEG = 3, SKIN = 4, ARM = 5, FAR = 6, HAT = 7, BELT = 8, OTHER = 9;
const word = (hex: string): number => { const n = parseInt(hex.slice(1), 16); return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; };
let codes: Map<number, number> | null = null;
function codeOf(): Map<number, number> {
  if (codes) return codes; const m = new Map<number, number>(); const put = (hex: string, by: readonly number[], code: number): void => { for (const k of by) { const c = word(k ? shade(hex, k) : hex); if (!m.has(c)) m.set(c, code); } };
  put(DYE.coat, [0, 0.2, 0.16, 0.34, -0.24, -0.26, -0.3, -0.34], CLOTH); put(DYE.coat, [-0.28, -0.06, -0.42], SLEEVE); put(DYE.trim, [0, 0.24, 0.22, 0.2, -0.16, -0.24, -0.3], CLOTH);
  put(DYE.skin, [-0.06], ARM); put(DYE.skin, [-0.22], FAR); put(DYE.skin, [0, -0.12, 0.4, -0.2, -0.5], SKIN); for (const h of [DYE.hair, shade(DYE.hair, 0.72)]) put(h, [0, 0.2, 0.22, 0.24, -0.16, -0.24, -0.3], HAT);
  put('#ffe9a8', [0, -0.18, -0.3], HAT); put('#fdf8ef', [0, -0.16, -0.24], HAT); put(PAL.ink, [0, -0.2], LEG); put(shade(PAL.woodDark, -0.35), [0], LEG); put(PAL.woodDark, [0], BELT); return (codes = m);
}
/** As much of a drawing surface as `drawPerson` asks for: rectangles, and one to keep within. FAINT is anything that can be seen through. */
const FAINT = 1;
class Plain {
  px = new Uint32Array(W * H); globalAlpha = 1; private word = 0; private within = [0, 0, W, H]; private next = [0, 0, W, H]; private kept: [number, number[]][] = [];
  set fillStyle(c: string) { this.word = c[0] === '#' ? word(c) : FAINT; }
  clear(): void { this.px.fill(0); this.globalAlpha = 1; this.kept.length = 0; this.within = [0, 0, W, H]; }
  save(): void { this.kept.push([this.globalAlpha, this.within]); }
  restore(): void { const k = this.kept.pop(); if (k) [this.globalAlpha, this.within] = k; }
  beginPath(): void { this.next = [0, 0, W, H]; }
  rect(x: number, y: number, w: number, h: number): void { this.next = [x, y, x + w, y + h]; }
  clip(): void { const a = this.within, b = this.next; this.within = [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])]; }
  fillRect(x: number, y: number, w: number, h: number): void {
    const [ax, ay, bx, by] = this.within; const x0 = Math.max(ax, Math.round(x)), x1 = Math.min(bx, Math.round(x + w)); const c = this.globalAlpha < 1 ? FAINT : this.word; for (let r = Math.max(ay, Math.round(y)); r < Math.min(by, Math.round(y + h)); r++) if (x1 > x0) this.px.fill(c, r * W + x0, r * W + x1);
  }
}
const own = new Plain(), dyed = new Plain(); const seen = new Uint8Array(W * H), bareOf = new Uint8Array(W * H); // the second without what others laid over them
const DYED = new WeakMap<Look, Look>();
const dye = (l: Look): Look => { let d = DYED.get(l); if (!d) { d = { ...l, cut: l.cut === 'apron' ? 'skirt' : l.cut, ...DYE }; DYED.set(l, d); } return d; };
/** What stands at each pixel round the foot, facing right, and OTHER where anything lies over the figure or beside it. On a sheet the ground is painted behind them, and a pixel like the corner of the picture is empty. */
/** Reading the picture back costs more than all the rest of a sign. In a great crowd it is left out for whoever has nothing in their arms or on their back. */
let blind = false;
function look(c: Ctx, px: number, py: number, s: PersonState): Uint8Array {
  own.clear(); dyed.clear(); drawPerson(own as unknown as Ctx, L, UP, s); drawPerson(dyed as unknown as Ctx, L, UP, { ...s, wet: undefined, look: dye(s.look) });
  const m = c.getTransform(); const plain = m.a === 1 && m.d === 1 && !m.b && !m.c && Number.isInteger(m.e) && Number.isInteger(m.f); const now = plain && !blind ? new Uint32Array(c.getImageData(px - L + m.e, py - UP + m.f, W, H).data.buffer) : null; // stretched, nothing can be said of what others laid over it
  const code = codeOf(); const right = s.faceRight !== false; const a = own.px, b = dyed.px;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    const d = b[i]; let k = d <= FAINT ? NONE : code.get(d) ?? OTHER; const to = right ? i : y * W + W - 1 - x; bareOf[to] = k; if (now) { const n = now[i]; if (n >>> 24 === 255 && (a[i] > FAINT ? a[i] !== n : !a[i] && n !== now[0])) k = OTHER; } seen[to] = k;
  }
  return seen;
}

/** Paints one pixel in the figure's own frame if what is there may lie under it. */
interface Pen { (dx: number, dy: number, col: string, on: number): void; at(dx: number, dy: number): number }
const bit = (...k: number[]): number => k.reduce((n, x) => n | (1 << x), 0);
function pen(c: Ctx, px: number, py: number, s: PersonState): Pen {
  const m = look(c, px, py, s); const right = s.faceRight !== false; const most = s.wade ? -1 : 7;
  const at = (dx: number, dy: number): number => (dx < -L || dx > L || dy < -UP || dy > most ? OTHER : m[(dy + UP) * W + dx + L]);
  return Object.assign((dx: number, dy: number, col: string, on: number) => { if (on & (1 << at(dx, dy))) { c.fillStyle = col; c.fillRect(right ? px + dx : px - dx, py + dy, 1, 1); } }, { at });
}

/* ---- where things are on them ---- */
const frac = (p: number): number => p - Math.floor(p);
/** A child is squeezed towards the foot, as `drawPerson` does it. */
const child = (l: Look): readonly [number, number] => { const k = bodyOf(l); return k === 1 ? [1, 1] : [(k + 1) / 2 - 0.06, k]; };
const LYING = new Set(['sleep', 'down']);
const viewOf = (s: PersonState): 'side' | 'front' | 'back' => (s.act && s.act !== 'wave' && s.act !== 'point' ? 'side' : s.view ?? 'side');
/** How far the chest is from its usual height: the step, the breath, long legs. */
function rise(s: PersonState): number {
  const p = s.phase ?? 0; const up = s.look.tall ?? 0; const bob = s.moving && Math.abs(Math.sin((Math.floor(frac(p) * 8) / 8 + 1 / 16) * Math.PI * 2)) < 0.5 ? -1 : 0;
  switch (s.act) {
    case 'chop': return (frac(p) < 0.625 ? 0 : 1) - up;
    case 'hammer': return 4;
    case 'gather': case 'sleep': case 'down': return 0;
    case 'sit': case 'eat': return Math.sin(p * 1.9) > 0.6 ? 1 : 0;
    case 'tired': return (Math.sin(p * (s.moving ? 0 : 3.4)) > 0 ? 1 : 0) + bob;
    default: return bob + (!s.moving && Math.sin(p * 1.9) > 0.6 ? 1 : 0) - up;
  }
}
/** The top left of the face, facing right, from the foot. */
function face(s: PersonState): [number, number] {
  const p = s.phase ?? 0; const t = rise(s); const old = s.look.age === 'old'; let hx = -2, hy = -20 + t;
  switch (s.act) {
    case 'chop': hx = frac(p) < 0.625 ? -2 : -1; break;
    case 'gather': hx = 4; hy = frac(p) < 0.5 ? -12 : -17; break;
    case 'hammer': hx = 0; break;
    case 'sleep': hx = 8; hy = -9; break;
    case 'down': hx = 6; hy = -6; break;
    case 'sit': case 'eat': hy = -13 + t; break;
    case 'tired': hx = 3; hy = -16 + t; break;
    default: { const side = viewOf(s) === 'side'; hx += s.act === 'pull' || s.act === 'dig' ? 2 : s.act === 'warm' ? 1 : old && side && s.act !== 'hurt' ? 2 : 0; if (old) hy += 1; }
  }
  const [kx, k] = child(s.look); return k === 1 ? [hx, hy] : [Math.round((hx + 2.5) * kx - 2.5), Math.round((hy + 5) * k) - 5];
}
const deep = (s: PersonState): number => (s.wade && !LYING.has(s.act ?? '') ? Math.round(WADE[s.wade] * bodyOf(s.look)) : 0);

/* ---- a feather ---- */
/** From the root backwards, a pixel at a time: how far up its lower edge is, and how thick it is there. A plume that rises, leans back and hangs over at the end; it stays under and behind the mark over whoever is controlled. */
const PLUMES: readonly [readonly (readonly [number, number])[], readonly (readonly [number, number])[]] = [
  [[0, 1], [0, 2], [1, 2], [2, 3], [3, 2], [4, 2], [4, 1], [4, 1]],
  [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [4, 4], [5, 4], [6, 3], [6, 3], [6, 2], [6, 2], [5, 2]],
];
const HATS = new Set(['straw', 'cap', 'felt', 'wool']);
function drawFeather(c: Ctx, x: number, y: number, s: PersonState, big: Size, marked = false): void {
  const px = Math.round(x), py = Math.round(y); const put = pen(c, px, py, s); const hat = bit(CLOTH, HAT), on = bit(NONE, CLOTH, SLEEVE, HAT, BELT, LEG); let [hx, hy] = face(s); hy += deep(s); const [kx, k] = child(s.look);
  if (s.act === 'sleep' && HATS.has(s.look.head) && s.look.head !== 'wool') { hx = Math.round(-4 * kx); hy = Math.round(-8 * k) - (Math.sin((s.phase ?? 0) * 1.4) > 0.2 ? 1 : 0); } // the hat is on their belly
  if (s.act === 'down' && HATS.has(s.look.head)) { hx = Math.round(24 * kx); hy = Math.round(-2 * k); } // it has rolled away
  const l = PLUMES[big]; const low = marked && s.act !== 'sleep' && s.act !== 'down'; if (low) hx -= 3; const flat = low ? 0.4 : s.act === 'sleep' || s.act === 'down' ? 0.75 : s.act === 'hammer' && frac(s.phase ?? 0) < 0.6 ? 0.4 : s.load === 'pack' || s.load === 'frame' ? 1.5 : 1; // it lies back under the raised hammer and under the mark, and stands up before a load as high as the head
  l.forEach(([up, thick], i) => {
    const dx = hx + 3 - i, dy = hy - 1 - Math.round(up * flat); const tip = i >= l.length - (big ? 3 : 2); put(dx, dy + 1, PLUME.edge, i < 4 ? hat : on);
    for (let j = 0; j < thick; j++) put(dx, dy - j, tip ? PLUME.tip : j === 0 && thick > 1 ? PLUME.low : PLUME.white, on);
  });
}

/* ---- a sash ---- */
/** Two points of the body and where the end hangs from, how far down and which way. */
type Way = readonly [x0: number, y0: number, x1: number, y1: number, tx: number, ty: number, down: number, lean: number];
function wayOf(s: PersonState): Way {
  const t = rise(s); const fly = s.moving ? -1 : 0;
  switch (s.act) {
    case 'sleep': return [4, -7, -5, -2, -6, -2, 3, -1];
    case 'down': return [5, -7, -4, -2, -5, -3, 3, -1];
    case 'gather': return [3, -13, -3, -8, -3, -8, 5, 0];
    case 'sit': case 'eat': return s.worn ? [1, -8 + t, 2, -5 + t, 3, -7, 4, 0] : [2, -9 + t, -3, -4 + t, -4, -4 + t, 4, -1];
    case 'tired': return [3, -14 + t, -4, -8, -4, -8, 5, fly];
    case 'hammer': return [3, -11, -3, -5, -4, -5, 4, -1];
    default: break;
  }
  const v = viewOf(s); if (v !== 'side') return s.worn ? [-3, -15 + t, 3, -9 + t, v === 'back' ? 2 : 1, -7 + t, v === 'back' ? 6 : 5, 0] : [-3, -15 + t, 3, -9 + t, 4, -9 + t, 6, 0];
  return s.worn ? [0, -12 + t, 2, -9 + t, 2, -9 + t, 6, 0] : [2, -15 + t, -3, -9 + t, -4, -9 + t, 6, fly];
}
function drawSash(c: Ctx, x: number, y: number, s: PersonState, big: Size): void {
  const px = Math.round(x), py = Math.round(y); const put = pen(c, px, py, s); const [kx, k] = child(s.look); const d = deep(s); const [x0, y0, x1, y1, tx, ty, down, lean] = wayOf(s); const at = (dx: number, dy: number): [number, number] => [Math.round(dx * kx), Math.round(dy * k) + d];
  const body = bit(CLOTH, SLEEVE, s.load ? CLOTH : BELT), free = body | bit(NONE, LEG); const [ax, ay] = at(x0, y0), [bx, by] = at(x1, y1); const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay), 1); const wide = big ? 3 : 2;
  for (let i = 0; i <= n; i++) { const qx = Math.round(ax + ((bx - ax) * i) / n), qy = Math.round(ay + ((by - ay) * i) / n); put(qx, qy - 1, SASH.lit, body); for (let j = 0; j < wide; j++) put(qx, qy + j, j === wide - 1 ? SASH.low : SASH.red, body); }
  const [hx, hy] = at(tx, ty); const long = Math.max(2, Math.round((down + (big ? 1 : -1)) * (k < 1 ? k + 0.15 : 1))); const w = big ? 3 : 2;
  for (let j = 0; j < long; j++) for (let i = 0; i < w; i++) { const dx = hx + i - (w - 1) + Math.round((lean * j) / 2); put(tx > 0 ? hx + i : dx, hy + j, j === long - 1 ? SASH.lit : i === (tx > 0 ? w - 1 : 0) ? SASH.low : SASH.red, free); }
}

/* ---- bare arms ---- */
/** Whatever arm shows gets thicker, at the shoulder most, and there a shoulder is put on. */
function drawArms(c: Ctx, x: number, y: number, s: PersonState, big: Size): void {
  const px = Math.round(x), py = Math.round(y); const put = pen(c, px, py, s); const { skin } = s.look; const near = shade(skin, -0.06), lit = shade(skin, 0.18), low = shade(skin, -0.34); const on = bit(NONE, CLOTH, BELT); const [kx, k] = child(s.look);
  if (s.act === 'sleep') { const b = Math.sin((s.phase ?? 0) * 1.4) > 0.2 ? 1 : 0; const free = bit(NONE, CLOTH, BELT); const h = big ? 4 : 3; const y0 = Math.round(-7 * k) - b; for (let i = 0; i < Math.round((big ? 12 : 10) * kx); i++) { const thick = i < 5 ? h : h - 1; for (let j = 0; j < thick; j++) put(4 - i, y0 + j, j === 0 ? lit : j === thick - 1 ? low : near, free); } return; } // out over the blanket
  const was = (dx: number, dy: number): number => bareOf[(dy + UP) * W + dx + L]; const arm: [number, number][] = []; for (let dy = -UP; dy <= 0; dy++) for (let dx = -L; dx <= L; dx++) { const q = was(dx, dy); if (q === ARM || (q === FAR && viewOf(s) !== 'side')) arm.push([dx, dy]); }
  if (!arm.length) return; let top = 0; for (const [, dy] of arm) top = Math.min(top, dy); const more = new Map<number, number>(); const from = new Map<number, number>(); 
  const grow = (dx: number, dy: number, far: boolean): void => { const i = (dy + UP) * W + dx + L; if (!more.has(i)) more.set(i, far ? 1 : 0); from.set(dy, Math.min(from.get(dy) ?? 99, dx)); };
  for (const [dx, dy] of arm) { const far = was(dx, dy) === FAR; const high = dy < top + 3; grow(dx, dy - 1, far); if (big && dy === top && viewOf(s) !== 'side') grow(dx, dy - 2, far); grow(dx - 1, dy, far); if (high || big) grow(dx + 1, dy, far); if (big && high) { grow(dx - 2, dy, far); grow(dx + 2, dy, far); } }
  if (s.act === 'pull') for (const [dx, dy] of arm) put(dx, dy, was(dx, dy) === FAR ? shade(skin, -0.22) : near, bit(ARM, FAR)); // a cart is drawn with whoever pulls it, and in sleeves
  for (const [i, far] of more) { const dx = (i % W) - L, dy = Math.floor(i / W) - UP; put(dx, dy, dx === from.get(dy) && dy >= top ? low : far ? shade(skin, -0.22) : dy <= top ? lit : near, on); }
  if (!s.act && !s.load && !s.wade && !s.spear) { let foot = -UP; for (const [, dy] of arm) if (dy < -8 * k + 2) foot = Math.max(foot, dy); for (const [dx, dy] of arm) if (dy === foot && (put.at(dx, dy + 1) === SKIN)) put(dx, dy, '#5c3a28', bit(ARM, FAR)); } // a band of leather at the wrist
}

/** A sleeveless tunic for the hardy. Where cloth and skin are too alike the cloth is darkened, or the arms would be taken for sleeves. */
const bare = new WeakMap<Look, Look>();
export function hardyLook(l: Look): Look { let b = bare.get(l); if (!b) { b = { ...l, cut: 'tunic', coat: alike(l.coat, l.skin) ? shade(l.coat, -0.42) : l.coat }; bare.set(l, b); } return b; }
/** Everybody else has sleeves, and sleeves that are not the colour of their skin. */
const sleeved = new WeakMap<Look, Look>();
export function plainLook(l: Look): Look { let b = sleeved.get(l); if (!b) { b = l.cut === 'tunic' ? { ...l, cut: 'coat' } : l.cut === 'vest' && alike(l.coat, l.skin) ? { ...l, cut: 'coat', coat: l.trim, trim: l.coat } : l; sleeved.set(l, b); } return b; }
function alike(a: string, b: string): boolean { const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16); const d = (n: number): number => ((p >> n) & 255) - ((q >> n) & 255); return Math.sqrt((d(16) ** 2 * 2 + d(8) ** 2 * 4 + d(0) ** 2 * 3) / 9) < 48; }

/* ---- for the painter ---- */
const DRAW: Record<Trait, (c: Ctx, x: number, y: number, s: PersonState, big: Size) => void> = { adventurous: drawFeather, hardy: drawArms, charismatic: drawSash };
const signs = (t: Trait): readonly [Over, Over] => [{ key: `${t}0`, draw: (c, x, y, s) => DRAW[t](c, x, y, s, 0) }, { key: `${t}1`, draw: (c, x, y, s) => DRAW[t](c, x, y, s, 1) }];
/** What is painted over them, by trait and size. */
export const SIGNS: Record<Trait, readonly [Over, Over]> = { adventurous: signs('adventurous'), hardy: signs('hardy'), charismatic: signs('charismatic') };
/** The same for one of a great crowd with nothing in their arms: nobody looks what others laid over them. */
const unseeing = (o: Over): Over => ({ key: `${o.key}c`, draw: (c, x, y, s) => { blind = true; try { o.draw(c, x, y, s); } finally { blind = false; } } });
export const CROWD = Object.fromEntries(Object.entries(SIGNS).map(([t, l]) => [t, l.map(unseeing)])) as unknown as typeof SIGNS;
/** The feather of whoever is controlled: it lies back, clear of the mark over the head. */
export const MARKED: readonly [Over, Over] = [{ key: 'adventurous0m', draw: (c, x, y, s) => drawFeather(c, x, y, s, 0, true) }, { key: 'adventurous1m', draw: (c, x, y, s) => drawFeather(c, x, y, s, 1, true) }];

/* ---- on a simple figure ---- */
/** The same signs on the figure somebody is from far off: a few pixels each, over `simplePic` with its foot at (x, y). */
export function drawFigureSign(c: Ctx, x: number, y: number, trait: Trait, small = false): void {
  const r = (dx: number, dy: number, w: number, hh: number, col: string): void => { c.fillStyle = col; c.fillRect(x + dx, y + dy, w, hh); }; const h = small ? 5 : 8;
  if (trait === 'adventurous') { r(-3, -9 - h, 2, 2, PLUME.white); r(-5, -11 - h, 3, 2, PLUME.white); r(-6, -12 - h, 2, 2, PLUME.tip); }
  else if (trait === 'hardy') for (const d of [-5, 4]) { r(d, -2 - h, 2, h - 1, '#e0ae84'); r(d, -2 - h, 2, 1, '#f7d9b8'); }
  else { for (let i = 0; i < 6; i++) r(-3 + i, -2 - h + Math.round((i * (h - 2)) / 5), 2, 2, SASH.red); r(3, -4, 2, 4, SASH.red); }
}
/** That figure with its sign, as one picture. */
export const signedFigure = (pic: Pic, trait: Trait, small = false): Pic => ({ ...pic, w: 24, h: 32, ax: 12, ay: 28, key: `${pic.key}|${trait}`, draw: (c, x, y) => { pic.draw(c, x, y); drawFigureSign(c, x, y, trait, small); } });
