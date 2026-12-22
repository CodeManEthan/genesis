/**
 * A town's worth of ordinary people, from a seed.
 *
 * Pure: the same seed gives the same people for ever, and the first ten of
 * forty are the ten you would have got by asking for ten. No DOM, no clock.
 */
import type { Age, Cut, HeadWear, Look } from './art-people.ts';
import { mulberry32 } from './types.ts';

/** Colours that stay apart from each other, by day and with the dark over
 * them. `group` is what two colours share when they can be mixed up. */
const CLOTHS: readonly { c: string; group: number }[] = [
  { c: '#2f7f68', group: 0 }, { c: '#79b65a', group: 1 }, { c: '#c3cf6a', group: 2 },
  { c: '#e0a040', group: 3 }, { c: '#f0cf63', group: 2 }, { c: '#d97f45', group: 4 },
  { c: '#a5603c', group: 5 }, { c: '#6e4a3a', group: 6 }, { c: '#4f86c6', group: 7 },
  { c: '#86c5e4', group: 8 }, { c: '#3d4f86', group: 9 }, { c: '#8f6fd1', group: 10 },
  { c: '#c7a3e0', group: 11 }, { c: '#e58fae', group: 12 }, { c: '#9c4f7c', group: 13 },
  { c: '#d8c6a4', group: 14 }, { c: '#f2ece0', group: 15 }, { c: '#8b93a3', group: 16 },
  { c: '#4b4a5c', group: 17 }, { c: '#4fb3a4', group: 18 },
];
const TRIMS = ['#f0c75e', '#fdf8ef', '#f58a7a', '#6b4a32', '#3b3550', '#c9e07a', '#86c5e4', '#2f6f7f', '#9c4f7c'] as const;
const SKINS = ['#f7e2c8', '#f1d0ae', '#e9c39c', '#d9a67c', '#bd8558', '#9a6846', '#74492f'] as const;
const HAIRS = ['#2b2230', '#3b2a24', '#5a3421', '#8a5a3a', '#b5652f', '#d9a94e', '#ecd9a0'] as const;
const HEADS: readonly HeadWear[] = [
  'straw', 'hood', 'cap', 'kerchief', 'topknot', 'crop', 'long', 'curls', 'braid', 'bald', 'wool', 'felt',
];
const CUTS: readonly Cut[] = ['coat', 'cloak', 'jacket', 'skirt', 'tunic', 'apron', 'vest', 'robe', 'poncho'];

const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
/** 0 the same, 1 black against white; near enough to how the eye has it. */
function apart(a: string, b: string): number {
  const d = [0, 1, 2].map((i) => channel(a, i) - channel(b, i));
  return Math.sqrt((d[0] * d[0] * 2 + d[1] * d[1] * 4 + d[2] * d[2] * 3) / 9) / 255;
}

/** Whether a cut reaches the ground, stops at the shins, or shows the legs. */
const SHAPE: Record<Cut, number> = {
  skirt: 0, apron: 1, robe: 0, cloak: 2, coat: 3, poncho: 4, jacket: 5, vest: 5, tunic: 5,
};
/** Dark or wide things on a head that are one blob from far off. */
const CROWN: Record<HeadWear, number> = {
  straw: 0, hood: 1, cap: 2, kerchief: 3, topknot: 4, crop: 5, long: 6, curls: 7, braid: 8, bald: 9, wool: 10, felt: 11,
};

/** The colour that fills most of them: a waistcoat is worn over its shirt. */
const mainOf = (l: Look) => (l.cut === 'vest' ? l.trim : l.coat);

/**
 * How easy two people are to tell apart: 0 is twins. What is on the head, the
 * outline and the big colour count about the same; skin, hair, a beard and
 * height count for less.
 */
export function unlike(a: Look, b: Look): number {
  let d = Math.min(1, apart(mainOf(a), mainOf(b)) * 2.6);
  if (CROWN[a.head] !== CROWN[b.head]) d += 0.9;
  else if (a.head !== 'hood' && a.head !== 'straw') d += Math.min(0.35, apart(a.trim, b.trim));
  if (SHAPE[a.cut] !== SHAPE[b.cut]) d += 0.7;
  else if (a.cut !== b.cut) d += 0.25;
  d += Math.min(0.4, apart(a.skin, b.skin));
  d += Math.min(0.3, apart(a.hair, b.hair) * 0.6);
  if (!!a.beard !== !!b.beard) d += 0.25;
  if ((a.age ?? 'grown') !== (b.age ?? 'grown')) d += 0.9;
  else d += Math.min(0.2, Math.abs((a.tall ?? 0) - (b.tall ?? 0)) * 0.1);
  return d;
}

function someone(rng: () => number, age: Age): Look {
  const pick = <T>(list: readonly T[]): T => list[Math.floor(rng() * list.length)];
  const young = age === 'small' || age === 'child';
  let head = pick(HEADS);
  // Nobody of ten is bald, and a tall felt hat is a grown person's.
  if (young && (head === 'bald' || head === 'felt')) head = rng() < 0.5 ? 'crop' : 'wool';
  let cut = pick(CUTS);
  if (young && (cut === 'coat' || cut === 'robe')) cut = 'jacket';
  const coat = pick(CLOTHS).c;
  let trim: string = pick(TRIMS);
  for (let i = 0; i < 6 && apart(trim, coat) < 0.24; i++) trim = pick(TRIMS);
  const dress = cut === 'skirt' || cut === 'apron';
  const beard = !young && !dress && head !== 'kerchief' && head !== 'braid' && rng() < 0.4;
  const skin = pick(SKINS);
  // A face has to show against its own hair.
  let hair: string = pick(HAIRS);
  for (let i = 0; i < 6 && apart(hair, skin) < 0.2; i++) hair = pick(HAIRS);
  if (apart(hair, skin) < 0.2) hair = apart(HAIRS[0], skin) < 0.3 ? HAIRS[6] : HAIRS[0];
  const look: Look = { head, cut, coat, trim, skin, hair };
  if (beard) look.beard = true;
  if (cut !== 'cloak' && cut !== 'poncho' && head !== 'hood' && rng() < 0.3) look.scarf = true;
  const tall = young || age === 'old' ? 0 : [-1, 0, 0, 1, 1][Math.floor(rng() * 5)];
  if (tall) look.tall = tall;
  if (age !== 'grown') look.age = age;
  return look;
}

/** The mix of ages when nobody asks for another: of eight, one small, one
 * older child, one old, and five grown. */
const AGES: readonly Age[] = ['grown', 'grown', 'child', 'grown', 'old', 'grown', 'small', 'grown'];

/**
 * `count` people for a town. Each is the least like everybody before them out
 * of a handful of tries, and the last few before them count double, because
 * people who arrive together stand together.
 *
 * `ageOf` fixes the ages; without it about one in four is a child and one in
 * eight is old. Asking for more people never changes the ones already there.
 */
export function townLooks(seed: number, count: number, ageOf: (i: number) => Age = (i) => AGES[i % 8]): Look[] {
  const out: Look[] = [];
  for (let i = 0; i < count; i++) {
    const rng = mulberry32((Math.imul(seed | 0, 2654435761) ^ Math.imul(i + 1, 1597334677)) >>> 0);
    let best: Look | null = null;
    let score = -1;
    for (let n = 0; n < 48; n++) {
      const l = someone(rng, ageOf(i));
      let near = Infinity;
      out.forEach((o, j) => { near = Math.min(near, unlike(l, o) * (i - j <= 6 ? 0.6 : 1)); });
      if (near > score) { score = near; best = l; }
      if (!i) break;
    }
    out.push(best!);
  }
  return out;
}
