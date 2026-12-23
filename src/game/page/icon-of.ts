/* Which picture belongs to an offer. The pictures themselves are in `parts/<name>/icons.ts`. */
import { ICONS } from '../parts/icons.ts';
import type { Offer } from '../types.ts';
import { PLAIN, isGood } from './icon.ts';
import type { Pic } from './types.ts';

/** What the button of an offer does, by the name its picture and its check go by. */
export const kindOf = (o: Offer): string => o.give?.k ?? o.act.kind;
/** The good it is about, if it is about one. */
export const goodOf = (o: Offer): string | null => { const d = o.give?.d as { what?: unknown } | null | undefined; const g = d?.what ?? o.say.with?.what; return isGood(g) ? g : null; };
/** The picture for an offer: that of its kind with its good ('hands/lift wood'), or of its line ('river/lay-down'), or of its kind. */
export const ownIcon = (o: Offer): Pic | undefined => { const k = kindOf(o), g = goodOf(o); return (g && ICONS[`${k} ${g}`]) || ICONS[o.say.key] || ICONS[k]; };
export const iconOf = (o: Offer): Pic => ownIcon(o) ?? PLAIN;
/** What stands on the ground while its place is picked: what it will look like there, else the picture of the button. */
export const ghostOf = (o: Offer): Pic => ICONS[`${o.say.key} here`] ?? ICONS[`${kindOf(o)} here`] ?? iconOf(o);
