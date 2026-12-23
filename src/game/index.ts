/* The game without a page: types, the core, the save, what the parts tell each other, and the list of parts. */
export * from './types.ts';
export * from './core.ts';
export * from './save.ts';
export { shown, type Shown } from './order.ts';
export { offers, type Offers } from './offers.ts';
export { PARTS, parts } from './parts/all.ts';
