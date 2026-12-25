/* Written by scripts/game/stubs.mjs: every part, by name, in the order its effects are applied. */
import type { Sheet } from '../page/types.ts';
import { sheets as life } from './life/sheet.tsx';
import { sheets as hands } from './hands/sheet.tsx';
import { sheets as river } from './river/sheet.tsx';
import { sheets as night } from './night/sheet.tsx';
import { sheets as homes } from './homes/sheet.tsx';
import { sheets as work } from './work/sheet.tsx';
import { sheets as lead } from './lead/sheet.tsx';
import { sheets as boar } from './boar/sheet.tsx';
import { sheets as wolves } from './wolves/sheet.tsx';
import { sheets as crag } from './crag/sheet.tsx';
import { sheets as bog } from './bog/sheet.tsx';
import { sheets as water } from './water/sheet.tsx';
import { sheets as tower } from './tower/sheet.tsx';
import { sheets as carts } from './carts/sheet.tsx';
import { sheets as meadow } from './meadow/sheet.tsx';
import { sheets as away } from './away/sheet.tsx';
import { sheets as food } from './food/sheet.tsx';
import { sheets as traits } from './traits/sheet.tsx';
import { sheets as jobs } from './jobs/sheet.tsx';
import { sheets as family } from './family/sheet.tsx';
import { sheets as chiefs } from './chiefs/sheet.tsx';
import { sheets as lands } from './lands/sheet.tsx';
import { sheets as trips } from './trips/sheet.tsx';
import { sheets as deer } from './deer/sheet.tsx';
import { sheets as iron } from './iron/sheet.tsx';

export const SHEETS: readonly Sheet[] = [life, hands, river, night, homes, work, lead, boar, wolves, crag, bog, water, tower, carts, meadow, away, food, traits, jobs, family, chiefs, lands, trips, deer, iron].flat();
