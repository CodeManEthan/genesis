/**
 * The /catalog shelf for the first pictures: people at work, the river, the
 * night and what is out in it. A file of its own so that Catalog.tsx only has
 * to mount it. DEV-ONLY, like the page it sits on.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { FIRST_GROUPS, paintCell, type FirstCell } from './first-cells.ts';

/** Device pixels to an art pixel. ×3 is the sheet's own size; ×2 CSS pixels on
 * a phone's screen is where the game's camera sits. */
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

export const FIRST_NAV = () => FIRST_GROUPS().map((g) => ({ id: g.id, label: g.title, count: g.cells.length }));

export default function CatalogFirst() {
  const t = useSlowClock();
  const groups = useMemo(() => FIRST_GROUPS(), []);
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
          </div>
        </section>
      ))}
    </>
  );
}
