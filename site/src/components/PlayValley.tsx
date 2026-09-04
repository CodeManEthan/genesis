/**
 * Genesis play — the verb surface.
 *
 * ROUND 1 SLICE: what the verbs are, and how the world offers them. Two other
 * slices own the avatar proper and the input-log seam; both are stubbed here in
 * the simplest way that lets the offer be seen.
 *
 *   THE AVATAR is a stub: a founder-shaped marker walked with the arrow keys.
 *   THE SOLVER is a stub: pressing a verb writes straight into the
 *     WorldSnapshot (a tree to `stump`, a road's built fraction forward, heads
 *     out of `population`) instead of going back through `plan()` and rebuilding
 *     the timeline. The clock is held while it does. So the CONSEQUENCE is one
 *     frame deep — but the OFFER (where it appears, what it costs, what the
 *     ledger says) is the real thing this slice is about.
 *
 * See docs/play-verbs.md for the verb table and what the solver could honestly
 * do with each one.
 *
 * Nothing in `src/` changes. This whole file lives in the site, consumes the
 * package's public exports, and is reachable only from /play.
 */

import { useEffect, useRef, useState } from 'react';
import {
  TH,
  TW,
  isoX,
  isoY,
  type BuildingSpec,
  type GenesisMap,
  type SiteSpec,
  type Timeline,
  type WorldSnapshot,
} from '@codemanethan/genesis/types';
import { generateMap } from '@codemanethan/genesis/gen';
import { advance, buildTimeline, festivalAt, snapshotAt } from '@codemanethan/genesis/timeline';
import { chopDoneTimes } from '@codemanethan/genesis/living';
import { dayInfo } from '@codemanethan/genesis/daytype';
import { ghostFor } from '@codemanethan/genesis/ghost';
import {
  buildGenesisScene,
  makeAmbient,
  renderGenesis,
  settleAmbient,
  stepAmbient,
  syncAmbient,
  type Ambient,
  type GenesisScene,
} from '@codemanethan/genesis/scene';

/* -------------------------------------------------------------------------- */
/* the verbs                                                                  */
/* -------------------------------------------------------------------------- */

type VerbId = 'fell' | 'raise' | 'stake' | 'crew' | 'lead';

interface Verb {
  id: VerbId;
  key: string;
  name: string;
  /** how far off the ground the offer's leader starts, in world px */
  lift: number;
}

const VERBS: Record<VerbId, Verb> = {
  fell: { id: 'fell', key: 'F', name: 'Fell', lift: 40 },
  raise: { id: 'raise', key: 'R', name: 'Raise', lift: 30 },
  stake: { id: 'stake', key: 'S', name: 'Stake the road head', lift: 10 },
  crew: { id: 'crew', key: 'C', name: 'Raise a crew', lift: 18 },
  lead: { id: 'lead', key: 'L', name: 'Lead them here', lift: 22 },
};

/** One thing in the world that a verb can act on, right now. */
interface Offer {
  verb: Verb;
  /** the tile the offer points at */
  gx: number;
  gy: number;
  /** what it is, in the ledger's voice — "a standing oak", "the north lane" */
  noun: string;
  /** what it costs the day, in the ledger's voice */
  cost: string;
  /** distance from the founder, in tiles */
  d: number;
  /**
   * What gets the card. Distance, less a standing allowance per verb: a road
   * head, a town well or a staked plot is a landmark and outranks whatever
   * birch happens to be a tile nearer. Every other offer in reach still shows
   * its key, driven in at its own feet.
   */
  score: number;
  /** what the ledger writes when the verb is spent */
  line: string;
  apply: (snap: WorldSnapshot) => void;
}

/* -------------------------------------------------------------------------- */
/* geometry                                                                   */
/* -------------------------------------------------------------------------- */

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function fmtClock(t: number): string {
  const c = clamp(t, 0, 23.9999);
  const h = Math.floor(c);
  return `${pad2(h)}:${pad2(Math.floor((c - h) * 60))}`;
}

/** point at arclength fraction `f` along a tile-space polyline */
function pointAt(pts: [number, number][], f: number): [number, number] {
  if (!pts.length) return [0, 0];
  if (pts.length === 1) return pts[0];
  const seg: number[] = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    seg.push(d);
    total += d;
  }
  if (!(total > 0)) return pts[0];
  let want = clamp(f, 0, 1) * total;
  for (let i = 0; i < seg.length; i++) {
    if (want <= seg[i] || i === seg.length - 1) {
      const u = seg[i] > 0 ? clamp(want / seg[i], 0, 1) : 0;
      return [
        pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u,
        pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u,
      ];
    }
    want -= seg[i];
  }
  return pts[pts.length - 1];
}

const TREE_NOUN: Record<string, string> = {
  oak: 'a standing oak',
  pine: 'a standing pine',
  fir: 'a standing fir',
  birch: 'a standing birch',
  willow: 'a willow on the bank',
  blossom: 'a blossom tree',
  hedgerow: 'a length of hedgerow',
};

/* -------------------------------------------------------------------------- */
/* what is on offer where the founder is standing                             */
/* -------------------------------------------------------------------------- */

const REACH = 5.5;

interface Hand {
  /** heads the founder is walking around with, and where they came from */
  n: number;
  from: string;
}

function offersAt(
  map: GenesisMap,
  snap: WorldSnapshot,
  gx: number,
  gy: number,
  hand: Hand | null
): Offer[] {
  const out: Offer[] = [];
  const near = (x: number, y: number) => Math.hypot(x - gx, y - gy);

  /* ---- FELL: a tree still standing ----------------------------------- */
  for (const tr of map.trees) {
    const d = near(tr.gx, tr.gy);
    if (d > REACH) continue;
    const st = snap.trees.get(tr.id);
    if (st === 'stump' || st === 'felling') continue;
    out.push({
      verb: VERBS.fell,
      gx: tr.gx,
      gy: tr.gy,
      noun: TREE_NOUN[tr.kind] ?? `a standing ${tr.kind}`,
      cost: 'one axe, and twenty minutes of it',
      d,
      score: d,
      line: 'An axe goes into a trunk nobody had marked. It is down before the crew notice.',
      apply: (s) => {
        s.trees.set(tr.id, 'stump');
        s.felled.set(tr.id, s.t);
      },
    });
  }

  /* ---- RAISE: a plot the crews have not started ----------------------- */
  let plot: { b: BuildingSpec; site: SiteSpec; d: number } | null = null;
  for (const site of map.sites) {
    if (!snap.founded.has(site.id)) continue;
    for (const b of site.buildings) {
      const st = snap.buildings.get(b.id);
      if (!st || st.status === 'done' || st.status === 'building') continue;
      const d = near(b.gx, b.gy);
      if (d > REACH) continue;
      if (!plot || d < plot.d) plot = { b, site, d };
    }
  }
  if (plot) {
    const { b, site, d } = plot;
    out.push({
      verb: VERBS.raise,
      gx: b.gx,
      gy: b.gy,
      noun: `${b.label} at ${site.name}, still on its stakes`,
      cost: 'the next crew free — and the plot behind it waits that much longer',
      d,
      score: d - 2.0,
      line: `They leave the rest on stakes and put every hand on ${b.label} at ${site.name}.`,
      apply: (s) => {
        s.buildings.set(b.id, { status: 'building', progress: 0.42 });
      },
    });
  }

  /* ---- STAKE: the built end of a road --------------------------------- */
  for (const r of map.roads) {
    const frac = snap.roads.get(r.id) ?? 0;
    const [ex, ey] = pointAt(r.pts as [number, number][], frac);
    const d = near(ex, ey);
    if (d > REACH) continue;
    const to = map.sites.find((s) => s.id === r.to);
    const done = frac >= 0.999;
    out.push({
      verb: VERBS.stake,
      gx: ex,
      gy: ey,
      noun: done
        ? `the ${r.kind} runs out here`
        : `the ${r.kind} head, ${Math.round(frac * 100)}% of the way to ${to ? to.name : 'nowhere'}`,
      cost: 'forty minutes of head time, and the axes go out in front of it',
      d,
      score: d - 3.0,
      line: 'A line of stakes past the last one. The head has somewhere new to be.',
      apply: (s) => {
        s.roads.set(r.id, Math.min(1, frac + 0.22));
      },
    });
  }

  /* ---- CREW: heads out of a town ------------------------------------- */
  if (!hand) {
    for (const site of map.sites) {
      if (!snap.founded.has(site.id)) continue;
      const pop = snap.population.get(site.id) ?? 0;
      // A town never empties itself: four out, and at least two stay.
      if (pop < 6) continue;
      const well = site.props.find((p) => p.kind === 'well');
      const wx = well ? well.gx : site.gx;
      const wy = well ? well.gy : site.gy;
      const d = near(wx, wy);
      if (d > REACH) continue;
      const left = pop - 4;
      out.push({
        verb: VERBS.crew,
        gx: wx,
        gy: wy,
        noun: `${site.name}: ${pop} settlers, one well`,
        cost:
          left > 4
            ? `four heads. ${site.name} keeps ${left} and keeps both its gangs`
            : `four heads. ${site.name} drops to ${left} and loses its second gang`,
        d,
        score: d - 3.0,
        line: `Four out of ${site.name} with axes and a week's bread. The rest of it will have to wait for them.`,
        apply: (s) => {
          s.population.set(site.id, Math.max(0, pop - 4));
        },
      });
    }
  }

  /* ---- LEAD: wherever the founder is standing, while carrying a crew --- */
  if (hand) {
    out.push({
      verb: VERBS.lead,
      gx,
      gy,
      noun: `${hand.n} out of ${hand.from}, following`,
      cost: 'the walk, and they are no use to anybody during it',
      d: 0,
      // The crew tag under the founder IS this offer: it follows him, carries
      // its own key, and never needs the card. So it is ranked out of the way.
      score: 99,
      line: `They are led out past the last stump and told to start there. ${hand.from} does not expect them back.`,
      apply: () => {},
    });
  }

  out.sort((a, b) => a.score - b.score);
  return out;
}

/* -------------------------------------------------------------------------- */
/* the island                                                                 */
/* -------------------------------------------------------------------------- */

interface Cam {
  cx: number;
  cy: number;
  zoom: number;
}

interface Feet {
  gx: number;
  gy: number;
}

export default function PlayValley() {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [size, setSize] = useState<{ w: number; h: number; dpr: number } | null>(null);
  const [ready, setReady] = useState(false);

  /* Everything the overlay draws, republished from the loop once a frame. */
  const [view, setView] = useState<{
    cam: Cam;
    feet: Feet;
    offers: Offer[];
    hand: Hand | null;
    t: number;
    valley: string;
    seed: number;
    town: string;
  } | null>(null);
  const [ledger, setLedger] = useState<{ t: number; text: string }[]>([]);

  const mapRef = useRef<GenesisMap | null>(null);
  const tlRef = useRef<Timeline | null>(null);
  const snapRef = useRef<WorldSnapshot | null>(null);
  const sceneRef = useRef<GenesisScene | null>(null);
  const ambRef = useRef<Ambient | null>(null);
  const camRef = useRef<Cam | null>(null);
  const feetRef = useRef<Feet>({ gx: 0, gy: 0 });
  const handRef = useRef<Hand | null>(null);
  const heldRef = useRef<Set<string>>(new Set());
  const dirtyRef = useRef(true);
  const spentRef = useRef(0);

  /* ------------------------------- sizing ------------------------------- */
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const read = () => {
      const r = el.getBoundingClientRect();
      const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
      setSize((prev) =>
        prev && prev.dpr === dpr && Math.abs(prev.w - r.width) < 1 && Math.abs(prev.h - r.height) < 1
          ? prev
          : { w: Math.max(1, r.width), h: Math.max(1, r.height), dpr }
      );
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* --------------------------- world + the loop -------------------------- */
  useEffect(() => {
    if (!size || size.w < 2 || size.h < 2) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const q = new URLSearchParams(window.location.search);
    const num = (k: string, dflt: number) => {
      const v = Number(q.get(k));
      return q.has(k) && isFinite(v) ? v : dflt;
    };

    if (!mapRef.current) {
      const seed = num('seed', 42) >>> 0;
      const pace = clamp(num('pace', 1), 0.25, 4);
      const map = generateMap(seed, pace);
      const tl = buildTimeline(map);
      const t0 = clamp(num('t', 11), 0, 24);
      const snap = snapshotAt(map, tl, t0);
      const scene = buildGenesisScene(map, dayInfo(seed, null), ghostFor(map, (seed - 1) >>> 0));
      scene.fest = festivalAt(map, tl);
      scene.chopDone = chopDoneTimes(tl);
      const amb = makeAmbient(pace);
      settleAmbient(scene, amb, snap);

      mapRef.current = map;
      tlRef.current = tl;
      snapRef.current = snap;
      sceneRef.current = scene;
      ambRef.current = amb;

      // The founder starts on the founding town's green, unless ?at= says
      // otherwise. `?at=gx,gy` is the dev shortcut the screenshots use.
      const s0 = map.sites[0];
      let gx = s0 ? s0.gx : 0;
      let gy = s0 ? s0.gy : 0;
      const at = (q.get('at') ?? '').split(',').map(Number);
      if (at.length === 2 && isFinite(at[0]) && isFinite(at[1])) {
        gx = at[0];
        gy = at[1];
      }
      feetRef.current = { gx, gy };
      setLedger(snap.log.slice(-2));
      setReady(true);
    }

    const map = mapRef.current!;
    const tl = tlRef.current!;
    const scene = sceneRef.current!;
    const amb = ambRef.current!;

    const dpr = size.dpr;
    const vw = Math.max(1, Math.round(size.w));
    const vh = Math.max(1, Math.round(size.h));
    canvas.width = Math.max(1, Math.round(vw * dpr));
    canvas.height = Math.max(1, Math.round(vh * dpr));
    canvas.style.width = `${vw}px`;
    canvas.style.height = `${vh}px`;
    ctx.imageSmoothingEnabled = false;

    // Whole-device-pixel magnification, or the art softens. A founder-scale
    // walk wants to be close in; 2 CSS px per world px is the readable rung.
    const wantZoom = clamp(num('zoom', 2), 0.5, 4);
    const zoom = wantZoom * dpr >= 1 ? Math.round(wantZoom * dpr) / dpr : wantZoom;

    /** Frame the founder left of centre, so the offer has room to its right. */
    const follow = (): Cam => {
      const f = feetRef.current;
      return {
        zoom,
        cx: isoX(f.gx, f.gy) - vw / zoom / 2 + 90,
        cy: isoY(f.gx, f.gy) - vh / zoom / 2 - 30,
      };
    };
    camRef.current = follow();

    /* ---- walking ------------------------------------------------------- */
    const held = heldRef.current;
    const KEYS: Record<string, [number, number]> = {
      ArrowUp: [-1, -1],
      ArrowDown: [1, 1],
      ArrowLeft: [-1, 1],
      ArrowRight: [1, -1],
      w: [-1, -1],
      s: [1, 1],
      a: [-1, 1],
      d: [1, -1],
    };

    /** Walk the founder to the nearest thing a given verb can act on. */
    const jumpTo = (id: VerbId) => {
      const snap = snapRef.current!;
      // A wide sweep: search from every site green, take the closest hit.
      let best: { gx: number; gy: number; d: number } | null = null;
      const probes: [number, number][] = [[feetRef.current.gx, feetRef.current.gy]];
      for (const s of map.sites) probes.push([s.gx, s.gy]);
      for (const r of map.roads) {
        const f = snap.roads.get(r.id) ?? 0;
        probes.push(pointAt(r.pts as [number, number][], f));
      }
      for (const [px, py] of probes) {
        for (const o of offersAt(map, snap, px, py, handRef.current)) {
          if (o.verb.id !== id) continue;
          const d = Math.hypot(o.gx - feetRef.current.gx, o.gy - feetRef.current.gy);
          if (!best || d < best.d) best = { gx: o.gx, gy: o.gy, d };
          break;
        }
      }
      if (!best) return;
      // Stand a stride off it, not on top of it.
      const dx = feetRef.current.gx - best.gx;
      const dy = feetRef.current.gy - best.gy;
      const m = Math.hypot(dx, dy) || 1;
      feetRef.current = { gx: best.gx + (dx / m) * 2.2, gy: best.gy + (dy / m) * 2.2 };
      dirtyRef.current = true;
    };

    const spend = (o: Offer) => {
      const snap = snapRef.current!;
      o.apply(snap);
      if (o.verb.id === 'crew') {
        const site = map.sites.find((s) => (snap.population.get(s.id) ?? 0) >= 0 && o.noun.startsWith(s.name));
        handRef.current = { n: 4, from: site ? site.name : 'the valley' };
      }
      if (o.verb.id === 'lead') handRef.current = null;
      spentRef.current++;
      setLedger((prev) => [...prev, { t: snap.t, text: o.line }].slice(-3));
      syncAmbient(scene, amb, snap);
      for (let i = 0; i < 24; i++) stepAmbient(scene, amb, snap, 1 / 12);
      dirtyRef.current = true;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key;
      if (KEYS[k]) {
        held.add(k);
        e.preventDefault();
        return;
      }
      const snap = snapRef.current!;
      const offers = offersAt(map, snap, feetRef.current.gx, feetRef.current.gy, handRef.current);
      const lower = k.toLowerCase();
      // Any key the world is currently showing — the card's, or one of the
      // stakes driven in around it — spends the nearest offer of that verb.
      const showing = offers.find((o) => o.verb.key.toLowerCase() === lower);
      if (showing) {
        spend(showing);
        e.preventDefault();
        return;
      }
      // Dev shortcut: walk to the nearest thing each verb can act on.
      const JUMP: Record<string, VerbId> = { '1': 'fell', '2': 'raise', '3': 'stake', '4': 'crew' };
      if (JUMP[k]) {
        jumpTo(JUMP[k]);
        e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => held.delete(e.key);
    const onBlur = () => held.clear();
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    /* ---- click to walk ------------------------------------------------- */
    const onClick = (e: MouseEvent) => {
      const cam = camRef.current!;
      const r = canvas.getBoundingClientRect();
      const wx = cam.cx + (e.clientX - r.left) / cam.zoom;
      const wy = cam.cy + (e.clientY - r.top) / cam.zoom;
      // invert isoX/isoY
      const u = wx / (TW / 2);
      const v = wy / (TH / 2);
      feetRef.current = { gx: (v + u) / 2, gy: (v - u) / 2 };
      dirtyRef.current = true;
    };
    canvas.addEventListener('click', onClick);

    /* ---- the loop ------------------------------------------------------ */
    let raf = 0;
    let last = performance.now();
    let clock = 8;
    let pubEvery = 0;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      clock += dt;

      if (held.size) {
        let dx = 0;
        let dy = 0;
        for (const k of held) {
          const v = KEYS[k];
          if (v) {
            dx += v[0];
            dy += v[1];
          }
        }
        if (dx || dy) {
          const m = Math.hypot(dx, dy) || 1;
          const SPEED = 5.4; // tiles a second
          feetRef.current = {
            gx: feetRef.current.gx + (dx / m) * SPEED * dt,
            gy: feetRef.current.gy + (dy / m) * SPEED * dt,
          };
          dirtyRef.current = true;
        }
      }

      const snap = snapRef.current!;
      // The clock is HELD. A play world is rebuilt from the input log, and the
      // log seam is another worker's slice; running the day forward here would
      // paper over what is stubbed.
      advance(snap, tl, snap.t);
      stepAmbient(scene, amb, snap, dt);
      camRef.current = follow();
      renderGenesis(ctx, scene, amb, snap, { ...camRef.current!, vw, vh, dpr }, clock);

      if (--pubEvery <= 0) {
        pubEvery = 3;
        const all = offersAt(map, snap, feetRef.current.gx, feetRef.current.gy, handRef.current);
        // The nearest thing gets the card; every OTHER verb in reach gets its
        // key driven in at its own feet, once.
        const offers: Offer[] = [];
        const seenVerb = new Set<VerbId>();
        for (const o of all) {
          if (seenVerb.has(o.verb.id)) continue;
          seenVerb.add(o.verb.id);
          offers.push(o);
          if (offers.length >= 5) break;
        }
        const s0 = map.sites[0];
        setView({
          cam: camRef.current!,
          feet: { ...feetRef.current },
          offers,
          hand: handRef.current,
          t: snap.t,
          valley: map.valleyName,
          seed: map.seed,
          town: s0 ? s0.name : map.valleyName,
        });
      }
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('click', onClick);
    };
  }, [size]);

  /* ------------------------------- overlay ------------------------------- */
  const sx = (gx: number, gy: number) =>
    view ? (isoX(gx, gy) - view.cam.cx) * view.cam.zoom : 0;
  const sy = (gx: number, gy: number) =>
    view ? (isoY(gx, gy) - view.cam.cy) * view.cam.zoom : 0;

  const offer = view?.offers[0] ?? null;
  const rest = view ? view.offers.slice(1) : [];
  const z = view?.cam.zoom ?? 2;
  const vw = size ? size.w : 1280;

  // Where the card hangs: up and off to one side of the thing, on a leader.
  const px = offer ? sx(offer.gx, offer.gy) : 0;
  const py = offer ? sy(offer.gx, offer.gy) : 0;
  const lift = offer ? offer.verb.lift * z : 0;
  const CARD_W = 250;
  const CARD_DY = 54;
  // Hang it right unless the right-hand edge is in the way.
  const side = px + 108 + CARD_W < vw - 16 ? 1 : -1;
  const cardX = side > 0 ? px + 108 : px - 108 - CARD_W;
  const cardY = py - lift - CARD_DY;
  const fx = view ? sx(view.feet.gx, view.feet.gy) : 0;
  const fy = view ? sy(view.feet.gx, view.feet.gy) : 0;

  return (
    <div className="pv" ref={wrapRef}>
      <canvas className="pv-canvas" ref={canvasRef} tabIndex={0} />

      {view && (
        <>
          {/* How far the founder can make himself heard. A diamond, because
              the ground is a diamond grid — a circle here would belong to a
              different game. */}
          <svg className="pv-lead" aria-hidden="true">
            <polygon
              points={[
                `${fx},${fy - ((REACH * TH) / 2) * z}`,
                `${fx + ((REACH * TW) / 2) * z},${fy}`,
                `${fx},${fy + ((REACH * TH) / 2) * z}`,
                `${fx - ((REACH * TW) / 2) * z},${fy}`,
              ].join(' ')}
              fill="rgba(99,201,168,0.07)"
              stroke="rgba(253,248,239,0.6)"
              strokeWidth="3"
            />
            <polygon
              points={[
                `${fx},${fy - ((REACH * TH) / 2) * z}`,
                `${fx + ((REACH * TW) / 2) * z},${fy}`,
                `${fx},${fy + ((REACH * TH) / 2) * z}`,
                `${fx - ((REACH * TW) / 2) * z},${fy}`,
              ].join(' ')}
              fill="none"
              stroke="rgba(47,158,125,0.85)"
              strokeWidth="1"
              strokeDasharray="4 6"
            />
          </svg>

          {/* the founder — a stub marker, not the avatar slice's work.
              He carries a staff so his silhouette clears a tree canopy, and
              stands on his own tile so the eye can find him in the wood. */}
          <svg
            className="pv-feet"
            style={{
              left: sx(view.feet.gx, view.feet.gy),
              top: sy(view.feet.gx, view.feet.gy),
              width: 34 * z,
              height: 40 * z,
            }}
            viewBox="0 0 34 40"
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            <polygon
              points="17,32 33,38 17,44 1,38"
              fill="rgba(99,201,168,0.22)"
              stroke="#2f9e7d"
              strokeWidth="1"
            />
            <ellipse cx="17" cy="38" rx="6" ry="2.4" fill="rgba(20,30,26,0.3)" />
            {/* cream casing, so he never disappears into a dark canopy */}
            <rect x="12" y="17" width="10" height="21" fill="rgba(253,248,239,0.85)" />
            <rect x="14" y="24" width="6" height="13" fill="#413a55" />
            <rect x="14" y="24" width="6" height="6" fill="#fdf8ef" />
            <rect x="15" y="19" width="4" height="5" fill="#d9b98a" />
            <rect x="13" y="17" width="8" height="3" fill="#413a55" />
            {/* the staff and its pennant */}
            <rect x="21" y="6" width="2" height="32" fill="rgba(253,248,239,0.85)" />
            <rect x="21.5" y="7" width="1" height="30" fill="#5c4630" />
            {/* His flag is cream; a mint one belongs to the offer, not to him. */}
            <polygon
              points="22,7 31,10 22,13"
              fill="#fdf8ef"
              stroke="#413a55"
              strokeWidth="0.8"
            />
          </svg>

          {/* the crew in hand, walking behind him */}
          {view.hand && (
            <div
              className="pv-hand"
              style={{
                left: sx(view.feet.gx, view.feet.gy),
                top: sy(view.feet.gx, view.feet.gy) + 10 * z,
              }}
            >
              <svg width={13 * z} height={9 * z} viewBox="0 0 13 9" aria-hidden="true">
                {[0, 4, 8].map((x, i) => (
                  <g key={x}>
                    <rect x={x} y={4 - (i % 2)} width="2" height="5" fill="#413a55" />
                    <rect x={x} y={1 - (i % 2)} width="2" height="3" fill="#d9b98a" />
                  </g>
                ))}
              </svg>
              <b>
                <kbd>L</kbd>
                lead {view.hand.n} out of {view.hand.from}
              </b>
            </div>
          )}

          {/* everything else in reach: its key, driven in at its own feet.
              A verb list would be a HUD; this is the world labelled. */}
          {rest.filter((o) => o.verb.id !== 'lead').map((o) => (
            <div
              key={`${o.verb.id}-${o.gx.toFixed(2)}-${o.gy.toFixed(2)}`}
              className="pv-also"
              style={{ left: sx(o.gx, o.gy), top: sy(o.gx, o.gy) }}
            >
              {o.verb.key}
            </div>
          ))}

          {/* the offer, standing where the thing stands */}
          {offer && (
            <>
              <svg className="pv-lead" shapeRendering="crispEdges" aria-hidden="true">
                {/* the tile it is standing on */}
                <polygon
                  points={`${px},${py - (TH / 2) * z} ${px + (TW / 2) * z},${py} ${px},${py + (TH / 2) * z} ${px - (TW / 2) * z},${py}`}
                  fill="rgba(99,201,168,0.2)"
                  stroke="#2f9e7d"
                  strokeWidth="1.5"
                />
                {/* the surveyor's cord, cream-cased so it survives the art */}
                <path
                  d={`M ${px} ${py} L ${px} ${cardY} L ${cardX + (side > 0 ? 0 : CARD_W)} ${cardY}`}
                  fill="none"
                  stroke="rgba(253,248,239,0.92)"
                  strokeWidth="4"
                  shapeRendering="auto"
                />
                <path
                  d={`M ${px} ${py} L ${px} ${cardY} L ${cardX + (side > 0 ? 0 : CARD_W)} ${cardY}`}
                  fill="none"
                  stroke="#2f9e7d"
                  strokeWidth="1.5"
                  shapeRendering="auto"
                />
                {/* the stake itself, driven in beside the thing */}
                <rect x={px - 2} y={py - 30} width="4" height="30" fill="rgba(253,248,239,0.92)" />
                <rect x={px - 1} y={py - 29} width="2" height="29" fill="#5c4630" />
                <polygon
                  points={`${px + 1},${py - 30} ${px + 15},${py - 26} ${px + 1},${py - 22}`}
                  fill="#2f9e7d"
                  stroke="rgba(253,248,239,0.92)"
                  strokeWidth="1"
                />
                {/* where the cord ties on to the card */}
                <rect
                  x={(side > 0 ? cardX : cardX + CARD_W) - 4}
                  y={cardY - 4}
                  width="8"
                  height="8"
                  fill="#2f9e7d"
                  stroke="rgba(253,248,239,0.92)"
                  strokeWidth="1.5"
                />
              </svg>

              <div
                className={`pv-offer${side > 0 ? '' : ' pv-left'}`}
                style={{ left: cardX, top: cardY, width: CARD_W }}
              >
                <p className="pv-noun">{offer.noun}</p>
                <p className="pv-verb">
                  <kbd>{offer.verb.key}</kbd>
                  <b>{offer.verb.name}</b>
                </p>
                <p className="pv-cost">{offer.cost}</p>
              </div>
            </>
          )}

          {/* the ledger, exactly where the valley keeps it */}
          <div className="pv-ticker" aria-hidden="true">
            {ledger.map((l, i) => (
              <p key={`${l.t}-${i}`} data-age={ledger.length - 1 - i}>
                <span className="pv-stamp">{fmtClock(l.t)}</span>
                {l.text}
              </p>
            ))}
          </div>

          <div className="pv-corner">
            <b>{view.valley}</b>
            <span>seed {view.seed}</span>
            <span>
              held at {fmtClock(view.t)} · {view.town}
            </span>
          </div>

          <p className="pv-hint">
            arrows walk the founder · a key appears where something can be done
          </p>
        </>
      )}
      {!ready && <p className="pv-boot">building the valley…</p>}
      <style>{CSS}</style>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* styles — the valley's own idiom: cream card, mint stamp, ink text          */
/* -------------------------------------------------------------------------- */

const CSS = `
.pv {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #3f7f66;
  color: #413a55;
  font-family: system-ui, sans-serif;
}
.pv-canvas { display: block; width: 100%; height: 100%; outline: none; }

.pv-feet, .pv-hand, .pv-lead, .pv-offer, .pv-also {
  position: absolute;
  pointer-events: none;
  z-index: 4;
}
.pv-feet { transform: translate(-50%, -85%); }
.pv-lead { inset: 0; width: 100%; height: 100%; overflow: visible; z-index: 3; }

/* Another verb's key, driven in where its own thing stands. */
.pv-also {
  transform: translate(-50%, -100%);
  width: 17px;
  height: 17px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.6rem;
  font-weight: 700;
  color: #17301f;
  border-radius: 5px;
  background: rgba(253, 248, 239, 0.82);
  border: 1px solid rgba(47, 158, 125, 0.62);
  box-shadow: 0 1px 4px rgba(20, 30, 26, 0.2);
}

.pv-hand {
  transform: translate(-50%, 0);
  display: flex;
  align-items: center;
  gap: 5px;
}
.pv-hand svg { flex: 0 0 auto; }
.pv-hand b {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.62rem;
  font-weight: 600;
  letter-spacing: 0.03em;
  color: #17301f;
  background: rgba(253, 248, 239, 0.86);
  border-radius: 6px;
  padding: 1px 6px;
  white-space: nowrap;
}

.pv-offer {
  transform: translateY(-50%);
  padding: 8px 12px 9px;
  border-radius: 9px;
  background: rgba(253, 248, 239, 0.96);
  border: 1px solid rgba(65, 58, 85, 0.12);
  box-shadow: 0 3px 12px rgba(20, 30, 26, 0.2);
  border-left: 3px solid #2f9e7d;
}
.pv-offer.pv-left {
  border-left: 1px solid rgba(65, 58, 85, 0.12);
  border-right: 3px solid #2f9e7d;
}
.pv-offer p { margin: 0; }
.pv-noun {
  font-size: 0.63rem;
  line-height: 1.3;
  color: #2f9e7d;
  font-weight: 700;
  letter-spacing: 0.02em;
}
.pv-verb {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 4px !important;
}
.pv-verb b {
  font-size: 0.94rem;
  letter-spacing: 0.04em;
  line-height: 1.15;
}
.pv-verb kbd {
  font: inherit;
  font-size: 0.7rem;
  font-weight: 700;
  min-width: 21px;
  height: 21px;
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 5px;
  color: #17301f;
  background: #8ad9bd;
  border: 1px solid #2f9e7d;
  border-bottom-width: 2px;
}
.pv-cost {
  margin-top: 6px !important;
  padding-top: 5px;
  border-top: 1px solid rgba(65, 58, 85, 0.12);
  font-size: 0.68rem;
  line-height: 1.4;
  opacity: 0.7;
}

.pv-hand kbd {
  font: inherit;
  font-size: 0.58rem;
  font-weight: 700;
  min-width: 15px;
  height: 15px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  color: #17301f;
  background: #8ad9bd;
  border: 1px solid #2f9e7d;
}

.pv-ticker {
  position: absolute;
  left: 16px;
  bottom: 18px;
  z-index: 5;
  max-width: min(380px, 42vw);
  display: flex;
  flex-direction: column;
  gap: 4px;
  pointer-events: none;
}
.pv-ticker p {
  margin: 0;
  padding: 5px 10px;
  border-radius: 8px;
  font-size: 0.76rem;
  line-height: 1.35;
  background: rgba(253, 248, 239, 0.9);
  border: 1px solid rgba(65, 58, 85, 0.1);
}
.pv-ticker p[data-age='1'] { opacity: 0.72; }
.pv-ticker p[data-age='2'] { opacity: 0.48; }
.pv-stamp {
  font-variant-numeric: tabular-nums;
  color: #2f9e7d;
  font-weight: 700;
  margin-right: 7px;
}

.pv-corner {
  position: absolute;
  right: 16px;
  top: 16px;
  z-index: 5;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 1px;
  padding: 7px 11px;
  border-radius: 9px;
  background: rgba(253, 248, 239, 0.9);
  border: 1px solid rgba(65, 58, 85, 0.1);
  font-size: 0.66rem;
  line-height: 1.4;
}
.pv-corner b { font-size: 0.82rem; }
.pv-corner span { opacity: 0.62; }

.pv-hint {
  position: absolute;
  left: 16px;
  top: 16px;
  z-index: 5;
  margin: 0;
  padding: 5px 10px;
  border-radius: 8px;
  font-size: 0.64rem;
  letter-spacing: 0.02em;
  background: rgba(253, 248, 239, 0.72);
  border: 1px solid rgba(65, 58, 85, 0.08);
  opacity: 0.9;
}

.pv-boot {
  position: absolute;
  inset: auto 0 50% 0;
  text-align: center;
  color: #fdf8ef;
  font-size: 0.8rem;
}
`;
