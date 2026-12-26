/* What runs between two renders of the page: the ticks, the camera, taps, keys and the heading under the thumb. It hands the page a small `Ui` a few times a second. */
import { centre, clampCam, fitCam, follow, ladder, pan, stepZoom, walkZoom, type Cam, type Hold, type Lens } from '../../camera.ts';
import type { GenesisMap } from '../../types.ts';
import { EDIBLE, apart2, cellOf, dayOf, doneKey, openAt, sideOf, goalOf, heartOf, isDark, isGrown, offersOf, peopleIn, peopleOf, placeOf, steered, thingsOf, whereIs } from '../core.ts';
import { offers as ask } from '../offers.ts';
import { BUILDS, builtOf, piecesOf } from '../building.ts';
import { shown } from '../order.ts';
import { parts } from '../parts/all.ts';
import { thinned } from '../parts/hands/paint.ts';
import { goalPic, offPic, spotPic } from '../parts/life/art.ts';
import { larderBy, pileOf, type Larder } from '../parts/life/larder.ts';
import { HIGH, HOUR, HZ, WIDE, type Act, type Cell, type Entry, type Goal, type Good, type Goods, type LandId, type News, type Offer, type Person, type PersonId, type Say, type Sort, type SquadId, type Thing, type ThingId, type Tool, type TownId, type World } from '../types.ts';
import { farGoal, makeFramer, seasonOf, type Seen } from './frame.ts';
import { cellAt, cellPx, headToward, midRiver, standsAt, tapGo, tileOf, type Px, type Why } from './ground.ts';
import type { Session } from './session.ts';
import { ghostOf } from './icon-of.ts';
import { makes } from './making.ts';
import { loudest } from './account.ts';
import { makeLabels, type Box, type Label } from './labels.ts';
import { placePic } from './placing.ts';
import { COME_DOWN, FAST, FRAMES, FULL_PEOPLE, IDLE_AFTER, NEWS_FOR, SHARP_MOST, SPEAKS, TAP_PERSON } from './settings.ts';
import { canvasStage } from './stage-canvas.ts';
import { goldIn, isThere, townName } from './towns.ts';
import type { Reach, Stamp } from './types.ts';
import { goodName, holdings, hourName, plain, whyNot, words } from './words.ts';

/** How to walk. The ring in its corner; a ring that comes up under the thumb, wherever that is; or towards a finger that rests on the ground. */
export const WALKS = ['ring', 'thumb', 'finger'] as const;
export type Walk = (typeof WALKS)[number];
/** Something whose place is being picked: what, where it would go now, and why it may not. */
export interface Placing { offer: Offer; at: Cell; why: Say | null }
/** Something that is drawn over the valley while the world stands still: the plan of a town. `hides`: things that are not to be seen meanwhile. `drawn`: after each picture, with the seconds since the last. */
export interface Over { hides(x: Thing): boolean; stamps(): Stamp[]; drawn(cam: Readonly<Cam>, dt: number): void }
export type Picked = PersonId | ThingId | TownId | SquadId | null;
export interface Ui {
  beat: number; day: number; hour: string; food: Larder | null; me: Person | null; town: string; offers: Offer[]; near: Offer[]; make: Offer[]; placing: Placing | null; doing: { text: string; k: number | null; now?: number; piece?: string; slow?: string } | null; // `slow`: why it takes long. `piece`: which one of how many, when the work is made of pieces
  goal: Goal | null; news: News | null; hint: string | null; got: string | null; /* what they have just got or eaten: said for a moment over whatever else is there */ reach: Reach; held: boolean; away: boolean; been: { walked: boolean; wide: boolean; picked: boolean; far: boolean; tapped: boolean }; // `far`: they have gone some way with the ring
  walks: boolean; // they are on the way: the buttons keep still meanwhile
  did: number; // how many things have been done: with each the first button may be another
  dark: number; danger: boolean; picked: Picked; asleep: boolean; up: string[]; /* who keeps the night from going by quickly while the played one lies asleep */ nobody: 'left' | 'stands' | null; trouble: boolean; v: Seen | null;
}
interface Glide { from: Cam; to: Cam; at: number; ms: number; then?: () => void }
const HEADS: Record<string, [number, number]> = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
/** Why a tap did not go all the way to where it was. */
const WHY: Record<Why, string> = { shallows: 'Too much to carry through the shallow water. One load is the most.', far: 'There is no way there from here. This is as near as it gets.', cart: 'The cart cannot get there. This is as near as it gets.', deep: 'Too deep to walk there. The river can be crossed where it is pale.', edge: 'The valley ends there.', boar: 'There is no way round the boar. This one goes over his ground.' };
const BANK = 'This is as near to the water as it gets.'; const SETTLED = 1200; // milliseconds: a next step out of another part has to hold this long before it is said
/** How much of a piece of work is done, 0 to 1: of all of it, when it is one of the pieces something is built of. */
/** `k`: of the whole; `now`: of the piece they are at. */
export function howFar(w: World, p: Person, act: Act): { k: number; now?: number; piece?: string } {
  const k = Math.min(1, (w.done[doneKey(p, act)] ?? 0) / (act.need * 100)); const x = typeof act.on === 'string' ? w.things[act.on as ThingId] : undefined; const had = x?.n.built; if (!x || typeof had !== 'number' || (x.kind !== 'homes/site' && !x.room)) return { k }; const all = x.kind === 'homes/site' ? piecesOf(x) : had + (x.room ?? 0); return { k: (had + k) / all, now: k, piece: `piece ${had + 1} of ${all}` };
}
const ease = (k: number): number => k * k * (3 - 2 * k);

const BACK = 144; // squared cells: so far they go back to do what was pressed as they went by
export function makeEngine(o: { canvas: HTMLCanvasElement; labels: HTMLElement; calm: boolean; ui(u: Ui): void; drawn(): void; open(picked: Picked): void; chose(who: PersonId): void; ring(x: number, y: number, on: boolean, dx: number, dy: number): void }) {
  const { canvas, calm } = o; const stage = canvasStage(canvas); const framer = makeFramer(); const heading = { current: 0 }; const keys = new Set<string>();
  let s: Session | null = null; let w: World | null = null; let map: GenesisMap | null = null; let mapFor: (w: World, l: LandId) => GenesisMap = () => map!; let land: LandId = 'l0_0'; let lens: Lens | null = null; const cam: Cam = { zoom: 1, cx: 0, cy: 0 }; const hold: Hold = { ox: 0, oy: 0, lx: 0, ly: 0, held: false };
  let follows = true; let glide: Glide | null = null; let picked: Picked = null; let running = false; let covered = false; let raf = 0; let last = 0; let drawnAt = 0; let owed = 0; let touched = performance.now(); let sent = 0; let beat = 0; let told = 0; let lastUi = -1e9; let lift = 0; let first = true; let full = FULL_PEOPLE; let lateFor = 0;
  let hint: { text: string; till: number } | null = null; let news: { n: News; till: number } | null = null; let later: { n: News; from: number } | null = null; let heard = 0; let seen: Seen | null = null; let list: Offer[] = []; let goal: Goal | null = null; let asleep = false; let nobody: Ui['nobody'] = null; let putAt = 0; let held = false; let covers: DOMRect | null = null; let shifted = false; let means: Act['on'] | null = null; let bound: { to: Cell; plan: Person['plan'] } | null = null; const been = { walked: false, wide: false, picked: false, far: false, tapped: false }; let strode = 0; let walk: Walk = 'ring'; let placing: Placing | null = null; let over: Over | null = null; let tried: string | null = null; let doneLast: Sort | 'work' | null = null; let doneAt: Cell = 0; let acts = 0; let under: { is?: Sort; kind: string; key: string; who: PersonId } | null = null; let hinting: Px | null = null; let tipped = false;
  /** The next step whose ring is shown: not while another line is read, but until the two have met always. */
  const ringed = (): Goal | null => (tipped && goal?.say.key !== 'life/meet' ? null : goal); let steps = false; /* it is the mark a line of the first day speaks of, and not only a spot to tap */ const marks: { x: number; y: number; id?: Picked; place?: string }[] = [];
  const me = (): Person | null => (s && w ? steered(w)[0] ?? null : null); const now = (): number => performance.now(); const touch = (): void => { touched = now(); };

  /* ---- the screen ---- */
  function size(): void {
    const r = canvas.getBoundingClientRect(); const vw = Math.max(1, r.width), vh = Math.max(1, r.height); const dpr = Math.min(SHARP_MOST, window.devicePixelRatio || 1); stage.size(vw, vh, dpr); if (!map) return; const c = map.content, b = map.bounds; const was = lens;
    lens = { vw, vh, dpr, fit: { x0: c.u0 * 16, y0: c.v0 * 8, x1: c.u1 * 16, y1: c.v1 * 8 }, edge: { x0: b.u0 * 16, y0: b.v0 * 8, x1: b.u1 * 16, y1: b.v1 * 8 } };
    if (was && was.vw === vw && was.vh === vh && was.dpr === dpr) return; glide = null; hold.held = false; // turned round: the same rung on the new ladder
    if (!was || !s) { Object.assign(cam, wideCam()); } else { const mx = cam.cx + was.vw / cam.zoom / 2, my = cam.cy + was.vh / cam.zoom / 2; const wide = cam.zoom <= ladder(was)[0] + 1e-3; if (wide) Object.assign(cam, wideCam()); else { cam.zoom = over ? ladder(lens)[1] : walkZoom(lens); centre(lens, cam, mx, my); clampCam(lens, cam); } }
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
    if (!s || !w) return; touch(); const p = me(); const own = k !== 'world/walk' && k !== 'world/be' && k !== 'world/look'; if (own) { hint = null; under = null; after = null; meet = null; } if (own && p && k !== 'world/go' && k !== 'world/act' && k !== 'world/stop' && goes(p)) s.give('world/stop', 0); // whoever was on the way stands still for it, or they would walk on
    s.give(k, d, k === 'world/survey' || k === 'life/begin-again' || k === 'world/away' ? 'u0' : 'u1'); if (own || k === 'world/be') putAt = 0; if (own) { follows = true; } lastUi = -1e9;
  }
  function say(text: string, seconds = 4): void { hint = { text, till: now() + seconds * 1000 }; tried = null; lastUi = -1e9; }
  /** One thing to do among the others, however its words or its price change. */
  const nameOf = (x: Offer): string => `${makes(x)}|${x.say.key}|${x.say.with?.what ?? ''}`;
  const goes = (p: Person): boolean => !!p.mask || p.plan?.steps[0]?.do === 'go';
  /** Where each thing could last be done, for a press that comes when they have gone by; what is to be done on arrival; whom they go to see. */
  const stood = new Map<string, Cell>(); const thing = (x: Offer): string => `${nameOf(x)}|${x.act.own ? '' : x.act.on}`; let after: { x: Offer; who: PersonId } | null = null; let meet: { id: PersonId; who: PersonId; at: number; tries: number } | null = null;
  /** A press is always answered: it is done where they stand now, or they go back to where it could be done, or it is said why not. */
  function act(o: Offer): void {
    const p = me(); if (!p || !w || !s) return; if (!p.mask && goes(p) && !o.whyNot) { give('world/stop', 0); bound = null; after = { x: o, who: p.id }; return; } /* first they stand still, and then it is seen what is in reach */ const now0 = offersOf(w, p, parts); const x = now0.find((q) => thing(q) === thing(o)) ?? now0.find((q) => q.act.kind === o.act.kind && q.act.on === o.act.on && q.act.data === o.act.data && q.give?.k === o.give?.k && nameOf(q) === nameOf(o)) ?? now0.find((q) => nameOf(q) === nameOf(o));
    if (!x) { const c = stood.get(thing(o)); const here = placeOf(w, p); if (c === undefined || c === here || apart2(c, here) > BACK) { say('That is out of reach from here.', 3); return; } give('world/go', c); bound = null; after = { x: o, who: p.id }; return; }
    if (x.whyNot) { say(whyNot(x.whyNot)); tried = `${nameOf(x)}|${words(x.whyNot)}`; return; } if (x.give) { give(x.give.k, x.give.d); did(x); } else { give('world/act', x.act satisfies Act); under = { is: x.is, kind: x.act.kind, key: doneKey(p, x.act), who: p.id }; }
  }
  /** The last button whose work was done: once the work is over and nothing of it is left half done. */
  /** The last button whose act was done, until they have gone some steps from there. */
  function did(x: Pick<Offer, 'is'>): void { const p = me(); if (!p || !w) return; acts++; doneLast = x.is ?? 'work'; doneAt = placeOf(w, p); }
  function finished(p: Person | null): void { if (doneLast && p && w && apart2(placeOf(w, p), doneAt) > 4) doneLast = null; if (!under || !w || s?.waiting()) return; if (p?.id !== under.who) { under = null; return; } const q = p.plan?.steps.some((x) => x.do === 'act' && x.act.kind === under!.kind); if (q || p.plan) return; if (!w.done[under.key]) did(under); under = null; }

  /** What a walk was for: something to do, or somebody to see. Whoever moves is followed, and their card opens beside them. */
  function there(): void {
    if ((!after && !meet) || !w || !s || s.waiting()) return; const p = me(); if (!p || p.id !== (after ?? meet)!.who || p.mask) { after = meet = null; return; } const on = p.plan?.why.key === 'hands/tap'; // also in the moment in which they have arrived and still have the plan
    if (after) { if (on) return; const { x } = after; after = null; if (!p.plan) act(x); return; }
    const q = meet && w.people[meet.id]; if (!meet || !q || q.land !== p.land || (p.plan && !on)) { meet = null; return; } const to = placeOf(w, q); const d = apart2(placeOf(w, p), to);
    if (d <= SPEAKS && sideOf(w, land, placeOf(w, p)) === sideOf(w, land, to)) { meet = null; give('world/stop', 0); bound = null; if (known) pick(q.id); return; }
    if (on && (now() - meet.at < 1500 || apart2(bound?.to ?? to, to) <= 9)) return; if (!on && ++meet.tries > 4) { meet = null; say(`${q.name} is out of reach from here.`, 4); return; } const m = meet; const go = tapGo(w, p, beside(q)); if (go.to === placeOf(w, p)) { meet = null; pick(q.id); return; } give('world/go', go.by ? [...go.by, go.to] : go.to); bound = { to: go.to, plan: null }; meet = { ...m, at: now() };
  }
  /** To somebody, to speak to them. */
  function goSee(id: PersonId): void { const p = me(), q = w?.people[id]; if (!p || !q) return; walkTo(beside(q)); bound &&= { to: bound.to, plan: null }; meet = { id, who: p.id, at: now(), tries: 0 }; }

  /* ---- where something goes ---- */
  const mayGo = (x: Offer, at: Cell): Say | null => { const p = me(); const k = x.give?.k ?? x.act.kind; return p && w ? parts.find((q) => k.startsWith(`${q.name}/`))?.fits?.(w, p, k as Parameters<NonNullable<(typeof parts)[number]['fits']>>[2], at, x.give?.d) ?? null : null; };
  /** Picking its place begins at the nearest spot that will do. */
  function place(x: Offer): void {
    const p = me(); if (!p || !w) return; if (x.whyNot) { act(x); return; } const c = placeOf(w, p); let at = c + 3; let found = false; for (let d = 2; d < 9 && !found; d++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const q = c + dx * d + dy * d * WIDE; if (openAt(w, land, q) && !mayGo(x, q)) { at = q; found = true; break; } }
    if (picked) pick(null); hint = null; placing = { offer: x, at, why: mayGo(x, at) }; follows = true; if (isWide()) home(); touch(); lastUi = -1e9;
  }
  function moveTo(at: Cell): void { if (!placing) return; const [col, row] = [at % WIDE, Math.floor(at / WIDE)]; if (col < 1 || row < 1 || col > WIDE - 2 || at >= WIDE * (HIGH - 1)) return; touch(); placing = { ...placing, at, why: mayGo(placing.offer, at) }; lastUi = -1e9; }
  function here(): void { const q = placing; if (!q) return; const why = mayGo(q.offer, q.at); if (why) { moveTo(q.at); return; } placing = null; if (q.offer.give) { give(q.offer.give.k, { ...(q.offer.give.d as object | null), at: q.at }); did(q.offer); } else act({ ...q.offer, act: { ...q.offer.act, on: q.at } }); }
  function unplace(): void { placing = null; touch(); lastUi = -1e9; }
  function be(id: PersonId): void {
    if (!s || !w) return; const p = w.people[id]; if (!p) return; placing = null; const far = p.land !== land; if (far) { s.give('world/look', p.land); land = p.land; } give('world/be', id); const moved = shifted; shifted = false; pick(null); follows = true; say(`Playing ${p.name} now.`);
    const [x, y] = feet(p); const d = lens ? Math.hypot(x - cam.cx - lens.vw / cam.zoom / 2, y - cam.cy - lens.vh / cam.zoom / 2) : 0; hold.held = false; if (moved || isWide() || d > 260 || reach() !== 'close') goTo(closeCam(x, y), far ? 0 : 700);
  }
  function pick(id: Picked): void { if (id) been.picked = true; else if (shifted) { shifted = false; const p = me(); if (p && lens && !isWide()) { follows = true; hold.held = false; goTo(closeCam(...feet(p)), 350); } } picked = id; lastUi = -1e9; o.open(id); }
  function wide(): void { // out to the whole valley and back
    if (!lens || !w) return; touch(); if (!isWide()) { been.wide = true; shifted = false; goTo(wideCam(), 600); return; } const p = me(); follows = true; const at = p ? feet(p) : cellPx(Object.values(w.towns).filter((t) => t.land === land).map((t) => heartOf(w!, t))[0] ?? w.lands[land].survey.places.home!); goTo(closeCam(...at), 600);
  }
  function zoom(dir: 1 | -1, px = lens ? lens.vw / 2 : 0, py = lens ? lens.vh / 2 : 0): void {
    if (!lens || glide) return; touch(); const to = stepZoom(lens, cam, dir, px, py); if (to === cam || (over && to.zoom <= ladder(lens)[0] + 1e-3)) return; hold.held = false; if (to.zoom <= ladder(lens)[0] + 1e-3) { goTo(wideCam(), 250); return; } goTo(to, 160);
  }
  function showAt(x: number, y: number): void { follows = false; shifted = false; goTo(closeCam(x, y), 600); }
  /** Back to whoever is being controlled. */
  function home(): void { const p = me(); if (!p || !lens) return; touch(); follows = true; shifted = false; hold.held = false; goTo(closeCam(...feet(p)), 500); }
  /** To the place the story means, to look at it. */
  function look(g: Goal): void { if (g.land !== land) return; if (picked) { shifted = false; pick(null); } showAt(...cellPx(g.at)); touch(); }
  /** Whoever is being controlled is out of the picture: what can be done there is not to be pressed blindly. */
  const away = (): boolean => { const p = me(); if (!p || !lens || glide || isWide() || p.land !== land) return false; const [x, y] = feet(p); const X = (x - cam.cx) * cam.zoom, Y = (y - cam.cy) * cam.zoom; return X < -8 || X > lens.vw + 8 || Y < 0 || Y > lens.vh + 40 || (!follows && Y > lens.vh - 190 && (lens.vw < 900 || X > lens.vw - 340)); }; // or under the buttons themselves
  /** Chosen by the keys and not in the picture just now: the card brings them into it. */
  let lost: PersonId | null = null;
  /** A card lies over this much of the screen. Whoever or whatever it is about moves out from under it. */
  function clear(r: DOMRect | null): void {
    const seek = lost !== null && lost === picked; covers = r; if (!r || !picked || !lens || !w || isWide() || (glide && !seek)) return; const p = w.people[picked as PersonId], x = w.things[picked as ThingId], t = w.towns[picked as TownId]; const at = p ? feet(p) : x ? standsAt(w, x) : t ? cellPx(heartOf(w, t)) : null; if (!at) return; const m = me(); const under = (a: Px): boolean => { const X = (a[0] - cam.cx) * cam.zoom, Y = (a[1] - cam.cy) * cam.zoom; return X >= r.left - 30 && X <= r.right + 30 && Y >= r.top - 20 && Y - 40 * cam.zoom <= r.bottom; }; const mine = m && m.land === land && m.id !== picked ? feet(m) : null; const near = mine && Math.abs(mine[1] - at[1]) * cam.zoom < 150 && Math.abs(mine[0] - at[0]) * cam.zoom < 240 ? mine : null; // whoever is being controlled stays in the picture too, if they are near
    if (!seek && !under(at) && !(near && under(near))) return; lost = null; const mid: Px = near ? [(at[0] + near[0]) / 2, (at[1] + near[1]) / 2] : at; const below = r.width > lens.vw * 0.6; const mx = below ? lens.vw / 2 : r.left / 2, my = below ? (r.top + 110) / 2 + 20 : lens.vh / 2;
    const to: Cam = { zoom: cam.zoom, cx: mid[0] - mx / cam.zoom, cy: mid[1] - my / cam.zoom }; follows = false; shifted = true; hold.held = false; goTo(to, 300);
  }

  /** A tap on the picture, in CSS pixels. */
  function tap(px: number, py: number): void {
    if (!lens || !w || !seen || !s) return; touch(); const x = cam.cx + px / cam.zoom, y = cam.cy + py / cam.zoom; const near = TAP_PERSON / cam.zoom;
    if (isWide()) { const name = tags.at(px, py); const town = name && w.towns[name as TownId]; if (town) { toTown(town.id); return; } const named = name && marks.find((m) => m.id === name); if (named) { if (named.id && named.id === me()?.id) { follows = true; goTo(closeCam(named.x, named.y), 600); } else showAt(named.x, named.y); return; } let best: (typeof marks)[number] | null = null; let bd = 40 / cam.zoom; for (const m of marks) { const d = Math.hypot(m.x - x, m.y - y); if (d < bd) { bd = d; best = m; } } const p = me(); if (best?.id && best.id === p?.id) { follows = true; goTo(closeCam(best.x, best.y), 600); } else { showAt(best?.x ?? x, best?.y ?? y); leader(best?.id); } return; }
    if (placing) { const c = cellAt(x, y); if (apart2(c, placing.at) <= 2 && !placing.why) here(); else moveTo(c); return; }
    let who: Person | null = null; let bd = near; const strange = !hasMet(w); for (const p of seen.shown) { const [ax, ay] = feet(p); if (p !== me() && (y > ay + 4 || (strange && Math.hypot(ax - x, ay - 11 - y) > 13))) continue; /* the ground before their feet is the ground, and as long as the two have not met so is all that is not them */ const d = Math.hypot(ax - x, Math.max(0, Math.abs(ay - 11 - y) - 8)) + Math.abs(ay - 11 - y) / 100; if (d < bd) { bd = d; who = p; } } if (who) { const [ax, ay] = feet(who); const wide = who.id === picked ? 11 : 6; const l = seen.shown.filter((p) => { const [px, py] = feet(p); return Math.hypot(px - ax, py - ay) < wide; }).map((p) => p.id); const i = l.indexOf(picked as PersonId); const mine = me()?.id; const same = who.id === mine ? l.find((q) => { const o = q !== mine && w!.people[q]; if (!o) return false; const [px, py] = feet(o); return Math.hypot(px - ax, py - ay) < 2; }) : undefined; pick(i >= 0 ? l[(i + 1) % l.length] : same ?? who.id); return; } // of two in line the one whose middle is nearer; it is the nearest to the finger, and only from the very same spot the other one comes before whoever is steered; another tap there opens the next card
    let thing: ThingId | null = null; bd = near * 0.8; for (const q of seen.things) { if (q.kind === 'hands/path') continue; const [ax, ay] = standsAt(w, q); const post = q.kind === 'night/post'; const tall = q.beds || post ? 40 : q.kind === 'deer/deer' ? 32 : 14; const d = Math.hypot(Math.max(0, Math.abs(ax - x) - (q.beds ? 18 : 8)), y < ay ? Math.max(0, ay - tall - y) : y - ay) + (post ? 0 : 0.01); if (d < bd) { bd = d; thing = q.id; } } if (thing) { pick(thing); return; }
    if (picked) { pick(null); return; } const p = me(); if (!p || p.land !== land || p.down !== null) return; been.tapped = true; const c = cellAt(x, y); walkTo(c); const lies = groundSays(x, y, c); if (lies && (lies.key !== 'trade/dry' || !hint || hint.till < now() + 2500)) say(words(lies), 5); /* why they cannot get there counts for more than that it is dry */
  }
  /** What the ground itself has to say to a tap on it: a gold rock, which is low and lies in the grass, or dry country. */
  function groundSays(x: number, y: number, c: Cell): Say | null {
    if (!w) return null; for (const r of ask.trade.rocks(w, land)) { const [a, b] = cellPx(r.at); if (Math.abs(a - x) < (r.big ? 28 : 18) && y > b - 14 && y < b + 8) return { key: r.left > 0 ? 'trade/rock' : 'trade/rock-out' }; } return ask.trade.dry(w, land, c) ? { key: 'trade/dry' } : null;
  }
  /** A squad's flag means whoever leads it, and opens their card. */
  function leader(id: Picked | undefined): void { if (typeof id === 'string' && id in w!.squads) pick(w!.squads[id as SquadId].who[0]); }
  /** Down to a town, with its card. */
  function toTown(id: TownId): void { const [x, y] = cellPx(heartOf(w!, w!.towns[id])); showAt(x, y); pick(id); }
  /** A spot next to somebody, on their bank, so that nobody walks into them. */
  function beside(q: Person): Cell { const c = placeOf(w!, q); const p = me(); const side = p && feet(p)[0] < feet(q)[0] ? -2 : 2; for (const d of [side, -side, side / 2, -side / 2]) if (openAt(w!, q.land, c + d) && sideOf(w!, q.land, c + d) === sideOf(w!, q.land, c)) return c + d; return c; }
  function walkTo(c: Cell): void {
    const p = me(); if (!w || !p) return; const go = tapGo(w, p, c); if (picked) pick(null); const here = go.to === placeOf(w, p); hint = null; if (!here) { give('world/go', go.by ? [...go.by, go.to] : go.to); bound = { to: go.to, plan: null }; } if (go.why) say(go.why === 'deep' && drySand(c) ? BANK : WHY[go.why], 5); else if (here) say('Already there.', 2); spot = { x: cellPx(go.to)[0], y: cellPx(go.to)[1], till: now() + 700 };
  }
  /** The water's edge is drawn as sand a little way out, where nobody can stand. */
  function drySand(c: Cell): boolean { if (!map) return false; const [x, y] = cellPx(c); const { gx, gy } = tileOf(x, y); const m = midRiver(map, c); const d = Math.hypot(gx - m.gx, gy - m.gy); return d >= map.riverWidth && d < map.riverWidth + 0.4; }
  /** Before the game has begun a tap can only choose one of the two. */
  function choose(px: number, py: number): void { if (!lens) return; const x = cam.cx + px / cam.zoom, y = cam.cy + py / cam.zoom; const m = marks.filter((q) => q.id && q.id[0] === 'p').sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]; if (m && Math.hypot(m.x - x, m.y - y) < 60 / cam.zoom) o.chose(m.id as PersonId); }
  /** The next one, for the keys: in the wide view the next mark, close by the next person on the screen. */
  let aim: (typeof marks)[number] | null = null;
  /** Whoever stands in the picture as it is once their card is closed. A card moves the view for the one it is about, and whoever drops out of it by that is still one of those to choose from: or it goes to and fro between the last two. */
  function around(): PersonId[] {
    const ids = new Set(seen!.shown.map((p) => p.id)); const p = me(); if (shifted && p && p.land === land) { const c = closeCam(...feet(p)); for (const q of peopleIn(w!, land)) { const [x, y] = feet(q); if (x > c.cx && x < c.cx + lens!.vw / c.zoom && y > c.cy && y < c.cy + lens!.vh / c.zoom) ids.add(q.id); } }
    if (p) ids.delete(p.id); return [...ids].sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
  }
  function next(dir: 1 | -1): void {
    if (!w || !seen) return; touch(); if (isWide()) { if (!marks.length) return; /* on from where the last one stood: whoever walks is somewhere else by now, and the round does not begin again for that */ const l = marks.map((m) => ({ ...m })).sort((a, b) => dir * (a.x - b.x || a.y - b.y)); const was = aim; aim = (was && l.find((m) => (!m.id || m.id !== was.id) && dir * (m.x - was.x || m.y - was.y) > 0)) || l[0]; say('Enter goes there', 3); return; }
    const l = around(); if (!l.length) { say('Nobody else is near', 2); return; } const i = l.indexOf(picked as PersonId); const id = l[i < 0 ? (dir > 0 ? 0 : l.length - 1) : (i + dir + l.length) % l.length]; lost = seen.shown.some((p) => p.id === id) ? null : id; pick(id);
  }
  /** To the mark the keys are on. False when there is none. */
  function enter(): boolean { if (!isWide() || !aim) return false; const a = aim; aim = null; hint = null; const p = me(); if (a.id && a.id === p?.id) { follows = true; goTo(closeCam(a.x, a.y), 600); } else if (typeof a.id === 'string' && a.id in w!.towns) toTown(a.id as TownId); else { showAt(a.x, a.y); leader(a.id); } return true; }
  let spot: { x: number; y: number; till: number } | null = null;

  /* ---- fingers and keys ---- */
  /* One finger that has not moved is a tap, whatever the way to walk. With the ring in its corner a finger that slides pulls the view. In the other two ways it walks, at once and anywhere, and also once it has rested. Two fingers always mean the view: together they pull it, apart they zoom. */
  type Finger = { x: number; y: number; x0: number; y0: number; moved: boolean; at: number; steers: boolean };
  const RESTS = { ring: 1e9, thumb: 250, finger: 300 } as const, TAP_MOST = 500, BOTH = 14, DEAD = 9, KNOB = 40, STOP_NEAR = 24; // milliseconds; CSS pixels
  const down = new Map<number, Finger>(); let spread = 0; let mid: Px | null = null, pulls = false; let steer = { mask: 0, turn: 0 };
  const local = (e: PointerEvent): Px => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const gap = (): number => { const [a, b] = [...down.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; };
  const middle = (): Px => { const [a, b] = [...down.values()]; return [(a.x + b.x) / 2, (a.y + b.y) / 2]; };
  const canSteer = (): boolean => { const p = me(); return !!s && !!p && p.down === null && p.land === land && !isWide() && !glide; };
  /** A direction as a heading, held a little so that it does not flicker between two. */
  function lean(x: number, y: number): number { const a = Math.atan2(y, x); const turn = Math.abs(Math.atan2(Math.sin(a - steer.turn), Math.cos(a - steer.turn))); if (!steer.mask || turn >= 0.12) steer = { mask: headToward(x, y), turn: a }; return steer.mask; }
  function ringTo(d: Finger | null): void { if (!d) { o.ring(0, 0, false, 0, 0); return; } const x = d.x - d.x0, y = d.y - d.y0; const n = Math.hypot(x, y); const k = n > KNOB ? KNOB / n : 1; o.ring(d.x0, d.y0, true, x * k, y * k); }
  function begins(d: Finger): void { d.steers = true; glide = null; steer = { mask: 0, turn: 0 }; if (walk === 'thumb') ringTo(d); }
  /** What a finger on the picture asks of whoever is steered. */
  function byFinger(): number {
    if (walk === 'ring' || down.size !== 1) return 0; const d = [...down.values()][0]; if (!d.steers) { if (d.moved || now() - d.at < RESTS[walk] || !canSteer() || placing) return 0; begins(d); } if (isWide()) return 0;
    if (walk === 'thumb') { const x = d.x - d.x0, y = d.y - d.y0; if (Math.hypot(x, y) < DEAD) { steer.mask = 0; return 0; } return lean(x, y); }
    const p = me(); if (!p || !lens) return 0; const [fx, fy] = feet(p); const x = d.x - (fx - cam.cx) * cam.zoom, y = d.y - (fy - cam.cy) * cam.zoom; if (Math.hypot(x, y * 2) < STOP_NEAR) { steer.mask = 0; return 0; } return lean(x, y);
  }
  const letGo = (): void => { for (const d of down.values()) d.steers = false; steer.mask = 0; ringTo(null); };
  const onDown = (e: PointerEvent): void => { touch(); const [x, y] = local(e); down.set(e.pointerId, { x, y, x0: x, y0: y, moved: down.size > 0, at: e.pointerType === 'mouse' ? Infinity : now(), steers: false }); canvas.setPointerCapture?.(e.pointerId); if (down.size === 2) { letGo(); spread = gap(); pulls = false; mid = middle(); for (const d of down.values()) d.moved = true; } };
  const onMove = (e: PointerEvent): void => {
    const d = down.get(e.pointerId); if (!d || !lens) return; touch(); const [x, y] = local(e); const dx = x - d.x, dy = y - d.y; if (!d.moved && Math.hypot(x - d.x0, y - d.y0) < 9) return; d.x = x; d.y = y;
    if (!d.moved) { d.moved = true; if (walk !== 'ring' && !d.steers && !placing && d.at < Infinity && down.size === 1 && canSteer()) begins(d); if (d.steers && walk === 'thumb') ringTo(d); return; } if (down.size === 2) { const m = middle(); if (s && mid && !glide && (pulls || Math.hypot(m[0] - mid[0], m[1] - mid[1]) > BOTH)) { if (pulls) { follows = false; hold.held = false; pan(lens, cam, m[0] - mid[0], m[1] - mid[1]); } pulls = true; mid = m; } const g = gap(); if (spread && (g > spread * 1.4 || g < spread / 1.4)) { const [a, b] = [...down.values()]; zoom(g > spread ? 1 : -1, (a.x + b.x) / 2, (a.y + b.y) / 2); spread = g; } return; }
    if (d.steers) { if (walk === 'thumb') ringTo(d); return; }
    if (!s) return; glide = null; follows = false; hold.held = false; pan(lens, cam, dx, dy);
  };
  const onUp = (e: PointerEvent): void => { const d = down.get(e.pointerId); down.delete(e.pointerId); if (!d) return; if (d.steers) letGo(); const quick = !d.steers || now() - d.at < TAP_MOST; if (!d.moved && quick && e.type === 'pointerup') { if (s) tap(d.x, d.y); else choose(d.x, d.y); } };
  let wheel = 0; const onWheel = (e: WheelEvent): void => { e.preventDefault(); if (!s) return; wheel += e.deltaY; if (Math.abs(wheel) < 60) return; const [x, y] = local(e as unknown as PointerEvent); zoom(wheel > 0 ? -1 : 1, x, y); wheel = 0; };
  const wanted = (): number => { if (heading.current) return heading.current; const f = byFinger(); if (f) return f; let x = 0, y = 0; for (const k of keys) { x += HEADS[k][0]; y += HEADS[k][1]; } return x || y ? headToward(x, y * 0.5) : 0; }; // two keys at once go along the slant of the ground
  const key = (k: string, isDown: boolean): boolean => { if (!(k in HEADS)) return false; if (isDown) { keys.add(k); touch(); } else keys.delete(k); return true; };
  canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointermove', onMove); canvas.addEventListener('pointerup', onUp); canvas.addEventListener('pointercancel', onUp); canvas.addEventListener('wheel', onWheel, { passive: false });

  /* ---- time ---- */
  const DUSK = 0.3; let clock = 0; // a plan is drawn by some light at any hour
  let next1: Goal | null = null, goalFrom = '', goalAt = -1; // the next step of the story as the rules have it just now
  const naps = (p: Person): boolean => p.down !== null || p.plan?.steps[0]?.do === 'sleep' || !!p.plan?.slot?.startsWith('night/watch-'); // whoever sits up with the fire has nothing to be steered for either, and the night would drag for all
  function live(dt: number): void {
    if (!s || !w) return; const p = me(); const want = p && p.down === null && p.land === land ? wanted() : 0; if (want) { strode += dt; if (strode > 2.5) been.far = true; }
    if (p && !s.waiting()) { if (want !== sent) { sent = want; if (want) { been.walked = true; bound = null; shifted = false; } if (want || p.mask) { s.give('world/walk', want); if (want) { if (p.plan) under = null; follows = true; touch(); if (isWide() && !glide) wide(); } } } else if (want && !p.mask && !p.plan) s.give('world/walk', want); } // what they were told to do is done, and the thumb is still down
    owed += dt * (asleep ? FAST : HZ); let n = Math.min(Math.floor(owed), asleep ? 60 : 8); owed = Math.min(owed - n, 1); if (n < 1) return; const until = now() + 12; // a slow machine takes the night more slowly, and never stands still
    if (!asleep) s.run(n); else while (n > 0 && now() < until) { s.run(1); n--; if (!sleeping()) break; }
    asleep = sleeping(); eaten(me()); if (!known) { if (!hasMet(w)) before = picked; else { known = true; meet = null; const two = (w.slices.life as { first?: PersonId[] } | undefined)?.first ?? []; if (picked === before && two.includes(picked as PersonId)) pick(null); } } /* a card of one of the two would lie over the moment they meet */ there(); arrived(); finished(me()); const l = loudest(w.news, heard); if (l && (!news || news.till < now() || l.weight >= news.n.weight)) { news = { n: l, till: now() + (l.weight === 3 ? 2 : 1) * NEWS_FOR * 1000 }; later = null; } else if (l) later = { n: l, from: now() }; heard = w.t; // what weighs most is read to its end, and the last of what came meanwhile is said after it
  }
  /** A walk that was tapped and has ended anywhere else is said, never left silent. */
  function arrived(): void {
    if (!bound || !w || s?.waiting()) return; const p = me(); if (!p) { bound = null; return; } if (spot && p.plan?.why.key === 'hands/tap') spot.till = now() + 300; if (p.plan?.why.key === 'hands/tap') { bound.plan = p.plan; return; } if (!p.plan && !p.mask && !wanted() && apart2(placeOf(w, p), bound.to) > 2) say('The way there is shut. This is as near as it gets.', 5); bound = null;
  }
  /** Everybody near lies down for the night, or nobody who is left can stand: the ticks run fast until somebody can be steered again. */
  function sleeping(): boolean { if (!w) return false; const l = peopleIn(w, land); if (!l.length) return false; if (w.sightings.some((x) => x.land === land && x.step > 0)) return false; if (peopleOf(w).every((p) => p.down !== null || !isGrown(w!, p))) return true; return isDark(w.t) && l.every(naps) && !s?.waiting(); }

  /** The cell of what the first button means, unless it is only about whoever would do it. */
  function aimed(p: Person | null): Cell | null {
    if (!w || !p || means === null || p.plan || p.land !== land) return null; if (typeof means === 'string') { const x = w.things[means as ThingId]; return x ? whereIs(w, x) : null; } return means;
  }
  /** Where the arrow stands that shows the way to a marked spot out of the picture: inside of the lines above and the buttons below. Null while the spot can be seen. */
  function edgeOf([x, y]: Px): Stamp | null {
    const z = cam.zoom, l = lens!; const low = l.vh > 560 ? 236 : 24, side = l.vh > 560 ? 26 : 190; const x0 = cam.cx + side / z, x1 = cam.cx + (l.vw - side) / z, y0 = cam.cy + 150 / z, y1 = cam.cy + (l.vh - low) / z; if (x >= cam.cx + 8 / z && x <= cam.cx + (l.vw - 8) / z && y >= cam.cy + 118 / z && y <= y1) return null;
    const X = Math.max(x0, Math.min(x1, x)), Y = Math.max(y0, Math.min(y1, y)); const mx = (x0 + x1) / 2, my = (y0 + y1) / 2; return { pic: offPic(Math.round(Math.atan2(y - my, x - mx) / (Math.PI / 4)) & 7), x: Math.round(X), y: Math.round(Y) };
  }
  const hasMet = (w: World): boolean => ask.life.met(w); let known = true; let before: Picked = null; // whose card was open before they met
  /** Meals are eaten by themselves, and what is picked up is only a small picture in the arms: of whoever is played both are said, for a moment. */
  let table: { who: PersonId; ate: number; load: Goods; gear: string[] } | null = null; let got: { text: string; till: number } | null = null; const tell1 = (text: string, seconds: number): void => { got = { text, till: now() + seconds * 1000 }; lastUi = -1e9; };
  const SAID: readonly Good[] = ['withies', 'stone'], gearOf = (p: Person): string[] => [p.hand, ...(p.belt ?? [])].filter((x): x is NonNullable<typeof x> => !!x);
  function eaten(p: Person | null): void {
    if (!p || !w) { table = null; return; } const was = table; table = { who: p.id, ate: p.ate, load: { ...p.load }, gear: gearOf(p) }; if (was?.who !== p.id || asleep || naps(p)) return;
    const tool = table.gear.find((x) => !was.gear.includes(x)); const more = SAID.find((g) => (p.load[g] ?? 0) > (was.load[g] ?? 0)); if (tool) { const name = `${(p.kit?.[tool as Tool]?.level ?? 1) > 1 && tool !== 'rod' ? 'iron ' : ''}${plain(tool)}`; tell1(`${p.name} has ${/^[aeiou]/.test(name) ? 'an' : 'a'} ${name} now.`, 4); } else if (more) tell1(`${p.name} has ${holdings({ [more]: p.load[more] })} now.`, 3); if (p.ate <= was.ate) return; const own = EDIBLE.find((g) => (was.load[g] ?? 0) > (p.load[g] ?? 0)); const bush = p.plan?.steps.some((x) => x.do === 'act' && /forage|pick$/.test(x.act.kind)) || doneLast === 'pick' || under?.is === 'pick';
    tell1(own || bush ? `${p.name} ate the ${own ? goodName(own) : 'berries'}.` : `${p.name} has eaten.`, 5);
  }
  /** How far a piece of work is that takes more than a moment. */
  function working(p: Person | null): number | null { const q = p?.plan?.steps[0]; return w && p && q?.do === 'act' && q.act.need >= 100 ? howFar(w, p, q.act).k : null; }

  /* ---- what the page shows ---- */
  function tell(): void {
    if (!w || !s) return; const p = me(); beat++; const at = p && p.land === land && p.down === null;
    if (told !== w.t) { told = w.t; list = at ? offersOf(w, p, parts) : []; if (at) { if (stood.size > 400) stood.clear(); const c = placeOf(w, p); for (const x of list) if (!x.whyNot) stood.set(thing(x), c); } const g = p && naps(p) ? null : goalOf(w, parts); const from = g?.say.key.split('/')[0] ?? ''; if (from !== goalFrom) { goalFrom = from; goalAt = goalAt < 0 ? now() - SETTLED : now(); } next1 = g; } goal = now() - goalAt >= SETTLED ? next1 : null; if (got && got.till < now()) got = null; const all = peopleOf(w); nobody = !all.length ? 'left' : all.every((x) => x.down !== null || !isGrown(w!, x)) ? 'stands' : null;
    let food: Ui['food'] = null; const who = p ?? all[0]; if (who) food = larderBy(w, who.id);
    const step = p?.plan?.steps[0]; let doing: Ui['doing'] = null; if (p?.plan && step) { if (step.do === 'act') doing = { text: words(p.plan.why), ...howFar(w, p, step.act), ...(step.act.kind === 'homes/build' ? { slow: ask.homes.slow(w, p.id).map(words).join(' ') } : {}) }; else if (step.do === 'sleep') doing = { text: 'Asleep', k: null }; else if (step.do === 'wait' && p.plan.steps[1]?.do === 'sleep') doing = { text: 'Going to sleep once it is dark', k: null }; }
    const up = p && step?.do === 'sleep' && isDark(w.t) && !asleep ? peopleIn(w, land).filter((x) => x !== p && !naps(x)).map((x) => x.name) : [];
    const offers = step?.do === 'act' ? list.filter((x) => x.act.kind !== step.act.kind) : list; const { near, make } = p && at ? shown(w, p, offers, doneLast) : { near: [], make: [] }; if (placing) { if (!at || isWide()) placing = null; else { const live = make.find((x) => nameOf(x) === nameOf(placing!.offer)); placing = { ...placing, offer: live ?? placing.offer, why: live?.whyNot ?? mayGo(placing.offer, placing.at) }; } }
    if (hint && (hint.till < now() || (tried && !offers.some((x) => x.whyNot && `${nameOf(x)}|${words(x.whyNot)}` === tried)))) { hint = null; tried = null; } /* a reason that no longer holds is not said */ if (news && news.till < now()) { news = later && now() - later.from < 3 * NEWS_FOR * 1000 ? { n: later.n, till: now() + NEWS_FOR * 1000 } : null; later = null; }
    if (picked && !(picked in w.people) && !(picked in w.things) && !(picked in w.towns) && !(picked in w.squads)) pick(null);
    o.ui({ beat, day: dayOf(w.t) + 1, hour: hourName((7 + w.t / HOUR) % 24), food, me: p, town: who ? townName(w.towns[who.stays ?? who.town]) : '', offers, near, make, placing, doing, goal, news: news?.n ?? null, hint: hint?.text ?? null, got: got?.text ?? null, reach: isWide() ? 'wide' : reach(), held: follows, away: away(), been: { ...been }, did: acts, walks: !!p && goes(p), dark: seen?.dark ?? 0, danger: !!p && (w.sightings.some((x) => x.land === land && x.step > 0) || !!seen?.things.some((x) => x.kind === 'boar/boar' && apart2(whereIs(w!, x), placeOf(w!, p)) <= 144)), picked, asleep, up, nobody, trouble: s.trouble(), v: seen });
  }
  /** The places that a tap in the wide view goes to. No name is written there: the map names people and towns. */
  const SIGHTS: ReadonlySet<string> = new Set(['shallows', 'crag', 'bog', 'water', 'tower', 'meadow', 'camp', 'den']);
  /** Where a place is to be seen. Rules know the nearest cell somebody can stand on; a tap goes to what is drawn. Null when nothing of it is drawn yet. */
  const drawnAs = (k: string, c: Cell): Px | null => {
    const [x, y] = cellPx(c); const l = k === 'tower' ? map!.ruins ?? [] : k === 'crag' ? map!.outcrops : k === 'water' ? map!.lakes : null; if (k === 'bog') { const u = (c % WIDE) - 40, v = Math.floor(c / WIDE) - 46; return map!.chunks.some((q) => q.biome === 'wetland' && u >= q.u0 && u < q.u1 && v >= q.v0 && v < q.v1) ? [x, y] : null; } if (!l) return [x, y]; let best: Px | null = null; let bd = k === 'water' ? 260 : 1e9;
    for (const q of l) { const a: Px = [(q.gx - q.gy) * 16, (q.gx + q.gy) * 8]; const d = Math.hypot(a[0] - x, (a[1] - y) * 2); if (d < bd) { bd = d; best = a; } } return best;
  };
  const tags = makeLabels(o.labels);
  function names(): void {
    const l: Label[] = []; marks.length = 0; const solid: Box[] = [], bodies: Box[] = []; const block = (x: number, y: number, left: number, up: number, right: number, down: number): void => { const X = (x - cam.cx) * cam.zoom, Y = (y - cam.cy) * cam.zoom; solid.push([X - left * cam.zoom, Y - up * cam.zoom, X + right * cam.zoom, Y + down * cam.zoom]); };
    if (!w || !lens || glide || (!isWide() && s)) { tags.clear(); return; }
    for (const x of thingsOf(w, land)) if (x.beds) { const [px, py] = cellPx(whereIs(w, x)); block(px, py, 30, 56, 30, 8); } else if (x.kind === 'hands/fire' || x.kind === 'life/store') { const [px, py] = cellPx(whereIs(w, x)); block(px, py, 16, 16, 16, 8); }
    for (const t of Object.values(w.towns)) if (t.land === land && framer.sizeOf(w, t.id) && isThere(w, t)) { const [x, y] = cellPx(heartOf(w, t)); marks.push({ x, y, id: t.id }); if (s) l.push({ key: t.id, text: `${townName(t)}${goldIn(w, t.id) === null ? '' : `, ${goldIn(w, t.id)} gold`}`, ...(goldIn(w, t.id) === null ? {} : { short: townName(t) }), x, y: y - 82, kind: 'town', size: Math.min(20, 15 + Math.sqrt(framer.sizeOf(w, t.id)) / 2) }); }
    if (s) for (const [k, c] of Object.entries(w.lands[land].survey.places)) { if (!SIGHTS.has(k) || (k === 'camp' && !pileOf(w))) continue; const [x, y] = drawnAs(k, c) ?? cellPx(c); marks.push({ x, y, place: k }); }
    for (const q of Object.values(w.squads)) if (q.land === land) { const [x, y] = cellPx(q.trail[0]); marks.push({ x, y, id: q.id }); }
    const two = (w.slices.life as { first?: PersonId[] } | undefined)?.first ?? []; const p = me(); const show = new Set([...(p ? [p.id] : []), ...two]); for (const i of show) { const q = w.people[i]; if (!q || q.land !== land) continue; const [x, y] = feet(q); marks.push({ x, y: y - 8, id: q.id }); const Y = y - 16 / cam.zoom; bodies.push([(x - cam.cx) * cam.zoom - 7, (Y - cam.cy) * cam.zoom, (x - cam.cx) * cam.zoom + 7, (y - cam.cy) * cam.zoom + 3]); l.push({ key: q.id, text: q.name, x, y: y - 8 / cam.zoom, kind: q === p ? 'me' : 'who' }); }
    tags.show(l, lens, cam, solid, bodies, s ? 72 : 8, lens.vh - (s ? 24 : lift + 4));
  }

  function frame(t: number): void {
    raf = requestAnimationFrame(frame); const dt = Math.min(0.25, Math.max(0, (t - last) / 1000)); last = t; if (!w || !map || !lens) return; if (s && !held) live(dt);
    const p = me(); const body = p ? framer.facing(p) : null; const busy = !!glide || (over && now() - touched < 1000) || down.size > 0 || !!wanted() || asleep || !stage.ready(); const fps = busy || (body && follows) ? FRAMES.walk : now() - touched < IDLE_AFTER * 1000 ? FRAMES.rest : FRAMES.idle; if (t - drawnAt < 1000 / fps - 4) return; const gone = Math.min(0.25, (t - drawnAt) / 1000); drawnAt = t;
    if (p && p.land !== land && !glide) land = p.land; if (w.lands[land]) { const m = mapFor(w, land); if (m !== map) { map = m; lens = null; size(); } } if (!lens) return;
    gliding(); if (!over) clock = t / 1000; /* and water and flames stand still with the world */ seen = framer.look({ w, land, map, lens, cam, me: p, picked: typeof picked === 'string' && picked[0] === 'p' ? picked : null, ahead: asleep || over ? 0 : owed, dt: over ? 0 : gone, clock, dots: true, goal: s && !over ? ringed() : null, aim: over ? null : aimed(p), work: over ? null : working(p), full: seen?.reach === 'close' && full < FULL_PEOPLE ? full : undefined });
    if (p && follows && !glide && !isWide() && p.land === land) { const [x, y] = feet(p); if (follow(lens, cam, hold, Math.round(x), Math.round(y), framer.facing(p), gone, calm)) seen.box = { x0: cam.cx, y0: cam.cy, x1: cam.cx + lens.vw / cam.zoom, y1: cam.cy + lens.vh / cam.zoom }; }
    if (over) seen.things = seen.things.filter((x) => !over!.hides(x)); const f = framer.frame(seen, cam); const fresh = !!spot && spot.till > now(); if (spot && fresh && seen.reach !== 'wide') f.flat.push({ pic: spotPic(), x: spot.x, y: spot.y }); if (placing && seen.reach !== 'wide') { const [gx, gy] = cellPx(placing.at); const ghost = ghostOf(placing.offer); f.flat.push({ pic: placePic(!placing.why, ghost.w), x: gx, y: gy }); if (seen.dark > 0.3) f.shine.push({ pic: placePic(!placing.why, ghost.w), x: gx, y: gy }, { pic: ghost, x: gx, y: gy, fade: 0.75 }); else f.standing.push({ pic: ghost, x: gx, y: gy, foot: gy, fade: 0.75 }); f.see = [...(f.see ?? []), { x: Math.round(gx), y: Math.round(gy) }]; } if (hinting && !over && !fresh && seen.reach !== 'wide' && (steps || Math.floor(t / 450) % 3 < 2)) (steps ? f.shine : f.flat).push({ pic: steps ? goalPic(Math.floor(t / 333)) : spotPic(), x: hinting[0], y: hinting[1] }); const aims = placing || over || seen.reach === 'wide' ? null : hinting ?? (s && ringed()?.land === land ? cellPx(ringed()!.at) : null); if (aims) { const e = edgeOf(aims); if (e) f.shine.push(e); } if (aim && isWide()) f.shine.push({ pic: farGoal(t / 1000, cam.zoom), x: aim.x, y: aim.y }); const cut = w.lands[land].felled; const thin = thinned(w, land); stage.land(land, map, thin.length ? [...new Set([...cut, ...thin])] : cut, seasonOf(w.t)); if (over) { f.shine.push(...over.stamps()); f.dark = Math.min(f.dark, DUSK); } stage.show(f); over?.drawn(cam, gone); names(); if (lens && !glide && covers && picked && !shifted) clear(covers);
    if (stage.ready() && first) { first = false; o.drawn(); } if (dt > 0.05) lateFor += dt; else lateFor = Math.max(0, lateFor - dt); if (lateFor > 3 && full > 25) { full = Math.max(25, full >> 1); lateFor = 0; } // three seconds late: fewer are drawn in full
    if (now() - lastUi > 180) { lastUi = now(); tell(); }
    if (s && !held && now() - putAt > 5000) { putAt = now(); const n = s.sincePack(); void s.store(n > 3600 || (n > 1200 && !wanted())); }
  }

  const api = {
    /** What the first button is about: marked on the ground. */
    point(on: Act['on'] | null): void { means = on; }, place, moveTo, here, unplace, placing: () => placing, last: () => doneLast,
    /** Which of the three ways to walk. It counts from the next finger on. */
    walkBy(k: Walk): void { letGo(); walk = k; },
    /** A place on the ground that a line speaks of: the same mark. Nothing where they stand already. */
    marked: (): Px | null => hinting, /** What is drawn on the ground for the line that is read, and whether an arrow at the edge stands for it. */ pointed: (): { at: Px; of: 'tip' | 'goal'; edge: boolean } | null => { const at = hinting ?? (ringed()?.land === land ? cellPx(ringed()!.at) : null); return at && { at, of: hinting ? 'tip' : 'goal', edge: !!lens && !!edgeOf(at) }; },
    /** `line`: a tip is being read, and the mark of the story is not shown meanwhile: a line and its ring belong together. */
    mark(c: Cell | null, line = false): void { tipped = line; const p = me(); steps = true; hinting = c === null || !p || !w || apart2(placeOf(w, p), c) <= 2 ? null : cellPx(c); },
    /** A spot in the open, on the way to what comes next, that blinks to show that the ground can be tapped. */
    hintTap(on: boolean): void {
      if (!on) { hinting = null; return; } steps = false; const p = me(); if (hinting || !p || !w || !lens) return; const c = placeOf(w, p); const [x, y] = cellPx(c); const g = goal && goal.land === land ? cellPx(goal.at) : ([x + 1, y - 1] as Px); const dir = Math.atan2(g[1] - y, g[0] - x);
      for (const turn of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4, 3.1]) { const to = cellAt(x + Math.cos(dir + turn) * 74, y + Math.sin(dir + turn) * 58); if (openAt(w, land, to) && tapGo(w, p, to).to === to) { hinting = cellPx(to); return; } }
    }, home, look, clear, beside, goSee,
    heading, wide, zoom, next, enter, isWide, aim: () => aim, pick, be, act, walkTo, give, key, say: (t: string, seconds?: number): void => say(t, seconds), tap, cam: (): Readonly<Cam> => cam, lens: () => lens, stage, framer, world: () => w, view: (): Seen | null => seen, session: () => s, ui: () => { lastUi = -1e9; }, clearKeys: () => keys.clear(),
    /** The valley before anybody has been chosen. `up`: how much of the screen a panel covers from below. */
    show(world: World, m: GenesisMap, up: number): void { s = null; w = world; map = m; mapFor = () => m; land = 'l0_0'; lift = up; lens = null; picked = null; glide = null; news = hint = later = null; size(); if (!running) api.start(); },
    lift(up: number): void { lift = up; if (lens && (!s || isWide())) { glide = null; Object.assign(cam, wideCam()); } },
    /** Go on with a game. `down`: come down to them slowly, as at the very beginning. */
    play(x: Session, m: (w: World, l: LandId) => GenesisMap, slow: boolean): void {
      s = x; w = x.w; mapFor = m; land = steered(w)[0]?.land ?? 'l0_0'; const same = map === m(w, land); map = m(w, land); lift = 0; follows = true; asleep = held = false; aim = null; sent = 0; told = -1; heard = w.t; owed = 0; putAt = now(); full = FULL_PEOPLE; picked = null; bound = null; covers = null; shifted = false; Object.assign(been, { walked: false, wide: false, picked: false, far: false, tapped: false }); strode = 0; placing = null; doneLast = null; under = null; hinting = null; news = hint = later = null; got = null; next1 = null; goalFrom = ''; goalAt = -1; known = hasMet(w); if (!same) lens = null; size();
      const p = me(); if (p && lens) { const [x2, y2] = cellPx(placeOf(w, p)); if (slow) goTo(closeCam(x2, y2), COME_DOWN * 1000); else { glide = null; Object.assign(cam, closeCam(x2, y2)); } } else if (lens) Object.assign(cam, wideCam()); hold.held = false; if (!running) api.start(); lastUi = -1e9;
    },
    /** A tap while the view comes down: at once. */
    hurry(): void { if (glide) glide.at = -1e9; },
    /** The world stands still for as long as something is drawn over it, seen from the last step before the widest view, in which the town fits. Without one it goes on, close to whoever is played. */
    still(x: Over | null, middle?: Cell, up = 0): void {
      over = x; placing = null; hint = null; api.hold(!!x); if (!lens || !w) return; touch(); hold.held = false; if (!x) { api.home(); return; }
      if (picked) { shifted = false; pick(null); } follows = false; const c: Cam = { zoom: ladder(lens)[1], cx: 0, cy: 0 }; const [mx, my] = cellPx(middle ?? placeOf(w, me()!)); centre(lens, c, mx, my + up / c.zoom); goTo(clampCam(lens, c), 450);
    },
    /** The view drawn along by so many CSS pixels: at once, or in a short glide. */
    pull(dx: number, dy: number, glides = false): void { if (!lens) return; touch(); follows = false; hold.held = false; if (!glides) { glide = null; pan(lens, cam, dx, dy); return; } const c = { ...cam }; pan(lens, c, dx, dy); goTo(c, 200); }, touch, gliding: (): boolean => !!glide,
    /** The world stands still while an absence is lived behind the last picture. */
    hold(on: boolean): void { held = on; owed = 0; if (!on) { told = -1; heard = w?.t ?? 0; lastUi = -1e9; } },
    /** Something lies over the whole picture: nothing is drawn or lived under it, whatever is opened meanwhile. */
    cover(on: boolean): void { covered = on; if (on) api.stop(); else if (w) api.start(); },
    start(): void { if (running || covered) return; running = true; last = drawnAt = now(); raf = requestAnimationFrame(frame); }, stop(): void { running = false; cancelAnimationFrame(raf); keys.clear(); heading.current = 0; letGo(); down.clear(); },
    /** The heading that is held is let go and one tick lived, so that nothing is left unwritten. */
    rest(): void { if (held) return; if (s && me()?.mask) s.give('world/walk', 0); sent = 0; if (s?.waiting()) s.run(1); },
    size, close(): void { api.stop(); stage.close(); tags.clear(); canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointerup', onUp); canvas.removeEventListener('pointercancel', onUp); canvas.removeEventListener('wheel', onWheel); },
  };
  return api;
}
export type Engine = ReturnType<typeof makeEngine>;
