// The first days as somebody plays them on the page: what whole.mjs and tribe.mjs both do. Berries, sticks, a stone, a tool, a tree, what is built, a drink and a night. `h` is the hand of hand.mjs that presses.
import { around, sleep } from './hand.mjs';
import { G, L } from './play.mjs';

const { apart2, openAt, sideOf } = G;
/** `more`: how anything else is come by, by what it is called in the code: `(n) => Promise`. `wild`: which stores are left alone when a stick and a stone are wanted, since a store gives as many as fill the arms. */
export function firstDays(h, seed, more = {}, wild = undefined) {
  const { see, act, goTo, over, run, till, stop, shot, press, things, nearest, reaches } = h; const did = { nights: 0, beds: 0, roofs: 0, worn: 0, axes: 0 }; const places = () => h.w.lands[L].survey.places;
  const his = (c) => !!G.offers.boar.minds(h.w, L, c); const load = (s, g) => s.me.load[g] ?? 0; const trees = () => h.w.lands[L].survey.trees.filter(([id, , tall]) => tall && !h.w.lands[L].felled.includes(id)); const side = (c) => sideOf(h.w, L, c);
  const late = (s) => s.hour >= 18.6 || s.hour < 6; const mustGo = async (c, near, what) => { if (!await goTo(c, near)) await stop(`no way to ${what} at ${c}; ${h.last.slice(-4).join(', ')}`); };

  /** Until they are up in the morning. What the wolves were seen at meanwhile, how near they came, and what was said of them. */
  const asleep = async () => {
    const all = { is: new Set(), near: 99 }; for (let i = 0; i < 12; i++) {
      const r = await h.p.evaluate(() => { const is = {}; let near = 1e9; for (let i = 0; i < 20; i++) { const w = __genesis.world(), me = __genesis.steered(); const hour = (7 + w.t / 600) % 24; if (!me || (hour >= 6 && hour < 12 && !me.plan)) return { up: true, is: Object.keys(is), near }; __genesis.session().run(40); const at = Math.floor(me.v / 4096) * 80 + Math.floor(me.u / 4096); for (const x of Object.values(w.things)) if (x.kind === 'wolves/wolf') { is[x.n.is] = 1; near = Math.min(near, (x.at % 80 - at % 80) ** 2 + (Math.floor(x.at / 80) - Math.floor(at / 80)) ** 2); } } return { up: false, is: Object.keys(is), near }; });
      r.is.forEach((x) => all.is.add(x)); all.near = Math.min(all.near, Math.round(Math.sqrt(r.near))); await sleep(60); if (r.up) break;
    } await sleep(250); const s = await see(); if (s.hour < 6 || s.hour >= 12) await stop(`not up in the morning, but at ${s.hour.toFixed(1)}`); if (s.me.worn) did.worn++; did.nights++; return { ...all, s };
  };
  const lie = async (how = 'homes/lie|hands/rest') => { if (await h.place('stop')) await press('stop'); did.lay = await act(how); if (!did.lay) return null; if (/goes out|no rest|health/i.test(did.lay)) await stop(`"${did.lay}" is not what somebody careful presses`); await run(4); const { me } = await see(); const at = me.plan?.steps.find((x) => x.do === 'sleep')?.at; return me.plan ? h.w.things[at]?.kind ?? 'the open' : null; };
  const heart = () => { const { me } = { me: Object.values(h.w.people).find((q) => q.by === 'u1') }; return G.heartOf(h.w, h.w.towns[me.town]); };
  /** Once a day to the river, for as long as there is no barrel. */
  const drink = async (s, from = 13) => {
    if (s.hour < from || s.hour >= 17.9 || !G.offers.life.met(h.w) || things('homes/barrel').length) return; const drank = h.w.slices.homes?.drank; if (drank?.day === G.dayOf(h.w.t) && drank.who[s.me.id]) return; const { ground } = G.gridOf(h.w, L); const wet = (c) => around(c, 4).some((q) => '~:='.includes(ground[q] ?? ' '));
    const bank = h.w.lands[L].survey && [...ground].map((_, c) => c).filter((c) => (ground[c] === '.' || ground[c] === 'w') && openAt(h.w, L, c) && !his(c) && side(c) === side(s.at) && wet(c)).sort((a, b) => apart2(a, s.at) - apart2(b, s.at)).slice(0, 40).filter((c) => reaches(s.at, c)); let there = false; for (const c of bank.filter((q, i) => !i || apart2(q, bank[0]) >= 4).slice(0, 3)) if ((there = await goTo(c, 0.5, () => h.place('homes/drink')) || !!await h.place('homes/drink'))) break; if (!there) await stop(`no way to the river; ${h.last.slice(-4).join(', ')}`); if (await act('homes/drink')) { await over(200); did.drank = (did.drank ?? 0) + 1; }
  };
  /** When it is late: to a bed, else to a shelter, else by the fire, until morning. True when a night went by. */
  const night = async () => {
    let s = await see(); await drink(s); s = await see(); if (!late(s)) return false; if (await h.place('stop')) await press('stop'); if (!did.nights) await shot('dusk'); if (s.hour > 18 && s.hour < 19) await till(19); let where = null; s = await see();
    for (const x of nearest(things('homes/house').filter((x) => reaches(s.at, x.door ?? x.at)), s.at)) { if (await goTo(x.door ?? x.at, 1.6) && (where = await lie())) break; } if (!where) for (const x of nearest(things('homes/shelter').filter((x) => reaches(s.at, x.at)), s.at)) { if (await goTo(x.at, 1.6) && (where = await lie())) break; } where ??= await lie(); if (!where) await stop(`nowhere to lie down: ${h.why}; walked ${h.last.slice(-4).join(', ')}`);
    if (where === 'homes/house') did.beds++; else if (where === 'homes/shelter') did.roofs++; else if (where === 'the open') await stop('only the open to lie in'); await sleep(400); if (!did.nights) await shot('asleep'); const health = (await see()).me.health; const { s: up } = await asleep(); if (up.me.health < health) await stop(`up with health ${up.me.health}, and it was ${health}`); if (did.nights === 1) await shot('morning'); return true;
  };
  const toMorning = async () => { await drink(await see(), 7); if (!late(await see())) await till(19); await night(); };
  const empty = async () => { for (let i = 0; i < 4; i++) { const { me } = await see(); const g = Object.keys(me.load).find((x) => x !== 'seed' && me.load[x]); if (!g) return; if (!await act(`hands/put ${g}`)) await stop(`the ${g} cannot be put down`); await over(200); } };
  const holds = (me, t) => me.hand === t || !!me.belt?.includes(t);
  /** The nearest spot where this can be done with nothing in the way. */
  const spotFor = (s, k, i = 0) => around(s.at, 196).find((q) => (!i || apart2(q, s.at) > 9 * i) && q >= 0 && openAt(h.w, L, q) && !his(q) && reaches(s.at, q) && side(q) === side(s.at) && G.offersOf(h.w, { ...s.me, load: {}, u: G.uOf(q), v: G.vOf(q), plan: null, mask: 0 }, G.parts).some((o) => o.act.kind === k && !o.whyNot));
  /** A tool in the hand or on the belt: out of a basket or a store, else made of a stick and a stone. */
  const tool = async (what = 'axe') => {
    for (let i = 0; i < 6; i++) {
      await night(); const s = await see(); if (holds(s.me, what)) return; const x = nearest(things('life/store').filter((x) => x.tools?.some((m) => m.what === what) && reaches(s.at, x.at)), s.at)[0];
      if (x) { await mustGo(x.at, 1.5, `the ${what}`); await act(`hands/tool-take ${what}`); await over(200); continue; }
      if (!load(s, 'stone')) { if (load(s, 'withies') > 6) await empty(); await fetch('stone', 1, wild, load(s, 'withies') > 6 ? [] : ['withies']); continue; } if (!load(s, 'withies')) { await fetch('withies', 1, wild, ['stone']); continue; }
      if (await act(`hands/${what}`)) { await over(400); if (what === 'axe') did.axes++; }
    } await stop(`no ${what} after six tries`);
  };
  /** So much of something into the hands: from a basket, a store or a heap, or a tree is cut, or berries, sticks or a stone are found. `keep`: what may stay in the hands meanwhile. */
  const fetch = async (g = 'wood', n = 2, not = () => false, keep = []) => {
    const trail = []; for (let i = 0; i < 14; i++) {
      await night(); const s = await see(); if (load(s, g) >= n || (g === 'food' && load(s, g) && i > 5)) return; /* one load feeds him for hardly longer than a picking takes */ const other = Object.keys(s.me.load).find((x) => x !== g && x !== 'seed' && !keep.includes(x) && s.me.load[x]); if (other) { trail.push(`put ${other}`); await act(`hands/put ${other}`); await over(200); continue; }
      const x = nearest([...things('life/store'), ...things('hands/heap')].filter((x) => (x.holds?.[g] ?? 0) > 0 && !not(x.at) && !his(x.at) && side(x.at) === side(s.at) && reaches(s.at, x.at)), s.at)[0];
      if (x) { await mustGo(x.at, 1.5, `the ${g}`); const said = await act(`hands/lift ${g}`); trail.push(`${said ?? 'no button'} at ${x.at}`); if (said) { await over(400); const now = await see(); if (load(now, g) <= load(s, g) && h.w.things[x.id]?.holds?.[g]) /* else somebody was quicker */ await stop(`"${said}" gave none, ${JSON.stringify([now.me.plan?.why, now.me.load, x.kind, x.holds, h.w.things[x.id]?.holds, h.w.news.slice(-2).map((n) => n.say)])}`); } continue; }
      if (more[g]) { await more[g](n); continue; }
      const wild = { food: 'hands/forage', withies: 'hands/break', stone: 'hands/stone' }[g]; if (wild) { const q = g === 'stone' ? G.offers.hands.stonesOf(h.w, L).filter((c) => !his(c) && side(c) === side(s.at) && reaches(s.at, c)).sort((a, b) => apart2(a, s.at) - apart2(b, s.at))[i % 3] : spotFor(s, wild, i % 4) /* a few steps on, where fewer things lie about, the button is there */; if (q === undefined || !await goTo(q, 0) || !await act(wild)) if (load(s, g)) return; else { if (i < 3) continue; await stop(`no ${g} to be found`); } await over(2500, true); continue; }
      if (!holds(s.me, 'axe')) { await tool('axe'); await empty(); continue; }
      const T = places().thicket; const N = places().narrows; const near = trees().filter(([, at]) => side(at) === side(s.at) && reaches(s.at, at) && (T === undefined || apart2(at, T) > 60) && (N === undefined || side(at) === 'f' || apart2(at, N) > 64)).sort((a, b) => apart2(a[1], s.at) - apart2(b[1], s.at)); const tree = near[0]; if (!tree) await stop('no tree left');
      trail.push(`tree ${tree[0]} at ${tree[1]}`); await goTo(tree[1], 1.6); if (!await act('hands/fell')) { await goTo(tree[1], 0.9); if (!await act('hands/fell')) { /* where a lot lies about, only six things to do are shown: another tree, some steps on */ const next = near.find(([, at]) => apart2(at, tree[1]) > 36); if (!next || !await goTo(next[1], 1.6) || !await act('hands/fell')) await stop('a tree that cannot be felled'); } } await over(1500);
    } await stop(`no ${n} ${g} after so many tries: ${trail.join('; ')}`);
  };

  /* ---- the first day ---- */
  /** Berries, sticks and a stone, in an order that goes by the valley's number. Sticks last: they fill what room there is. */
  const gather = async () => {
    const l = [['food', 'stone', 'withies'], ['stone', 'food', 'withies']][seed % 2]; for (const g of l) await fetch(g, 1, undefined, l); const { me } = await see(); for (const g of l) if (!load({ me }, g) && !(g === 'food' && me.ate >= G.dayOf(h.w.t))) await stop(`${g} was picked up, and it is not in the hands: ${JSON.stringify(me.load)}`); await shot('gathered'); return l.join(', ');
  };
  /** Marked by its button, on the spot the page shows first, then brought and put in piece by piece until it stands. Whoever else is free may do some of it. */
  const raise = async (what) => {
    const { of, kind, basket } = G.BUILDS[what]; const stood = () => things(kind).filter((x) => !basket || x.n.basket); await see(); const had = stood().length; const begun = () => things('homes/site').find((x) => (x.n.what ?? 'house') === what && x.town)?.id ?? null; let id = begun(); /* the other one may have marked it meanwhile */
    for (let i = 0; i < 8 && !id; i++) { await night(); await mustGo(heart(), 6, 'the camp'); await see(); if ((id = begun()) || stood().length > had) break; if (await act(`homes/mark ${what}`)) await over(300); else await goTo(around(heart(), 196).filter((q) => openAt(h.w, L, q) && reaches(heart(), q))[(i * 37) % 150], 1); await see(); id = begun(); }
    if (!id && stood().length <= had) await stop(`no ${what} can be marked`); await shot(`${what}-marked`);
    for (let i = 0; i < 70; i++) {
      if (await night()) continue; const s = await see(); const x = h.w.things[id]; if (!x) { if (stood().length <= had) await stop(`the ${what} is gone`); await shot(what); return 'built'; } const front = x.door ?? x.at;
      if (x.holds?.[of]) { await mustGo(front, 2, `the ${what}`); if (!await act('homes/build')) { await run(100); continue; } if (i === 3) { await run(30); await shot(`${what}-building`); } await over(9600, true); continue; }
      if (!load(s, of)) { await fetch(of, of === 'wood' ? 2 : 4); continue; } await mustGo(front, 2, `the ${what}`); if (!await act('homes/stack')) { await see(); if (!h.w.things[id] || h.w.things[id].holds?.[of]) continue; /* the other one was quicker */ if (i < 60) { await run(40); continue; } await stop(`the ${of} cannot be put there`); } await over(300);
    } await stop(`the ${what} is not finished on day ${G.dayOf(h.w.t) + 1}`);
  };
  /** A fire on a spot of their own, from sticks or wood. */
  const fire = async () => { for (let i = 0; i < 6; i++) { await night(); await see(); const lit = () => things('hands/fire').filter((x) => !x.n.night && x.light && x.light.to > h.w.t); if (lit().length) { await shot('first-fire'); return 'burns'; } await fetch('withies', 4); await mustGo(heart(), 6, 'the camp'); if (await act('hands/fire')) await over(400); await see(); } await stop('no fire can be lit'); };
  /** What there is to eat goes where both can get at it. */
  const fill = async () => { await fetch('food', 1); const s = await see(); const b = nearest(things('life/store').filter((x) => reaches(s.at, x.at)), s.at)[0]; if (!b) await stop('no basket to put food in'); await mustGo(b.at, 1.5, 'the basket'); if (!await act('hands/put food')) await stop('the food cannot be put in the basket'); await over(200); };
  const meet = async () => { for (let i = 0; i < 40; i++) { const s = await see(); if (G.offers.life.met(h.w)) { await sleep(200); await shot('met'); return; } await goTo(G.placeOf(h.w, s.other), 1.6); await run(20); } await stop('they never meet'); };
  return { did, places, his, load, trees, side, late, mustGo, asleep, lie, heart, drink, night, toMorning, empty, holds, spotFor, tool, fetch, gather, raise, fire, fill, meet };
}
