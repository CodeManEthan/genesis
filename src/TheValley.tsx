/**
 * Genesis — the playable valley.
 *
 * Two people, twelve seasons, one choice in each, made by walking to the place
 * it happens. The rules are `seasons.ts` and the ground is `homestead.ts`; this
 * file walks, draws and says things, and decides nothing. What it keeps is a
 * seed and a log, and everything on the screen follows from those.
 *
 * No DOM at module scope: `astro build` imports this in Node.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  PAL, buildBird, drawBerryBush, drawBot, drawCairn, drawChild, drawHungryMark, drawLeanTo,
  drawSack, drawTilled, type BotAction, type Ctx,
} from './art.ts';
import { PLAIN_DAY, type Season } from './daytype.ts';
import { homesteadOf, pathTo, type Homestead, type PlaceId } from './homestead.ts';
import {
  buildGenesisScene, buildGenesisSceneSteps, invalidateVeg, makeAmbient, renderGenesis,
  type Ambient, type AvatarDraw, type GView, type GenesisScene, type SceneExtra,
} from './scene.ts';
import {
  CHILD_EATS, EATS, GOAL, HOUSE_COST, SEASONS, SEASON_NAMES, YEAR_NAMES, adultsOf, beds, blocked, decodeLog,
  dryRoom, encodeLog, grown, handsOf, liveSeason, lookAhead, playLog, seasonOfTurn, strangerAt, turnName,
  wentWrong, wholeFields, winterNeed, yearOfTurn,
  type Choice, type Entry, type Played, type SeasonReport, type Valley,
} from './seasons.ts';
import { emptySnapshot } from './timeline.ts';
import { hashSeed, isoX, isoY, type Vec2, type WorldSnapshot } from './types.ts';

/** Seconds a season lasts, left alone. */
const SEASON_SECONDS = 90;
const SPEEDS = [1, 4] as const;
/** What "next season" runs at, so the work is still seen to happen. */
const RUSH = 45;
const WALK = 4.6;
/** Standing this near a place is being at it. */
const AT = 2.3;
const COATS = ['#c9674f', '#5f8f6a', '#8a6db0', '#c79a3e', '#4f86a8', '#b0637f', '#6d7a45', '#9a6b4b'];
const ART_SEASON: Season[] = ['spring', 'summer', 'autumn', 'winter'];

const PLACE_NAME: Record<PlaceId, string> = {
  fire: 'Fire', meadow: 'Meadow', trees: 'Tree line', woods: 'Berry wood', road: 'Road',
};
const JOB_AT: Record<Exclude<Choice, 'hold'>, PlaceId> = {
  field: 'meadow', house: 'trees', child: 'fire', gather: 'woods',
};
const KNACK_SAYS = {
  fields: 'good with a field', timber: 'good with timber', woods: 'knows the woods', hardy: 'hardy',
} as const;
const SOIL = ['thin', 'fair', 'rich'];
const WOODS = ['sparse', 'fair', 'full'];

/** A person on the ground. Purely for looking at; the rules never see it. */
interface Body {
  gx: number;
  gy: number;
  faceRight: boolean;
  moving: boolean;
  phase: number;
}

interface World {
  h: Homestead;
  seed: number;
  scene: GenesisScene;
  sceneSeason: number;
  next: { season: number; steps: Generator<void, GenesisScene, void>; done: GenesisScene | null } | null;
  amb: Ambient;
  snap: WorldSnapshot;
  bodies: Map<string, Body>;
  me: { gx: number; gy: number; faceRight: boolean; moving: boolean; phase: number; still: number; path: Vec2[] };
  cam: Vec2;
  /** Seconds into this season. */
  at: number;
  rush: boolean;
  clock: number;
}

const bakeDay = (season: number) => ({ ...PLAIN_DAY, season: ART_SEASON[season] });
/** The scene's own passers-by do not belong in an empty valley. */
const quiet = (s: GenesisScene): GenesisScene => {
  s.pan = null;
  s.strike = null;
  s.fire = null;
  s.untamed = true;
  return s;
};
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
/** A steady scatter for idling feet, from an id and a beat. */
const jitter = (id: string, k: number) => ((hashSeed(`${id}:${k}`) >>> 8) % 1000) / 500 - 1;

function readUrl(): { seed: number; log: Entry[] } {
  let q: URLSearchParams | null = null;
  try {
    q = new URLSearchParams(window.location.search);
  } catch {
    /* no address to read */
  }
  const raw = q?.get('seed');
  const today = new Date().toISOString().slice(0, 10);
  const seed = raw && /^\d{1,10}$/.test(raw) ? Number(raw) >>> 0 : hashSeed(raw || today);
  return { seed, log: decodeLog(q?.get('log')) };
}
function writeUrl(seed: number, log: readonly Entry[]) {
  try {
    const q = new URLSearchParams(window.location.search);
    q.set('seed', String(seed));
    if (log.length) q.set('log', encodeLog(log));
    else q.delete('log');
    window.history.replaceState(null, '', `?${q}${window.location.hash}`);
  } catch {
    /* a saved file may not be allowed to change its own address */
  }
}

export default function TheValley() {
  const [start] = useState(readUrl);
  const [seed, setSeed] = useState(start.seed);
  const [log, setLog] = useState<Entry[]>(start.log);
  const [intro, setIntro] = useState(start.log.length === 0);
  const [speed, setSpeed] = useState(0);
  const [near, setNear] = useState<PlaceId | null>(null);
  const [hush, setHush] = useState<PlaceId | null>(null);
  const [news, setNews] = useState<SeasonReport | null>(null);
  const [verdict, setVerdict] = useState<string | null>(null);

  /** The one thing decided but not yet lived: this season's choice. */
  const [pending, setPending] = useState<Choice | null>(null);
  const [asked, setAsked] = useState(false);
  /** The season is nearly gone and nothing has been chosen. */
  const [late, setLate] = useState(false);

  const played: Played = useMemo(() => playLog(seed, log), [seed, log]);
  const { v, land } = played;
  const stranger = useMemo(() => strangerAt(v, land), [v, land]);
  const over = v.outcome !== 'playing';
  const s = seasonOfTurn(Math.min(v.n, SEASONS - 1));
  const year = yearOfTurn(Math.min(v.n, SEASONS - 1));
  /** What this season comes to with the choice made so far. */
  const ahead = useMemo(
    () => (over ? null : liveSeason(v, land, pending ?? 'hold', asked)),
    [v, land, pending, asked, over]
  );

  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labels = useRef(new Map<PlaceId, HTMLButtonElement>());
  const topRef = useRef<HTMLElement>(null);
  const footRef = useRef<HTMLDivElement>(null);
  const dial = useRef<HTMLElement>(null);
  const world = useRef<World | null>(null);
  const keys = useRef(new Set<string>());
  const [ready, setReady] = useState(false);

  /** Everything the frame loop reads, handed over rather than closed over. */
  const live = useRef({ v, land, pending, asked, over, s, speed, intro, ahead, stranger, near, news, late });
  live.current = { v, land, pending, asked, over, s, speed, intro, ahead, stranger, near, news, late };

  /* ---- the season turns --------------------------------------------------- */
  const turn = useRef(() => {});
  turn.current = () => {
    const c = pending ?? 'hold';
    const add: Entry[] = [];
    if (asked) add.push({ n: v.n, act: 'welcome', by: 'p1' });
    add.push({ n: v.n, act: c, by: 'p1' });
    const nextLog = log.concat(add);
    setNews(liveSeason(v, land, c, asked).report);
    setLog(nextLog);
    setPending(null);
    setAsked(false);
    setHush(null);
    writeUrl(seed, nextLog);
  };

  const restart = (nextSeed: number) => {
    setSeed(nextSeed);
    setLog([]);
    setPending(null);
    setAsked(false);
    setNews(null);
    setVerdict(null);
    setHush(null);
    setIntro(false);
    writeUrl(nextSeed, []);
    const w = world.current;
    if (w && w.seed === nextSeed) {
      w.at = 0;
      w.rush = false;
      w.bodies.clear();
      w.snap = emptySnapshot(w.h.map);
      w.me.gx = w.h.home[0] + 1.6;
      w.me.gy = w.h.home[1] + 1.6;
      w.me.path = [];
      invalidateVeg(w.scene);
    }
  };

  /* ---- a new valley ------------------------------------------------------- */
  useEffect(() => {
    setReady(false);
    // A frame first, so the page is up before the ground is made.
    const id = window.setTimeout(() => {
      const h = homesteadOf(seed);
      const season = seasonOfTurn(Math.min(live.current.v.n, SEASONS - 1));
      world.current = {
        h, seed, scene: quiet(buildGenesisScene(h.map, bakeDay(season))), sceneSeason: season,
        next: null, amb: makeAmbient(1), snap: emptySnapshot(h.map), bodies: new Map(),
        me: { gx: h.home[0] + 1.6, gy: h.home[1] + 1.6, faceRight: true, moving: false, phase: 0, still: 0, path: [] },
        cam: [h.home[0], h.home[1]], at: 0, rush: false, clock: 0,
      };
      setReady(true);
    }, 30);
    return () => window.clearTimeout(id);
  }, [seed]);

  /* ---- where it went wrong, worked out after the card is up --------------- */
  useEffect(() => {
    if (!over || v.outcome === 'rooted') return;
    const id = window.setTimeout(() => setVerdict(wentWrong(played)?.line ?? null), 60);
    return () => window.clearTimeout(id);
  }, [over, played, v.outcome]);

  /* ---- choosing ----------------------------------------------------------- */
  const walkTo = (to: Vec2) => {
    const w = world.current;
    if (!w || live.current.over) return;
    w.me.path = pathTo(w.h, [w.me.gx, w.me.gy], to, standing(w.h, live.current.v));
  };
  const goTo = (id: PlaceId) => {
    const w = world.current;
    if (!w) return;
    const p = w.h.places[id];
    // Stop beside it, on the side you came from, not on top of the fire.
    const d = Math.hypot(w.me.gx - p.gx, w.me.gy - p.gy) || 1;
    setHush(null);
    setNews(null);
    setIntro(false);
    if (d < 1.5) return;
    walkTo([p.gx + ((w.me.gx - p.gx) / d) * 1.3, p.gy + ((w.me.gy - p.gy) / d) * 1.3]);
  };
  const choose = (c: Choice) => {
    if (over || pending || blocked(v, c)) return;
    setPending(c);
    setNews(null);
  };
  /** Think again. The season stops hurrying, or it would be gone first. */
  const unchoose = () => {
    if (world.current) world.current.rush = false;
    setPending(null);
  };
  const skip = () => {
    const w = world.current;
    if (!w || over) return;
    setIntro(false);
    w.rush = true;
  };
  /** The button E stands for, if a card is up. */
  const act = useRef(() => {});
  act.current = () => {
    if (intro) return setIntro(false);
    // Never from E or Enter: somebody hurrying along would lose the ending.
    if (over) return;
    if (news) return setNews(null);
    if (!near || hush === near) return;
    if (near === 'road') {
      if (stranger && !asked) setAsked(true);
      return;
    }
    if (near === 'fire') return choose(blocked(v, 'child') ? 'hold' : 'child');
    const c = (Object.keys(JOB_AT) as (keyof typeof JOB_AT)[]).find((k) => JOB_AT[k] === near)!;
    choose(c);
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) {
        keys.current.add(k);
        e.preventDefault();
        return;
      }
      // A focused button already answers to Enter and space.
      const onButton = (e.target as HTMLElement | null)?.tagName === 'BUTTON';
      if (e.repeat || ((k === 'enter' || k === ' ') && onButton)) return;
      if (k === 'e' || k === 'enter') act.current();
      else if (k === 'q' && live.current.near === 'fire') chooseRef.current('hold');
      else if (k === 'f') setSpeed((x) => (x + 1) % SPEEDS.length);
      else if (k === 'n' || k === ' ') skipRef.current();
      else if (k === 'r' && live.current.over) restartRef.current();
      else return;
      e.preventDefault();
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase());
    const blur = () => keys.current.clear();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, []);
  const chooseRef = useRef(choose);
  chooseRef.current = choose;
  const skipRef = useRef(skip);
  skipRef.current = skip;
  const restartRef = useRef(() => {});
  restartRef.current = () => restart(seed);

  /* ---- every frame -------------------------------------------------------- */
  useEffect(() => {
    if (!ready) return;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const w = world.current;
      if (!w) return;
      // The first frame can carry a time from before the clock was read.
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      const L = live.current;

      /* the year, and the ground for it */
      const want = L.s;
      if (w.sceneSeason !== want) {
        let sc = w.next?.season === want ? w.next.done : null;
        if (!sc && w.next?.season === want) {
          for (;;) {
            const r = w.next.steps.next();
            if (r.done) { sc = r.value; break; }
          }
        }
        w.scene = quiet(sc ?? buildGenesisScene(w.h.map, bakeDay(want)));
        w.sceneSeason = want;
        w.next = null;
      }

      /* the clock */
      const running = !L.intro && !L.over;
      if (running) {
        // Hurrying is for after the choice; before it, the season takes its time.
        w.at += dt * (w.rush ? RUSH : L.pending ? SPEEDS[L.speed] : 1);
        const late = !L.pending && w.at > SEASON_SECONDS * 0.7;
        if (late !== L.late) {
          L.late = late;
          setLate(late);
        }
        if (w.at >= SEASON_SECONDS) {
          w.at = 0;
          w.rush = false;
          turn.current();
          return;
        }
        // The next season's ground, a slice a frame, so the turn never sticks.
        const nx = (want + 1) % 4;
        if (!w.next && w.at > 2 && L.v.n < SEASONS - 1) {
          w.next = { season: nx, steps: buildGenesisSceneSteps(w.h.map, bakeDay(nx)), done: null };
        } else if (w.next && !w.next.done) {
          const r = w.next.steps.next();
          if (r.done) w.next.done = r.value;
        }
      }
      w.clock += dt;
      const f = L.over ? 1 : w.at / SEASON_SECONDS;
      if (dial.current) dial.current.style.width = `${Math.round(f * 100)}%`;

      /* you */
      const me = w.me;
      const K = keys.current;
      const ku = +(K.has('arrowright') || K.has('d')) - +(K.has('arrowleft') || K.has('a'));
      const kv = +(K.has('arrowdown') || K.has('s')) - +(K.has('arrowup') || K.has('w'));
      const houses = standing(w.h, L.v);
      me.moving = false;
      const can = (x: number, y: number) =>
        w.h.open(x, y) &&
        !houses.some((b) => Math.abs(x - y - b.gx + b.gy) < b.w / 32 + 0.2 && Math.abs(x + y - b.gx - b.gy) < b.w / 32 + 0.2);
      if ((ku || kv) && !L.over) {
        if (L.intro) setIntro(false);
        me.path = [];
        const len = Math.hypot(ku, kv);
        const st = (WALK * dt * Math.SQRT2) / len / 2;
        const tryStep = (u: number, q: number) => {
          const x = me.gx + (q + u) * st;
          const y = me.gy + (q - u) * st;
          // Standing somewhere closed already? Then any way out is allowed.
          if (!can(x, y) && can(me.gx, me.gy)) return false;
          me.gx = x;
          me.gy = y;
          return true;
        };
        if (tryStep(ku, kv) || (ku && tryStep(ku, 0)) || (kv && tryStep(0, kv))) me.moving = true;
        if (ku) me.faceRight = ku > 0;
      } else if (me.path.length) {
        const [tx, ty] = me.path[0];
        const d = Math.hypot(tx - me.gx, ty - me.gy);
        const st = WALK * dt;
        if (d <= st) {
          me.gx = tx;
          me.gy = ty;
          me.path.shift();
        } else {
          me.gx += ((tx - me.gx) / d) * st;
          me.gy += ((ty - me.gy) / d) * st;
          const du = tx - me.gx - (ty - me.gy);
          if (Math.abs(du) > 0.1) me.faceRight = du > 0;
        }
        me.moving = true;
      }
      if (me.moving) {
        me.phase += dt;
        me.still = 0;
      } else me.still += dt;

      let at: PlaceId | null = null;
      let ad = AT;
      for (const p of Object.values(w.h.places)) {
        if (p.id === 'road' && !L.stranger) continue;
        const d = Math.hypot(p.gx - me.gx, p.gy - me.gy);
        if (d < ad) {
          ad = d;
          at = p.id;
        }
      }
      if (at !== L.near) {
        L.near = at;
        setNear(at);
        setHush(null);
        // Walking somewhere new is having read it.
        if (at) setNews(null);
      }

      /* the camera follows, and leans a little nothing */
      const vw = canvas.clientWidth;
      const vh = canvas.clientHeight;
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      const px = Math.max(1, Math.round((vw < 620 ? 1.6 : 2) * dpr));
      const zoom = px / dpr;
      const ease = calm ? 1 : 1 - Math.exp(-dt * 5);
      w.cam[0] += (me.gx - w.cam[0]) * ease;
      w.cam[1] += (me.gy - w.cam[1]) * ease;
      if (canvas.width !== Math.round(vw * dpr) || canvas.height !== Math.round(vh * dpr)) {
        canvas.width = Math.round(vw * dpr);
        canvas.height = Math.round(vh * dpr);
      }
      const view: GView = {
        zoom, vw, vh, dpr,
        cx: isoX(w.cam[0], w.cam[1]) - vw / zoom / 2,
        cy: isoY(w.cam[0], w.cam[1]) - vh / zoom / 2 - 6,
      };

      setSnap(w, L.v, L.ahead?.v ?? null, L.pending, f);
      const extras = castOf(w, L.v, L.pending, L.asked, L.stranger, f, dt * (w.rush ? 5 : L.speed ? 2 : 1), L.over, L.land.woods, L.ahead?.report.rotted ?? 0);
      const alive = adultsOf(L.v).length > 0;
      const place = L.near && L.near !== 'road' && !L.pending ? w.h.places[L.near] : null;
      const jobAt = L.pending && L.pending !== 'hold' && L.pending !== 'child' ? w.h.places[JOB_AT[L.pending]] : null;
      const working = !!jobAt && !me.moving && me.still > 0.5 && Math.hypot(jobAt.gx - me.gx, jobAt.gy - me.gy) < AT + 1;
      const avatar: AvatarDraw | null = alive
        ? {
            gx: me.gx, gy: me.gy, faceRight: me.faceRight, moving: me.moving, phase: me.phase,
            still: me.still, act: working ? 48 - (Math.floor(w.clock * 40) % 48) : 0,
            offer: place ? { gx: place.gx, gy: place.gy } : null,
          }
        : null;
      renderGenesis(ctx, w.scene, w.amb, w.snap, view, w.clock, avatar, extras);
      if (!calm) sky(ctx, L.v, L.land.winters[yearOfTurn(Math.min(L.v.n, SEASONS - 1))], L.s, w.clock, canvas.width, canvas.height, px);
      placeLabels(w, view, labels.current, L.near, topRef.current?.offsetHeight ?? 150, footRef.current?.offsetHeight ?? 60);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [ready]);

  /* ---- what the card says -------------------------------------------------- */
  const winter = land.winters[year];
  const need = winterNeed(v, land);
  const knowsWinter = s > 0;
  // Before summer nobody can tell; say what an ordinary one takes.
  const shownNeed = knowsWinter ? need : need - (winter === 2 ? v.people.length : 0);
  const sign = s === 0 ? 'Too soon to tell what the winter will be.'
    : s === 3 ? ['A mild winter.', 'An ordinary winter.', 'A hard winter. Everybody eats more.'][winter]
      : ['Late swallows, thin coats on the hares: a mild winter coming.', 'Nothing odd in the weather. An ordinary winter coming.', 'Geese going over early. A hard winter is coming.'][winter];

  // News comes first; a season already spent only needs its line in the hint.
  const card = !intro && !over && near && hush !== near && !news && (!pending || near === 'road') ? cardFor(near) : null;
  function cardFor(id: PlaceId): { title: string; text: string[]; warn: string[]; go: { c: Choice | 'welcome' | 'turnaway'; label: string; key: string; no: string | null }[] } {
    if (id === 'road' && stranger) {
      return {
        title: `${stranger.name} is on the road`,
        text: [`Grown, ${KNACK_SAYS[stranger.knack]}, and looking for a place. Works from today and eats ${EATS} sacks a season.`],
        warn: asked ? [] : warnings(pending ?? 'hold', true),
        go: [asked ? { c: 'turnaway', label: 'Let them walk on after all', key: '', no: null } : { c: 'welcome', label: 'Take them in', key: 'E', no: null }],
      };
    }
    if (id === 'meadow') {
      const when = s === 0 ? `Broken now, it is cut this autumn: about ${[6, 9, 12][land.soil]} sacks.`
        : s === 1 ? 'Broken now, it is sown late: half a crop this autumn, a whole one next year.'
          : 'Broken now, it is ready for the spring. Nothing from it until next autumn.';
      return {
        title: 'Break a field',
        text: [`The soil is ${SOIL[land.soil]}. ${when}`, 'Takes two pairs of hands all season. Later it is sown and cut without asking, if anybody is free.'],
        warn: warnings('field'), go: [{ c: 'field', label: 'Break the field', key: 'E', no: blocked(v, 'field') }],
      };
    }
    if (id === 'trees') {
      const half = v.houses.find((h) => h.built < 1);
      return {
        title: half ? 'Finish the house' : 'Build a house',
        text: [`Sleeps four and keeps ten sacks dry. You have beds for ${beds(v)}, and ${plural(v.people.length, 'person', 'people')}.`, `Takes ${HOUSE_COST} sacks and two pairs of hands all season, then some mending every spring. A spare bed draws people up the road.`],
        warn: warnings('house'), go: [{ c: 'house', label: 'Cut timber and build', key: 'E', no: blocked(v, 'house') }],
      };
    }
    if (id === 'woods') {
      return {
        title: 'Push into the woods',
        text: [`These woods are ${WOODS[land.woods]}. A season out here brings about ${liveSeason(v, land, 'gather', false).report.pushed} sacks.`, v.thinned ? 'They are picked over from last time, so it brings half.' : 'It picks them over: less for two seasons after.'],
        warn: warnings('gather'), go: [{ c: 'gather', label: 'Push into the woods', key: 'E', no: blocked(v, 'gather') }],
      };
    }
    return {
      title: 'By the fire',
      text: [`A child is born next season, eats ${CHILD_EATS} sack a season, helps after five and is grown after eight. It takes half a pair of hands this season and next.`, 'Or let the season go by, with everybody at the work they know.'],
      warn: warnings('child'),
      go: [
        { c: 'child', label: 'Have a child', key: 'E', no: blocked(v, 'child') },
        { c: 'hold', label: 'Usual work', key: 'Q', no: null },
      ],
    };
  }
  /** Only what is certain about THIS season, and only what is bad. */
  function warnings(c: Choice, welcome = asked): string[] {
    if (blocked(v, c)) return [];
    const { v: live1, report: r } = liveSeason(v, land, c, welcome);
    const out: string[] = [];
    if (r.rotted) out.push(`Leaves nobody to cut ${plural(r.rotted, 'field')}.`);
    if (r.died.length) out.push(`${r.died.join(' and ')} will not live through it.`);
    else if (r.weak.length) out.push(`${r.weak.join(', ')} will go ${r.short ? 'hungry' : 'cold'} this season.`);
    if (r.unmended) out.push('Nobody free to mend the roof.');
    if ((c === 'field' && live1.fields.some((f) => f.broken < 1)) || (c === 'house' && live1.houses.some((h) => h.built < 1)))
      out.push('Too few hands to finish it this season.');
    return out;
  }

  const newSeed = hashSeed(`${seed}/next`);
  const pct = (x: number) => `${Math.max(0, Math.min(100, (100 * x) / Math.max(12, v.food, shownNeed * 1.4)))}%`;
  // In spring nobody knows the winter, so look ahead to an ordinary one.
  const guess = knowsWinter ? land : { ...land, winters: land.winters.map(() => 1 as const) };
  const look = over ? null : lookAhead(v, guess);
  const enough = !look || (look.out === null && !look.cold);
  const outlook = !look ? '' : look.out !== null
    ? `At usual work the food runs out in ${SEASON_NAMES[seasonOfTurn(look.out)]}.`
    : `At usual work it lasts the winter, with ${plural(Math.floor(look.over), 'sack')} over${look.cold ? `, but ${look.cold} will go cold for want of a bed` : ''}.`;

  return (
    <div className="tv" ref={boxRef}>
      <style>{CSS}</style>
      <canvas
        ref={canvasRef}
        aria-label="The valley. Tap the ground to walk."
        onPointerDown={(e) => {
          const w = world.current;
          if (!w) return;
          setIntro(false);
          const r = e.currentTarget.getBoundingClientRect();
          const dpr = Math.min(3, window.devicePixelRatio || 1);
          const zoom = Math.max(1, Math.round((r.width < 620 ? 1.6 : 2) * dpr)) / dpr;
          const x = (e.clientX - r.left - r.width / 2) / zoom + isoX(w.cam[0], w.cam[1]);
          const y = (e.clientY - r.top - r.height / 2) / zoom - 6 + isoY(w.cam[0], w.cam[1]);
          walkTo([x / 32 + y / 16, y / 16 - x / 32]);
        }}
      />

      {/* the places, as signs standing on them; at the edge when out of sight */}
      {ready && !over && (Object.keys(PLACE_NAME) as PlaceId[]).map((id) =>
        id === 'road' && !stranger ? null : (
          <button
            key={id}
            type="button"
            className={`tv-sign${near === id ? ' here' : ''}${id === 'road' ? ' road' : ''}`}
            ref={(el) => { if (el) labels.current.set(id, el); else labels.current.delete(id); }}
            onClick={() => goTo(id)}
          >
            <i aria-hidden="true" />
            <span>{id === 'road' && stranger ? (asked ? `${stranger.name}, coming in` : `${stranger.name}, on the road`) : PLACE_NAME[id]}</span>
          </button>
        )
      )}

      <header className="tv-top" ref={topRef}>
        <div className="tv-when">
          <b>{over ? (v.outcome === 'dead' ? `${turnName(v.n - 1)[0].toUpperCase()}${turnName(v.n - 1).slice(1)}` : 'The third winter is over') : `${SEASON_NAMES[s][0].toUpperCase()}${SEASON_NAMES[s].slice(1)}, year ${YEAR_NAMES[year]}`}</b>
          <span className="tv-dial"><i ref={dial} /></span>
        </div>
        <div className="tv-food">
          <span className="tv-row"><b>{plural(v.food, 'sack')} of food</b>{!over && <em className={enough ? '' : 'bad'}>winter takes {shownNeed}{knowsWinter ? '' : ' or so'}</em>}</span>
          <span className="tv-bar">
            <i className={enough ? '' : 'low'} style={{ width: pct(v.food) }} />
            {!over && <u style={{ left: pct(shownNeed) }} />}
          </span>
          {!over && <small className={winter === 2 && knowsWinter ? 'hard' : ''}>{sign}</small>}
          {!over && <small className={enough ? '' : 'hard'}>{outlook}</small>}
          {!over && v.food > dryRoom(v) - 1 && v.food > 0 && <small>Room for {dryRoom(v)} in the dry. Half of any more spoils.</small>}
        </div>
        <ul className="tv-folk" aria-label="The people here">
          {v.people.map((p) => (
            <li key={p.id} className={p.weak ? 'weak' : grown(p) ? '' : 'child'} title={grown(p) ? KNACK_SAYS[p.knack] : 'a child'}>
              <i style={{ background: coat(p.id) }} />{p.name}
              {p.weak ? <em>{p.chilled ? 'cold' : 'hungry'}</em> : !grown(p) ? <em>child</em> : null}
            </li>
          ))}
          {asked && stranger && !over && <li className="beds">{stranger.name} is coming in</li>}
          <li className="beds">{plural(beds(v), 'bed')}{v.houses.some((q) => q.leaks) ? ', a roof leaks' : ''}</li>
          {v.carrying && <li className="beds">a child on the way</li>}
        </ul>
      </header>

      <nav className="tv-pace">
        <button type="button" aria-pressed={speed > 0} onClick={(e) => { letGo(e); setSpeed((speed + 1) % SPEEDS.length); }}>
          Speed ×{SPEEDS[speed]} <kbd>F</kbd>
        </button>
        <button type="button" disabled={over || intro} onClick={(e) => { letGo(e); skip(); }}>
          {pending || over ? 'Next season' : 'Let it go by'} <kbd>N</kbd>
        </button>
      </nav>

      <div className="tv-foot" ref={footRef} aria-live="polite">
        {news && !intro && !over && (
          <section className="tv-news">
            <button type="button" className="x" aria-label="Close" onClick={() => setNews(null)}>×</button>
            <h2>{turnName(news.n)}</h2>
            {news.lines.slice(0, 8).map((t) => <p key={t}>{t}</p>)}
            <p className="sum">{plural(news.foraged + news.pushed + news.harvested, 'sack')} in, {news.ate} eaten.</p>
            {late && !pending && <p className="warn">{LATE}</p>}
          </section>
        )}
        {card && (
          <section className="tv-card">
            <button type="button" className="x" aria-label="Close" onClick={() => setHush(near)}>×</button>
            <h2>{card.title}</h2>
            {card.text.map((t) => <p key={t}>{t}</p>)}
            {card.warn.map((t) => <p className="warn" key={t}>{t}</p>)}
            {late && !pending && <p className="warn">{LATE}</p>}
            <div className="go">
              {card.go.map((g) => (
                <button key={g.c} type="button" disabled={!!g.no} className={g.c === 'hold' || g.c === 'turnaway' ? 'quiet' : ''}
                  onClick={() => (g.c === 'welcome' || g.c === 'turnaway' ? setAsked(g.c === 'welcome') : choose(g.c))}>
                  {g.no ?? g.label} {!g.no && g.key && <kbd>{g.key}</kbd>}
                </button>
              ))}
            </div>
          </section>
        )}
        {!card && !news && !intro && !over && (
          <p className={late ? 'tv-hint late' : 'tv-hint'}>
            {pending ? `This season: ${DOING[pending]}.`
              : late ? LATE
                : stranger && !asked ? `${stranger.name} is on the road, looking for a place.`
                  : 'Walk to a place to choose what this season is spent on.'}
            {pending && <button type="button" onClick={unchoose}>Change</button>}
          </p>
        )}
      </div>

      {intro && (
        <section className="tv-mid">
          <h1>{world.current?.h.map.valleyName ?? 'The valley'}</h1>
          <p>
            {v.people.map((p) => `${p.name}, who is ${KNACK_SAYS[p.knack]}`.replace('who is knows', 'who knows')).join(', and ')}, have come to an empty valley with {v.food} sacks of food.
          </p>
          <p>Twelve seasons. Each one can be spent on one big thing, and you choose it by walking there. At the end of the third winter there should be <b>{GOAL} people, fed and under a roof</b>.</p>
          <p className="how">Tap a sign or the ground to walk, or use the arrow keys. A season lasts a minute and a half, and if you choose nothing they do their usual work. Going hungry, or without a bed in a hard winter, makes people weak. Twice running kills them.</p>
          <button type="button" autoFocus onClick={() => setIntro(false)}>Begin</button>
        </section>
      )}
      {over && (
        <section className="tv-mid end">
          <h1>{v.outcome === 'rooted' ? 'The valley has taken root' : v.outcome === 'dead' ? 'The valley is empty again' : 'It did not take'}</h1>
          <p>{endLine(v)}</p>
          {v.outcome !== 'rooted' && <p className="wrong">{verdict ?? 'Looking back over the seasons…'}</p>}
          {v.dead.length > 0 && <p className="how">{v.dead.map((d) => `${d.name}, ${turnName(d.n)}`).join('. ')}.</p>}
          <button type="button" onClick={() => restart(seed)}>Start this valley again <kbd>R</kbd></button>
          <button type="button" className="quiet" onClick={() => restart(newSeed)}>A different valley</button>
        </section>
      )}
      {!ready && <p className="tv-wait">Making the ground…</p>}
    </div>
  );
}

/** After a click the button lets go, so Enter goes back to the place you stand
 * at. Reached by keyboard it keeps the focus, as it should. */
const letGo = (e: { detail: number; currentTarget: HTMLElement }) => {
  if (e.detail > 0) e.currentTarget.blur();
};

const LATE = 'The season is nearly gone, and nothing is chosen.';

const DOING: Record<Choice, string> = {
  field: 'breaking a field', house: 'building a house', child: 'a child is coming',
  gather: 'out in the woods', hold: 'everybody at their usual work',
};

function endLine(v: Valley): string {
  const n = v.people.length;
  if (v.outcome === 'dead') {
    const kids = v.people.map((p) => p.name).join(' and ');
    return `The last of the grown people died in ${turnName(v.n - 1)}.${kids ? ` ${kids} went down the river to live with strangers.` : ''}`;
  }
  if (v.outcome === 'rooted') return `${n} people, all of them fed, with a bed each and ${plural(v.food, 'sack')} put by.`;
  const why: string[] = [];
  if (n < GOAL) why.push(`${plural(n, 'person', 'people')} where it wanted ${GOAL}`);
  if (beds(v) < n) why.push(`beds for only ${beds(v)}`);
  const cold = v.people.filter((p) => p.weak && p.chilled).length;
  const weak = v.people.filter((p) => p.weak).length - cold;
  if (weak) why.push(`${weak} of them weak with hunger`);
  if (cold) why.push(`${cold} of them weak with cold`);
  return `They are still here at the end of the third winter, but there are ${why.join(', and ')}.`;
}

/** Founders first, then by the season somebody came, so neighbours differ. */
const coat = (id: string) => {
  const n = Number(id.slice(1));
  if (!Number.isFinite(n)) return COATS[(hashSeed(id) >>> 4) % COATS.length];
  return COATS[id[0] === 'p' ? n : 2 + ((n + (id[0] === 's' ? 3 : 0)) % (COATS.length - 2))];
};

/** Houses with walls enough to walk round. */
const standing = (h: Homestead, v: Valley) =>
  h.map.sites[0].buildings.filter((_, i) => (v.houses[i]?.built ?? 0) > 0.05);

/** Put the houses, the stumps and the hour into the snapshot the scene reads. */
function setSnap(w: World, v: Valley, next: Valley | null, pending: Choice | null, f: number): void {
  const sp = w.snap;
  // A season is one long day: up at six, lamps lit at the end of it.
  sp.t = 6.4 + f * 14.2;
  sp.props.add('s0-fire');
  w.h.map.sites[0].buildings.forEach((b, i) => {
    const from = v.houses[i]?.built ?? 0;
    const to = pending === 'house' ? next?.houses[i]?.built ?? from : from;
    // Timber first, then walls: the second half of the season is the building.
    const k = to > from ? from + (to - from) * Math.max(0, Math.min(1, (f - 0.3) / 0.62)) : from;
    sp.buildings.set(b.id, {
      status: k <= 0 ? (to > from && f > 0.05 ? 'surveyed' : 'unplanned') : k >= 1 ? 'done' : 'building',
      progress: k <= 0 ? (to > from && f > 0.05 ? 0.05 : 0) : k,
    });
    const cut = to > from || from > 0;
    w.h.timber[i].forEach((id, j) => {
      const down = from > 0 || (cut && f > 0.06 + j * 0.07);
      if (down) sp.trees.set(id, 'stump');
      else if (cut) sp.trees.set(id, 'felling');
      else if (sp.trees.delete(id)) invalidateVeg(w.scene);
    });
  });
}

/** Everybody but you, the fields, the stores, and the rest of what is not map. */
function castOf(
  w: World, v: Valley, pending: Choice | null, asked: boolean,
  stranger: { name: string } | null, f: number, dt: number, over: boolean, woods: number, rotting: number
): SceneExtra[] {
  const out: SceneExtra[] = [];
  const { h, scene } = w;
  const s = w.sceneSeason;
  const [hx, hy] = h.home;
  const add = (gx: number, gy: number, box: SceneExtra['box'], draw: SceneExtra['draw'], glow?: number) =>
    out.push({ gx, gy, box, draw, glow });
  /** Screen-aligned nudge from the fire. */
  const by = (u: number, q: number): Vec2 => [hx + (q + u) / 2, hy + (q - u) / 2];

  /* ---- fields ------------------------------------------------------------- */
  const ripe = v.fields.filter((x) => x.broken >= 1 && x.sown > 0).length;
  v.fields.concat(pending === 'field' && !v.fields.some((x) => x.broken < 1) ? [{ broken: 0, sown: 0 }] : []).forEach((fd, i) => {
    const c = h.fields[i];
    if (!c) return;
    const making = pending === 'field' && fd.broken < 1;
    const part = making ? fd.broken + (1 - fd.broken) * Math.min(1, f * 1.15) : fd.broken;
    let k = 0;
    for (let a = -1; a <= 1; a++) {
      for (let b = -1; b <= 1; b++, k++) {
        if ((k + 0.5) / 9 > part) continue;
        const gx = c[0] + a;
        const gy = c[1] + b;
        add(gx - 0.5, gy - 0.5, [-16, 0, 32, 16], (g, x, y) => drawTilled(g, x, y + 8, s === 3));
        const sown = making ? s < 2 : fd.broken >= 1 && (s === 0 || fd.sown > 0);
        if (!sown || s === 3) continue;
        const cutBy = 0.15 + ((k + i * 3) % 9) * 0.07;
        if (s === 2 && f > cutBy && !over && i < ripe - rotting) continue;
        const pool = scene.pools[s === 0 || making ? 'crop-sprout' : s === 1 ? 'crop' : 'crop-tall'];
        if (s === 0 && f < 0.25 + k * 0.03) continue;
        const spr = pool[k % pool.length];
        add(gx, gy, [-spr.ox, -spr.oy, spr.c.width, spr.c.height], (g, x, y) => g.drawImage(spr.c, x - spr.ox, y - spr.oy));
      }
    }
  });

  /* ---- the camp, the stores, the graves ---------------------------------- */
  if (!v.houses.some((q) => q.built >= 1)) {
    const [a, b] = by(-2.6, 1.2);
    add(a, b, [-15, -22, 30, 25], drawLeanTo);
  }
  const dry = dryRoom(v);
  for (let i = 0; i < Math.min(40, Math.floor(v.food)); i++) {
    const [a, b] = by(1.9 + (i % 5) * 0.48 + (Math.floor(i / 5) % 2) * 0.2, 0.9 + Math.floor(i / 5) * 0.62);
    add(a, b, [-3, -8, 8, 10], (g, x, y) => drawSack(g, x, y, i >= dry));
  }
  v.dead.forEach((d, i) => {
    const c = h.cairns[i % h.cairns.length];
    add(c[0], c[1], [-6, -15, 13, 17], (g, x, y) => drawCairn(g, x, y, coat(d.name)));
  });
  const load = s === 3 ? 0 : v.thinned > 0 ? 1 : Math.min(3, (s === 0 ? 0 : 1) + [1, 1, 2][woods]);
  const left = pending === 'gather' ? Math.round(load * (1 - f)) : load;
  for (const b of h.bushes) add(b[0], b[1], [-7, -11, 15, 13], (g, x, y) => drawBerryBush(g, x, y, left, s === 3));

  /* ---- everybody ----------------------------------------------------------- */
  const lead = adultsOf(v)[0]?.id;
  let jobs = pending && pending !== 'hold' && pending !== 'child' ? 2 : 0;
  // You are one of the two pairs of hands, so one other goes with you.
  if (jobs) jobs = Math.max(1, jobs - 1);
  let tend = s === 2 ? ripe - rotting : s === 0 ? Math.min(1, wholeFields(v)) : 0;
  v.people.forEach((p, i) => {
    if (p.id === lead) return;
    let b = w.bodies.get(p.id);
    if (!b) {
      const from = p.id.startsWith('s') ? h.places.road : { gx: hx, gy: hy };
      b = { gx: from.gx, gy: from.gy, faceRight: true, moving: false, phase: i };
      w.bodies.set(p.id, b);
    }
    const beat = Math.floor((w.clock + i * 1.7) / 4.3);
    let goal: Vec2 = by(jitter(p.id, beat) * 3.4, 2.6 + jitter(p.id, beat + 50) * 1.7);
    let action: BotAction = 'idle';
    const late = f > 0.93;
    if (handsOf(p) > 0 && !late && !over) {
      if (jobs > 0) {
        jobs--;
        // Building moves from the tree line to the plot half way through.
        const plot = pending === 'house' && f > 0.34 ? h.map.sites[0].buildings[Math.max(0, v.houses.findIndex((q) => q.built < 1)) || (v.houses.some((q) => q.built < 1) ? 0 : v.houses.length)] : null;
        const at = plot ? { gx: plot.gx + 1.2, gy: plot.gy + 1.2 } : pending === 'field'
          ? { gx: h.fields[Math.min(3, v.fields.filter((x) => x.broken >= 1).length)][0], gy: h.fields[Math.min(3, v.fields.filter((x) => x.broken >= 1).length)][1] }
          : h.places[JOB_AT[pending as Exclude<Choice, 'hold'>]];
        goal = [at.gx + jitter(p.id, beat) * 1.1, at.gy + jitter(p.id, beat + 9) * 1.1];
        action = 'work';
      } else if (tend > 0) {
        tend--;
        const c = h.fields[tend] ?? h.fields[0];
        goal = [c[0] + jitter(p.id, beat) * 1.2, c[1] + jitter(p.id, beat + 9) * 1.2];
        action = 'work';
      } else if (f > 0.04) {
        // To the near woods and back with something on the shoulder.
        const trip = (w.clock / 22 + i * 0.31) % 1;
        const to = trip < 0.55 ? h.places.woods : { gx: hx + 1, gy: hy + 1.6 };
        goal = [to.gx + jitter(p.id, 1) * 1.8, to.gy + jitter(p.id, 2) * 1.8];
        action = trip >= 0.55 ? 'carry' : 'work';
      }
    }
    step(b, goal, dt);
    const body = b;
    const c = coat(p.id);
    const act: BotAction = body.moving ? (action === 'carry' ? 'carry' : 'walk') : action === 'carry' ? 'idle' : action;
    if (grown(p)) add(body.gx, body.gy, [-7, -26, 15, 28], (g, x, y) => {
      drawBot(g, x, y, c, body.faceRight, act, body.phase);
      if (p.weak) drawHungryMark(g, x, y - 19);
    });
    else add(body.gx, body.gy, [-6, -20, 13, 22], (g, x, y) => {
      drawChild(g, x, y, c, body.faceRight, body.moving, body.phase, p.age < 2 ? 0 : p.age < 5 ? 1 : 2);
      if (p.weak) drawHungryMark(g, x, y - 13);
    });
  });
  const you = v.people.find((p) => p.id === lead);
  if (you?.weak) add(w.me.gx + 0.02, w.me.gy + 0.02, [-6, -32, 12, 12], (g, x, y) => drawHungryMark(g, x, y - 24));

  if (stranger) {
    const p = h.places.road;
    const k = asked ? Math.min(1, f * 6) : 0;
    let b = w.bodies.get('road');
    if (!b) w.bodies.set('road', (b = { gx: p.gx, gy: p.gy, faceRight: true, moving: false, phase: 0 }));
    step(b, k ? [hx + 1.5, hy + 2.5] : [p.gx, p.gy], dt);
    const body = b;
    add(body.gx, body.gy, [-7, -20, 15, 22], (g, x, y) => {
      drawBot(g, x, y, '#d8c27a', body.faceRight, body.moving ? 'walk' : 'idle', body.phase);
      // A bundle on the shoulder: this one has come a long way.
      g.fillStyle = PAL.woodDark;
      g.fillRect(x + (body.faceRight ? -7 : 4), y - 12, 4, 4);
    });
  } else w.bodies.delete('road');
  return out;
}

function step(b: Body, goal: Vec2, dt: number): void {
  const d = Math.hypot(goal[0] - b.gx, goal[1] - b.gy);
  const st = 2.1 * dt;
  b.moving = d > 0.15;
  b.phase += dt;
  if (!b.moving) return;
  const k = Math.min(1, st / d);
  const du = goal[0] - b.gx - (goal[1] - b.gy);
  if (Math.abs(du) > 0.2) b.faceRight = du > 0;
  b.gx += (goal[0] - b.gx) * k;
  b.gy += (goal[1] - b.gy) * k;
}

/** Snow, and the geese that say it is coming. Over the finished frame. */
let goose: HTMLCanvasElement[] | null = null;
function sky(ctx: Ctx, v: Valley, winter: number, s: number, clock: number, W: number, H: number, px: number): void {
  if (v.outcome !== 'playing') return;
  ctx.save();
  if (s === 3) {
    const n = [40, 90, 220][winter];
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < n; i++) {
      const a = hashSeed(`f${i}`);
      const fall = 26 + (a % 30);
      const x = (((a >>> 5) % 997) / 997) * W + Math.sin(clock * 0.7 + i) * 9 * px - ((clock * (winter === 2 ? 34 : 6) * px) % W);
      const y = (((a >>> 9) % 991) / 991) * H + clock * fall * px;
      ctx.fillRect(((x % W) + W) % W, y % H, px * (i % 4 ? 1 : 2), px * (i % 4 ? 1 : 2));
    }
  } else if (winter === 2 && s > 0) {
    goose ??= [buildBird(0).c, buildBird(1).c];
    ctx.imageSmoothingEnabled = false;
    const span = W + 160 * px;
    const x0 = W + 60 * px - ((clock * 34 * px) % (span * 1.7));
    for (let i = 0; i < 9; i++) {
      const side = i % 2 ? 1 : -1;
      const rank = Math.ceil(i / 2);
      const im = goose[Math.floor(clock * 5 + i) % 2];
      ctx.drawImage(im, Math.round(x0 + rank * 13 * px), Math.round(H * 0.4 + side * rank * 8 * px - x0 * 0.12), im.width * px, im.height * px);
    }
  }
  ctx.restore();
}

/** Stand each sign over its place, or at the edge nearest it. */
function placeLabels(w: World, view: GView, els: Map<PlaceId, HTMLButtonElement>, near: PlaceId | null, head: number, card: number): void {
  const phone = view.vw < 620;
  const top = head + 34;
  const foot = card + (phone ? 64 : 14) + 30;
  const put: { x: number; y: number; w: number }[] = [];
  const all = [...els].map(([id, el]) => {
    const p = w.h.places[id];
    const hw = el.offsetWidth / 2;
    const x = (isoX(p.gx, p.gy) - view.cx) * view.zoom;
    const y = (isoY(p.gx, p.gy) - view.cy) * view.zoom - (near === id ? 78 : id === 'fire' ? 48 : 56);
    const cx = Math.max(hw + 8, Math.min(view.vw - hw - 8, x));
    const cy = Math.max(top, Math.min(view.vh - foot, y));
    return { id, el, hw, x, y, cx, cy, away: Math.abs(cx - x) > 4 || Math.abs(cy - y) > 4 };
  });
  // Signs standing on their place keep it; the ones at an edge step aside.
  all.sort((a, b) => Number(a.away) - Number(b.away));
  for (const { id, el, hw, x, y, cx, cy: cy0, away } of all) {
    let cy = cy0;
    const step = cy0 > view.vh / 2 ? -36 : 36;
    for (let k = 0; k < 5 && put.some((o) => Math.abs(o.x - cx) < o.w + hw && Math.abs(o.y - cy) < 34); k++) cy += step;
    put.push({ x: cx, y: cy, w: hw });
    el.style.transform = `translate(${Math.round(cx - hw)}px, ${Math.round(cy - 22)}px)`;
    el.classList.toggle('away', away);
    el.style.zIndex = near === id ? '3' : '2';
    (el.firstElementChild as HTMLElement).style.transform = away ? `rotate(${Math.atan2(y - cy, x - cx)}rad)` : '';
  }
}

const CSS = `
.tv { position:relative; width:100%; height:100%; overflow:hidden; background:#3f7f66; color:#413a55;
  font:15px/1.4 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif; -webkit-user-select:none; user-select:none; }
.tv * { box-sizing:border-box; }
.tv canvas { position:absolute; inset:0; width:100%; height:100%; display:block; touch-action:none; }
.tv button { font:inherit; font-weight:600; min-height:44px; padding:0 16px; border:0; border-radius:10px;
  background:#2f7f68; color:#fff; cursor:pointer; touch-action:manipulation; }
.tv button.quiet { background:#e6dfd0; color:#413a55; }
.tv button:disabled { background:#e6dfd0; color:#7d7689; cursor:default; }
.tv button:focus-visible { outline:3px solid #f0c75e; outline-offset:2px; }
.tv kbd { font:600 11px/1 ui-monospace,monospace; opacity:.75; margin-left:4px; }
.tv-top { position:absolute; z-index:4; left:12px; top:12px; width:310px; padding:10px 14px; border-radius:12px;
  background:rgba(253,248,239,.94); pointer-events:none; }
.tv-when { display:flex; align-items:center; gap:10px; }
.tv-when b { white-space:nowrap; font-size:16px; }
.tv-dial { flex:1; height:4px; border-radius:2px; background:#ddd5c5; overflow:hidden; }
.tv-dial i { display:block; height:100%; width:0; background:#8d84a3; }
.tv-food { margin-top:6px; }
.tv-row { display:flex; justify-content:space-between; gap:8px; }
.tv-food em { font-style:normal; color:#2f7f68; font-weight:600; }
.tv-food em.bad { color:#b3372f; }
.tv-bar { position:relative; display:block; height:9px; margin:4px 0; border-radius:5px; background:#ddd5c5; }
.tv-bar i { display:block; height:100%; border-radius:5px; background:#4ba486; }
.tv-bar i.low { background:#d9685c; }
.tv-bar u { position:absolute; top:-3px; width:3px; height:15px; margin-left:-1px; background:#413a55; border-radius:1px; }
.tv-food small { display:block; font-size:13px; color:#5f5872; }
.tv-food small.hard { color:#b3372f; font-weight:600; }
.tv-folk { list-style:none; display:flex; flex-wrap:wrap; gap:3px 10px; margin:6px 0 0; padding:0; font-size:13px; }
.tv-folk i { display:inline-block; width:9px; height:9px; border-radius:2px; margin-right:4px; }
.tv-folk em { font-style:normal; color:#6a6380; margin-left:4px; }
.tv-folk .weak, .tv-folk .weak em { color:#b3372f; font-weight:600; }
.tv-folk .beds { color:#6a6380; }
.tv-pace { position:absolute; z-index:4; right:12px; top:12px; display:flex; gap:8px; }
.tv-pace button { background:rgba(253,248,239,.94); color:#413a55; }
.tv-pace button[aria-pressed=true] { background:#f0c75e; }
.tv-sign { position:absolute; left:0; top:0; z-index:2; display:flex; align-items:center; gap:6px;
  padding:0 12px !important; background:none !important; color:#413a55 !important; }
.tv-sign span { padding:4px 10px; border-radius:7px; background:#fdf8ef; border-bottom:3px solid #cbbfa6; white-space:nowrap; font-size:14px; }
.tv-sign.road span { background:#f0c75e; border-color:#c79a3e; }
.tv-sign.here span { background:#413a55; color:#fff; border-color:#28233a; }
.tv-sign i { display:none; width:0; height:0; border:6px solid transparent; border-left:9px solid #fdf8ef; border-right:0; }
.tv-sign.away i { display:block; }
.tv-foot { position:absolute; z-index:5; left:50%; bottom:14px; width:min(460px,calc(100% - 20px)); transform:translateX(-50%); pointer-events:none; }
.tv-foot section { position:relative; pointer-events:auto; padding:12px 16px 14px; border-radius:14px; background:rgba(253,248,239,.97); }
.tv-foot h2 { margin:0 34px 4px 0; font-size:17px; }
.tv-news h2::first-letter { text-transform:uppercase; }
.tv-foot p { margin:0 0 4px; }
.tv-foot .warn { color:#b3372f; font-weight:600; }
.tv-foot .sum { color:#6a6380; }
.tv-foot .go { display:flex; gap:8px; margin-top:10px; }
.tv-foot .go button { flex:1; }
.tv-foot .go:empty { display:none; }
.tv button.x { position:absolute; right:2px; top:2px; width:44px; padding:0; background:none; color:#6a6380; font-size:22px; font-weight:400; }
.tv-hint.late { background:#f0c75e; }
.tv-hint button { pointer-events:auto; margin:-6px -8px -6px 6px; padding:0 12px !important; background:none !important; color:#2f7f68 !important; text-decoration:underline; }
.tv-hint { width:fit-content; margin:0 auto !important; padding:7px 14px; border-radius:9px; background:rgba(253,248,239,.94); text-align:center; }
.tv-mid { position:absolute; z-index:6; left:50%; top:50%; transform:translate(-50%,-50%); width:min(430px,calc(100% - 28px));
  max-height:calc(100% - 28px); overflow:auto; padding:20px 22px; border-radius:16px; background:#fdf8ef; }
.tv-mid h1 { margin:0 0 8px; font-size:23px; line-height:1.2; }
.tv-mid p { margin:0 0 10px; }
.tv-mid .how { color:#5f5872; font-size:14px; }
.tv-mid .wrong { padding-left:12px; border-left:3px solid #d9685c; }
.tv-mid button { width:100%; margin-top:6px; }
.tv-wait { position:absolute; inset:0; display:grid; place-items:center; margin:0; color:#fdf8ef; }
@media (max-width:620px) {
  .tv-top { left:8px; right:8px; top:8px; width:auto; padding:8px 12px; }
  .tv-pace { top:auto; bottom:10px; right:8px; left:8px; }
  .tv-pace button { flex:1; }
  .tv-pace kbd, .tv-foot kbd, .tv-mid kbd { display:none; }
  .tv-foot { bottom:64px; }
  .tv-foot section { font-size:14px; padding:10px 14px 12px; }
}
`;
