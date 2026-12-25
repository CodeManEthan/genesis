// One town and twelve days, the same log every time: what trade.check.mjs compares with the sums that were taken before there was any trade. It imports nothing, so that it can be handed the build of any version.
/** `Settled`, and the game it stands on. Two whom nobody steers have a job each, and one is played for some hours of the third day. */
export function oneTown(Settled, G, seed) {
  const p = new Settled(seed).met(); const { HOUR, DAY } = G; const L = 'l0_0'; const T = 't1'; const S = p.store(); S.holds = { food: 60, wood: 24, withies: 30, stone: 12 };
  for (let i = 0; i < 10; i++) p.put(['family', { do: 'join', name: `Reed ${i}`, born: -400, look: i, trait: ['hardy', 'adventurous', 'charismatic'][i % 3], land: L, at: S.at, town: T }]);
  const who = G.peopleOf(p.w, T).map((q) => q.id); p.give('work/keep', { town: T, what: 'hide', n: 6 }).give('work/keep', { town: T, what: 'iron', n: 6 }).run(HOUR);
  for (const [i, job] of [[3, 'fisher'], [4, 'hunter'], [5, 'builder'], [6, 'smith'], [7, 'forager']]) p.give('jobs/aim', { who: who[i], job }); p.run(1).watch(seed % 5 === 0); p.run(2 * DAY - p.w.t % DAY); p.be(who[1]); p.give('world/walk', 1 + (seed % 16)).run(200).give('world/stop', 0).run(HOUR); p.give('world/be', null).watch(false); p.run(12 * DAY - p.w.t);
  return p;
}
/** Of the world whatever people see and have: who they are, what stands and lies there, and what they were told. Not the numbers of the rules, nor the slice of `trade`. */
export const seenOf = (G, w) => { const { people, things, towns, dead, squads, done, news, next, t } = w; const { trade: _, ...slices } = w.slices; void _; return G.hash(JSON.stringify([people, things, towns, dead, squads, done, news, next, t, slices, Object.values(w.lands).map((l) => l.felled)])); };
