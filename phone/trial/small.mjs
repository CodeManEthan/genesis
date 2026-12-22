// Print small copies of the PNG pictures in a folder as lines of text, for whoever can read the log and not the artifact.
//
// Usage: node phone/trial/small.mjs <folder>

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { crc32, deflateSync, inflateSync } from 'node:zlib';

/** An eight-bit RGB or RGBA picture, which is what a phone's screen comes as. */
function read(file) {
  const b = readFileSync(file);
  const parts = [];
  let w, h, n;
  for (let at = 8; at < b.length; at += 12 + b.readUInt32BE(at)) {
    const kind = b.toString('latin1', at + 4, at + 8);
    const body = b.subarray(at + 8, at + 8 + b.readUInt32BE(at));
    if (kind === 'IHDR') {
      w = body.readUInt32BE(0);
      h = body.readUInt32BE(4);
      n = { 2: 3, 6: 4 }[body[9]];
      if (body[8] !== 8 || !n || body[12]) throw new Error('a kind of picture this does not read');
    }
    if (kind === 'IDAT') parts.push(body);
  }
  const raw = inflateSync(Buffer.concat(parts));
  const row = w * n;
  const out = Buffer.alloc(row * h);
  for (let y = 0; y < h; y++) {
    const filter = raw[y * (row + 1)];
    for (let x = 0; x < row; x++) {
      const left = x >= n ? out[y * row + x - n] : 0;
      const up = y ? out[(y - 1) * row + x] : 0;
      const corner = y && x >= n ? out[(y - 1) * row + x - n] : 0;
      const p = left + up - corner;
      const [a, c, d] = [Math.abs(p - left), Math.abs(p - up), Math.abs(p - corner)];
      const guess = [0, left, up, (left + up) >> 1, a <= c && a <= d ? left : c <= d ? up : corner][filter];
      out[y * row + x] = raw[y * (row + 1) + 1 + x] + guess;
    }
  }
  return { w, h, n, out };
}

function shrink({ w, h, n, out }, by) {
  const [W, H] = [Math.floor(w / by), Math.floor(h / by)];
  const raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) {
    let sum = 0;
    for (let j = 0; j < by; j++) for (let i = 0; i < by; i++) sum += out[((y * by + j) * w + x * by + i) * n + c];
    raw[y * (W * 3 + 1) + 1 + x * 3 + c] = Math.round(sum / (by * by)) & 0xf0;
  }
  const chunk = (kind, body) => {
    const k = Buffer.concat([Buffer.from(kind, 'latin1'), body]);
    const [size, sum] = [Buffer.alloc(4), Buffer.alloc(4)];
    size.writeUInt32BE(body.length);
    sum.writeUInt32BE(crc32(k));
    return Buffer.concat([size, k, sum]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(W, 0);
  head.writeUInt32BE(H, 4);
  head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ]);
}

const folder = process.argv[2];
for (const f of readdirSync(folder).filter((f) => f.endsWith('.png'))) {
  try {
    console.log(`PICTURE ${f} ${shrink(read(join(folder, f)), 4).toString('base64')}`);
  } catch (e) {
    console.log(`no small copy of ${f}: ${e.message}`);
  }
}
