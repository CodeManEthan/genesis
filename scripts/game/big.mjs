// The made-up world of 5,000 and the crowds in one spot, against the limits of docs/game/foundation.md, section 9. It measures time, so it runs alone:
//   node scripts/game/big.mjs             nothing else should be running
//   node scripts/game/big.mjs crowd       those with this word in their name
import { G, middle, most, parts, share, strayed, tangled, unmet } from './lib.mjs';

const want = process.argv.slice(2); let ok = true; const HOUR = G.HOUR; const ms = (n) => (Number.isInteger(n) ? String(n) : n < 1 ? n.toFixed(2) : n < 10 ? n.toFixed(1) : String(Math.round(n)));
/** One line: each number with the limit it must stay under, or none when it is only written down. */
let lines = []; let slow = false; let broken = false;
const say = (name, rows, bad = '') => { const over = rows.filter(([, n, top]) => top !== undefined && n > top); if (over.length) slow = true; if (bad) broken = true; lines.push(`${over.length || bad ? 'FAILS' : 'ok   '} ${name}: ${rows.map(([what, n, top, unit = 'ms']) => `${what} ${ms(n)} ${unit}${top === undefined ? '' : ` of ${top}`}`).join(', ')}${bad ? `; ${bad}` : ''}`); };
/** A scene over a time limit is measured once more, since something else may have run just then. What is wrong stays wrong. */
const scene = (name, run) => {
  if (want.length && !want.some((x) => name.toLowerCase().includes(x.toLowerCase()))) return;
  const go = () => { lines = []; slow = broken = false; run(name); }; go(); if (slow && !broken) go(); if (slow || broken) ok = false; for (const l of lines) console.log(l);
};
const timed = (f) => { const t = performance.now(); f(); return performance.now() - t; };
/** Every tick of a scene, by how long it took: those that begin an hour apart from the others. */
function ticks(s, n) { const plain = []; const hours = []; const w = s.world; for (let k = 0; k < n; k++) { const first = w.t - w.begun >= HOUR; const t = timed(() => G.live(w, s.log, w.t + 1, s.parts, s.bag)); (first ? hours : plain).push(t); } return { plain, hours }; }
const wrong = (s) => unmet(s.world, s.bag.flow) ?? strayed(s.world) ?? tangled(s.world) ?? '';
const gathered = (s, r) => { let n = 0; for (const i of s.crowd) { const p = s.world.people[i]; if (p && p.land === s.land && G.apart2(G.placeOf(s.world, p), s.spot) <= r * r) n++; } return n; };

scene('the world of 5,000', (name) => {
  G.live(G.bigWorld(parts).world, [], 400, parts); // once, so that the first numbers are not those of a cold machine
  const s = G.bigWorld(parts); const w = s.world; const seconds = []; let longest = 0; const start = `${Object.keys(w.people).length} people in ${Object.keys(w.towns).length} towns, ${G.peopleIn(w, s.land).length} near`; G.live(w, s.log, w.t + 900, s.parts, s.bag); // the first hour and a half lays out the ground of ten lands, once
  for (let k = 0; k < 240; k++) { const { plain, hours } = ticks(s, 20); const all = [...plain, ...hours]; seconds.push(all.reduce((a, b) => a + b, 0)); longest = Math.max(longest, most(all)); }
  say(`${name}, ${start}`, [['a second, half', middle(seconds), 4], ['95 in 100', share(seconds, 0.95), 15], ['the longest tick in 240 s', longest, 16]], wrong(s));
  let save = G.newSave('big', 'dev', w).save; let text = ''; const writes = []; for (let k = 0; k < 9; k++) writes.push(timed(() => { const r = G.pack(save, w); save = r.save; text = r.texts.at(-2)[1]; })); const slots = [0, 1, 2].map(() => text);
  const put = G.put(save, w, []).save; const open = (sv, sl) => { const l = []; let o; for (let k = 0; k < 5; k++) l.push(timed(() => { o = G.open(JSON.stringify(sv), sl, s.parts); })); return [middle(l), o]; }; const [plain, o] = open(put, slots); let bad = !o.ok || G.checksum(o.world) !== G.checksum(w) ? 'the copy opens as another world' : '';
  const fresh = s.log.filter((e) => e.t >= w.t && e.t < w.t + 1200); G.live(w, fresh, w.t + 1200, s.parts, s.bag); const later = G.put(save, w, fresh).save; const [relive, o2] = open(later, slots); if (!o2.ok || o2.lost || G.checksum(o2.world) !== G.checksum(w)) bad ||= 'a minute lived again gives another world';
  say('a copy of it', [['size', text.length / 1e6, 2.5, 'MB'], ['written in', middle(writes), 50], ['opened in', plain, 60], ['with a minute to live again', relive, 1000]], bad);
  const m = G.bigWorld(parts, 22 * HOUR); G.live(m.world, m.log, m.world.t + HOUR - 20, m.parts, m.bag); const dawn = ticks(m, 200); say('6 in the morning, when all of them wake', [['the longest tick', most([...dawn.plain, ...dawn.hours])], ['99 in 100', share(dawn.plain, 0.99)]], wrong(m));
  const f = G.bigWorld(parts); const l = []; for (let k = 0; k < 240; k++) l.push(timed(() => G.live(f.world, [], f.world.t + 20, f.parts, f.bag))); say('everybody far', [['the worst second', most(l), 50], ['half', middle(l)]], wrong(f));
  const all = Object.keys(f.world.people); const night = timed(() => G.live(f.world, [{ t: f.world.t, by: 'u0', k: 'world/away', d: 36 }], f.world.t + 1, f.parts, f.bag)); const days = []; G.awayBegin(f.world, f.bag); for (let d = 0; d < 3; d++) days.push(timed(() => G.awayOn(f.world, 24, f.bag))); G.awayEnd(f.world);
  say('closed', [['a night, 36 hours', night, 2500], ['the longest of three days more', most(days), 2000]], wrong(f) || (all.length !== 5000 || all.some((i) => !f.world.people[i]) ? 'somebody is gone' : ''));
});

for (const [name, make, hard] of [['500 in one spot in squads', (at) => G.squads(parts, 500, at), true], ['a crowd of 100, each at their own work', (at) => G.ownWork(parts, 100, at), true], ['a crowd of 500, each at their own work', (at) => G.ownWork(parts, 500, at), false]]) for (const [when, at] of [['by day', G.NOON], ['in deep night', G.DEEP_NIGHT]]) scene(`${name}, ${when}`, (n) => {
  const s = make(at); G.live(s.world, s.log, s.world.t + 40, s.parts, s.bag); const { plain, hours } = ticks(s, 2400); const there = gathered(s, 15); const cap = (x) => (hard ? x : undefined);
  say(n, [['a tick, half', middle(plain), cap(1)], ['99 in 100', share(plain, 0.99), cap(4)], ['the beginning of an hour', most(hours), cap(16)], ['still there', there, undefined, `of ${s.crowd.length}`]], wrong(s) || (there < s.crowd.length * 0.9 ? 'the crowd went away' : ''));
});

scene('200 in thirteen squads, one line, walking', (name) => { const s = G.oneLine(parts, G.NOON); G.live(s.world, s.log, s.world.t + 40, s.parts, s.bag); const l = []; for (let k = 0; k < 120; k++) l.push(timed(() => G.live(s.world, s.log, s.world.t + 20, s.parts, s.bag)) / 20); say(name, [['a tick, the worst second', most(l), 4], ['half', middle(l)]], wrong(s)); });

scene('1,000 in 40 squads, ordered to meet', (name) => {
  const live = () => { const s = G.squads(parts, 1000, G.NOON); const l = []; for (let k = 0; k < 60; k++) l.push(timed(() => G.live(s.world, s.log, s.world.t + 20, s.parts, s.bag))); return [s, l]; };
  const [s, l] = live(); const place = timed(() => { for (const p of G.peopleIn(s.world, s.land)) G.placeOf(s.world, p); }); const [again] = live(); const w = s.world; const met = s.crowd.filter((i) => w.people[i].health < 10).length; const down = s.crowd.filter((i) => w.people[i].down !== null).length;
  say(name, [['a second, half', middle(l)], ['the worst', most(l)], ['everybody\'s place once', place], ['hurt', met, undefined, 'people'], ['down', down, undefined, 'people']], G.checksum(w) !== G.checksum(again.world) ? 'the same log gives another world' : wrong(s) || (Object.keys(w.people).length !== 5000 ? 'somebody is lost' : met ? '' : 'nobody met'));
});
if (!ok) process.exitCode = 1;
