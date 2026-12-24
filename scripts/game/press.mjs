// How a check finds a button on the page: by what it does and not by its words, which may change. Every check that presses buttons takes it from here.
//   'hands/lift wood'   what it does, and with what: `data-do` or the line it says (`data-line`), and `data-what`; 'homes/lie' is also 'homes/lie-fire'
//   'homes/mark shelter'   which of the marks on the page behind Make: `data-makes`
//   'homes/lie|hands/rest'   one of these, the first one there is
//   'more', 'make', 'here', 'stop', 'flip', 'and-more'   the buttons of the page itself
//   'Close', 'Be Ada'   anything else is its words or its label
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Before the page is opened: `__is(button, 'hands/fell')` and `__find(which, ready)` can be asked in it. */
export const meant = (p) => p.evaluateOnNewDocument(() => {
  const one = (e, t) => {
    const { do: does, line = '', what = '', makes = '' } = e.dataset; if (!/^[a-z]+(-[a-z]+)*(\/[a-z-]+( [a-z]+)?)?$/.test(t)) return `${e.innerText} ${e.getAttribute('aria-label') ?? ''}`.includes(t);
    const [k, g] = t.split(' '); return (does === k || line === k || line.startsWith(`${k}-`)) && (!g || what === g || makes === g);
  };
  window.__is = (e, t) => !!e && t.split('|').some((x) => one(e, x));
  /** Where a finger gets at it: the middle, its height, and whether it is gray. `ready`: only one that is not. */
  window.__find = (t, ready = false) => {
    for (const x of t.split('|')) for (const e of [...document.querySelectorAll('.gw button')].sort((a, b) => ('hurts' in a.dataset) - ('hurts' in b.dataset))) { // of two that do the same, the one that costs no health
      if (!one(e, x) || (ready && e.getAttribute('aria-disabled') === 'true')) continue; let r = e.getBoundingClientRect(); const got = () => r.width > 0 && e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      if (r.width && !got()) { e.scrollIntoView({ block: 'center' }); r = e.getBoundingClientRect(); } if (got()) return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height, no: e.getAttribute('aria-disabled') === 'true', key: e.dataset.key ?? null, young: 'young' in e.dataset };
    }
    return null;
  };
});
/** The same from outside the page. One that has just taken its place does nothing yet: a moment is waited for it, as a hand would. */
export async function find(p, t, ready = false) { let at = null; for (let i = 0; i < 20; i++) { at = await p.evaluate((t, ready) => __find(t, ready), t, ready); if (!at?.young) break; await sleep(90); } return at; }
const push = async (p, at, keys) => { if (keys) await p.keyboard.press(at.key); else await p.touchscreen.tap(at.x, at.y); };

/** When a button is not to be seen it may be behind More or behind Make: opens the one where it is. False, and nothing left open, when it is in neither. */
export async function bring(p, t, keys = false) {
  for (const door of ['more', 'make']) {
    const at = await find(p, door, true); if (!at) continue; await push(p, at, keys); await sleep(280); if (await find(p, t)) return true;
    if (keys) await p.keyboard.press('Escape'); else { const x = await find(p, 'Close'); if (x) await p.touchscreen.tap(x.x, x.y); } await sleep(220);
  }
  return false;
}
/** What was picked behind Make for a spot is set down where it is shown first. False when it cannot go there: then it is left again. */
export async function settle(p, keys = false) {
  if (!await p.$('.gw-put')) return true; await sleep(420); for (let i = 0; i < 6; i++) { const at = await find(p, 'here', true); if (at) { if (keys) await p.keyboard.press('KeyE'); else await p.touchscreen.tap(at.x, at.y); await sleep(200); return true; } await sleep(120); }
  if (keys) await p.keyboard.press('Escape'); else { const x = await find(p, 'unplace'); if (x) await p.touchscreen.tap(x.x, x.y); } await sleep(200); return false;
}
