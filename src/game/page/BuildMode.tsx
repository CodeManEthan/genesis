/* The plan of a town, drawn with a finger, a mouse or the keys while the world stands still. Everything here is hands and words: what is on the plan is in `plan.ts`, how it looks on the ground in `plan-paint.ts`. */
import { memo, useEffect, useImperativeHandle, useMemo, useReducer, useRef, type PointerEvent as Point, type Ref } from 'react';
import { heartOf, placeOf, cellsOf, steered, thingsOf } from '../core.ts';
import { HIGH, WIDE, type Cell, type LandId, type Say, type World } from '../types.ts';
import type { Engine } from './engine.ts';
import { cellAt, cellPx, standsAt, type Px } from './ground.ts';
import { goodPic } from './icon.ts';
import { Picture } from './Picture.tsx';
import { ROW, isRun, makePlan, type Mine, type Plan, type Shown, type Tool } from './plan.ts';
import { HIGH_UP, paintPlan, planIcon, toolIcon } from './plan-paint.ts';
import type { Session } from './session.ts';
import { PLAN, goodName, words } from './words.ts';

/** What the page asks of it: a key that was pressed, and to be closed, with all that is drawn sent at once. */
export interface Building { key(k: string, shift: boolean): boolean; done(): void; plan(): Plan }
const LIFT = 60, SLOP = 9, NEAR = 26, QUICK = 260, EDGE = 34, PULL = 260; // CSS pixels: how high over the finger a piece is, how far a finger slips without meaning it, how near an end is touched; milliseconds of a tap; how near the edge the view goes along, and how many pixels a second
const ARROWS = [['ArrowUp', 'up', -WIDE], ['ArrowLeft', 'left', -1], ['ArrowRight', 'right', 1], ['ArrowDown', 'down', WIDE]] as const;
/** One finger. `row`: it came down on the row at the bottom. `free`: a piece from there has been over the ground. `out`: the finger has been clear of the edge at the bottom, so that one that comes up from the row does not draw the view along. `fixed`: the piece is where `off` says from the beginning. `off`: from the finger to the piece as it was taken up. */
interface Hand { id: number; does: 'looks' | 'draws' | 'moves' | 'waits'; row: boolean; free: boolean; out: boolean; fixed: boolean; x0: number; y0: number; x: number; y: number; at: number; moved: boolean; lift: number; off: Px; key: number | null }

export const BuildMode = memo(function BuildMode({ e, s, land, keys, closed, ref }: { e: Engine; s: Session; land: LandId; keys: boolean; closed(changed: boolean): void; ref: Ref<Building> }) {
  const [, again] = useReducer((n: number) => n + 1, 0); const plan = useMemo(() => makePlan(s.w, land, 'u1'), [s, land]);
  const tool = useRef<Tool | null>(null), picked = useRef<Mine | null>(null), hand = useRef<Hand | null>(null), byKeys = useRef(false), over = useRef(false); const fingers = useRef(new Map<number, Px>()); const pinch = useRef<{ wide: number; mid: Px } | null>(null);
  const root = useRef<HTMLDivElement>(null), string = useRef<SVGLineElement>(null), tag = useRef<HTMLParagraphElement>(null), foot = useRef<HTMLDivElement>(null), row = useRef<HTMLDivElement>(null), head = useRef<HTMLDivElement>(null); const shown = useRef<Shown[]>([]); const painted = useRef<{ of: Shown[] | null; l: ReturnType<typeof paintPlan> }>({ of: null, l: [] }); 
  const change = (): void => { e.touch(); late.current = { moved: false, soon: false, n: 0 }; again(); }; const late = useRef({ moved: false, soon: false, n: 0 }); // `moved`: under a finger what is seen is made anew once for each picture, however often the finger is heard of; `soon`: the last time not all of it was

  /* ---- between the screen and the ground ---- */
  const ground = ([x, y]: Px): Px => { const c = e.cam(); return [c.cx + x / c.zoom, c.cy + y / c.zoom]; }; const cell = (p: Px): Cell => cellAt(...ground(p));
  const screen = ([x, y]: Px): Px => { const c = e.cam(); return [(x - c.cx) * c.zoom, (y - c.cy) * c.zoom]; };
  const local = (q: { clientX: number; clientY: number }): Px => { const r = root.current!.getBoundingClientRect(); return [q.clientX - r.left, q.clientY - r.top]; };
  /** From pixels of the screen to half widths of a cell, as `plan.ts` counts what is near. */
  const near = (px = NEAR): number => px / e.cam().zoom / 8;
  /** Where the piece in the hand is: over the finger, and on the way up there at first, so that nothing jumps. */
  const tip = (h: Hand): Px => { const k = h.lift ? Math.min(1, Math.hypot(h.x - h.x0, h.y - h.y0) / (h.lift / 2)) : 0; return h.fixed ? [h.x + h.off[0], h.y + h.off[1]] : [h.x + h.off[0] * (1 - k), h.y + h.off[1] * (1 - k) - h.lift * k]; };
  const bottom = (): number => foot.current?.offsetTop ?? 1e9, top = (): number => (head.current ? head.current.offsetTop + head.current.offsetHeight : 0);

  /** The finger is back on the row: what is in the hand is not wanted there. */
  const inRow = (h: Hand): boolean => { const l = row.current; return !!l && h.moved && h.y > l.getBoundingClientRect().top - root.current!.getBoundingClientRect().top + 16; };

  /* ---- what is under a finger ---- */
  const far = (a: Px, b: Px): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const body = (a: number, b: number, half: number, high: number, x: number, y: number): number => Math.hypot(Math.max(0, Math.abs(a - x) - half), y > b ? Math.max(0, y - b - 4) : Math.max(0, b - high - y));
  /** Everything near a finger, the nearest first: what is drawn, and what stands or is marked. On a picture is no way off at all, and of two as near the drawn one comes first. */
  function around(p: Px): { m: Mine; far: number }[] {
    const [x, y] = ground(p); const { zoom } = e.cam(); const out: { m: Mine; far: number }[] = []; const near = (m: Mine, k: number, most: number): void => { if (k * zoom < most && !out.some((o) => o.m === m && o.far <= k)) out.push({ m, far: k }); };
    for (const d of [...plan.drawn()].reverse()) if (d.at !== undefined) { const [a, b] = cellPx(d.at); near(d.key, body(a, b, d.what === 'house' ? 24 : 12, HIGH_UP[d.what], x, y), NEAR); } else near(d.key, Math.min(...d.cells!.map((c) => far(cellPx(c), [x, y]))), NEAR);
    for (const q of thingsOf(s.w, land)) { if (plan.gone(q)) continue; const id = plan.pickable(q); if (!id) continue; const house = q.beds || plan.whatOf(q) === 'house'; const [a, b] = standsAt(s.w, q); near(id, typeof q.n.cells === 'string' ? Math.min(...cellsOf(q).map((c) => far(cellPx(c), [x, y]))) + 1 : body(a, b, house ? 24 : 10, house ? 50 : 22, x, y), NEAR * 0.8); }
    out.sort((a, b) => a.far - b.far); return out.filter((o, i) => out.findIndex((q) => q.m === o.m) === i);
  }
  /** The drawn one that a finger takes hold of: the one that is picked already, or the nearest if that is a drawn one. */
  const drawnAt = (p: Px): number | null => { const l = around(p); const m = (l.find((o) => o.m === picked.current && o.far <= l[0].far + 6) ?? l[0])?.m; return typeof m === 'number' ? m : null; };
  /** What a tap picks: the nearest; and tapped there again, the next of those that are as good as under the finger. */
  const tapAt = (p: Px): Mine | null => { const l = around(p); if (!l.length) return null; const own = l.filter((o, i) => !i || o.far * e.cam().zoom < 12); const i = own.findIndex((o) => o.m === picked.current); return own[(i + 1) % own.length].m; };

  /* ---- a hand on the ground ---- */
  const follow = (h: Hand): void => { if (plan.to(cell(tip(h)))) { e.touch(); late.current.moved = true; } };
  function grab(h: Hand): void { // what a finger that has begun to move takes hold of
    const { key } = h; const d = key === null ? undefined : plan.find(key); if (!d) { h.does = 'looks'; return; } h.does = 'moves'; const from: Px = [h.x0, h.y0]; const set = (c: Cell): void => { const [x, y] = screen(cellPx(c)); h.off = [x - from[0], y - from[1]]; };
    const end = isRun(d.what) ? plan.endBy(d.what, cell(from), near()) : null; if (end && end.key === key) { set(end.at); plan.extend(key!, end.back); } else if (d.at !== undefined) { set(d.at); plan.lift(key!); } else { const c = d.cells!.reduce((a, b) => (far(cellPx(b), ground(from)) < far(cellPx(a), ground(from)) ? b : a)); set(c); plan.lift(key!, c); } picked.current = key; change();
  }
  function down(q: Point): void {
    if (over.current) return; const p = local(q); fingers.current.set(q.pointerId, p); (q.currentTarget as Element).setPointerCapture?.(q.pointerId); if (byKeys.current) { byKeys.current = false; const { what } = plan.held()?.d ?? {}; plan.back(); if (what) tool.current = what; }
    if (fingers.current.size > 1) { const h = hand.current; if (h && h.does !== 'looks') { plan.back(); if (h.key === null || !plan.find(h.key)) picked.current = null; } hand.current = null; pinch.current = spread(); change(); return; } /* two fingers always mean the view, and what the first one began is undone */
    const lift = q.pointerType === 'mouse' ? 0 : LIFT; const h: Hand = { id: q.pointerId, does: 'waits', row: false, free: true, out: false, fixed: false, x0: p[0], y0: p[1], x: p[0], y: p[1], at: performance.now(), moved: false, lift, off: [0, 0], key: null }; hand.current = h; const t = tool.current;
    if (!t) { h.key = drawnAt(p); return; } h.does = 'draws'; if (!isRun(t)) { h.fixed = true; h.off = [0, -lift]; plan.make(t); follow(h); change(); return; }
    const end = plan.endBy(t, cell(p), near()); if (end) { const [x, y] = screen(cellPx(end.at)); h.off = [x - p[0], y - p[1]]; h.key = end.key; plan.extend(end.key, end.back); } else { h.fixed = true; h.off = [0, -lift]; plan.begin(t, cell([p[0], p[1] - lift]), near(20)); } picked.current = null; change();
  }
  const spread = (): { wide: number; mid: Px } => { const [a, b] = [...fingers.current.values()]; return { wide: far(a, b), mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; };
  function move(q: Point): void {
    if (over.current || !fingers.current.has(q.pointerId)) return; const p = local(q); fingers.current.set(q.pointerId, p); e.touch();
    if (fingers.current.size > 1) { const was = pinch.current; if (!was) return; const now = spread(); if (e.gliding()) return; /* a step nearer or further is under way, and is not broken off */ e.pull(now.mid[0] - was.mid[0], now.mid[1] - was.mid[1]); was.mid = now.mid; if (now.wide > was.wide * 1.35 || now.wide < was.wide / 1.35) { e.zoom(now.wide > was.wide ? 1 : -1, ...now.mid); was.wide *= now.wide > was.wide ? 1.35 : 1 / 1.35; } return; }
    const h = hand.current; if (!h || h.id !== q.pointerId) return; const dx = p[0] - h.x, dy = p[1] - h.y; if (!h.moved && Math.hypot(p[0] - h.x0, p[1] - h.y0) < SLOP) return; h.x = p[0]; h.y = p[1]; const first = !h.moved; h.moved = true; if (first && h.does === 'waits') grab(h); if (h.does === 'looks') { e.pull(first ? p[0] - h.x0 : dx, first ? p[1] - h.y0 : dy); return; } follow(h);
  }
  function up(q: Point): void {
    fingers.current.delete(q.pointerId); if (fingers.current.size) { pinch.current = null; return; } pinch.current = null; const h = hand.current; if (!h || h.id !== q.pointerId) return; hand.current = null; if (over.current) return; const lost = q.type === 'pointercancel'; const tapped = !h.moved && performance.now() - h.at < QUICK;
    if (h.does === 'looks') return; if (h.does === 'waits') { if (!lost && !h.moved) { picked.current = tapAt([h.x, h.y]); if (picked.current !== null) see(); change(); } return; }
    if (lost) { plan.back(); change(); return; } const t = tool.current;
    if (inRow(h)) { plan.back(); if (h.key === null || plan.find(h.key) === undefined) picked.current = null; change(); return; } if (h.does === 'draws' && tapped) { const hit = t && isRun(t) ? null : undefined; if (hit === null) { plan.back(); const m = tapAt([h.x, h.y]); if (m !== null) { picked.current = m; tool.current = null; see(); change(); return; } plan.make(t!); } plan.to(cell([h.x, h.y])); } // a short tap means the very spot
    set();
  }
  /** What is in the hand stays where it is. */
  function set(): void { const key = plan.drop(); byKeys.current = false; if (key !== null) { picked.current = key; const d = plan.find(key)!; if (!isRun(d.what)) tool.current = null; } see(); change(); }

  /* ---- a hand on the row ---- */
  function take(q: Point): void { if (over.current || hand.current) return; const p = local(q); hand.current = { id: q.pointerId, does: 'waits', row: true, free: false, out: false, fixed: true, x0: p[0], y0: p[1], x: p[0], y: p[1], at: performance.now(), moved: false, lift: q.pointerType === 'mouse' ? 0 : LIFT, off: [0, q.pointerType === 'mouse' ? 0 : -LIFT], key: null }; if (q.pointerType === 'mouse') (q.currentTarget as Element).setPointerCapture?.(q.pointerId); }
  function pull(t: Tool, q: Point): void {
    const h = hand.current; if (!h || h.id !== q.pointerId || !h.row || over.current) return; const p = local(q); h.x = p[0]; h.y = p[1]; e.touch(); if (!h.moved) { if (p[1] - h.y0 > -SLOP) return; h.moved = true; h.does = 'draws'; tool.current = null; picked.current = null; if (byKeys.current) { byKeys.current = false; plan.back(); } plan.make(t, isRun(t)); }
    if (tip(h)[1] < bottom()) h.free = true; follow(h); change();
  }
  function let_(t: Tool, q: Point): void {
    const h = hand.current; if (!h || h.id !== q.pointerId || !h.row) return; hand.current = null; if (over.current) return; if (h.does !== 'draws') { if (q.type === 'pointerup' && Math.hypot(h.x - h.x0, h.y - h.y0) < SLOP) choose(t); return; } if (q.type === 'pointercancel' || !h.free || inRow(h) || tip(h)[1] >= bottom()) { plan.back(); change(); return; } /* back into the row */ plan.anchor(); if (isRun(t)) tool.current = t; set();
  }
  function choose(t: Tool): void { if (byKeys.current) { byKeys.current = false; plan.back(); } tool.current = tool.current === t ? null : t; picked.current = null; change(); }

  /* ---- with the keys ---- */
  const middle = (): Cell => { const r = root.current!; return cell([r.clientWidth / 2, (top() + bottom()) / 2]); };
  function byHand(t: Tool): void { plan.back(); const d = typeof picked.current === 'number' ? plan.find(picked.current) : undefined; const at = d?.at ?? d?.cells?.at(-1); byKeys.current = true; tool.current = null; plan.make(t, isRun(t)); plan.to(at === undefined ? middle() : at + (isRun(t) ? 0 : 3)); picked.current = plan.held()!.d.key; see(); change(); }
  function step(d: number): void { const m = picked.current; if (typeof m !== 'number' || !plan.find(m)) { e.pull(d === 1 ? -64 : d === -1 ? 64 : 0, d === WIDE ? -64 : d === -WIDE ? 64 : 0); return; } plan.step(m, d); see(); change(); }
  function next(back: boolean): void { const l: Mine[] = plan.drawn().map((d) => d.key); for (const x of thingsOf(s.w, land)) { const id = plan.gone(x) ? null : plan.pickable(x); if (id && !l.includes(id)) l.push(id); } if (!l.length) return; const i = picked.current === null ? -1 : l.indexOf(picked.current); picked.current = l[i < 0 ? (back ? l.length - 1 : 0) : (i + (back ? -1 : 1) + l.length) % l.length]; see(); change(); }
  function key(k: string, shift: boolean): boolean {
    if (over.current) return true; const arrow = ARROWS.find(([n]) => n.toLowerCase() === k); if (arrow) { step(arrow[2]); return true; }
    if (/^[1-9]$/.test(k)) { if (byKeys.current) plan.back(); byHand(ROW[Number(k) - 1]); return true; }
    switch (k) {
      case 'escape': case 'b': finish(); return true; case 'e': case 'enter': { const h = plan.held(); if (h && byKeys.current) { if (h.aims) { plan.anchor(); change(); } else set(); } return true; }
      case 'q': if (byKeys.current) { plan.back(); byKeys.current = false; picked.current = null; change(); } else drop(); return true; case 'f': first(); return true; case 'tab': if (byKeys.current) set(); next(shift); return true; case '+': case '=': e.zoom(1); return true; case '-': e.zoom(-1); return true;
    }
    return k.length === 1;
  }

  /* ---- what is picked ---- */
  function drop(): void { const m = picked.current; if (m === null) return; if (typeof m === 'string' && plan.stateOf(m) === 'down') plan.stay(m); else { const gone = typeof m === 'number' || plan.stateOf(m) === 'marked'; plan.take(m); if (gone) picked.current = null; } change(); }
  const canLead = (m: Mine): boolean => typeof m === 'number' || plan.stateOf(m) !== 'stands'; function first(): void { const m = picked.current; if (m === null || !canLead(m)) return; plan.lead(m); change(); }
  /** What is picked comes out from under what lies at the bottom and the top. */
  function see(): void { requestAnimationFrame(() => { const a = spot(); if (!a || !root.current || over.current || e.gliding()) return; const [x, y] = screen(a); const w = root.current.clientWidth; const low = bottom() - 34, high = top() + 76; const dy = y > low ? low - y : y < high ? high - y : 0; const dx = x < 40 ? 40 - x : x > w - 40 ? w - 40 - x : 0; if (dx || dy) e.pull(dx, dy, true); }); }
  /** Where what is in the hand or picked is, in pixels of the ground. */
  function spot(): Px | null { const h = plan.held(); if (h?.stuck) return cellPx(h.stuck.at); const m = picked.current; const d = h?.d ?? (typeof m === 'number' ? plan.find(m) : undefined); if (d) { const c = d.at ?? d.cells?.at(-1); return c === undefined ? null : cellPx(c); } const x = typeof m === 'string' ? plan.thing(m) : undefined; return x ? (typeof x.n.cells === 'string' ? cellPx(x.at) : standsAt(s.w, x)) : null; }

  const pressed = useRef<Element | null>(null);
  /** A button of the card: at once when the finger is lifted, since a browser may leave out the click that comes after a pull. */
  const taps = (f: () => void) => ({ onPointerDown: (q: Point): void => { pressed.current = q.currentTarget; }, onPointerCancel: (): void => { pressed.current = null; }, onPointerUp: (q: Point): void => { const el = q.currentTarget; const own = pressed.current === el; pressed.current = null; const r = el.getBoundingClientRect(); if (own && q.clientX >= r.left && q.clientX <= r.right && q.clientY >= r.top && q.clientY <= r.bottom) f(); }, onClick: (q: { detail: number }): void => { if (!q.detail) f(); } });

  /* ---- closing ---- */
  function finish(): void { if (over.current) return; over.current = true; const d = plan.entry(); if (d) { s.give('homes/plan', d); s.run(1); } e.still(null); closed(!!d); }
  useImperativeHandle(ref, () => ({ key, done: finish, plan: () => plan }));

  /* ---- each picture ---- */
  function drawn(cam: { zoom: number }, dt: number): void {
    const l = late.current; l.n++; if (l.moved || (l.soon && l.n >= 8)) { l.soon = l.n < 8; if (!l.soon) l.n = 0; l.moved = false; again(); } const h = hand.current; const r = root.current; if (!r) return; const drags = !!h && (h.does === 'draws' || h.does === 'moves') && !!plan.held();
    if (drags && (h.moved || h.does === 'draws')) { /* at the edge the view goes along */ const [x, y] = tip(h); const w = r.clientWidth; const dx = x < EDGE ? 1 : x > w - EDGE ? -1 : 0, dy = y < top() + 12 ? 1 : h.out && h.moved && h.y > bottom() - EDGE && !inRow(h) ? -1 : 0; if (h.y < bottom() - EDGE - 8) h.out = true; if ((dx || dy) && h.moved) { e.pull(dx * PULL * dt, dy * PULL * dt); follow(h); } }
    const line = string.current; const a = spot(); if (line) { const on = drags && h.lift > 0 && !!a; line.style.display = on ? '' : 'none'; if (on) { const [x, y] = screen(a); line.setAttribute('x1', String(x)); line.setAttribute('y1', String(y)); line.setAttribute('x2', String(h.x)); line.setAttribute('y2', String(h.y)); } }
    const t = tag.current; if (t) { if (!a || !t.textContent) t.style.visibility = 'hidden'; else { const [x, y] = screen(a); const m = picked.current; const d = plan.held()?.d ?? (typeof m === 'number' ? plan.find(m) : undefined); const high = (d ? HIGH_UP[d.what] : 40) * cam.zoom + 10; const half = t.offsetWidth / 2, w = r.clientWidth; t.style.transform = `translate(${Math.round(Math.max(8, Math.min(w - 8 - half * 2, x - half)))}px, ${Math.round(Math.max(top() + 6, y - high - t.offsetHeight))}px)`; t.style.visibility = 'visible'; } }
  }
  const now = useRef({ stamps: (): ReturnType<typeof paintPlan> => [], drawn }); now.current = { drawn, stamps: () => { if (shown.current !== painted.current.of) painted.current = { of: shown.current, l: paintPlan(plan, shown.current, picked.current) }; return painted.current.l; } };
  useEffect(() => {
    const p = steered(s.w)[0]; const t = p && s.w.towns[p.stays ?? p.town]; const mid = t?.land === land ? heartOf(s.w as World, t) : p ? placeOf(s.w, p) : (HIGH >> 1) * WIDE + (WIDE >> 1); e.still({ hides: (x) => plan.gone(x), stamps: () => now.current.stamps(), drawn: (c, dt) => now.current.drawn(c, dt) }, mid, 20);
    const wheel = (q: WheelEvent): void => { q.preventDefault(); rolled.current += q.deltaY; if (Math.abs(rolled.current) < 60) return; e.zoom(rolled.current > 0 ? -1 : 1, ...local(q)); rolled.current = 0; }; const el = root.current!.firstElementChild as HTMLElement; el.addEventListener('wheel', wheel, { passive: false }); return () => { el.removeEventListener('wheel', wheel); if (!over.current) e.still(null); };
  }, [e, s, land, plan]);
  const rolled = useRef(0);

  /* ---- what is written ---- */
  const list = shown.current = plan.shown(late.current.soon); const m = picked.current; const held = plan.held(); const own = held ? list[list.length - 1] : typeof m === 'number' ? list.find((x) => x.d.key === m) : undefined;
  const why: Say | null = held?.stuck ? held.stuck.why : own?.fit?.no ?? null; const gap = own?.d.what === 'fence' && !why && !held?.stuck && !!own.fit && own.fit.shut === null && (own.d.cells?.length ?? 0) > 2;
  const joins = own?.d.what === 'road' && !why && !held?.stuck ? plan.joins(own.d) : null; /* which two towns it would join, or how much of it is missing */
  const word = held?.stuck && !why ? PLAN.round : why ? words(why) : gap ? PLAN.gap : joins ? words(joins) : ''; const red = !!why || !!held?.stuck; const drags = !!hand.current && !!held; const state = typeof m === 'string' ? plan.stateOf(m) : null; const thing = typeof m === 'string' ? plan.thing(m) : undefined;
  const name = own ? (own.d.what === 'road' && own.fit?.cost.stone ? PLAN.built.stone : PLAN.names[own.d.what]) : thing ? PLAN.built[plan.whatOf(thing)] : ''; const takes = plan.takes(); const p = steered(s.w)[0]; const town = p && (p.stays ?? p.town); const t = tool.current; const leads = m !== null && plan.order()[0] === m;
  const says = held && byKeys.current ? (held.aims ? PLAN.keysStart : isRun(held.d.what) ? PLAN.keysLine : PLAN.keysPiece) : t ? (isRun(t) ? PLAN.draw : PLAN.touch) : list.length ? '' : keys ? PLAN.beginKeys : PLAN.begin;
  return (
    <div className="bm" ref={root} data-tool={t ?? undefined} data-picked={m ?? undefined} data-held={held ? '' : undefined}><style>{BUILD_CSS}</style>
      <div className="bm-ground" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      <svg className="bm-string" aria-hidden="true"><line ref={string} style={{ display: 'none' }} /></svg>
      <p className={`bm-tag${red ? ' no' : ''}`} ref={tag} role="status" data-why={why?.key ?? (red ? 'round' : gap ? 'gap' : joins?.key)}>{word}</p>
      <div className="bm-head" ref={head}>
        <div className="bm-takes" aria-label={PLAN.takes}>{takes.map(([g, n]) => { const h = plan.has(town, g); return <span key={g} data-good={g} data-n={n} data-has={h} className={h < n ? 'short' : ''}><Picture pic={goodPic(g)} scale={2} /><b>{n} {goodName(g)}</b><small>{h} {PLAN.there}</small></span>; })}{!takes.length && <span className="bm-word">{list.some((x) => x.fit && !x.fit.no) ? PLAN.work : PLAN.title}</span>}</div>
        <button className="main" data-do="plan-done" onClick={finish}>{PLAN.done}{keys && <kbd>B</kbd>}</button>
      </div>
      <div className="bm-foot" ref={foot}>
        {m !== null && !drags && (own || thing) && <div className="bm-card" data-state={state ?? 'drawn'}>
          <div><p><b>{name}</b>{state && <small>{PLAN.is[state]}</small>}</p><div className="bm-does">
            {state === 'down' ? <button data-do="plan-keep" {...taps(drop)}><Picture pic={planIcon('keep')} scale={2} /><span>{PLAN.stay}</span></button> : <button data-do="plan-away" {...taps(drop)}><Picture pic={planIcon('away')} scale={2} /><span>{PLAN.away}</span></button>}
            {canLead(m) && <button data-do="plan-first" aria-pressed={leads} {...taps(first)}><Picture pic={planIcon('first')} scale={2} /><span>{PLAN.first}</span></button>}</div></div>
          {typeof m === 'number' && <div className="bm-pad">{ARROWS.map(([, way, d]) => <button key={way} className={way} data-do={`plan-${way}`} aria-label={PLAN[way]} {...taps(() => step(d))}><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 5l8 12H4z" fill="currentColor" /></svg></button>)}</div>}
        </div>}
        {!drags && list.some((x) => x.fit?.no) && <p className="bm-says no">{PLAN.red}</p>}
        {says && !drags && (m === null || byKeys.current) && <p className="bm-says">{says}</p>}
        <div className="bm-row" ref={row}>{ROW.map((k, i) => <button key={k} data-do={`plan-${k}`} aria-pressed={t === k || held?.d.what === k} onPointerDown={(q) => take(q)} onPointerMove={(q) => pull(k, q)} onPointerUp={(q) => let_(k, q)} onPointerCancel={(q) => let_(k, q)} onClick={(q) => { if (!q.detail) byHand(k); }}><Picture pic={toolIcon(k)} scale={2} /><b>{PLAN.names[k]}</b>{keys && <kbd>{i + 1}</kbd>}</button>)}</div>
      </div>
    </div>
  );
});

const BUILD_CSS = `
.bm { position: absolute; inset: 0; z-index: 6; overflow: hidden; } .bm-ground { position: absolute; inset: 0; touch-action: none; cursor: crosshair; } .bm-string { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; } .bm-string line { stroke: #fdf8ef; stroke-width: 2; stroke-dasharray: 5 4; filter: drop-shadow(0 0 1px #28233a) drop-shadow(0 0 1px #28233a); }
.gw .bm-tag { position: absolute; left: 0; top: 0; padding: 4px 10px; background: #28233a; color: #fdf8ef; font-size: 15px; font-weight: 650; line-height: 1.25; white-space: nowrap; pointer-events: none; visibility: hidden; } .gw .bm-tag.no { background: #a32f28; }
.bm-head { position: absolute; left: var(--l); right: var(--r); top: var(--t); display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; pointer-events: none; } .gw .bm-head button { pointer-events: auto; flex: none; text-align: center; padding: 6px 18px; border-radius: 0; box-shadow: 0 -2px 0 0 #174f3e, 0 2px 0 0 #174f3e, -2px 0 0 0 #174f3e, 2px 0 0 0 #174f3e, 0 5px 8px rgba(31,28,45,.22); }
.bm-takes { display: flex; min-width: 0; min-height: 48px; background: #fdf8ef; box-shadow: var(--frame), 0 5px 8px rgba(31,28,45,.22); } .bm-takes > span { display: grid; grid-template-columns: auto auto; align-content: center; align-items: center; column-gap: 5px; padding: 3px 9px 4px 6px; line-height: 1.15; } .bm-takes > span + span { border-left: 2px solid #e3d2b2; } .bm-takes canvas { grid-row: span 2; } .bm-takes b { font-size: 14px; white-space: nowrap; } .gw .bm-takes small { font-size: 12.5px; color: #2c6a4c; white-space: nowrap; } .gw .bm-takes .short small { color: #a3352c; } .bm-takes > .bm-word { display: block; align-self: center; padding: 0 12px; font-weight: 650; }
.bm-foot { position: absolute; left: 0; right: 0; bottom: 0; padding: 0 0 max(10px, env(safe-area-inset-bottom)); display: flex; flex-direction: column; align-items: center; gap: 10px; pointer-events: none; } .bm-foot > * { pointer-events: auto; }
.gw .bm-says { padding: 5px 12px; background: rgba(40,35,58,.86); color: #fdf8ef; font-size: 15px; pointer-events: none; max-width: calc(100% - 24px); text-align: center; } .gw .bm-says.no { background: #a32f28; }
.bm-row { display: flex; gap: 8px; max-width: 100%; overflow-x: auto; padding: 4px max(12px, env(safe-area-inset-left)) 6px; touch-action: pan-x; scrollbar-width: none; overscroll-behavior: contain; } .bm-row::-webkit-scrollbar { display: none; }
.gw .bm-row button, .gw .bm-card button { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; padding: 4px 3px; border-radius: 0; color: var(--ink); background: var(--wood); box-shadow: 0 -2px 0 0 var(--ink), 0 2px 0 0 var(--ink), -2px 0 0 0 var(--ink), 2px 0 0 0 var(--ink), inset 0 2px 0 0 #fffaf0, inset 0 -3px 0 0 var(--wood2); } .gw .bm-row button { flex: 0 0 66px; height: 66px; touch-action: pan-x; } .bm-row b, .bm-card span { font-size: 12.5px; line-height: 13px; font-weight: 650; white-space: nowrap; text-align: center; }
.gw .bm button[aria-pressed=true] { background: #ffe38a; } .gw .bm-row kbd { position: absolute; left: 2px; top: 2px; margin: 0; border: 0; padding: 2px; font-size: 10px; } .bm-row canvas, .bm-card canvas { flex: none; pointer-events: none; }
.bm-card { display: flex; align-items: stretch; justify-content: space-between; gap: 12px; width: min(366px, calc(100% - 24px)); padding: 8px 10px 10px; background: #fdf8ef; box-shadow: var(--frame), 0 5px 8px rgba(31,28,45,.22); } .bm-card > div:first-child { display: flex; flex-direction: column; justify-content: space-between; gap: 6px; } .gw .bm-card p { line-height: 1.2; } .gw .bm-card p small { display: inline; margin-left: 8px; color: #5f5872; } .bm-card button, .bm-head button { touch-action: manipulation; } .bm-does { display: flex; gap: 10px; } .gw .bm-does button { width: 78px; height: 60px; } @media (max-width: 385px) { .gw .bm-does button { width: 67px; } .bm-does { gap: 8px; } .bm-card { gap: 6px; } }
.bm-pad { display: grid; grid-template-columns: repeat(3, 48px); grid-template-rows: repeat(2, 48px); gap: 7px; } .gw .bm-pad button { width: 48px; height: 48px; padding: 0; } .bm-pad .up { grid-area: 1 / 2; } .bm-pad .left { grid-area: 1 / 1 / 3 / 2; align-self: center; } .bm-pad .right { grid-area: 1 / 3 / 3 / 4; align-self: center; } .bm-pad .down { grid-area: 2 / 2; } .bm-pad .left svg { transform: rotate(-90deg); } .bm-pad .right svg { transform: rotate(90deg); } .bm-pad .down svg { transform: rotate(180deg); }
.gw.touch .bm kbd { display: none; }
`;
