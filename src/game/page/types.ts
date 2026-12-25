/* What crosses over between the rules, the parts' pictures and whatever draws. */
import type { ComponentType } from 'react';
import type { Ctx } from '../../art.ts';
import type { PersonState } from '../../art-people.ts';
import type { Cam } from '../../camera.ts';
import type { Season } from '../../daytype.ts';
import type { Light } from '../../light.ts';
import type { GenesisMap } from '../../types.ts';
import type { Cell, Goal, Kind, LandId, Offer, Person, PersonId, Say, SquadId, Thing, ThingId, TownId, World, WorldEntry } from '../types.ts';

/* ---- what the page tells whatever draws: nothing else crosses over ---- */
/** A picture that is drawn once and stamped from then on. The key says everything the picture depends on, frame of the walk and all. */
export interface Pic { key: string; w: number; h: number; ax: number; ay: number; draw(ctx: Ctx, x: number, y: number): void } // whole pixels; ax, ay: its foot
export interface Stamp { pic: Pic; x: number; y: number; foot?: number; flip?: 1; fade?: number; low?: 1 } // world pixels, the picture's foot. `foot`: sorted by this and not by y. `low`: of the ground itself, under roads and all else that lies flat
export interface Frame {
  cam: Cam; land: LandId; hour: number; dark: number; clock: number; // dark 0 to 1, as in `View`; seconds, for flames and water
  flat: Stamp[]; standing: Stamp[]; // on the ground, under everybody; sorted by their feet with the trees
  lights: Light[]; shine: Stamp[]; // over the dark: flames, eyes, panes, the marker
  see?: readonly { x: number; y: number; more?: 1 }[]; // `more`: a fight, all round them is seen through as well; the feet of whoever has to be seen, the goal's person and a fire close by: what grows before them turns part clear. Not in the wide view
}
export interface Stage { // `stage-canvas.ts` now. Another one, for the graphics chip, has only this to answer
  size(vw: number, vh: number, dpr: number): void;
  land(id: LandId, map: GenesisMap, felled: readonly number[], season?: Season): void; // the valley's own picture, when it is new, a tree is gone or the season turns
  show(f: Frame): void; close(): void;
}

/* ---- what a painter is handed, and gives ---- */
/** How much is drawn: people and all; people as simple figures; towns, their lights, roads and a banner for each squad on the move. */
export type Reach = 'close' | 'middle' | 'wide';
export interface View {
  w: Readonly<World>; land: LandId; me: Person | null; // whoever is being controlled
  reach: Reach; shown: readonly Person[]; // the people on the screen, nearest the middle first. Nobody else is worth a look
  things: readonly Thing[]; // what stands on the screen
  at(c: Cell): { gx: number; gy: number }; // the middle of a cell, in tile space
  where(p: Person): { gx: number; gy: number }; // smooth between two ticks, and in the ranks of a squad
  how(p: Person): PersonState; // look, facing and step as the page has them, before any painter adds to it
  map: Readonly<GenesisMap>; // the drawn land, for pictures only
  clock: number; dark: number; // 0 at 17:30, 1 from 19 to 5, 0 at 6:30, straight between. The rules know only dark or not
}
/** Where the page puts somebody, in pixels, and whether at all: `hide` when a boat draws its own crew. `small` draws a child, 1 the smaller.
 * `trail` is how much lower than them the cart they pull stands, on a slope.
 * `over` is painted on top of them in the same picture, in front of their chest or on their hat: something in the arms, a feather. */
export interface Shift { lift?: number; trail?: number; dx?: number; dy?: number; hide?: boolean; small?: 1 | 2; over?: { key: string; draw(ctx: Ctx, x: number, y: number, s: PersonState): void } }
export interface Painter { // `paint.ts` of each part exports `painters`
  kinds: readonly Kind[]; // the kinds of thing it draws
  things?(v: View, x: Thing): Stamp[]; // standing things
  ground?(v: View): Stamp[]; // lies flat, under everybody and every tree
  shine?(v: View): Stamp[];
  person?(v: View, p: Person): Partial<PersonState> & Shift; // what it adds to how somebody is drawn: wading, a torch, asleep. For `close` only
  lights?(v: View): Light[]; // beyond those the page makes from `Thing.light` and torches
}
export interface PanelProps {
  v: View; offers: Offer[]; goal: Goal | null; picked: PersonId | ThingId | TownId | SquadId | null;
  give(k: Kind | WorldEntry['k'], d: unknown): void; pick(id: PanelProps['picked']): void; words(s: Say): string; open(page: 'trade'): void; // a page of its own over the card, by the name of its part
  Picture: ComponentType<{ pic: Pic; scale: number; crop?: readonly [number, number, number, number] }>; // a picture inside a panel, painted by the page
}
export interface Panel { slot: 'line' | 'card' | 'top' | 'town' | 'page' | 'whole'; Show: ComponentType<PanelProps>; css: string; go?(v: View, picked: PanelProps['picked']): { to: Cell; say: string; give?: [k: Kind, d: unknown] } | null | undefined } // `panel.tsx` exports `panels`. 'top' is above all else on the card of a town, 'page' what `open` leads to. On a card a few short lines are seen at once; what has the class `gw-rest` comes behind "And more", and `gw-brief` goes away then. `go`: where "Go there" leads, or with `give` what the button does instead for this one, and what it says; null when they are there already, undefined when it is no matter of this part
export interface Sheet { title: string; kinds: readonly Kind[]; note: string; Show: ComponentType } // `sheet.tsx` exports `sheets`, for /catalog
/** `icons.ts` of each part exports `icons`: the picture on a button, by the kind of what it does, 'hands/fell'. With a good or a word of the line behind it for one of several: 'hands/lift wood', 'river/lay-down'. 'hands/fire here': what it looks like on the ground while its place is picked. */
export type Icons = Record<string, Pic>;
