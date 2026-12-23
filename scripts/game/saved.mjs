// A world made here, opened by the page as a save of its own: for the page parts of checks that need a town which has been lived in for a while.
import { G } from './play.mjs';

/** The texts of a save of this world, closed just now: nothing is lived through on opening it. */
export function saved(w, id = 'checked') {
  const { save, texts } = G.newSave(id, 'check', w); const head = JSON.stringify({ ...save, closedAt: Date.now() });
  return [['worlds', JSON.stringify([{ id, name: 'Alderford', when: Date.now() }])], ...texts.map(([k, t]) => [k, k === id ? head : t])];
}
/** Laid into the browser's own store and opened. */
export async function openSaved(page, url, w) {
  await page.goto(url);
  await page.evaluate((texts) => new Promise((done, no) => {
    const open = indexedDB.open('genesis', 1); open.onupgradeneeded = () => open.result.createObjectStore('saves'); open.onerror = no;
    open.onsuccess = () => { const t = open.result.transaction('saves', 'readwrite'); for (const [k, v] of texts) t.objectStore('saves').put({ text: v, gameVersion: 0, time: new Date().toISOString(), older: false, others: [] }, k); t.oncomplete = () => { open.result.close(); done(); }; };
  }), saved(w));
  await page.goto(`${url}?check=1`); await page.waitForFunction(() => !!window.__genesis?.steered?.() && __genesis.engine.cam().zoom >= 2, { timeout: 25_000 });
}
