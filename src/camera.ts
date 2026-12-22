export interface Cam { zoom: number; cx: number; cy: number } // CSS pixels to a world pixel; the world pixel at the top left
export interface Box { x0: number; y0: number; x1: number; y1: number } // world pixels
/** The screen in CSS pixels, what the widest view fits, and how far the camera may go. */
export interface Lens { vw: number; vh: number; dpr: number; fit: Box; edge: Box }
/** Where somebody is kept on the screen: how far from the middle now, and the look ahead it eases to. */
export interface Hold { ox: number; oy: number; lx: number; ly: number; held: boolean }
