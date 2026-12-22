/**
 * The /catalog shelf for the first pictures: people at work, the river, the
 * night and what is out in it. A file of its own so that Catalog.tsx only has
 * to mount it. DEV-ONLY, like the page it sits on.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { FIRST_GROUPS, inTheDark, paintCell, type FirstCell } from './first-cells.ts';
import { SCENE_DARK, paintFirstScene } from './first-scene.ts';

/** Device pixels to an art pixel. ×3 is the sheet's own size; ×2 CSS pixels on
 * a phone's screen is where the page's camera sits. */
const SHEET = 3;
const PHONE = 2;

/** A slow clock: about 8 frames a second, and still under reduced motion. */
function useSlowClock(): number {
  const [t, setT] = useState(0.6);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let n = 0.6;
    const id = setInterval(() => setT((n += 0.125)), 125);
    return () => clearInterval(id);
  }, []);
  return t;
}

function Tile({ cell, t, scale }: { cell: FirstCell; t: number; scale: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const seen = useRef(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => { seen.current = e[e.length - 1].isIntersecting; });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const drawn = useRef(false);
  useEffect(() => {
    const el = ref.current;
    // Off the screen there is nobody to move for.
    if (!el || (drawn.current && !seen.current)) return;
    drawn.current = true;
    if (el.width !== cell.w * scale) {
      el.width = cell.w * scale;
      el.height = cell.h * scale;
    }
    paintCell(el.getContext('2d')!, cell, t, scale);
  }, [cell, t, scale]);
  return <canvas ref={ref} className="pix" style={{ borderRadius: 4 }} />;
}

/** The assembled still, at a desktop's shape and a phone's. */
const STILLS = [
  { hour: 'dusk', w: 440, h: 270, scale: 2 },
  { hour: 'night', w: 440, h: 270, scale: 2 },
  { hour: 'dusk', w: 195, h: 340, scale: 2 },
  { hour: 'night', w: 195, h: 340, scale: 2 },
] as const;

function Still({ s }: { s: (typeof STILLS)[number] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.width = s.w * s.scale;
    el.height = s.h * s.scale;
    paintFirstScene(el.getContext('2d')!, { hour: s.hour, scale: s.scale, dw: el.width, dh: el.height });
  }, [s]);
  return (
    <figure className="cell">
      <canvas ref={ref} className="pix" style={{ borderRadius: 4 }} />
      <figcaption>
        <span className="name">{s.hour === 'dusk' ? 'the river at dusk' : 'the same place, deep night'}</span>
        <span className="sub">dark {SCENE_DARK[s.hour]}{s.w < s.h ? ' · phone' : ''}</span>
      </figcaption>
    </figure>
  );
}

export const FIRST_NAV = () => [
  ...FIRST_GROUPS().map((g) => ({ id: g.id, label: g.title, count: g.cells.length })),
  { id: 'first-scene', label: 'One place, two hours', count: STILLS.length },
];

export default function CatalogFirst() {
  const t = useSlowClock();
  const groups = useMemo(
    () => FIRST_GROUPS().map((g) => ({ ...g, dark: g.cells.map(inTheDark).filter((c): c is FirstCell => !!c) })),
    []
  );
  return (
    <>
      {groups.map((g) => (
        <section id={g.id} key={g.id}>
          <h2>
            {g.title}
            <span className="count">{g.cells.length}</span>
          </h2>
          <p className="blurb">{g.blurb}</p>
          <div className="row">
            <div className="grid">
              {g.cells.map((c) => (
                <figure className="cell" key={c.key}>
                  <Tile cell={c} t={t} scale={SHEET} />
                  <figcaption>
                    <span className="name">{c.label}</span>
                    {c.sub && <span className="sub">{c.sub}</span>}
                  </figcaption>
                </figure>
              ))}
            </div>
            <h3 style={{ marginTop: '1rem' }}>At phone scale</h3>
            <div style={{ width: 390, maxWidth: '100%', display: 'flex', flexWrap: 'wrap', background: '#8ed09f', borderRadius: 10, overflow: 'hidden' }}>
              {g.cells.map((c) => <Tile cell={c} t={t} scale={PHONE} key={c.key} />)}
            </div>
            {g.dark.length > 0 && (
              <>
                <h3 style={{ marginTop: '1rem' }}>At phone scale, in deep night, a torch to one side</h3>
                <div style={{ width: 390, maxWidth: '100%', display: 'flex', flexWrap: 'wrap', background: '#132234', borderRadius: 10, overflow: 'hidden' }}>
                  {g.dark.map((c) => <Tile cell={c} t={0.75} scale={PHONE} key={c.key} />)}
                </div>
              </>
            )}
          </div>
        </section>
      ))}
      <section id="first-scene">
        <h2>
          One place, two hours
          <span className="count">{STILLS.length}</span>
        </h2>
        <p className="blurb">
          The pieces above put together: two people, a fire, a shallow place in a river, and something
          watching from the trees. Then deep night, with a torch half way across.
        </p>
        <div className="row">
          <div className="grid">{STILLS.map((s) => <Still s={s} key={`${s.hour}${s.w}`} />)}</div>
        </div>
      </section>
    </>
  );
}
