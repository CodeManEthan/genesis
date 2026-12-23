/* What lies under something whose place is being picked: green where it may go, red where it may not. */
import type { Pic } from './types.ts';

/** `w`: how wide the thing itself is drawn. */
export const placePic = (good: boolean, w: number): Pic => {
  const a = Math.round(Math.max(18, Math.min(46, w * 0.42)) / 2) * 2, b = a / 2;
  return { key: `place|${good ? 1 : 0}|${a}`, w: a * 2 + 8, h: b * 2 + 8, ax: a + 4, ay: b + 4, draw: (c, x, y) => {
    for (let dy = -b; dy <= b; dy++) { const half = Math.round(a * Math.sqrt(1 - (dy / b) ** 2)); if (half < 1) continue; c.globalAlpha = 0.42; c.fillStyle = good ? '#7fe0a0' : '#f0705c'; c.fillRect(x - half, y + dy, half * 2 + 1, 1); c.globalAlpha = 1; c.fillStyle = good ? '#1f7a5e' : '#a32f28'; const next = Math.round(a * Math.sqrt(Math.max(0, 1 - ((Math.abs(dy) + 1) / b) ** 2))); const edge = Math.max(2, half - next); c.fillRect(x - half, y + dy, edge, 1); c.fillRect(x + half - edge + 1, y + dy, edge, 1); }
  } };
};
