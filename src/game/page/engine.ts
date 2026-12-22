/* What runs between two renders of the page: the ticks, the camera, taps, keys and the heading under the thumb. It hands the page a small `Ui` a few times a second. */
import { centre, clampCam, fitCam, follow, ladder, pan, stepZoom, walkZoom, type Cam, type Hold, type Lens } from '../../camera.ts';
import type { GenesisMap } from '../../types.ts';
import { apart2, cellOf, dayOf, doneKey, openAt, sideOf, goalOf, isDark, isGrown, offersOf, peopleIn, peopleOf, placeOf, steered, thingsOf, whereIs } from '../core.ts';
import { offers as ask } from '../offers.ts';
import { parts } from '../parts/all.ts';
import { thinned } from '../parts/hands/paint.ts';
import { spotPic } from '../parts/life/art.ts';
import { larderOf, type Larder } from '../parts/life/larder.ts';
import { HOUR, HZ, WIDE, type Act, type Cell, type Entry, type Goal, type LandId, type News, type Offer, type Person, type PersonId, type SquadId, type ThingId, type TownId, type World } from '../types.ts';
import { farGoal, makeFramer, seasonOf, type Seen } from './frame.ts';
import { cellAt, cellPx, headToward, tapGo, type Px, type Why } from './ground.ts';
import type { Session } from './session.ts';
import { makeLabels, type Box, type Label } from './labels.ts';
import { COME_DOWN, FAST, FRAMES, FULL_PEOPLE, IDLE_AFTER, NEWS_FOR, SHARP_MOST, TAP_PERSON } from './settings.ts';
import { canvasStage } from './stage-canvas.ts';
import type { Reach } from './types.ts';
import { PLACE, hourName, words } from './words.ts';

export type Picked = PersonId | ThingId | TownId | SquadId | null;
export interface Ui {
  beat: number; day: number; hour: string; food: Larder | null; me: Person | null; town: string; offers: Offer[]; doing: { text: string; k: number | null } | null;
  goal: Goal | null; news: News | null; hint: string | null; reach: Reach; held: boolean; away: boolean; been: { walked: boolean; wide: boolean; picked: boolean }; dark: number; picked: Picked; asleep: boolean; nobody: 'left' | 'stands' | null; trouble: boolean; v: Seen | null;
}
interface Glide { from: Cam; to: Cam; at: number; ms: number; then?: () => void }
const HEADS: Record<string, [number, number]> = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
/** Why a tap did not go all the way to where it was. */
const WHY: Record<Why, string> = { shallows: 'Too much to carry through the shallows. One load is the most.', far: 'There is no way there from here. This is as near as it gets.', cart: 'The cart cannot get there. This is as near as it gets.', deep: 'Too deep to wade there. The river can be crossed where it is pale.', edge: 'The valley ends there.' };
const ease = (k: number): number => k * k * (3 - 2 * k);

export function makeEngine(o: { canvas: HTMLCanvasElement; labels: HTMLElement; calm: boolean; ui(u: Ui): void; drawn(): void; open(picked: Picked): void; chose(who: PersonId): void }) {
  const { canvas, calm } = o; const stage = canvasStage(canvas); const framer = makeFramer(); const heading = { current: 0 }; const keys = new Set<string>();
  let s: Session | null = null; let w: World | null = null; let map: GenesisMap | null = null; let mapFor: (w: World, l: LandId) => GenesisMap = () => map!; let land: LandId = 'l0_0'; let lens: Lens | null = null; const cam: Cam = { zoom: 1, cx: 0, cy: 0 }; const hold: Hold = { ox: 0, oy: 0, lx: 0, ly: 0, held: false };
  let follows = true; let glide: Glide | null = null; let picked: Picked = null; let running = false; let covered = false; let raf = 0; let last = 0; let drawnAt = 0; let owed = 0; let touched = performance.now(); let sent = 0; let beat = 0; let told = 0; let lastUi = -1e9; let lift = 0; let first = true; let full = FULL_PEOPLE; let lateFor = 0;
  let hint: { text: string; till: number } | null = null; let news: { n: News; till: number } | null = null; let heard = 0; let seen: Seen | null = null; let list: Offer[] = []; let goal: Goal | null = null; let asleep = false; let nobody: Ui['nobody'] = null; let putAt = 0; let held = false; let covers: DOMRect | null = null; let shifted = false; let means: Act['on'] | null = null; let bound: { to: Cell; plan: Person['plan'] } | null = null; const been = { walked: false, wide: false, picked: false }; const marks: { x: number; y: number; id?: Picked; place?: string }[] = [];
  const me = (): Person | null => (s && w ? steered(w)[0] ?? null : null); const now = (): number => performance.now(); const touch = (): void => { touched = now(); };

  /* ---- the screen ---- */
  function size(): void {
    const r = canvas.getBoundingClientRect(); const vw = Math.max(1, r.width), vh = Math.max(1, r.height); const dpr = Math.min(SHARP_MOST, window.devicePixelRatio || 1); stage.size(vw, vh, dpr); if (!map) return; const c = map.content, b = map.bounds; const was = lens;
    lens = { vw, vh, dpr, fit: { x0: c.u0 * 16, y0: c.v0 * 8, x1: c.u1 * 16, y1: c.v1 * 8 }, edge: { x0: b.u0 * 16, y0: b.v0 * 8, x1: b.u1 * 16, y1: b.v1 * 8 } };
    if (was && was.vw === vw && was.vh === vh && was.dpr === dpr) return; glide = null; hold.held = false; // turned round: the same rung on the new ladder
    if (!was || !s) { Object.assign(cam, wideCam()); } else { const mx = cam.cx + was.vw / cam.zoom / 2, my = cam.cy + was.vh / cam.zoom / 2; const wide = cam.zoom <= ladder(was)[0] + 1e-3; if (wide) Object.assign(cam, wideCam()); else { cam.zoom = walkZoom(lens); centre(lens, cam, mx, my); clampCam(lens, cam); } }
  }
  /** The whole valley, in what is left above a panel at the bottom of the screen. */
  function wideCam(): Cam { const c = fitCam(lens!); c.cy += lift / 2 / c.zoom; return c; }
  const closeCam = (x: number, y: number): Cam => { const c: Cam = { zoom: walkZoom(lens!), cx: 0, cy: 0 }; centre(lens!, c, x, y); return clampCam(lens!, c); };
  function goTo(to: Cam, ms: number, then?: () => void): void { if (calm || ms <= 0) { glide = null; Object.assign(cam, to); then?.(); return; } glide = { from: { ...cam }, to, at: now(), ms, then }; }
  function gliding(): void {
    if (!glide || !lens) return; const { from, to, at, ms, then } = glide; const k = Math.min(1, (now() - at) / ms); if (k >= 1) { Object.assign(cam, to); glide = null; hold.held = false; then?.(); return; }
    const e = ease(k); const z = from.zoom * Math.pow(to.zoom / from.zoom, e); const q = Math.abs(to.zoom - from.zoom) < 1e-6 ? e : (1 / z - 1 / from.zoom) / (1 / to.zoom - 1 / from.zoom); // the middle moves as the view narrows, so it seems to go straight down
    const mid = (c: Cam): Px => [c.cx + lens!.vw / c.zoom / 2, c.cy + lens!.vh / c.zoom / 2]; const a = mid(from), b = mid(to); cam.zoom = z; cam.cx = a[0] + (b[0] - a[0]) * q - lens.vw / z / 2; cam.cy = a[1] + (b[1] - a[1]) * q - lens.vh / z / 2;
  }
  const reach = (): Reach => seen?.reach ?? 'wide'; const isWide = (): boolean => !!lens && (glide?.to ?? cam).zoom <= ladder(lens)[0] + 1e-3;
  const feet = (p: Person): Px => { const a = framer.at(p); return a ?? cellPx(placeOf(w!, p)); };

  /* ---- doing things ---- */
  /** An entry of whoever plays. A tap or a button ends the heading that is held; if the thumb is still down when the work ends, it goes on. */
  function give(k: Entry['k'], d: unknown): void {
    if (!s || !w) return; touch(); const p = me(); const own = k !== 'world/walk' && k !== 'world/be' && k !== 'world/look'; if (own) hint = null; if (own && p?.mask && k !== 'world/go' && k !== 'world/act') s.give('world/walk', 0);
    s.give(k, d, k === 'world/survey' || k === 'life/begin-again' || k === 'world/away' ? 'u0' : 'u1'); if (own || k === 'world/be') putAt = 0; if (own) { follows = true; } lastUi = -1e9;
  }
  function say(text: string, seconds = 4): void { hint = { text, till: now() + seconds * 1000 }; lastUi = -1e9; }
  function act(x: Offer): void { if (x.whyNot) { say(words(x.whyNot)); return; } if (x.give) give(x.give.k, x.give.d); else give('world/act', x.act satisfies Act); }
  function be(id: PersonId): void {
    if (!s || !w) return; const p = w.people[id]; if (!p) return; const far = p.land !== land; if (far) { s.give('world/look', p.land); land = p.land; } give('world/be', id); const moved = shifted; shifted = false; pick(null); follows = true;
    const [x, y] = feet(p); const d = lens ? Math.hypot(x - cam.cx - lens.vw / cam.zoom / 2, y - cam.cy - lens.vh / cam.zoom / 2) : 0; hold.held = false; if (moved || isWide() || d > 260 || reach() !== 'close') goTo(closeCam(x, y), far ? 0 : 700);
  }
  function pick(id: Picked): void { if (id) been.picked = true; else if (shifted) { shifted = false; const p = me(); if (p && lens && !isWide()) { follows = true; hold.held = false; goTo(closeCam(...feet(p)), 350); } } picked = id; lastUi = -1e9; o.open(id); }
  function wide(): void { // out to the whole valley and back
    if (!lens || !w) return; touch(); if (!isWide()) { been.wide = true; shifted = false; goTo(wideCam(), 600); return; } const p = me(); follows = true; const at = p ? feet(p) : cellPx(Object.values(w.towns)[0]?.at ?? w.lands[land].survey.places.home!); goTo(closeCam(...at), 600);
  }
  function zoom(dir: 1 | -1, px = lens ? lens.vw / 2 : 0, py = lens ? lens.vh / 2 : 0): void {
    if (!lens || glide) return; touch(); const to = stepZoom(lens, cam, dir, px, py); if (to === cam) return; hold.held = false; if (to.zoom <= ladder(lens)[0] + 1e-3) { goTo(wideCam(), 250); return; } goTo(to, 160);
  }
  function showAt(x: number, y: number): void { follows = false; shifted = false; goTo(closeCam(x, y), 600); }
  /** Back to whoever is being controlled. */
  function home(): void { const p = me(); if (!p || !lens) return; touch(); follows = true; shifted = false; hold.held = false; goTo(closeCam(...feet(p)), 500); }
  /** To the place the story means, to look at it. */
  function look(g: Goal): void { if (g.land !== land) return; if (picked) { shifted = false; pick(null); } showAt(...cellPx(g.at)); touch(); }
  /** Whoever is being controlled is out of the picture: what can be done there is not to be pressed blindly. */
  const away = (): boolean => { const p = me(); if (!p || !lens || glide || isWide() || p.land !== land) return false; const [x, y] = feet(p); const X = (x - cam.cx) * cam.zoom, Y = (y - cam.cy) * cam.zoom; return X < -8 || X > lens.vw + 8 || Y < 0 || Y > lens.vh + 40 || (!follows && Y > lens.vh - 190 && (lens.vw < 900 || X > lens.vw - 340)); }; // or under the buttons themselves
  /** A card lies over this much of the screen. Whoever or whatever it is about moves out from under it. */
  function clear(r: DOMRect | null): void {
    covers = r; if (!r || !picked || !lens || !w || isWide() || glide) return; const p = w.people[picked as PersonId], x = w.things[picked as ThingId], t = w.towns[picked as TownId]; const at = p ? feet(p) : x ? cellPx(whereIs(w, x)) : t ? cellPx(t.at) : null; if (!at) return; const m = me(); const under = (a: Px): boolean => { const X = (a[0] - cam.cx) * cam.zoom, Y = (a[1] - cam.cy) * cam.zoom; return X >= r.left - 30 && X <= r.right + 30 && Y >= r.top - 20 && Y - 40 * cam.zoom <= r.bottom; }; const mine = m && m.land === land && m.id !== picked ? feet(m) : null; const near = mine && Math.abs(mine[1] - at[1]) * cam.zoom < 150 && Math.abs(mine[0] - at[0]) * cam.zoom < 240 ? mine : null; // whoever is being controlled stays in the picture too, if they are near
    if (!under(at) && !(near && under(near))) return; const mid: Px = near ? [(at[0] + near[0]) / 2, (at[1] + near[1]) / 2] : at; const below = r.width > lens.vw * 0.6; const mx = below ? lens.vw / 2 : r.left / 2, my = below ? (r.top + 110) / 2 + 20 : lens.vh / 2;
    const to: Cam = { zoom: cam.zoom, cx: mid[0] - mx / cam.zoom, cy: mid[1] - my / cam.zoom }; follows = false; shifted = true; hold.held = false; goTo(to, 300);
  }

  /** A tap on the picture, in CSS pixels. */
  function tap(px: number, py: number): void {
    if (!lens || !w || !seen || !s) return; touch(); const x = cam.cx + px / cam.zoom, y = cam.cy + py / cam.zoom; const near = TAP_PERSON / cam.zoom;
    if (isWide()) { const name = tags.at(px, py); const town = name && w.towns[name as TownId]; if (town) { toTown(town.id); return; } const named = name && marks.find((m) => m.place === name); if (named) { showAt(named.x, named.y); return; } let best: (typeof marks)[number] | null = null; let bd = 40 / cam.zoom; for (const m of marks) { const d = Math.hypot(m.x - x, m.y - y); if (d < bd) { bd = d; best = m; } } const p = me(); if (best?.id && best.id === p?.id) { follows = true; goTo(closeCam(best.x, best.y), 600); } else showAt(best?.x ?? x, best?.y ?? y); return; }
    let who: Person | null = null; let bd = near; for (const p of seen.shown) { const [ax, ay] = feet(p); const d = Math.hypot(ax - x, Math.max(0, Math.abs(ay - 11 - y) - 8)); if (d < bd) { bd = d; who = p; } } if (who) { pick(who.id); return; }
    let thing: ThingId | null = null; bd = near * 0.8; for (const q of seen.things) { if (q.kind === 'hands/path') continue; const [ax, ay] = cellPx(whereIs(w, q)); const post = q.kind === 'night/post'; const tall = q.beds || post ? 40 : 14; const d = Math.hypot(Math.max(0, Math.abs(ax - x) - (q.beds ? 18 : 8)), y < ay ? Math.max(0, ay - tall - y) : y - ay) + (post ? 0 : 0.01); if (d < bd) { bd = d; thing = q.id; } } if (thing) { pick(thing); return; }
    if (picked) { pick(null); return; } const p = me(); if (!p || p.land !== land || p.down !== null) return; walkTo(cellAt(x, y));
  }
  /** Down to a town, with its card. */
  function toTown(id: TownId): void { const [x, y] = cellPx(w!.towns[id].at); showAt(x, y); pick(id); }
  /** A spot next to somebody, on their bank, so that nobody walks into them. */
  function beside(q: Person): Cell { const c = placeOf(w!, q); const p = me(); const side = p && feet(p)[0] < feet(q)[0] ? -2 : 2; for (const d of [side, -side, side / 2, -side / 2]) if (openAt(w!, q.land, c + d) && sideOf(w!, q.land, c + d) === sideOf(w!, q.land, c)) return c + d; return c; }
  function walkTo(c: Cell): void {
    const p = me(); if (!w || !p) return; const go = tapGo(w, p, c); if (picked) pick(null); const here = go.to === placeOf(w, p); hint = null; if (!here) { give('world/go', go.to as Cell); bound = { to: go.to, plan: null }; } if (go.why) say(WHY[go.why], 5); else if (here) say('Already there.', 2); spot = { x: cellPx(go.to)[0], y: cellPx(go.to)[1], till: now() + 700 };
  }
  /** Before the game has begun a tap can only choose one of the two. */
  function choose(px: number, py: number): void { if (!lens) return; const x = cam.cx + px / cam.zoom, y = cam.cy + py / cam.zoom; const m = marks.filter((q) => q.id && q.id[0] === 'p').sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]; if (m && Math.hypot(m.x - x, m.y - y) < 60 / cam.zoom) o.chose(m.id as PersonId); }
  /** The next one, for the keys: in the wide view the next mark, close by the next person on the screen. */
  let aim: { key: string; x: number; y: number; id?: Picked } | null = null;
  function next(dir: 1 | -1): void {
    if (!w || !seen) return; touch(); if (isWide()) { if (!marks.length) return; const l = marks.map((m) => ({ ...m, key: `${m.x} ${m.y}` })).sort((a, b) => a.x - b.x || a.y - b.y); const i = l.findIndex((m) => m.key === aim?.key); aim = l[(i + dir + l.length) % l.length]; say('Enter goes there', 3); return; }
    const mine = me()?.id; const l = seen.shown.filter((p) => p.id !== mine).map((p) => p.id).sort((a, b) => Number(a.slice(1)) - Number(b.slice(1))); if (!l.length) { say('Nobody else is near', 2); return; } const i = l.indexOf(picked as PersonId); pick(l[i < 0 ? (dir > 0 ? 0 : l.length - 1) : (i + dir + l.length) % l.length]);
  }
  /** To the mark the keys are on. False when there is none. */
  function enter(): boolean { if (!isWide() || !aim) return false; const a = aim; aim = null; hint = null; const p = me(); if (a.id && a.id === p?.id) { follows = true; goTo(closeCam(a.x, a.y), 600); } else if (typeof a.id === 'string' && a.id in w!.towns) toTown(a.id as TownId); else showAt(a.x, a.y); return true; }
  let spot: { x: number; y: number; till: number } | null = null;

  /* ---- fingers and keys ---- */
  const down = new Map<number, { x: number; y: number; x0: number; y0: number; moved: boolean }>(); let spread = 0;
  const local = (e: PointerEvent): Px => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const gap = (): number => { const [a, b] = [...down.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; };
  const onDown = (e: PointerEvent): void => { touch(); const [x, y] = local(e); down.set(e.pointerId, { x, y, x0: x, y0: y, moved: down.size > 0 }); canvas.setPointerCapture?.(e.pointerId); if (down.size === 2) { spread = gap(); for (const d of down.values()) d.moved = true; } };
  const onMove = (e: PointerEvent): void => {
    const d = down.get(e.pointerId); if (!d || !lens) return; touch(); const [x, y] = local(e); const dx = x - d.x, dy = y - d.y; if (!d.moved && Math.hypot(x - d.x0, y - d.y0) < 9) return; d.x = x; d.y = y;
    if (!d.moved) { d.moved = true; return; } if (down.size === 2) { const g = gap(); if (spread && (g > spread * 1.4 || g < spread / 1.4)) { const [a, b] = [...down.values()]; zoom(g > spread ? 1 : -1, (a.x + b.x) / 2, (a.y + b.y) / 2); spread = g; } return; }
    if (!s) return; glide = null; follows = false; hold.held = false; pan(lens, cam, dx, dy);
  };
  const onUp = (e: PointerEvent): void => { const d = down.get(e.pointerId); down.delete(e.pointerId); if (d && !d.moved && e.type === 'pointerup') { if (s) tap(d.x, d.y); else choose(d.x, d.y); } };
  let wheel = 0; const onWheel = (e: WheelEvent): void => { e.preventDefault(); if (!s) return; wheel += e.deltaY; if (Math.abs(wheel) < 60) return; const [x, y] = local(e as unknown as PointerEvent); zoom(wheel > 0 ? -1 : 1, x, y); wheel = 0; };
  const wanted = (): number => { if (heading.current) return heading.current; let x = 0, y = 0; for (const k of keys) { x += HEADS[k][0]; y += HEADS[k][1]; } return x || y ? headToward(x, y * 0.5) : 0; }; // two keys at once go along the slant of the ground
  const key = (k: string, isDown: boolean): boolean => { if (!(k in HEADS)) return false; if (isDown) { keys.add(k); touch(); } else keys.delete(k); return true; };
  canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointermove', onMove); canvas.addEventListener('pointerup', onUp); canvas.addEventListener('pointercancel', onUp); canvas.addEventListener('wheel', onWheel, { passive: false });

  /* ---- time ---- */
  const naps = (p: Person): boolean => p.down !== null || p.plan?.steps[0]?.do === 'sleep';
  function live(dt: number): void {
    if (!s || !w) return; const p = me(); const want = p && p.down === null && p.land === land ? wanted() : 0;
    if (p && !s.waiting()) { if (want !== sent) { sent = want; if (want) { been.walked = true; bound = null; shifted = false; } if (want || p.mask) { s.give('world/walk', want); if (want) { follows = true; touch(); if (isWide() && !glide) wide(); } } } else if (want && !p.mask && !p.plan) s.give('world/walk', want); } // what they were told to do is done, and the thumb is still down
    owed += dt * (asleep ? FAST : HZ); let n = Math.min(Math.floor(owed), asleep ? 60 : 8); owed = Math.min(owed - n, 1); if (n < 1) return; const until = now() + 12; // a slow machine takes the night more slowly, and never stands still
    if (!asleep) s.run(n); else while (n > 0 && now() < until) { s.run(1); n--; if (!sleeping()) break; }
    asleep = sleeping(); arrived(); const l = w.news; for (let i = l.length - 1; i >= 0 && l[i].t >= heard; i--) if (l[i].weight >= 2) { news = { n: l[i], till: now() + NEWS_FOR * 1000 }; break; } heard = w.t;
  }
  /** A walk that was tapped and has ended anywhere else is said, never left silent. */
  function arrived(): void {
    if (!bound || !w || s?.waiting()) return; const p = me(); if (!p) { bound = null; return; } if (p.plan?.why.key === 'hands/tap') { bound.plan = p.plan; return; } if (!p.plan && !p.mask && !wanted() && apart2(placeOf(w, p), bound.to) > 2) say('The way there is shut. This is as near as it gets.', 5); bound = null;
  }
  /** Everybody near lies down for the night, or nobody who is left can stand: the ticks run fast until somebody can be steered again. */
  function sleeping(): boolean { if (!w) return false; const l = peopleIn(w, land); if (!l.length) return false; if (w.sightings.some((x) => x.land === land && x.step > 0)) return false; if (peopleOf(w).every((p) => p.down !== null || !isGrown(w!, p))) return true; return isDark(w.t) && l.every(naps) && !s?.waiting(); }

  /** The cell of what the first button means, unless it is only about whoever would do it. */
  function aimed(p: Person | null): Cell | null {
    if (!w || !p || means === null || p.plan || p.land !== land) return null; if (typeof means === 'string') { const x = w.things[means as ThingId]; return x ? whereIs(w, x) : null; } return means;
  }
  /** How far a piece of work is that takes more than a moment. */
  function working(p: Person | null): number | null { const q = p?.plan?.steps[0]; return w && p && q?.do === 'act' && q.act.need >= 100 ? Math.min(1, (w.done[doneKey(p, q.act)] ?? 0) / (q.act.need * 100)) : null; }

  /* ---- what the page shows ---- */
  function tell(): void {
    if (!w || !s) return; const p = me(); beat++; const at = p && p.land === land && p.down === null;
    if (told !== w.t) { told = w.t; list = at ? offersOf(w, p, parts) : []; goal = goalOf(w, parts); } const all = peopleOf(w); nobody = !all.length ? 'left' : all.every((x) => x.down !== null || !isGrown(w!, x)) ? 'stands' : null;
    let food: Ui['food'] = null; const who = p ?? all[0]; if (who) food = larderOf(w, ask.life.storeOf(w, who.id));
    const step = p?.plan?.steps[0]; let doing: Ui['doing'] = null; if (p?.plan && step) { if (step.do === 'act') doing = { text: words(p.plan.why), k: Math.min(1, (w.done[doneKey(p, step.act)] ?? 0) / (step.act.need * 100)) }; else if (step.do === 'sleep') doing = { text: 'Asleep', k: null }; }
    if (hint && hint.till < now()) hint = null; if (news && news.till < now()) news = null;
    if (picked && !(picked in w.people) && !(picked in w.things) && !(picked in w.towns) && !(picked in w.squads)) pick(null);
    o.ui({ beat, day: dayOf(w.t) + 1, hour: hourName((7 + w.t / HOUR) % 24), food, me: p, town: who ? w.towns[who.stays ?? who.town]?.name ?? '' : '', offers: step?.do === 'act' ? list.filter((x) => x.act.kind !== step.act.kind) : list, doing, goal, news: news?.n ?? null, hint: hint?.text ?? null, reach: isWide() ? 'wide' : reach(), held: follows, away: away(), been: { ...been }, dark: seen?.dark ?? 0, picked, asleep, nobody, trouble: s.trouble(), v: seen });
  }
  /** Where a place is to be seen. Rules know the nearest cell somebody can stand on; a name goes to what is drawn. Null when nothing of it is drawn yet. */
  const drawnAs = (k: string, c: Cell): Px | null => {
    const [x, y] = cellPx(c); const l = k === 'tower' ? map!.ruins ?? [] : k === 'crag' ? map!.outcrops : k === 'water' ? map!.lakes : null; if (k === 'bog') { const u = (c % WIDE) - 40, v = Math.floor(c / WIDE) - 46; return map!.chunks.some((q) => q.biome === 'wetland' && u >= q.u0 && u < q.u1 && v >= q.v0 && v < q.v1) ? [x, y] : null; } if (!l) return [x, y]; let best: Px | null = null; let bd = k === 'water' ? 260 : 1e9;
    for (const q of l) { const a: Px = [(q.gx - q.gy) * 16, (q.gx + q.gy) * 8]; const d = Math.hypot(a[0] - x, (a[1] - y) * 2); if (d < bd) { bd = d; best = a; } } return best;
  };
  const tags = makeLabels(o.labels);
  function names(): void {
    const l: Label[] = []; marks.length = 0; const solid: Box[] = []; const block = (x: number, y: number, left: number, up: number, right: number, down: number): void => { const X = (x - cam.cx) * cam.zoom, Y = (y - cam.cy) * cam.zoom; solid.push([X - left * cam.zoom, Y - up * cam.zoom, X + right * cam.zoom, Y + down * cam.zoom]); };
    if (!w || !lens || glide || (!isWide() && s)) { tags.clear(); return; }
    for (const x of thingsOf(w, land)) if (x.beds) { const [px, py] = cellPx(whereIs(w, x)); block(px, py, 30, 56, 30, 8); } else if (x.kind === 'hands/fire' || x.kind === 'life/store') { const [px, py] = cellPx(whereIs(w, x)); block(px, py, 16, 16, 16, 8); }
    for (const t of Object.values(w.towns)) if (t.land === land && framer.sizeOf(w, t.id)) { const [x, y] = cellPx(t.at); marks.push({ x, y, id: t.id }); if (s) l.push({ key: t.id, text: t.name, x, y: y - 82, kind: 'town', size: Math.min(20, 15 + Math.sqrt(framer.sizeOf(w, t.id)) / 2) }); }
    if (s) for (const [k, c] of Object.entries(w.lands[land].survey.places)) { const text = PLACE[k as keyof typeof PLACE]; if (!text || (k === 'camp' && ask.life.met(w))) continue; const at = drawnAs(k, c); const [x, y] = at ?? cellPx(c); marks.push({ x, y, place: k }); if (k !== 'camp' && at) l.push({ key: k, text, x, y, kind: 'place' }); }
    for (const q of Object.values(w.squads)) if (q.land === land) { const [x, y] = cellPx(q.trail[0]); marks.push({ x, y, id: q.id }); }
    const two = (w.slices.life as { first?: PersonId[] } | undefined)?.first ?? []; const p = me(); const show = new Set([...(p ? [p.id] : []), ...two]); for (const i of show) { const q = w.people[i]; if (!q || q.land !== land) continue; const [x, y] = feet(q); marks.push({ x, y: y - 8, id: q.id }); const Y = y - 16 / cam.zoom; solid.push([(x - cam.cx) * cam.zoom - 7, (Y - cam.cy) * cam.zoom, (x - cam.cx) * cam.zoom + 7, (y - cam.cy) * cam.zoom + 3]); l.push({ key: q.id, text: q.name, x, y: y - 8 / cam.zoom, kind: 'who' }); }
    tags.show(l, lens, cam, solid, s ? 72 : 8, lens.vh - (s ? 24 : lift + 4));
  }

  function frame(t: number): void {
    raf = requestAnimationFrame(frame); const dt = Math.min(0.25, Math.max(0, (t - last) / 1000)); last = t; if (!w || !map || !lens) return; if (s && !held) live(dt);
    const p = me(); const body = p ? framer.facing(p) : null; const busy = !!glide || down.size > 0 || !!wanted() || asleep || !stage.ready(); const fps = busy || (body && follows) ? FRAMES.walk : now() - touched < IDLE_AFTER * 1000 ? FRAMES.rest : FRAMES.idle; if (t - drawnAt < 1000 / fps - 4) return; const gone = Math.min(0.25, (t - drawnAt) / 1000); drawnAt = t;
    if (p && p.land !== land && !glide) land = p.land; if (w.lands[land]) { const m = mapFor(w, land); if (m !== map) { map = m; lens = null; size(); } } if (!lens) return;
    gliding(); seen = framer.look({ w, land, map, lens, cam, me: p, picked: typeof picked === 'string' && picked[0] === 'p' ? picked : null, ahead: asleep ? 0 : owed, dt: gone, clock: t / 1000, dots: true, goal: s ? goal : null, aim: aimed(p), work: working(p), full: seen?.reach === 'close' && full < FULL_PEOPLE ? full : undefined });
    if (p && follows && !glide && !isWide() && p.land === land) { const [x, y] = feet(p); if (follow(lens, cam, hold, Math.round(x), Math.round(y), framer.facing(p), gone, calm)) seen.box = { x0: cam.cx, y0: cam.cy, x1: cam.cx + lens.vw / cam.zoom, y1: cam.cy + lens.vh / cam.zoom }; }
    const f = framer.frame(seen, cam); if (spot && spot.till > now() && seen.reach !== 'wide') f.flat.push({ pic: spotPic(), x: spot.x, y: spot.y }); if (aim && isWide()) f.shine.push({ pic: farGoal(t / 1000, cam.zoom), x: aim.x, y: aim.y }); const cut = w.lands[land].felled; const thin = thinned(w, land); stage.land(land, map, thin.length ? [...new Set([...cut, ...thin])] : cut, seasonOf(w.t)); stage.show(f); names(); if (lens && !glide && covers && picked && !shifted) clear(covers);
    if (stage.ready() && first) { first = false; o.drawn(); } if (dt > 0.05) lateFor += dt; else lateFor = Math.max(0, lateFor - dt); if (lateFor > 3 && full > 25) { full = Math.max(25, full >> 1); lateFor = 0; } // three seconds late: fewer are drawn in full
    if (now() - lastUi > 180) { lastUi = now(); tell(); }
    if (s && !held && now() - putAt > 5000) { putAt = now(); const n = s.sincePack(); void s.store(n > 3600 || (n > 1200 && !wanted())); }
  }

  const api = {
    /** What the first button is about: marked on the ground. */
    point(on: Act['on'] | null): void { means = on; }, home, look, clear, beside,
    heading, wide, zoom, next, enter, isWide, aim: () => aim, pick, be, act, walkTo, give, key, say: (t: string, seconds?: number): void => say(t, seconds), tap, cam: (): Readonly<Cam> => cam, lens: () => lens, stage, framer, world: () => w, session: () => s, ui: () => { lastUi = -1e9; }, clearKeys: () => keys.clear(),
    /** The valley before anybody has been chosen. `up`: how much of the screen a panel covers from below. */
    show(world: World, m: GenesisMap, up: number): void { s = null; w = world; map = m; mapFor = () => m; land = 'l0_0'; lift = up; lens = null; picked = null; glide = null; news = hint = null; size(); if (!running) api.start(); },
    lift(up: number): void { lift = up; if (lens && (!s || isWide())) { glide = null; Object.assign(cam, wideCam()); } },
    /** Go on with a game. `down`: come down to them slowly, as at the very beginning. */
    play(x: Session, m: (w: World, l: LandId) => GenesisMap, slow: boolean): void {
      s = x; w = x.w; mapFor = m; land = steered(w)[0]?.land ?? 'l0_0'; const same = map === m(w, land); map = m(w, land); lift = 0; follows = true; asleep = held = false; aim = null; sent = 0; told = -1; heard = w.t; owed = 0; putAt = now(); full = FULL_PEOPLE; picked = null; bound = null; covers = null; shifted = false; Object.assign(been, { walked: false, wide: false, picked: false }); news = hint = null; if (!same) lens = null; size();
      const p = me(); if (p && lens) { const [x2, y2] = cellPx(placeOf(w, p)); if (slow) goTo(closeCam(x2, y2), COME_DOWN * 1000); else { glide = null; Object.assign(cam, closeCam(x2, y2)); } } else if (lens) Object.assign(cam, wideCam()); hold.held = false; if (!running) api.start(); lastUi = -1e9;
    },
    /** A tap while the view comes down: at once. */
    hurry(): void { if (glide) glide.at = -1e9; },
    /** The world stands still while an absence is lived behind the last picture. */
    hold(on: boolean): void { held = on; owed = 0; if (!on) { told = -1; heard = w?.t ?? 0; lastUi = -1e9; } },
    /** Something lies over the whole picture: nothing is drawn or lived under it, whatever is opened meanwhile. */
    cover(on: boolean): void { covered = on; if (on) api.stop(); else if (w) api.start(); },
    start(): void { if (running || covered) return; running = true; last = drawnAt = now(); raf = requestAnimationFrame(frame); }, stop(): void { running = false; cancelAnimationFrame(raf); keys.clear(); heading.current = 0; down.clear(); },
    /** The heading that is held is let go and one tick lived, so that nothing is left unwritten. */
    rest(): void { if (held) return; if (s && me()?.mask) s.give('world/walk', 0); sent = 0; if (s?.waiting()) s.run(1); },
    size, close(): void { api.stop(); stage.close(); tags.clear(); canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointerup', onUp); canvas.removeEventListener('pointercancel', onUp); canvas.removeEventListener('wheel', onWheel); },
  };
  return api;
}
export type Engine = ReturnType<typeof makeEngine>;
