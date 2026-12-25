/* Written by scripts/game/stubs.mjs: every part, by name, in the order its effects are applied. */
import type { Panel } from '../page/types.ts';
import { panels as life } from './life/panel.tsx';
import { panels as hands } from './hands/panel.tsx';
import { panels as river } from './river/panel.tsx';
import { panels as night } from './night/panel.tsx';
import { panels as homes } from './homes/panel.tsx';
import { panels as work } from './work/panel.tsx';
import { panels as lead } from './lead/panel.tsx';
import { panels as boar } from './boar/panel.tsx';
import { panels as wolves } from './wolves/panel.tsx';
import { panels as crag } from './crag/panel.tsx';
import { panels as bog } from './bog/panel.tsx';
import { panels as water } from './water/panel.tsx';
import { panels as tower } from './tower/panel.tsx';
import { panels as carts } from './carts/panel.tsx';
import { panels as meadow } from './meadow/panel.tsx';
import { panels as away } from './away/panel.tsx';
import { panels as food } from './food/panel.tsx';
import { panels as traits } from './traits/panel.tsx';
import { panels as jobs } from './jobs/panel.tsx';
import { panels as family } from './family/panel.tsx';
import { panels as chiefs } from './chiefs/panel.tsx';
import { panels as lands } from './lands/panel.tsx';
import { panels as trips } from './trips/panel.tsx';
import { panels as deer } from './deer/panel.tsx';
import { panels as iron } from './iron/panel.tsx';

export const PANELS: readonly Panel[] = [life, hands, river, night, homes, work, lead, boar, wolves, crag, bog, water, tower, carts, meadow, away, food, traits, jobs, family, chiefs, lands, trips, deer, iron].flat();
