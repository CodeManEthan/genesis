/* The game's page: the canvas, a little of everything over it, and what is saved when. What runs is `engine.ts`, what is kept is `session.ts`; here are the words and the buttons. */
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKey, type ReactNode } from 'react';
import { WalkPad } from '../../WalkPad.tsx';
import { connectPhone, type PhoneBridge } from '../../phone-bridge.ts';
import { apart2, apply, doneKey, heartOf, isGrown, peopleOf, placeOf, sideOf, steered, whereIs } from '../core.ts';
import { offers as ask } from '../offers.ts';
import { parts } from '../parts/all.ts';
import { fare, pileOf } from '../parts/life/larder.ts';
import { firstNames } from '../parts/life/words.ts';
import { ICONS } from '../parts/icons.ts';
import { PANELS } from '../parts/panels.ts';
import { ABOUT } from '../parts/traits/words.ts';
import { TRAITS, WIDE, type Cell, type Effect, type News, type Offer, type PartName, type Person, type PersonId, type ThingId, type TownId, type Trait, type World } from '../types.ts';
import { BuildMode, type Building } from './BuildMode.tsx';
import { BUTTONS_CSS, KEYS, PLACES, Plain, Square, type Where } from './Buttons.tsx';
import { clock as real } from './clock.ts';
import { cardPic, lookOf, type Dressed } from './crowd.ts';
import { WALKS, howFar, makeEngine, type Engine, type Picked, type Ui, type Walk } from './engine.ts';
import { headToward } from './ground.ts';
import { MAKE, MORE, goodPic } from './icon.ts';
import { Picture } from './Picture.tsx';
import { mapOf, newGame, openGame, preview, remember, worlds, type Listed, type Lost, type Passed, type Session } from './session.ts';
import { BUTTONS, SPEAKS } from './settings.ts';
import { Speed, measured } from './Speed.tsx';
import { makeSteady } from './steady.ts';
import { HOW, makeTips } from './tips.ts';
import { account } from './account.ts';
import { inOrder, makes } from './making.ts';
import { NAMING_CSS, Naming } from './Naming.tsx';
import type { PanelProps } from './types.ts';
import { isStore, goldIn, townAt, townName, unnamed } from './towns.ts';
import { PLAN, TRAIT, thingName, words } from './words.ts';

export { Speed } from './Speed.tsx';

type Stage = 'opening' | 'first' | 'play' | 'passing' | 'lost';
type Over = 'menu' | 'more' | 'make' | 'news' | 'how' | 'name' | 'trade' | null;
const params = (): URLSearchParams => new URLSearchParams(window.location.search);
const touchOnly = (): boolean => window.matchMedia('(hover: none) and (pointer: coarse)').matches;
const STEPS = 9; // cells squared: from so far on the first button may be another
const SETTLES = 700; // milliseconds the world has to show what a press did
const TWICE = 350; // milliseconds in which a second tap belongs to the first
const calm = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const seedOf = (s: string): number => (/^\d{1,10}$/.test(s) ? Number(s) >>> 0 : [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261));

/** `whole`: the page is all there is, as in the phone app and the one-page file, so `/speed` has to be behind a button. */
export default function TheGame({ whole = false }: { whole?: boolean }) {
  const root = useRef<HTMLDivElement>(null); const canvas = useRef<HTMLCanvasElement>(null); const labels = useRef<HTMLDivElement>(null);
  const engine = useRef<Engine | null>(null); const session = useRef<Session | null>(null); const phone = useRef<PhoneBridge | null>(null); const drawn = useRef<(() => void)[]>([]); const listed = useRef<Listed | null>(null);
  const [stage, setStage] = useState<Stage>('opening'); const [ui, setUi] = useState<Ui | null>(null); const [over, setOver] = useState<Over>(null); const [speed, setSpeed] = useState(() => whole && params().has('speed'));
  const [list, setList] = useState<Listed[]>([]); const [lost, setLost] = useState<Lost | null>(null); const [passing, setPassing] = useState<[number, number] | null>(null); const [passed, setPassed] = useState<Passed | null>(null); const [first, setFirst] = useState<ReturnType<typeof preview> | null>(null);
  const [who, setWho] = useState<0 | 1 | null>(null); const [failed, setFailed] = useState(false); const [flip, setFlip] = useState(false); const [walk, setWalk] = useState<Walk>('ring'); const [where, setWhere] = useState<Where>('row'); const [touch] = useState(touchOnly); const [kept, setKept] = useState<string | null>(null); const [steady] = useState(() => makeSteady((o) => words(o.say), BUTTONS)); const pressing = useRef(false); const now = useRef<{ who: PersonId | null; at: Cell | null; did: number; till: number }>({ who: null, at: null, did: 0, till: 0 }); const early = useRef(false); const deaf = useRef(0); const known = useRef(new Set<string>()); const ways = useRef({ flip: false, walk: 'ring' as Walk, place: 'row' as Where }); const float = useRef<HTMLDivElement>(null); const opened = useRef(0); const stageNow = useRef(stage); stageNow.current = stage;
  const [building, setBuilding] = useState(false); const mode = useRef<Building | null>(null); /* closed with all that is drawn, also when the page is left */ const planned = useCallback((changed: boolean): void => { setBuilding(false); if (changed) void session.current?.store(true).then((ok) => { if (!ok) setFailed(!!session.current?.trouble()); }); }, []);
  const build = (): void => { const e = engine.current; if (!e?.view() || !session.current || stage !== 'play' || ui?.nobody === 'left') return; setOver(null); setPassed(null); setBuilding(true); };

  /* ---- one game, and the next ---- */
  const go = useCallback((s: Session, slow: boolean): void => { session.current = s; setLost(null); setPassed(null); setOver(null); setStage('play'); opened.current = performance.now(); engine.current?.play(s, mapOf, slow); }, []);
  /** What this phone keeps of its own: which thumb walks and how, where the buttons are, and which hints have been given. */
  const mind = useCallback((): void => { void phone.current?.save('page', JSON.stringify({ ...ways.current, known: [...known.current] })).catch(() => setFailed(true)); }, []);
  const [tips] = useState(() => makeTips(known.current, () => mind()));
  const begin = useCallback((): void => { // a new valley, and nobody in it chosen yet
    session.current = null; setPassed(null); setWho(null); setOver(null); setUi(null); const q = params().get('seed'); const p = preview(q ? seedOf(q) : real.seed()); setFirst(p); setStage('first'); engine.current?.show(p.w, p.map, 0);
  }, []);
  /** After a while away: the hours are lived behind the picture, a day at a time. */
  const away = useCallback(async (): Promise<void> => {
    const s = session.current, e = engine.current; const hours = s?.away() ?? 0; if (!s || !e || !hours) return; e.hold(true); setStage('passing'); setPassing([0, Math.ceil(hours / 24)]); await new Promise((r) => setTimeout(r, 30));
    const r = await s.pass(hours, (day, of) => new Promise((done) => { setPassing([day, of]); setTimeout(() => done(!document.hidden && session.current === s), calm() ? 0 : Math.min(120, 1500 / of)); }));
    if (session.current !== s) return; if (!r) { session.current = null; return; } setPassing(null); setStage('play'); e.hold(false); e.play(s, mapOf, false); if (hours >= 24 || r.news.length) setPassed(r); setFailed(s.trouble());
  }, []);
  const openIt = useCallback(async (x: Listed): Promise<void> => {
    const r = await openGame(phone.current!, real, x); listed.current = x; if ('why' in r) { setLost(r); begin(); setStage('lost'); return; }
    go(r, false); if (r.away()) { engine.current?.hold(true); drawn.current.push(() => void away()); if (engine.current?.stage.ready()) drawn.current.splice(0).forEach((f) => f()); } else void remember(phone.current!, { ...x, when: real.now() }).catch(() => setFailed(true));
  }, [away, begin, go]);
  const start = (trait: Trait): void => {
    if (!first || who === null) return; const s = newGame(phone.current!, real, first.w.seed, { ...first.begin, who, trait }); const x = { id: s.id, name: s.name, when: real.now() }; listed.current = x; setList((l) => [x, ...l]);
    go(s, true); void s.store(true).then((ok) => { setFailed(!ok); return ok ? remember(phone.current!, x) : undefined; }).catch(() => setFailed(true)); // the small text last, and only then the list
  };

  useEffect(() => {
    const e = makeEngine({ canvas: canvas.current!, labels: labels.current!, calm: calm(), ring: (x, y, on, dx, dy) => { const el = float.current; if (!el) return; el.style.display = on ? 'block' : 'none'; if (on) { el.style.transform = `translate(${x}px, ${y}px)`; (el.lastElementChild as HTMLElement).style.transform = `translate(${dx}px, ${dy}px)`; } }, ui: (u) => { setUi(u); setFailed(u.trouble); }, open: () => setOver(null), chose: (id) => setWho(id === firstNow.current?.two[1].id ? 1 : 0), drawn: () => { phone.current?.started(); drawn.current.splice(0).forEach((f) => f()); } });
    engine.current = e; const p = connectPhone(); phone.current = p; let gone = false;
    p.onLeaving(async () => { if (stageNow.current !== 'play') return; mode.current?.done(); e.rest(); await session.current?.store(true); });
    void (async () => { const l = await worlds(p); const look = await p.load('page').catch(() => null); if (gone) return; try { const x = JSON.parse(look?.text ?? '{}') as { flip?: boolean; walk?: unknown; place?: unknown; known?: unknown }; const m = ways.current; setFlip(m.flip = !!x.flip); setWalk(m.walk = WALKS.find((k) => k === x.walk) ?? 'ring'); setWhere(m.place = PLACES.find((k) => k === x.place) ?? 'row'); e.walkBy(m.walk); if (Array.isArray(x.known)) for (const k of x.known) known.current.add(String(k)); } catch { /* as it was */ } setList(l); if (l.length) await openIt(l[0]); else begin(); })();
    const hide = (): void => { mode.current?.done(); e.stop(); if (stageNow.current === 'play' && session.current) { e.rest(); session.current.parting(); void session.current.store(true); } };
    const seen = (): void => { if (document.hidden) { hide(); return; } if (!session.current && listed.current && stageNow.current === 'passing') { setPassing(null); void openIt(listed.current); return; } e.start(); void away(); };
    const size = new ResizeObserver(() => e.size()); size.observe(root.current!); document.addEventListener('visibilitychange', seen); window.addEventListener('pagehide', hide); const blur = (): void => e.clearKeys(); window.addEventListener('blur', blur);
    if (params().get('check') === '1') { const g = ((window as { __genesis?: object }).__genesis ??= {}); Object.assign(g, { parts, offers: ask, engine: e, plan: () => mode.current?.plan() ?? null, session: () => session.current, world: () => e.world(), put: (part: PartName, l: Effect[]) => { const s = session.current; if (s) apply(s.w, part, l, s.bag); }, steered: () => (e.world() ? steered(e.world()!)[0] ?? null : null) }); }
    return () => { gone = true; size.disconnect(); document.removeEventListener('visibilitychange', seen); window.removeEventListener('pagehide', hide); window.removeEventListener('blur', blur); e.close(); engine.current = null; };
  }, [away, begin, openIt]);
  const firstNow = useRef(first); firstNow.current = first;
  useEffect(() => { if (!speed) phone.current?.onHandover(() => { const t = session.current && stageNow.current === 'play' ? session.current.texts() : { log: '', state: '' }; return { log: t.log, state: measured ? `${t.state}\n${measured}` : t.state }; }); engine.current?.cover(speed); if (speed) phone.current?.started(); }, [speed]);

  /* ---- what lies on top, and the way back ---- */
  const picked = ui?.picked ?? null; const placing = ui?.placing ?? null; const depth = building || speed || over || passed || picked || placing ? 1 : 0; const top = useRef<() => void>(() => {});
  top.current = () => { if (building) mode.current?.done(); else if (speed) setSpeed(false); else if (over) setOver(null); else if (passed) setPassed(null); else if (engine.current?.placing()) engine.current.unplace(); else if (picked) engine.current?.pick(null); };
  /* one entry of the browser's own history stands for whatever lies on top. Whether we are on it is read there and never remembered: going back takes a moment, and something else may have been opened by then */
  const mark = useRef({ over: '' }); if (!mark.current.over) mark.current.over = real.id(); const goingBack = useRef(0); const depthNow = useRef(depth); depthNow.current = depth;
  const match = useCallback((): void => {
    if (goingBack.current) return; const on = (window.history.state as { over?: string } | null)?.over === mark.current.over;
    if (depthNow.current && !on) window.history.pushState(mark.current, ''); else if (!depthNow.current && on) { goingBack.current = window.setTimeout(() => { goingBack.current = 0; match(); }, 700); window.history.back(); }
  }, []);
  useEffect(match, [depth, match]);
  useEffect(() => {
    const pop = (): void => { if (goingBack.current) { clearTimeout(goingBack.current); goingBack.current = 0; match(); return; } if ((window.history.state as { over?: string } | null)?.over !== mark.current.over && depthNow.current) top.current(); setTimeout(match, 60); };
    window.addEventListener('popstate', pop); return () => window.removeEventListener('popstate', pop);
  }, [match]);

  /* ---- the keys ---- */
  const toDo = !!ui && ui.reach !== 'wide' && !ui.away && ui.me?.down === null && !building; const free = toDo && !ui.doing && !placing;
  const { own: shown, rest } = useMemo(() => {
    const t = performance.now(), n = now.current, p = ui?.me ?? null, at = p && ui?.v ? placeOf(ui.v.w, p) : null; const other = p?.id !== n.who; let anew = false; if (ui && ui.did !== n.did) { n.did = ui.did; n.till = t + SETTLES; }
    if (at !== null && (other || n.at === null || (!ui?.walks && apart2(at, n.at) >= STEPS))) { anew = !other; n.at = at; if (anew) steady.did(null); } n.who = p?.id ?? null; return steady.show(free ? ui.near : [], { t, pressed: pressing.current, hidden: !free, anew: anew || t < n.till, went: anew, other });
  }, [ui]);
  const best = shown.find((o) => o === (ui?.near.find((q) => !q.whyNot && !q.hurts && shown.some((x) => x && words(x.say) === words(q.say))) ?? null)) ?? shown.find((o) => o && !o.whyNot) ?? null; // the green one: what comes first now, wherever its place is
  /** A press means what the button said when it was pressed. What is no longer in reach is said, not done. */
  const doIt = (o: Offer | undefined): void => { const e = engine.current; if (!o || !e) return; const l = still(ui?.offers ?? [], o); deaf.current = performance.now() + TWICE; steady.did(l ?? null); e.act(l ?? o); };
  /** A press on a place that has just become another button does nothing, and says so. */
  const changed = (): void => engine.current?.say('This button has just changed. Press it again.', 2);
  /** Something from the page behind Make: made at once, or its place is picked first. */
  const make = (o: Offer): void => { if (o.whyNot) return; setOver(null); if (o.make === 'spot') { const l = still(ui?.make ?? [], o); if (l) engine.current?.place(l); } else doIt(o); };
  const meant = useRef<Offer | undefined>(undefined);
  /* After a press the buttons change at once, and what was under the finger is something else: the second half of a double tap, in the same spot, does nothing. Nor does a finger that came down on another button, or on none, than the one it is lifted from. The ring is always free. */
  useEffect(() => {
    let on: Element | null = null; let skip = false; let last = [-999, -999]; const button = (e: Event): Element | null => (e.target instanceof Element ? e.target.closest('button') : null);
    const down = (e: PointerEvent): void => { on = button(e); skip = performance.now() < deaf.current && Math.hypot(e.clientX - last[0], e.clientY - last[1]) < 40 && e.target instanceof Element && !e.target.closest('.gen-pad') && !!root.current?.contains(e.target); last = [e.clientX, e.clientY]; if (skip) { e.stopPropagation(); e.preventDefault(); } };
    const click = (e: MouseEvent): void => { const b = button(e); if (e.detail > 0 && b && root.current?.contains(b) && (skip || on !== b)) { e.stopPropagation(); e.preventDefault(); } };
    window.addEventListener('pointerdown', down, true); window.addEventListener('click', click, true); return () => { window.removeEventListener('pointerdown', down, true); window.removeEventListener('click', click, true); };
  }, []);
  useEffect(() => { const down = (): void => { meant.current = undefined; }, up = (): void => { setTimeout(() => { pressing.current = false; }, 60); }; window.addEventListener('pointerdown', down, true); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up); return () => { window.removeEventListener('pointerdown', down, true); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); }; }, []);
  useEffect(() => { const o = free && !over && best && best.say.key !== 'hands/lay' ? best : null; engine.current?.point(o && !(o.act.own && !['hands/forage', 'hands/fire', 'life/carry'].includes(o.act.kind)) ? o.act.on : null); }, [ui]);
  const tip = stage === 'play' && ui ? tips.next(ui, (performance.now() - opened.current) / 1000, !!(building || over || passed || picked || placing || ui.asleep || ui.hint || ui.news || ui.danger), touch, walk) : null; const told0 = tips.now(); const showTap = told0 === 'tap'; const meansMake = tip ? tips.make() : null; const [lately, setLately] = useState<string | null>(null); useEffect(() => { if (told0) setLately(meansMake); }, [told0, meansMake]); /* also on the page behind Make, which hides the line */
  const spotOn = tip && ui && told0 !== 'tap' ? tips.at() : null; useEffect(() => { engine.current?.hintTap(showTap); }, [showTap]); useEffect(() => { if (!showTap) engine.current?.mark(spotOn, !!tip); }, [showTap, !!tip, spotOn, ui?.me && ui.v ? placeOf(ui.v.w as World, ui.me) : null]);
  /* a sign that has just been put up is asked for a name, once; one that stood there when the game was opened can be named on its card */
  const bare = stage === 'play' && ui?.v ? unnamed(ui.v.w as World)?.id ?? null : null; const signs = useRef<{ of: Session | null; asked: Set<string> }>({ of: null, asked: new Set() }); const [sign, setSign] = useState<ThingId | null>(null);
  useEffect(() => { if (stage !== 'play' || !ui?.v) return; const q = signs.current; if (q.of !== session.current) { q.of = session.current; q.asked = new Set(bare ? [bare] : []); return; } if (!bare || q.asked.has(bare) || building || over || passed || picked || placing) return; q.asked.add(bare); setSign(bare); setOver('name'); }, [stage, bare, building, over, passed, picked, placing, !!ui?.v]);
  const nameIt = (name: string): void => { const t = sign && engine.current?.world()?.things[sign]?.town; setOver(null); if (t) engine.current?.give('homes/name', { town: t, name }); };
  const nobody = ui?.nobody ?? null; const helper = useMemo(() => (ui?.me && ui.me.down !== null ? nearest(ui, ui.me) : null), [ui]);
  const press = (k: string, shift: boolean): boolean => {
    const e = engine.current; if (!e || !ui) return false; if (building) return mode.current?.key(k, shift) ?? true; const o = (i: number): void => { const q = steady.key(i, performance.now()); if (q) doIt(q); else if (steady.young(i, performance.now())) changed(); };
    if (k === 'escape') { if (depth) top.current(); else if (e.isWide()) e.wide(); else setOver('menu'); return true; } if (over || passed || speed) return false;
    const at = e.placing()?.at; if (at !== undefined) switch (k) { case 'arrowleft': e.moveTo(at - 1); return true; case 'arrowright': e.moveTo(at + 1); return true; case 'arrowup': e.moveTo(at - WIDE); return true; case 'arrowdown': e.moveTo(at + WIDE); return true; case 'e': case 'enter': e.here(); return true; case 'q': e.unplace(); return true; case 'tab': return false; }
    if (e.key(k, true)) return true; const busy = !!ui.doing;
    switch (k) {
      case 'e': case 'enter': if (k === 'enter' && e.enter()) return true; if (ui.away) e.home(); else if (free) o(0); return true; case 'q': if (busy) e.give('world/stop', 0); else if (free) o(1); return true;
      case 'r': case 't': case 'y': if (free) o(KEYS.indexOf(k.toUpperCase())); return true; case 'm': if (free && ui.make.length) setOver('make'); return true; case 'c': if (ui.me) e.pick(picked === ui.me.id ? null : ui.me.id); return true;
      case ' ': { const b = root.current?.querySelector<HTMLElement>('.gw-card button:not(.x), .ld-line button'); b?.focus(); return !!b; }
      case 'h': e.home(); return true; case 'o': if (ui.goal) e.look(ui.goal); return true; case 'f': if (free && rest.length) setOver('more'); return true; case 'tab': e.next(shift ? -1 : 1); return true; case 'n': setOver('news'); return true;
      case 'b': { const p = picked && e.world()?.people[picked as PersonId]; if (p && canBe(e, p)) e.be(p.id); else if (helper) e.be(helper.id); else build(); return true; }
      case 'g': { const go = picked && picked !== ui.me?.id ? goOf(e, picked) : null; if (go) lead(e, go); return true; }
      case 'v': e.wide(); return true; case '+': case '=': e.zoom(1); return true; case '-': e.zoom(-1); return true;
    }
    return false;
  };
  const pressed = useRef(press); pressed.current = press;
  useEffect(() => {
    const onButton = (e: KeyboardEvent): boolean => e.target instanceof HTMLElement && !!e.target.closest('button, input, a'); const writes = (e: KeyboardEvent): boolean => e.target instanceof HTMLInputElement;
    const down = (e: KeyboardEvent): void => { if (e.ctrlKey || e.metaKey || e.altKey || stageNow.current !== 'play') return; const k = e.key.toLowerCase(); if ((k === 'enter' || k === ' ') && onButton(e)) return; if (writes(e) && k !== 'escape') return; /* a name is being written */ if (e.repeat && !k.startsWith('arrow')) return; if (pressed.current(k, e.shiftKey)) e.preventDefault(); };
    const up = (e: KeyboardEvent): void => { engine.current?.key(e.key.toLowerCase(), false); };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  /* ---- the menu ---- */
  const leave = async (): Promise<void> => { const s = session.current; if (s) { engine.current?.rest(); if (!(await s.store(true))) setFailed(true); } };
  const file = (texts: [string, string][], name: string): void => {
    const called = `${name.toLowerCase().replace(/\W+/g, '-') || 'valley'}.json`; const text = JSON.stringify(texts); setKept('Making the copy');
    if ('genesisPhone' in window) { void Promise.resolve().then(() => navigator.clipboard.writeText(text)).then(() => setKept('Copied as text, to be pasted into a file'), () => setKept('This phone does not let the page make a copy. The valley itself is saved.')); return; } // the app has no downloads
    try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = called; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); setKept(`${called} is among the downloads`); } catch { setKept('No copy could be made. The valley itself is saved.'); }
  };
  useEffect(() => { if (over !== 'menu') setKept(null); }, [over]);
  const turn = (): void => { setFlip(ways.current.flip = !flip); mind(); }; const walkBy = (k: Walk): void => { setWalk(ways.current.walk = k); engine.current?.walkBy(k); mind(); }; const put = (k: Where): void => { setWhere(ways.current.place = k); mind(); };
  const byKeys = !touch; const pad = touch && walk === 'ring'; const makeable = ui?.make ?? [];

  return (
    <div className={`gw${flip ? ' flip' : ''}${touch ? ' touch' : ''}${ui && ui.dark > 0.5 ? ' night' : ''}`} ref={root} data-stage={stage} data-walk={walk} data-where={where} data-ring={pad && window.innerWidth < 640 ? 'on' : 'off'}>
      <style>{CSS}{BUTTONS_CSS}</style>
      <canvas ref={canvas} aria-label="The valley" /><div className="gw-tags" ref={labels} aria-hidden="true" />
      {stage === 'opening' && <p className="gw-wait">Opening the valley</p>}
      {stage === 'first' && first && <First first={first} who={who} choose={setWho} give={start} engine={engine.current} back={list.length ? () => void openIt(listed.current ?? list[0]) : undefined} />}
      {stage === 'play' && ui && building && session.current && engine.current && ui.v && <BuildMode ref={mode} e={engine.current} s={session.current} land={ui.v.land} keys={!touch} closed={planned} />}
      {stage === 'play' && ui && !building && <>
        <div className="gw-head">
          <button className="gw-time" onClick={() => setOver('news')} aria-label={`Day ${ui.day}, ${ui.hour}. What has happened`}><b>Day {ui.day}</b> {ui.hour}{ui.food && <span className={ui.food.low ? 'low' : ''}><b>{`${ui.food.name}:`}</b> <b>{fare(ui.food)}</b></span>}{ui.me && ui.me.health < 10 && <span className={`gw-health${ui.me.health <= 4 ? ' low' : ''}`} data-health={ui.me.health}>{ui.me.name}: health {ui.me.health} of 10<i><u style={{ width: `${ui.me.health * 10}%` }} /></i></span>}</button>
          <span className="gw-tools">
            {nobody !== 'left' && <button onClick={build} data-do="build" aria-label={PLAN.open} title={`${PLAN.open} (B)`}><Picture pic={ICONS['homes/plan']} scale={2} /></button>}
            <button onClick={() => engine.current?.wide()} aria-label={ui.reach === 'wide' ? 'Back down' : 'The whole valley'} title={ui.reach === 'wide' ? 'Back down (V)' : 'The whole valley (V)'}>{ui.reach === 'wide' ? <Icon of="near" /> : <Icon of="wide" />}</button>
            <button onClick={() => setOver('menu')} aria-label="Valley menu" title="Menu (Esc)"><Icon of="menu" /></button>
          </span>
          <div className="gw-lines">{/* what matters most is first: on a phone it is the only one to be seen, on a wide screen there are two */}
          {session.current?.elsewhere() && <button className="gw-goal bad" onClick={() => { if (listed.current) void openIt(listed.current); }}>This valley is open in another window, and it goes on there. Press here to go on with it in this one.</button>}
          {failed && !session.current?.elsewhere() && <p className="gw-goal bad">This could not be saved. The last good save is still there, and it is tried again.</p>}
          {ui.hint && <p className="gw-line" role="status">{ui.hint}</p>}
          {ui.got && !ui.hint && <p className="gw-line" data-got role="status">{ui.got}</p>}
          {ui.news && !passed && <button className={`gw-goal news${ui.news.weight === 3 ? ' big' : ''}`} role="status" data-news={ui.news.say.key} onClick={() => { const t = tradeOf(ui); if (t) engine.current!.pick(t); setOver(t ? 'trade' : 'news'); }}><span>{told(ui.news)}</span></button>}
          {ui.asleep && !nobody && <p className="gw-line">Everybody is asleep. The night goes by quickly.</p>}
          {!ui.asleep && ui.up.length > 0 && <p className="gw-line" data-up={ui.up.length}>{ui.up.length > 1 ? `${ui.up.length} others are` : `${ui.up[0]} is`} still up. Once everybody sleeps the night goes by quickly.</p>}
          {nobody === 'stands' && <p className="gw-line">Nobody here can walk right now.</p>}
          {ui.v && !passed && !picked && !over && !placing && PANELS.filter((q) => q.slot === 'line').map((q, i) => <Fragment key={i}><style>{q.css}</style><q.Show v={ui.v!} offers={ui.offers} goal={ui.goal} picked={null} give={engine.current!.give} pick={engine.current!.pick} open={setOver} words={words} Picture={Picture} /></Fragment>)}
          {tip && <p className="gw-goal tip" data-tip={tips.now() ?? undefined} role="status" onClick={() => tips.drop((performance.now() - opened.current) / 1000)}>{tip}</p>}
          {ui.goal && !passed && <button className="gw-goal" data-do="goal" onClick={() => engine.current?.look(ui.goal!)} title={byKeys ? 'Show where (O)' : undefined}><i aria-hidden="true" />{words(ui.goal.say)}</button>}
          </div>
        </div>
        {pad && ui.me && ui.me.down === null && engine.current && <WalkPad headingRef={engine.current.heading} onStart={() => {}} toward={(x, y) => headToward(x, y)} />}
        <div className={`gw-acts${picked ? ' under' : ''}`}>
          <div className="gw-side">
            {ui.me && ui.me.down !== null && nobody !== 'stands' && <><p className="gw-line">{ui.me.name} cannot walk.</p>{helper && <button className="main" onClick={() => engine.current?.be(helper.id)}><span>Be {helper.name}</span>{byKeys && <kbd>B</kbd>}</button>}</>}
            {ui.away && ui.me && !placing && <button className="main" onClick={() => engine.current?.home()}><span>Back to {ui.me.name}</span>{byKeys && <kbd>H</kbd>}</button>}
            {toDo && !placing && ui.doing && <div className="gw-doing"><span>{ui.doing.text}{ui.doing.k !== null && <em>{ui.doing.piece ?? `${Math.floor(ui.doing.k * 100)}% done`}</em>}{ui.doing.k !== null && <i><u key={ui.doing.piece} style={{ width: `${Math.round((ui.doing.now ?? ui.doing.k) * 100)}%` }} /></i>}{ui.doing.slow && <em className="slow">{ui.doing.slow}</em>}</span><button data-do="stop" data-key="KeyQ" onClick={() => engine.current?.give('world/stop', 0)}>{ui.doing.text === 'Asleep' ? 'Get up' : 'Stop'}{byKeys && <kbd>Q</kbd>}</button></div>}
            {placing && <div className="gw-put" data-why={placing.why?.key}><p>{placing.why ? words(placing.why) : `${words(placing.offer.say)}: it can go here.`}<small>{byKeys ? 'Click the ground, or use the arrows' : 'Tap the ground to move it'}</small></p><div><button data-do="unplace" onClick={() => engine.current?.unplace()}>Stop{byKeys && <kbd>Q</kbd>}</button><button className={placing.why ? 'no' : 'main'} aria-disabled={!!placing.why} data-do="here" onClick={() => engine.current?.here()}>Here{byKeys && <kbd>E</kbd>}</button></div></div>}
          </div>
          {free && <div className="gw-sq">
            {shown.map((o, i) => o && <Square key={i} slot={i} narrow={!pad && where === 'row' && window.innerWidth < 470} o={o} main={o === best} k={byKeys ? KEYS[i] : undefined} begun={begun(ui, o)} young={steady.young(i, performance.now())} hold={() => { pressing.current = true; meant.current = o; early.current = steady.young(i, performance.now()); }} act={(finger) => { if (!finger || !early.current) doIt((finger && meant.current) || o); else changed(); meant.current = undefined; }} />)}
            {rest.length > 0 && <Plain slot={BUTTONS - 1} id="more" name="More" pic={MORE} k={byKeys ? 'F' : undefined} young={steady.young(BUTTONS - 1, performance.now())} hold={() => { early.current = steady.young(BUTTONS - 1, performance.now()); }} act={(finger) => { if (!finger || !early.current) setOver('more'); else changed(); }} />}
            {makeable.length > 0 && <Plain slot={BUTTONS} id="make" name="Make" meant={!!meansMake} pic={MAKE} k={byKeys ? 'M' : undefined} act={() => setOver('make')} />}
          </div>}
        </div>
        <div className="gw-ring" ref={float} aria-hidden="true"><span /></div>
        {picked && ui.v && engine.current?.world() && !over && !passed && <Card ui={ui} picked={picked} e={engine.current!} keys={byKeys} name={(x) => { engine.current?.pick(null); setSign(x); setOver('name'); }} open={setOver} />}
        {over === 'trade' && picked && ui.v && <Sheet title={`Trade: ${townName(townAt(ui.v.w, picked))}`} close={() => setOver(null)}>{PANELS.filter((q) => q.slot === 'page').map((q, i) => <q.Show key={i} v={ui.v!} offers={ui.offers} goal={ui.goal} picked={picked} give={engine.current!.give} pick={engine.current!.pick} open={setOver} words={words} Picture={Picture} />)}{PANELS.filter((q) => q.slot === 'top').map((q, i) => <style key={i}>{q.css}</style>)}</Sheet>}
        {nobody === 'left' && <Again e={engine.current!} s={session.current!} />}
        {over === 'more' && <Sheet title="What can be done here" close={() => setOver(null)}><div className="gb-grid">{rest.map((o) => <Square key={words(o.say)} o={o} begun={begun(ui, o)} act={() => { setOver(null); doIt(o); }} />)}</div></Sheet>}
        {over === 'name' && <Sheet title="A name for this town" close={() => setOver(null)}><style>{NAMING_CSS}</style><Naming keys={byKeys} give={nameIt} close={() => setOver(null)} /></Sheet>}
        {over === 'make' && <Sheet title="Make something" close={() => setOver(null)}>{makeable.some((o) => o.act.kind === 'homes/mark') && <p className="gb-told">What is built here is only marked at first, and costs nothing in the hands. {ui.v && ask.life.met(ui.v.w as World) ? 'The camp' : 'Whoever is near'} brings what it takes.</p>}<div className="gb-grid">{inOrder(makeable).map((o) => <Square key={makes(o) + words(o.say)} o={o} begun={begun(ui, o)} meant={makes(o) === lately} act={() => { setLately(null); make(o); }} />)}</div>{!makeable.length && <p className="gw-none">Nothing can be made right now.</p>}</Sheet>}
        {over === 'news' && <Sheet title="What has happened" close={() => setOver(null)}><NewsList news={[...(session.current?.w.news ?? [])].filter((n) => n.weight >= 2).slice(-8).reverse()} /></Sheet>}
        {passed && <Sheet title={passed.days > 1 ? `${passed.days} days went by` : passed.days === 1 ? 'A day went by' : 'Some hours went by'} close={() => setPassed(null)}><NewsList news={account(passed.news)} /><div className="gw-row"><button className="main" onClick={() => setPassed(null)}>Go on</button></div></Sheet>}
      </>}
      {stage === 'passing' && passing && <div className="gw-mid" role="status"><h2>While nobody was here</h2><p>{passing[1] > 1 ? `Day ${Math.max(1, passing[0])} of ${passing[1]}` : 'The hours go by'}</p><span className="gw-bar"><u style={{ width: `${Math.round((passing[0] / passing[1]) * 100)}%` }} /></span></div>}
      {stage === 'lost' && lost && <div className="gw-mid" role="alert"><h2>{lost.name} cannot be opened</h2>
        <p>{lost.why === 'newer' ? 'A newer version of the game wrote it. It will open again once the game is up to date. Nothing of it has been changed.' : 'All its copies are damaged. Nothing was deleted.'}</p>
        <div className="gw-row">{lost.texts.length > 0 && <button className="quiet" onClick={() => file(lost.texts, lost.name)}>Keep it as a file{kept && <small role="status">{kept}</small>}</button>}{list.filter((x) => x.id !== lost.id).slice(0, 1).map((x) => <button key={x.id} className="quiet" onClick={() => void openIt(x)}>Open {x.name}</button>)}<button className="main" onClick={() => { setLost(null); setStage('first'); }}>A new valley</button></div></div>}
      {over === 'menu' && stage === 'play' && <Sheet title={session.current?.name ?? 'Genesis'} close={() => setOver(null)}><div className="gw-list">
        <button onClick={() => setOver('how')}><span>How to</span></button>
        {touch && <Choice title="How to walk" name="walk" now={walk} pick={walkBy} of={[['ring', 'Ring in the corner'], ['thumb', 'Ring under the thumb'], ['finger', 'Hold the ground']]} />}
        <Choice title="Where the buttons are" name="where" now={where} pick={put} of={[['row', 'In a row'], ['column', 'On the side'], ['curve', 'In a curve']]} />
        {touch && <button onClick={turn} data-do="flip"><span>{flip ? 'Buttons on the right' : 'Buttons on the left'}</span><small>{flip ? 'The ring goes to the left' : 'The ring goes to the right'}</small></button>}
        <button onClick={() => void leave().then(begin)}><span>A new valley</span><small>{session.current?.name} can be opened again</small></button>
        {list.filter((x) => x.id !== session.current?.id).slice(0, 6).map((x) => <button key={x.id} onClick={() => void leave().then(() => openIt(x))}><span>Open {x.name}</span></button>)}
        {session.current && <button onClick={() => { const s = session.current!; const t = s.texts(); file([[s.id, t.log], [`${s.id}-copy`, t.state]], s.name); }}><span>Keep a copy as a file</span>{kept && <small role="status">{kept}</small>}</button>}
      </div>{byKeys && <p className="gw-keys">Arrows or WASD walk · E, Q, R, T and Y press the buttons, F opens More and M opens Make · Tab picks the next person, or the next place in the whole valley, and Enter goes there · C opens the card of whoever is played · B plays as the person on the card, or plans the town when no card is open, G walks to them · Space goes to the buttons of a card, Tab goes through them · K goes to the work of a town, J and a number picks a job, 1 to 9 answer a question or give an order · H goes back to whoever is played · O shows what comes next · V shows the whole valley · + and − go nearer and farther · N shows what has happened · Esc closes. While a place is picked: arrows move it, E puts it there, Q stops</p>}</Sheet>}
      {over === 'how' && stage === 'play' && <Sheet title="How to" close={() => setOver(null)}><dl className="gw-how">{HOW.filter(([, , thumb]) => touch || !thumb).map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl></Sheet>}
      {speed && <Speed onClose={() => setSpeed(false)} phone={phone.current ?? undefined} />}
    </div>
  );
}

/** The town whose trade a line of news is about, if two have just been joined: that of whoever is played, or else the first of the two. */
function tradeOf(ui: Ui): TownId | null { const n = ui.news; const w = ui.v?.w as World | undefined; if (!w || !n?.say.key.startsWith('trade/joined')) return null; const mine = ui.me && (ui.me.stays ?? ui.me.town); const l = (Object.keys(w.towns) as TownId[]).filter((t) => w.towns[t].land === n.land && ask.trade.joined(w, t).length); return l.find((t) => t === mine) ?? l.find((t) => heartOf(w, w.towns[t]) === n.at) ?? null; }
const told = (n: News): string => words(n.say) + (n.why ? ` ${words(n.why)}` : '');
const canBe = (e: Engine, p: Person): boolean => { const w = e.world(); return !!w && !p.by && p.down === null && isGrown(w, p); };
/** Where the button of a card leads: right up to it, or as near as the part it belongs to says. */
type Leads = { to: Cell; say: string; note?: string; who?: PersonId; give?: Parameters<Engine['give']> };
const lead = (e: Engine, go: Leads): void => { if (go.give) { e.give(...go.give); e.pick(null); } else if (go.who) e.goSee(go.who); else e.walkTo(go.to); };
function goOf(e: Engine, picked: NonNullable<Picked>): Leads | null {
  const w = e.world(), v = e.view(); if (!w || !v) return null; for (const q of PANELS) { const to = q.go?.(v, picked); if (to !== undefined) return to; }
  const p = w.people[picked as PersonId], x = w.things[picked as ThingId], t = w.towns[picked as `t${number}`]; if (p) { const me = v.me; if (!me || (p.land === me.land && apart2(placeOf(w, me), placeOf(w, p)) <= SPEAKS && sideOf(w, me.land, placeOf(w, me)) === sideOf(w, me.land, placeOf(w, p)))) return null; const calls = p.land === me.land && p.down === null && isGrown(w, p) && p.id !== me.id && !(p.squad && p.squad === me.squad) && apart2(placeOf(w, me), placeOf(w, p)) > 64; /* too far off to be asked along from here: `lead` has no button then */ return { to: e.beside(p), who: p.id, say: `Go to ${p.name}`, ...(calls && { note: 'to ask them along' }) }; } const to = t ? t.at : x ? whereIs(w, x) : null; if (to === null) return null; const me = v.me; return { to: me ? ask.boar.before(w, v.land, placeOf(w, me), to) : to, say: 'Go there' }; // never onto the boar's ground
}
/** Whoever is nearest and can walk. */
function nearest(ui: Ui, me: Person): Person | null {
  const w = ui.v?.w; if (!w) return null; const at = placeOf(w, me); let best: Person | null = null, bd = Infinity; for (const p of peopleOf(w)) { if (p === me || p.by || p.down !== null || !isGrown(w, p)) continue; const d = p.land === me.land ? apart2(placeOf(w, p), at) : 1e9; if (d < bd) { bd = d; best = p; } } return best;
}
/** How much of a piece of work that was left has been done already. */
const begun = (ui: Ui, o: Offer): number => { const w = ui.v?.w; return w && ui.me && o.act.need ? Math.floor(howFar(w as World, ui.me, o.act).k * 100) : 0; };
/** The same thing to do among what can be done now: with the same words, at the same place if there are two, or the very same act whose words have changed meanwhile, as when a fire has burnt low. */
function still(now: readonly Offer[], o: Offer): Offer | undefined {
  const what = (q: Offer): unknown => (q.give?.d as { what?: string } | null | undefined)?.what; const act = (q: Offer): boolean => q.act.kind === o.act.kind && q.act.on === o.act.on && q.act.data === o.act.data && q.give?.k === o.give?.k && what(q) === what(o);
  const same = now.filter((q) => words(q.say) === words(o.say)); return same.find(act) ?? now.find(act) ?? same[0];
}
/** At the lower edge of what can be moved up: a sign that it goes on, for as long as it does. */
function Below({ of }: { of: { readonly current: HTMLElement | null } }) {
  const [more, setMore] = useState(false); useEffect(() => { const el = of.current; if (!el) return; const f = (): void => setMore(el.scrollHeight - el.scrollTop - el.clientHeight > 8); f(); const o = new ResizeObserver(f); o.observe(el); for (const c of el.children) o.observe(c); el.addEventListener('scroll', f, { passive: true }); return () => { o.disconnect(); el.removeEventListener('scroll', f); }; });
  return <div className="gw-below" aria-hidden="true" hidden={!more}><span onClick={() => { const el = of.current; el?.scrollBy({ top: el.clientHeight * 0.7, behavior: 'smooth' }); }}>More below</span></div>;
}
/** Three ways of one thing, side by side, the one that counts marked. */
function Choice<T extends Walk | Where>({ title, name, now, pick, of }: { title: string; name: string; now: T; pick(k: T): void; of: readonly (readonly [T, string])[] }) {
  return <div className="gw-choice" role="radiogroup" aria-label={title}><h3>{title}</h3><div>{of.map(([k, text]) => <button key={k} role="radio" aria-checked={now === k} data-do={`${name}-${k}`} onClick={() => pick(k)}><Sketch of={k} /><span>{text}</span></button>)}</div></div>;
}
/** A small phone with a ring, a finger or the buttons in it. */
const DOTS: Record<Walk | Where, readonly (readonly [number, number])[]> = { ring: [], thumb: [], finger: [], row: [[13, 38], [19, 38], [25, 38], [13, 32], [19, 32], [25, 32]], column: [[25, 38], [25, 32], [25, 26], [25, 20], [19, 38], [19, 32]], curve: [[25, 38], [19, 38], [25, 32], [13, 37], [19, 31], [23, 25]] };
const Sketch = ({ of }: { of: Walk | Where }) => <svg viewBox="0 0 34 46" width="34" height="46" aria-hidden="true" shapeRendering="crispEdges"><rect x="3" y="1" width="28" height="44" fill="#4b3a35" /><rect x="5" y="4" width="24" height="38" fill="#8ed09f" />
  {of === 'ring' && <circle cx="12" cy="35" r="5" fill="#fdf8ef" stroke="#c23a4b" strokeWidth="2" shapeRendering="auto" />}{of === 'thumb' && <><circle cx="18" cy="25" r="6" fill="#fdf8ef" stroke="#c23a4b" strokeWidth="2" shapeRendering="auto" /><path d="M17 23h3v12h5v7h-11v-9h3z" fill="#f1d0ae" stroke="#4b3a35" /></>}
  {of === 'finger' && <><path d="M8 34h2M11 30h2M14 26h2M17 22h2" stroke="#fdf8ef" strokeWidth="2" /><path d="M20 15h3v10h5v7h-11v-8h3z" fill="#f1d0ae" stroke="#4b3a35" /></>}{DOTS[of].map(([x, y]) => <rect key={`${x} ${y}`} x={x - 2} y={y - 2} width="5" height="5" fill="#f4e8d0" stroke="#4b3a35" />)}</svg>;
const NewsList = ({ news }: { news: News[] }): ReactNode => (news.length ? <ul className="gw-news">{news.map((n, i) => <li key={i}><small>Day {Math.floor((n.t + 1200) / 14400) + 1}</small>{told(n)}</li>)}</ul> : <p className="gw-none">Nothing new.</p>);

/** A panel over everything but the edge of the valley. The keys stay in it until it is closed. */
function Sheet({ title, close, children }: { title: string; close(): void; children: ReactNode }) {
  const el = useRef<HTMLElement>(null); useEffect(() => { const l = el.current?.querySelectorAll<HTMLElement>('button'); if (!el.current?.contains(document.activeElement)) (l?.[1] ?? l?.[0])?.focus({ preventScroll: true }); }, []);
  const keep = (e: ReactKey): void => { if (e.key !== 'Tab' && e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; const l = [...(el.current?.querySelectorAll<HTMLElement>('button, input') ?? [])]; if (!l.length) return; e.preventDefault(); const i = l.indexOf(document.activeElement as HTMLElement); const d = e.key === 'ArrowUp' || e.shiftKey ? -1 : 1; l[(i + d + l.length) % l.length].focus(); };
  return <div className="gw-over" onPointerDown={(e) => { if (e.target === e.currentTarget) close(); }}><section ref={el} role="dialog" aria-label={title} onKeyDown={keep}><header><h2>{title}</h2><button className="x" onClick={close} aria-label="Close"><Icon of="close" /></button></header>{children}<Below of={el} /></section></div>;
}
/** Somebody or something, as it is just now. */
function Card({ ui, picked, e, keys, name, open }: { ui: Ui; picked: NonNullable<Picked>; e: Engine; keys: boolean; name(sign: ThingId): void; open: PanelProps['open'] }) {
  const v = ui.v!; const w = e.world()!; const p = w.people[picked as PersonId]; const x = w.things[picked as ThingId]; const town = w.towns[picked as `t${number}`];
  const pile = !!x && x.id === pileOf(w); const isTown = !!town || (!!x && isStore(x)); const box = useRef<HTMLElement>(null); useLayoutEffect(() => { const el = box.current; if (!el) return; const f = (): void => e.clear(el.getBoundingClientRect()); const t = setTimeout(f, 30); const s = new ResizeObserver(f); s.observe(el); return () => { clearTimeout(t); s.disconnect(); e.clear(null); }; }, [picked]); const props: PanelProps = { v, offers: ui.offers, goal: ui.goal, picked, give: e.give, pick: e.pick, open, words, Picture }; const [all, setAll] = useState(false); useEffect(() => setAll(false), [picked]);
  const line = p && (p.down !== null ? 'Cannot walk' : p === ui.me ? 'Played right now' : p.plan ? words(p.plan.why) : 'Nothing to do right now');
  /* once a button of the card has been reached by the keys, Tab goes through them and leaves the valley alone */ const keep = (k: ReactKey): void => { if (k.key !== 'Tab') return; const l = [...(box.current?.querySelectorAll<HTMLElement>('button, input') ?? [])].filter((b) => b.offsetParent); if (!l.length) return; k.preventDefault(); k.stopPropagation(); l[(l.indexOf(document.activeElement as HTMLElement) + (k.shiftKey ? -1 : 1) + l.length) % l.length].focus(); }; const den = x?.kind === 'wolves/den';
  const title = p ? p.name : town ? townName(town) : pile ? 'The pile at the camp' : x ? thingName(x) : ''; const of = x && x.town && !pile && (isTown || x.kind === 'homes/sign') ? w.towns[x.town] : null; // whose basket, store or sign it is, once it has a name
  const own = isTown ? townAt(w, picked) : undefined; const gold = own ? goldIn(w, own.id) : null; if (!p && !x && !town) return null; const go = goOf(e, picked);
  return (
    <aside ref={box} className={`gw-card${all ? ' all' : ''}`} role="dialog" aria-label={title} onKeyDown={keep}>
      <header>{p && <span className="gw-face"><Picture pic={cardPic(lookOf(w, p), p.trait, ask.traits.level(w, p.id))} scale={2} crop={[-11, -30, 22, 32]} /></span>}
        <div><h2>{title}{gold !== null && <span className="tg" data-gold={gold}><Picture pic={goodPic('gold')} scale={2} /><b>{gold}</b></span>}</h2>{p && <p>{TRAIT[p.trait].name}, level {ask.traits.level(w, p.id)}{w.towns[p.stays ?? p.town]?.name ? ` · ${w.towns[p.stays ?? p.town].name}` : ''}</p>}{of?.name && <p>{of.name}</p>}{line && <p className="now">{line}</p>}{den && <p className="now">{x.n.shut ? 'Shut with stones. The wolves cannot get in.' : 'The wolves sleep here by day.'}</p>}</div>
        <button className="x" onClick={() => e.pick(null)} aria-label="Close"><Icon of="close" /></button></header>
      {isTown && PANELS.filter((q) => q.slot === 'top').map((q, i) => <div key={i}><q.Show {...props} /></div>)}{PANELS.filter((q) => q.slot === (isTown ? 'town' : 'card')).map((q, i) => <div key={i}><q.Show {...props} /></div>)}{PANELS.filter((q) => q.css).map((q, i) => <style key={i}>{q.css}</style>)}
      {x?.kind === 'homes/sign' && x.town && w.towns[x.town] && !w.towns[x.town].name && <><p>No name is on it yet, so this is still a camp.</p><button className="main" data-do="name-sign" onClick={() => name(x.id)}>Name it</button></>}
      <button className="gw-andmore" data-do="and-more" onClick={() => setAll(true)}>And more</button>
      <Below of={box} />
      {(!p || p !== ui.me) && <div className="gw-row">
        {ui.me && ui.me.down === null && ui.me.land === v.land && go && <button className={go.give ? 'main' : 'quiet'} data-do={go.give ? 'from-card' : undefined} onClick={() => lead(e, go)}><span>{go.say}{go.note && <small>{go.note}</small>}</span>{keys && <kbd>G</kbd>}</button>}
        {p && canBe(e, p) && <button className="main" onClick={() => e.be(p.id)}><span>Be {p.name}</span>{keys && <kbd>B</kbd>}</button>}</div>}
    </aside>
  );
}

/* ---- the first screen ---- */
const GIFT: Record<Trait, string> = { adventurous: 'Walks faster', hardy: 'Hunger slows them less', charismatic: 'Others near them work faster' };
/** What a gift gives, and what it costs, with somebody who has it. */
const Gift = ({ t, d }: { t: Trait; d: Dressed }) => <><Picture pic={cardPic(d, t, 1)} scale={2} crop={[-9, -29, 19, 30]} /><span><b>{TRAIT[t].name}</b><small>{GIFT[t]}</small><small className="but">But: {ABOUT[t].price.replace(/^./, (c) => c.toLowerCase())}</small></span></>;
function First({ first, who, choose, give, engine, back }: { first: ReturnType<typeof preview>; who: 0 | 1 | null; choose(i: 0 | 1): void; give(t: Trait): void; engine: Engine | null; back?: () => void }) {
  const el = useRef<HTMLElement>(null); useLayoutEffect(() => { const s = el.current; if (!s) return; const f = (): void => engine?.lift(window.innerWidth >= 900 ? 0 : s.offsetHeight); f(); const o = new ResizeObserver(f); o.observe(s); return () => o.disconnect(); }, [engine, first]);
  const [trait, setTrait] = useState<Trait | null>(null); useEffect(() => { if (who !== null && trait) give(trait); }, [who, trait]);
  const look = (i: 0 | 1) => lookOf(first.w, first.two[i]);
  return (
    <section className="gw-first" ref={el}>
      <h1>Two people in a valley</h1><p>Nothing is built yet, and something lies between them. Choose one of them and a gift, and the day begins.</p>
      <h2 id="gw-who">{trait && who === null ? 'Who gets it, and the day begins' : 'Who to play'}</h2>
      <div className="gw-two" role="radiogroup" aria-labelledby="gw-who">{([0, 1] as const).map((i) => <button key={i} role="radio" aria-checked={who === i} onClick={() => choose(i)}><Picture pic={cardPic(look(i), who === i && trait ? trait : null, 1)} scale={3} crop={[-12, -30, 24, 33]} /><span className={first.two[i].name.length > 7 ? 'long' : undefined}>{first.two[i].name}</span></button>)}</div>
      <h2 id="gw-gift">{who === null ? 'A gift for them' : `A gift for ${first.two[who].name}, and the day begins`}</h2>
      <div className="gw-gifts" role="radiogroup" aria-labelledby="gw-gift">{TRAITS.map((t) => <button key={t} role="radio" aria-checked={trait === t} onClick={() => setTrait(t)}><Gift t={t} d={look(who ?? 0)} /></button>)}</div>
      {back && <div className="gw-small"><button onClick={back}>Back to the last valley</button></div>}
    </section>
  );
}
/** Nobody lives here any more: two more come into the same valley. */
function Again({ e, s }: { e: Engine; s: Session }) {
  const names = useMemo(() => firstNames(s.w.seed, Math.floor(s.w.t / 14400) + 1), [s]); const [who, setWho] = useState<0 | 1>(0);
  const come = (trait: Trait): void => { s.give('life/begin-again', { names, who, trait }, 'u0'); s.run(1); const p = peopleOf(s.w)[who]; if (p) { s.give('world/be', p.id); s.run(1); e.play(s, mapOf, true); void s.store(true); } };
  return <div className="gw-mid" role="dialog" aria-label="Nobody lives here"><h2>Nobody lives in this valley any more</h2><p>What was built still stands. Two more people are on their way.</p>
    <div className="gw-row">{([0, 1] as const).map((i) => <button key={i} className={who === i ? 'main' : 'quiet'} aria-pressed={who === i} onClick={() => setWho(i)}>{names[i]}</button>)}</div>
    <div className="gw-gifts">{TRAITS.map((t) => <button key={t} onClick={() => come(t)}><Gift t={t} d={lookOf(s.w, { look: who, born: -400 } as Person)} /></button>)}</div></div>;
}
const LINES = { wide: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', near: 'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5', menu: 'M4 7h16M4 12h16M4 17h16', close: 'M6 6l12 12M18 6L6 18' };
const Icon = ({ of }: { of: keyof typeof LINES }) => <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={LINES[of]} /></svg>;

const CSS = `
.gw { --l: max(12px, env(safe-area-inset-left)); --r: max(12px, env(safe-area-inset-right)); --t: max(12px, env(safe-area-inset-top)); --b: max(18px, env(safe-area-inset-bottom)); --paper: rgba(253,248,239,.94);
  position: relative; width: 100%; height: 100%; overflow: hidden; background: #3f7f66; color: #413a55; font: 16px/1.35 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; -webkit-user-select: none; user-select: none; -webkit-tap-highlight-color: transparent; }
.gw *, .gw *::before { box-sizing: border-box; } .gw > canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; touch-action: none; }
.gw h1, .gw h2, .gw p { margin: 0; } .gw h2 { font-size: 18px; line-height: 1.25; }
.gw button { font: inherit; font-weight: 600; color: inherit; min-height: 48px; min-width: 48px; border: 0; border-radius: 12px; background: #efe6d6; cursor: pointer; touch-action: manipulation; padding: 6px 14px; text-align: left; }
.gw button.main { background: #1f7a5e; color: #fff; } .gw button.quiet { background: var(--paper); } .gw button.no { background: #e6dfd0; color: #5f5872; cursor: default; } .gw button:focus-visible { outline: 3px solid #f0c75e; outline-offset: 2px; }
.gw small { display: block; font-size: 13px; font-weight: 400; } .gw kbd { font: 600 12px/1 ui-monospace, monospace; opacity: .8; border: 1px solid currentColor; border-radius: 4px; padding: 3px 5px; margin-left: 10px; }
.gw-wait { position: absolute; left: 50%; top: 45%; transform: translate(-50%, -50%); color: #fdf8ef; }
.gw-tags { position: absolute; inset: 0; pointer-events: none; overflow: hidden; } .gw-tag { position: absolute; left: 0; top: 0; white-space: nowrap; font-weight: 650; font-size: 15px; color: #fdf8ef; text-shadow: 0 0 3px #28233a, 0 1px 3px #28233a, 0 0 8px rgba(40,35,58,.6); }
.gw-tag.far::after { content: ''; position: absolute; left: var(--u); top: var(--v); width: var(--d); height: 2px; margin-top: -1px; background: #fdf8ef; box-shadow: 0 0 0 1px rgba(40,35,58,.6); transform-origin: 0 50%; transform: rotate(var(--a)); }
.gw-tag.who { color: #413a55; background: var(--paper); text-shadow: none; padding: 2px 9px; border-radius: 9px; font-size: 14px; }
.gw-head { position: absolute; z-index: 4; left: var(--l); right: var(--r); top: var(--t); display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 8px; pointer-events: none; } .gw-head > * { pointer-events: auto; }
.gw button.gw-time { background: var(--paper); font-weight: 400; padding: 5px 12px 6px; flex: 0 1 auto; min-width: 0; max-width: calc(100% - 168px); } .gw-tools { margin-left: auto; } .gw-time span { display: block; font-size: 13.5px; line-height: 1.3; color: #5f5872; } .gw-time span b { font-weight: inherit; white-space: nowrap; } .gw-time span.low { color: #b3372f; font-weight: 600; }
.gw-tools { display: flex; gap: 8px; } .gw .gw-tools button { background: var(--paper); padding: 0; display: grid; place-items: center; }
.gw-head p { flex: 0 1 auto; max-width: 420px; width: fit-content; margin-right: auto; padding: 7px 14px; border-radius: 10px; background: var(--paper); pointer-events: none; } .gw-head p.news { background: #f0c75e; } .gw-head p.bad { background: #b3372f; color: #fff; }
.gw-lines { flex: 1 1 100%; display: flex; flex-direction: column; align-items: flex-start; gap: 10px; --long: min(420px, 100%); } .gw-lines > * { max-width: var(--long) !important; }
.gw-lines > :not(style, :has(> .ld-told)) ~ :not(style, :has(> .ld-told)) ~ :not(style, :has(> .ld-told)) { display: none; } .gw .gw-head .gw-lines { pointer-events: none; } .gw-lines > * { pointer-events: auto; } 
.gw .gw-head button.gw-goal { max-width: 100%; width: fit-content; padding: 7px 14px; border-radius: 10px; font-weight: 400; background: var(--paper); } .gw .gw-head button.news { background: #f0c75e; } .gw-head p.tip { background: rgba(40,35,58,.82); color: #fdf8ef; font-size: 15px; pointer-events: auto; }
.gw-goal i { display: inline-block; width: 9px; height: 9px; margin-right: 9px; background: #f0c75e; border: 2px solid #a87a1e; transform: rotate(45deg); }
.gw-acts { position: absolute; z-index: 5; inset: 0; pointer-events: none; } .gw-side { position: absolute; right: var(--in); bottom: var(--b); width: 300px; display: flex; flex-direction: column; gap: 8px; align-items: stretch; } .gw-side > * { pointer-events: auto; } .gw[data-ring=on] .gw-side { width: min(300px, calc(100% - 172px)); }
.gw .gw-side button { display: flex; align-items: center; justify-content: space-between; min-height: 52px; box-shadow: 0 2px 8px rgba(31,28,45,.18); } .gw-line { padding: 7px 14px; border-radius: 10px; background: var(--paper); pointer-events: none; }
.gw-put { padding: 9px 12px 12px; border-radius: 12px; background: var(--paper); box-shadow: 0 2px 8px rgba(31,28,45,.18); } .gw-put p { line-height: 1.25; } .gw-put small { color: #5f5872; } .gw-put > div { display: flex; gap: 8px; margin-top: 8px; } .gw .gw-put button { flex: 1; justify-content: center; box-shadow: none; } .gw .gw-put button:not(.main):not(.no) { background: #efe6d6; }
.gw-ring { position: absolute; z-index: 3; display: none; left: -64px; top: -64px; width: 128px; height: 128px; border-radius: 50%; background: rgba(253,248,239,.5); border: 2px solid rgba(65,58,85,.35); pointer-events: none; } .gw-ring span { position: absolute; left: 36px; top: 36px; width: 52px; height: 52px; border-radius: 50%; background: #c23a4b; border: 3px solid #fdf8ef; box-shadow: 0 2px 8px rgba(31,28,45,.35); } .gw-health i { display: block; height: 7px; width: 100%; min-width: 90px; margin: 2px 0 1px; border-radius: 4px; overflow: hidden; background: #ddd5c5; } .gw-health.low u { background: #b3372f; }
.gw-choice h3 { margin: 6px 0 6px; font-size: 15px; } .gw-choice > div { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; } .gw .gw-choice button { display: flex; flex-direction: column; align-items: center; gap: 5px; padding: 8px 4px; text-align: center; font-size: 14px; line-height: 1.2; }
.gw-doing { display: flex; align-items: center; gap: 10px; padding: 6px 6px 6px 14px; border-radius: 12px; background: var(--paper); } .gw-doing > span { flex: 1; } .gw .gw-doing button { min-height: 48px; box-shadow: none; background: #efe6d6; } .gw-doing em { display: block; font-style: normal; font-size: 14px; color: #5f5872; } .gw-doing i, .gw-bar { display: block; height: 10px; margin-top: 5px; border-radius: 5px; background: #ddd5c5; overflow: hidden; } .gw u { display: block; height: 100%; background: #2f7f68; border-radius: 5px; transition: width .2s linear; }
.gw-card { position: absolute; z-index: 6; background: #fdf8ef; border-radius: 16px; padding: 12px 14px; display: grid; gap: 8px; box-shadow: 0 4px 18px rgba(31,28,45,.25); left: 12px; right: 12px; bottom: calc(var(--b) + 150px); max-height: 62%; overflow: auto; }
.gw-below { position: sticky; bottom: 0; z-index: 1; height: 0; pointer-events: none; } .gw-below span { pointer-events: auto; cursor: pointer; position: absolute; bottom: 4px; left: 50%; transform: translateX(-50%); padding: 3px 12px; border-radius: 12px; background: #1f7a5e; color: #fdf8ef; font-size: 13px; line-height: 18px; white-space: nowrap; } .gw-below span::after { content: ' \\25BE'; } .gw-card > .gw-below { bottom: 58px; margin-top: -8px; } .gw-below[hidden] { display: none; }
.gw-card > div:empty, .gw-card:not(.all) .gw-rest, .gw-card.all .gw-brief, .gw-card.all > .gw-andmore, .gw-card:not(:has(.gw-rest)) > .gw-andmore { display: none; } .gw .gw-card > button.gw-andmore { justify-self: start; background: none; min-height: 44px; margin: -6px 0 -6px -14px; color: #1f7a5e; } .gw-card header { display: flex; gap: 12px; align-items: flex-start; } .gw-card > header { position: sticky; top: -12px; z-index: 2; margin: -12px -14px 0; padding: 12px 14px 4px; background: #fdf8ef; } .gw-card { scroll-padding: 90px 0 84px; } .gw-card header > div { flex: 1; min-width: 0; } .gw-card h2, .gw-card header p, .gw-first h1 { overflow-wrap: anywhere; } .gw-card header p { color: #5f5872; font-size: 15px; } .gw-card header p.now { color: #2f7f68; } .gw-face { background: #8ed09f; border-radius: 10px; padding: 3px; flex: none; }
.gw button.x { background: none; padding: 0; display: grid; place-items: center; margin: -8px -8px -12px 0; color: #6a6380; flex: none; } .gw-card button.main { display: flex; justify-content: center; align-items: center; min-height: 50px; }
.gw-over { position: absolute; inset: 0; z-index: 8; background: rgba(40,35,58,.35); display: flex; align-items: flex-end; justify-content: center; } .gw-over section { width: 100%; max-width: 520px; max-height: calc(100% - 60px); overflow: auto; background: #fdf8ef; border-radius: 18px 18px 0 0; padding: 14px 16px calc(var(--b) + 4px); } .gw-over header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
.gw-list { display: grid; gap: 8px; } .gw .gw-list button { width: 100%; background: #efe6d6; } .gw .gw-list button.no { background: #ece7de; } .gw-list small { color: #5f5872; } .gw-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; } .gw .gw-row button { flex: 1; text-align: center; } .gw-card .gw-row { margin-top: 0; } .gw-card > .gw-row:last-child { position: sticky; z-index: 1; bottom: -12px; margin: 0 -14px -12px; padding: 8px 14px 12px; background: #fdf8ef; box-shadow: 0 -2px 0 0 #e3d2b2; } .gw .gw-row button.quiet { background: #efe6d6; } .gw-keys { margin-top: 12px !important; font-size: 14px; color: #5f5872; }
.gw-how { margin: 0; display: grid; gap: 10px; } .gw-how dt { font-weight: 600; } .gw-how dd { margin: 0; color: #5f5872; }
.gw-news { list-style: none; margin: 0; padding: 0; } .gw-news li { padding: 8px 0; border-top: 1px solid #e6dfd0; } .gw-news li:first-child { border: 0; } .gw-news small, .gw-none { color: #5f5872; }
.gw-mid { position: absolute; z-index: 7; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(430px, calc(100% - 32px)); max-height: calc(100% - 32px); overflow: auto; padding: 20px; border-radius: 16px; background: #fdf8ef; } .gw-mid p { margin-top: 8px; }
.gw-first { position: absolute; z-index: 5; left: 0; right: 0; bottom: 0; background: #fdf8ef; border-radius: 18px 18px 0 0; padding: 14px 24px calc(var(--b) - 4px); box-shadow: 0 -4px 18px rgba(31,28,45,.2); max-height: 72%; overflow: auto; }
.gw-first h1 { font-size: 23px; line-height: 1.2; } .gw-first > p { color: #5f5872; } .gw-first h2 { font-size: 16px; margin: 12px 0 6px; } .gw-two, .gw-gifts { display: grid; gap: 8px; grid-template-columns: 1fr 1fr; } .gw-gifts { grid-template-columns: 1fr; }
.gw .gw-two button { display: flex; align-items: center; justify-content: center; gap: 6px; background: #8ed09f; padding: 6px 8px; font-size: 17px; } .gw-two button span { min-width: 0; overflow-wrap: anywhere; } .gw-two button .long { font-size: 14px; } .gw-two button canvas { flex: none; margin-left: -6px; } .gw .gw-gifts button { display: flex; align-items: center; gap: 12px; padding: 2px 12px 2px 8px; } .gw-gifts canvas { flex: none; } .gw-gifts small { font-size: 14px; line-height: 1.25; color: #5f5872; } .gw-gifts small.but { color: #8a4a22; } .gw button[aria-checked=true] { box-shadow: 0 0 0 3px #1f7a5e; }
.gw-small { display: flex; gap: 8px; margin-top: 10px; } .gw .gw-small button { background: none; color: #2f7f68; padding: 0 8px; margin-left: -8px; }
.gw.flip .gen-pad { left: auto; right: max(14px, env(safe-area-inset-right)); } .gw.flip .gw-side { right: auto; left: max(12px, env(safe-area-inset-left)); }
@media (max-width: 899px) { .gw:has(.gw-card) .gw-goal { display: none; } .gw-lines > :not(style, :has(> .ld-told)) ~ :not(style) { display: none; } .gw-lines:has(> .gw-goal, > .gw-line) > :has(> .ld-told) { display: none; } .gw .gw-lines > :is(button, p) { font-size: 14px; line-height: 1.3; min-height: 44px; padding: 5px 12px; align-content: center; } .gw .gw-lines > .news span { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; } .gw .gw-lines > .news.big span { -webkit-line-clamp: 4; } .gw button.gw-time { padding: 5px 9px 6px; } .gw-time span { font-size: 12.5px; letter-spacing: -.1px; }
  .gw.touch .gw-acts.under { display: none; } }
@media (min-width: 900px) { .gw-card { left: auto; right: var(--r); bottom: auto; top: calc(var(--t) + 60px); width: 330px; max-height: calc(100% - 330px); } .gw:not(.flip)[data-where=column] .gw-card { right: calc(var(--r) + 2 * (var(--w) + var(--g)) + 8px); } .gw-first { left: 24px; right: auto; bottom: auto; top: 50%; transform: translateY(-50%); width: 380px; border-radius: 18px; padding-bottom: 18px; max-height: calc(100% - 32px); } .gw .gw-two button { gap: 6px; padding: 6px 8px; font-size: 17px; } .gw-over { align-items: center; } .gw-over section { border-radius: 18px; max-width: 460px; padding-bottom: 18px; } }
@media (max-height: 560px) { .gw-card { left: auto; right: var(--r); width: 320px; bottom: auto; top: calc(var(--t) + 56px); max-height: calc(100% - 80px); } }
`;
