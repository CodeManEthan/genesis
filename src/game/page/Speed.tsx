/* How fast it is on this machine: a list of made-up scenes, each run by itself for twenty seconds, and what came of it as text.
 * The scenes are those of `big.ts`, which the checks use too. Nothing here belongs to a game or is ever saved. */
import { useEffect, useRef, useState } from 'react';
import { centre, clampCam, ladder, walkZoom, type Cam, type Lens } from '../../camera.ts';
import type { PhoneBridge } from '../../phone-bridge.ts';
import { generateMap } from '../../gen.ts';
import type { GenesisMap } from '../../types.ts';
import { BIG_SEED, DEEP_NIGHT, NOON, bigWorld, ownWork, squads, type Scene } from '../big.ts';
import { apart2, apply, live, openAt, placeOf } from '../core.ts';
import { landSeed } from '../land/survey.ts';
import { wildMap } from '../land/wild.ts';
import { parts } from '../parts/all.ts';
import { HIGH, HZ, WIDE, type Effect } from '../types.ts';
import { makeFramer } from './frame.ts';
import { cellPx } from './ground.ts';
import { FULL_PEOPLE, SHARP_MOST, STEPS, type Steps } from './settings.ts';
import { canvasStage } from './stage-canvas.ts';

type Zoom = 'near' | 'close' | 'middle' | 'wide';
/** `must`: frames a second it has to hold on a phone; left out, it is only written down. `pace`: ticks a second. */
export interface Trial { id: string; name: string; make(): Scene; zoom: Zoom; must?: number; pace?: number; count?: number; full?: number; old?: boolean }
const full = (n: number): Trial => ({ id: `full-${n}`, name: `${n} people drawn in full`, make: () => squads(parts, n > 500 ? 1000 : 500, NOON), zoom: 'close', count: n, full: n });
/** A town with 60 houses, at midnight. */
function houses(): Scene {
  const s = bigWorld(parts, DEEP_NIGHT); const { world: w, land, spot } = s; const own = Object.values(w.things).filter((x) => x.kind === 'homes/house' && x.land === land && apart2(x.at, spot) < 200); const at = own.map((x) => x.at); const l: Effect[] = [];
  const town = Object.values(w.towns).find((t) => t.land === land && t.at === spot)!.id;
  for (let r = 3; r < 26 && at.length < 60; r++) for (let c = 0; c < WIDE * HIGH && at.length < 60; c++) if (Math.floor(Math.sqrt(apart2(c, spot))) === r && openAt(w, land, c) === 100 && at.every((x) => apart2(x, c) >= 9)) { at.push(c); l.push({ do: 'thing', kind: 'homes/house', land, at: c, more: { town, beds: 3, light: { r: 3, to: -1 } } }); }
  apply(w, 'homes', l, s.bag); return s;
}
export const TRIALS: readonly Trial[] = [
  { id: 'town', name: 'A town of 100 in a world of 5,000', make: () => bigWorld(parts, NOON), zoom: 'near' },
  { id: 'wide', name: 'The whole valley, five towns', make: () => bigWorld(parts, NOON), zoom: 'wide' },
  { id: 'hours', name: 'A day of the 5,000, an hour a second', make: () => bigWorld(parts, NOON), zoom: 'near', pace: 600 },
  { id: 'squads-500-day', name: '500 in squads, two sides, by day', make: () => squads(parts, 500, NOON), zoom: 'close', must: 30 },
  { id: 'squads-500-night', name: '500 in squads, two sides, in deep night', make: () => squads(parts, 500, DEEP_NIGHT), zoom: 'close', must: 30 },
  { id: 'squads-500-night-far', name: 'The same 500 at night, all of them on the screen', make: () => squads(parts, 500, DEEP_NIGHT), zoom: 'middle', must: 30 },
  { id: 'work-100-day', name: '100 at their own work, by day', make: () => ownWork(parts, 100, NOON), zoom: 'close', must: 30 },
  { id: 'work-100-night', name: '100 at their own work, in deep night, with torches', make: () => ownWork(parts, 100, DEEP_NIGHT), zoom: 'close', must: 30 },
  { id: 'work-500-day', name: '500 at their own work, by day', make: () => ownWork(parts, 500, NOON), zoom: 'close' },
  { id: 'work-500-night', name: '500 at their own work, in deep night, with torches', make: () => ownWork(parts, 500, DEEP_NIGHT), zoom: 'close' },
  { id: 'meet-1000-day', name: '1,000 in forty squads that meet, by day', make: () => squads(parts, 1000, NOON), zoom: 'close' },
  { id: 'meet-1000-night', name: '1,000 in forty squads that meet, in deep night', make: () => squads(parts, 1000, DEEP_NIGHT), zoom: 'close' },
  full(100), full(200), full(300), full(500), full(700),
  { id: 'lamps-old', name: '60 houses at night, the homepage’s lamplight', make: houses, zoom: 'close', old: true },
  { id: 'lamps-new', name: '60 houses at night, the light of the game', make: houses, zoom: 'close' },
];

export interface Result { id: string; name: string; must?: number; seconds: number; fps: number; middle: number; worst: number; bad: number; rules: number; people: number; land: number; light: number; seen: number; lights: number; ready: number } // milliseconds; `bad`: one frame in twenty is slower than this; `seen`: people on the screen
const mid = (l: number[], k = 0.5): number => { const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * k))] ?? 0; };
const mean = (l: number[]): number => l.reduce((a, b) => a + b, 0) / (l.length || 1);
const maps = new Map<string, GenesisMap>();

/** One scene from beginning to end. `stop` ends it early; `honest` waits for every pixel, which is slower and splits the time rightly. */
export async function trial(el: HTMLCanvasElement, t: Trial, seconds: number, o: { stop?: () => boolean; honest?: boolean; tell?: (s: string) => void; steps?: Partial<Steps> } = {}): Promise<Result> {
  o.tell?.('Making the scene'); await new Promise((r) => setTimeout(r, 30)); const began = performance.now(); const s = t.make(); const { world: w, land } = s; let map = maps.get(land); if (!map) { map = wildMap(generateMap(landSeed(BIG_SEED, land)), w.lands[land].survey); maps.set(land, map); }
  const how = { ...STEPS, ...o.steps }; const stage = canvasStage(el, how); stage.honest = !!o.honest; stage.oldNight = !!t.old; const framer = makeFramer(how); const dpr = Math.min(SHARP_MOST, window.devicePixelRatio || 1); const c = map.content;
  const box = { x0: c.u0 * 16, y0: c.v0 * 8, x1: c.u1 * 16, y1: c.v1 * 8 }; const lens: Lens = { vw: el.clientWidth || window.innerWidth, vh: el.clientHeight || window.innerHeight, dpr, fit: box, edge: { x0: map.bounds.u0 * 16, y0: map.bounds.v0 * 8, x1: map.bounds.u1 * 16, y1: map.bounds.v1 * 8 } };
  const lad = ladder(lens); const walk = walkZoom(lens); const under = lad.filter((z) => z < walk - 1e-3); const zoom = t.zoom === 'near' ? walk : t.zoom === 'close' ? under[under.length - 1] : t.zoom === 'wide' ? lad[0] : lad.find((z) => z >= 0.5) ?? lad[0];
  const cam: Cam = { zoom, cx: 0, cy: 0 }; const [x, y] = cellPx(s.spot); centre(lens, cam, x, y); clampCam(lens, cam); stage.size(lens.vw, lens.vh, dpr); stage.land(land, map, w.lands[land].felled, 'summer');
  const only = t.count ? new Set([...s.crowd].sort((a, b) => apart2(placeOf(w, w.people[a]), s.spot) - apart2(placeOf(w, w.people[b]), s.spot)).slice(0, t.count)) : undefined; const pace = t.pace ?? HZ; live(w, s.log, w.t + 1, s.parts, s.bag); const from = w.t;
  const gaps: number[] = [], rules: number[] = [], people: number[] = [], ground: number[] = [], light: number[] = [], seen: number[] = [], lights: number[] = []; let started = 0; let last = 0; let owed = 0; let ready = 0;
  return new Promise((resolve) => {
    const end = (): void => { stage.close(); const sec = (last - started) / 1000; resolve({ id: t.id, name: t.name, must: t.must, seconds: Math.round(sec), fps: gaps.length / (sec || 1), middle: mid(gaps), worst: Math.max(0, ...gaps), bad: mid(gaps, 0.95), rules: mean(rules), people: mean(people), land: mean(ground), light: mean(light), seen: Math.round(mean(seen)), lights: Math.round(mean(lights)), ready }); };
    const step = (now: number): void => {
      if (o.stop?.()) { end(); return; } const dt = last ? (now - last) / 1000 : 0; const t0 = performance.now(); let lived = 0;
      if (started) { owed += Math.min(0.25, dt) * pace; const n = Math.min(Math.floor(owed), Math.ceil(pace / 6)); owed = Math.min(owed - n, pace); if (n) live(w, s.log, w.t + n, s.parts, s.bag); lived = n; }
      const t1 = performance.now(); const v = framer.look({ w, land, map: map!, lens, cam, me: null, picked: null, ahead: Math.min(1, owed), dt: Math.min(0.1, dt), clock: now / 1000, dots: false, goal: null, full: t.full, only }); const looked = performance.now() - t1; const f = framer.frame(v, cam); stage.show(f); void lived;
      if (!started && stage.ready()) { ready = now - began; started = now; last = now; o.tell?.(''); requestAnimationFrame(step); return; }
      if (started) { gaps.push(now - last); rules.push(t1 - t0); people.push(looked + framer.spent.people); ground.push(stage.spent.land + stage.spent.stretch); light.push(stage.spent.light); seen.push(v.shown.length); lights.push(f.lights.length); if (now - started > seconds * 1000) { last = now; end(); return; } }
      last = now; requestAnimationFrame(step);
    };
    void from; requestAnimationFrame(step);
  });
}
const n1 = (x: number): string => x.toFixed(1);
export const asText = (l: readonly Result[]): string => [
  `Speed ${window.innerWidth} x ${window.innerHeight}, ${window.devicePixelRatio} pixels to a point (${Math.min(SHARP_MOST, window.devicePixelRatio || 1)} drawn), ${navigator.hardwareConcurrency ?? '?'} cores, people in full up to ${FULL_PEOPLE}, steps ${JSON.stringify(STEPS)}`, navigator.userAgent, '',
  ...l.map((r) => `${r.name}\n  ${n1(r.fps)} frames a second${r.must ? (r.fps >= r.must ? `, holds ${r.must}` : `, TOO SLOW, has to hold ${r.must}`) : ''}; a frame ${n1(r.middle)} ms in the middle, ${n1(r.bad)} for the slowest twentieth, ${n1(r.worst)} at worst\n  work a frame: rules ${n1(r.rules)}, people ${n1(r.people)}, land and those in it ${n1(r.land)}, light ${n1(r.light)} ms; ${r.seen} people and ${r.lights} lights on the screen`),
].join('\n');

/** What was measured since the page was opened, for a report. */
export let measured = '';
export function Speed({ onClose, phone }: { onClose?: () => void; phone?: PhoneBridge }) {
  const el = useRef<HTMLCanvasElement>(null); const halt = useRef(false); const [on, setOn] = useState<string | null>(null); const [note, setNote] = useState(''); const [done, setDone] = useState<Record<string, Result>>({}); const [copied, setCopied] = useState(''); const latest = useRef(done); latest.current = done; if (Object.keys(done).length) measured = asText(TRIALS.filter((t) => done[t.id]).map((t) => done[t.id]));
  const list = TRIALS.filter((t) => done[t.id]).map((t) => done[t.id]);
  useEffect(() => { phone?.onHandover(() => ({ log: '', state: asText(TRIALS.filter((t) => latest.current[t.id]).map((t) => latest.current[t.id])) })); return () => { halt.current = true; }; }, [phone]);
  const run = async (l: readonly Trial[]): Promise<void> => { halt.current = false; for (const t of l) { if (halt.current) break; setOn(t.id); await new Promise((r) => setTimeout(r, 60)); const r = await trial(el.current!, t, 20, { stop: () => halt.current, tell: setNote }); if (!halt.current) setDone((d) => ({ ...d, [t.id]: r })); } setOn(null); setNote(''); };
  const copy = async (): Promise<void> => { const s = asText(list); try { await navigator.clipboard.writeText(s); setCopied('Copied'); } catch { const a = document.createElement('textarea'); a.value = s; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); setCopied(ok ? 'Copied' : 'Could not copy'); } setTimeout(() => setCopied(''), 2500); };
  const now = TRIALS.find((t) => t.id === on);
  useEffect(() => { // for a script that measures: only with ?check=1 in the address
    if (new URLSearchParams(window.location.search).get('check') !== '1') return;
    Object.assign(((window as { __genesis?: object }).__genesis ??= {}), { trial: async (id: string, seconds: number, honest = false, steps?: Partial<Steps>) => { setOn(id); await new Promise((r) => setTimeout(r, 60)); const r = await trial(el.current!, TRIALS.find((t) => t.id === id)!, seconds, { honest, steps }); setOn(null); return r; } });
  }, []);
  return (
    <div className="gs">
      <style>{CSS}</style>
      <canvas ref={el} className={on ? 'on' : ''} />
      {on ? (
        <div className="gs-run"><span><b>{now?.name}</b>{note || 'Twenty seconds'}</span><button onClick={() => { halt.current = true; }}>Stop</button></div>
      ) : (
        <div className="gs-list">
          <header><h1>Speed</h1>{onClose && <button onClick={onClose}>Back</button>}</header>
          <p>Made-up scenes, twenty seconds each. Best with nothing else open. All of them take about seven minutes.</p>
          <div className="gs-top"><button className="main" onClick={() => void run(TRIALS)}>Run all</button><button disabled={!list.length} onClick={() => void copy()}>{copied || 'Copy results'}</button></div>
          <ul>{TRIALS.map((t) => { const r = done[t.id]; return (
            <li key={t.id}><button onClick={() => void run([t])}><span><b>{t.name}</b>{r ? <i>{n1(r.middle)} ms in the middle, {n1(r.worst)} at worst · rules {n1(r.rules)}, people {n1(r.people)}, land {n1(r.land)}, light {n1(r.light)}</i> : t.must ? <i>has to hold {t.must} frames a second</i> : <i>written down only</i>}</span>{r ? <em className={t.must ? (r.fps >= t.must ? 'ok' : 'slow') : ''}>{Math.round(r.fps)}<small>{t.must ? (r.fps >= t.must ? 'holds' : 'too slow') : 'a second'}</small></em> : <em>Run</em>}</button></li>
          ); })}</ul>
        </div>
      )}
    </div>
  );
}
const CSS = `
.gs { position: fixed; inset: 0; background: #3f7f66; color: #413a55; font: 16px/1.4 system-ui, -apple-system, 'Segoe UI', sans-serif; overflow: hidden; z-index: 20; }
.gs canvas { position: absolute; inset: 0; width: 100%; height: 100%; visibility: hidden; } .gs canvas.on { visibility: visible; }
.gs button { font: inherit; color: inherit; cursor: pointer; min-height: 48px; border: 0; border-radius: 12px; background: #efe6d6; padding: 0 16px; }
.gs button:focus-visible { outline: 3px solid #f0c75e; outline-offset: 2px; } .gs button:disabled { opacity: .5; cursor: default; } .gs button.main { background: #1f7a5e; color: #fff; font-weight: 650; }
.gs-run { position: absolute; left: max(12px, env(safe-area-inset-left)); right: max(12px, env(safe-area-inset-right)); top: max(12px, env(safe-area-inset-top)); display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 8px 8px 8px 16px; border-radius: 14px; background: rgba(253,248,239,.94); max-width: 560px; }
.gs-run b { display: block; }
.gs-list { position: absolute; inset: 0; overflow: auto; padding: max(16px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right)) max(24px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left)); background: #fdf8ef; }
.gs-list > * { max-width: 640px; margin-left: auto; margin-right: auto; } .gs-list header { display: flex; justify-content: space-between; align-items: center; } .gs-list h1 { font-size: 24px; margin: 0; } .gs-list p { margin: 8px auto 12px; color: #5f5872; }
.gs-top { display: flex; gap: 10px; margin-bottom: 12px; } .gs-top button { flex: 1; }
.gs-list ul { list-style: none; padding: 0; margin: 0 auto; } .gs-list li { margin: 0 0 8px; } .gs-list li button { width: 100%; display: flex; justify-content: space-between; align-items: center; gap: 12px; text-align: left; padding: 10px 16px; background: #f4ecdf; }
.gs-list li b { display: block; font-weight: 600; } .gs-list li i { font-style: normal; font-size: 14px; color: #5f5872; } .gs-list li em { font-style: normal; font-weight: 700; font-size: 20px; text-align: right; white-space: nowrap; } .gs-list li em small { display: block; font-size: 13px; font-weight: 500; } .gs-list em.ok { color: #1f7a5e; } .gs-list em.slow { color: #b3372f; }
`;
