// Hands for the plan of a town, as those in press.mjs are for the buttons: by one thumb at 390 x 844, by a mouse or by keys alone at 1280 x 800. Real touches, moves and presses; the world and the plan are read, never written to.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const WIDE = 80, HIGH = 92; export const LIFT = 60; // CSS pixels: a piece is so far over the finger

/** `by`: 'thumb', 'mouse' or 'keys'. */
export function makePlanner(p, by = 'thumb') {
  const thumb = by === 'thumb'; const lift = thumb ? LIFT : 0; const h = { p, by };
  const frame = () => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
  const key = async (k) => { await p.keyboard.press(k); };
  /** Until the view stands still. */
  h.still = () => p.evaluate(() => new Promise((ok) => { let was = ''; let same = 0; const t0 = performance.now(); const f = () => { const c = __genesis.engine.cam(); const now = `${c.cx.toFixed(2)},${c.cy.toFixed(2)},${c.zoom}`; same = now === was ? same + 1 : 0; was = now; if (same >= 4 || performance.now() - t0 > 3000) ok(); else requestAnimationFrame(f); }; f(); }));
  /** Where a cell is on the screen. */
  h.at = (cell) => p.evaluate((c) => { const m = __genesis.engine.cam(); return [(((c % 80) - 39.5) * 16 - m.cx) * m.zoom, ((Math.floor(c / 80) - 45.5) * 8 - m.cy) * m.zoom]; }, cell);
  /** Everything about the plan as it is now. */
  h.now = () => p.evaluate(() => { const q = __genesis.plan(); if (!q) return null; const e = document.querySelector('.bm'); return { picked: e.dataset.picked ?? null, tool: e.dataset.tool ?? null, held: q.held() && { ...q.held().d, stuck: q.held().stuck }, says: document.querySelector('.bm-tag')?.innerText ?? '', why: document.querySelector('.bm-tag')?.dataset.why ?? null, red: !!document.querySelector('.bm-tag.no'), takes: Object.fromEntries([...document.querySelectorAll('.bm-takes [data-good]')].map((x) => [x.dataset.good, [Number(x.dataset.n), Number(x.dataset.has)]])), text: document.querySelector('.bm-takes')?.innerText ?? '', put: q.shown().map(({ d, fit, first, held }) => ({ key: d.key, what: d.what, at: d.at, cells: d.cells && [...d.cells], no: fit?.no?.key ?? null, bad: fit?.bad, gates: fit?.gates ?? [], shut: fit?.shut, ends: fit?.ends, first, held })) }; });
  h.open = async () => { await p.waitForSelector('.gw-tools [data-do="build"]', { timeout: 20000 }); if (by === 'keys') await key('KeyB'); else await h.press('build', '.gw-tools'); await p.waitForSelector('.bm', { timeout: 5000 }); await sleep(120); await h.still(); };
  /** The middle of a button of the plan, seen and with nothing over it. */
  h.spot = async (does, within = '.bm') => { await p.evaluate((s) => document.querySelector(s)?.scrollIntoView({ inline: 'center', block: 'nearest' }), `${within} [data-do="${does}"]`); await frame(); return p.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); const x = r.x + r.width / 2, y = r.y + r.height / 2; return e.contains(document.elementFromPoint(x, y)) ? { x, y, w: r.width, h: r.height } : null; }, `${within} [data-do="${does}"]`); };
  h.press = async (does, within) => { const at = await h.spot(does, within); if (!at) throw new Error(`no button "${does}" to get at`); if (thumb) await p.touchscreen.tap(at.x, at.y); else await p.mouse.click(at.x, at.y); await frame(); };
  h.done = async () => { if (by === 'keys') await key('Escape'); else await h.press('plan-done'); await p.waitForFunction(() => !document.querySelector('.bm'), { timeout: 5000 }); await sleep(60); };

  /* ---- a finger, or the button of a mouse ---- */
  const put = async (x, y) => { if (thumb) { const f = await p.touchscreen.touchStart(x, y); return { move: (a, b) => f.move(a, b), end: () => f.end() }; } await p.mouse.move(x, y); await p.mouse.down(); return { move: (a, b) => p.mouse.move(a, b), end: () => p.mouse.up() }; };
  /** Where there is nothing but ground: between the words at the top and what lies at the bottom. */
  h.room = () => p.evaluate(() => { const a = document.querySelector('.bm-head').getBoundingClientRect(), b = document.querySelector('.bm-row').getBoundingClientRect(); return { x0: 44, x1: innerWidth - 44, y0: a.bottom + 50, y1: Math.min(b.top, document.querySelector('.bm-foot').firstElementChild.getBoundingClientRect().top) - 12 }; });
  /** The view drawn along by two fingers, or by the arrows with nothing picked, until these cells are in the clear part of it. */
  h.bring = async (cells) => {
    for (let i = 0; i < 24; i++) { const r = await h.room(); r.y1 -= lift; const l = []; for (const c of cells) l.push(await h.at(c)); const xs = l.map((a) => a[0]), ys = l.map((a) => a[1]); const off = (a, b, lo, hi) => (b - a > hi - lo ? 0 : a < lo ? lo - a : b > hi ? hi - b : 0); const dx = off(Math.min(...xs), Math.max(...xs), r.x0, r.x1), dy = off(Math.min(...ys), Math.max(...ys), r.y0, r.y1); if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return; const cut = (d) => Math.max(-140, Math.min(140, d + Math.sign(d) * 14));
      if (thumb) { const x = 195 - cut(dx) / 2, y = 400 - cut(dy) / 2; const a = await p.touchscreen.touchStart(x - 40, y), b = await p.touchscreen.touchStart(x + 40, y); for (let k = 1; k <= 5; k++) { await a.move(x - 40 + (cut(dx) * k) / 5, y + (cut(dy) * k) / 5); await b.move(x + 40 + (cut(dx) * k) / 5, y + (cut(dy) * k) / 5); } await a.end(); await b.end(); }
      else { await h.loose(); const f = await put(...await h.bare()); const [x, y] = f.from ?? h.from; await f.move(x + cut(dx) / 2, y + cut(dy) / 2); await f.move(x + cut(dx), y + cut(dy)); await f.end(); }
      await h.still(); }
    throw new Error('these cells never come into the picture');
  };
  /** Nothing is picked in the row. */
  h.loose = async () => { const { tool } = await h.now(); if (tool) await h.press(`plan-${tool}`); };
  /** A spot of the ground with nothing on it that could be picked. */
  h.bare = async () => { const r = await h.room(); const busy = await p.evaluate(() => { const m = __genesis.engine.cam(); const q = __genesis.plan(); const l = q.shown().flatMap(({ d }) => d.cells ?? [d.at]); return l.map((c) => [(((c % 80) - 39.5) * 16 - m.cx) * m.zoom, ((Math.floor(c / 80) - 45.5) * 8 - m.cy) * m.zoom]); }); for (let y = r.y1; y > r.y0; y -= 22) for (let x = r.x0; x < r.x1; x += 22) if (busy.every(([a, b]) => Math.abs(a - x) > 60 || (y < b - 90 || y > b + 40))) return (h.from = [x, y]); throw new Error('no bare ground in the picture'); };
  const along = async (f, from, to, steps = 6) => { for (let k = 1; k <= steps; k++) await f.move(from[0] + ((to[0] - from[0]) * k) / steps, from[1] + ((to[1] - from[1]) * k) / steps); };

  /** Pulled out of the row to a cell and let go there. `hold`: called while it is still in the hand. */
  h.place = async (what, cell, hold) => {
    if (by === 'keys') { await h.bykeys(what, cell); if (hold) await hold(); await key('KeyE'); await frame(); return h.last(); }
    await h.bring([cell]); const a = await h.spot(`plan-${what}`); if (!a) throw new Error(`no "${what}" in the row`); const to = await h.at(cell); const f = await put(a.x, a.y); await f.move(a.x, a.y - 14); await f.move(a.x, a.y - 60); await along(f, [a.x, a.y - 60], [to[0], to[1] + lift]); await frame(); if (hold) await hold([to[0], to[1] + lift]); await f.end(); await frame(); await h.still(); return h.last();
  };
  /** The last piece of the plan. */
  h.last = async () => (await h.now()).put.at(-1);
  h.bykeys = async (what, cell) => { await key(`Digit${['shelter', 'house', 'store', 'barrel', 'fire', 'sign', 'road', 'fence'].indexOf(what) + 1}`); await frame(); const { held } = await h.now(); await h.steps(held.at ?? held.cells?.at(-1) ?? held.stuck.at, cell); };
  h.steps = async (from, to) => { const du = (to % WIDE) - (from % WIDE), dv = Math.floor(to / WIDE) - Math.floor(from / WIDE); for (let i = 0; i < Math.abs(du); i++) await key(du > 0 ? 'ArrowRight' : 'ArrowLeft'); for (let i = 0; i < Math.abs(dv); i++) await key(dv > 0 ? 'ArrowDown' : 'ArrowUp'); await frame(); };
  /** A road or a fence over these cells: picked in the row, and drawn with one finger. */
  h.draw = async (what, cells, hold) => {
    if (by === 'keys') { await h.bykeys(what, cells[0]); await key('KeyE'); for (let i = 1; i < cells.length; i++) await h.steps(cells[i - 1], cells[i]); if (hold) await hold(); await key('KeyE'); await frame(); return h.last(); }
    await h.bring(cells); if ((await h.now()).tool !== what) await h.press(`plan-${what}`); const l = []; for (const c of cells) { const [x, y] = await h.at(c); l.push([x, y + lift]); } const f = await put(...l[0]); await frame(); for (let i = 1; i < l.length; i++) await along(f, l[i - 1], l[i], Math.max(1, Math.ceil(Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]) / 5))); await frame(); if (hold) await hold(l.at(-1)); await f.end(); await frame(); await h.still(); return h.last();
  };
  /** One that is drawn, pulled to another cell. */
  h.move = async (from, to, hold) => { await h.bring([from, to]); await h.loose(); const a = await h.at(from), b = await h.at(to); const f = await put(a[0], a[1] - 3); await along(f, [a[0], a[1] - 3], [b[0], b[1] + lift - (thumb ? 0 : 3)], 8); await frame(); if (hold) await hold(); await f.end(); await frame(); await h.still(); return h.last(); };
  /** What stands, is marked or is drawn on a cell. By keys: Tab, until it is picked. */
  h.pick = async (cell, id) => { if (by === 'keys') { for (let i = 0; i < 80; i++) { await key('Tab'); await frame(); if ((await h.now()).picked === String(id)) return; } throw new Error(`Tab never gets to ${id}`); } await h.bring([cell]); await h.loose(); const [x, y] = await h.at(cell); if (thumb) await p.touchscreen.tap(x, y - 2); else await p.mouse.click(x, y - 2); await frame(); await h.still(); };
  h.away = () => (by === 'keys' ? key('KeyQ').then(frame) : h.press('plan-away')); h.stay = () => (by === 'keys' ? key('KeyQ').then(frame) : h.press('plan-keep')); h.first = () => (by === 'keys' ? key('KeyF').then(frame) : h.press('plan-first')); h.arrow = (way) => (by === 'keys' ? key(`Arrow${way.replace(/^./, (c) => c.toUpperCase())}`).then(frame) : h.press(`plan-${way}`)); h.frame = frame;
  return h;
}
