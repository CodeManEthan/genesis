/* Written by scripts/game/stubs.mjs: every part, by name, in the order its effects are applied. */
import type { Painter } from '../page/types.ts';
import { painters as life } from './life/paint.ts';
import { painters as hands } from './hands/paint.ts';
import { painters as river } from './river/paint.ts';
import { painters as night } from './night/paint.ts';
import { painters as homes } from './homes/paint.ts';
import { painters as work } from './work/paint.ts';
import { painters as lead } from './lead/paint.ts';
import { painters as boar } from './boar/paint.ts';
import { painters as wolves } from './wolves/paint.ts';
import { painters as crag } from './crag/paint.ts';
import { painters as bog } from './bog/paint.ts';
import { painters as water } from './water/paint.ts';
import { painters as tower } from './tower/paint.ts';
import { painters as carts } from './carts/paint.ts';
import { painters as meadow } from './meadow/paint.ts';
import { painters as away } from './away/paint.ts';
import { painters as food } from './food/paint.ts';
import { painters as traits } from './traits/paint.ts';
import { painters as jobs } from './jobs/paint.ts';
import { painters as family } from './family/paint.ts';
import { painters as chiefs } from './chiefs/paint.ts';
import { painters as lands } from './lands/paint.ts';
import { painters as trips } from './trips/paint.ts';
import { painters as deer } from './deer/paint.ts';
import { painters as iron } from './iron/paint.ts';

export const PAINTERS: readonly Painter[] = [life, hands, river, night, homes, work, lead, boar, wolves, crag, bog, water, tower, carts, meadow, away, food, traits, jobs, family, chiefs, lands, trips, deer, iron].flat();
