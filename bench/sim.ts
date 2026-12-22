/**
 * The thinking, apart from any drawing: squads that choose whom to go for, find
 * a way there, keep formation, keep out of each other and fight, twenty times a
 * second, and five thousand more people in far towns who live in large steps.
 *
 * Whole numbers and flat arrays only. `sim.rs` is the same code line for line,
 * so the same start gives the same end in both, bit for bit. Every division
 * cuts towards nought in both languages; every product that can pass 31 bits
 * goes through `Math.imul`, and the hash is unsigned.
 *
 * Units: 16 to an art pixel across; the ground is seen at half height, so 32 to
 * a screen pixel down. A cell is 128 units: 8 by 4 pixels on the screen.
 */
export const MAXN = 2000;
export const PER = 10;
export const MAXS = MAXN / PER;
export const GW = 160;
export const GH = 184;
export const CELLS = GW * GH;
export const CU = 128;
const PATH = 256;
export const FAR = 5000;
const TOWNS = 50;
const PER_TOWN = FAR / TOWNS;
/** Nobody comes nearer to anybody than this without being pushed. */
const APART = 124;
const REACH = 208;
const NEAR = 1152;
const SPEED = 24;
const DOWN_FOR = 120;

/** What a person is doing, as the pictures want it. */
export const POSE = { walk: 0, stand: 8, raised: 9, hit: 10, after: 11, down: 12, flip: 128 } as const;

const i32 = (n: number) => new Int32Array(n);

/* people */
const px = i32(MAXN), py = i32(MAXN), hp = i32(MAXN), cool = i32(MAXN), rest = i32(MAXN);
const foe = i32(MAXN), step = i32(MAXN), face = i32(MAXN), side = i32(MAXN), hurt = i32(MAXN), pose = i32(MAXN);
/* squads */
const ax = i32(MAXS), ay = i32(MAXS), hx = i32(MAXS), hy = i32(MAXS), mx = i32(MAXS), my = i32(MAXS);
const live = i32(MAXS), goal = i32(MAXS), near = i32(MAXS), plen = i32(MAXS), pat = i32(MAXS), wait = i32(MAXS), busy = i32(MAXS);
const path = i32(MAXS * PATH);
/* ground */
const blocked = new Uint8Array(CELLS);
const zone = i32(CELLS);
const start = i32(CELLS + 1), item = i32(MAXN), cellOf = i32(MAXN);
/* finding a way */
const cost = i32(CELLS), seen = i32(CELLS), from = i32(CELLS), heap = i32(CELLS * 8);
let heapN = 0, turn = 0;
/* far towns */
const food = i32(FAR), coin = i32(FAR), tire = i32(FAR), job = i32(FAR), sick = i32(FAR);
const grain = i32(TOWNS), wood = i32(TOWNS), price = i32(TOWNS);

let N = 0, S = 0, tick = 0, seed = 0;

/** What the pictures read: art pixels times eight, and a pose. */
export const outX = new Int16Array(MAXN);
export const outY = new Int16Array(MAXN);
export const outA = new Uint8Array(MAXN);

const abs = (a: number) => (a < 0 ? -a : a);
/** Length, near enough: never more than 7% out, and never a square root. */
function len(dx: number, dy: number): number {
  const a = abs(dx), b = abs(dy);
  return a > b ? a + ((b * 3) >> 3) : b + ((a * 3) >> 3);
}
function hash(a: number, b: number): number {
  let h = Math.imul(a ^ seed, 0x9e3779b1 | 0) ^ Math.imul(b + 0x7f4a7c15, 0x85ebca6b | 0);
  h ^= h >>> 15;
  h = Math.imul(h, 0xc2b2ae35 | 0);
  return (h ^ (h >>> 13)) >>> 0;
}
const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
function cellAt(x: number, y: number): number {
  return clamp((y / CU) | 0, 0, GH - 1) * GW + clamp((x / CU) | 0, 0, GW - 1);
}
/** The nearest open cell in the largest piece of joined ground, ring by ring. */
function openNear(c: number): number {
  const cx = c % GW, cy = (c / GW) | 0;
  for (let r = 0; r < 60; r++) {
    for (let y = cy - r; y <= cy + r; y++) {
      for (let x = cx - r; x <= cx + r; x++) {
        if (abs(x - cx) !== r && abs(y - cy) !== r) continue;
        if (x < 0 || y < 0 || x >= GW || y >= GH) continue;
        if (zone[y * GW + x] === 1) return y * GW + x;
      }
    }
  }
  return c;
}

export function setGround(b: Uint8Array): void {
  blocked.set(b);
}

/** Two sides, drawn up left and right of (cx, cy), facing each other. */
export function init(n: number, theSeed: number, cx: number, cy: number): void {
  N = n;
  S = (n / PER) | 0;
  tick = 0;
  seed = theSeed | 0;
  turn = 0;
  seen.fill(0);
  // Joined ground: the piece the middle of the field belongs to is zone 1.
  zone.fill(0);
  let first = cellAt(cx, cy);
  for (let k = 0; k < CELLS && blocked[first]; k++) first = (first + 1) % CELLS;
  let top = 0;
  heap[top++] = first;
  zone[first] = 1;
  while (top > 0) {
    const c = heap[--top];
    const x = c % GW, y = (c / GW) | 0;
    if (x > 0 && !blocked[c - 1] && !zone[c - 1]) { zone[c - 1] = 1; heap[top++] = c - 1; }
    if (x < GW - 1 && !blocked[c + 1] && !zone[c + 1]) { zone[c + 1] = 1; heap[top++] = c + 1; }
    if (y > 0 && !blocked[c - GW] && !zone[c - GW]) { zone[c - GW] = 1; heap[top++] = c - GW; }
    if (y < GH - 1 && !blocked[c + GW] && !zone[c + GW]) { zone[c + GW] = 1; heap[top++] = c + GW; }
  }
  const perSide = (S + 1) >> 1;
  // Files deep and ranks tall: a taller field for more people, up to sixteen.
  const tall = perSide < 6 ? 3 : perSide < 15 ? 6 : perSide < 30 ? 10 : 16;
  for (let s = 0; s < S; s++) {
    const right = s & 1, k = s >> 1;
    const col = (k / tall) | 0, row = k % tall;
    const x = cx + (right ? 1 : -1) * (1500 + col * 900);
    const y = cy + (row * 2 - tall + 1) * 620;
    const c = openNear(cellAt(clamp(x, 0, GW * CU - 1), clamp(y, 0, GH * CU - 1)));
    ax[s] = (c % GW) * CU + 64;
    ay[s] = ((c / GW) | 0) * CU + 64;
    hx[s] = right ? -256 : 256;
    hy[s] = 0;
    goal[s] = -1;
    near[s] = 1 << 20;
    plen[s] = 0;
    pat[s] = 0;
    wait[s] = 0;
    live[s] = PER;
    for (let m = 0; m < PER; m++) {
      const i = s * PER + m;
      const cc = openNear(cellAt(slotX(s, m), slotY(s, m)));
      px[i] = (cc % GW) * CU + 32 + (hash(i, 1) & 63);
      py[i] = ((cc / GW) | 0) * CU + 32 + (hash(i, 2) & 63);
      hp[i] = 100;
      cool[i] = hash(i, 3) % 24;
      rest[i] = 0;
      foe[i] = -1;
      step[i] = hash(i, 4) & 1023;
      face[i] = right ? -1 : 1;
      side[i] = 0;
      hurt[i] = 0;
      pose[i] = POSE.stand;
    }
  }
  for (let i = 0; i < FAR; i++) {
    food[i] = 40 + (hash(i, 5) % 60);
    coin[i] = hash(i, 6) % 30;
    tire[i] = hash(i, 7) % 50;
    job[i] = hash(i, 8) % 5;
    sick[i] = hash(i, 9) % 50 === 0 ? 5 : 0;
  }
  for (let t = 0; t < TOWNS; t++) {
    grain[t] = 4000;
    wood[t] = 1500;
    price[t] = 10;
  }
  write();
}

/** Where member `m` of squad `s` belongs: two ranks of five across the way it faces. */
function slotX(s: number, m: number): number {
  const c = ((m % 5) - 2) * 224, r = m < 5 ? 100 : -140;
  return clamp(ax[s] + ((-hy[s] * c + hx[s] * r) >> 8), 0, GW * CU - 1);
}
function slotY(s: number, m: number): number {
  const c = ((m % 5) - 2) * 224, r = m < 5 ? 100 : -140;
  return clamp(ay[s] + ((hx[s] * c + hy[s] * r) >> 8), 0, GH * CU - 1);
}

/* ------------------------------ finding a way ----------------------------- */

function heapPush(v: number): void {
  let i = heapN++;
  while (i > 0) {
    const p = (i - 1) >> 1;
    if (heap[p] <= v) break;
    heap[i] = heap[p];
    i = p;
  }
  heap[i] = v;
}
function heapPop(): number {
  const out = heap[0];
  const v = heap[--heapN];
  let i = 0;
  for (;;) {
    let c = i * 2 + 1;
    if (c >= heapN) break;
    if (c + 1 < heapN && heap[c + 1] < heap[c]) c++;
    if (heap[c] >= v) break;
    heap[i] = heap[c];
    i = c;
  }
  heap[i] = v;
  return out;
}
/** Eight ways, 10 for straight and 14 for slant, never past a corner. */
function guess(a: number, b: number): number {
  const dx = abs((a % GW) - (b % GW)), dy = abs(((a / GW) | 0) - ((b / GW) | 0));
  return dx > dy ? dx * 10 + dy * 4 : dy * 10 + dx * 4;
}
function findPath(s: number, a: number, b: number): void {
  turn++;
  heapN = 0;
  cost[a] = 0;
  seen[a] = turn;
  from[a] = -1;
  heapPush(guess(a, b) * 32768 + a);
  let found = false;
  while (heapN > 0) {
    const v = heapPop();
    const c = v & 32767;
    const g = cost[c];
    // An older, dearer copy of a cell that has been bettered since.
    if ((v >> 15) > g + guess(c, b)) continue;
    if (c === b) { found = true; break; }
    const x = c % GW, y = (c / GW) | 0;
    for (let k = 0; k < 8; k++) {
      const nx = x + (k === 0 || k === 4 || k === 6 ? 1 : k === 1 || k === 5 || k === 7 ? -1 : 0);
      const ny = y + (k === 2 || k === 4 || k === 5 ? 1 : k === 3 || k === 6 || k === 7 ? -1 : 0);
      if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
      const n = ny * GW + nx;
      if (blocked[n]) continue;
      if (k >= 4 && (blocked[y * GW + nx] || blocked[ny * GW + x])) continue;
      const ng = g + (k < 4 ? 10 : 14);
      if (seen[n] === turn && cost[n] <= ng) continue;
      seen[n] = turn;
      cost[n] = ng;
      from[n] = c;
      heapPush((ng + guess(n, b)) * 32768 + n);
    }
  }
  if (!found) { plen[s] = 0; pat[s] = 0; return; }
  let n = 0;
  for (let c = b; c !== -1; c = from[c]) n++;
  let k = n;
  for (let c = b; c !== -1; c = from[c]) {
    k--;
    if (k < PATH) path[s * PATH + k] = c;
  }
  plen[s] = n < PATH ? n : PATH;
  pat[s] = n > 1 ? 1 : 0;
}

/* --------------------------------- one tick -------------------------------- */

function sortIntoCells(): void {
  start.fill(0);
  for (let i = 0; i < N; i++) {
    const c = rest[i] > 0 ? -1 : cellAt(px[i], py[i]);
    cellOf[i] = c;
    if (c >= 0) start[c + 1]++;
  }
  for (let c = 0; c < CELLS; c++) start[c + 1] += start[c];
  // `start` is moved on while filling, then set back by one place.
  for (let i = 0; i < N; i++) if (cellOf[i] >= 0) item[start[cellOf[i]]++] = i;
  for (let c = CELLS; c > 0; c--) start[c] = start[c - 1];
  start[0] = 0;
}

function squads(): void {
  for (let s = 0; s < S; s++) {
    let sx = 0, sy = 0, n = 0;
    for (let i = s * PER; i < s * PER + PER; i++) {
      if (rest[i] > 0) continue;
      sx += px[i];
      sy += py[i];
      n++;
    }
    live[s] = n;
    if (n) { mx[s] = (sx / n) | 0; my[s] = (sy / n) | 0; }
  }
  busy.fill(0);
  for (let s = 0; s < S; s++) if (goal[s] >= 0) busy[goal[s]]++;
  for (let s = 0; s < S; s++) {
    if (!live[s]) continue;
    if ((tick + s) % 10 === 0) {
      let best = -1, bestD = 1 << 30, nearest = 1 << 20;
      for (let o = (s & 1) ^ 1; o < S; o += 2) {
        if (!live[o]) continue;
        const d = len(mx[o] - mx[s], my[o] - my[s]);
        if (d < nearest) nearest = d;
        // Already spoken for counts against it; the one it has counts for it.
        const v = d + busy[o] * 500 - (o === goal[s] ? 900 : 0);
        if (v < bestD) { bestD = v; best = o; }
      }
      near[s] = nearest;
      const changed = best !== goal[s];
      goal[s] = best;
      if (best >= 0 && (changed || (tick + s) % 40 === 0)) {
        findPath(s, openNear(cellAt(ax[s], ay[s])), openNear(cellAt(mx[best], my[best])));
      }
    }
    if (goal[s] < 0) continue;
    if (near[s] < NEAR) {
      // Joined: the squad's place is wherever its people are.
      ax[s] = mx[s];
      ay[s] = my[s];
      continue;
    }
    // Wait for the ones who lag, but not for ever.
    if (len(ax[s] - mx[s], ay[s] - my[s]) > 700 && wait[s] < 60) { wait[s]++; continue; }
    if (wait[s] > 0) wait[s]--;
    if (pat[s] >= plen[s]) continue;
    const c = path[s * PATH + pat[s]];
    const dx = (c % GW) * CU + 64 - ax[s], dy = ((c / GW) | 0) * CU + 64 - ay[s];
    const d = len(dx, dy);
    if (d <= SPEED) { pat[s]++; continue; }
    ax[s] += ((dx * (SPEED - 4)) / d) | 0;
    ay[s] += ((dy * (SPEED - 4)) / d) | 0;
    // Turn a little at a time, so a rank wheels and does not jump.
    hx[s] += (((dx * 256) / d) | 0) - hx[s] >> 3;
    hy[s] += (((dy * 256) / d) | 0) - hy[s] >> 3;
  }
}

function lookForFoe(i: number): number {
  const cx = clamp((px[i] / CU) | 0, 0, GW - 1), cy = clamp((py[i] / CU) | 0, 0, GH - 1);
  const mine = ((i / PER) | 0) & 1;
  let best = -1, bestD = 700;
  const y1 = cy + 5 < GH - 1 ? cy + 5 : GH - 1, x1 = cx + 5 < GW - 1 ? cx + 5 : GW - 1;
  for (let y = cy > 5 ? cy - 5 : 0; y <= y1; y++) {
    const row = y * GW;
    const e = start[row + x1 + 1];
    for (let k = start[row + (cx > 5 ? cx - 5 : 0)]; k < e; k++) {
      const o = item[k];
      if ((((o / PER) | 0) & 1) === mine) continue;
      const d = len(px[o] - px[i], py[o] - py[i]);
      if (d < bestD || (d === bestD && o < best)) { bestD = d; best = o; }
    }
  }
  return best;
}

function person(i: number): void {
  if (rest[i] > 0) {
    rest[i]--;
    // Up again: somebody fresh in the same place, so the load stays the same.
    if (rest[i] === 0) hp[i] = 100;
    pose[i] = POSE.down;
    return;
  }
  const s = (i / PER) | 0;
  if (cool[i] > 0) cool[i]--;
  let gx: number, gy: number;
  let f = foe[i];
  if (near[s] < NEAR) {
    if (((tick + i) & 3) === 0) f = lookForFoe(i);
    if (f >= 0 && rest[f] > 0) f = -1;
    foe[i] = f;
    if (f >= 0) { gx = px[f]; gy = py[f]; }
    else if (goal[s] >= 0) { gx = mx[goal[s]]; gy = my[goal[s]]; }
    else { gx = px[i]; gy = py[i]; }
  } else {
    foe[i] = -1;
    f = -1;
    gx = slotX(s, i % PER);
    gy = slotY(s, i % PER);
  }
  const dx = gx - px[i], dy = gy - py[i];
  const d = len(dx, dy);
  let vx = 0, vy = 0;
  let striking = false;
  if (f >= 0 && d <= REACH) {
    striking = true;
    if (dx > 8) face[i] = 1;
    else if (dx < -8) face[i] = -1;
    if (cool[i] === 0) {
      const h = hash(i, tick + 100);
      hurt[f] += 6 + (h & 7);
      cool[i] = 22 + ((h >> 8) & 7);
    }
  } else if (d > SPEED) {
    vx = ((dx * SPEED) / d) | 0;
    vy = ((dy * SPEED) / d) | 0;
    if (side[i] > 0) {
      // Round whatever was in the way.
      side[i]--;
      const t = i & 1 ? vx : -vx;
      vx = i & 1 ? -vy : vy;
      vy = t;
    }
  }
  /* keeping apart */
  let ox = 0, oy = 0;
  const cx = clamp((px[i] / CU) | 0, 0, GW - 1), cy = clamp((py[i] / CU) | 0, 0, GH - 1);
  const y1 = cy < GH - 1 ? cy + 1 : cy, x1 = cx < GW - 1 ? cx + 1 : cx;
  for (let y = cy > 0 ? cy - 1 : 0; y <= y1; y++) {
    const e = start[y * GW + x1 + 1];
    for (let k = start[y * GW + (cx > 0 ? cx - 1 : 0)]; k < e; k++) {
      const o = item[k];
      if (o === i) continue;
      const qx = px[i] - px[o], qy = py[i] - py[o];
      const q = len(qx, qy);
      if (q >= APART) continue;
      if (q === 0) { ox += i < o ? 12 : -12; continue; }
      ox += ((qx * (APART - q)) / (q * 4)) | 0;
      oy += ((qy * (APART - q)) / (q * 4)) | 0;
    }
  }
  vx += clamp(ox, -20, 20);
  vy += clamp(oy, -20, 20);
  const x0 = px[i], y0 = py[i];
  const nx = clamp(x0 + vx, 0, GW * CU - 1), ny = clamp(y0 + vy, 0, GH * CU - 1);
  if (!blocked[cellAt(nx, y0)]) px[i] = nx;
  if (!blocked[cellAt(px[i], ny)]) py[i] = ny;
  const went = len(px[i] - x0, py[i] - y0);
  if (!striking && d > SPEED && went < 6 && side[i] === 0) side[i] = 10;
  if (striking) {
    const since = 28 - cool[i];
    pose[i] = since < 3 ? POSE.hit : since < 7 ? POSE.after : POSE.raised;
  } else if (went > 5) {
    if (px[i] - x0 > 5) face[i] = 1;
    else if (px[i] - x0 < -5) face[i] = -1;
    step[i] = (step[i] + went) & 4095;
    pose[i] = (step[i] >> 6) & 7;
  } else pose[i] = POSE.stand;
}

/** Every town once a second, all its people at once: one step is an hour. */
function farTowns(): void {
  for (let t = tick % 20; t < TOWNS; t += 20) {
    const hour = ((tick / 20) | 0) % 24;
    const day = hour >= 6 && hour < 20;
    let ill = 0, hungry = 0;
    for (let i = t * PER_TOWN; i < t * PER_TOWN + PER_TOWN; i++) if (sick[i] > 0) ill++;
    for (let i = t * PER_TOWN; i < t * PER_TOWN + PER_TOWN; i++) {
      const h = hash(i, tick);
      food[i] -= 2;
      if (sick[i] > 0) sick[i]--;
      else if (h % 4000 < ill) sick[i] = 48;
      if (day && !sick[i] && tire[i] < 80) {
        tire[i] += 5;
        const j = job[i];
        if (j === 0) { grain[t] += 3; coin[i] += 1; }
        else if (j === 1) { wood[t] += 2; coin[i] += 1; }
        else if (j === 2) { if (wood[t] > 0) { wood[t]--; coin[i] += 2; } }
        else if (j === 3) coin[i] += (price[t] / 8) | 0;
        else coin[i] += (h >> 12) & 1;
      } else tire[i] = tire[i] > 9 ? tire[i] - 9 : 0;
      if (food[i] < 40) {
        const cost = price[t] >> 3;
        if (grain[t] > 4 && coin[i] >= cost) { grain[t] -= 4; coin[i] -= cost; food[i] += 30; }
        else hungry++;
        if (food[i] < 0) { food[i] = 0; if ((h >> 20) % 50 === 0) job[i] = (h >> 4) % 5; }
      }
    }
    // The price goes after what is wanted and what is left.
    price[t] = clamp(price[t] + (hungry > 10 ? 1 : -1) + (grain[t] < 1000 ? 1 : 0), 4, 60);
    // A cart to the next town, when there is much more here than there.
    const o = (t + 1 + (hash(t, tick) % (TOWNS - 1))) % TOWNS;
    if (grain[t] > grain[o] + 800) { grain[t] -= 300; grain[o] += 300; }
  }
}

function write(): void {
  for (let i = 0; i < N; i++) {
    outX[i] = px[i] >> 1;
    outY[i] = py[i] >> 2;
    outA[i] = pose[i] | (face[i] < 0 ? POSE.flip : 0);
  }
}

export function run(ticks: number): void {
  for (let k = 0; k < ticks; k++) {
    sortIntoCells();
    squads();
    for (let i = 0; i < N; i++) person(i);
    for (let i = 0; i < N; i++) {
      if (!hurt[i]) continue;
      hp[i] -= hurt[i];
      hurt[i] = 0;
      if (hp[i] <= 0) { rest[i] = DOWN_FOR; pose[i] = POSE.down; foe[i] = -1; }
    }
    farTowns();
    tick++;
  }
  write();
}

/** One number for everything that is true, to hold against the other language. */
export function check(): number {
  let h = 0x811c9dc5 | 0;
  const eat = (a: Int32Array, n: number) => {
    for (let i = 0; i < n; i++) h = Math.imul(h ^ a[i], 0x01000193);
  };
  eat(px, N); eat(py, N); eat(hp, N); eat(cool, N); eat(rest, N); eat(foe, N); eat(step, N); eat(face, N); eat(side, N); eat(pose, N);
  eat(ax, S); eat(ay, S); eat(hx, S); eat(hy, S); eat(goal, S); eat(near, S); eat(plen, S); eat(pat, S); eat(wait, S);
  eat(food, FAR); eat(coin, FAR); eat(tire, FAR); eat(job, FAR); eat(sick, FAR);
  eat(grain, TOWNS); eat(wood, TOWNS); eat(price, TOWNS);
  return h >>> 0;
}

/** How many are striking, walking, down and waiting: for reports only. */
export function tally(): { strike: number; walk: number; down: number; stand: number } {
  const t = { strike: 0, walk: 0, down: 0, stand: 0 };
  for (let i = 0; i < N; i++) {
    const p = pose[i];
    if (p < 8) t.walk++;
    else if (p === 8) t.stand++;
    else if (p === 12) t.down++;
    else t.strike++;
  }
  return t;
}
