//! `sim.ts` again, line for line, for WebAssembly. No library and no allocator:
//! everything lives in fixed arrays, and the page reads the results in place.
#![no_std]
#![allow(static_mut_refs)]

#[panic_handler]
fn panic(_: &core::panic::PanicInfo) -> ! {
    core::arch::wasm32::unreachable()
}

const MAXN: usize = 2000;
const PER: usize = 10;
const MAXS: usize = MAXN / PER;
const GW: i32 = 160;
const GH: i32 = 184;
const CELLS: usize = (GW * GH) as usize;
const CU: i32 = 128;
const PATH: usize = 256;
const FAR: usize = 5000;
const TOWNS: usize = 50;
const PER_TOWN: usize = FAR / TOWNS;
const APART: i32 = 124;
const REACH: i32 = 208;
const NEAR: i32 = 1152;
const SPEED: i32 = 24;
const DOWN_FOR: i32 = 120;

const STAND: i32 = 8;
const RAISED: i32 = 9;
const HIT: i32 = 10;
const AFTER: i32 = 11;
const DOWN: i32 = 12;

struct Sim {
    px: [i32; MAXN], py: [i32; MAXN], hp: [i32; MAXN], cool: [i32; MAXN], rest: [i32; MAXN],
    foe: [i32; MAXN], step: [i32; MAXN], face: [i32; MAXN], side: [i32; MAXN], hurt: [i32; MAXN], pose: [i32; MAXN],
    ax: [i32; MAXS], ay: [i32; MAXS], hx: [i32; MAXS], hy: [i32; MAXS], mx: [i32; MAXS], my: [i32; MAXS],
    live: [i32; MAXS], goal: [i32; MAXS], near: [i32; MAXS], plen: [i32; MAXS], pat: [i32; MAXS], wait: [i32; MAXS], busy: [i32; MAXS],
    path: [i32; MAXS * PATH],
    blocked: [u8; CELLS],
    zone: [i32; CELLS],
    start: [i32; CELLS + 1], item: [i32; MAXN], cell_of: [i32; MAXN],
    cost: [i32; CELLS], seen: [i32; CELLS], from: [i32; CELLS], heap: [i32; CELLS * 8],
    heap_n: usize, turn: i32,
    food: [i32; FAR], coin: [i32; FAR], tire: [i32; FAR], job: [i32; FAR], sick: [i32; FAR],
    grain: [i32; TOWNS], wood: [i32; TOWNS], price: [i32; TOWNS],
    n: usize, s: usize, tick: i32, seed: i32,
    out_x: [i16; MAXN], out_y: [i16; MAXN], out_a: [u8; MAXN],
}

static mut SIM: Sim = Sim {
    px: [0; MAXN], py: [0; MAXN], hp: [0; MAXN], cool: [0; MAXN], rest: [0; MAXN],
    foe: [0; MAXN], step: [0; MAXN], face: [0; MAXN], side: [0; MAXN], hurt: [0; MAXN], pose: [0; MAXN],
    ax: [0; MAXS], ay: [0; MAXS], hx: [0; MAXS], hy: [0; MAXS], mx: [0; MAXS], my: [0; MAXS],
    live: [0; MAXS], goal: [0; MAXS], near: [0; MAXS], plen: [0; MAXS], pat: [0; MAXS], wait: [0; MAXS], busy: [0; MAXS],
    path: [0; MAXS * PATH],
    blocked: [0; CELLS],
    zone: [0; CELLS],
    start: [0; CELLS + 1], item: [0; MAXN], cell_of: [0; MAXN],
    cost: [0; CELLS], seen: [0; CELLS], from: [0; CELLS], heap: [0; CELLS * 8],
    heap_n: 0, turn: 0,
    food: [0; FAR], coin: [0; FAR], tire: [0; FAR], job: [0; FAR], sick: [0; FAR],
    grain: [0; TOWNS], wood: [0; TOWNS], price: [0; TOWNS],
    n: 0, s: 0, tick: 0, seed: 0,
    out_x: [0; MAXN], out_y: [0; MAXN], out_a: [0; MAXN],
};

#[inline(always)]
fn len(dx: i32, dy: i32) -> i32 {
    let a = dx.abs();
    let b = dy.abs();
    if a > b { a + ((b * 3) >> 3) } else { b + ((a * 3) >> 3) }
}
#[inline(always)]
fn clamp(v: i32, lo: i32, hi: i32) -> i32 {
    if v < lo { lo } else if v > hi { hi } else { v }
}
#[inline(always)]
fn cell_at(x: i32, y: i32) -> usize {
    (clamp(y / CU, 0, GH - 1) * GW + clamp(x / CU, 0, GW - 1)) as usize
}
#[inline(always)]
fn guess(a: i32, b: i32) -> i32 {
    let dx = (a % GW - b % GW).abs();
    let dy = (a / GW - b / GW).abs();
    if dx > dy { dx * 10 + dy * 4 } else { dy * 10 + dx * 4 }
}

impl Sim {
    #[inline(always)]
    fn hash(&self, a: i32, b: i32) -> u32 {
        let mut h = ((a ^ self.seed) as u32).wrapping_mul(0x9e3779b1)
            ^ (b as u32).wrapping_add(0x7f4a7c15).wrapping_mul(0x85ebca6b);
        h ^= h >> 15;
        h = h.wrapping_mul(0xc2b2ae35);
        h ^ (h >> 13)
    }

    fn open_near(&self, c: usize) -> usize {
        let cx = c as i32 % GW;
        let cy = c as i32 / GW;
        for r in 0..60 {
            for y in cy - r..=cy + r {
                for x in cx - r..=cx + r {
                    if (x - cx).abs() != r && (y - cy).abs() != r { continue; }
                    if x < 0 || y < 0 || x >= GW || y >= GH { continue; }
                    if self.zone[(y * GW + x) as usize] == 1 { return (y * GW + x) as usize; }
                }
            }
        }
        c
    }

    fn init(&mut self, n: usize, seed: i32, cx: i32, cy: i32) {
        self.n = n;
        self.s = n / PER;
        self.tick = 0;
        self.seed = seed;
        self.turn = 0;
        self.seen.fill(0);
        self.zone.fill(0);
        let mut first = cell_at(cx, cy);
        let mut k = 0;
        while k < CELLS && self.blocked[first] != 0 { first = (first + 1) % CELLS; k += 1; }
        let gw = GW as usize;
        let mut top = 0;
        self.heap[top] = first as i32;
        top += 1;
        self.zone[first] = 1;
        while top > 0 {
            top -= 1;
            let c = self.heap[top] as usize;
            let x = c % gw;
            let y = c / gw;
            if x > 0 && self.blocked[c - 1] == 0 && self.zone[c - 1] == 0 { self.zone[c - 1] = 1; self.heap[top] = c as i32 - 1; top += 1; }
            if x < gw - 1 && self.blocked[c + 1] == 0 && self.zone[c + 1] == 0 { self.zone[c + 1] = 1; self.heap[top] = c as i32 + 1; top += 1; }
            if y > 0 && self.blocked[c - gw] == 0 && self.zone[c - gw] == 0 { self.zone[c - gw] = 1; self.heap[top] = (c - gw) as i32; top += 1; }
            if y < GH as usize - 1 && self.blocked[c + gw] == 0 && self.zone[c + gw] == 0 { self.zone[c + gw] = 1; self.heap[top] = (c + gw) as i32; top += 1; }
        }
        let per_side = (self.s as i32 + 1) >> 1;
        let tall = if per_side < 6 { 3 } else if per_side < 15 { 6 } else if per_side < 30 { 10 } else { 16 };
        for s in 0..self.s {
            let right = s & 1 == 1;
            let k = (s >> 1) as i32;
            let col = k / tall;
            let row = k % tall;
            let x = cx + (if right { 1 } else { -1 }) * (1500 + col * 900);
            let y = cy + (row * 2 - tall + 1) * 620;
            let c = self.open_near(cell_at(clamp(x, 0, GW * CU - 1), clamp(y, 0, GH * CU - 1))) as i32;
            self.ax[s] = (c % GW) * CU + 64;
            self.ay[s] = (c / GW) * CU + 64;
            self.hx[s] = if right { -256 } else { 256 };
            self.hy[s] = 0;
            self.goal[s] = -1;
            self.near[s] = 1 << 20;
            self.plen[s] = 0;
            self.pat[s] = 0;
            self.wait[s] = 0;
            self.live[s] = PER as i32;
            for m in 0..PER {
                let i = s * PER + m;
                let ii = i as i32;
                let cc = self.open_near(cell_at(self.slot_x(s, m as i32), self.slot_y(s, m as i32))) as i32;
                self.px[i] = (cc % GW) * CU + 32 + (self.hash(ii, 1) & 63) as i32;
                self.py[i] = (cc / GW) * CU + 32 + (self.hash(ii, 2) & 63) as i32;
                self.hp[i] = 100;
                self.cool[i] = (self.hash(ii, 3) % 24) as i32;
                self.rest[i] = 0;
                self.foe[i] = -1;
                self.step[i] = (self.hash(ii, 4) & 1023) as i32;
                self.face[i] = if right { -1 } else { 1 };
                self.side[i] = 0;
                self.hurt[i] = 0;
                self.pose[i] = STAND;
            }
        }
        for i in 0..FAR {
            let ii = i as i32;
            self.food[i] = 40 + (self.hash(ii, 5) % 60) as i32;
            self.coin[i] = (self.hash(ii, 6) % 30) as i32;
            self.tire[i] = (self.hash(ii, 7) % 50) as i32;
            self.job[i] = (self.hash(ii, 8) % 5) as i32;
            self.sick[i] = if self.hash(ii, 9) % 50 == 0 { 5 } else { 0 };
        }
        for t in 0..TOWNS {
            self.grain[t] = 4000;
            self.wood[t] = 1500;
            self.price[t] = 10;
        }
        self.write();
    }

    #[inline(always)]
    fn slot_x(&self, s: usize, m: i32) -> i32 {
        let c = (m % 5 - 2) * 224;
        let r = if m < 5 { 100 } else { -140 };
        clamp(self.ax[s] + ((-self.hy[s] * c + self.hx[s] * r) >> 8), 0, GW * CU - 1)
    }
    #[inline(always)]
    fn slot_y(&self, s: usize, m: i32) -> i32 {
        let c = (m % 5 - 2) * 224;
        let r = if m < 5 { 100 } else { -140 };
        clamp(self.ay[s] + ((self.hx[s] * c + self.hy[s] * r) >> 8), 0, GH * CU - 1)
    }

    fn heap_push(&mut self, v: i32) {
        let mut i = self.heap_n;
        self.heap_n += 1;
        while i > 0 {
            let p = (i - 1) >> 1;
            if self.heap[p] <= v { break; }
            self.heap[i] = self.heap[p];
            i = p;
        }
        self.heap[i] = v;
    }
    fn heap_pop(&mut self) -> i32 {
        let out = self.heap[0];
        self.heap_n -= 1;
        let v = self.heap[self.heap_n];
        let mut i = 0;
        loop {
            let mut c = i * 2 + 1;
            if c >= self.heap_n { break; }
            if c + 1 < self.heap_n && self.heap[c + 1] < self.heap[c] { c += 1; }
            if self.heap[c] >= v { break; }
            self.heap[i] = self.heap[c];
            i = c;
        }
        self.heap[i] = v;
        out
    }

    fn find_path(&mut self, s: usize, a: usize, b: usize) {
        self.turn += 1;
        self.heap_n = 0;
        self.cost[a] = 0;
        self.seen[a] = self.turn;
        self.from[a] = -1;
        let bi = b as i32;
        self.heap_push(guess(a as i32, bi) * 32768 + a as i32);
        let mut found = false;
        while self.heap_n > 0 {
            let v = self.heap_pop();
            let c = v & 32767;
            let g = self.cost[c as usize];
            if (v >> 15) > g + guess(c, bi) { continue; }
            if c == bi { found = true; break; }
            let x = c % GW;
            let y = c / GW;
            for k in 0..8 {
                let nx = x + if k == 0 || k == 4 || k == 6 { 1 } else if k == 1 || k == 5 || k == 7 { -1 } else { 0 };
                let ny = y + if k == 2 || k == 4 || k == 5 { 1 } else if k == 3 || k == 6 || k == 7 { -1 } else { 0 };
                if nx < 0 || ny < 0 || nx >= GW || ny >= GH { continue; }
                let n = (ny * GW + nx) as usize;
                if self.blocked[n] != 0 { continue; }
                if k >= 4 && (self.blocked[(y * GW + nx) as usize] != 0 || self.blocked[(ny * GW + x) as usize] != 0) { continue; }
                let ng = g + if k < 4 { 10 } else { 14 };
                if self.seen[n] == self.turn && self.cost[n] <= ng { continue; }
                self.seen[n] = self.turn;
                self.cost[n] = ng;
                self.from[n] = c;
                self.heap_push((ng + guess(n as i32, bi)) * 32768 + n as i32);
            }
        }
        if !found { self.plen[s] = 0; self.pat[s] = 0; return; }
        let mut n = 0;
        let mut c = bi;
        while c != -1 { n += 1; c = self.from[c as usize]; }
        let mut k = n;
        c = bi;
        while c != -1 {
            k -= 1;
            if k < PATH { self.path[s * PATH + k] = c; }
            c = self.from[c as usize];
        }
        self.plen[s] = if n < PATH { n as i32 } else { PATH as i32 };
        self.pat[s] = if n > 1 { 1 } else { 0 };
    }

    fn sort_into_cells(&mut self) {
        self.start.fill(0);
        for i in 0..self.n {
            let c = if self.rest[i] > 0 { -1 } else { cell_at(self.px[i], self.py[i]) as i32 };
            self.cell_of[i] = c;
            if c >= 0 { self.start[c as usize + 1] += 1; }
        }
        for c in 0..CELLS { self.start[c + 1] += self.start[c]; }
        for i in 0..self.n {
            let c = self.cell_of[i];
            if c >= 0 {
                let at = self.start[c as usize];
                self.item[at as usize] = i as i32;
                self.start[c as usize] = at + 1;
            }
        }
        for c in (1..=CELLS).rev() { self.start[c] = self.start[c - 1]; }
        self.start[0] = 0;
    }

    fn squads(&mut self) {
        for s in 0..self.s {
            let (mut sx, mut sy, mut n) = (0, 0, 0);
            for i in s * PER..s * PER + PER {
                if self.rest[i] > 0 { continue; }
                sx += self.px[i];
                sy += self.py[i];
                n += 1;
            }
            self.live[s] = n;
            if n != 0 { self.mx[s] = sx / n; self.my[s] = sy / n; }
        }
        self.busy.fill(0);
        for s in 0..self.s { if self.goal[s] >= 0 { self.busy[self.goal[s] as usize] += 1; } }
        for s in 0..self.s {
            if self.live[s] == 0 { continue; }
            let ts = self.tick + s as i32;
            if ts % 10 == 0 {
                let mut best = -1;
                let mut best_d = 1 << 30;
                let mut nearest = 1 << 20;
                let mut o = (s & 1) ^ 1;
                while o < self.s {
                    if self.live[o] != 0 {
                        let d = len(self.mx[o] - self.mx[s], self.my[o] - self.my[s]);
                        if d < nearest { nearest = d; }
                        let v = d + self.busy[o] * 500 - if o as i32 == self.goal[s] { 900 } else { 0 };
                        if v < best_d { best_d = v; best = o as i32; }
                    }
                    o += 2;
                }
                self.near[s] = nearest;
                let changed = best != self.goal[s];
                self.goal[s] = best;
                if best >= 0 && (changed || ts % 40 == 0) {
                    let a = self.open_near(cell_at(self.ax[s], self.ay[s]));
                    let b = self.open_near(cell_at(self.mx[best as usize], self.my[best as usize]));
                    self.find_path(s, a, b);
                }
            }
            if self.goal[s] < 0 { continue; }
            if self.near[s] < NEAR {
                self.ax[s] = self.mx[s];
                self.ay[s] = self.my[s];
                continue;
            }
            if len(self.ax[s] - self.mx[s], self.ay[s] - self.my[s]) > 700 && self.wait[s] < 60 { self.wait[s] += 1; continue; }
            if self.wait[s] > 0 { self.wait[s] -= 1; }
            if self.pat[s] >= self.plen[s] { continue; }
            let c = self.path[s * PATH + self.pat[s] as usize];
            let dx = (c % GW) * CU + 64 - self.ax[s];
            let dy = (c / GW) * CU + 64 - self.ay[s];
            let d = len(dx, dy);
            if d <= SPEED { self.pat[s] += 1; continue; }
            self.ax[s] += dx * (SPEED - 4) / d;
            self.ay[s] += dy * (SPEED - 4) / d;
            self.hx[s] += (dx * 256 / d - self.hx[s]) >> 3;
            self.hy[s] += (dy * 256 / d - self.hy[s]) >> 3;
        }
    }

    fn look_for_foe(&self, i: usize) -> i32 {
        let cx = clamp(self.px[i] / CU, 0, GW - 1);
        let cy = clamp(self.py[i] / CU, 0, GH - 1);
        let mine = (i / PER) & 1;
        let mut best = -1;
        let mut best_d = 700;
        let y1 = if cy + 5 < GH - 1 { cy + 5 } else { GH - 1 };
        let x1 = if cx + 5 < GW - 1 { cx + 5 } else { GW - 1 };
        let x0 = if cx > 5 { cx - 5 } else { 0 };
        for y in (if cy > 5 { cy - 5 } else { 0 })..=y1 {
            let row = y * GW;
            let e = self.start[(row + x1 + 1) as usize];
            for k in self.start[(row + x0) as usize]..e {
                let o = self.item[k as usize];
                if ((o as usize / PER) & 1) == mine { continue; }
                let d = len(self.px[o as usize] - self.px[i], self.py[o as usize] - self.py[i]);
                if d < best_d || (d == best_d && o < best) { best_d = d; best = o; }
            }
        }
        best
    }

    fn person(&mut self, i: usize) {
        if self.rest[i] > 0 {
            self.rest[i] -= 1;
            if self.rest[i] == 0 { self.hp[i] = 100; }
            self.pose[i] = DOWN;
            return;
        }
        let ii = i as i32;
        let s = i / PER;
        if self.cool[i] > 0 { self.cool[i] -= 1; }
        let (gx, gy);
        let mut f = self.foe[i];
        if self.near[s] < NEAR {
            if ((self.tick + ii) & 3) == 0 { f = self.look_for_foe(i); }
            if f >= 0 && self.rest[f as usize] > 0 { f = -1; }
            self.foe[i] = f;
            if f >= 0 { gx = self.px[f as usize]; gy = self.py[f as usize]; }
            else if self.goal[s] >= 0 { gx = self.mx[self.goal[s] as usize]; gy = self.my[self.goal[s] as usize]; }
            else { gx = self.px[i]; gy = self.py[i]; }
        } else {
            self.foe[i] = -1;
            f = -1;
            gx = self.slot_x(s, ii % PER as i32);
            gy = self.slot_y(s, ii % PER as i32);
        }
        let dx = gx - self.px[i];
        let dy = gy - self.py[i];
        let d = len(dx, dy);
        let (mut vx, mut vy) = (0, 0);
        let mut striking = false;
        if f >= 0 && d <= REACH {
            striking = true;
            if dx > 8 { self.face[i] = 1; } else if dx < -8 { self.face[i] = -1; }
            if self.cool[i] == 0 {
                let h = self.hash(ii, self.tick + 100);
                self.hurt[f as usize] += 6 + (h & 7) as i32;
                self.cool[i] = 22 + ((h >> 8) & 7) as i32;
            }
        } else if d > SPEED {
            vx = dx * SPEED / d;
            vy = dy * SPEED / d;
            if self.side[i] > 0 {
                self.side[i] -= 1;
                let t = if i & 1 == 1 { vx } else { -vx };
                vx = if i & 1 == 1 { -vy } else { vy };
                vy = t;
            }
        }
        let (mut ox, mut oy) = (0, 0);
        let cx = clamp(self.px[i] / CU, 0, GW - 1);
        let cy = clamp(self.py[i] / CU, 0, GH - 1);
        let y1 = if cy < GH - 1 { cy + 1 } else { cy };
        let x1 = if cx < GW - 1 { cx + 1 } else { cx };
        let x0 = if cx > 0 { cx - 1 } else { 0 };
        for y in (if cy > 0 { cy - 1 } else { 0 })..=y1 {
            let e = self.start[(y * GW + x1 + 1) as usize];
            for k in self.start[(y * GW + x0) as usize]..e {
                let o = self.item[k as usize] as usize;
                if o == i { continue; }
                let qx = self.px[i] - self.px[o];
                let qy = self.py[i] - self.py[o];
                let q = len(qx, qy);
                if q >= APART { continue; }
                if q == 0 { ox += if i < o { 12 } else { -12 }; continue; }
                ox += qx * (APART - q) / (q * 4);
                oy += qy * (APART - q) / (q * 4);
            }
        }
        vx += clamp(ox, -20, 20);
        vy += clamp(oy, -20, 20);
        let x0 = self.px[i];
        let y0 = self.py[i];
        let nx = clamp(x0 + vx, 0, GW * CU - 1);
        let ny = clamp(y0 + vy, 0, GH * CU - 1);
        if self.blocked[cell_at(nx, y0)] == 0 { self.px[i] = nx; }
        if self.blocked[cell_at(self.px[i], ny)] == 0 { self.py[i] = ny; }
        let went = len(self.px[i] - x0, self.py[i] - y0);
        if !striking && d > SPEED && went < 6 && self.side[i] == 0 { self.side[i] = 10; }
        if striking {
            let since = 28 - self.cool[i];
            self.pose[i] = if since < 3 { HIT } else if since < 7 { AFTER } else { RAISED };
        } else if went > 5 {
            if self.px[i] - x0 > 5 { self.face[i] = 1; } else if self.px[i] - x0 < -5 { self.face[i] = -1; }
            self.step[i] = (self.step[i] + went) & 4095;
            self.pose[i] = (self.step[i] >> 6) & 7;
        } else { self.pose[i] = STAND; }
    }

    fn far_towns(&mut self) {
        let mut t = (self.tick % 20) as usize;
        while t < TOWNS {
            let hour = (self.tick / 20) % 24;
            let day = hour >= 6 && hour < 20;
            let mut ill = 0u32;
            let mut hungry = 0;
            for i in t * PER_TOWN..t * PER_TOWN + PER_TOWN { if self.sick[i] > 0 { ill += 1; } }
            for i in t * PER_TOWN..t * PER_TOWN + PER_TOWN {
                let h = self.hash(i as i32, self.tick);
                self.food[i] -= 2;
                if self.sick[i] > 0 { self.sick[i] -= 1; } else if h % 4000 < ill { self.sick[i] = 48; }
                if day && self.sick[i] == 0 && self.tire[i] < 80 {
                    self.tire[i] += 5;
                    match self.job[i] {
                        0 => { self.grain[t] += 3; self.coin[i] += 1; }
                        1 => { self.wood[t] += 2; self.coin[i] += 1; }
                        2 => { if self.wood[t] > 0 { self.wood[t] -= 1; self.coin[i] += 2; } }
                        3 => { self.coin[i] += self.price[t] / 8; }
                        _ => { self.coin[i] += ((h >> 12) & 1) as i32; }
                    }
                } else { self.tire[i] = if self.tire[i] > 9 { self.tire[i] - 9 } else { 0 }; }
                if self.food[i] < 40 {
                    let cost = self.price[t] >> 3;
                    if self.grain[t] > 4 && self.coin[i] >= cost { self.grain[t] -= 4; self.coin[i] -= cost; self.food[i] += 30; }
                    else { hungry += 1; }
                    if self.food[i] < 0 { self.food[i] = 0; if (h >> 20) % 50 == 0 { self.job[i] = ((h >> 4) % 5) as i32; } }
                }
            }
            self.price[t] = clamp(self.price[t] + (if hungry > 10 { 1 } else { -1 }) + (if self.grain[t] < 1000 { 1 } else { 0 }), 4, 60);
            let o = (t + 1 + (self.hash(t as i32, self.tick) % (TOWNS as u32 - 1)) as usize) % TOWNS;
            if self.grain[t] > self.grain[o] + 800 { self.grain[t] -= 300; self.grain[o] += 300; }
            t += 20;
        }
    }

    fn write(&mut self) {
        for i in 0..self.n {
            self.out_x[i] = (self.px[i] >> 1) as i16;
            self.out_y[i] = (self.py[i] >> 2) as i16;
            self.out_a[i] = (self.pose[i] | if self.face[i] < 0 { 128 } else { 0 }) as u8;
        }
    }

    fn run(&mut self, ticks: i32) {
        for _ in 0..ticks {
            self.sort_into_cells();
            self.squads();
            for i in 0..self.n { self.person(i); }
            for i in 0..self.n {
                if self.hurt[i] == 0 { continue; }
                self.hp[i] -= self.hurt[i];
                self.hurt[i] = 0;
                if self.hp[i] <= 0 { self.rest[i] = DOWN_FOR; self.pose[i] = DOWN; self.foe[i] = -1; }
            }
            self.far_towns();
            self.tick += 1;
        }
        self.write();
    }

    fn check(&self) -> u32 {
        let mut h: u32 = 0x811c9dc5;
        let n = self.n;
        let s = self.s;
        for a in [&self.px, &self.py, &self.hp, &self.cool, &self.rest, &self.foe, &self.step, &self.face, &self.side, &self.pose] {
            for v in &a[..n] { h = (h ^ *v as u32).wrapping_mul(0x01000193); }
        }
        for a in [&self.ax, &self.ay, &self.hx, &self.hy, &self.goal, &self.near, &self.plen, &self.pat, &self.wait] {
            for v in &a[..s] { h = (h ^ *v as u32).wrapping_mul(0x01000193); }
        }
        for a in [&self.food, &self.coin, &self.tire, &self.job, &self.sick] {
            for v in a.iter() { h = (h ^ *v as u32).wrapping_mul(0x01000193); }
        }
        for a in [&self.grain, &self.wood, &self.price] {
            for v in a.iter() { h = (h ^ *v as u32).wrapping_mul(0x01000193); }
        }
        h
    }
}

#[no_mangle] pub extern "C" fn ground() -> *mut u8 { unsafe { SIM.blocked.as_mut_ptr() } }
#[no_mangle] pub extern "C" fn out_x() -> *const i16 { unsafe { SIM.out_x.as_ptr() } }
#[no_mangle] pub extern "C" fn out_y() -> *const i16 { unsafe { SIM.out_y.as_ptr() } }
#[no_mangle] pub extern "C" fn out_a() -> *const u8 { unsafe { SIM.out_a.as_ptr() } }
#[no_mangle] pub extern "C" fn init(n: i32, seed: i32, cx: i32, cy: i32) { unsafe { SIM.init(n as usize, seed, cx, cy) } }
#[no_mangle] pub extern "C" fn run(ticks: i32) { unsafe { SIM.run(ticks) } }
#[no_mangle] pub extern "C" fn check() -> u32 { unsafe { SIM.check() } }
