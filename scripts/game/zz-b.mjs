import { Play, G, L, HOUR, WIDE, surveyFor, heap } from './play.mjs';
for (const seed of [1,2,3,5,6,7]) for (const met of [1]) {
  const p = new Play(seed); p.be(p.a); if (met) p.met(); p.watch(); p.to(8);
  const s = surveyFor(seed).places; const c = p.near(s.camp, (i) => G.openAt(p.w, L, i) && G.apart2(i, s.camp) >= 9);
  p.put(['homes', { do: 'thing', kind: 'homes/site', land: L, at: c, more: { town: p.p(p.a).town, holds: { wood: 1 }, room: 12, n: { built: 0 } } }]);
  p.give('jobs/aim', { who: p.b, job: 'builder' }).run(1); p.put(['life', { do: 'goods', at: p.store(p.b).id, what: 'food', n: 1 }]); const seen = {};
  for (let k = 0; k < 230; k++) { p.run(100); const q = p.p(p.b); const y = `${q.plan?.from}:${q.plan?.why.key}`; seen[y] = (seen[y] ?? 0) + 1; }
  const x = G.thingsOf(p.w, L, 'homes/site').map((x) => [x.holds, x.n.built]); const S = p.w.things[p.w.towns[p.p(p.b).town].store];
  console.log(seed, met, G.offers.life.met(p.w), JSON.stringify(seen), JSON.stringify(x), 'sides', G.sideOf(p.w, L, c), G.sideOf(p.w, L, S.at), G.sideOf(p.w, L, p.at(p.b)), JSON.stringify(S.holds), JSON.stringify(p.store(p.b).holds), 'aim', p.p(p.b).aim);
}
