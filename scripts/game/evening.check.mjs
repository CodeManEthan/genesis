// The first two days with nothing but what grows there, in 100 valleys: whoever does something sensible, by day or left alone, is neither down nor dead, and whoever does nothing at all is cold and hungry on the first morning, and alive.
//   node scripts/game/evening.check.mjs [word]      VALLEYS=10 for a quick look
import { DAY, G, HOUR, L, Play, middle, rows } from './play.mjs';

const VALLEYS = Number(process.env.VALLEYS) || 100; const END = 2 * DAY; const wood = (p) => { const g = (p.ground ??= G.unrun(p.w.lands[L].survey.ground)); return (c) => g[c] === 'w' && !G.offers.boar.minds(p.w, L, c); };
/** Somebody down or dead, looked at every hour. */
const hurt = (p) => { if (p.w.dead.length) return `${p.w.dead[0].name} is dead on day ${p.w.dead[0].day} (${p.w.dead[0].how.key})`; const q = G.peopleOf(p.w).find((x) => x.down !== null); return q ? `${q.name} is down at ${G.hourOf(p.w.t)} on day ${G.dayOf(p.w.t)}` : null; };
const least = (p) => Math.min(...G.peopleOf(p.w).map((q) => q.health));
const end = (p, more = {}) => ({ health: least(p), hunger: Math.max(...G.peopleOf(p.w).map((q) => q.hunger)), ...more });

/** One of the two, steered: food, sticks, a fire or a shelter before it is dark, and sleep. The other one sees to themselves. `roof`: which of the two is made. */
const sensible = (roof) => (seed) => {
  const p = new Play(seed, { who: seed % 2 }); p.be(seed % 2 ? p.b : p.a); const isWood = wood(p); let made = 0; let out = null;
  const wait = (n) => { for (let i = 0; i < n && !out; i += 100) { p.run(100); out = hurt(p); } };
  for (let guard = 0; p.w.t < END && !out && guard < 400; guard++) {
    out = hurt(p); if (out) break; const me = p.me; if (!me) return { bad: 'nobody is steered any more' }; const h = G.hourOf(p.w.t); const night = h >= 18 || h < 6; const sticks = me.load.withies ?? 0; const from = p.w.t;
    if (night) {
      const bed = p.offer('homes/sleep', (o) => o.act.on !== p.at(me.id)) ?? p.offer('homes/sleep'); if (!made) { made = roof ? 1 : 2; if (roof) { const o = p.offer('homes/mark', (x) => x.give.d.what === 'shelter'); if (o) { p.press(o); for (let i = 0; i < 20 && (p.press('homes/stack') || p.press('homes/build')); i++); } } else p.press('hands/fire'); continue; }
      if (bed) { p.press(bed, undefined, HOUR * 13); if (p.w.t === from) p.run(HOUR); } else wait(HOUR);
    } else {
      if (h === 6) made = roof && made ? made : 0; const want = G.feeds(me.load) < 2 || (me.load.food ?? 0) < 1 ? 'hands/forage' : sticks < (roof && !made ? 8 : 4) ? 'hands/break' : null; if (!want) { wait(HOUR); continue; }
      if (!p.offer(want)) { const c = p.near(p.at(me.id), isWood); if (c === null || p.go(c) < 0) { wait(HOUR); continue; } } if (!p.press(want)) wait(HOUR); if (p.w.t === from) p.run(20);
    }
  }
  return out ? { bad: out } : end(p, { made });
};
/** Nobody steers anybody: looked at, or far. */
const alone = (watched) => (seed) => { const p = new Play(seed); if (watched) p.watch(); for (let t = 0; t < END; t += HOUR) { p.run(HOUR); const bad = hurt(p); if (bad) return { bad }; } return end(p); };
/** A few minutes of play, then closed until the morning after next. */
const closed = (seed) => { const p = new Play(seed); p.be(p.a).run(3 * HOUR); p.away(45); const bad = hurt(p); return bad ? { bad } : end(p); };
/** Both are held by somebody and stand where they began. */
const senseless = (seed) => {
  const p = new Play(seed); p.alone(); while (p.w.t < DAY + HOUR) { p.run(HOUR); const bad = hurt(p); if (bad) return { bad }; } const l = G.peopleOf(p.w); if (l.length !== 2) return { bad: 'somebody is gone' };
  for (const q of l) { if (q.hunger < 1) return { bad: `${q.name} did nothing and is not hungry` }; if (!q.worn && q.health >= 10) return { bad: `${q.name} did nothing and is neither tired nor cold` }; } return end(p);
};
const told = (l) => { const ok = l.filter((x) => !x.bad); return ok.length ? `Health at the end ${Math.min(...ok.map((x) => x.health))} at worst, ${middle(ok.map((x) => x.health))} in the middle; hunger ${Math.max(...ok.map((x) => x.hunger))} at worst.` : ''; };
await rows(import.meta.url, [
  ['sticks and a fire, two days', VALLEYS, sensible(false), told], ['sticks and a shelter, two days', VALLEYS, sensible(true), told], ['left alone and looked at, two days', VALLEYS, alone(true), told],
  ['left alone and far, two days', VALLEYS, alone(false), told], ['closed on the first morning, two days', VALLEYS, closed, told], ['who does nothing is cold and hungry, and alive', VALLEYS, senseless, told],
]);
