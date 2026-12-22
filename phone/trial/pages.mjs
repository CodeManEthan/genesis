// Small game pages for trying the app: one that behaves, one that never says it started, one that hangs.

import { bridgeScript } from '../../scripts/phone-build.mjs';

const page = (version, script) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<style>body{background:#8ed09f;font:20px sans-serif;margin:16px}button{font-size:24px;padding:16px}</style></head>
<body><h1>Trial ${version}</h1><p id="saved">saved: ?</p><p id="own">own: ?</p><p id="net">net: ?</p><p id="rest">rest: ?</p>
<button id="save">MAKE SAVE</button><script>${script}</script></body></html>`;

export const good = (version) => page(version, `(async () => {
${bridgeScript()}
const phone = connectPhone();
const put = (id, t) => { document.getElementById(id).textContent = id + ': ' + t; };
const show = async () => {
  const s = await phone.load('valley');
  put('saved', s ? s.text + ' by ' + s.gameVersion : 'nothing');
  put('own', localStorage.getItem('valley') ?? 'nothing');
};
phone.onHandover(() => ({ log: 'log of ${version}', state: 'state of ${version}' }));
phone.onLeaving(async () => { await phone.save('left', 'by ${version}'); });
document.getElementById('save').onclick = async () => {
  await phone.save('valley', 'made in ${version}');
  localStorage.setItem('valley', 'made in ${version}');
  await show();
};
let frames = 0, before = 0;
const draw = () => { frames++; requestAnimationFrame(draw); };
draw();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) before = frames;
  else put('rest', frames - before < 5 ? 'still while hidden' : 'drew ' + (frames - before) + ' while hidden');
});
await show();
phone.started();
// Every way out that a page has. None may work, and the server on the other end must hear of none.
const leak = 'http://127.0.0.1:8099/leak-';
const tried = [];
const out = async (name, f) => { try { await f(); tried.push(name + ' GOT OUT'); } catch { tried.push(name); } };
await out('fetch', () => fetch(leak + 'fetch', { mode: 'no-cors' }));
await out('far', () => fetch('https://raw.githubusercontent.com/', { mode: 'no-cors' }));
await out('own', () => fetch('/other.html').then((r) => { if (!r.ok) throw 0; }));
await out('image', () => new Promise((ok, no) => { const i = new Image(); i.onload = ok; i.onerror = no; i.src = leak + 'image'; }));
await out('socket', () => new Promise((ok, no) => { const s = new WebSocket('ws://127.0.0.1:8099/leak-socket'); s.onopen = ok; s.onerror = no; }));
await out('call', () => new RTCPeerConnection());
await out('frame call', () => { const f = document.createElement('iframe'); document.body.append(f); return new f.contentWindow.RTCPeerConnection(); });
await out('worker', () => navigator.serviceWorker.register('/index.html'));
navigator.sendBeacon?.(leak + 'beacon');
const f = document.createElement('iframe'); f.src = leak + 'frame'; document.body.append(f);
const l = document.createElement('link'); l.rel = 'prefetch'; l.href = leak + 'link'; document.head.append(l);
window.open(leak + 'window');
setTimeout(() => { location.href = leak + 'going'; }, 300);
setTimeout(() => put('net', tried.some((t) => t.includes('GOT')) ? tried.join(', ') : 'all shut'), 1500);
})();`);

export const silent = (version) => page(version, "document.getElementById('net').textContent = 'says nothing';");
export const hung = (version) => page(version, 'for (;;) {}');
