// Skills and professions on the page, by one thumb at 390 x 844 and by keys alone at 1280 x 800, after a build:
//   node scripts/game/skills-by-hand.mjs touch 10 [folder for pictures]
//   node scripts/game/skills-by-hand.mjs keys 3 [folder for pictures]
// (a) a new game, and a profession for whoever is played; (b) somebody a day before level 5 becomes it; (c) a hunter at 8 becomes a builder, with the price read first; (d) a charismatic person becomes a leader and takes six along.
// The worlds of the last three are laid open as saves. What is asked for is read off the screen, and held against the world.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { makeHand, sleep } from './hand.mjs';
import { onePage } from './one-page.mjs';
import { G, HOUR, L } from './play.mjs';
import { meant } from './press.mjs';
import { openSaved } from './saved.mjs';
import { Settled, T } from './settled.mjs';

const [how = 'touch', many = '2', pictures] = process.argv.slice(2); const keys = how === 'keys';
const site = createRequire(fileURLToPath(new URL('../../site/package.json', import.meta.url))); const puppeteer = (await import(pathToFileURL(site.resolve('puppeteer-core')))).default;

/** A town of ten by its store at `hour`, everybody fed and with nothing in their hands. */
function world(seed, hour, change) {
  const p = new Settled(seed).met(); const S = p.store(); S.holds = { food: 60, wood: 20 };
  for (let i = 0; i < 8; i++) p.put(['life', { do: 'join', name: ['Reed', 'Moss', 'Fern', 'Sorrel', 'Heath', 'Hazel', 'Birch', 'Tansy'][i], born: -400, look: i + 3, trait: G.TRAITS[i % 3], land: L, at: S.at, town: T }]);
  p.to(hour); change(p); for (const q of G.peopleOf(p.w)) { p.put(['life', { do: 'move', who: q.id, land: L, at: G.stand(p.w, L, S.at) }]); p.set(q.id, { load: {}, hunger: 0, health: 10, worn: false, squad: q.squad }); } p.be(p.a); return p;
}
async function play(b, url, seed) {
  const did = []; let h = null; let step = '';
  const page = async (w) => { const c = await b.createBrowserContext(); const p = await c.newPage(); await p.setViewport(keys ? { width: 1280, height: 800 } : { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); h = makeHand(p, { keys, url, seed, pictures: pictures && join(pictures, `${how}-${step}`) }); h.close = () => c.close(); if (w) { await meant(p); await openSaved(p, url, w); await sleep(700); await h.see(); } };
  const reads = async (t, q = '.gw-card') => { for (let i = 0; i < 60; i++) { if ((await h.text(q)).includes(t)) return; await sleep(100); } await h.shot('fault'); throw new Error(`"${t}" is not to be read in ${(await h.text(q)).slice(0, 400)}`); };
  const button = (t) => h.p.evaluate((t) => { const e = [...document.querySelectorAll('.gj button')].find((x) => __is(x, t)); return e && { text: e.innerText.replace(/\n+/g, ' | '), gray: e.getAttribute('aria-disabled') === 'true' }; }, t);
  const must = (ok, what) => { if (!ok) throw new Error(what); }; const who = async (id) => { await h.run(3); await h.see(); return h.w.people[id]; };
  try {
    step = 'a'; await page(null); /* a new game */ await h.begin(['Adventurous', 'Hardy', 'Charismatic'][seed % 3]); const me = (await h.p.evaluate(() => __genesis.steered().id)); await h.see(); await h.card(me); await reads('None yet'); await h.shot('card'); await h.press('Choose profession'); await reads('Meat and leather'); await h.shot('choice'); must(!(await h.text('.gj')).includes('drops from'), 'a price where there is none'); await h.press('Hunter'); must((await who(me)).aim === 'hunter', 'not set'); await reads('Learning to be a hunter'); await h.shot('set'); await h.close(); did.push(step);

    step = 'b'; { const q = world(seed, 5, (p) => { p.set(p.b, { aim: 'fisher', practice: { fisher: 40 } }); p.w.people[p.b].today = { fisher: 7000 }; }); await page(q.w); await h.card(q.b); await reads('Learning to be a fisher. Fishing 4 of 5'); await h.shot('before'); await h.shut(); const { name } = h.w.people[q.b]; for (let i = 0; i < 40 && h.w.people[q.b].practice.fisher < 48; i++) { await h.run(60); await h.see(); } must(G.offers.jobs.profession(h.w, q.b) === 'fisher', `no fisher: ${JSON.stringify([h.w.t, h.w.people[q.b].practice, h.w.people[q.b].today])}`); await reads(`${name} is a fisher now`, '.gw'); await h.shot('told'); await h.card(q.b); await reads('Fisher, level 5'); await h.shot('is-one'); await h.close(); did.push(step); }

    step = 'c'; { const q = world(seed, 9, (p) => p.set(p.b, { aim: 'hunter', practice: { hunter: 300, builder: 48, fisher: 20 } })); await page(q.w); await h.card(q.b); await reads('Hunter, level 8'); await reads('Building 5'); await h.shot('hunter'); await h.press('Change profession'); const [x, y, z] = [await button('Builder'), await button('Fisher'), await button('No profession')];
      must(x && !x.gray && x.text.includes('Hunting drops from 8 to 5'), `the builder's button says ${x?.text}`); must(y?.gray && y.text.includes('Needs level 5 in fishing'), `the fisher's says ${y?.text}`); must(!z.gray && z.text.includes('Hunting drops from 8 to 5'), `no profession says ${z.text}`); await h.shot('price'); await h.press('Builder'); const now = await who(q.b); must(now.aim === 'builder' && now.practice.hunter === 48, JSON.stringify([now.aim, now.practice])); await reads('Builder, level 5'); await reads('Hunting 5'); await h.shot('builder'); await h.close(); did.push(step); }

    step = 'd'; { const q = world(seed, 9, (p) => p.set(p.a, { trait: 'charismatic', traitPoints: 0, aim: null, practice: { leader: 48 } })); await page(q.w); await h.card(q.a); await reads('Leading 5'); await h.press('Choose profession'); await h.shot('choice'); await h.press('Leader'); must((await who(q.a)).aim === 'leader', 'no leader'); await reads('Leader, level 5'); await reads('Up to 6 come along'); await h.shot('leader'); await h.press('Call people'); await h.shot('how-many'); await h.press('6'); await h.run(5); await h.see(); const s = h.w.squads[h.w.people[q.a].squad]; must(s?.who.length === 7 && s.who[0] === q.a, `${s?.who.length ?? 0} in the squad`); await h.shut(); await h.run(100); await h.shot('six-along'); const left = Object.values(h.w.people).find((o) => !s.who.includes(o.id)); await h.card(left.id); if (!(await h.text('.gw-card')).includes('to ask them along')) await reads('No more will follow'); /* or they are at work too far off to be asked */ await h.shot('one-more'); await h.close(); did.push(step); }
    if (h.faults.length) throw new Error(`the page complains: ${h.faults[0]}`); return { ok: true };
  } catch (e) { return { bad: `${step}: ${e.message}`.slice(0, 700) }; }
}

const dir = mkdtempSync(join(tmpdir(), 'genesis-skills-')); writeFileSync(join(dir, 'game.html'), await onePage({ big: true })); const url = pathToFileURL(join(dir, 'game.html')).href;
const b = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
const seeds = Array.from({ length: Number(many) }, (_, i) => i + 1); const all = seeds.length; let good = 0; const lane = async () => { while (seeds.length) { const s = seeds.shift(); const r = await play(b, url, s); if (r.ok) good++; else process.exitCode = 1; console.log(`  ${s}: ${JSON.stringify(r)}`); } };
await Promise.all([lane(), lane()]); await b.close(); rmSync(dir, { recursive: true, force: true }); console.log(`${good === all ? 'ok   ' : 'FAIL '}a profession set, reached, changed, and a leader with six along, by ${keys ? 'keys' : 'touch'} alone: ${good} of ${all}`);
