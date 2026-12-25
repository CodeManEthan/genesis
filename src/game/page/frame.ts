/* The world made into a `Frame`: who is on the screen and where between two ticks, what the painters make of them, the lights. It changes nothing in the world. */
import { walkZoom, ladder, type Cam, type Lens } from '../../camera.ts';
import { flicker, type Light } from '../../light.ts';
import { drawMarkerPass } from '../../marker.ts';
import type { PersonState } from '../../art-people.ts';
import type { GenesisMap } from '../../types.ts';
import { apart2, along, hash, heartOf, peopleIn, placeOf, ranked, reach, thingsOf, whereIs } from '../core.ts';
import { DAY, HOUR, WIDE, type Cell, type Goal, type LandId, type Person, type PersonId, type SquadId, type Thing, type ThingId, type TownId, type World } from '../types.ts';
import { PAINTERS } from '../parts/painters.ts';
import { aimPic, bannerPic, barPic, dotPic, goalPic, grown, hearthPic, wornPic } from '../parts/life/art.ts';
import { figureOf, lookOf, markPic, markerTip, personPic, settled, sharedLook, shinePic, type Dressed } from './crowd.ts';
import { CH, CW, cellPx, spotOf, standsAt, tileOf, type Px } from './ground.ts';
import { isThere } from './towns.ts';
import { FULL_PEOPLE, OWN_LOOKS, PASS_MS, STEPS, type Steps } from './settings.ts';
import type { Frame, Painter, Pic, Reach, Shift, Stamp, View } from './types.ts';

/** 0 by day, 1 in the night, straight between: 17:30 to 19, and 5 to 6:30. */
export function darkAt(t: number): number {
  const h = (7 + t / HOUR) % 24; return h >= 6.5 && h < 17.5 ? 0 : h >= 17.5 && h < 19 ? (h - 17.5) / 1.5 : h >= 5 && h < 6.5 ? 1 - (h - 5) / 1.5 : 1;
}
/** The rung a zoom stands on, as what there is to see from it. */
export function reachOf(l: Lens, zoom: number): Reach {
  const lad = ladder(l); if (zoom <= lad[0] + 1e-3) return 'wide'; const walk = walkZoom(l); let under = lad[0]; for (const z of lad) if (z < walk - 1e-3) under = z; return zoom >= under - 1e-3 ? 'close' : 'middle';
}

/** A light that is carried. Of those that stand close one keeps the light for all, and the others' own fade: `own` is how much of theirs is left, `dx`, `dy` and `more` where the common one lies from its keeper and how much wider it is. */
interface Flame { x: number; y: number; own: number; by: string | null; dx: number; dy: number; more: number; seed: number }
const WITH = 8; // so many of those along are looked after, or a crowd would clear the whole wood
const FIGHT = 12; // cells from the boar within which all round him and them is seen through
export const FADE = 0.2; // seconds until what stands before whoever is controlled is as clear as it gets
const NEAR = 4, APART = 5.5; // cells: within the one they join, beyond the other they part. Between the two nothing changes, or somebody on the line would flicker
/** How somebody is on the screen. The world knows a cell and a tick; what is between is made up here. `ox`, `oy`: a step aside, because somebody else is on the same spot; `slot` which one. `sx`, `sy`: how far a painter last moved them, on a raft or a bridge. */
interface Body { x: number; y: number; ax: number; ay: number; bx: number; by: number; ox: number; oy: number; vx: number; vy: number; right: boolean; view: 'side' | 'front' | 'back'; moving: boolean; phase: number; t: number; ranks: boolean; still: number; slot: number; close: number; sx: number; sy: number }
const WALK = 49.8; // world pixels a second across the screen at full pace, half of it up and down
const TORCH = 35 * 3.46; const PAST = TORCH * 1.6; // world pixels a torch throws its light to each side, and the most a common light of several does
const ASIDE: readonly Px[] = [[-7, 0], [7, 0], [0, 5], [-8, -5], [8, -5], [-14, 2], [14, 2], [0, -7]]; const ASIDE_PACE = 42; // world pixels, and how many of them a second
const HOUSE = { w: 30, h: 58, up: 50, left: 0.4 } as const; // what a house covers behind it, where the marker of somebody asleep in it hangs, and how much of it is left when somebody has to be seen through it
const STEP = 25; // world pixels to a full stride of two steps
export interface Watch { w: World; land: LandId; map: GenesisMap; lens: Lens; cam: Cam; me: Person | null; picked: string | null; ahead: number; dt: number; clock: number; dots: boolean; goal: Goal | null; full?: number; only?: ReadonlySet<PersonId>; aim?: Cell | null; work?: number | null } // ahead: how far into the next tick, 0 to 1. dots: the first two are marked from far off. full, only: for `/speed`. aim: the cell the first button is about, close by. work: how far a long piece of work is, 0 to 1
export type Seen = View & { box: { x0: number; y0: number; x1: number; y1: number }; full: number; goal: Goal | null; dots: boolean; aim: Cell | null; work: number | null; mark: number; past: { torches: [Person, Px][]; lamps: Thing[] } }; // mark: how many times its size a mark of the wide view is drawn. past: what stands just past the edge of the screen and throws light into it

const SHOWS = new Map<string, Painter>(); for (const p of PAINTERS) for (const k of p.kinds) SHOWS.set(k, p);
const PEOPLE = PAINTERS.filter((p) => p.person), GROUND = PAINTERS.filter((p) => p.ground), SHINE = PAINTERS.filter((p) => p.shine), LIGHTS = PAINTERS.filter((p) => p.lights);

/** The house somebody is asleep in, if they are. */
const bedOf = (w: Readonly<World>, p: Person): Thing | null => { const s = p.plan?.steps[0]; const x = s?.do === 'sleep' && s.at && !p.mask ? w.things[s.at] : undefined; return x?.beds ? x : null; };
/** Marks of the wide view are as large on the screen however far off it is. */
export const wideMark = (zoom: number): number => Math.max(1, Math.round(1.6 / zoom));
/** The gold mark of the wide view, for the next step of the story and for the place the keys are on. */
export const farGoal = (clock: number, zoom: number): Pic => grown(goalPic(Math.floor(clock * 3)), Math.max(1, Math.round(wideMark(zoom) * 0.6)));
const roots = new WeakMap<object, Map<Cell, Px>>();
/** Where on the ground a thing in a cell is drawn: a tree stands where the map has it, and not in the middle of its cell. */
function footAt(v: View, c: Cell): Px {
  const s = v.w.lands[v.land].survey; let m = roots.get(s); if (!m) { m = new Map(); const at = new Map(v.map.trees.map((t) => [Number(t.id.slice(2)), t])); for (const [id, cell] of s.trees) { const t = at.get(id); if (t) m.set(cell, [Math.round((t.gx - t.gy) * 16), Math.round((t.gx + t.gy) * 8)]); } roots.set(s, m); }
  return v.things.some((x) => x.at === c) ? cellPx(c) : m.get(c) ?? cellPx(c);
}

/** Half as wide as what stands in a cell, for the mark round its foot. */
/** A cart and whoever pulls it are one picture. On a slope the cart in it stands lower or higher than they do, and the shaft bends to it. */
const trailing = (pic: Pic, n: number, right: boolean): Pic => ({ ...pic, key: `${pic.key}|t${n}`, h: pic.h + 24, ay: pic.ay + 12, draw: (c, x, y) => {
  for (let i = 0; i < 5; i++) { // from them backwards: themselves, three pieces of the shaft, the cart
    const from = i ? 3 + i * 2 : -64, to = i < 4 ? 5 + i * 2 : 64; const x0 = right ? x - to : x + from; c.save(); c.beginPath(); c.rect(x0, y - 80, to - from, 120); c.clip(); pic.draw(c, x, y + Math.round((n * i) / 4)); c.restore();
  }
} });
const wideOf = (v: View, c: Cell): number => { let r = 14; for (const x of v.things) if (x.at === c && !x.puller) r = Math.max(r, x.beds ? 34 : x.kind === 'life/store' ? 26 : x.pull ? 20 : 16); return r; };

export function makeFramer(steps: Steps = STEPS) {
  const bodies = new Map<PersonId, Body>(); let world: World | null = null; let pass: { from: Px; to: PersonId; at: number } | null = null; let marked: PersonId | null = null; const roads = new Map<string, Px[]>();
  const spent = { people: 0 };

  function body(w: World, p: Person): Body {
    let b = bodies.get(p.id); if (b && b.t === w.t) return b; const ranks = !!p.squad && ranked(w, p); const [x, y] = spotOf(w, p);
    if (!b) { b = { x, y, ax: x, ay: y, bx: x, by: y, ox: 0, oy: 0, vx: 0, vy: 0, right: (p.look * 7) % 3 > 0, view: 'side', moving: false, phase: (p.look % 10) / 10, t: w.t, ranks, still: 0, slot: -1, close: 0, sx: 0, sy: 0 }; bodies.set(p.id, b); return b; }
    const gone = w.t - b.t; b.t = w.t;
    if (gone < 0 || gone > 8 || Math.hypot((x - b.x) / CW, (y - b.y) / CH) > 6) { if (Math.hypot(x - b.x, y - b.y) > 1) Object.assign(b, { ox: 0, oy: 0, slot: -1, close: 0, sx: 0, sy: 0 }); Object.assign(b, { x, y, ax: x, ay: y, bx: x, by: y, vx: 0, vy: 0, ranks }); return b; } // carried, or time went by: who stayed where they were keeps their step aside
    if (ranks || b.ranks) { b.ranks = ranks || Math.hypot((x - b.x) / CW, (y - b.y) / CH) > 0.3; b.ax = b.x; b.ay = b.y; b.bx = x; b.by = y; } // in the ranks they slide to their place
    else { b.ax = b.bx; b.ay = b.by; b.bx = x; b.by = y; const k = 0.75 ** gone; b.vx = b.vx * k + ((x - b.ax) / gone) * 20 * (1 - k); b.vy = b.vy * k + ((y - b.ay) / gone) * 20 * (1 - k); }
    return b;
  }
  /** One frame on: where they are now, which way they look, how far through a step. */
  function move(b: Body, ahead: number, dt: number): void {
    const px = b.x, py = b.y;
    if (b.ranks) { // at walking pace, and at most half as fast again
      const dx = b.bx - b.x, dy = (b.by - b.y) * 2; const d = Math.hypot(dx, dy); const go = Math.min(d, Math.min(WALK * 1.5, d / 0.45) * dt); if (d > 0.01) { b.x += (dx / d) * go; b.y += (dy / d / 2) * go; }
      const k = Math.exp(-dt * 6); if (dt > 0) { b.vx = b.vx * k + ((b.x - px) / dt) * (1 - k); b.vy = b.vy * k + ((b.y - py) / dt) * (1 - k); }
    } else { b.x = b.ax + (b.bx - b.ax) * ahead; b.y = b.ay + (b.by - b.ay) * ahead; }
    const fast = Math.hypot(b.vx, b.vy * 2); b.still = fast > 6 ? 0 : b.still + dt; b.moving = b.still < 0.12 && fast > 1;
    if (b.moving) {
      b.phase += Math.min(6, Math.hypot(b.x - px, (b.y - py) * 2)) / STEP; if (Math.abs(b.vx) > 5) b.right = b.vx > 0;
      const up = Math.abs(b.vy) * 2; const across = Math.abs(b.vx); if (across > up * 0.62) b.view = 'side'; else if (across < up * 0.42) b.view = b.vy > 0 ? 'front' : 'back';
    } else b.phase += dt;
  }

  /** Two on one spot stand a little apart. Whoever is there keeps their side when another comes, and the lower number chooses first; nobody jumps, they step. */
  function spread(w: World, l: readonly Person[], dt: number): void {
    const by = new Map<number, Body[]>(); const key = (x: number, y: number): number => Math.floor(x / 10) * 4096 + Math.floor(y / 6); const who: Body[] = []; const num = (p: Person): number => Number(p.id.slice(1));
    for (const p of [...l].sort((a, z) => num(a) - num(z))) { const b = bodies.get(p.id)!; if (b.ranks || p.pulls || p.down !== null || bedOf(w, p)) { b.slot = -1; b.close = b.ox = b.oy = 0; continue; } who.push(b); const k = key(b.x, b.y); const at = by.get(k); if (at) at.push(b); else by.set(k, [b]); }
    for (const b of who) {
      let near = false; let taken = 0; const i = Math.floor(b.x / 10), j = Math.floor(b.y / 6);
      for (let q = -1; q < 2; q++) for (let r = -1; r < 2; r++) for (const o of by.get((i + q) * 4096 + j + r) ?? []) { if (o === b || Math.abs(o.x - b.x) >= 9 || Math.abs(o.y - b.y) >= 5 || o.moving !== b.moving || (b.moving && o.vx * b.vx + o.vy * b.vy * 4 < 0)) continue; near = true; if (o.slot >= 0) taken |= 1 << o.slot; }
      b.close = near ? b.close + dt : 0; if (!near) b.slot = -1; else if (b.slot < 0 && b.close > 0.12) for (let s = 0; s < ASIDE.length; s++) if (!(taken & (1 << s))) { b.slot = s; break; }
      const [x, y] = b.slot < 0 ? [0, 0] : ASIDE[b.slot]; const dx = x - b.ox, dy = y - b.oy; const d = Math.hypot(dx, dy); if (d < 0.01) continue; const go = Math.min(1, (ASIDE_PACE * dt) / d); b.ox += dx * go; b.oy += dy * go;
    }
  }
  const spot = (b: Body): Px => [b.x + b.ox, b.y + b.oy];
  /** What several painters lay over somebody is all seen, the later over the earlier. */
  const lay = (a: Shift['over'], b: Shift['over']): Shift['over'] => (a && b ? { key: `${a.key}+${b.key}`, draw: (c, x, y, s) => { a.draw(c, x, y, s); b.draw(c, x, y, s); } } : b ?? a);
  /** Somebody carried along by a painter, and not only standing a little higher or shivering. */
  const carried = (b: Body): boolean => Math.hypot(b.sx, b.sy) > 6;
  /** Houses that stand before whoever is controlled, and how clear they have become, 0 to 1. */
  const veils = new Map<ThingId, number>();
  function unveil(v: Seen, dt: number): void {
    const b = v.me && v.me.land === v.land && v.reach !== 'wide' && !bedOf(v.w, v.me) ? bodies.get(v.me.id) : null; const before = new Set<ThingId>(); if (b) { const [x, y] = spot(b); for (const h of v.things) if (h.beds) { const [hx, hy] = cellPx(h.at); if (Math.abs(hx - x) < HOUSE.w && hy > y + 1 && hy - y < HOUSE.h) before.add(h.id); } }
    for (const id of before) veils.set(id, Math.min(1, (veils.get(id) ?? 0) + dt / FADE)); for (const [id, k] of veils) if (!before.has(id)) { if (k <= dt / FADE) veils.delete(id); else veils.set(id, k - dt / FADE); }
  }
  const veil = (id: ThingId): number => 1 - (1 - HOUSE.left) * (Math.round((veils.get(id) ?? 0) * 5) / 5);

  /** Whoever and whatever is on the screen. */
  function look(o: Watch): Seen {
    const { w, land, lens, cam, me, map } = o; if (world !== w) { bodies.clear(); roads.clear(); flames.clear(); veils.clear(); world = w; pass = null; marked = null; }
    const rung = reachOf(lens, cam.zoom); const x0 = cam.cx, y0 = cam.cy, x1 = x0 + lens.vw / cam.zoom, y1 = y0 + lens.vh / cam.zoom; const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    const first = ((w.slices.life as { first?: PersonId[] } | undefined)?.first ?? []); const own = (p: Person): boolean => p === me || p.id === o.picked || first.includes(p.id);
    const list: [Person, number][] = []; const wide = rung === 'wide'; const past: Seen['past'] = { torches: [], lamps: [] };
    for (const p of peopleIn(w, land)) {
      if ((wide && !own(p)) || (o.only && !o.only.has(p.id))) continue; let b = bodies.get(p.id);
      if (b && !own(p) && p.hand !== 'torch' && b.t !== w.t && (b.x < x0 - 160 || b.x > x1 + 160 || b.y < y0 - 120 || b.y > y1 + 160) && (w.t + p.look) % 16 > 1 && w.t - b.t < 40) continue; // far off the screen: looked at again now and then
      b = body(w, p); move(b, o.ahead, o.dt); if (b.x + b.sx < x0 - 40 || b.x + b.sx > x1 + 40 || b.y + b.sy < y0 - 8 || b.y + b.sy > y1 + 48) { if (p.hand === 'torch' && p.down === null && b.x > x0 - PAST && b.x < x1 + PAST && b.y > y0 - PAST / 2 && b.y < y1 + PAST / 2) past.torches.push([p, [b.x, b.y]]); continue; } list.push([p, own(p) ? -1 : Math.hypot(b.x - mx, (b.y - my) * 1.4)]);
    }
    list.sort((a, b) => a[1] - b[1]); const shown = list.map(([p]) => p); if (!wide) spread(w, shown, o.dt); const here = new Set(shown);
    const where = (p: Person): { gx: number; gy: number } => { return tileOf(...spot(bodies.get(p.id) ?? body(w, p))); };
    const rafts = new Set<unknown>(); for (const p of shown) { const s = p.plan?.steps[0]; if (s?.do === 'act' && carried(bodies.get(p.id)!)) rafts.add(s.act.on); }
    const things: Thing[] = []; for (const x of thingsOf(w, land)) { if (rafts.has(x.id)) { things.push(x); continue; } if (x.puller && w.people[x.puller]) { if (here.has(w.people[x.puller])) things.push(x); continue; } const [px, py] = standsAt(w, x); if (px > x0 - 90 && px < x1 + 90 && py > y0 - 40 && py < y1 + 110) things.push(x); else if (x.light) { const r = 35 * x.light.r + PAST; if (px > x0 - r && px < x1 + r && py > y0 - r / 2 && py < y1 + r / 2) past.lamps.push(x); } } // as far as it dims another that can still be seen
    const rank = new Map(shown.map((p, i) => [p, i]));
    const v: Seen = {
      w, land, me, reach: rung, shown, things, map, clock: o.clock, dark: darkAt(w.t + o.ahead), box: { x0, y0, x1, y1 }, full: o.full ?? (rung === 'close' ? FULL_PEOPLE : 0), goal: o.goal, dots: o.dots, aim: o.aim ?? null, work: o.work ?? null, mark: wideMark(cam.zoom), past, at: (c) => { const [x, y] = cellPx(c); return tileOf(x, y); }, where,
      how: (p) => { const b = bodies.get(p.id) ?? body(w, p); const q = p.squad ? w.squads[p.squad] : null; return settled({ look: dress(w, p, rank.get(p) ?? 0, own(p)).look, faceRight: b.right, view: b.view, moving: b.moving, phase: b.phase, ...(q && q.who[0] === p.id ? { leader: true } : {}) }); },
    };
    unveil(v, o.dt); return v;
  }
  const dress = (w: World, p: Person, i: number, own: boolean): Dressed => (own || i < OWN_LOOKS ? lookOf(w, p) : sharedLook(w, p));

  /** Everybody's picture and what they hold. */
  function people(v: Seen, standing: Stamp[], shine: Stamp[], torches: [Person, Px][]): void {
    const { w, me } = v; const first = ((w.slices.life as { first?: PersonId[] } | undefined)?.first ?? []);
    v.shown.forEach((p, i) => {
      const bed = bedOf(w, p); if (bed) { if (p === me) { const [hx, hy] = cellPx(bed.at); mark(v, p, v.how(p), [hx, hy - HOUSE.up], shine, undefined, undefined, true); } return; } // indoors: nothing of them on the wall
      const b = bodies.get(p.id)!; const at = spot(b);
      if (i >= v.full) { standing.push({ pic: figureOf(w, p, b.moving && Math.floor(b.phase * 4) % 2 ? 1 : 0), x: at[0], y: at[1] }); if (p.hand === 'torch') torches.push([p, at]); if (p === me) mark(v, p, v.how(p), at, shine); return; }
      const own = p === me || first.includes(p.id); const d = dress(w, p, i, own); let s: PersonState = v.how(p); let sh: Shift = {};
      for (const q of PEOPLE) { const { lift, dx, dy, hide, small, over, trail: _, ...more } = q.person!(v, p); s = { ...s, ...more }; if (lift || dx || dy || hide || small || over) sh = { lift: (sh.lift ?? 0) + (lift ?? 0), dx: (sh.dx ?? 0) + (dx ?? 0), dy: (sh.dy ?? 0) + (dy ?? 0), hide: sh.hide || hide, small: small ?? sh.small, over: lay(sh.over, over) }; }
      if (s.act && s.act !== 'tired' && s.act !== 'pull' && s.act !== 'wave' && s.act !== 'point') { s.moving = false; s.view = 'side'; } s = settled({ ...s, phase: s.moving ? b.phase : s.act ? b.phase * 1.1 : b.phase }); if (sh.small) s.look = { ...s.look, age: sh.small === 1 ? 'small' : 'child' };
      const dd = s.look === d.look ? d : { key: `${d.key}${s.look.cut}${s.look.age ?? ''}`, look: s.look }; const x = Math.round(at[0]) + (sh.dx ?? 0), y = Math.round(at[1]) + (sh.dy ?? 0) - (sh.lift ?? 0); b.sx = sh.dx ?? 0; b.sy = sh.dy ?? 0;
      if (!sh.hide) standing.push({ pic: personPic(dd, s, sh.over), x, y, foot: at[1] }); else if (p.pulls && sh.over) { const o = sh.over, st = s; standing.push({ pic: { key: `over|${o.key}|${st.faceRight}`, w: 64, h: 48, ax: 32, ay: 38, draw: (c, px, py) => o.draw(c, px, py, st) }, x, y, foot: at[1] + 1 }); } // whoever pulls a cart is drawn with it, and what is laid over them by itself
      if (s.torch) torches.push([p, at]);
      if (v.dark > 0 && (s.torch || s.leader) && !sh.hide && !hidden(v, x, y - 16)) shine.push({ pic: shinePic(dd, s), x, y });
      if (p === me) { const inside = !!sh.hide && !p.pulls; mark(v, p, s, inside ? [x, y - HOUSE.up] : [x, y], shine, dd, sh.over, inside); }
    });
  }
  /** The marker, or its way over from whoever had it before. */
  function mark(v: Seen, p: Person, s: PersonState, at: Px, shine: Stamp[], d: Dressed = { key: String(p.look), look: s.look }, over?: Shift['over'], indoors = false): void {
    const now = v.clock * 1000; if (marked !== p.id) { const old = marked ? bodies.get(marked) : null; if (old && Math.hypot(old.x - at[0], old.y - at[1]) < 700) pass = { from: [old.x + old.ox, old.y + old.oy - 30], to: p.id, at: now }; marked = p.id; }
    const [tx, ty] = indoors ? [0, -8] : markerTip(s);
    if (pass && pass.to === p.id && now - pass.at < PASS_MS) {
      const k = Math.floor(((now - pass.at) / PASS_MS) * 12) / 12; const from: Px = [Math.round(pass.from[0] - at[0]), Math.round(pass.from[1] - at[1])]; const w = Math.abs(from[0]) + 80, h = Math.abs(from[1]) + 160 + Math.round(Math.hypot(...from) * 0.25);
      const ax = Math.max(0, -from[0]) + 40, ay = Math.max(0, -from[1]) + h - Math.abs(from[1]) - 40; shine.push({ x: at[0], y: at[1], pic: { key: `pass|${from}|${tx},${ty}|${k}`, w, h: h + 40, ax, ay, draw: (c, x, y) => drawMarkerPass(c, [x + from[0], y + from[1]], [x + tx, y + ty], k) } }); return;
    }
    pass = null; if (v.reach === 'wide') return;
    if (v.reach === 'close' && !indoors) shine.push({ pic: markPic(d, s, Math.sin(v.clock * 4) > 0, v.dark > 0.3 ? 0.5 : 0, over), x: at[0], y: at[1] });
    else shine.push({ pic: dotPic(true, Math.sin(v.clock * 4) > 0), x: at[0], y: at[1] - (indoors ? 0 : 14) });
    if (v.work !== null && !indoors) shine.push({ pic: barPic(v.work), x: at[0], y: at[1] + 6 });
  }

  /* ---- light ---- */
  const flames = new Map<string, Flame>(); let burnt = -1;
  /** Torches that stand close together as one light. Nothing about it is sudden: whoever joins or parts, their light fades, and the common one slides and widens. */
  function joined(l: [key: string, at: Px, seed: number][], clock: number): Light[] {
    const dt = burnt < 0 ? 0 : Math.max(0, Math.min(0.25, clock - burnt)); burnt = clock; const here = new Set(l.map(([k]) => k)); const cells = (a: Flame, b: Flame): number => Math.hypot((a.x - b.x) / CW, (a.y - b.y) / CH); const fresh: Flame[] = [];
    for (const [k, [x, y], seed] of l) { const f = flames.get(k); if (f) { f.x = x; f.y = y; } else { const n: Flame = { x, y, own: 1, by: null, dx: 0, dy: 0, more: 0, seed }; flames.set(k, n); fresh.push(n); } }
    for (const [k, f] of flames) if (!here.has(k)) { // it went out: the first of the others goes on with the light, from where it is
      flames.delete(k); if (f.by) continue; let heir: string | null = null; for (const [q, m] of flames) if (m.by === k && here.has(q)) { if (heir) m.by = heir; else { heir = q; Object.assign(m, { by: null, own: f.own, dx: f.x + f.dx - m.x, dy: f.y + f.dy - m.y, more: f.more }); } }
    }
    for (const f of flames.values()) if (f.by && cells(f, flames.get(f.by)!) > APART) f.by = null;
    const keepers: [string, Flame][] = []; for (const e of flames) if (!e[1].by) keepers.push(e);
    for (let i = keepers.length - 1; i > 0; i--) { const [k, f] = keepers[i]; let to: string | null = null; let bd = NEAR; for (let j = 0; j < i; j++) { const d = cells(f, keepers[j][1]); if (d <= bd) { bd = d; to = keepers[j][0]; } } if (!to) continue; f.by = to; for (const m of flames.values()) if (m.by === k) m.by = cells(m, flames.get(to)!) > APART ? null : to; }
    const of = new Map<string, { x: number; y: number; n: number; far: number }>(); for (const [k, f] of flames) { const g = f.by ?? k; const q = of.get(g) ?? { x: 0, y: 0, n: 0, far: 0 }; q.x += f.x; q.y += f.y; q.n++; of.set(g, q); }
    for (const [k, f] of flames) { const q = of.get(f.by ?? k)!; q.far = Math.max(q.far, Math.hypot(f.x - q.x / q.n, (f.y - q.y / q.n) * 2)); }
    const ease = 1 - Math.exp(-dt * 3); const out: Light[] = [];
    for (const [k, f] of flames) {
      const q = f.by ? null : of.get(k)!; const dx = q ? q.x / q.n - f.x : 0, dy = q ? q.y / q.n - f.y : 0, more = q ? q.far * 0.7 : 0; const quick = fresh.includes(f) ? 1 : ease; f.dx += (dx - f.dx) * quick; f.dy += (dy - f.dy) * quick; f.more += (more - f.more) * quick;
      f.own = f.by ? (quick === 1 ? 0 : Math.max(0, f.own - dt / 0.8)) : Math.min(1, f.own + dt / 0.8); if (f.own > 0.01) out.push({ x: f.x + f.dx, y: f.y + f.dy, r: TORCH + f.more, squash: 0.5, strength: 0.95 * f.own * flicker(clock, f.seed), tint: 'torch' });
    }
    return out;
  }
  function lights(v: Seen, torches: [Person, Px][]): Light[] {
    const { w } = v; const out: Light[] = []; if (v.dark <= 0) return out;
    if (v.reach === 'wide') { // one light for a town, larger for more people; and whatever burns outside one
      for (const x of v.things) if (x.light && (x.light.to < 0 || x.light.to > w.t) && !(x.kind === 'homes/house' && !x.town)) { const [px, py] = cellPx(x.at); const t = x.town && w.towns[x.town]; if (t && t.land === v.land && apart2(x.at, heartOf(w, t)) <= 400) continue; out.push({ x: px, y: py, r: 35 * x.light.r, squash: 0.5, strength: 0.9, tint: 'fire' }); }
      for (const t of Object.values(w.towns)) if (t.land === v.land) { const n = v.things.some((x) => x.town === t.id && x.light && (x.light.to < 0 || x.light.to > w.t)); if (!n) continue; const [px, py] = cellPx(heartOf(w, t)); out.push({ x: px, y: py, r: 130 + Math.min(170, 12 * Math.sqrt(sizeOf(w, t.id)) * 1.5), squash: 0.5, strength: 0.95, tint: 'window' }); }
      const led = new Set<SquadId>(); for (const p of peopleIn(w, v.land)) { if (p.hand !== 'torch' || p.down !== null) continue; if (p.squad) { if (led.has(p.squad)) continue; led.add(p.squad); } const [x, y] = spotOf(w, p); out.push({ x, y, r: TORCH, squash: 0.5, strength: 0.9, tint: 'torch' }); } // one for a squad
      return out;
    }
    for (const x of [...v.things, ...v.past.lamps]) if (x.light && (x.light.to < 0 || x.light.to > w.t)) { const [px, py] = cellPx(x.at); const fire = x.kind === 'hands/fire'; out.push({ x: px, y: py, r: 35 * x.light.r, squash: 0.5, strength: fire ? Math.min(1, flicker(v.clock, Number(x.id.slice(1)))) : 0.9, tint: fire ? 'fire' : 'window' }); }
    const lit = new Map<SquadId, [number, number]>(); const burn: [string, Px, number][] = [];
    for (const [p, at] of [...torches, ...v.past.torches]) { // one light for a squad, never one a head: the leader's, or else the first in its ranks
      const e: [string, Px, number] = [p.id, at, p.look]; if (p.squad && ranked(w, p)) { const n = w.squads[p.squad].who.indexOf(p.id); const had = lit.get(p.squad); e[0] = p.squad; if (had) { if (n < had[1]) { burn[had[0]] = e; had[1] = n; } continue; } lit.set(p.squad, [burn.length, n]); } burn.push(e);
    }
    if (steps.join) out.push(...joined(burn, v.clock)); else for (const [, [x, y], seed] of burn) out.push({ x, y, r: TORCH, squash: 0.5, strength: 0.95 * flicker(v.clock, seed), tint: 'torch' }); for (const q of LIGHTS) out.push(...q.lights!(v)); return shared(out);
  }
  /** Many lights on one spot are no brighter than two: each gives its share, or the air over a crowd would turn white. */
  function shared(l: Light[]): Light[] {
    if (l.length < 3) return l; return l.map((a) => { let n = 0; for (const b of l) { const d = Math.hypot(a.x - b.x, (a.y - b.y) * 2) / Math.max(a.r, b.r); if (d < 0.9) n += b.strength * (1 - d); } return n > 1.7 ? { ...a, strength: (a.strength * 1.7) / n } : a; });
  }
  /** What shines is painted over the dark, so what stands behind a house is left out by hand. */
  const hidden = (v: Seen, x: number, y: number): boolean => v.things.some((h) => { if (!h.beds || veils.has(h.id)) return false; const [hx, hy] = cellPx(h.at); return Math.abs(x - hx) < 26 && hy - y > 4 && hy - y < 46 + 14; });
  const sizes = new WeakMap<World, { t: number; n: Map<string, number> }>();
  function sizeOf(w: World, id: TownId): number { let s = sizes.get(w); if (!s || w.t - s.t > 200 || w.t < s.t) { s = { t: w.t, n: new Map() }; for (const p of Object.values(w.people)) s.n.set(p.town, (s.n.get(p.town) ?? 0) + 1); sizes.set(w, s); } return s.n.get(id) ?? 0; }

  /* ---- from far off ---- */
  /** The line worn between two towns: each to the nearest two it can walk to. */
  function worn(v: Seen): Stamp[] {
    const { w, land } = v; const t = Object.values(w.towns).filter((x) => x.land === land && sizeOf(w, x.id) > 0); if (t.length < 2) return []; const out: Stamp[] = []; const seen = new Set<string>();
    for (const a of t) for (const b of t.filter((x) => x !== a).sort((x, y) => apart2(x.at, a.at) - apart2(y.at, a.at)).slice(0, 2)) {
      const k = [a.id, b.id].sort().join(); if (seen.has(k)) continue; seen.add(k); let l = roads.get(k + w.lands[land].stamp);
      if (!l) { l = []; if (reach(w, land, a.at, b.at)) { let last = -1; for (let g = 0; g < 200_000; g += 700) { const c = along(w, land, a.at, b.at, g); if (c === last) break; last = c; l.push(cellPx(c)); } } roads.set(k + w.lands[land].stamp, l); }
      l.forEach(([x, y], i) => out.push({ pic: wornPic(i), x, y }));
    }
    return out;
  }
  function far(v: Seen, flat: Stamp[], shine: Stamp[]): void {
    flat.push(...worn(v)); const beat = Math.floor(v.clock * 2); const k = Math.round(v.dark * 4) / 4;
    if (k > 0 && v.mark > 2) for (const t of Object.values(v.w.towns)) if (t.land === v.land && sizeOf(v.w, t.id) && isThere(v.w as World, t)) { const [x, y] = cellPx(heartOf(v.w as World, t)); shine.push({ pic: grown(hearthPic(), v.mark - 1), x, y, fade: k }); }
    for (const q of Object.values(v.w.squads)) if (q.land === v.land && q.order.do !== 'hold' && q.order.do !== 'camp') { const [x, y] = cellPx(q.trail[0]); shine.push({ pic: grown(bannerPic(beat), v.mark), x, y }); }
    if (v.dots) for (const p of v.shown) if (p !== v.me) { const b = bodies.get(p.id)!; shine.push({ pic: grown(dotPic(false, false), v.mark), x: b.x, y: b.y }); }
    if (v.me) { const b = bodies.get(v.me.id); if (b) shine.push({ pic: grown(dotPic(true, Math.sin(v.clock * 4) > 0), v.mark), x: b.x, y: b.y }); }
  }

  /** Flat on the ground, and part clear over everything as well, more by night: a wood or the dark would hide it. */
  const onGround = (v: Seen, s: Stamp, flat: Stamp[], shine: Stamp[]): void => { flat.push(s); shine.push({ ...s, fade: (2 + Math.round(v.dark * 2)) / 5 }); };
  function frame(v: Seen, cam: Cam): Frame {
    const t0 = performance.now(); const { x0, y0, x1, y1 } = v.box; const flat: Stamp[] = [], standing: Stamp[] = [], shine: Stamp[] = []; const torches: [Person, Px][] = [];
    const seen = (s: Stamp): boolean => s.x - s.pic.ax < x1 && s.x - s.pic.ax + s.pic.w > x0 && s.y - s.pic.ay < y1 && s.y - s.pic.ay + s.pic.h > y0;
    for (const q of GROUND) for (const s of q.ground!(v)) if (seen(s)) flat.push(s); flat.sort((a, b) => (b.low ?? 0) - (a.low ?? 0)); for (const x of v.things) {
      let up = 0, across = 0, down = 0, trail = 0; const by = x.puller && v.w.people[x.puller]; if (by && v.reach !== 'wide') { let away = false; for (const q of PEOPLE) { const o = q.person!(v, by); if (o.hide && o.dx !== undefined) away = true; trail += o.trail ?? 0; if (o.lift) { up += o.lift; across += o.dx ?? 0; down += o.dy ?? 0; } } if (away) continue; } // a cart goes over a bridge as high as whoever pulls it, and on a raft it is drawn with the raft
      const l = SHOWS.get(x.kind)?.things?.(v, x)?.map((s) => (up || trail ? { ...s, pic: trail ? trailing(s.pic, trail, v.how(by as Person).faceRight !== false) : s.pic, x: s.x + across, y: s.y + down - up, foot: s.foot ?? s.y } : s)); if (l) { const k = veils.has(x.id) ? veil(x.id) : 1; for (const s of l) if (seen(s)) standing.push(k < 1 ? { ...s, fade: k } : s); } }
    if (v.goal && v.goal.land === v.land) { const [x, y] = cellPx(v.goal.at); if (v.reach !== 'wide') onGround(v, { pic: goalPic(Math.floor(v.clock * 3), false), x, y }, flat, shine); else if (!(v.dots && v.goal.say.key === 'life/meet')) shine.push({ pic: farGoal(v.clock, cam.zoom), x, y }); }
    if (v.aim !== null && v.reach === 'close') { const [x, y] = footAt(v, v.aim); onGround(v, { pic: aimPic(wideOf(v, v.aim)), x, y }, flat, shine); }
    if (v.reach === 'wide') far(v, flat, shine); else people(v, standing, shine, torches); for (const q of SHINE) for (const s of q.shine!(v)) if (seen(s) && !hidden(v, s.x, s.y)) shine.unshift(s);
    const mine = v.me && v.reach !== 'wide' && !bedOf(v.w, v.me) && v.shown.includes(v.me) ? bodies.get(v.me.id) : null; const l = lights(v, torches); spent.people = performance.now() - t0;
    const see: { x: number; y: number; more?: 1 }[] = []; if (v.reach !== 'wide') { const add = (x: number, y: number, more?: 1): void => { see.push({ x: Math.round(x), y: Math.round(y), ...(more && { more }) }); }; const him = v.things.find((x) => x.kind === 'boar/boar'); const at = him && SHOWS.get(him.kind)?.things?.(v, him)[0]; const fight = !!at && !!mine && Math.hypot((at.x - mine!.x) / CW, (at.y - mine!.y) / CH) <= FIGHT; if (at) add(at.x, at.y, 1); if (mine) { add(mine.x + mine.ox, mine.y + mine.oy, fight ? 1 : undefined); const with_ = v.me?.squad; if (with_) { let n = 0; for (const p of v.shown) { if (p === v.me || p.squad !== with_ || n >= WITH) continue; const b = bodies.get(p.id); if (b && !bedOf(v.w, p)) { n++; add(b.x + b.ox, b.y + b.oy); } } } for (const x of v.things) if (x.kind === 'hands/fire') { const [px, py] = cellPx(x.at); if (Math.hypot((px - mine.x) / CW, (py - mine.y) / CH) <= 3.5) add(px, py); } } for (let i = 0; i < standing.length; i++) { const s = standing[i]; if (s.pic.key.startsWith('boar/bush|') && see.some((q) => s.y > q.y && s.y - q.y < 34 && Math.abs(s.x - q.x) < (q.more ? 44 : 24))) standing[i] = { ...s, fade: 0.3 }; } /* a berry bush is as high as they are */ if (v.goal && v.goal.land === v.land) add(...cellPx(v.goal.at)); }
    return { cam, land: v.land, hour: (7 + v.w.t / HOUR) % 24, dark: v.dark, clock: v.clock, flat, standing, lights: l, shine, see };
  }
  return { look, frame, spent, at: (p: Person): Px | null => { const b = bodies.get(p.id); if (!b) return null; const [x, y] = spot(b); return carried(b) ? [x + b.sx, y + b.sy] : [x, y]; }, facing: (p: Person): readonly [number, number] | null => { const b = bodies.get(p.id); if (!b?.moving) return null; const d = Math.hypot(b.vx, b.vy) || 1; return [b.vx / d, b.vy / d]; }, sizeOf, forget: () => { bodies.clear(); flames.clear(); veils.clear(); } };
}
export type Framer = ReturnType<typeof makeFramer>;
/** Which season colours the land on a day: twelve days each, and the first is spring. */
export const seasonOf = (t: number): 'spring' | 'summer' | 'autumn' | 'winter' => (['spring', 'summer', 'autumn', 'winter'] as const)[Math.floor(Math.max(0, Math.floor((t + HOUR) / DAY)) / 12) % 4];
/** Small numbers out of a name, for a picture only. */
export const chance = (s: string, n: number): number => hash(s) % n;
export { WIDE, placeOf, whereIs };
export type { Cell };
