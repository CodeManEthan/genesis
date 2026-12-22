/**
 * Genesis — the valley as a place where people live, one season at a time.
 *
 * Two people, twelve seasons, about one choice in each. This module is the
 * whole of the rules, and it knows nothing about pictures: `TheValley.tsx`
 * draws it and `scripts/valley-stats.mjs` plays it a few thousand times.
 *
 * HARD RULES, the same ones gen.ts and timeline.ts keep: no DOM, no
 * `Date.now()`, no `Math.random()`.
 *
 *   state after season n = f(seed, the log up to n)
 *
 * It steps FORWARD, which is what `buildTimeline` cannot do: that planner is
 * handed a finished list and works back from the last roof, so nothing a
 * player does part way through can change what comes next.
 *
 * CHANCE IS KEYED, NOT RUNNING. Every roll is a hash of (seed, place, season).
 * Choosing differently in summer never re-rolls the winter, so two plays of one
 * valley can be compared choice for choice, and a rule that rolls once more
 * does not reshuffle everything after it.
 */

import { hashSeed, mulberry32 } from './types.ts';
import { founderNames } from './names.ts';

/* --------------------------------- terms --------------------------------- */

export const YEARS = 3;
export const SEASONS = YEARS * 4;
/** 0 spring, 1 summer, 2 autumn, 3 winter. */
export const SEASON_NAMES = ['spring', 'summer', 'autumn', 'winter'] as const;
export const YEAR_NAMES = ['one', 'two', 'three'] as const;
export const seasonOfTurn = (n: number) => ((n % 4) + 4) % 4;
export const yearOfTurn = (n: number) => Math.floor(n / 4);
/** "autumn of year two" */
export const turnName = (n: number) =>
  `${SEASON_NAMES[seasonOfTurn(n)]} of year ${YEAR_NAMES[yearOfTurn(n)] ?? yearOfTurn(n) + 1}`;

/** The valley has taken root when this many live in it, fed and under a roof. */
export const GOAL = 5;

/** What a season can be spent on. `hold` is everybody doing what they know. */
export type Choice = 'field' | 'house' | 'child' | 'gather' | 'hold';
export const CHOICES: readonly Choice[] = ['field', 'house', 'child', 'gather', 'hold'];

/**
 * One line of the log. `by` is who decided it: one player today, but the seat
 * is written down from the first day so that a second one needs no new format.
 */
export interface Entry {
  n: number;
  act: Choice | 'welcome';
  by: string;
}
export type ValleyLog = readonly Entry[];

/** The one thing each person is better at than anybody else. */
export type Knack = 'fields' | 'timber' | 'woods' | 'hardy';
export const KNACKS: readonly Knack[] = ['fields', 'timber', 'woods', 'hardy'];

export interface Person {
  id: string;
  name: string;
  knack: Knack;
  /** Seasons lived here since birth. Grown people arrive at `GROWN`. */
  age: number;
  /** Went short last season: works at half strength, and dies if it happens
   * twice running. */
  weak: boolean;
  /** It was the cold and not hunger that did it. */
  chilled: boolean;
  founder: boolean;
}

/* -------------------------------- numbers -------------------------------- */

export const EATS = 2;
export const CHILD_EATS = 1;
/** A child carries sacks at this age… */
export const HELPS = 5;
/** …and is a pair of hands, and an appetite, at this one. */
export const GROWN = 8;
/** People one house sleeps. */
export const SLEEPS = 4;
/** Sacks a house keeps dry, and sacks a camp does. */
export const DRY_HOUSE = 10;
export const DRY_CAMP = 6;
/** Hands a big job wants for a season. */
export const JOB_HANDS = 2;
export const START_FOOD = 10;
/** Sacks it takes to feed the people raising a house. */
export const HOUSE_COST = 2;

/** Sacks a field gives, by soil. */
export const FIELD_YIELD = [6, 9, 12] as const;
/** Sacks one free pair of hands brings in, by season, before the woods. */
export const FORAGE = [2, 3, 3, 1] as const;
/** What a season-long push into the woods brings, by season. */
export const PUSH = [8, 10, 11, 5] as const;
/** Extra sacks everybody eats, by winter: mild, ordinary, hard. */
export const WINTER_EATS = [0, 0, 1] as const;

/* ---------------------------------- land --------------------------------- */

/** What the ground is like. A fact about the seed, and all of it visible. */
export interface Land {
  seed: number;
  /** 0 thin, 1 fair, 2 rich. */
  soil: 0 | 1 | 2;
  /** 0 sparse, 1 fair, 2 full. */
  woods: 0 | 1 | 2;
  /** One a year: 0 mild, 1 ordinary, 2 hard. Its signs show from summer. */
  winters: readonly (0 | 1 | 2)[];
}

/** Chance, keyed to seed, place and season. 0 <= roll < 1. */
export function roll(seed: number, place: string, n: number): number {
  return mulberry32(hashSeed(`${seed >>> 0}/${place}/${n}`))();
}

const third = (r: number, a: number, b: number): 0 | 1 | 2 => (r < a ? 0 : r < b ? 1 : 2);

export function landOf(seed: number): Land {
  const soil = third(roll(seed, 'soil', 0), 0.3, 0.7);
  let woods = third(roll(seed, 'woods', 0), 0.3, 0.7);
  // Nobody settles where neither the ground nor the woods will feed them.
  if (soil === 0 && woods === 0) woods = 1;
  const winters: (0 | 1 | 2)[] = [];
  for (let y = 0; y < YEARS; y++) {
    winters.push(third(roll(seed, 'winter', y), 0.25, y === 0 ? 0.8 : 0.6));
  }
  return { seed, soil, woods, winters };
}

/* --------------------------------- state --------------------------------- */

export type Outcome = 'playing' | 'rooted' | 'thin' | 'dead';

export interface House {
  /** 0..1; sleeps nobody until it is 1. */
  built: number;
  /** An old roof nobody mended this spring sleeps half. */
  leaks: boolean;
  /** Winters it has stood through. */
  winters: number;
}

export interface Field {
  /** 0..1 broken. */
  broken: number;
  /** What it will give this autumn: 1 a whole crop, 0.5 sown late, 0 nothing. */
  sown: number;
}

export interface Valley {
  /** The season about to be lived, 0..SEASONS. */
  n: number;
  food: number;
  people: Person[];
  houses: House[];
  fields: Field[];
  /** Seasons until the woods recover from a push. */
  thinned: number;
  /** A child is on the way, born at the end of this season. */
  carrying: boolean;
  /** Times the jobs have been done; people do unasked what they have learned. */
  learned: { field: number; house: number; gather: number };
  /** Strangers sent because a founder died. Twice at most. */
  mercy: number;
  /** A founder died and somebody is on the way. */
  owed: boolean;
  /** Names of the dead, and the season they died in. */
  dead: { name: string; n: number }[];
  born: number;
  met: number;
  outcome: Outcome;
}

export const grown = (p: Person) => p.age >= GROWN;
export const adultsOf = (v: Valley) => v.people.filter(grown);
export const childrenOf = (v: Valley) => v.people.filter((p) => !grown(p));

/** How much work one person is worth this season. */
export function handsOf(p: Person): number {
  const h = grown(p) ? 1 : p.age >= HELPS ? 0.5 : 0;
  return p.weak ? h / 2 : h;
}
export const beds = (v: Valley) =>
  v.houses.reduce((s, h) => s + (h.built >= 1 ? (h.leaks ? SLEEPS / 2 : SLEEPS) : 0), 0);
export const dryRoom = (v: Valley) =>
  DRY_CAMP + v.houses.filter((h) => h.built >= 1).length * DRY_HOUSE;
export const wholeFields = (v: Valley) => v.fields.filter((f) => f.broken >= 1).length;
const knows = (v: Valley, k: Knack) => v.people.some((p) => grown(p) && p.knack === k && !p.weak);

/** Everybody's appetite for one season, as the valley stands. */
export function appetite(v: Valley, land: Land, n = v.n): number {
  const winter = seasonOfTurn(n) === 3;
  let eat = 0;
  for (const p of v.people) eat += grown(p) ? EATS : CHILD_EATS;
  if (winter) {
    eat += WINTER_EATS[land.winters[yearOfTurn(n)] ?? 1] * v.people.length;
    eat += Math.max(0, v.people.length - beds(v));
  }
  return eat;
}

/** Sacks standing in the fields, if somebody is free to cut them. */
export function standingCrop(v: Valley, land: Land): number {
  const per = FIELD_YIELD[land.soil] + (knows(v, 'fields') ? 1 : 0);
  return v.fields.reduce((a, f) => a + (f.broken >= 1 ? Math.floor(per * f.sown) : 0), 0);
}

/** Sacks the coming winter will take, if nobody comes and nothing is built. */
export function winterNeed(v: Valley, land: Land): number {
  const n = yearOfTurn(v.n) * 4 + 3;
  // A child on the way will be here and hungry by then.
  const born = v.carrying && v.n < n ? CHILD_EATS + WINTER_EATS[land.winters[yearOfTurn(n)] ?? 1] : 0;
  return appetite(v, land, n) + born;
}

/** Where usual work leaves the stores: sacks over after winter, or the season
 * they run out in. Counts the harvest, and nobody new off the road. */
export function lookAhead(v0: Valley, land: Land): { over: number; out: number | null } {
  let v = v0;
  for (;;) {
    if (v.outcome !== 'playing') return { over: v.food, out: null };
    const n = v.n;
    const step = liveSeason(v, land, 'hold', false);
    if (step.report.short > 0) return { over: 0, out: n };
    v = step.v;
    if (seasonOfTurn(n) === 3) return { over: v.food, out: null };
  }
}

const NAME_POOL = 16;

export function startValley(seed: number): Valley {
  const names = founderNames(seed, NAME_POOL);
  const k = Math.floor(roll(seed, 'knack', 0) * 4);
  // Two different knacks, always: the pair is worth more than either.
  const j = (k + 1 + Math.floor(roll(seed, 'knack', 1) * 3)) % 4;
  const mk = (i: number, knack: Knack): Person => ({
    id: `p${i}`,
    name: names[i],
    knack,
    age: GROWN + 8,
    weak: false, chilled: false,
    founder: true,
  });
  return {
    n: 0,
    food: START_FOOD,
    people: [mk(0, KNACKS[k]), mk(1, KNACKS[j])],
    houses: [],
    fields: [],
    thinned: 0,
    carrying: false,
    learned: { field: 0, house: 0, gather: 0 },
    mercy: 0,
    owed: false,
    dead: [],
    born: 0,
    met: 0,
    outcome: 'playing',
  };
}

/* ------------------------------ the road in ------------------------------ */

/** Who is standing at the end of the road this season, if anybody. */
export function strangerAt(v: Valley, land: Land): { name: string; knack: Knack } | null {
  if (v.outcome !== 'playing') return null;
  const s = seasonOfTurn(v.n);
  let p = 0;
  if (v.owed && v.mercy < 2) p = 1;
  else if (v.n >= 2 && s !== 3) {
    // Smoke, a spare bed and full sacks are what somebody on a road looks for.
    p = 0.1;
    if (beds(v) > v.people.length) p += 0.2;
    if (v.food >= 8) p += 0.08;
  }
  if (roll(land.seed, 'road', v.n) >= p) return null;
  const used = new Set([...v.people.map((q) => q.name), ...v.dead.map((d) => d.name)]);
  const names = founderNames(land.seed, NAME_POOL);
  // The far end of the list, so a child and a stranger never share a name.
  const free = names.slice(NAME_POOL / 2).filter((nm) => !used.has(nm));
  return {
    name: free[0] ?? names[NAME_POOL - 1],
    knack: KNACKS[Math.floor(roll(land.seed, 'stranger', v.n) * 4)],
  };
}

/** A name nobody here has had. No newborn is called Old. */
function childName(v: Valley, land: Land): string {
  const used = new Set([...v.people.map((q) => q.name), ...v.dead.map((d) => d.name)]);
  const names = founderNames(land.seed, NAME_POOL)
    .slice(2, NAME_POOL / 2)
    .map((nm) => nm.replace(/^(Old|Big) /, 'Little '));
  for (let k = 0; k < names.length; k++) {
    const nm = names[(v.born + k) % names.length];
    if (!used.has(nm)) return nm;
  }
  return `Little ${v.people[0].name.replace(/^\w+ (?=\w)/, '')} the ${v.born + 1}th`;
}

/* ----------------------------- what is allowed --------------------------- */

/** Why a choice cannot be made this season, or null when it can. */
export function blocked(v: Valley, c: Choice): string | null {
  const s = seasonOfTurn(v.n);
  if (v.outcome !== 'playing') return 'It is over.';
  if (c === 'field' && s === 3) return 'The ground is frozen.';
  if (c === 'field' && v.fields.length >= MAX_FIELDS && wholeFields(v) >= MAX_FIELDS)
    return 'There is no more open ground here.';
  if (c === 'field' && v.n >= SEASONS - 2) return 'No autumn left to cut it in.';
  if (c === 'house' && v.food < HOUSE_COST && !v.houses.some((h) => h.built < 1))
    return `It takes ${HOUSE_COST} sacks to feed the builders.`;
  if (c === 'house' && v.houses.length >= MAX_HOUSES && v.houses.every((h) => h.built >= 1))
    return 'There is no more room here.';
  if (c === 'child') {
    if (adultsOf(v).length < 2) return 'It takes two.';
    if (v.carrying) return 'There is one on the way.';
    if (v.n >= SEASONS - 1) return 'Too late to be born in time.';
  }
  return null;
}
export const MAX_FIELDS = 4;
export const MAX_HOUSES = 3;

/* ------------------------------ one season ------------------------------- */

/** What happened, for the page to say and the harness to count. */
export interface SeasonReport {
  n: number;
  choice: Choice;
  welcomed: string | null;
  ate: number;
  foraged: number;
  pushed: number;
  harvested: number;
  /** Fields that stood ready with nobody to cut them. */
  rotted: number;
  spoiled: number;
  short: number;
  cold: number;
  mended: number;
  unmended: number;
  born: string | null;
  grew: string[];
  died: string[];
  weak: string[];
  /** Plain sentences, most important first. */
  lines: string[];
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const half = (x: number) => Math.round(x * 2) / 2;
const sacks = (x: number) => Math.max(0, Math.floor(x + 1e-9));

/** Live one season. Pure: `v` is not touched. */
export function liveSeason(
  v0: Valley,
  land: Land,
  choice: Choice,
  welcome: boolean
): { v: Valley; report: SeasonReport } {
  const v: Valley = {
    ...v0,
    people: v0.people.map((p) => ({ ...p })),
    houses: v0.houses.map((h) => ({ ...h })),
    fields: v0.fields.map((f) => ({ ...f })),
    learned: { ...v0.learned },
    dead: v0.dead.slice(),
  };
  const n = v.n;
  const s = seasonOfTurn(n);
  const year = yearOfTurn(n);
  const c: Choice = blocked(v0, choice) ? 'hold' : choice;
  const r: SeasonReport = {
    n, choice: c, welcomed: null, ate: 0, foraged: 0, pushed: 0, harvested: 0, rotted: 0,
    spoiled: 0, short: 0, cold: 0, mended: 0, unmended: 0, born: null, grew: [], died: [],
    weak: [], lines: [],
  };
  const say = (t: string) => r.lines.push(t);

  /* ---- the road ---------------------------------------------------------- */
  const st = strangerAt(v0, land);
  if (st && v.owed) {
    v.owed = false;
    v.mercy++;
  }
  if (st && welcome) {
    v.people.push({
      id: `s${n}`, name: st.name, knack: st.knack, age: GROWN + 8, weak: false, chilled: false, founder: false,
    });
    v.met++;
    r.welcomed = st.name;
    say(`${st.name} came in off the road and stayed.`);
  } else if (st) {
    say(`${st.name} waited at the road, and walked on.`);
  }

  /* ---- hands -------------------------------------------------------------- */
  let hands = v.people.reduce((a, p) => a + handsOf(p), 0);
  const carryingNow = v.carrying;
  if (carryingNow) hands -= 0.5;
  if (c === 'child') hands -= 0.5;
  hands = Math.max(0, hands);

  /* ---- the season's one big job, which comes first because you asked ----- */
  if (c === 'field' || c === 'house' || c === 'gather') {
    const used = Math.min(hands, JOB_HANDS);
    let share = used / JOB_HANDS;
    if (c === 'field') {
      if (knows(v, 'fields')) share = Math.min(1, share * 1.5);
      let f = v.fields.find((q) => q.broken < 1);
      if (!f) v.fields.push((f = { broken: 0, sown: 0 }));
      f.broken = Math.min(1, f.broken + share);
      if (f.broken > 0.95) f.broken = 1;
      if (f.broken >= 1) {
        f.sown = s === 0 ? 1 : s === 1 ? 0.5 : 0;
        say(
          s === 0 ? 'A new field is broken and sown.'
            : s === 1 ? 'A new field is broken, and sown late.'
              : 'A new field is broken, ready for the spring.'
        );
      } else say('A field is part broken. It wants more hands.');
      v.learned.field++;
    } else if (c === 'house') {
      if (knows(v, 'timber')) share = Math.min(1, share * 1.5);
      let h = v.houses.find((q) => q.built < 1);
      if (!h) {
        v.houses.push((h = { built: 0, leaks: false, winters: 0 }));
        v.food -= HOUSE_COST;
      }
      h.built = Math.min(1, h.built + share);
      if (h.built > 0.95) h.built = 1;
      say(h.built >= 1 ? 'A house is up, with room for four.' : 'A house stands half framed. It wants more hands.');
      v.learned.house++;
    } else {
      let got = PUSH[s] * share * [0.8, 1, 1.25][land.woods];
      if (knows(v, 'woods')) got += 2 * share;
      if (v.thinned > 0) got *= 0.5;
      r.pushed = sacks(got);
      say(`A long push into the woods brought ${plural(r.pushed, 'sack')}.`);
      v.learned.gather++;
    }
    hands -= used;
  }

  /* ---- what people do without being asked -------------------------------- */
  // Mending, in spring, once anybody here has raised a roof.
  if (s === 0) {
    for (const h of v.houses) {
      if (h.built < 1 || h.winters === 0) continue;
      if (hands >= 0.5) {
        hands -= 0.5;
        h.leaks = false;
        r.mended++;
      } else {
        h.leaks = true;
        r.unmended++;
      }
    }
    // And the fields go in, for anybody who has broken one.
    for (const f of v.fields) if (f.broken >= 1) f.sown = 1;
  }
  // The harvest. Half a pair of hands a field, or it stands and rots.
  if (s === 2) {
    const per = FIELD_YIELD[land.soil] + (knows(v, 'fields') ? 1 : 0);
    for (const f of v.fields) {
      if (f.broken < 1 || f.sown <= 0) continue;
      if (hands >= 0.5) {
        hands -= 0.5;
        r.harvested += sacks(per * f.sown);
      } else r.rotted++;
      f.sown = 0;
    }
    if (r.harvested) say(`The harvest came in: ${plural(r.harvested, 'sack')}.`);
    if (r.rotted) say(`${r.rotted === 1 ? 'A field' : plural(r.rotted, 'field')} stood ready and nobody was free to cut it.`);
  }
  // Everybody left over goes to the near woods, which only hold so much.
  {
    let per = FORAGE[s] + (s === 3 ? 0 : (land.woods - 1) * 0.5);
    if (v.learned.gather >= 2 && s !== 3) per += 0.5;
    if (knows(v, 'woods')) per += 0.25;
    if (v.thinned > 0) per -= 1;
    per = Math.max(0, per);
    r.foraged = Math.min(sacks(per * hands), 7 + land.woods * 2);
  }
  v.thinned = c === 'gather' ? 2 : Math.max(0, v.thinned - 1);
  v.food += r.pushed + r.harvested + r.foraged;

  /* ---- the table ---------------------------------------------------------- */
  const roofs = beds(v);
  const winter = s === 3;
  const extra = winter ? WINTER_EATS[land.winters[year]] : 0;
  // Children first, then whoever went short last time: it is what people do.
  const order = v.people
    .map((p, i) => ({ p, i }))
    .sort((a, b) =>
      Number(grown(a.p)) - Number(grown(b.p)) || Number(b.p.weak) - Number(a.p.weak) || a.i - b.i
    );
  const coldFrom = v.people.length - Math.max(0, v.people.length - roofs);
  const dead = new Set<string>();
  order.forEach(({ p }, k) => {
    const cold = winter && k >= coldFrom;
    if (cold) r.cold++;
    const want = (grown(p) ? EATS : CHILD_EATS) + extra + (cold ? 1 : 0);
    const got = Math.min(want, v.food);
    v.food -= got;
    r.ate += got;
    const lack = want - got;
    r.short += lack;
    // A hard winter in the open is a hungry season however much there is.
    const suffered = lack > 0 || (cold && land.winters[year] === 2);
    if (!suffered) {
      p.weak = false;
      p.chilled = false;
      return;
    }
    if (p.weak) dead.add(p.id);
    // The hardy shrug off one missing sack.
    else if (!(p.knack === 'hardy' && grown(p) && lack <= 1)) {
      p.weak = true;
      p.chilled = lack === 0;
    }
  });
  for (const p of v.people) {
    if (dead.has(p.id)) {
      r.died.push(p.name);
      v.dead.push({ name: p.name, n });
      if (p.founder && v.mercy < 2) v.owed = true;
    } else if (p.weak) r.weak.push(p.name);
  }
  if (dead.size) v.people = v.people.filter((p) => !dead.has(p.id));

  /* ---- births and birthdays ----------------------------------------------- */
  for (const p of v.people) {
    p.age++;
    if (p.age === GROWN) r.grew.push(p.name);
  }
  if (carryingNow) {
    v.carrying = false;
    if (adultsOf(v).length > 0) {
      const nm = childName(v, land);
      v.people.push({
        id: `c${n}`, name: nm, age: 0, weak: false, chilled: false, founder: false,
        knack: KNACKS[Math.floor(roll(land.seed, 'child', n) * 4)],
      });
      v.born++;
      r.born = nm;
    }
  }
  if (c === 'child') {
    v.carrying = true;
    say('There is a child on the way.');
  }

  /* ---- the stores ---------------------------------------------------------- */
  const room = dryRoom(v);
  if (v.food > room) {
    r.spoiled = Math.ceil((v.food - room) / 2);
    v.food -= r.spoiled;
  }
  v.food = half(v.food);
  if (winter) for (const h of v.houses) if (h.built >= 1) h.winters++;

  /* ---- say it -------------------------------------------------------------- */
  const front: string[] = [];
  for (const d of r.died) front.push(`${d} died, after two bad seasons running.`);
  if (r.born) front.push(`${r.born} was born.`);
  if (r.grew.length) front.push(`${r.grew.join(' and ')} ${r.grew.length === 1 ? 'is' : 'are'} grown now.`);
  for (const [cold, how] of [[false, 'went short of food'], [true, 'had no bed in a hard winter']] as const) {
    const who = v.people.filter((p) => p.weak && p.chilled === cold).map((p) => p.name);
    if (who.length)
      front.push(`${who.join(', ')} ${how} and ${who.length === 1 ? 'is' : 'are'} weak. Another season like it kills.`);
  }
  if (r.spoiled) say(`${plural(r.spoiled, 'sack')} spoiled for want of a dry place.`);
  if (r.unmended) say('Nobody was free to mend the roof, and it leaks.');
  r.lines = front.concat(r.lines);

  /* ---- over? --------------------------------------------------------------- */
  v.n = n + 1;
  if (!adultsOf(v).length) v.outcome = 'dead';
  else if (v.n >= SEASONS) v.outcome = rooted(v) ? 'rooted' : 'thin';
  return { v, report: r };
}

/** Enough people, all of them fed, all of them under a roof. */
export function rooted(v: Valley): boolean {
  return v.people.length >= GOAL && beds(v) >= v.people.length && !v.people.some((p) => p.weak);
}

/* ------------------------------- the log --------------------------------- */

const CODE: Record<Entry['act'], string> = {
  field: 'f', house: 'h', child: 'c', gather: 'g', hold: 'w', welcome: 's',
};
const DECODE = new Map(Object.entries(CODE).map(([k, v]) => [v, k as Entry['act']]));

/** `0f.1h.2s.2w` — season, act, and who, when it was not the first player. */
export function encodeLog(log: ValleyLog): string {
  return log.map((e) => `${e.n}${CODE[e.act]}${e.by === 'p1' ? '' : `-${e.by}`}`).join('.');
}

/** Reads whatever prefix makes sense and stops there. It never throws. */
export function decodeLog(s: string | null | undefined): Entry[] {
  const out: Entry[] = [];
  let at = 0;
  let chosen = -1;
  for (const part of (s ?? '').split('.')) {
    const m = /^(\d{1,2})([a-z])(?:-([a-z0-9]{1,12}))?$/.exec(part);
    const act = m && DECODE.get(m[2]);
    if (!m || !act) break;
    const n = Number(m[1]);
    // One choice a season, none skipped, and a welcome before or beside it.
    if (n >= SEASONS || n < at) break;
    if (act === 'welcome') {
      if (n > chosen + 1 || out.some((e) => e.n === n && e.act === 'welcome')) break;
    } else {
      if (n !== chosen + 1) break;
      chosen = n;
    }
    at = n;
    out.push({ n, act, by: m[3] ?? 'p1' });
  }
  return out;
}

export interface Played {
  land: Land;
  v: Valley;
  /** The valley as each season began; `before[n]` is what season n was handed. */
  before: Valley[];
  reports: SeasonReport[];
}

/** The whole contract: a seed and a log in, a valley out. */
export function playLog(seed: number, log: ValleyLog): Played {
  const land = landOf(seed);
  let v = startValley(seed);
  const before: Valley[] = [];
  const reports: SeasonReport[] = [];
  for (;;) {
    if (v.outcome !== 'playing') break;
    const e = log.find((q) => q.n === v.n && q.act !== 'welcome');
    if (!e) break;
    before.push(v);
    const w = log.some((q) => q.n === v.n && q.act === 'welcome');
    const step = liveSeason(v, land, e.act as Choice, w);
    v = step.v;
    reports.push(step.report);
  }
  return { land, v, before, reports };
}

/* -------------------------- where it went wrong --------------------------- */

/** A rough worth, for the search only. Never shown and never a rule. */
function worth(v: Valley): number {
  if (v.outcome === 'dead') return -1e6;
  const left = SEASONS - v.n;
  let w = v.food * 0.5 + wholeFields(v) * Math.min(6, left) * 1.2;
  for (const p of v.people) w += (p.weak ? 4 : 9) + (grown(p) ? left * 0.5 : 0);
  w += Math.min(beds(v), v.people.length + 2) * 2 + (v.carrying ? 7 : 0);
  w += v.houses.reduce((a, h) => a + (h.built < 1 ? h.built * 4 : 0), 0);
  return w;
}

/**
 * Could this valley still take root from here? A beam search with the seed's
 * own weather in front of it, so `true` always comes with a line of play that
 * does it. `false` means none was found, which is weaker; the harness measures
 * how often a wider beam finds one that this misses.
 */
export function wayThrough(v0: Valley, land: Land, width = 60): Entry[] | null {
  let beam: { v: Valley; log: Entry[] }[] = [{ v: v0, log: [] }];
  if (v0.outcome !== 'playing') return v0.outcome === 'rooted' ? [] : null;
  while (beam.length) {
    const next: { v: Valley; log: Entry[]; w: number }[] = [];
    const seen = new Set<string>();
    for (const b of beam) {
      const st = strangerAt(b.v, land);
      for (const wel of st ? [true, false] : [false]) {
        for (const c of CHOICES) {
          if (blocked(b.v, c)) continue;
          const { v } = liveSeason(b.v, land, c, wel);
          if (v.outcome === 'dead' || v.outcome === 'thin') continue;
          const log = b.log.slice();
          if (wel) log.push({ n: b.v.n, act: 'welcome', by: 'p1' });
          log.push({ n: b.v.n, act: c, by: 'p1' });
          if (v.outcome === 'rooted') return log;
          const key = `${v.food}|${v.thinned}|${v.carrying}|${v.people.map((p) => p.age * 2 + +p.weak).join()}|${v.houses.map((h) => h.built + +h.leaks * 2).join()}|${v.fields.map((f) => f.broken + f.sown * 2).join()}`;
          if (seen.has(key)) continue;
          seen.add(key);
          next.push({ v, log, w: worth(v) });
        }
      }
    }
    next.sort((a, b) => b.w - a.w);
    beam = next.slice(0, width);
  }
  return null;
}

export interface Verdict {
  /** The season after which nothing found would have saved it; -1 if never. */
  n: number;
  did: Choice;
  /** What would have kept it alive from the same spot. */
  instead: Choice | null;
  /** The stranger was the difference, not the job. */
  road: 'took' | 'left' | null;
  line: string;
}

const DID: Record<Choice, string> = {
  field: 'you broke a field', house: 'you built a house', child: 'you had a child',
  gather: 'you sent everybody to the woods', hold: 'you let the season go by',
};
const INSTEAD: Record<Choice, string> = {
  field: 'Breaking a field', house: 'Building a house', child: 'Having a child',
  gather: 'A push into the woods', hold: 'Leaving people to their usual work',
};

/** The last season with a way through before it and none after it. */
export function wentWrong(p: Played): Verdict | null {
  if (p.v.outcome !== 'dead' && p.v.outcome !== 'thin') return null;
  for (let i = p.before.length - 1; i >= 0; i--) {
    const at = p.before[i];
    if (!wayThrough(at, p.land)) continue;
    const did = p.reports[i].choice;
    const took = !!p.reports[i].welcomed;
    const st = strangerAt(at, p.land);
    // The smallest change that would have done it: another job, or the other
    // answer at the road, and only then both.
    const jobs = CHOICES.filter((c) => c !== did && !blocked(at, c));
    const tries: [Choice, boolean][] = jobs.map((c) => [c, took]);
    if (st) tries.push([did, !took], ...jobs.map((c): [Choice, boolean] => [c, !took]));
    const fix = tries.find(([c, w]) => wayThrough(liveSeason(at, p.land, c, w).v, p.land));
    // The search from here found a way that starts as this season did, and then
    // could not find it again a season on. Look further back.
    if (!fix) continue;
    const [instead, w] = fix;
    const road = w === took ? null : took ? 'took' : 'left';
    const who = st?.name ?? '';
    const had = `${plural(at.people.length, 'person', 'people')} and ${plural(at.food, 'sack')} of food`;
    const cause = [
      ...(instead !== did ? [DID[did]] : []),
      ...(road ? [road === 'took' ? `you took in ${who}` : `you let ${who} walk on`] : []),
    ].join(' and ');
    const better = [
      ...(instead !== did ? [INSTEAD[instead]] : []),
      ...(road ? [road === 'took' ? `sending ${who} on` : `taking ${who} in`] : []),
    ].join(' and ');
    return {
      n: i, did, instead, road,
      line: `It went wrong in ${turnName(i)}. With ${had}, ${cause}. ${better[0].toUpperCase()}${better.slice(1)} would have left a way through.`,
    };
  }
  return { n: -1, did: 'hold', instead: null, road: null, line: 'No way through was found, even from the first day.' };
}
