// The picture painted anew where something changed (`steps.keep`) against the whole of it painted each time: every frame of every scene has to be the same to the pixel.
//   node scripts/game/keep.mjs [part of a scene's name] [--prove]     --prove: one pixel is spoilt in each scene, and each has to notice
// Still, walking, dragged, trees falling, houses and trees turning clear, the marks, the bar, the edges of the land; by day, at dusk and by night; at the phone's size and the desk's. Half a minute.
// It needs the puppeteer-core of site/ (npm install there) and Chromium: CHROME, or /usr/bin/google-chrome. No server, and nothing in dist/.
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../../', import.meta.url)); const site = createRequire(fileURLToPath(new URL('../../site/package.json', import.meta.url))); const chrome = process.env.CHROME ?? '/usr/bin/google-chrome';
let puppeteer; try { puppeteer = (await import(pathToFileURL(site.resolve('puppeteer-core')))).default; } catch { console.log('Not run: npm install in site/ first'); process.exit(1); }
if (!existsSync(chrome)) { console.log(`Not run: no Chromium at ${chrome}`); process.exit(1); }
const prove = process.argv.includes('--prove'); const word = process.argv.slice(2).find((a) => !a.startsWith('--'));
const ENTRY = `export * as core from './src/game/core.ts'; export * as cam from './src/camera.ts'; export { parts } from './src/game/parts/all.ts'; export { preview, mapOf } from './src/game/page/session.ts'; export { makeFramer, seasonOf } from './src/game/page/frame.ts'; export { canvasStage } from './src/game/page/stage-canvas.ts'; export { cellPx } from './src/game/page/ground.ts'; export { STEPS } from './src/game/page/settings.ts'; export * as big from './src/game/big.ts'; export { homestead } from './scripts/game/homestead.mjs';`;
const one = { name: 'one core', setup: (b) => b.onResolve({ filter: /dist\/game\/checks\.js$/ }, () => ({ path: `${root}src/game/checks.ts` })) }; // the lived-in place is laid out by the same code that is drawn
const js = (await build({ stdin: { contents: ENTRY, resolveDir: root, loader: 'ts' }, bundle: true, write: false, format: 'iife', globalName: 'G', platform: 'browser', target: 'es2022', jsx: 'automatic', legalComments: 'none', logLevel: 'error', plugins: [one], define: { 'process.env.NODE_ENV': '"production"' } })).outputFiles[0].text;

/** Runs in the page: one scene, drawn by both stages from the same frames. */
async function scene(name, size, prove) {
  const { core, cam: C, parts, STEPS, cellPx } = G; const HOUR = 600; const [vw, vh, dpr] = size; const crowd = name === 'crowd' ? G.big.squads(parts, 500, G.big.DEEP_NIGHT) : null; const w = crowd ? crowd.world : G.preview(5).w; const map = G.mapOf(w, 'l0_0'); const bag = crowd ? crowd.bag : { parts, refused: [], flow: {} }; const use = crowd ? crowd.parts : parts;
  if (!crowd && name !== 'whole valley') G.homestead(w, bag); // a new world has no house; the whole valley is looked at as it begins
  const c = map.content, b = map.bounds; const lens = { vw, vh, dpr, fit: { x0: c.u0 * 16, y0: c.v0 * 8, x1: c.u1 * 16, y1: c.v1 * 8 }, edge: { x0: b.u0 * 16, y0: b.v0 * 8, x1: b.u1 * 16, y1: b.v1 * 8 } }; const framer = G.makeFramer(STEPS);
  const stages = [true, false].map((keep) => { const el = document.createElement('canvas'); const s = G.canvasStage(el, { ...STEPS, keep }); s.size(vw, vh, dpr); return { el, s }; });
  const live = (n, log = []) => core.live(w, log, w.t + n, use, bag); const give = (k, d) => live(1, [{ t: w.t, by: 'u1', k, d }]); const people = () => core.peopleOf(w); const me = () => core.steered(w)[0] ?? null; const put = (p, at) => { p.u = core.uOf(at); p.v = core.vOf(at); p.plan = null; core.touched(w); };
  const cam = { zoom: C.walkZoom(lens), cx: 0, cy: 0 }; const hold = { ox: 0, oy: 0, lx: 0, ly: 0, held: false }; const look = (x, y) => { C.centre(lens, cam, x, y); C.clampCam(lens, cam); }; const home = w.lands.l0_0.survey.places.home; const house = Object.values(w.things).find((x) => x.beds && x.land === 'l0_0');
  if (!crowd) { w.t = 2 * HOUR; give('world/be', people()[1].id); } const S = w.lands.l0_0.survey; const near = (at) => S.trees.map(([id, t]) => [id, t, core.apart2(t, at)]).sort((x, y) => x[2] - y[2]);
  const o = { aim: null, work: null, goal: null, dots: false }; let follow = false; let step = () => {}; const cut = []; const spot = core.stand(w, 'l0_0', home + 80 * 12 + 6);
  const walks = () => { put(me(), spot); follow = true; step = (i) => { if (i % 14 === 0) give('world/walk', 1 + ((i / 14) * 3) % 16); live(1); o.aim = i % 20 < 10 ? near(core.placeOf(w, me()))[0][1] : null; }; };
  if (name === 'walk by day') walks();
  if (name === 'walk by night') { w.t = 16 * HOUR; walks(); const go = step; step = (i) => { go(i); o.work = (i % 40) / 40; }; people()[0].hand = me().hand = 'torch'; }
  if (name === 'still') { w.t = 16 * HOUR; put(me(), spot); look(...cellPx(home)); step = (i) => { if (i % 3 === 0) live(1); o.aim = i > 20 && i < 60 ? home : null; o.goal = i > 10 ? { land: 'l0_0', at: home + 80 * 6 } : null; o.work = i > 40 ? (i - 40) / 50 : null; }; }
  if (name === 'dragged over the edges') { look(-600, -360); step = (i) => { C.pan(lens, cam, i < 40 ? 23.4 : -31.7, i < 60 ? 17.3 : -25.1); }; }
  if (name === 'dusk') { w.t = 11 * HOUR - 60; look(500, 330); step = (i) => { live(6); if (i > 40) C.pan(lens, cam, -13, 9); }; }
  if (name === 'trees falling') { put(me(), near(spot)[0][1]); look(...cellPx(core.placeOf(w, me()))); step = (i) => { if (i % 9 === 4) cut.push(near(core.placeOf(w, me()))[cut.length][0]); if (i === 70) cut.splice(0, 4); if (i % 11 === 0) { put(me(), near(spot)[i % 7][1] - 80); w.t += 9; } live(1); }; }
  if (name === 'crowd') { cam.zoom = C.ladder(lens).find((z) => z >= 0.5); look(...cellPx(crowd.spot)); step = (i) => { live(2, crowd.log); if (i > 30) C.pan(lens, cam, 3.3, -2.2); }; }
  if (name === 'whole valley') { w.t = 11 * HOUR; Object.assign(cam, C.fitCam(lens)); o.dots = true; step = (i) => { live(8); if (i > 30) { o.dots = false; o.goal = { land: 'l0_0', at: home + 80 * 6 }; } if (i > 50) C.pan(lens, cam, 5, 3); }; }
  if (name === 'the house') { w.t = 16 * HOUR; put(me(), house.at - 160); put(people()[0], house.at - 160); look(...cellPx(house.at)); const bed = () => ({ from: 'hands', why: { key: 'hands/rest' }, gone: 0, start: core.placeOf(w, me()), steps: [{ do: 'sleep', at: house.id }] }); step = (i) => { if (i === 25) { put(me(), house.at + 240); w.t += 9; } if (i === 40) me().plan = bed(); if (i === 60) { me().plan = null; put(me(), house.at + 323); put(people()[0], house.at + 323); w.t += 9; } w.t += 1; }; }
  let bad = 0; let first = -1; let clear = 0; let drawn = 0; let clock = 3; const shots = new Set(); const FRAMES = 90; const cw = stages[0].el.width, ch = stages[0].el.height; const read = document.createElement('canvas'); read.width = cw; read.height = ch; const g = read.getContext('2d', { willReadFrequently: true });
  const pixels = (el) => { g.drawImage(el, 0, 0); return new Uint32Array(g.getImageData(0, 0, cw, ch).data.buffer); };
  for (let i = 0; i < FRAMES; i++) {
    const dt = i % 13 === 5 ? 0.12 : 1 / 30; clock += dt; step(i); const p = me(); const v = framer.look({ w, land: 'l0_0', map, lens, cam, me: p, picked: null, ahead: (i % 3) / 3, dt, clock, ...o });
    if (follow && p) { const [x, y] = framer.at(p); if (C.follow(lens, cam, hold, Math.round(x), Math.round(y), framer.facing(p), dt, false)) v.box = { x0: cam.cx, y0: cam.cy, x1: cam.cx + vw / cam.zoom, y1: cam.cy + vh / cam.zoom }; }
    const f = framer.frame(v, { ...cam }); for (const { s } of stages) { s.land('l0_0', map, [...cut], 'summer'); const cold = !s.ready(); do s.show(f); while (!s.ready()); if (cold) s.show(f); }
    if (prove && i === 50) { const q = stages[0].el.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.fillStyle = '#123456'; q.fillRect(40, 40, 1, 1); }
    const a = pixels(stages[0].el), z = pixels(stages[1].el); let n = 0; let h = 0; for (let k = 0; k < a.length; k++) { if (a[k] !== z[k]) n++; h = (Math.imul(h, 31) + a[k]) | 0; } shots.add(h); drawn++; if (n) { bad++; if (first < 0) first = i; } if (stages[0].s.clear()) clear++; if (stages[0].s.clear() !== stages[1].s.clear()) bad++;
  }
  for (const { s } of stages) s.close(); return { drawn, bad, first, clear, shots: shots.size };
}
const PHONE = [390, 844, 2], DESK = [1280, 800, 1]; const SCENES = [['walk by day', PHONE], ['walk by night', PHONE], ['still', PHONE], ['dragged over the edges', PHONE], ['dusk', DESK], ['trees falling', PHONE], ['crowd', PHONE], ['whole valley', PHONE], ['whole valley', DESK], ['the house', DESK]].filter(([n]) => !word || n.includes(word));
const t0 = Date.now(); let wrong = 0; let frames = 0; const left = [...SCENES]; const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox', '--no-first-run'] });
const hand = async () => {
  for (let s = left.shift(); s; s = left.shift()) {
    const page = await browser.newPage(); let error = ''; page.on('pageerror', (e) => { error = e.message; }); await page.setContent('<body></body>'); await page.addScriptTag({ content: js }); let r; try { r = await page.evaluate(scene, s[0], s[1], prove); } catch (e) { error ||= e.message.split('\n')[0]; } await page.close();
    const needs = /walk by|falling/.test(s[0]) && r && !r.clear; const ok = !error && r && !needs && r.shots > 1 && (prove ? r.bad > 0 : r.bad === 0); if (!ok) wrong++; frames += r?.drawn ?? 0;
    console.log(`${ok ? 'ok  ' : 'BAD '} ${s[0]}, ${s[1][0]} x ${s[1][1]}: ${error || `${r.drawn} frames, ${r.shots} different, ${r.bad} not the same${r.first >= 0 ? `, the first ${r.first}` : ''}; trees part clear in ${r.clear}${needs ? ', and there should be some' : ''}`}`);
  }
};
await Promise.all([hand(), hand()]); await browser.close(); console.log(`${frames} frames, ${wrong ? `${wrong} scenes are wrong` : prove ? 'every spoilt pixel was seen' : 'the same to the pixel'}, ${Math.round((Date.now() - t0) / 1000)} s`); process.exit(wrong ? 1 : 0);
