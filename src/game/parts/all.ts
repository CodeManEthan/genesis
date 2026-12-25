/* Written by scripts/game/stubs.mjs: every part, by name, in the order its effects are applied. */
import type { Offers } from '../offers.ts';
import type { Part, PartName } from '../types.ts';
import * as life from './life/rules.ts';
import * as hands from './hands/rules.ts';
import * as river from './river/rules.ts';
import * as night from './night/rules.ts';
import * as homes from './homes/rules.ts';
import * as work from './work/rules.ts';
import * as lead from './lead/rules.ts';
import * as boar from './boar/rules.ts';
import * as wolves from './wolves/rules.ts';
import * as crag from './crag/rules.ts';
import * as bog from './bog/rules.ts';
import * as water from './water/rules.ts';
import * as tower from './tower/rules.ts';
import * as carts from './carts/rules.ts';
import * as meadow from './meadow/rules.ts';
import * as away from './away/rules.ts';
import * as food from './food/rules.ts';
import * as traits from './traits/rules.ts';
import * as jobs from './jobs/rules.ts';
import * as family from './family/rules.ts';
import * as chiefs from './chiefs/rules.ts';
import * as lands from './lands/rules.ts';
import * as trips from './trips/rules.ts';
import * as deer from './deer/rules.ts';
import * as iron from './iron/rules.ts';
import * as trade from './trade/rules.ts';

/** Every part with what it answers to the others. A version above 0 is what turns one on. */
export const PARTS: Record<PartName, { part: Part; offers: Partial<Offers[keyof Offers]> }> = { life, hands, river, night, homes, work, lead, boar, wolves, crag, bog, water, tower, carts, meadow, away, food, traits, jobs, family, chiefs, lands, trips, deer, iron, trade };
/** For `live`, `open` and `offersOf`. */
export const parts: readonly Part[] = [life.part, hands.part, river.part, night.part, homes.part, work.part, lead.part, boar.part, wolves.part, crag.part, bog.part, water.part, tower.part, carts.part, meadow.part, away.part, food.part, traits.part, jobs.part, family.part, chiefs.part, lands.part, trips.part, deer.part, iron.part, trade.part];
