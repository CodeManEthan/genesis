/**
 * Genesis — the island.
 *
 * A world is generated from the day's seed, born at midnight and finished by
 * the following midnight. This file owns three things and nothing else:
 *
 *   the world clock   LIVE pins `t` to the visitor's wall clock; PLAYER
 *                     detaches it so it can be paused, sped up and scrubbed.
 *   the camera        drag to pan, wheel through a short fixed zoom ladder,
 *                     Fit to frame the valley.
 *   the chrome        transport bar, scrubber, clock readout and the ledger
 *                     ticker in the corner.
 *
 * Snapshot discipline, straight off the contract: moving *forward* is
 * `advance` (cheap, incremental); any jump *backwards* is a full `snapshotAt`
 * recompute, after which the ambient layer is thrown away and re-seeded.
 *
 * `prefers-reduced-motion` drops the rAF loop entirely: the world is settled
 * once and repainted only when something actually changes.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  TH,
  TW,
  hashSeed,
  isoX,
  isoY,
  type GenesisMap,
  /* ---- ruins (additive) ---- */
  type RuinSpec,
  /* ---- end ruins (additive) ---- */
  type Timeline,
  type WorldSnapshot,
} from './types';
import { DAY_TYPES, dayInfo, dayOfType, type DayType } from './daytype.ts';
/* ---- living details II (additive) ---- */
import { chopDoneTimes, leanDir } from './living.ts';
/* ---- end living details II (additive) ---- */
import {
  buildGenesisScene,
  buildGenesisSceneSteps,
  carryLife,
  emptyPhases,
  makeAmbient,
  renderGenesis,
  resetAmbient,
  setAmbientPace,
  setPerfSink,
  settleAmbient,
  stepAmbient,
  syncAmbient,
  type Ambient,
  type GenesisScene,
} from './scene';
import {
  fixtureAdvance,
  fixtureEmptySnapshot,
  fixtureMap,
  fixtureSnapshotAt,
  fixtureTimeline,
} from './fixture';
/* ---- the founder (additive: PLAY only) ---------------------------------- */
import {
  INPUT_LOG_MAX,
  MASK_DOWN,
  MASK_LEFT,
  MASK_RIGHT,
  MASK_UP,
  MAX_CATCHUP,
  SWING_TICKS,
  TICK_DT,
  createWalker,
  decodePlayLog,
  encodePlayLog,
  footingAt,
  maskToward,
  offerAt,
  presenceAt,
  recordMask,
  replayPlay,
  stepWalker,
  viewOf,
  type AvatarState,
  type Offer,
  type Presence,
  type Walk,
  type WalkEntry,
} from './play.ts';
import type { PlayerInput, TreeSpec } from './types';
/* ---- end the founder (additive) ----------------------------------------- */

/* ------------------------------ world loading ---------------------------- */

/**
 * Everything the island needs, in one bundle. `gen.ts` and `timeline.ts` are
 * written against the same contract, so wiring them up is entirely contained in
 * `loadWorld` below.
 */
export interface World {
  map: GenesisMap;
  timeline: Timeline;
  emptySnapshot: (map: GenesisMap) => WorldSnapshot;
  snapshotAt: (map: GenesisMap, tl: Timeline, t: number) => WorldSnapshot;
  advance: (snap: WorldSnapshot, tl: Timeline, toT: number) => void;
}

/* ========================= INTEGRATION SWITCH ============================= *
 * The only place the island knows where a world comes from.
 *
 *   USE_GENERATED = true   gen.ts + timeline.ts — the real seeded world.
 *   USE_GENERATED = false  fixture.ts — the hand-written development harness
 *                          the renderer was built against. Flip to this to
 *                          isolate a rendering bug from a generation bug.
 * ------------------------------------------------------------------------- */
import { generateMap } from './gen';
/* ---- ruins (additive) ---- */
import { ghostFor } from './ghost';
/* ---- end ruins (additive) ---- */
import {
  advance,
  buildTimeline,
  emptySnapshot,
  festivalAt,
  /* ---- the founder (additive: PLAY only) ---- */
  playedFells,
  /* ---- end the founder (additive) ---- */
  snapshotAt,
} from './timeline';

const USE_GENERATED = true;

/**
 * `pace` is how ambitious the day is, so it belongs to the *map*: a bigger pace
 * generates more of the valley. The timeline then paces whatever it is handed
 * across the same 24 hours, which is why nothing here passes it along.
 */
function loadMap(seed: number, pace = 1): GenesisMap {
  if (USE_GENERATED) return generateMap(seed, pace);
  // The fixture is one hand-written valley; there is no more of it to build.
  const map = fixtureMap();
  map.seed = seed;
  return map;
}

/** The other half of `loadWorld`, split out so the pre-generator that runs
 * before midnight can pay for the map and the timeline on separate frames. */
/**
 * `inputs` is the play route's verbs and nothing else ever passes any, so
 * every world the homepage, `/days` and the world waiting past midnight build
 * is a seed-only world, on the identical code path it has always taken.
 */
function worldFor(map: GenesisMap, inputs?: readonly PlayerInput[]): World {
  return USE_GENERATED
    ? { map, timeline: buildTimeline(map, 1, inputs), emptySnapshot, snapshotAt, advance }
    : {
        map,
        timeline: fixtureTimeline(map),
        emptySnapshot: fixtureEmptySnapshot,
        snapshotAt: fixtureSnapshotAt,
        advance: fixtureAdvance,
      };
}

const loadWorld = (seed: number, pace = 1, inputs?: readonly PlayerInput[]): World =>
  worldFor(loadMap(seed, pace), inputs);

/**
 * The facts about the day that the bake cannot work out for itself.
 *
 * Whether the valley finished early enough to earn an evening is a fact about
 * the *timeline*, and `buildGenesisScene` has never seen one. So it is joined on
 * here, at the only three places that ever hold a matching scene and world:
 * first load, a rebuild, and the world waiting on the far side of midnight.
 *
 * LIVING DETAILS II joins the felling clock on at the same seam and for the
 * same reason: which minute each tree hits the ground is the plan's business,
 * not the map's, and a tree cannot be drawn going over without it.
 */
function withTimelineFacts(sc: GenesisScene, w: World): GenesisScene {
  sc.fest = festivalAt(w.map, w.timeline);
  sc.chopDone = chopDoneTimes(w.timeline);
  return sc;
}

/* --------------------------------- helpers ------------------------------- */

const SPEEDS = [60, 600, 3600];
/** How much the valley builds today, which is a different question from how
 * fast the clock runs. The day is always a day; at 4 it simply fills with four
 * times the settlement, and at ½ it stays a hamlet. */
const PACES = [0.5, 1, 2, 4];
const PACE_LABELS = ['½', '1', '2', '4'];
const clamp = (n: number, lo: number, hi: number) => (n < lo ? lo : n > hi ? hi : n);
const pad2 = (n: number) => (n < 10 ? `0${n}` : `${n}`);

/** Nearest rung of the pace ladder to an arbitrary `?pace=`. */
function paceIndex(p: number): number {
  let best = 1;
  for (let i = 0; i < PACES.length; i++) {
    if (Math.abs(PACES[i] - p) < Math.abs(PACES[best] - p)) best = i;
  }
  return best;
}

/**
 * A cheap identity for "what the ticker is currently showing".
 *
 * The ledger is capped, so once a busy day passes the cap its *length* stops
 * changing while new lines keep arriving — length alone would silently freeze
 * the ticker for the rest of the day. The last entry, on the other hand, is
 * new every time something is appended, and the ticker only ever shows the
 * tail, so this is exactly as sensitive as the display is.
 */
function logSig(log: { t: number; text: string }[]): string {
  const last = log[log.length - 1];
  return last ? `${log.length}|${last.t}|${last.text}` : '0';
}
/** Never equal to any real signature: forces the next push through. */
const LOG_FORCE = '!';

/**
 * Pixel art has to be drawn at the *panel's* resolution. Size the backing store
 * in CSS pixels instead and a 3× phone renders the whole valley into a third of
 * the pixels it owns — the detail is decimated away before the browser scales
 * the finished frame back up, and what smoothing the upscale adds softens what
 * little survived. That is exactly what Genesis used to look like on a phone.
 *
 * Capped at 3: past that the frame costs ratio² more fill for a difference no
 * eye can find, and phones that report 4 are the ones least able to afford it.
 */
const MAX_DPR = 3;
const deviceRatio = () => Math.min(Math.max(1, window.devicePixelRatio || 1), MAX_DPR);

const randomSeed = () => Math.floor(Math.random() * 4294967296) >>> 0;
const stepSeed = (seed: number, d: 1 | -1) => ((seed + d + 4294967296) % 4294967296) >>> 0;

function fmtClock(t: number): string {
  const c = clamp(t, 0, 23.9999);
  const h = Math.floor(c);
  const m = Math.floor((c - h) * 60);
  return `${pad2(h)}:${pad2(m)}`;
}

function wallClockHours(): number {
  const d = new Date();
  return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
}

/**
 * The date that hands out the day's seed. Deliberately *local*, because the
 * world clock above is local: the valley has to be born at the visitor's own
 * midnight, or LIVE would roll the day over hours away from the seed changing.
 */
function dayKey(d = new Date()): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

const daySeed = (d?: Date) => hashSeed(dayKey(d));

/**
 * How far back a seed is still recognised as a *date* rather than a number.
 *
 * It used to be one day either side, which was all the live clock and the world
 * waiting past midnight ever needed. `/days` links back a fortnight, though, and
 * a day that arrives as an anonymous number loses the two things that made it
 * that day: its season comes off a substream instead of its own month, and its
 * inherited ruin comes off `seed - 1` instead of the day before it. Widening the
 * search is the whole fix — an archived day is a date, so it is treated as one.
 *
 * Cheap: sixteen string hashes at world-build time, and never per frame.
 */
const RECALL_DAYS = 14;

/**
 * Which month a seed belongs to, or null if it belongs to no date at all.
 *
 * This is the one place that knows whether a seed came out of the calendar, and
 * it is the only thing the season needs: a LIVE world — and the one waiting on
 * the other side of midnight — is in the season the visitor is actually in,
 * while a browsed seed has no month and derives a season of its own, so ‹ and ›
 * walk through the year as well as through the valleys.
 */
function monthOfSeed(seed: number): number | null {
  const now = new Date();
  for (let k = -RECALL_DAYS; k <= 1; k++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k, 12);
    if (daySeed(d) === seed) return d.getMonth() + 1;
  }
  return null;
}

/**
 * DEV ONLY — `?day=flood`, `?day=drought`, `?day=stars`…
 *
 * The lottery decides what kind of day a seed is and nothing here argues with
 * it; this simply photographs a chosen kind of day on a chosen valley, which is
 * the only way to put a flooded river and a dried-up one at the SAME bend of
 * the same map. Read once, because the answer cannot change without a reload.
 * An unrecognised value is ignored rather than treated as an ordinary day, so
 * a typo shows you the real seed instead of quietly lying about it.
 */
let dayForced: DayType | null | undefined;
function forcedDay(): DayType | null {
  if (dayForced === undefined) {
    const v =
      typeof window === 'undefined'
        ? null
        : new URLSearchParams(window.location.search).get('day');
    dayForced = v && (DAY_TYPES as string[]).includes(v) ? (v as DayType) : null;
  }
  return dayForced;
}

/** What kind of day this seed is, and what time of year. */
const dayFor = (seed: number) => {
  const forced = forcedDay();
  return forced
    ? dayOfType(seed, forced, monthOfSeed(seed))
    : dayInfo(seed, monthOfSeed(seed));
};

/* ---- ruins (additive) ----------------------------------------------------
 * Yesterday's seed, which is the whole of what the ghost needs.
 *
 * Same date-detection trick as `monthOfSeed` above, and for the same reason:
 * this file is the only place that knows whether a seed came out of a calendar.
 * A date-derived seed's predecessor is the day before it; a browsed seed's is
 * simply seed - 1, which is exactly what ‹ steps back to. The window reaches
 * from a fortnight back to tomorrow, so the world waiting on the other side of
 * midnight gets today as ITS yesterday — the ghost of tomorrow's valley is the
 * landmark of the one the visitor has just watched being built — and a day
 * opened from `/days` gets the ruin it really inherited.
 */
function prevDaySeed(seed: number): number {
  const now = new Date();
  for (let k = -RECALL_DAYS; k <= 1; k++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k, 12);
    if (daySeed(d) !== seed) continue;
    return daySeed(new Date(now.getFullYear(), now.getMonth(), now.getDate() + k - 1, 12));
  }
  return stepSeed(seed, -1);
}

/** The ruin today's valley inherited, or null. Pure; see ghost.ts. */
const ghostOf = (map: GenesisMap, seed: number) => ghostFor(map, prevDaySeed(seed));
/* ---- end ruins (additive) ------------------------------------------------ */

/** Tomorrow's seed, for pre-generating the world the clock is about to reach. */
function nextDaySeed(): number {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + 1);
  return daySeed(d);
}

/* ---- the founder (additive: PLAY only) ----------------------------------
 * Held keys, by where they sit on the keyboard and not by what they type: the
 * same four under a left hand on any layout, and Shift or Caps Lock changes
 * nothing. */
const WALK_KEYS: Record<string, number> = {
  ArrowUp: MASK_UP,
  ArrowDown: MASK_DOWN,
  ArrowLeft: MASK_LEFT,
  ArrowRight: MASK_RIGHT,
  KeyW: MASK_UP,
  KeyA: MASK_LEFT,
  KeyS: MASK_DOWN,
  KeyD: MASK_RIGHT,
};
/** Of two opposite keys the later one wins, as a hand rolling over expects. */
function heldMask(held: readonly string[]): number {
  let up = 0;
  let across = 0;
  for (const code of held) {
    const m = WALK_KEYS[code];
    if (m === MASK_UP || m === MASK_DOWN) up = m;
    else across = m;
  }
  return up | across;
}
const NO_TREE = 'No tree close enough. Walk up to one.';
/** Ticks a felled tree takes to go over. */
const FALL_TICKS = 38;
/** Longest the founder will walk to a tree before swinging anyway. */
const APPROACH_TICKS = 90;
/** How far ahead of the founder the view looks, world pixels. */
const LEAD_X = 26;
const LEAD_Y = 16;
/** A touch screen, before anybody has touched it. */
const isTouch = () =>
  typeof window !== 'undefined' && window.matchMedia('(hover: none) and (pointer: coarse)').matches;
/* ---- end the founder (additive) ----------------------------------------- */

interface Cam {
  cx: number;
  cy: number;
  zoom: number;
}

/* ------------------------------- component ------------------------------- */

export interface GenesisProps {
  /**
   * The island is sitting in a page that scrolls. Vertical wheel and space/arrow
   * keys then belong to the document, not the map: zoom moves behind ctrl/⌘ (the
   * gesture every web map uses), the keyboard transport only answers once focus
   * is actually inside the world, and the seed browser starts folded away so it
   * cannot argue with the page's own copy.
   */
  embed?: boolean;
  /* ---- the founder (additive: PLAY only) --------------------------------
   * Put a person in the valley and hand the keyboard to them. OFF by default
   * and never set by the homepage or by /days, so every world those two build
   * is the seed-only world it has always been — no avatar, no fixed tick, no
   * key listeners, and the arrows still seek the transport.
   *
   * The walk is written to `?log=` as it happens — every change of held keys
   * against the tick it landed on — and a page that opens with one replays it
   * from the doorstep before the first frame. So the link is the save, the
   * same way `?seed=` and `?t=` are the save for the day itself. */
  avatar?: boolean;
}

export default function TheGenesis({ embed = false, avatar = false }: GenesisProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  /** CSS box of the wrapper, plus the display ratio it is being drawn at: a
   * change to either one has to rebuild the canvas backing store. */
  const [size, setSize] = useState<{ w: number; h: number; dpr: number } | null>(null);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<'live' | 'player'>('live');
  const [playing, setPlaying] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(1);
  const [tDisp, setTDisp] = useState(0);
  const [valley, setValley] = useState('');
  const [seed, setSeed] = useState(0);
  const [paceIdx, setPaceIdx] = useState(1);
  const [lines, setLines] = useState<{ t: number; text: string }[]>([]);
  /** The seed browser is a lab tool: open where the lab page is the whole
   * screen, folded behind the valley's own name where the world is a hero. */
  const [worldOpen, setWorldOpen] = useState(
    () => !embed && !(avatar && typeof window !== 'undefined' && window.innerWidth <= 620)
  );
  /**
   * Only ever consulted on a phone. A screen that small is nearly all world, so
   * the transport folds down into a single chip and the valley gets the band it
   * was drawn for; the wide layout below 620px ignores this entirely and keeps
   * the bar where it has always been.
   */
  const [barOpen, setBarOpen] = useState(false);
  const chipRef = useRef<HTMLButtonElement | null>(null);
  const foldRef = useRef<HTMLButtonElement | null>(null);

  /** The seed the date hands out; "Today" is whatever this is. Moves on by
   * itself when a LIVE world rolls over into the next day. */
  const todayRef = useRef(0);
  if (!todayRef.current) todayRef.current = daySeed();

  const worldRef = useRef<World | null>(null);
  const sceneRef = useRef<GenesisScene | null>(null);
  const ambRef = useRef<Ambient | null>(null);
  const snapRef = useRef<WorldSnapshot | null>(null);
  const tRef = useRef(0);
  const modeRef = useRef<'live' | 'player'>('live');
  const playingRef = useRef(false);
  const speedRef = useRef(SPEEDS[1]);
  const camRef = useRef<Cam | null>(null);
  const ladderRef = useRef<number[]>([1]);
  const dirtyRef = useRef(true);
  const reducedRef = useRef(false);
  /** Identity of the ledger's last line, so "is there anything new?" survives
   * the log's own cap. See `logSig` below. */
  const logSigRef = useRef('');
  const seedRef = useRef(0);
  const paceRef = useRef(1);

  /* ---- the founder (additive: PLAY only) --------------------------------
   * All of it behind `avatar`. With the prop off none of these refs is ever
   * written and the tick never looks at them. */
  /** Live, so the effect below never has to re-run to learn the prop. */
  const avatarOn = useRef(avatar);
  avatarOn.current = avatar;
  const avRef = useRef<AvatarState | null>(null);
  /** The walking keys that are DOWN, oldest first. Read once per fixed tick,
   * never per keydown, which is what makes the walk a function of the tick. */
  const heldRef = useRef<string[]>([]);
  /** The heading a thumb is holding on the pad, as a mask; 0 is none. */
  const padRef = useRef(0);
  /** Does the camera belong to the founder? Dragging or wheeling takes it
   * back; the next step on the keyboard hands it over again. */
  const followRef = useRef(true);
  /** Leftover real time owed to the fixed tick. */
  const accumRef = useRef(0);
  /** The walk so far: every change of heading, by tick. `?log=` is this. */
  const walkRef = useRef<WalkEntry[]>([]);
  /** The walk this link came with under the older rules, carried untouched. */
  const oldWalkRef = useRef<Walk>({ log: [], end: 0 });
  /** Where the founder stood a tick ago, so a frame can fall between ticks. */
  const prevRef = useRef({ gx: 0, gy: 0 });
  /** Address-bar writes are coalesced: a hand on WASD changes keys several
   * times a second, and the bar needs the walk, not every keystroke. */
  const walkTimerRef = useRef(0);
  /** The verbs, in order: the other half of `?log=`. Empty off the play route. */
  const inputsRef = useRef<PlayerInput[]>([]);
  /** What the founder could do from here, recomputed every tick; the card and
   * the mark on the ground both read it. */
  const offerRef = useRef<Offer | null>(null);
  const [offer, setOffer] = useState<Offer | null>(null);
  /** The tree the swing in progress is for. Applied when the swing lands. */
  const swingAtRef = useRef<string | null>(null);
  /** The tree they are walking up to, axe in mind, and the spot beside it. */
  const goRef = useRef<{ target: string; gx: number; gy: number; left: number } | null>(null);
  /** The tree going over after the last swing. */
  const fallRef = useRef<{ gx: number; gy: number; kind: TreeSpec['kind']; seed: number; left: number; id: string; at?: number } | null>(null);
  /** The tag over the founder's head, and the one beside the tree. Placed by
   * hand each frame: a React render for every step would be a waste. */
  const tagRef = useRef<HTMLParagraphElement | null>(null);
  const offerTagRef = useRef<HTMLParagraphElement | null>(null);
  const [touch, setTouch] = useState(isTouch);
  /** Has the founder been walked yet? Until then the page says who they are. */
  const [walked, setWalked] = useState(false);
  const walkedFor = useRef(0);
  /** One short line over the founder's head, for a moment. */
  const [say, setSay] = useState('');
  const sayTimer = useRef(0);
  const speak = useCallback((text: string, ms = 1600) => {
    window.clearTimeout(sayTimer.current);
    setSay(text);
    sayTimer.current = window.setTimeout(() => setSay(''), ms);
  }, []);
  useEffect(() => () => window.clearTimeout(sayTimer.current), []);
  /** Set by Fit: the next step brings the view back down to walking size. */
  const fittedRef = useRef(false);
  const [presence, setPresence] = useState<Presence | null>(null);
  const presenceRef = useRef<string>('');
  /* ---- end the founder (additive) ---------------------------------------- */

  const api = useRef<{
    applyT: (t: number) => void;
    fell: () => void;
    takeView: () => void;
    paint: () => void;
    fit: () => void;
    stepZoom: (dir: 1 | -1, ax?: number, ay?: number) => void;
    pan: (dx: number, dy: number) => void;
    chooseSeed: (seed: number) => void;
    choosePace: (pace: number) => void;
  } | null>(null);

  /** Worlds stay shareable: the address bar always describes what is on screen,
   * and says nothing it does not have to. */
  const syncUrl = useCallback(
    (nextSeed: number, nextPace: number, newMap: boolean, dropT = false) => {
      const url = new URL(window.location.href);
      const q = url.searchParams;
      // A rolled-over day has left its deep-linked hour far behind; keeping it
      // would make a reload of this URL show something else entirely.
      //
      // Otherwise the hour is in the address bar exactly when it is a decision:
      // a *held* moment is a framing worth sharing, so it is written down.
      // LIVE and playback are not moments at all — they keep the URL clean, and
      // a link to them opens on the visitor's own clock.
      if (dropT) q.delete('t');
      else if (modeRef.current === 'player' && !playingRef.current) {
        // A walk is replayed against this hour, so the play page keeps it finer.
        q.set('t', clamp(tRef.current, 0, 24).toFixed(avatarOn.current ? 2 : 1));
      } else q.delete('t');
      if (nextSeed === todayRef.current) q.delete('seed');
      else q.set('seed', String(nextSeed >>> 0));
      if (nextPace === 1) q.delete('pace');
      else q.set('pace', String(nextPace));
      // A different valley invalidates any hand-set camera in the URL, and
      // any walk: the doorstep it started from is not in this valley.
      if (newMap) {
        q.delete('zoom');
        q.delete('cx');
        q.delete('cy');
        q.delete('log');
      }
      const s = q.toString();
      try {
        window.history.replaceState(null, '', `${url.pathname}${s ? `?${s}` : ''}${url.hash}`);
      } catch {
        /* A page opened from a file or a frame may not touch its address. */
      }
    },
    []
  );

  /* ------------------------------- sizing ------------------------------- */
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const read = () => {
      const r = el.getBoundingClientRect();
      const dpr = deviceRatio();
      setSize((prev) =>
        prev &&
        prev.dpr === dpr &&
        Math.abs(prev.w - r.width) < 1 &&
        Math.abs(prev.h - r.height) < 1
          ? prev
          : { w: Math.max(1, r.width), h: Math.max(1, r.height), dpr }
      );
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);

    // A window dragged onto a different monitor, or a browser zoom, changes the
    // ratio without changing the element's size at all, so the observer alone
    // would leave the canvas at the wrong resolution. The media query has to be
    // re-armed each time, because it only ever matches the ratio it was made for.
    let mq: MediaQueryList | null = null;
    function onRatio() {
      read();
      watchRatio();
    }
    function watchRatio() {
      mq?.removeEventListener?.('change', onRatio);
      mq = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
      // Old Safari has no listener on a MediaQueryList; it simply never hears
      // about a ratio change, which is the behaviour it had before any of this.
      mq.addEventListener?.('change', onRatio);
    }
    watchRatio();

    return () => {
      ro.disconnect();
      mq?.removeEventListener?.('change', onRatio);
    };
  }, []);

  /* --------------------------- world + the loop -------------------------- */
  useEffect(() => {
    if (!size || size.w < 2 || size.h < 2) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    reducedRef.current = reduced;

    /* ---- one-time world construction ---------------------------------- */
    if (!worldRef.current) {
      const q = new URLSearchParams(window.location.search);
      const qSeed = Number(q.get('seed'));
      const seed0 = q.has('seed') && isFinite(qSeed) ? qSeed >>> 0 : todayRef.current;
      const qPace = Number(q.get('pace'));
      const pace0 = PACES[q.has('pace') && isFinite(qPace) ? paceIndex(qPace) : 1];
      seedRef.current = seed0;
      paceRef.current = pace0;
      setSeed(seed0);
      setPaceIdx(paceIndex(pace0));
      // The save file is the address bar. The verbs are read once, here, the
      // way `?seed=` and `?t=` are; the walk is read when the founder is placed.
      if (avatar) inputsRef.current = decodePlayLog(q.get('log')).inputs;
      const world = loadWorld(seed0, pace0, avatar ? inputsRef.current : undefined);
      worldRef.current = world;
      setValley(world.map.valleyName);

      const qt = Number(q.get('t'));
      const detached = q.has('t') && isFinite(qt);
      // `?t=` is the deep link into a moment of the day: it starts detached and
      // held, so a shared link — or a screenshot — always shows that exact hour.
      const t0 = detached ? clamp(qt, 0, 24) : wallClockHours();
      tRef.current = t0;
      modeRef.current = detached ? 'player' : 'live';
      setMode(detached ? 'player' : 'live');
      setTDisp(t0);

      snapRef.current = world.snapshotAt(world.map, world.timeline, t0);
      sceneRef.current = withTimelineFacts(
        buildGenesisScene(
          world.map,
          dayFor(seed0),
          ghostOf(world.map, seed0),
          avatar ? playedFells(world.map, inputsRef.current) : undefined
        ),
        world
      );
      ambRef.current = makeAmbient(pace0);
      settleAmbient(sceneRef.current, ambRef.current, snapRef.current);
      logSigRef.current = logSig(snapRef.current.log);
      setLines(snapRef.current.log.slice(-3));

      // Dev hooks for the screenshot harness: start the transport rolling at a
      // chosen speed so a capture can be taken mid-playback (or mid-midnight).
      const qSpeed = Number(q.get('speed'));
      if (q.has('speed') && isFinite(qSpeed)) {
        let best = 0;
        for (let i = 0; i < SPEEDS.length; i++) {
          if (Math.abs(SPEEDS[i] - qSpeed) < Math.abs(SPEEDS[best] - qSpeed)) best = i;
        }
        speedRef.current = SPEEDS[best];
        setSpeedIdx(best);
      }
      if (q.get('autoplay') === '1') {
        modeRef.current = 'player';
        setMode('player');
        playingRef.current = true;
        setPlaying(true);
      }
      setReady(true);
    }

    // Reassigned wholesale when the visitor picks a different valley, so
    // everything downstream keeps talking to the world that is on screen.
    let world = worldRef.current!;
    let scene = sceneRef.current!;
    let amb = ambRef.current!;

    // The viewport is `vw × vh` CSS pixels and `dw × dh` real ones. Every camera
    // number below stays in CSS pixels — that is what a pointer, a wheel and a
    // layout all speak — and only the render crosses over into device pixels.
    const dpr = size.dpr;
    const vw = Math.max(1, Math.round(size.w));
    const vh = Math.max(1, Math.round(size.h));
    const dw = Math.max(1, Math.round(vw * dpr));
    const dh = Math.max(1, Math.round(vh * dpr));
    canvas.width = dw;
    canvas.height = dh;
    canvas.style.width = `${vw}px`;
    canvas.style.height = `${vh}px`;
    ctx.imageSmoothingEnabled = false;

    /**
     * Snap a wished-for zoom onto the device-pixel grid. At or above one device
     * pixel per world pixel the magnification has to be a whole number or the
     * blit resamples and the art softens; below it we are downsampling anyway,
     * and no whole number is available to snap to.
     *
     * At 1× this is the identity on every rung the ladder used to have, so a
     * desktop's zoom steps are untouched; at 3× it turns them into thirds.
     */
    const snapZoom = (z: number) => (z * dpr >= 1 ? Math.round(z * dpr) / dpr : z);

    /* ---- zoom ladder: fitted overview, then whole-pixel steps ---------- */
    // Both are derived from the *current* map, so a new valley reframes and
    // re-rungs the ladder without the effect having to run again.
    const fitCam = (): Cam => {
      const c = world.map.content;
      const contentW = Math.max(1, (c.u1 - c.u0) * (TW / 2));
      const contentH = Math.max(1, (c.v1 - c.v0) * (TH / 2));
      const raw = Math.min(vw / contentW, vh / contentH);
      // Above one *device* pixel per world pixel the art wants whole-number
      // magnification or the tile edges go uneven; below it, any scale is fine
      // because we are downsampling. On a 3× phone the fitted overview is
      // therefore a third of a CSS pixel per world pixel — exactly one panel
      // pixel — rather than the arbitrary fraction it used to be.
      const overview =
        raw * dpr >= 1 ? Math.floor(raw * dpr) / dpr : Math.max(0.24, raw);
      const ladder: number[] = [overview];
      for (const z of [0.5, 1, 2, 3, 4]) {
        const r = snapZoom(z);
        if (r > ladder[ladder.length - 1] * 1.15) ladder.push(r);
      }
      while (ladder.length < 4) ladder.push(snapZoom(ladder[ladder.length - 1] * 2));
      ladderRef.current = ladder;
      return {
        zoom: overview,
        cx: c.u0 * (TW / 2) + contentW / 2 - vw / overview / 2,
        cy: c.v0 * (TH / 2) + contentH / 2 - vh / overview / 2,
      };
    };
    const home = fitCam();

    const clampCam = (cam: Cam): Cam => {
      const PAD = 160;
      const wpx = vw / cam.zoom;
      const wpy = vh / cam.zoom;
      const lx = scene.x0 - PAD;
      const rx = scene.x1 + PAD;
      const ty = scene.y0 - PAD;
      const by = scene.y1 + PAD;
      cam.cx = wpx >= rx - lx ? (lx + rx) / 2 - wpx / 2 : clamp(cam.cx, lx, rx - wpx);
      cam.cy = wpy >= by - ty ? (ty + by) / 2 - wpy / 2 : clamp(cam.cy, ty, by - wpy);
      return cam;
    };

    /* ---- the founder (additive: PLAY only) ------------------------------
     * The camera keeps the founder a little behind the middle, so there is
     * more to see where they are going. What is eased is their place on the
     * screen, and never the camera on its own: both round to whole pixels of
     * the art, and two things rounding separately shiver against each other.
     *
     * The look ahead turns with the founder and stays when they stop, because
     * a view that drifts back after every stop is a view that never rests.
     *
     * `clampCam` still has the last word, so at the edge of the valley the
     * founder simply walks towards the corner of the frame. */
    const view = { ox: 0, oy: 0, lx: 0, ly: 0, held: false };
    const drawnAt = (): [number, number] => {
      const av = avRef.current!;
      const p = prevRef.current;
      const k = clamp(accumRef.current / TICK_DT, 0, 1);
      return [p.gx + (av.gx - p.gx) * k, p.gy + (av.gy - p.gy) * k];
    };
    const followCam = (dt: number) => {
      const cam = camRef.current!;
      const av = avRef.current!;
      const [gx, gy] = drawnAt();
      const fx = Math.round(isoX(gx, gy));
      const fy = Math.round(isoY(gx, gy));
      if (!view.held) {
        // Taken back from a drag or a new valley: start from what is on screen.
        view.ox = cam.cx + vw / cam.zoom / 2 - fx;
        view.oy = cam.cy + vh / cam.zoom / 2 - fy;
        view.held = true;
      }
      if (av.moving) {
        view.lx = av.lu * LEAD_X;
        view.ly = av.lv * LEAD_Y;
      }
      const gap = Math.hypot(view.lx - view.ox, view.ly - view.oy);
      const k = reducedRef.current ? 1 : 1 - Math.exp(-dt * (1.6 + Math.min(5, gap / 40)));
      view.ox += (view.lx - view.ox) * k;
      view.oy += (view.ly - view.oy) * k;
      const cx = fx + Math.round(view.ox) - vw / cam.zoom / 2;
      const cy = fy + Math.round(view.oy) - vh / cam.zoom / 2;
      const was = [cam.cx, cam.cy];
      cam.cx = cx;
      cam.cy = cy;
      clampCam(cam);
      if (was[0] !== cam.cx || was[1] !== cam.cy) dirtyRef.current = true;
    };
    /** Close enough to see a face, on this screen. */
    const walkZoom = () => snapZoom(vw >= 1000 && vh >= 560 ? 3 : 2.5);
    /** The founder is on the move again: the view is theirs. */
    const takeView = () => {
      if (!followRef.current) view.held = false;
      followRef.current = true;
      if (!fittedRef.current) return;
      fittedRef.current = false;
      const cam = camRef.current!;
      const mx = cam.cx + vw / cam.zoom / 2;
      const my = cam.cy + vh / cam.zoom / 2;
      cam.zoom = walkZoom();
      cam.cx = mx - vw / cam.zoom / 2;
      cam.cy = my - vh / cam.zoom / 2;
      view.held = false;
    };
    /** Where they stand, on the element, for a script to hold a link to. */
    const markFounder = (av: AvatarState) =>
      wrapRef.current?.setAttribute('data-founder', `${av.tick} ${av.gx} ${av.gy}`);
    /**
     * The walk into the address bar. Written on every change of keys and, so
     * a link copied mid-stride has its end, a few times a second while the
     * founder is moving; coalesced so the bar sees the walk rather than the
     * keystrokes. Empty walk, no param.
     */
    const syncWalk = () => {
      if (walkTimerRef.current) return;
      walkTimerRef.current = window.setTimeout(() => {
        walkTimerRef.current = 0;
        const av = avRef.current;
        if (!av) return;
        const url = new URL(window.location.href);
        const s = encodePlayLog({
          walk: oldWalkRef.current,
          walk2: { log: walkRef.current, end: walkRef.current.length ? av.tick : 0 },
          inputs: inputsRef.current,
        });
        if (s) url.searchParams.set('log', s);
        else url.searchParams.delete('log');
        markFounder(av);
        try {
          window.history.replaceState(null, '', url.toString());
        } catch {
          /* Opened from a file or in a frame, or too many changes for the
             browser's taste: the next change tries again. */
        }
      }, 400);
    };
    /** The valley with one more stump in it, baked a step a frame while the
     * axe is still swinging, so the tree comes down without a hitch. */
    let prebake: { target: string; steps: Generator<void, GenesisScene, void>; scene: GenesisScene | null } | null =
      null;
    let ghostKept: { map: GenesisMap; ghost: RuinSpec | null } | null = null;
    const ghostNow = () => {
      if (!ghostKept || ghostKept.map !== world.map) {
        ghostKept = { map: world.map, ghost: ghostOf(world.map, seedRef.current) };
      }
      return ghostKept.ghost;
    };
    const bakeWithout = (target: string, budgetMs: number) => {
      if (!prebake || prebake.target !== target) {
        const fells = playedFells(world.map, [...inputsRef.current, { t: 1, kind: 'fell', target }]);
        prebake = {
          target,
          steps: buildGenesisSceneSteps(world.map, dayFor(seedRef.current), ghostNow(), fells),
          scene: null,
        };
      }
      const until = performance.now() + budgetMs;
      while (!prebake.scene) {
        const r = prebake.steps.next();
        if (r.done) prebake.scene = r.value;
        else if (performance.now() > until) return null;
      }
      return prebake.scene;
    };
    /**
     * Drop the founder where the first house is and put the camera on them.
     * On the page's first world, and only then, a `?log=` in the address bar
     * is replayed first, so the founder is where the link left them before
     * the first frame is painted.
     */
    const placeAvatar = (fromUrl = false) => {
      if (!avatarOn.current) return;
      const snap = snapRef.current!;
      if (fromUrl) {
        const log = decodePlayLog(new URLSearchParams(window.location.search).get('log'));
        oldWalkRef.current = log.walk;
        walkRef.current = log.walk2 ? log.walk2.log : [];
        avRef.current = replayPlay(world.map, snap, log);
        if (log.newer) {
          speak('This walk was saved by a newer version of the page, so it starts at the doorstep.', 8000);
        } else if (log.walk.end > 0 && !log.walk2) {
          speak('A walk from an older version, replayed the way it was walked.', 6000);
        }
      } else {
        oldWalkRef.current = { log: [], end: 0 };
        walkRef.current = [];
        avRef.current = createWalker(world.map, snap);
      }
      markFounder(avRef.current);
      prevRef.current = { gx: avRef.current.gx, gy: avRef.current.gy };
      goRef.current = null;
      fallRef.current = null;
      prebake = null;
      accumRef.current = 0;
      presenceRef.current = '';
      setPresence(null);
      offerRef.current = null;
      setOffer(null);
      swingAtRef.current = null;
      view.lx = view.ly = view.ox = view.oy = 0;
      view.held = true;
      fittedRef.current = false;
      // Snapped, not eased: there is nothing to ease from on the first frame.
      const cam = camRef.current;
      if (cam) {
        // A walking distance rather than a fitted overview: you cannot read a
        // face, a plot or your own hat from the top of the valley. `?zoom=` in
        // the address bar still wins, because the screenshot harness sets it.
        if (!new URLSearchParams(window.location.search).has('zoom')) {
          cam.zoom = walkZoom();
        }
        cam.cx = Math.round(isoX(avRef.current.gx, avRef.current.gy)) - vw / cam.zoom / 2;
        cam.cy = Math.round(isoY(avRef.current.gx, avRef.current.gy)) - vh / cam.zoom / 2;
        clampCam(cam);
      }
      followRef.current = true;
    };
    /* ---- end the founder (additive) -------------------------------------- */

    if (!camRef.current) {
      camRef.current = home;
      // Dev-only camera params, used by the screenshot harness to inspect a
      // particular corner of the valley at a particular magnification.
      const q = new URLSearchParams(window.location.search);
      const qz = Number(q.get('zoom'));
      const qx = Number(q.get('cx'));
      const qy = Number(q.get('cy'));
      if (q.has('zoom') && qz > 0) camRef.current.zoom = snapZoom(qz);
      if (q.has('cx') && isFinite(qx)) camRef.current.cx = qx - vw / camRef.current.zoom / 2;
      if (q.has('cy') && isFinite(qy)) camRef.current.cy = qy - vh / camRef.current.zoom / 2;
    }
    clampCam(camRef.current);
    if (avatarOn.current && !avRef.current) placeAvatar(true);

    /* ---- clock ---------------------------------------------------------- */
    let clock = 8;

    const pushLog = () => {
      const snap = snapRef.current!;
      const sig = logSig(snap.log);
      if (sig === logSigRef.current) return;
      logSigRef.current = sig;
      setLines(snap.log.slice(-3));
    };

    const applyT = (next: number) => {
      const snap = snapRef.current!;
      const t = clamp(next, 0, 24);
      if (Math.abs(t - snap.t) < 1e-7) {
        tRef.current = t;
        return;
      }
      if (t < snap.t - 1e-7) {
        // Any step backwards is a full recompute; the contract promises it is
        // cheap, and it is the only way the derived state stays honest.
        snapRef.current = world.snapshotAt(world.map, world.timeline, t);
        resetAmbient(scene, amb, snapRef.current);
        logSigRef.current = LOG_FORCE;
      } else {
        world.advance(snap, world.timeline, t);
      }
      tRef.current = t;
      dirtyRef.current = true;
      pushLog();
    };

    /* ---- the world waiting on the other side of midnight ----------------
     * Tomorrow costs about 180ms to build: a map, a timeline and a bake. Doing
     * that in one tick is a third of a second of frozen valley, and the valley
     * is at its most watchable right then — the lamps are the only thing left
     * on screen. So the build is broken into steps and one step is taken per
     * frame from 23:24, which is a couple of hundred frames before it is
     * needed even at the slowest playback that can reach midnight. */
    interface Pending {
      seed: number;
      pace: number;
      map: GenesisMap | null;
      world: World | null;
      /** Yesterday's ghost for the seed the clock is heading for — and
       * `prevDaySeed(tomorrow)` is TODAY, so tomorrow's ghost is the landmark
       * of the valley on screen right now. `undefined` = not worked out yet;
       * `null` = worked out, and there is none. It gets a step of its own
       * because working it out means generating the previous day's map. */
      ghost?: RuinSpec | null;
      steps: Generator<void, GenesisScene, void> | null;
      scene: GenesisScene | null;
    }
    let pending: Pending | null = null;

    /** One step of the pre-build; never more than a few milliseconds. */
    const stepPending = (s: number) => {
      if (pending && (pending.seed !== s || pending.pace !== paceRef.current)) pending = null;
      if (!pending) {
        pending = { seed: s, pace: paceRef.current, map: null, world: null, steps: null, scene: null };
        return;
      }
      if (pending.scene) return;
      if (!pending.map) pending.map = loadMap(s, pending.pace);
      else if (!pending.world) pending.world = worldFor(pending.map);
      else if (pending.ghost === undefined) pending.ghost = ghostOf(pending.map, s);
      else if (!pending.steps)
        pending.steps = buildGenesisSceneSteps(pending.map, dayFor(s), pending.ghost);
      else {
        const r = pending.steps.next();
        if (r.done) pending.scene = withTimelineFacts(r.value, pending.world!);
      }
    };

    /** The finished article, whatever the clock did. If midnight arrives before
     * the stepped build does — a scrub straight onto 23:59, or 3600× — the rest
     * of it is simply paid for here, which is what used to happen every time. */
    const ensurePending = (s: number) => {
      while (!pending || pending.seed !== s || pending.pace !== paceRef.current || !pending.scene) {
        stepPending(s);
      }
      return pending as Pending & { world: World; scene: GenesisScene };
    };

    /** A new seed or a new pace both mean a new map, and a new map is a whole
     * new world: ledger, baked terrain, crowd and framing all go. The clock
     * does not — the visitor keeps their hour, and LIVE stays LIVE. */
    const rebuild = (s: number, p: number) => {
      seedRef.current = s;
      paceRef.current = p;
      pending = null;
      // A different valley is a different set of trees, and a different pace
      // is rebuilt from scratch here too: the day's play goes out with it,
      // the same way the walk does when the founder is put back on the step.
      inputsRef.current = [];
      world = loadWorld(s, p);
      worldRef.current = world;
      scene = withTimelineFacts(
        buildGenesisScene(world.map, dayFor(s), ghostOf(world.map, s)),
        world
      );
      sceneRef.current = scene;
      setAmbientPace(amb, p);
      snapRef.current = world.snapshotAt(world.map, world.timeline, tRef.current);
      resetAmbient(scene, amb, snapRef.current);
      settleAmbient(scene, amb, snapRef.current);
      camRef.current = clampCam(fitCam());
      // A different valley is a different set of ground: the founder is put
      // back on the first doorstep of the new one rather than left standing
      // in whatever the old coordinates now happen to be.
      placeAvatar();
      if (avatarOn.current) speak('This is you, at the first doorstep of a new map.', 5000);
      logSigRef.current = LOG_FORCE;
      pushLog();
      setSeed(s);
      setValley(world.map.valleyName);
      dirtyRef.current = true;
      paintOnce();
    };

    /**
     * Midnight. The day the visitor has been watching is over, and the valley
     * has been fading towards black since about 23:40, so the swap itself is
     * invisible: the map, timeline, bake and crowd are all replaced while there
     * is nothing to see, and the light comes back up on a single house.
     *
     * Which seed comes next is the one thing the two modes disagree about.
     * LIVE follows the calendar — the new local date hands out the new seed, and
     * "Today" moves with it. A browsed world just steps to seed + 1, which is
     * the same thing the › button does, and stops being today's world.
     */
    const roll = (nextSeed: number, carryT: number, live: boolean) => {
      const next = ensurePending(nextSeed);
      pending = null;
      world = next.world;
      worldRef.current = world;
      scene = next.scene;
      sceneRef.current = scene;
      seedRef.current = nextSeed;
      if (live) todayRef.current = nextSeed;

      tRef.current = clamp(carryT, 0, 24);
      snapRef.current = world.snapshotAt(world.map, world.timeline, tRef.current);
      resetAmbient(scene, amb, snapRef.current);
      settleAmbient(scene, amb, snapRef.current);
      camRef.current = clampCam(fitCam());
      // Midnight moves the founder too: the valley they were standing in has
      // gone, and tomorrow's first house is somewhere else entirely. So has
      // the day's play.
      inputsRef.current = [];
      placeAvatar();
      if (avatarOn.current) speak('Midnight. A new valley, and you at its first doorstep.', 8000);

      // The ledger starts over: yesterday's closing line goes out with the
      // light, and the founding of the new valley fades in with the pre-dawn.
      logSigRef.current = LOG_FORCE;
      pushLog();
      setSeed(nextSeed);
      setValley(world.map.valleyName);
      setTDisp(tRef.current);
      syncUrl(nextSeed, paceRef.current, true, true);
      dirtyRef.current = true;
    };

    /** The seed the clock is heading towards. */
    const comingSeed = () =>
      modeRef.current === 'live' ? nextDaySeed() : stepSeed(seedRef.current, 1);

    /* ---- the founder (additive: PLAY only): the first verb ----------------
     * F fells the tree on offer. The founder walks up to it, swings for
     * SWING_TICKS, and it goes over; one `fell` goes into the log at the hour
     * on the clock and the day is REBUILT from (seed, inputs) — the timeline
     * is not patched and the snapshot is not nudged, so the world on screen is
     * the world the link reproduces, by construction.
     *
     * The walk up to the tree is written down as headings, the same as if a
     * hand had held them, so the replay needs to know nothing about it. */
    const landTrunk = () => {
      const f = fallRef.current;
      fallRef.current = null;
      dirtyRef.current = true;
      const snap = snapRef.current!;
      if (!f || f.at === undefined || snap.trees.get(f.id) !== 'stump') return;
      snap.felled.set(f.id, f.at);
      scene.veg.size = -1; // look at the trees again
    };
    const landFell = (target: string) => {
      const av = avRef.current;
      const tree = world.map.trees.find((tr) => tr.id === target);
      if (!av || !tree) return;
      // To the hundredth the link keeps, and never ahead of the clock.
      const t = clamp(Math.floor(tRef.current * 100) / 100, 0.02, 23.97);
      const next = inputsRef.current.concat([{ t, kind: 'fell', target }]);
      landTrunk();
      const baked = bakeWithout(target, Infinity)!;
      prebake = null;
      inputsRef.current = next;

      world = { ...world, timeline: buildTimeline(world.map, 1, next) };
      worldRef.current = world;
      carryLife(scene, baked);
      scene = withTimelineFacts(baked, world);
      sceneRef.current = scene;
      snapRef.current = world.snapshotAt(world.map, world.timeline, tRef.current);
      // Nobody else in the valley has moved: the crowd is kept as it stands.
      syncAmbient(scene, amb, snapRef.current);
      // The trunk is on the ground when it gets there: until then the snapshot
      // is not told it is down, and `landTrunk` tells it.
      const snap = snapRef.current;
      fallRef.current = {
        gx: tree.gx, gy: tree.gy, kind: tree.kind, seed: tree.seed, left: FALL_TICKS,
        id: target, at: snap.felled.get(target),
      };
      snap.felled.delete(target);
      logSigRef.current = LOG_FORCE;
      pushLog();
      dirtyRef.current = true;
      syncWalk();
    };
    const fell = () => {
      const av = avRef.current;
      if (!avatarOn.current || !av || av.act > 0 || goRef.current) return;
      const o = offerRef.current;
      if (!o) {
        speak(NO_TREE);
        return;
      }
      if (inputsRef.current.length >= INPUT_LOG_MAX) {
        speak(`${INPUT_LOG_MAX} trees is all one day can remember.`, 2600);
        return;
      }
      // An axe's length to one side of the trunk: the side it will not fall
      // on, if there is ground there.
      const off = (sd: number): [number, number] => [o.gx + 0.44 * sd, o.gy - 0.44 * sd];
      const tree = world.map.trees.find((tr) => tr.id === o.target);
      const mine = tree ? -leanDir(tree.seed) : 1;
      const near = off(mine);
      const at = footingAt(world.map, snapRef.current!, near[0], near[1]).walkable ? near : off(-mine);
      goRef.current = { target: o.target, gx: at[0], gy: at[1], left: APPROACH_TICKS };
      takeView();
      setWalked(true);
      dirtyRef.current = true;
    };
    /** The heading for this tick, with the walk up to a tree folded in. */
    const wantedMask = (av: AvatarState): number => {
      if (av.act > 0) return 0;
      // Once F is pressed the tree has them until it is down, a second or two:
      // a hand still on the keys from walking up must not call it off.
      const go = goRef.current;
      if (!go) return padRef.current || heldMask(heldRef.current);
      const dx = isoX(go.gx, go.gy) - isoX(av.gx, av.gy);
      const dy = isoY(go.gx, go.gy) - isoY(av.gx, av.gy);
      if (go.left-- > 0 && Math.hypot(dx, dy * 2) > 3) return maskToward(dx, dy);
      if (av.vx || av.vy) return 0;
      const tree = world.map.trees.find((tr) => tr.id === go.target);
      goRef.current = null;
      if (!tree || snapRef.current!.trees.get(tree.id)) return 0;
      av.act = SWING_TICKS;
      av.faceRight = isoX(tree.gx, tree.gy) >= isoX(av.gx, av.gy);
      av.lu = av.faceRight ? 1 : -1;
      av.lv = 0;
      swingAtRef.current = go.target;
      return 0;
    };
    /* ---- end the founder (additive) -------------------------------------- */

    api.current = {
      applyT,
      fell,
      paint: () => {
        dirtyRef.current = true;
        if (reducedRef.current) paintOnce();
      },
      takeView,
      fit: () => {
        // The founder lets go of the view, or it would slide straight back.
        followRef.current = false;
        fittedRef.current = true;
        camRef.current = clampCam(fitCam());
        // From up there the founder is a few pixels tall.
        if (avatarOn.current) speak('You are here. Walk to come back down.', 6000);
        dirtyRef.current = true;
        if (reducedRef.current) paintOnce();
      },
      stepZoom: (dir, ax, ay) => {
        const cam = camRef.current!;
        const lad = ladderRef.current;
        let i = 0;
        for (let k = 0; k < lad.length; k++) if (lad[k] <= cam.zoom + 1e-4) i = k;
        const next = lad[clamp(i + dir, 0, lad.length - 1)];
        if (Math.abs(next - cam.zoom) < 1e-4) return;
        fittedRef.current = false;
        // Following, the zoom is about the founder and not about the pointer.
        const own = avatarOn.current && avRef.current && followRef.current ? avRef.current : null;
        const px = own ? (isoX(own.gx, own.gy) - cam.cx) * cam.zoom : (ax ?? vw / 2);
        const py = own ? (isoY(own.gx, own.gy) - cam.cy) * cam.zoom : (ay ?? vh / 2);
        const wx = cam.cx + px / cam.zoom;
        const wy = cam.cy + py / cam.zoom;
        camRef.current = clampCam({
          zoom: next,
          cx: wx - px / next,
          cy: wy - py / next,
        });
        view.held = false;
        dirtyRef.current = true;
        if (reducedRef.current) paintOnce();
      },
      pan: (dx, dy) => {
        const cam = camRef.current!;
        cam.cx -= dx / cam.zoom;
        cam.cy -= dy / cam.zoom;
        clampCam(cam);
        dirtyRef.current = true;
        if (reducedRef.current) paintOnce();
      },
      chooseSeed: (nextSeed) => {
        const s = nextSeed >>> 0;
        if (s === seedRef.current) return;
        rebuild(s, paceRef.current);
      },
      // A bigger pace is a bigger valley, so it regenerates the map too. The
      // seed guarantees everything already on screen stays exactly where it is
      // and simply gains neighbours.
      choosePace: (nextPace) => {
        if (nextPace === paceRef.current) return;
        rebuild(seedRef.current, nextPace);
      },
    };

    /* ---- optional frame-time readout (`?perf=1`, `?perf=2`) ------------- */
    // console.error so the headless screenshot harness, which only relays
    // errors, picks it up.
    //
    // `perf=1` is the whole-frame number and nothing else. `perf=2` adds a
    // second line: the same window broken down by render phase, plus the two
    // per-tick costs that live outside the render (advancing the snapshot and
    // stepping the ambient crowd). Both are strictly additive — with no `perf`
    // in the query string not one stopwatch is read and no sink is installed,
    // so the ordinary visitor pays a single boolean per frame.
    const perfParam = new URLSearchParams(window.location.search).get('perf');
    const perf = perfParam === '1' || perfParam === '2';
    const perf2 = perfParam === '2';
    let pN = 0;
    let pSum = 0;
    let pMax = 0;
    // Tick-level costs, counted per *tick* rather than per painted frame: a
    // held world advances its clock without repainting.
    const phases = perf2 ? emptyPhases() : null;
    let pTicks = 0;
    let pSnapMs = 0;
    let pAmbMs = 0;
    setPerfSink(phases);

    /** What the renderer is told about the founder this frame. */
    function founderNow() {
      const av = avRef.current!;
      const [gx, gy] = drawnAt();
      const f = fallRef.current;
      const o = offerRef.current;
      return {
        gx,
        gy,
        faceRight: av.faceRight,
        moving: av.moving,
        phase: av.phase,
        still: reducedRef.current ? 0 : av.still,
        act: av.act,
        view: viewOf(av),
        offer: o,
        fall: f ? { ...f, p: 1 - f.left / FALL_TICKS } : null,
      };
    }
    /** Pin the two tags to what they are about. */
    function placeTags() {
      const cam = camRef.current!;
      const put = (el: HTMLElement | null, wx: number, wy: number, under = false) => {
        if (!el) return;
        const half = el.offsetWidth / 2 + 8;
        const x = clamp((wx - Math.round(cam.cx)) * cam.zoom, half, Math.max(half, vw - half));
        const at = (wy - Math.round(cam.cy)) * cam.zoom;
        const y = under ? at : Math.max(at, el.offsetHeight + 8);
        el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, ${under ? '0' : '-100%'})`;
      };
      const [gx, gy] = drawnAt();
      put(tagRef.current, Math.round(isoX(gx, gy)), Math.round(isoY(gx, gy)) - 30);
      const o = offerRef.current;
      // Dragged away or fitted, the tag would only land on the page's own text.
      if (offerTagRef.current) offerTagRef.current.style.visibility = followRef.current ? '' : 'hidden';
      // Under the tree's mark, and under the founder's feet when they are the lower.
      if (o) put(offerTagRef.current, Math.round(isoX(o.gx, o.gy)), Math.round(Math.max(isoY(o.gx, o.gy) + 13, isoY(gx, gy) + 8)), true);
    }

    function paintOnce() {
      const cam = camRef.current!;
      const t0 = perf ? performance.now() : 0;
      renderGenesis(
        ctx!,
        scene,
        amb,
        snapRef.current!,
        { ...cam, vw, vh, dpr },
        clock,
        // Null on every world that never asked for a player, which is the
        // whole of what keeps a seed-only frame identical to the byte.
        avatarOn.current && avRef.current
          ? founderNow()
          : null
      );
      if (avatarOn.current && avRef.current) placeTags();
      dirtyRef.current = false;
      if (!perf) return;
      const ms = performance.now() - t0;
      pSum += ms;
      pMax = Math.max(pMax, ms);
      if (++pN >= 120) {
        console.error(
          `PERF render avg ${(pSum / pN).toFixed(2)}ms max ${pMax.toFixed(2)}ms ` +
            `(${(1000 / (pSum / pN)).toFixed(0)} fps ceiling) zoom ${camRef.current!.zoom} ` +
            `dpr ${dpr} devscale ${(camRef.current!.zoom * dpr).toFixed(3)} ` +
            `t=${tRef.current.toFixed(2)} trees=${scene.map.trees.length}`
        );
        if (phases) {
          const n = Math.max(1, phases.frames);
          const k = Math.max(1, pTicks);
          const p = (v: number) => (v / n).toFixed(3);
          const sum =
            phases.setup + phases.veg + phases.bg + phases.roads + phases.build + phases.occl +
            phases.draw + phases.fx + phases.blit + phases.post + phases.wild;
          console.error(
            `PERF2 avg ${(pSum / pN).toFixed(3)} max ${pMax.toFixed(3)} | ` +
              `setup ${p(phases.setup)} bg ${p(phases.bg)} roads ${p(phases.roads)} veg ${p(phases.veg)} ` +
              `build ${p(phases.build)} occl ${p(phases.occl)} draw ${p(phases.draw)} ` +
              `fx ${p(phases.fx)} blit ${p(phases.blit)} post ${p(phases.post)} wild ${p(phases.wild)} ` +
              `other ${Math.max(0, pSum / pN - sum / n).toFixed(3)} | ` +
              `amb ${(pAmbMs / k).toFixed(3)} snap ${(pSnapMs / k).toFixed(3)} | ` +
              `items ${p(phases.items)} halos ${p(phases.halos)} repairs ${p(phases.repairs)} ` +
              `bots ${amb.bots.length + amb.walkers.length + amb.diggers.length} ` +
              `smoke ${amb.smoke.length} sparks ${amb.sparks.length} ` +
              `trees ${scene.map.trees.length} sites ${scene.map.sites.length} | ` +
              `zoom ${camRef.current!.zoom.toFixed(4)} dpr ${dpr} vw ${vw} vh ${vh} ` +
              `t ${tRef.current.toFixed(3)} pace ${paceRef.current} seed ${seedRef.current}`
          );
          Object.assign(phases, emptyPhases());
          pTicks = 0;
          pSnapMs = 0;
          pAmbMs = 0;
        }
        pN = 0;
        pSum = 0;
        pMax = 0;
      }
    }

    /* ---- the tick ------------------------------------------------------- */
    // Tomorrow is built a step per frame from here on, deep in the dark, so the
    // boundary itself is free of any hitch at any playback speed — and so is
    // every frame leading up to it.
    const PREGEN_AT = 23.4;
    let uiAccum = 0;
    const tick = (dt: number) => {
      const running = modeRef.current === 'live' || playingRef.current;
      if (perf2) pTicks++;
      const tSnap0 = perf2 ? performance.now() : 0;
      if (modeRef.current === 'live') {
        const wall = wallClockHours();
        // The wall clock only ever runs forward, so a large step *backwards* is
        // the calendar turning over underneath us.
        if (wall < tRef.current - 12) roll(daySeed(), wall, true);
        else applyT(wall);
      } else if (playingRef.current) {
        const raw = tRef.current + (dt * speedRef.current) / 3600;
        if (raw >= 24) roll(stepSeed(seedRef.current, 1), raw - 24, false);
        else applyT(raw);
      }
      // A pre-built world is only worth its ~30MB of baked canvases while
      // midnight is actually coming. Scrub or pause back into the day and it is
      // dropped again; the next approach to 23:24 rebuilds it.
      if (perf2) pSnapMs += performance.now() - tSnap0;
      if (tRef.current < PREGEN_AT) pending = null;
      else if (running) stepPending(comingSeed());
      const tAmb0 = perf2 ? performance.now() : 0;
      syncAmbient(scene, amb, snapRef.current!);
      if (running && !reducedRef.current) {
        clock += dt;
        stepAmbient(scene, amb, snapRef.current!, dt);
        dirtyRef.current = true;
      }
      if (perf2) pAmbMs += performance.now() - tAmb0;

      /* ---- the founder (additive: PLAY only) ----------------------------
       * The one fixed-rate thing in this file. Real time goes into an
       * accumulator and comes out as whole 1/60s ticks; the key state is read
       * ONCE per tick, not per event, so the walk is a function of (tick
       * number, keys held) and of nothing else. Drop a frame, run at 144Hz,
       * throttle the tab — the founder ends up on the same tile.
       *
       * `MAX_CATCHUP` is the fuse: a tab that has been in the background for a
       * minute owes sixty seconds of walking, and paying that off in one frame
       * would fire the founder across the valley. It is dropped instead, and
       * that is the one place this is NOT replayable — which is exactly why a
       * real input log has to be written by the tick, not reconstructed from
       * the clock afterwards. */
      if (avatarOn.current && avRef.current) {
        accumRef.current = Math.min(accumRef.current + dt, TICK_DT * MAX_CATCHUP);
        const av = avRef.current;
        let stepped = 0;
        let changed = false;
        while (accumRef.current >= TICK_DT) {
          accumRef.current -= TICK_DT;
          const mask = wantedMask(av);
          // The log is written by the tick that uses the heading, before it
          // does. Mid-swing there is none, and the log says so.
          if (recordMask(walkRef.current, av.tick + 1, mask)) changed = true;
          const swinging = av.act > 0;
          prevRef.current.gx = av.gx;
          prevRef.current.gy = av.gy;
          stepWalker(world.map, snapRef.current!, av, mask);
          stepped++;
          if (av.moving) walkedFor.current++;
          if (swinging && av.act === 0 && swingAtRef.current) {
            const target = swingAtRef.current;
            swingAtRef.current = null;
            landFell(target);
          }
          if (fallRef.current && --fallRef.current.left <= 0) landTrunk();
        }
        // While the axe is up there is time to bake what comes after it.
        if (av.act > 0 && swingAtRef.current) bakeWithout(swingAtRef.current, 5);
        if (av.moving || av.act > 0 || fallRef.current || !reducedRef.current) dirtyRef.current = true;
        if (followRef.current) followCam(dt);
        if (stepped) {
          if (walkedFor.current > 45) setWalked(true);
          // What could be done from here, re-read every tick like the presence
          // line; the tag only re-renders when the target changes.
          const busy = av.act > 0 || goRef.current || fallRef.current;
          const o = busy ? null : offerAt(world.map, snapRef.current!, av, offerRef.current?.target);
          if ((o ? o.target : '') !== (offerRef.current ? offerRef.current.target : '')) {
            offerRef.current = o;
            setOffer(o);
            if (o) setSay((was) => (was === NO_TREE ? '' : was));
            dirtyRef.current = true;
          }
          // A change of heading, or a founder still on the move: the address
          // bar is owed the walk's end. Standing still owes it nothing.
          if (changed || av.moving) syncWalk();
          // The ledger's attention, re-read every frame: standing still while
          // the crew tops the roof out beside you should change the line.
          const p = presenceAt(world.map, snapRef.current!, av);
          const k = p ? p.key : '';
          if (k !== presenceRef.current) {
            presenceRef.current = k;
            setPresence(p);
          }
        }
      }
      /* ---- end the founder (additive) ------------------------------------ */

      uiAccum += dt;
      if (uiAccum > 0.12) {
        uiAccum = 0;
        // Half a world-minute is the finest the readout can show; anything
        // smaller is a React render nobody can see.
        setTDisp((prev) => (Math.abs(prev - tRef.current) > 0.008 ? tRef.current : prev));
      }
      if (dirtyRef.current) paintOnce();
    };

    paintOnce();

    let raf = 0;
    let timer = 0;
    // A founder needs every frame even so: at four a second nobody can walk. The
    // valley itself stays as still as it was asked to be.
    if (reduced && !avatarOn.current) {
      // No animation loop at all: a slow heartbeat keeps LIVE and playback
      // honest, and everything else repaints on demand.
      timer = window.setInterval(() => tick(0.25), 250);
    } else {
      let last = performance.now();
      const loop = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        tick(dt);
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }

    return () => {
      if (raf) cancelAnimationFrame(raf);
      if (timer) window.clearInterval(timer);
      if (phases) setPerfSink(null);
      if (walkTimerRef.current) {
        window.clearTimeout(walkTimerRef.current);
        walkTimerRef.current = 0;
      }
    };
  }, [size]);

  /* -------------------------------- input -------------------------------- */
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    if (e.pointerType === 'touch') setTouch(true);
    // One finger moves the map; a second one down does not take it over.
    if (drag.current && avatarOn.current) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  }, []);

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    // A drag is the visitor taking the camera off the founder. It stays theirs
    // until the next key on the keyboard, which is what makes "look over there
    // for a second" and "walk over there" two different gestures.
    followRef.current = false;
    api.current?.pan(e.clientX - d.x, e.clientY - d.y);
    d.x = e.clientX;
    d.y = e.clientY;
  }, []);

  const onPointerUp = useCallback((e: React.PointerEvent) => {
    if (drag.current?.id !== e.pointerId) return;
    drag.current = null;
    // Let go while still walking, and the view goes back to the walk.
    if (padRef.current || heldRef.current.length) api.current?.takeView();
  }, []);

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      // Embedded, a plain wheel is the visitor scrolling the page and the map
      // has no business swallowing it; ctrl/⌘ + wheel is the zoom gesture, and
      // it is also what a trackpad pinch arrives as.
      if (embed && !e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      api.current?.stepZoom(e.deltaY < 0 ? 1 : -1, e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [ready, embed]);

  /* ------------------------------ transport ------------------------------ */
  const detach = useCallback(() => {
    modeRef.current = 'player';
    setMode('player');
  }, []);

  /** Dragging the scrubber fires a change per pixel; the address bar only has
   * to catch up once the hand comes to rest. */
  const momentTimer = useRef(0);
  const syncMoment = useCallback(() => {
    window.clearTimeout(momentTimer.current);
    momentTimer.current = window.setTimeout(
      () => syncUrl(seedRef.current, paceRef.current, false),
      220
    );
  }, [syncUrl]);
  useEffect(() => () => window.clearTimeout(momentTimer.current), []);

  const seek = useCallback(
    (t: number) => {
      detach();
      api.current?.applyT(t);
      setTDisp(clamp(t, 0, 24));
      api.current?.paint();
      syncMoment();
    },
    [detach, syncMoment]
  );

  const togglePlay = useCallback(() => {
    detach();
    playingRef.current = !playingRef.current;
    setPlaying(playingRef.current);
    api.current?.paint();
    syncMoment();
  }, [detach, syncMoment]);

  const cycleSpeed = useCallback(() => {
    setSpeedIdx((i) => {
      const n = (i + 1) % SPEEDS.length;
      speedRef.current = SPEEDS[n];
      return n;
    });
  }, []);

  /* -------------------------------- worlds ------------------------------- */
  const pickSeed = useCallback(
    (next: number) => {
      const s = next >>> 0;
      if (s === seedRef.current) return;
      api.current?.chooseSeed(s);
      syncUrl(s, paceRef.current, true);
    },
    [syncUrl]
  );

  const cyclePace = useCallback(() => {
    const n = (paceIndex(paceRef.current) + 1) % PACES.length;
    setPaceIdx(n);
    api.current?.choosePace(PACES[n]);
    // A different pace is a different map, so any hand-set camera is stale too.
    syncUrl(seedRef.current, PACES[n], true);
  }, [syncUrl]);

  /**
   * The disclosure swaps one control for the other, so whichever one the hand
   * (or the tab key) was on is about to stop existing: hand focus straight to
   * its counterpart. On a wide screen both are display:none — `offsetParent`
   * catches that — and nothing moves at all.
   */
  const showBar = useCallback((open: boolean) => {
    setBarOpen(open);
    requestAnimationFrame(() => {
      const el = open ? foldRef.current : chipRef.current;
      if (el && el.offsetParent !== null) el.focus();
    });
  }, []);

  const goLive = useCallback(() => {
    modeRef.current = 'live';
    setMode('live');
    playingRef.current = false;
    setPlaying(false);
    api.current?.applyT(wallClockHours());
    setTDisp(wallClockHours());
    api.current?.paint();
    // Back on the wall clock, so the deep-linked hour goes out of the URL.
    syncMoment();
  }, [syncMoment]);

  /* ---- the founder (additive: PLAY only) ---------------------------------
   * WASD and the arrows are the same four directions, and both are HELD keys:
   * keydown puts one on the list, keyup takes it off, and the simulation tick
   * is the only thing that ever reads it. A key repeat is not a step.
   *
   * On the play route the arrows belong to the founder, so the quarter-hour
   * seek they do everywhere else is off. The transport keeps space, and the
   * scrubber and the buttons are all still there.
   * ------------------------------------------------------------------------ */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' && e.key === ' ') return;
      // On a scrolling page space and the arrows are the page's, right up until
      // the visitor has actually put focus inside the world.
      if (embed && !wrapRef.current?.contains(document.activeElement)) return;
      if (avatar) {
        // A key held with ⌘, Ctrl or Alt is the browser's. macOS also never
        // sends the keyup of a key let go while ⌘ is down, so drop them all.
        if (e.metaKey || e.ctrlKey || e.altKey) {
          heldRef.current = [];
          return;
        }
        // The arrows still nudge the time slider for somebody who tabbed to it.
        if (WALK_KEYS[e.code] && !(tag === 'INPUT' && e.code.startsWith('Arrow'))) {
          e.preventDefault();
          if (e.repeat || heldRef.current.includes(e.code)) return;
          heldRef.current = [...heldRef.current, e.code];
          api.current?.takeView();
          return;
        }
        if (e.code === 'KeyF') {
          e.preventDefault();
          if (!e.repeat) api.current?.fell();
          return;
        }
      }
      if (e.key === ' ') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        seek(tRef.current - 0.25);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        seek(tRef.current + 0.25);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Meta') heldRef.current = [];
      else heldRef.current = heldRef.current.filter((c) => c !== e.code);
    };
    // A tab that loses focus mid-stride would otherwise come back still
    // walking, because the keyup happened somewhere else.
    const release = () => {
      heldRef.current = [];
      padRef.current = 0;
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', release);
    document.addEventListener('visibilitychange', release);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', release);
      document.removeEventListener('visibilitychange', release);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [togglePlay, seek, embed, avatar]);

  /** A click or a drag on the page's own controls leaves them holding the
   * keyboard, and the walk needs it back. Tabbing to one is left alone. */
  const onClickCapture = useCallback((e: React.MouseEvent) => {
    if (!avatarOn.current || e.detail === 0) return;
    (document.activeElement as HTMLElement | null)?.blur?.();
  }, []);

  const latest = lines.length ? lines[lines.length - 1].text : '';
  const pct = (clamp(tDisp, 0, 24) / 24) * 100;
  /** The dark either side of midnight: the ledger goes quiet with the valley. */
  const hush = tDisp >= 23.7 || tDisp < 0.25;

  return (
    <div
      className={`genesis${embed ? ' gen-embed' : ''}${barOpen ? ' gen-open' : ''}${
        avatar ? ' gen-play-page' : ''
      }${avatar && touch ? ' gen-touch' : ''}`}
      ref={wrapRef}
      onClickCapture={avatar ? onClickCapture : undefined}
    >
      <style>{CSS}</style>
      <canvas
        ref={canvasRef}
        className="gen-canvas"
        // Embedded, the world is one stop on a page: it takes focus so the
        // transport keys have somewhere to belong before they fire.
        tabIndex={embed ? 0 : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        aria-label={`A pixel-art valley called ${valley}, ${
          mode === 'live' ? 'live at' : 'held at'
        } ${fmtClock(tDisp)} of its first day.`}
        role="img"
      />

      {/* ---- the founder (additive: PLAY only) ---- */}
      {avatar && (say || !walked) ? (
        <p className="gen-tag gen-me" ref={tagRef} role="status">
          {say || (
            <>
              <b>This is you.</b>{' '}
              {touch ? 'Hold the pad to walk.' : 'WASD or arrows to walk.'}
            </>
          )}
        </p>
      ) : null}
      {avatar && offer && !touch ? (
        <p className="gen-tag gen-fellable" ref={offerTagRef}>
          <kbd>{offer.key}</kbd> {offer.label}
        </p>
      ) : null}
      {avatar && touch ? (
        <>
          <WalkPad headingRef={padRef} onStart={() => api.current?.takeView()} />
          <button
            type="button"
            className={`gen-axe${offer ? ' on' : ''}`}
            onPointerDown={(e) => {
              e.preventDefault();
              api.current?.fell();
            }}
            onClick={(e) => {
              // The keyboard's way in; a finger has already been heard above.
              if (e.detail === 0) api.current?.fell();
            }}
            aria-label={offer ? offer.label : 'Fell a tree. None close enough'}
          >
            <svg viewBox="0 0 16 16" width="30" height="30" aria-hidden="true" shapeRendering="crispEdges">
              <path fill="#b3855b" d="M3 13h2v2H3zM4 11h2v2H4zM5 9h2v2H5zM6 7h2v2H6zM7 5h2v2H7zM8 3h2v2H8z" />
              <path fill="#8b8494" d="M9 1h3v1h2v2h1v4h-3V7h-2V5H9z" />
            </svg>
            <span>{offer ? offer.label.replace('Fell the ', 'Fell ') : 'Fell'}</span>
          </button>
        </>
      ) : null}
      {/* ---- end the founder (additive) ---- */}

      <div className={`gen-ticker${hush ? ' gen-hush' : ''}`} aria-hidden="true">
        {/* ---- the founder (additive: PLAY only) ----
            The ledger noticing you, at the head of the ledger's own column and
            in the ledger's own voice — inverted, because this is the one line
            in the stack that is about the reader rather than about the day. */}
        {avatar && presence ? (
          <p className="gen-you" key={presence.key}>
            <span className="gen-stamp">You</span>
            {presence.text}
          </p>
        ) : null}
        {lines.map((l, i) => (
          <p key={`${l.t}-${l.text}`} data-age={lines.length - 1 - i}>
            <span className="gen-stamp">{fmtClock(l.t)}</span>
            {l.text}
          </p>
        ))}
      </div>
      <p className="gen-sr" aria-live="polite">
        {latest}
      </p>

      {/* One top-right column: zoom, then the valley's own nameplate, which is
          also the door to the seed browser. The top *left* is left clear for
          whatever page the world is embedded in wants to say. */}
      <div className="gen-corner">
        <div className="gen-zoom">
          <button type="button" onClick={() => api.current?.stepZoom(1)} aria-label="Zoom in">
            +
          </button>
          <button type="button" onClick={() => api.current?.stepZoom(-1)} aria-label="Zoom out">
            −
          </button>
          <button type="button" onClick={() => api.current?.fit()}>
            Fit
          </button>
        </div>

        <div className="gen-world" role="group" aria-label="Which valley">
          <button
            type="button"
            className={`gen-wid${worldOpen ? ' on' : ''}`}
            onClick={() => setWorldOpen((v) => !v)}
            aria-expanded={worldOpen}
            aria-label={`${valley || 'This valley'}, seed ${seed}. Browse other valleys`}
            title="Browse other valleys"
          >
            <b>{valley || '…'}</b>
            <span>· seed {seed}</span>
            <i aria-hidden="true">{worldOpen ? '▴' : '▾'}</i>
          </button>

          {worldOpen && (
            <div className="gen-wrow">
              <button
                type="button"
                className="gen-wshuffle"
                onClick={() => pickSeed(randomSeed())}
                title="Generate a valley from a random seed"
              >
                New valley
              </button>
              <button
                type="button"
                className="gen-wstep"
                onClick={() => pickSeed(stepSeed(seedRef.current, -1))}
                aria-label="Previous seed"
                title="Previous seed"
              >
                ‹
              </button>
              <button
                type="button"
                className="gen-wstep"
                onClick={() => pickSeed(stepSeed(seedRef.current, 1))}
                aria-label="Next seed"
                title="Next seed"
              >
                ›
              </button>
              <button
                type="button"
                className={`gen-wtoday${seed === todayRef.current ? ' on' : ''}`}
                onClick={() => pickSeed(todayRef.current)}
                aria-pressed={seed === todayRef.current}
                title="Back to the valley this date generates"
              >
                Today
              </button>
            </div>
          )}
        </div>

        {embed && (
          <p className="gen-hint" aria-hidden="true">
            drag to roam · ctrl + scroll to zoom
          </p>
        )}
      </div>

      {/* The folded transport, and the only chrome along the base of a phone:
          the hour, whether the world is on the wall clock, and a way back to
          the controls. A wide screen never sees it — the bar is always there. */}
      <button
        type="button"
        ref={chipRef}
        className={`gen-chip${mode === 'live' ? ' on' : ''}`}
        onClick={() => showBar(true)}
        aria-expanded={barOpen}
        aria-controls="gen-transport"
        aria-label={`${fmtClock(tDisp)}${
          mode === 'live' ? ', live' : ''
        } — show the world clock controls`}
      >
        <b aria-hidden="true">{fmtClock(tDisp)}</b>
        <span className="gen-chiplive" aria-hidden="true">
          LIVE
        </span>
        <i aria-hidden="true">▴</i>
      </button>

      <div className="gen-bar" id="gen-transport" role="group" aria-label="World clock">
        <button
          type="button"
          className="gen-ico"
          onClick={() => seek(0)}
          aria-label="Restart the day"
          title="Restart the day"
        >
          ⏮
        </button>
        <button
          type="button"
          className="gen-ico gen-play"
          onClick={togglePlay}
          aria-label={playing ? 'Pause' : 'Play'}
          title={playing ? 'Pause (space)' : 'Play (space)'}
        >
          {playing ? '❚❚' : '▶'}
        </button>
        <button
          type="button"
          className="gen-speed"
          onClick={cycleSpeed}
          aria-label={`Speed: ${SPEEDS[speedIdx]} times`}
          title="Playback speed"
        >
          ×{SPEEDS[speedIdx]}
        </button>
        <button
          type="button"
          className="gen-pace"
          onClick={cyclePace}
          aria-label={`Ambition: ${PACE_LABELS[paceIdx]}× as much valley built today`}
          title="Ambition — how much the valley builds today"
        >
          <span className="gen-plab" aria-hidden="true">
            pace
          </span>
          <b aria-hidden="true">{PACE_LABELS[paceIdx]}×</b>
        </button>

        <div className="gen-scrub">
          <div className="gen-track" aria-hidden="true">
            <div className="gen-fill" style={{ width: `${pct}%` }} />
          </div>
          <span className="gen-knob" aria-hidden="true" style={{ left: `${pct}%` }} />
          <input
            type="range"
            min={0}
            max={24}
            step={0.05}
            value={clamp(tDisp, 0, 24)}
            onChange={(e) => seek(Number(e.target.value))}
            aria-label="World time in hours"
            aria-valuetext={`${fmtClock(tDisp)}`}
          />
        </div>

        <span className="gen-clock">
          <span className="gen-day">Day of {valley || '…'}</span>
          <b>{fmtClock(tDisp)}</b>
        </span>

        <button
          type="button"
          className={`gen-live${mode === 'live' ? ' on' : ''}`}
          onClick={goLive}
          aria-pressed={mode === 'live'}
          title="Follow the wall clock"
        >
          LIVE
        </button>

        <button
          type="button"
          ref={foldRef}
          className="gen-ico gen-fold"
          onClick={() => showBar(false)}
          aria-label="Hide the world clock controls"
          title="Hide the controls"
        >
          ▾
        </button>
      </div>
    </div>
  );
}

/* ---- the founder (additive: PLAY only) ---------------------------------- *
 * The thumb pad. It writes the heading under the thumb into a ref that the
 * tick reads, exactly where the held keys go, and draws its own knob without
 * a React render. It is its own element with its own pointer, so one thumb
 * walks while another finger drags the map.
 * ------------------------------------------------------------------------- */
const PAD_DEAD = 9;
const PAD_REACH = 40;

function WalkPad({
  headingRef,
  onStart,
}: {
  headingRef: React.RefObject<number>;
  onStart: () => void;
}) {
  const knob = useRef<HTMLSpanElement | null>(null);
  const id = useRef<number | null>(null);
  /** The direction the current heading was picked for, so a thumb resting on
   * the line between two does not flicker between them. */
  const picked = useRef(0);

  const track = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left - r.width / 2;
    const y = e.clientY - r.top - r.height / 2;
    const d = Math.hypot(x, y);
    const k = d > PAD_REACH ? PAD_REACH / d : 1;
    if (knob.current) knob.current.style.transform = `translate(${x * k}px, ${y * k}px)`;
    if (d < PAD_DEAD) {
      headingRef.current = 0;
      return;
    }
    const a = Math.atan2(y, x);
    const turn = Math.abs(Math.atan2(Math.sin(a - picked.current), Math.cos(a - picked.current)));
    if (headingRef.current && turn < 0.12) return;
    const mask = maskToward(x, y);
    if (!headingRef.current) onStart();
    if (mask !== headingRef.current) {
      headingRef.current = mask;
      picked.current = a;
    }
  };
  const end = (e: React.PointerEvent<HTMLDivElement>) => {
    if (id.current !== e.pointerId) return;
    id.current = null;
    headingRef.current = 0;
    if (knob.current) knob.current.style.transform = '';
  };

  useEffect(
    () => () => {
      headingRef.current = 0;
    },
    [headingRef]
  );

  return (
    <div
      className="gen-pad"
      aria-hidden="true"
      onPointerDown={(e) => {
        if (id.current !== null) return;
        id.current = e.pointerId;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        track(e);
      }}
      onPointerMove={(e) => {
        if (id.current === e.pointerId) track(e);
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
      onContextMenu={(e) => e.preventDefault()}
    >
      <i>▴</i>
      <i>▸</i>
      <i>▾</i>
      <i>◂</i>
      <span ref={knob} />
    </div>
  );
}
/* ---- end the founder (additive) ----------------------------------------- */

/* --------------------------------- styles -------------------------------- */

const CSS = `
.genesis {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #3f7f66;
  color: #413a55;
  font-family: system-ui, sans-serif;
  /* Vertical page scrolling always wins on touch; horizontal drags roam. */
  touch-action: pan-y;
}
.gen-canvas {
  display: block;
  width: 100%;
  height: 100%;
  cursor: grab;
  image-rendering: pixelated;
  outline: none;
}
.gen-canvas:active { cursor: grabbing; }
.gen-canvas:focus-visible { box-shadow: inset 0 0 0 3px rgba(99, 201, 168, 0.85); }

.gen-bar {
  position: absolute;
  left: 50%;
  bottom: 18px;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  border-radius: 999px;
  background: rgba(253, 248, 239, 0.94);
  border: 1px solid rgba(65, 58, 85, 0.14);
  box-shadow: 0 8px 26px rgba(31, 28, 45, 0.28);
  backdrop-filter: blur(6px);
  max-width: min(760px, calc(100% - 32px));
}
.gen-bar button {
  font: inherit;
  color: #413a55;
  background: rgba(99, 201, 168, 0.14);
  border: 1px solid rgba(65, 58, 85, 0.12);
  border-radius: 999px;
  cursor: pointer;
  line-height: 1;
  transition: background 0.15s ease, color 0.15s ease;
}
.gen-bar button:hover { background: rgba(99, 201, 168, 0.32); }
.gen-ico { width: 32px; height: 32px; font-size: 0.8rem; }
.gen-play { background: #63c9a8; }
.gen-speed {
  height: 32px;
  padding: 0 10px;
  font-variant-numeric: tabular-nums;
  font-size: 0.82rem;
}
/* Work pace is not playback speed, so it does not look like it: warmer fill,
   a standing label, and the multiplier the other way round. */
.gen-pace {
  height: 32px;
  padding: 0 9px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
  background: rgba(240, 199, 94, 0.26);
  border-color: rgba(160, 120, 24, 0.28) !important;
}
.gen-bar button.gen-pace:hover { background: rgba(240, 199, 94, 0.5); }
.gen-plab {
  font-size: 0.5rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  opacity: 0.6;
}
.gen-pace b { font-size: 0.8rem; font-variant-numeric: tabular-nums; }

.gen-scrub { position: relative; flex: 1 1 200px; min-width: 120px; height: 32px; }
.gen-track {
  position: absolute;
  inset: 50% 0 auto 0;
  transform: translateY(-50%);
  height: 8px;
  border-radius: 999px;
  background: rgba(65, 58, 85, 0.14);
  overflow: hidden;
}
.gen-fill { height: 100%; background: linear-gradient(90deg, #63c9a8, #8ad9bd); }
.gen-scrub input {
  position: absolute;
  inset: 0;
  width: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}
.gen-knob {
  position: absolute;
  top: 50%;
  width: 12px;
  height: 12px;
  margin-left: -6px;
  border-radius: 50%;
  background: #fdf8ef;
  border: 2px solid #2f9e7d;
  transform: translateY(-50%);
  pointer-events: none;
}
.gen-clock {
  display: flex;
  flex-direction: column;
  line-height: 1.15;
  font-size: 0.72rem;
  white-space: nowrap;
}
.gen-clock .gen-day { opacity: 0.6; }
.gen-clock b { font-size: 0.98rem; font-variant-numeric: tabular-nums; }
.gen-live {
  height: 32px;
  padding: 0 12px;
  font-size: 0.72rem;
  letter-spacing: 0.08em;
  font-weight: 700;
}
.gen-live.on { background: #63c9a8; color: #17301f; }

/* Both halves of the phone disclosure sit idle on a wide screen: the bar is
   simply always open there, so neither the chip nor its fold button exists. */
.gen-chip, .gen-fold { display: none; }

.gen-corner {
  position: absolute;
  right: 16px;
  top: 16px;
  z-index: 3;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
}
.gen-zoom {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.gen-zoom button {
  font: inherit;
  font-size: 0.78rem;
  width: 34px;
  height: 30px;
  border-radius: 9px;
  color: #413a55;
  background: rgba(253, 248, 239, 0.92);
  border: 1px solid rgba(65, 58, 85, 0.14);
  cursor: pointer;
  box-shadow: 0 3px 10px rgba(31, 28, 45, 0.2);
}
.gen-zoom button:hover { background: #fff; }

.gen-world {
  display: flex;
  flex-direction: column;
  gap: 5px;
  align-items: flex-end;
}
.gen-wrow {
  display: flex;
  gap: 5px;
  padding: 5px;
  border-radius: 10px;
  background: rgba(253, 248, 239, 0.92);
  border: 1px solid rgba(65, 58, 85, 0.14);
  box-shadow: 0 3px 10px rgba(31, 28, 45, 0.2);
}
.gen-world button {
  font: inherit;
  font-size: 0.72rem;
  height: 26px;
  color: #413a55;
  background: rgba(99, 201, 168, 0.16);
  border: 1px solid rgba(65, 58, 85, 0.12);
  border-radius: 7px;
  cursor: pointer;
  line-height: 1;
  padding: 0 9px;
  transition: background 0.15s ease, color 0.15s ease;
}
.gen-world button:hover { background: rgba(99, 201, 168, 0.36); }
.gen-wstep { width: 24px; padding: 0 !important; font-size: 0.85rem !important; }
.gen-wtoday.on { background: #63c9a8; color: #17301f; font-weight: 700; }
/* The nameplate doubles as the disclosure for the seed browser: the valley
   always says who it is, and the tools for swapping it stay one click away. */
.gen-world button.gen-wid {
  display: flex;
  align-items: baseline;
  gap: 4px;
  height: auto;
  margin: 0;
  padding: 4px 9px;
  border-radius: 8px;
  font-size: 0.68rem;
  line-height: 1.3;
  font-weight: 700;
  color: #413a55;
  background: rgba(253, 248, 239, 0.92);
  border: 1px solid rgba(65, 58, 85, 0.14);
  box-shadow: 0 3px 10px rgba(31, 28, 45, 0.2);
}
.gen-world button.gen-wid:hover { background: #fff; }
.gen-wid span {
  font-weight: 400;
  opacity: 0.6;
  font-variant-numeric: tabular-nums;
}
.gen-wid i {
  font-style: normal;
  font-size: 0.6rem;
  opacity: 0.55;
  margin-left: 1px;
}

.gen-hint {
  margin: 0;
  padding: 3px 10px;
  border-radius: 999px;
  background: rgba(253, 248, 239, 0.72);
  border: 1px solid rgba(65, 58, 85, 0.12);
  color: #6b6684;
  font-size: 0.68rem;
  line-height: 1.4;
  pointer-events: none;
}

.gen-ticker {
  position: absolute;
  left: 16px;
  bottom: 18px;
  max-width: min(360px, 42vw);
  display: flex;
  flex-direction: column;
  gap: 4px;
  pointer-events: none;
}
.gen-ticker p {
  margin: 0;
  padding: 5px 10px;
  border-radius: 8px;
  font-size: 0.76rem;
  line-height: 1.35;
  background: rgba(253, 248, 239, 0.9);
  border: 1px solid rgba(65, 58, 85, 0.1);
  animation: gen-in 0.45s ease both;
}
/* ---- the founder (additive: PLAY only) ------------------------------------
 * The ledger is what the day is doing; this line is what the day is doing
 * AROUND YOU. Flush against the stack at the same 4px gap the two read as one
 * list and the eye takes the top line for the oldest entry, which is backwards.
 * So: inverted, held off the stack by a gap of its own, and standing on a mint
 * rule that nothing else in the ticker has. */
.gen-ticker p.gen-you {
  background: rgba(65, 58, 85, 0.93);
  border-color: rgba(253, 248, 239, 0.22);
  border-left: 3px solid #4fd0a4;
  color: #fdf8ef;
  margin-bottom: 9px;
  max-width: 330px;
}
.gen-ticker p.gen-you .gen-stamp {
  color: #7fe0bd;
  text-transform: uppercase;
  font-size: 0.68rem;
  letter-spacing: 0.06em;
}
.gen-ticker.gen-hush p.gen-you { opacity: 0.86; }
/* ---- end the founder (additive) ---- */
.gen-ticker p[data-age='1'] { opacity: 0.72; }
.gen-ticker p[data-age='2'] { opacity: 0.48; }
/* The last hour of a world, and the first minutes of the next one. */
.gen-ticker p { transition: opacity 0.9s ease; }
.gen-ticker.gen-hush p { opacity: 0.34; }
.gen-stamp {
  font-variant-numeric: tabular-nums;
  color: #2f9e7d;
  font-weight: 700;
  margin-right: 7px;
}
@keyframes gen-in {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: none; }
}
@media (prefers-reduced-motion: reduce) {
  .gen-ticker p { animation: none; }
}

.gen-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}

/* Roughly where pointers become fingers: there is no wheel and no ctrl key. */
@media (max-width: 820px) {
  .gen-hint { display: none; }
}

/* A phone is nearly all world, so the chrome earns its space or goes.
 *
 * The ledger goes: three toasts across the bottom-left were most of the valley
 * on a 390pt screen. Nothing is lost — every line still reaches the aria-live
 * mirror below, which is where a screen reader was reading them from anyway.
 *
 * The transport folds: what is left at rest is one chip with the hour on it,
 * and a tap brings back the whole bar. The bar itself cannot hold the transport
 * in one pill at this width without clipping the end off, so when it is open it
 * stops being a pill: the controls keep the top row, the day gets the full
 * width underneath to scrub along, and the buttons grow to something a thumb
 * can actually hit.
 *
 * The zoom column and the nameplate stay put through all of it — they are two
 * small things against the top-right corner, they never cover the settlement
 * (which fits and centres itself), and folding them away too would leave a
 * phone with no way to look closer at the one thing it came for. */
@media (max-width: 620px) {
  .gen-ticker { display: none; }

  .gen-chip {
    position: absolute;
    left: 50%;
    bottom: 12px;
    transform: translateX(-50%);
    z-index: 3;
    display: flex;
    align-items: center;
    gap: 9px;
    height: 40px;
    padding: 0 8px 0 15px;
    border-radius: 999px;
    font: inherit;
    color: #413a55;
    background: rgba(253, 248, 239, 0.94);
    border: 1px solid rgba(65, 58, 85, 0.14);
    box-shadow: 0 8px 26px rgba(31, 28, 45, 0.28);
    backdrop-filter: blur(6px);
    cursor: pointer;
  }
  .gen-chip b { font-size: 0.98rem; font-variant-numeric: tabular-nums; }
  .gen-chiplive {
    padding: 3px 7px;
    border-radius: 999px;
    font-size: 0.58rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    background: rgba(65, 58, 85, 0.1);
    color: #6b6684;
  }
  .gen-chip.on .gen-chiplive { background: #63c9a8; color: #17301f; }
  .gen-chip i { font-style: normal; font-size: 0.7rem; opacity: 0.5; }

  /* The disclosure itself. Everything else in this block describes the bar as
     it looks *once it is open*. */
  .gen-bar { display: none; }
  .genesis.gen-open .gen-bar { display: flex; }
  .genesis.gen-open .gen-chip { display: none; }
  .gen-fold { display: block; }

  .gen-bar {
    left: 10px;
    right: 10px;
    bottom: 12px;
    transform: none;
    max-width: none;
    flex-wrap: wrap;
    gap: 8px;
    padding: 8px 10px;
    border-radius: 20px;
  }
  .gen-clock { display: none; }
  .gen-ico { width: 40px; height: 40px; }
  .gen-speed, .gen-pace, .gen-live { height: 40px; }
  /* The one control that has to sit at the far end of the row. */
  .gen-live { margin-left: auto; }
  .gen-scrub { order: 2; flex: 1 0 100%; min-width: 0; height: 26px; }
  .gen-wid span { display: none; }
  .gen-world button { font-size: 0.68rem; padding: 0 7px; }
  .gen-corner { right: 10px; top: 10px; gap: 6px; }
}

/* ---- the founder (additive: PLAY only) ------------------------------------
 * Everything below hangs off .gen-play-page, which only the avatar sets. */
.gen-play-page { touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
.gen-tag {
  position: absolute;
  left: 0;
  top: 0;
  z-index: 2;
  margin: 0;
  padding: 5px 10px;
  max-width: min(280px, calc(100% - 24px));
  border-radius: 8px;
  font-size: 0.8rem;
  line-height: 1.35;
  pointer-events: none;
  width: max-content;
  will-change: transform;
}
.gen-me {
  color: #fdf8ef;
  background: rgba(65, 58, 85, 0.94);
  border: 1px solid rgba(253, 248, 239, 0.3);
  text-align: center;
}
.gen-fellable {
  color: #413a55;
  background: #fdf8ef;
  border: 1px solid #4fd0a4;
  padding: 3px 9px 3px 4px;
  font-size: 0.76rem;
}
.gen-fellable kbd {
  display: inline-block;
  min-width: 1.5em;
  margin-right: 3px;
  border-radius: 4px;
  background: #1f7a5e;
  color: #fff;
  font: inherit;
  font-weight: 700;
  text-align: center;
}
.gen-pad {
  position: absolute;
  left: max(14px, env(safe-area-inset-left));
  bottom: max(18px, env(safe-area-inset-bottom));
  z-index: 3;
  width: 128px;
  height: 128px;
  border-radius: 50%;
  background: rgba(253, 248, 239, 0.62);
  border: 2px solid rgba(65, 58, 85, 0.35);
  touch-action: none;
}
.gen-pad i {
  position: absolute;
  inset: 0;
  display: flex;
  justify-content: center;
  padding-top: 3px;
  font-style: normal;
  font-size: 0.9rem;
  line-height: 1;
  color: rgba(65, 58, 85, 0.75);
  pointer-events: none;
}
.gen-pad i:nth-of-type(2) { align-items: center; justify-content: flex-end; padding: 0 6px; }
.gen-pad i:nth-of-type(3) { align-items: flex-end; padding: 0 0 3px; }
.gen-pad i:nth-of-type(4) { align-items: center; justify-content: flex-start; padding: 0 6px; }
.gen-pad span {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 52px;
  height: 52px;
  margin: -26px 0 0 -26px;
  border-radius: 50%;
  background: #c23a4b;
  border: 3px solid #fdf8ef;
  box-shadow: 0 2px 8px rgba(31, 28, 45, 0.35);
  pointer-events: none;
}
.gen-axe {
  position: absolute;
  right: max(14px, env(safe-area-inset-right));
  bottom: max(28px, env(safe-area-inset-bottom));
  z-index: 3;
  width: 92px;
  height: 92px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  border-radius: 50%;
  border: 2px solid rgba(65, 58, 85, 0.3);
  background: rgba(253, 248, 239, 0.62);
  color: #413a55;
  font: inherit;
  font-size: 0.72rem;
  font-weight: 700;
  line-height: 1.05;
  touch-action: none;
}
.gen-axe svg { opacity: 0.55; }
.gen-axe.on { background: #fdf8ef; border-color: #1f7a5e; box-shadow: 0 0 0 4px rgba(79, 208, 164, 0.55); }
.gen-axe.on svg { opacity: 1; }
/* With thumbs along the bottom, the clock and its controls go to the top,
   and the ledger makes room as it does on any phone. */
@media (max-width: 1560px) {
  .gen-play-page .gen-ticker { bottom: 82px; }
}
.gen-touch .gen-ticker { display: none; }
.gen-touch .gen-chip {
  position: absolute;
  left: 10px;
  top: 10px;
  bottom: auto;
  transform: none;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 9px;
  height: 40px;
  padding: 0 8px 0 15px;
  border-radius: 999px;
  font: inherit;
  color: #413a55;
  background: rgba(253, 248, 239, 0.94);
  border: 1px solid rgba(65, 58, 85, 0.14);
}
.gen-touch .gen-chip i { transform: rotate(180deg); }
.gen-touch .gen-bar { display: none; bottom: auto; top: 10px; z-index: 4; }
.gen-touch.gen-open .gen-bar { display: flex; flex-wrap: wrap; }
.gen-touch.gen-open .gen-corner { top: 122px; }
.gen-touch .gen-scrub { order: 2; flex: 1 1 60%; }
.gen-touch .gen-clock { order: 3; display: flex; }
.gen-touch .gen-clock .gen-day { display: none; }
.gen-touch.gen-open .gen-chip { display: none; }
.gen-touch .gen-fold { display: block; transform: rotate(180deg); }
/* ---- end the founder (additive) ---- */
`;
