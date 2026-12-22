/** The same thinking on a thread of its own. The page sends a command and a
 * buffer; the buffer comes back filled, moved across and not copied. */
import * as sim from './sim.ts';

let n = 0;
self.onmessage = (e: MessageEvent) => {
  const m = e.data;
  if (m.ground) {
    sim.setGround(m.ground);
    n = m.n;
    sim.init(n, m.seed, m.cx, m.cy);
    (self as unknown as Worker).postMessage({ ready: true });
    return;
  }
  const t0 = performance.now();
  sim.run(m.ticks);
  const ms = performance.now() - t0;
  const buf: ArrayBuffer = m.buf;
  new Int16Array(buf, 0, n).set(sim.outX.subarray(0, n));
  new Int16Array(buf, n * 2, n).set(sim.outY.subarray(0, n));
  new Uint8Array(buf, n * 4, n).set(sim.outA.subarray(0, n));
  (self as unknown as Worker).postMessage({ buf, ms, check: m.check ? sim.check() : 0 }, [buf]);
};
