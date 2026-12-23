/* What happened while the game was closed, as short as it can be told: the few things that matter most, in the order they happened. */
import type { News } from '../types.ts';

export const MOST = 5;
/** What weighs little is told only when there was nothing else. The weightiest first, of two alike the later one; of the same kind of thing no more than two are told. */
export function account(all: readonly News[]): News[] {
  const heavy = all.filter((n) => n.weight >= 2); const news = heavy.length ? heavy : all;
  const seen = new Map<string, number>(); const out: News[] = [];
  for (const n of news.map((n, i) => ({ n, i })).sort((a, b) => b.n.weight - a.n.weight || b.i - a.i).map((x) => x.n)) { if (out.length >= MOST) break; const k = seen.get(n.say.key) ?? 0; if (k >= 2) continue; seen.set(n.say.key, k + 1); out.push(n); }
  return out.sort((a, b) => a.t - b.t);
}
/** Of what has just happened, the one to be told now: what weighs most, and of those the last. */
export function loudest(news: readonly News[], since: number): News | null { let best: News | null = null; for (let i = news.length - 1; i >= 0 && news[i].t >= since; i--) if (news[i].weight >= 2 && (!best || news[i].weight > best.weight)) best = news[i]; return best; }
