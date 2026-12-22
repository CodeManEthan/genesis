// Run the real app in an emulator that is already up, against a server on this
// machine that sometimes lies, and look at what it does.
//
// Usage: node phone/trial/run.mjs <trial.apk> <release-signed-with-a-throwaway-key.apk> <folder for pictures> [game.html]
// game.html: the page of node scripts/game/one-page.mjs. It is tried last, in the app itself: that it reports itself started and its save comes back.
// Needs adb. It installs, removes and clears com.codemanethan.genesis on the one device it finds.

import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildPhone } from '../../scripts/phone-build.mjs';
import { good, hung, silent } from './pages.mjs';

const [trial, release, pictures, game] = process.argv.slice(2);
mkdirSync(pictures, { recursive: true });
const APP = 'com.codemanethan.genesis';
const work = mkdtempSync(join(tmpdir(), 'trial-'));

const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 1 << 26, timeout: 120_000 });
const sh = (c) => adb('shell', c);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const picture = (name) => writeFileSync(join(pictures, `${name}.png`), execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1 << 26 }));

/* the server */
let up = {};
const asked = [];
const server = createServer((q, r) => {
  asked.push(q.url);
  const b = up[q.url.slice(1)];
  r.writeHead(b ? 200 : 404, { 'content-length': b?.length ?? 0 });
  r.end(b);
});
const listen = () => new Promise((ok) => server.listen(8099, '127.0.0.1', ok));
function publish(version, page, spoil) {
  const out = join(work, `v${version}`);
  mkdirSync(out);
  writeFileSync(join(out, 'page.html'), page);
  const e = buildPhone({ page: join(out, 'page.html'), version, news: `News of ${version}.`, out, date: '2026-01-02' });
  let bytes = readFileSync(join(out, e.file));
  if (spoil) bytes = spoil(bytes);
  up = { 'latest.json': readFileSync(join(out, 'latest.json')), [e.file]: bytes };
}

/* the phone */
let read = 0;
const said = () => adb('logcat', '-d', '-v', 'raw', '-s', 'genesis:I').split('\n').filter((l) => l && !l.startsWith('---'));
const mark = () => { read = said().length; };
async function hear(what, seconds = 40) {
  for (let i = 0; i < seconds * 2; i++) {
    if (said().slice(read).some((l) => l.includes(what))) return;
    await sleep(500);
  }
  throw new Error(`never heard "${what}". Heard: ${said().slice(read).join(' | ')}`);
}
function screen() {
  try {
    sh('uiautomator dump /sdcard/ui.xml >/dev/null 2>&1');
    const x = sh('cat /sdcard/ui.xml');
    return [...x.matchAll(/<node [^>]*>/g)].map(([n]) => {
      const a = (k) => (n.match(new RegExp(` ${k}="([^"]*)"`))?.[1] ?? '').replaceAll('&#10;', '\n').replaceAll('&apos;', "'").replaceAll('&quot;', '"').replaceAll('&amp;', '&');
      const [l, t, r, b] = a('bounds').match(/\d+/g).map(Number);
      return { text: a('text') || a('content-desc'), x: (l + r) >> 1, y: (t + b) >> 1, box: [l, t, r, b], kind: a('class') };
    });
  } catch {
    return [];
  }
}
async function find(text, seconds = 30) {
  let last = [];
  for (const end = Date.now() + seconds * 1000; Date.now() < end; await sleep(400)) {
    last = screen();
    const n = last.find((e) => e.text.toLowerCase() === text.toLowerCase()) ?? last.find((e) => e.text.toLowerCase().includes(text.toLowerCase()));
    if (n) return n;
  }
  throw new Error(`"${text}" is not on the screen. There: ${last.map((e) => e.text).filter(Boolean).join(' | ')}`);
}
const tapAt = (x, y) => sh(`input tap ${x} ${y}`);
async function tap(text) { const n = await find(text); tapAt(n.x, n.y); await sleep(700); }
async function menu(item) {
  await tap('Menu');
  for (let i = 0; i < 4; i++) {
    const n = screen().find((e) => e.text.toLowerCase().startsWith(item.toLowerCase()));
    if (n && n.box[3] - n.box[1] > 60) { tapAt(n.x, n.y); await sleep(700); return; }
    sh('input swipe 500 1700 500 1100 300');
    await sleep(600);
  }
  throw new Error(`the menu has no "${item}": ${screen().map((e) => e.text).filter(Boolean).join(' | ')}`);
}
const open = () => { mark(); sh(`am start -W -n ${APP}/.MainActivity >/dev/null`); };
async function reopen() { sh('input keyevent KEYCODE_HOME'); await sleep(1200); sh(`am force-stop ${APP}`); await sleep(500); open(); }
const front = () => sh('dumpsys activity activities').match(/topResumedActivity=.*/)?.[0] ?? '';
const must = (yes, why) => { if (!yes) throw new Error(why); };

/* the trial */
const results = [];
async function step(name, f) {
  const t = Date.now();
  try {
    await f();
    results.push(`ok      ${name}`);
  } catch (e) {
    results.push(`FAILED  ${name}: ${String(e.message).slice(0, 600)}`);
    try { picture(`failed-${results.length}`); } catch { /* no picture then */ }
  }
  console.log(results.at(-1), `(${((Date.now() - t) / 1000).toFixed(0)} s)`);
}

adb('logcat', '-c');
sh('settings put system accelerometer_rotation 0; settings put system user_rotation 0; settings put global window_animation_scale 0');
sh('svc wifi disable; svc data disable; cmd connectivity airplane-mode enable');
try { adb('uninstall', APP); } catch { /* was not there */ }

await step('the release app opens with no network, the first time', async () => {
  adb('install', release);
  await sleep(1500);
  open();
  await hear('started version 1', 90);
  await hear('NoAnswer');
  await sleep(4000);
  picture('1-first-opening-no-network');
});
await step('the phone says once how to leave a full screen, and then no more', async () => {
  await tap('Got it');
  sh('settings put secure immersive_mode_confirmations confirmed');
  await sleep(1000);
  picture('1-first-opening-no-network');
});
await step('sideways, without starting the game again', async () => {
  mark();
  sh('settings put system user_rotation 1');
  await sleep(4000);
  picture('2-sideways');
  sh('settings put system user_rotation 0');
  await sleep(2000);
  must(!said().slice(read).some((l) => l.includes('opened')), 'turning the phone opened the game again');
});
await step('beside a camera hole', async () => {
  sh('cmd overlay enable-exclusive --category com.android.internal.display.cutout.emulation.hole');
  await sleep(5000);
  picture('3-camera-hole');
  sh('settings put system user_rotation 1');
  await sleep(4000);
  picture('4-camera-hole-sideways');
  sh('settings put system user_rotation 0; cmd overlay disable com.android.internal.display.cutout.emulation.hole');
  await sleep(3000);
});
await step('only one permission', async () => {
  const p = sh(`dumpsys package ${APP}`).match(/requested permissions:\n((?: {6}\S+\n)*)/)?.[1].trim();
  must(p === 'android.permission.INTERNET', `asks for: ${p}`);
});

adb('uninstall', APP);
adb('install', trial);
adb('reverse', 'tcp:8099', 'tcp:8099');
await step('nobody answers: version 1 plays', async () => { open(); await hear('started version 1', 90); });

await listen();
await step('version 2 comes in and takes over, or is offered', async () => {
  publish(2, good(2));
  await reopen();
  await hear('looked: Arrived', 60);
  await sleep(2500);
  if (said().slice(read).some((l) => l.includes('offered version 2'))) await tap('New version ready');
  await hear('started version 2', 60);
  await find('saved: nothing');
});
await step('the page can reach nothing', async () => { await find('net: all shut'); picture('5-trial-page'); });
await step('a save is made', async () => { await tap('MAKE SAVE'); await find('saved: made in 2 by 2'); await find('own: made in 2'); });
await step('back does not close the game', async () => {
  for (let i = 0; i < 3; i++) { sh('input keyevent KEYCODE_BACK'); await sleep(400); }
  must(front().includes(APP), front());
  await hear('The game stays open');
});
await step('nothing is drawn while hidden, and the same game is there after', async () => {
  mark();
  sh('input keyevent KEYCODE_HOME');
  await sleep(6000);
  open();
  await find('rest: still while hidden');
  must(!said().slice(read).some((l) => l.includes('opened')), 'it was opened again');
});
await step('once touched, a new version waits to be asked for', async () => {
  publish(3, good(3));
  const send = up['latest.json'];
  delete up['latest.json'];
  await reopen();
  await hear('started version 2', 60);
  await find('Trial 2');
  tapAt(500, 1500);
  up['latest.json'] = send;
  await menu('Check now');
  await hear('offered version 3');
  sh('input keyevent KEYCODE_BACK');
  await find('Trial 2');
  picture('6-new-version-ready');
  await tap('New version ready');
  await hear('started version 3', 60);
});
await step('the save made before the update is there after it', async () => { await find('Trial 3'); await find('saved: made in 2 by 2'); await find('own: made in 2'); });
await step('an update that never starts gives way to the last good one', async () => {
  publish(4, silent(4));
  await reopen();
  await hear('looked: Arrived', 60);
  await sleep(2000);
  if (!said().slice(read).some((l) => l.includes('opened version 4'))) await reopen();
  await hear('opened version 4');
  await hear('Version 4 did not start, so version 3 is back.', 60);
  picture('7-fell-back');
  await hear('started version 3', 60);
  await find('saved: made in 2 by 2');
});
await step('an update that hangs the page gives way too', async () => {
  publish(5, hung(5));
  await reopen();
  await hear('looked: Arrived', 60);
  await sleep(2000);
  if (!said().slice(read).some((l) => l.includes('opened version 5'))) await reopen();
  await hear('Version 5 did not start, so version 3 is back.', 70);
  await hear('started version 3', 60);
  await find('saved: made in 2 by 2');
});
await step('neither comes back at the next opening', async () => {
  await reopen();
  await hear('started version 3', 60);
  await hear('Dropped(version=5)');
});
await step('a file with the wrong bytes is left alone', async () => {
  publish(6, good(6), (b) => { const c = Buffer.from(b); c[200] ^= 1; return c; });
  await reopen();
  await hear('looked: Bad', 60);
  await hear('started version 3', 60);
});
await step('going back, and staying there', async () => {
  await menu('Go back to version 2');
  await hear('started version 2', 60);
  await find('saved: made in 2 by 2');
  publish(7, good(7));
  await reopen();
  await hear('looked: Arrived', 60);
  await hear('started version 2', 60);
  await sleep(2000);
  must(!said().slice(read).some((l) => l.includes('opened version 7')), 'it did not stay');
  await tap('Menu');
  await sleep(800);
  picture('8-menu');
  await tap('Use version 7');
  await hear('started version 7', 60);
});
await step('a report is kept, with nobody to give it to', async () => {
  await menu("Say what's wrong");
  await find('Kept with it');
  sh('input text The%sbridge%sis%sgone');
  await sleep(1000);
  picture('9-report');
  await tap('Keep it');
  await hear('kept a report');
  await sleep(1000);
  await tap('Menu');
  await find('1 report is waiting');
  sh('input keyevent KEYCODE_BACK');
});
await step('sharing hands it to an app that is chosen then', async () => {
  await menu('Waiting reports');
  await tap('Share');
  await sleep(3000);
  picture('10-share');
  must(/chooser|resolver/i.test(front()), front());
  sh('input keyevent KEYCODE_BACK');
  await sleep(1000);
  sh('input keyevent KEYCODE_BACK');
});
await step('a folder is picked once, and the report goes there whole', async () => {
  sh('mkdir -p /sdcard/Documents/Reports');
  await menu('Pick a folder');
  await sleep(3000);
  picture('11-picker');
  if (!screen().some((e) => /use this folder/i.test(e.text)) || !screen().some((e) => e.text === 'Reports')) {
    if (screen().some((e) => e.text === 'Documents')) await tap('Documents');
  }
  await tap('Reports');
  await sleep(1500);
  await tap('Use this folder');
  await tap('Allow');
  await hear('copied 1 reports, 0 left', 40);
  const files = sh('cd /sdcard/Documents/Reports && ls */*').trim().split('\n').map((f) => f.split('/')[1]).sort().join(' ');
  must(files === 'about.json console.txt game-log.txt game-state.txt picture.png words.txt', files);
  const got = sh('cd /sdcard/Documents/Reports && cat */words.txt */game-log.txt */about.json');
  must(got.includes('The bridge is gone') && got.includes('log of 7') && got.includes('"game":7'), got);
  adb('pull', `/sdcard/Documents/Reports/${sh('ls /sdcard/Documents/Reports').trim()}/picture.png`, join(pictures, '12-the-picture-in-the-report.png'));
});
await step('a second report goes there by itself after the phone was restarted in between', async () => {
  await reopen();
  await hear('started version 7', 60);
  await menu("Say what's wrong");
  await find('Kept with it');
  await tap('Keep it');
  await hear('copied 1 reports, 0 left', 40);
  must(sh('ls /sdcard/Documents/Reports').trim().split('\n').length === 2, 'not two folders');
});
await step('being ended from outside, again and again, is not held against the version', async () => {
  for (let i = 0; i < 4; i++) {
    sh(`am force-stop ${APP}`);
    await sleep(500);
    open();
    await hear('started version 7', 40);
  }
});
await step('a newer app put over this one keeps the save and the versions', async () => {
  adb('install', '-r', trial);
  open();
  await hear('started version 7', 60);
  await find('saved: made in 2 by 2');
  await find('own: made in 2');
});
if (game) await step('the game itself starts in the app, and its save comes back', async () => {
  publish(8, readFileSync(game, 'utf8'));
  await reopen();
  await hear('looked: Arrived', 60);
  await sleep(2500);
  if (said().slice(read).some((l) => l.includes('offered version 8'))) await tap('New version ready');
  await hear('started version 8', 60);
  await tap('Charismatic');
  const who = await find('Who to walk with');
  const one = screen().filter((e) => e.text && e.y > who.box[3] && e.x < 540).sort((a, b) => a.y - b.y)[0];
  tapAt(one.x, one.y);
  await find('Day 1');
  await sleep(8000);
  picture('13-the-game');
  await reopen();
  await hear('started version 8', 60);
  await find('Day 1');
  must(!screen().some((e) => e.text === 'Who to walk with'), 'it began again');
  picture('14-the-game-opened-again');
});
await step('the server was asked for nothing but updates', async () => {
  const odd = asked.filter((u) => !/^\/(latest\.json|genesis-\d\.html)$/.test(u));
  must(odd.length === 0, odd.join(' '));
});

server.closeAllConnections();
server.close();
const bad = results.filter((r) => !r.startsWith('ok')).length;
writeFileSync(join(pictures, 'results.txt'), `${results.join('\n')}\n`);
writeFileSync(join(pictures, 'said.txt'), `${said().join('\n')}\n`);
console.log(`${results.length - bad} of ${results.length} went well`);
if (bad) process.exitCode = 1;
