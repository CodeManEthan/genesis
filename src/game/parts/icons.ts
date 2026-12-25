/* Written by scripts/game/stubs.mjs: every part, by name, in the order its effects are applied. */
import type { Icons } from '../page/types.ts';
import { icons as life } from './life/icons.ts';
import { icons as hands } from './hands/icons.ts';
import { icons as river } from './river/icons.ts';
import { icons as night } from './night/icons.ts';
import { icons as homes } from './homes/icons.ts';
import { icons as work } from './work/icons.ts';
import { icons as lead } from './lead/icons.ts';
import { icons as boar } from './boar/icons.ts';
import { icons as wolves } from './wolves/icons.ts';
import { icons as crag } from './crag/icons.ts';
import { icons as bog } from './bog/icons.ts';
import { icons as water } from './water/icons.ts';
import { icons as tower } from './tower/icons.ts';
import { icons as carts } from './carts/icons.ts';
import { icons as meadow } from './meadow/icons.ts';
import { icons as away } from './away/icons.ts';
import { icons as food } from './food/icons.ts';
import { icons as traits } from './traits/icons.ts';
import { icons as jobs } from './jobs/icons.ts';
import { icons as family } from './family/icons.ts';
import { icons as chiefs } from './chiefs/icons.ts';
import { icons as lands } from './lands/icons.ts';
import { icons as trips } from './trips/icons.ts';
import { icons as deer } from './deer/icons.ts';
import { icons as iron } from './iron/icons.ts';

export const ICONS: Readonly<Icons> = Object.assign({}, life, hands, river, night, homes, work, lead, boar, wolves, crag, bog, water, tower, carts, meadow, away, food, traits, jobs, family, chiefs, lands, trips, deer, iron);
