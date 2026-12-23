/* One picture inside a panel or on a sheet, painted once at so many pixels to a pixel of the art. */
import { useEffect, useRef } from 'react';
import type { Ctx } from '../../art.ts';
import { PLAIN } from './icon.ts';
import type { Icons, Pic } from './types.ts';

/** `crop`: the part of the picture to show, from its foot: x, y, width, height in pixels of the art. */
export function Picture({ pic, scale, crop, ground }: { pic: Pic; scale: number; crop?: readonly [number, number, number, number]; ground?: string }) {
  const el = useRef<HTMLCanvasElement>(null); const [x, y, w, h] = crop ?? [-pic.ax, -pic.ay, pic.w, pic.h];
  useEffect(() => { const c = el.current; const g: Ctx | null | undefined = c?.getContext('2d'); if (!c || !g) return; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); if (ground) { g.fillStyle = ground; g.fillRect(0, 0, w, h); } pic.draw(g, -x, -y); }, [pic.key, x, y, w, h, ground]);
  return <canvas ref={el} width={w} height={h} style={{ width: w * scale, height: h * scale, imageRendering: 'pixelated', display: 'block' }} aria-hidden="true" />;
}
/** A shelf of pictures with their names, for the parts' sheets on /catalog. */
export function Shelf({ of, scale = 3 }: { of: readonly { name: string; note?: string; pic: Pic; ground?: string }[]; scale?: number }) {
  return <div className="grid">{of.map((c) => <figure className="cell" key={c.name + c.pic.key}><Picture pic={c.pic} scale={scale} ground={c.ground ?? '#8ed09f'} /><figcaption><span className="name">{c.name}</span>{c.note && <span className="sub">{c.note}</span>}</figcaption></figure>)}</div>;
}
/** A part's sheet of the pictures on its buttons, as large as they are there; and what stands on the ground while its place is picked. */
export const buttonsOf = (icons: Icons, plain = false) => () => <Shelf scale={2} of={[...Object.entries(icons), ...(plain ? [['any other', PLAIN] as const] : [])].map(([name, pic]) => ({ name: name.replace(/ here$/, ', picking its place'), pic, ground: '#fdf8ef' }))} />;
