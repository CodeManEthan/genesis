/* The game's page: the canvas, a little of everything over it, and what is saved when. What runs is `engine.ts`, what is kept is `session.ts`; here are the words and the buttons. */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKey, type ReactNode } from 'react';
import { WalkPad } from '../../WalkPad.tsx';
import { connectPhone, type PhoneBridge } from '../../phone-bridge.ts';
import { apart2, doneKey, isGrown, peopleOf, placeOf, steered, whereIs } from '../core.ts';
import { fare, pileOf } from '../parts/life/larder.ts';
import { firstNames } from '../parts/life/words.ts';
import { standingPic } from '../parts/hands/art.ts';
import { PANELS } from '../parts/panels.ts';
import { TRAITS, type News, type Offer, type Person, type PersonId, type ThingId, type Trait } from '../types.ts';
import { clock as real } from './clock.ts';
import { lookOf } from './crowd.ts';
import { makeEngine, type Engine, type Picked, type Ui } from './engine.ts';
import { headToward } from './ground.ts';
import { Picture } from './Picture.tsx';
import { mapOf, newGame, openGame, preview, remember, worlds, type Listed, type Lost, type Passed, type Session } from './session.ts';
import { Speed, measured } from './Speed.tsx';
import { makeSteady } from './steady.ts';
import { HOW, makeTips } from './tips.ts';
import type { PanelProps } from './types.ts';
import { TRAIT, jobOf, thingName, words } from './words.ts';

export { Speed } from './Speed.tsx';

type Stage = 'opening' | 'first' | 'play' | 'passing' | 'lost';
type Over = 'menu' | 'more' | 'news' | 'how' | null;
const params = (): URLSearchParams => new URLSearchParams(window.location.search);
const touchOnly = (): boolean => window.matchMedia('(hover: none) and (pointer: coarse)').matches;
const TWICE = 350; // milliseconds in which a second tap belongs to the first
const calm = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const seedOf = (s: string): number => (/^\d{1,10}$/.test(s) ? Number(s) >>> 0 : [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261));

/** `whole`: the page is all there is, as in the phone app and the one-page file, so `/speed` has to be behind a button. */
export default function TheGame({ whole = false }: { whole?: boolean }) {
  const root = useRef<HTMLDivElement>(null); const canvas = useRef<HTMLCanvasElement>(null); const labels = useRef<HTMLDivElement>(null);
  const engine = useRef<Engine | null>(null); const session = useRef<Session | null>(null); const phone = useRef<PhoneBridge | null>(null); const drawn = useRef<(() => void)[]>([]); const listed = useRef<Listed | null>(null);
  const [stage, setStage] = useState<Stage>('opening'); const [ui, setUi] = useState<Ui | null>(null); const [over, setOver] = useState<Over>(null); const [speed, setSpeed] = useState(() => whole && params().has('speed'));
  const [list, setList] = useState<Listed[]>([]); const [lost, setLost] = useState<Lost | null>(null); const [passing, setPassing] = useState<[number, number] | null>(null); const [passed, setPassed] = useState<Passed | null>(null); const [first, setFirst] = useState<ReturnType<typeof preview> | null>(null);
  const [who, setWho] = useState<0 | 1 | null>(null); const [failed, setFailed] = useState(false); const [flip, setFlip] = useState(false); const [touch] = useState(touchOnly); const [kept, setKept] = useState<string | null>(null); const [steady] = useState(() => makeSteady((o) => words(o.say))); const pressing = useRef(false); const hidden = useRef(true); const deaf = useRef(0); const answered = useRef(0); const known = useRef(new Set<string>()); const flipped = useRef(false); const opened = useRef(0); const stageNow = useRef(stage); stageNow.current = stage;

  /* ---- one game, and the next ---- */
  const go = useCallback((s: Session, slow: boolean): void => { session.current = s; setLost(null); setPassed(null); setOver(null); setStage('play'); opened.current = performance.now(); engine.current?.play(s, mapOf, slow); }, []);
  /** What this phone keeps of its own: which thumb walks, and which hints have been given. */
  const mind = useCallback((): void => { void phone.current?.save('page', JSON.stringify({ flip: flipped.current, known: [...known.current] })).catch(() => setFailed(true)); }, []);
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
    const e = makeEngine({ canvas: canvas.current!, labels: labels.current!, calm: calm(), ui: (u) => { setUi(u); setFailed(u.trouble); }, open: () => setOver(null), chose: (id) => setWho(id === firstNow.current?.two[1].id ? 1 : 0), drawn: () => { phone.current?.started(); drawn.current.splice(0).forEach((f) => f()); } });
    engine.current = e; const p = connectPhone(); phone.current = p; let gone = false;
    p.onLeaving(async () => { if (stageNow.current !== 'play') return; e.rest(); await session.current?.store(true); });
    void (async () => { const l = await worlds(p); const look = await p.load('page').catch(() => null); if (gone) return; try { const x = JSON.parse(look?.text ?? '{}') as { flip?: boolean; known?: unknown }; setFlip(flipped.current = !!x.flip); if (Array.isArray(x.known)) for (const k of x.known) known.current.add(String(k)); } catch { /* as it was */ } setList(l); if (l.length) await openIt(l[0]); else begin(); })();
    const hide = (): void => { e.stop(); if (stageNow.current === 'play' && session.current) { e.rest(); session.current.parting(); void session.current.store(true); } };
    const seen = (): void => { if (document.hidden) { hide(); return; } if (!session.current && listed.current && stageNow.current === 'passing') { setPassing(null); void openIt(listed.current); return; } e.start(); void away(); };
    const size = new ResizeObserver(() => e.size()); size.observe(root.current!); document.addEventListener('visibilitychange', seen); window.addEventListener('pagehide', hide); const blur = (): void => e.clearKeys(); window.addEventListener('blur', blur);
    if (params().get('check') === '1') { const g = ((window as { __genesis?: object }).__genesis ??= {}); Object.assign(g, { engine: e, session: () => session.current, world: () => e.world(), steered: () => (e.world() ? steered(e.world()!)[0] ?? null : null) }); }
    return () => { gone = true; size.disconnect(); document.removeEventListener('visibilitychange', seen); window.removeEventListener('pagehide', hide); window.removeEventListener('blur', blur); e.close(); engine.current = null; };
  }, [away, begin, openIt]);
  const firstNow = useRef(first); firstNow.current = first;
  useEffect(() => { if (!speed) phone.current?.onHandover(() => { const t = session.current && stageNow.current === 'play' ? session.current.texts() : { log: '', state: '' }; return { log: t.log, state: measured ? `${t.state}\n${measured}` : t.state }; }); engine.current?.cover(speed); if (speed) phone.current?.started(); }, [speed]);

  /* ---- what lies on top, and the way back ---- */
  const picked = ui?.picked ?? null; const depth = speed ? 1 : over ? 1 : passed ? 1 : picked ? 1 : 0; const top = useRef<() => void>(() => {});
  top.current = () => { if (speed) setSpeed(false); else if (over) setOver(null); else if (passed) setPassed(null); else if (picked) engine.current?.pick(null); };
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
  const toDo = !!ui && ui.reach !== 'wide' && !ui.away && ui.me?.down === null; const free = toDo && !ui.doing;
  const { own: shown, rest } = useMemo(() => { const r = steady.show(free ? ui.offers : [], performance.now(), pressing.current, !free || hidden.current || (!pressing.current && performance.now() < answered.current)); hidden.current = !free; return r; }, [ui]);
  /** A press means what the button said when it was pressed. What is no longer in reach is said, not done. */
  const doIt = (o: Offer | undefined): void => { const e = engine.current; if (!o || !e) return; const l = still(ui?.offers ?? [], o); deaf.current = performance.now() + TWICE; answered.current = performance.now() + 2500; if (l) e.act(l); else e.say('That is out of reach from here.', 3); };
  const meant = useRef<Offer | undefined>(undefined);
  /* After a press the buttons change at once, and what was under the finger is something else: the second half of a double tap, in the same spot, does nothing. Nor does a finger that came down on another button, or on none, than the one it is lifted from. The ring is always free. */
  useEffect(() => {
    let on: Element | null = null; let skip = false; let last = [-999, -999]; const button = (e: Event): Element | null => (e.target instanceof Element ? e.target.closest('button') : null);
    const down = (e: PointerEvent): void => { on = button(e); skip = performance.now() < deaf.current && Math.hypot(e.clientX - last[0], e.clientY - last[1]) < 40 && e.target instanceof Element && !e.target.closest('.gen-pad') && !!root.current?.contains(e.target); last = [e.clientX, e.clientY]; if (skip) { e.stopPropagation(); e.preventDefault(); } };
    const click = (e: MouseEvent): void => { const b = button(e); if (e.detail > 0 && b && root.current?.contains(b) && (skip || on !== b)) { e.stopPropagation(); e.preventDefault(); } };
    window.addEventListener('pointerdown', down, true); window.addEventListener('click', click, true); return () => { window.removeEventListener('pointerdown', down, true); window.removeEventListener('click', click, true); };
  }, []);
  useEffect(() => { const down = (): void => { meant.current = undefined; }, up = (): void => { setTimeout(() => { pressing.current = false; }, 60); }; window.addEventListener('pointerdown', down, true); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up); return () => { window.removeEventListener('pointerdown', down, true); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); }; }, []);
  useEffect(() => { const o = free && !over && shown[0] && !shown[0].whyNot && shown[0].say.key !== 'hands/lay' ? shown[0] : null; engine.current?.point(o && !(o.act.own && !['hands/forage', 'hands/fire', 'life/carry'].includes(o.act.kind)) ? o.act.on : null); }, [ui]);
  const tip = stage === 'play' && ui ? tips.next(ui, (performance.now() - opened.current) / 1000, !!(over || passed || picked || ui.asleep || ui.hint || ui.news), touch) : null;
  const nobody = ui?.nobody ?? null; const helper = useMemo(() => (ui?.me && ui.me.down !== null ? nearest(ui, ui.me) : null), [ui]);
  const press = (k: string, shift: boolean): boolean => {
    const e = engine.current; if (!e || !ui) return false; const o = (i: number): void => doIt(shown[i]);
    if (k === 'escape') { if (depth) top.current(); else setOver('menu'); return true; } if (over || passed || speed) return false;
    if (e.key(k, true)) return true; const busy = !!ui.doing;
    switch (k) {
      case 'e': case 'enter': if (k === 'enter' && e.enter()) return true; if (ui.away) e.home(); else if (free) o(0); return true; case 'q': if (busy) e.give('world/stop', 0); else if (free) o(1); return true;
      case 'h': e.home(); return true; case 'o': if (ui.goal) e.look(ui.goal); return true; case 'f': if (free && rest.length) setOver('more'); return true; case 'tab': e.next(shift ? -1 : 1); return true; case 'n': setOver('news'); return true;
      case 'b': { const p = picked && e.world()?.people[picked as PersonId]; if (p && canBe(e, p)) e.be(p.id); else if (helper) e.be(helper.id); return true; }
      case 'g': { const w = e.world(); if (!w || !picked) return true; const p = w.people[picked as PersonId], x = w.things[picked as ThingId]; if ((p || x) && p !== ui.me) e.walkTo(p ? e.beside(p) : whereIs(w, x)); return true; }
      case 'v': e.wide(); return true; case '+': case '=': e.zoom(1); return true; case '-': e.zoom(-1); return true;
    }
    return false;
  };
  const pressed = useRef(press); pressed.current = press;
  useEffect(() => {
    const onButton = (e: KeyboardEvent): boolean => e.target instanceof HTMLElement && !!e.target.closest('button, input, a');
    const down = (e: KeyboardEvent): void => { if (e.ctrlKey || e.metaKey || e.altKey || stageNow.current !== 'play') return; const k = e.key.toLowerCase(); if ((k === 'enter' || k === ' ') && onButton(e)) return; if (e.repeat && !k.startsWith('arrow')) return; if (pressed.current(k, e.shiftKey)) e.preventDefault(); };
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
  const turn = (): void => { setFlip(flipped.current = !flip); mind(); };
  const byKeys = !touch;

  return (
    <div className={`gw${flip ? ' flip' : ''}${touch ? ' touch' : ''}`} ref={root} data-stage={stage}>
      <style>{CSS}</style>
      <canvas ref={canvas} aria-label="The valley" /><div className="gw-tags" ref={labels} aria-hidden="true" />
      {stage === 'opening' && <p className="gw-wait">Opening the valley</p>}
      {stage === 'first' && first && <First first={first} who={who} choose={setWho} give={start} engine={engine.current} speed={whole ? () => setSpeed(true) : undefined} back={list.length ? () => void openIt(listed.current ?? list[0]) : undefined} />}
      {stage === 'play' && ui && <>
        <div className="gw-head">
          <button className="gw-time" onClick={() => setOver('news')} aria-label={`Day ${ui.day}, ${ui.hour}. What has happened`}><b>Day {ui.day}</b> {ui.hour}{ui.food && <span className={ui.food.short ? 'low' : ''}>{ui.food.name}: {fare(ui.food)}</span>}</button>
          <span className="gw-tools">
            <button onClick={() => engine.current?.wide()} aria-label={ui.reach === 'wide' ? 'Back down' : 'The whole valley'} title={ui.reach === 'wide' ? 'Back down (V)' : 'The whole valley (V)'}>{ui.reach === 'wide' ? <Icon of="near" /> : <Icon of="wide" />}</button>
            <button onClick={() => setOver('menu')} aria-label="Valley menu" title="Menu (Esc)"><Icon of="menu" /></button>
          </span>
          {ui.goal && !passed && <button className="gw-goal" onClick={() => engine.current?.look(ui.goal!)} title={byKeys ? 'Show where (O)' : undefined}><i aria-hidden="true" />{words(ui.goal.say)}</button>}
          {session.current?.elsewhere() && <button className="gw-goal bad" onClick={() => { if (listed.current) void openIt(listed.current); }}>This valley is open in another window, and it goes on there. Press here to go on with it in this one.</button>}
          {failed && !session.current?.elsewhere() && <p className="gw-goal bad">This could not be saved. The last good save is still there, and it is tried again.</p>}
          {ui.news && !passed && <button className="gw-goal news" role="status" onClick={() => setOver('news')}>{told(ui.news)}</button>}
          {tip && <p className="gw-goal tip" role="status" onClick={() => tips.drop((performance.now() - opened.current) / 1000)}>{tip}</p>}
        </div>
        {touch && ui.me && ui.me.down === null && engine.current && <WalkPad headingRef={engine.current.heading} onStart={() => {}} toward={(x, y) => headToward(x, y)} />}
        <div className={`gw-acts${picked ? ' under' : ''}`}>
          {ui.hint && <p className="gw-line" role="status">{ui.hint}</p>}
          {ui.asleep && !nobody && <p className="gw-line">Everybody is asleep. The night goes by.</p>}
          {nobody === 'stands' && <p className="gw-line">Nobody here can walk just now.</p>}
          {ui.me && ui.me.down !== null && nobody !== 'stands' && <><p className="gw-line">{ui.me.name} cannot walk.</p>{helper && <button className="main" onClick={() => engine.current?.be(helper.id)}><span>Be {helper.name}</span>{byKeys && <kbd>B</kbd>}</button>}</>}
          {ui.away && ui.me && <button className="main" onClick={() => engine.current?.home()}><span>Back to {ui.me.name}</span>{byKeys && <kbd>H</kbd>}</button>}
          {toDo && (ui.doing ? <div className="gw-doing"><span>{ui.doing.text}{ui.doing.k !== null && <em>{Math.floor(ui.doing.k * 100)}% done</em>}{ui.doing.k !== null && <i><u style={{ width: `${Math.round(ui.doing.k * 100)}%` }} /></i>}</span><button onClick={() => engine.current?.give('world/stop', 0)}>{ui.doing.text === 'Asleep' ? 'Get up' : 'Stop'}{byKeys && <kbd>Q</kbd>}</button></div>
            : <>{shown.map((o, i) => <Act key={i} o={o} main={i === 0} hint={byKeys ? 'EQ'[i] : ''} begun={begun(ui, o)} hold={() => { pressing.current = true; meant.current = o; }} act={(finger) => { doIt((finger && meant.current) || o); meant.current = undefined; }} />)}{rest.length > 0 && <button className="quiet" onClick={() => setOver('more')}><span>More</span>{byKeys && <kbd>F</kbd>}</button>}</>)}
        </div>
        {picked && ui.v && engine.current?.world() && !over && !passed && <Card ui={ui} picked={picked} e={engine.current!} keys={byKeys} />}
        {nobody === 'left' && <Again e={engine.current!} s={session.current!} />}
        {over === 'more' && <Sheet title="What can be done here" close={() => setOver(null)}><div className="gw-list">{rest.map((o, i) => <Act key={words(o.say)} o={o} begun={begun(ui, o)} act={() => { setOver(null); doIt(o); }} />)}</div></Sheet>}
        {over === 'news' && <Sheet title="What has happened" close={() => setOver(null)}><NewsList news={[...(session.current?.w.news ?? [])].filter((n) => n.weight >= 2).slice(-8).reverse()} /></Sheet>}
        {passed && <Sheet title={passed.days > 1 ? `${passed.days} days went by` : passed.days === 1 ? 'A day went by' : 'Some hours went by'} close={() => setPassed(null)}><NewsList news={passed.news.slice(-8)} /><div className="gw-row"><button className="main" onClick={() => setPassed(null)}>Go on</button></div></Sheet>}
      </>}
      {stage === 'passing' && passing && <div className="gw-mid" role="status"><h2>While nobody was here</h2><p>{passing[1] > 1 ? `Day ${Math.max(1, passing[0])} of ${passing[1]}` : 'The hours go by'}</p><span className="gw-bar"><u style={{ width: `${Math.round((passing[0] / passing[1]) * 100)}%` }} /></span></div>}
      {stage === 'lost' && lost && <div className="gw-mid" role="alert"><h2>{lost.name} cannot be opened</h2>
        <p>{lost.why === 'newer' ? 'A newer version of the game wrote it. It will open again once the game is up to date. Nothing of it has been changed.' : 'None of its copies is whole. What there is has been left where it is.'}</p>
        <div className="gw-row">{lost.texts.length > 0 && <button className="quiet" onClick={() => file(lost.texts, lost.name)}>Keep it as a file{kept && <small role="status">{kept}</small>}</button>}{list.filter((x) => x.id !== lost.id).slice(0, 1).map((x) => <button key={x.id} className="quiet" onClick={() => void openIt(x)}>Open {x.name}</button>)}<button className="main" onClick={() => { setLost(null); setStage('first'); }}>A new valley</button></div></div>}
      {over === 'menu' && stage === 'play' && <Sheet title={session.current?.name ?? 'Genesis'} close={() => setOver(null)}><div className="gw-list">
        <button onClick={() => void leave().then(begin)}><span>A new valley</span><small>{session.current?.name} is kept</small></button>
        {list.filter((x) => x.id !== session.current?.id).slice(0, 6).map((x) => <button key={x.id} onClick={() => void leave().then(() => openIt(x))}><span>Open {x.name}</span></button>)}
        <button onClick={() => setOver('how')}><span>How to</span></button>
        {touch && <button onClick={turn}><span>Walk with the {flip ? 'left' : 'right'} thumb</span></button>}
        {session.current && <button onClick={() => { const s = session.current!; const t = s.texts(); file([[s.id, t.log], [`${s.id}-copy`, t.state]], s.name); }}><span>Keep a copy as a file</span>{kept && <small role="status">{kept}</small>}</button>}
        {whole && <button onClick={() => { setOver(null); void leave().then(() => setSpeed(true)); }}><span>Test the drawing speed</span><small>How fast it draws on this machine</small></button>}
      </div>{byKeys && <p className="gw-keys">Arrows or WASD walk · E and Q do what the buttons say, F shows the rest · Tab picks the next person, B goes on as them, G walks to them, H goes back to whoever is walking · O shows what comes next · V the whole valley · + and − nearer and farther · N what has happened · Esc closes</p>}</Sheet>}
      {over === 'how' && stage === 'play' && <Sheet title="How to" close={() => setOver(null)}><dl className="gw-how">{HOW.filter(([, , thumb]) => touch || !thumb).map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl></Sheet>}
      {speed && <Speed onClose={() => setSpeed(false)} phone={phone.current ?? undefined} />}
    </div>
  );
}

const told = (n: News): string => words(n.say) + (n.why ? ` ${words(n.why)}` : '');
const canBe = (e: Engine, p: Person): boolean => { const w = e.world(); return !!w && !p.by && p.down === null && isGrown(w, p); };
/** Whoever is nearest and can walk. */
function nearest(ui: Ui, me: Person): Person | null {
  const w = ui.v?.w; if (!w) return null; const at = placeOf(w, me); let best: Person | null = null, bd = Infinity; for (const p of peopleOf(w)) { if (p === me || p.by || p.down !== null || !isGrown(w, p)) continue; const d = p.land === me.land ? apart2(placeOf(w, p), at) : 1e9; if (d < bd) { bd = d; best = p; } } return best;
}
/** How much of a piece of work that was left has been done already. */
const begun = (ui: Ui, o: Offer): number => { const w = ui.v?.w; return w && ui.me && o.act.need ? Math.floor((w.done[doneKey(ui.me, o.act)] ?? 0) / o.act.need) : 0; };
/** The same thing to do among what can be done now: with the same words, at the same place if there are two, or the very same act whose words have changed meanwhile, as when a fire has burnt low. */
function still(now: readonly Offer[], o: Offer): Offer | undefined {
  const what = (q: Offer): unknown => (q.give?.d as { what?: string } | null | undefined)?.what; const act = (q: Offer): boolean => q.act.kind === o.act.kind && q.act.on === o.act.on && q.act.data === o.act.data && q.give?.k === o.give?.k && what(q) === what(o);
  const same = now.filter((q) => words(q.say) === words(o.say)); return same.find(act) ?? now.find(act) ?? same[0];
}
function Act({ o, main, hint, begun = 0, hold, act }: { o: Offer; main?: boolean; hint?: string; begun?: number; hold?(): void; act(finger: boolean): void }) { // finger: a thumb or a mouse, and not a key on the button
  const cost = o.cost && Object.entries(o.cost).filter(([, n]) => n).map(([g, n]) => `${n} ${g}`).join(', '); const no = o.whyNot && words(o.whyNot);
  return <button className={no ? 'no' : main ? 'main' : 'quiet'} aria-disabled={!!no} onPointerDown={hold} onClick={(e) => act(e.detail > 0)}><span>{words(o.say)}{(no || cost || begun > 0) && <small>{no || [begun > 0 && `${begun}% done`, cost && `takes ${cost}`].filter(Boolean).join(', ')}</small>}</span>{hint && <kbd>{hint}</kbd>}</button>;
}
const NewsList = ({ news }: { news: News[] }): ReactNode => (news.length ? <ul className="gw-news">{news.map((n, i) => <li key={i}><small>Day {Math.floor((n.t + 1200) / 14400) + 1}</small>{told(n)}</li>)}</ul> : <p className="gw-none">Nothing out of the ordinary.</p>);

/** A panel over everything but the edge of the valley. The keys stay in it until it is closed. */
function Sheet({ title, close, children }: { title: string; close(): void; children: ReactNode }) {
  const el = useRef<HTMLElement>(null); useEffect(() => { const l = el.current?.querySelectorAll<HTMLElement>('button'); (l?.[1] ?? l?.[0])?.focus({ preventScroll: true }); }, []);
  const keep = (e: ReactKey): void => { if (e.key !== 'Tab' && e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; const l = [...(el.current?.querySelectorAll<HTMLElement>('button') ?? [])]; if (!l.length) return; e.preventDefault(); const i = l.indexOf(document.activeElement as HTMLElement); const d = e.key === 'ArrowUp' || e.shiftKey ? -1 : 1; l[(i + d + l.length) % l.length].focus(); };
  return <div className="gw-over" onPointerDown={(e) => { if (e.target === e.currentTarget) close(); }}><section ref={el} role="dialog" aria-label={title} onKeyDown={keep}><header><h2>{title}</h2><button className="x" onClick={close} aria-label="Close"><Icon of="close" /></button></header>{children}</section></div>;
}
/** Somebody or something, as it is just now. */
function Card({ ui, picked, e, keys }: { ui: Ui; picked: NonNullable<Picked>; e: Engine; keys: boolean }) {
  const v = ui.v!; const w = e.world()!; const p = w.people[picked as PersonId]; const x = w.things[picked as ThingId]; const town = w.towns[picked as `t${number}`];
  const pile = !!x && x.id === pileOf(w); const isStore = !!town || pile || Object.values(w.towns).some((t) => t.store === x?.id); const box = useRef<HTMLElement>(null); useLayoutEffect(() => { const el = box.current; if (!el) return; const f = (): void => e.clear(el.getBoundingClientRect()); const t = setTimeout(f, 30); const s = new ResizeObserver(f); s.observe(el); return () => { clearTimeout(t); s.disconnect(); e.clear(null); }; }, [picked]); const props: PanelProps = { v, offers: ui.offers, goal: ui.goal, picked, give: e.give, pick: e.pick, words, Picture };
  const line = p && (p.down !== null ? 'Down, and cannot walk' : p === ui.me ? 'Steered by hand just now' : p.plan ? words(p.plan.why) : 'Nothing to do just now'); const job = p && jobOf(p);
  const title = p ? p.name : town ? town.name : pile ? 'The pile at the camp' : isStore ? `The store of ${Object.values(w.towns).find((t) => t.store === x!.id)!.name}` : x ? thingName(x) : '';
  if (!p && !x && !town) return null;
  return (
    <aside ref={box} className="gw-card" role="dialog" aria-label={title}>
      <header>{p && <span className="gw-face"><Picture pic={standingPic(lookOf(w, p).key, lookOf(w, p).look, p.trait)} scale={2} crop={[-10, -28, 20, 30]} /></span>}
        <div><h2>{title}</h2>{p && <p>{TRAIT[p.trait].name}{job ? ` ${job}` : ''} · {w.towns[p.stays ?? p.town]?.name}</p>}{line && <p className="now">{line}</p>}</div>
        <button className="x" onClick={() => e.pick(null)} aria-label="Close"><Icon of="close" /></button></header>
      {PANELS.filter((q) => q.slot === (isStore ? 'town' : 'card')).map((q, i) => <div key={i}><q.Show {...props} /></div>)}{PANELS.filter((q) => q.css).map((q, i) => <style key={i}>{q.css}</style>)}
      {(!p || p !== ui.me) && <div className="gw-row">
        {ui.me && ui.me.down === null && ui.me.land === v.land && <button className="quiet" onClick={() => e.walkTo(p ? e.beside(p) : town ? town.at : whereIs(w, x!))}><span>Go there</span>{keys && <kbd>G</kbd>}</button>}
        {p && canBe(e, p) && <button className="main" onClick={() => e.be(p.id)}><span>Be {p.name}</span>{keys && <kbd>B</kbd>}</button>}</div>}
    </aside>
  );
}

/* ---- the first screen ---- */
const GIFT: Record<Trait, string> = { adventurous: 'Walks faster', hardy: 'Slowed less by hunger', charismatic: 'People like to come along' };
function First({ first, who, choose, give, engine, speed, back }: { first: ReturnType<typeof preview>; who: 0 | 1 | null; choose(i: 0 | 1): void; give(t: Trait): void; engine: Engine | null; speed?: () => void; back?: () => void }) {
  const el = useRef<HTMLElement>(null); useLayoutEffect(() => { const s = el.current; if (!s) return; const f = (): void => engine?.lift(window.innerWidth >= 900 ? 0 : s.offsetHeight); f(); const o = new ResizeObserver(f); o.observe(s); return () => o.disconnect(); }, [engine, first]);
  const [trait, setTrait] = useState<Trait | null>(null); useEffect(() => { if (who !== null && trait) give(trait); }, [who, trait]);
  const look = (i: 0 | 1) => lookOf(first.w, first.two[i]);
  return (
    <section className="gw-first" ref={el}>
      <h1>{first.begin.town}</h1><p>Two people in a valley, and what lies between them. Choose one of them and a gift, and the day begins.</p>
      <h2 id="gw-who">{trait && who === null ? 'Who gets it, and the day begins' : 'Who to walk with'}</h2>
      <div className="gw-two" role="radiogroup" aria-labelledby="gw-who">{([0, 1] as const).map((i) => <button key={i} role="radio" aria-checked={who === i} onClick={() => choose(i)}><Picture pic={standingPic(look(i).key, look(i).look, who === i ? trait ?? undefined : undefined)} scale={3} crop={[-11, -28, 22, 31]} /><span>{first.two[i].name}</span></button>)}</div>
      <h2 id="gw-gift">{who === null ? 'A gift for them' : `A gift for ${first.two[who].name}, and the day begins`}</h2>
      <div className="gw-gifts" role="radiogroup" aria-labelledby="gw-gift">{TRAITS.map((t) => <button key={t} role="radio" aria-checked={trait === t} onClick={() => setTrait(t)}><b>{TRAIT[t].name}</b><small>{GIFT[t]}</small></button>)}</div>
      {(speed || back) && <div className="gw-small">{back && <button onClick={back}>Back to the last valley</button>}{speed && <button onClick={speed}>Test the drawing speed</button>}</div>}
    </section>
  );
}
/** Nobody lives here any more: two more come into the same valley. */
function Again({ e, s }: { e: Engine; s: Session }) {
  const names = useMemo(() => firstNames(s.w.seed, Math.floor(s.w.t / 14400) + 1), [s]); const sites = mapOf(s.w, 'l0_0').sites; const n = Object.keys(s.w.towns).length; const [who, setWho] = useState<0 | 1>(0);
  const come = (trait: Trait): void => { s.give('life/begin-again', { town: sites[n % sites.length].name, names, who, trait }, 'u0'); s.run(1); const p = peopleOf(s.w)[who]; if (p) { s.give('world/be', p.id); s.run(1); e.play(s, mapOf, true); void s.store(true); } };
  return <div className="gw-mid" role="dialog" aria-label="Nobody lives here"><h2>Nobody lives in this valley any more</h2><p>What was built still stands. Two more people are on their way.</p>
    <div className="gw-row">{([0, 1] as const).map((i) => <button key={i} className={who === i ? 'main' : 'quiet'} aria-pressed={who === i} onClick={() => setWho(i)}>{names[i]}</button>)}</div>
    <div className="gw-gifts">{TRAITS.map((t) => <button key={t} onClick={() => come(t)}><b>{TRAIT[t].name}</b><small>{GIFT[t]}</small></button>)}</div></div>;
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
.gw-tag.place { font-size: 13px; font-weight: 600; } .gw-tag.who { color: #413a55; background: var(--paper); text-shadow: none; padding: 2px 9px; border-radius: 9px; font-size: 14px; }
.gw-head { position: absolute; z-index: 4; left: var(--l); right: var(--r); top: var(--t); display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 8px; pointer-events: none; } .gw-head > * { pointer-events: auto; }
.gw button.gw-time { background: var(--paper); font-weight: 400; padding: 5px 12px 6px; flex: 0 1 auto; min-width: 0; max-width: calc(100% - 112px); } .gw-tools { margin-left: auto; } .gw-time span { display: block; font-size: 13.5px; line-height: 1.3; text-wrap: balance; color: #5f5872; } .gw-time span.low { color: #b3372f; font-weight: 600; }
.gw-tools { display: flex; gap: 8px; } .gw .gw-tools button { background: var(--paper); padding: 0; display: grid; place-items: center; }
.gw-head p { flex: 0 1 auto; max-width: 420px; width: fit-content; margin-right: auto; padding: 7px 14px; border-radius: 10px; background: var(--paper); pointer-events: none; } .gw-head p.news { background: #f0c75e; } .gw-head p.bad { background: #b3372f; color: #fff; }
.gw-head p { order: 2; } .gw-head p + p { flex-basis: auto; } .gw-head::after { content: ''; order: 1; flex-basis: 100%; height: 0; margin-top: -8px; } .gw .gw-head button.gw-goal { order: 2; flex: 0 1 auto; max-width: 420px; width: fit-content; margin-right: auto; padding: 7px 14px; border-radius: 10px; font-weight: 400; background: var(--paper); } .gw .gw-head button.news { background: #f0c75e; } .gw-head p.tip { background: rgba(40,35,58,.82); color: #fdf8ef; font-size: 15px; pointer-events: auto; }
.gw-goal i { display: inline-block; width: 9px; height: 9px; margin-right: 9px; background: #f0c75e; border: 2px solid #a87a1e; transform: rotate(45deg); }
.gw-acts { position: absolute; z-index: 5; right: max(24px, env(safe-area-inset-right)); bottom: var(--b); width: 300px; display: flex; flex-direction: column; gap: 8px; align-items: stretch; pointer-events: none; } .gw-acts > * { pointer-events: auto; } .gw.touch .gw-acts { width: min(300px, calc(100% - 184px)); }
.gw .gw-acts button { display: flex; align-items: center; justify-content: space-between; min-height: 52px; box-shadow: 0 2px 8px rgba(31,28,45,.18); } .gw-line { padding: 7px 14px; border-radius: 10px; background: var(--paper); pointer-events: none; }
.gw-doing { display: flex; align-items: center; gap: 10px; padding: 6px 6px 6px 14px; border-radius: 12px; background: var(--paper); } .gw-doing > span { flex: 1; } .gw .gw-doing button { min-height: 48px; box-shadow: none; background: #efe6d6; } .gw-doing em { display: block; font-style: normal; font-size: 14px; color: #5f5872; } .gw-doing i, .gw-bar { display: block; height: 10px; margin-top: 5px; border-radius: 5px; background: #ddd5c5; overflow: hidden; } .gw u { display: block; height: 100%; background: #2f7f68; border-radius: 5px; transition: width .2s linear; }
.gw-card { position: absolute; z-index: 6; background: #fdf8ef; border-radius: 16px; padding: 12px 14px; display: grid; gap: 8px; box-shadow: 0 4px 18px rgba(31,28,45,.25); left: 12px; right: 12px; bottom: calc(var(--b) + 150px); max-height: 52%; overflow: auto; }
.gw-card > div:empty { display: none; } .gw-card header { display: flex; gap: 12px; align-items: flex-start; } .gw-card header > div { flex: 1; min-width: 0; } .gw-card header p { color: #5f5872; font-size: 15px; } .gw-card header p.now { color: #2f7f68; } .gw-face { background: #8ed09f; border-radius: 10px; padding: 3px; flex: none; }
.gw button.x { background: none; padding: 0; display: grid; place-items: center; margin: -8px -8px -12px 0; color: #6a6380; flex: none; } .gw-card button.main { display: flex; justify-content: center; align-items: center; min-height: 50px; }
.gw-over { position: absolute; inset: 0; z-index: 8; background: rgba(40,35,58,.35); display: flex; align-items: flex-end; justify-content: center; } .gw-over section { width: 100%; max-width: 520px; max-height: calc(100% - 60px); overflow: auto; background: #fdf8ef; border-radius: 18px 18px 0 0; padding: 14px 16px calc(var(--b) + 4px); } .gw-over header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
.gw-list { display: grid; gap: 8px; } .gw .gw-list button { width: 100%; background: #efe6d6; } .gw .gw-list button.no { background: #ece7de; } .gw-list small { color: #5f5872; } .gw-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; } .gw .gw-row button { flex: 1; text-align: center; } .gw-card .gw-row { margin-top: 0; } .gw .gw-row button.quiet { background: #efe6d6; } .gw-keys { margin-top: 12px !important; font-size: 14px; color: #5f5872; }
.gw-how { margin: 0; display: grid; gap: 10px; } .gw-how dt { font-weight: 600; } .gw-how dd { margin: 0; color: #5f5872; }
.gw-news { list-style: none; margin: 0; padding: 0; } .gw-news li { padding: 8px 0; border-top: 1px solid #e6dfd0; } .gw-news li:first-child { border: 0; } .gw-news small, .gw-none { color: #5f5872; }
.gw-mid { position: absolute; z-index: 7; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(430px, calc(100% - 32px)); max-height: calc(100% - 32px); overflow: auto; padding: 20px; border-radius: 16px; background: #fdf8ef; } .gw-mid p { margin-top: 8px; }
.gw-first { position: absolute; z-index: 5; left: 0; right: 0; bottom: 0; background: #fdf8ef; border-radius: 18px 18px 0 0; padding: 14px 24px calc(var(--b) - 4px); box-shadow: 0 -4px 18px rgba(31,28,45,.2); max-height: 72%; overflow: auto; }
.gw-first h1 { font-size: 23px; line-height: 1.2; } .gw-first > p { color: #5f5872; } .gw-first h2 { font-size: 16px; margin: 12px 0 6px; } .gw-two, .gw-gifts { display: grid; gap: 8px; grid-template-columns: 1fr 1fr; } .gw-gifts { grid-template-columns: 1fr; }
.gw .gw-two button { display: flex; align-items: center; gap: 12px; background: #8ed09f; padding: 6px 12px; font-size: 18px; } .gw .gw-gifts button { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; align-items: center; } .gw-gifts small { font-size: 14px; color: #5f5872; text-align: right; } .gw button[aria-checked=true] { box-shadow: 0 0 0 3px #1f7a5e; }
.gw-small { display: flex; gap: 8px; margin-top: 10px; } .gw .gw-small button { background: none; color: #2f7f68; padding: 0 8px; margin-left: -8px; }
.gw.flip .gen-pad { left: auto; right: max(14px, env(safe-area-inset-right)); } .gw.flip .gw-acts { right: auto; left: max(24px, env(safe-area-inset-left)); }
@media (max-width: 899px) { .gw.touch .gw-acts.under { display: none; } }
@media (min-width: 900px) { .gw-card { left: auto; right: var(--r); bottom: auto; top: calc(var(--t) + 60px); width: 330px; max-height: calc(100% - 330px); } .gw-first { left: 24px; right: auto; bottom: auto; top: 50%; transform: translateY(-50%); width: 380px; border-radius: 18px; padding-bottom: 18px; max-height: calc(100% - 32px); } .gw .gw-two button { gap: 6px; padding: 6px 8px; font-size: 17px; } .gw-over { align-items: center; } .gw-over section { border-radius: 18px; max-width: 460px; padding-bottom: 18px; } }
@media (max-height: 560px) { .gw-card { left: auto; right: var(--r); width: 320px; bottom: auto; top: calc(var(--t) + 56px); max-height: calc(100% - 80px); } }
`;
