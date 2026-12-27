import type { Look } from "../../contract";

export interface JellyLook extends Look {
  /** Time to notice, time awake after a disturbance, and how far the lids lift. */
  readonly notice: number;
  readonly linger: number;
  readonly lift: number;
}

// Eye separation is centre to centre. Size is the radius of one open eye.
export const LOOKS: readonly JellyLook[] = [
  {
    name: "Pip", tint: [.99, .12, .21], cloud: .09, ridges: 0, deep: 0,
    inside: "seeds", insideTint: [1, .76, .38],
    eyes: { apart: .57, size: .122, up: .025 }, notice: .045, linger: 2.4, lift: 1,
  },
  {
    name: "Fizz", tint: [.09, .78, .98], cloud: .04, ridges: 6, deep: .058,
    inside: "bubbles", insideTint: [.76, 1, 1],
    eyes: { apart: .54, size: .113, up: .07 }, notice: .06, linger: 2.1, lift: .97,
  },
  {
    name: "Sunny", tint: [1, .61, .055], cloud: .14, ridges: 9, deep: .069,
    inside: "core", insideTint: [1, .31, .025],
    eyes: { apart: .58, size: .1, up: .045 }, notice: .085, linger: 1.7, lift: .94,
  },
  {
    name: "Velvet", tint: [.46, .16, .91], cloud: .16, ridges: 0, deep: 0,
    inside: "swirl", insideTint: [1, .57, .94],
    eyes: { apart: .48, size: .097, up: .055 }, notice: .07, linger: 1.95, lift: .9,
  },
  {
    name: "Minty", tint: [.18, .91, .45], cloud: .07, ridges: 5, deep: .074,
    inside: "flakes", insideTint: [.92, 1, .51],
    eyes: { apart: .54, size: .092, up: .005 }, notice: .12, linger: 1.5, lift: .88,
  },
  {
    name: "Blush", tint: [1, .4, .57], cloud: .36, ridges: 12, deep: .048,
    inside: "layers", insideTint: [1, .88, .69],
    eyes: { apart: .49, size: .082, up: .065 }, notice: .105, linger: 1.65, lift: .83,
  },
  {
    name: "Honeycomb", tint: [.98, .29, .042], cloud: .04, ridges: 7, deep: .055,
    inside: "bubbles", insideTint: [1, .89, .56],
    eyes: { apart: .47, size: .08, up: .03 }, notice: .14, linger: 1.38, lift: .82,
  },
  {
    name: "Blue Moon", tint: [.12, .32, .98], cloud: .1, ridges: 0, deep: 0,
    inside: "core", insideTint: [.47, .92, 1],
    eyes: { apart: .52, size: .078, up: .065 }, notice: .175, linger: 1.2, lift: .74,
  },
  {
    name: "Sprout", tint: [.67, .93, .115], cloud: .19, ridges: 10, deep: .062,
    inside: "seeds", insideTint: [.21, .4, .055],
    eyes: { apart: .44, size: .075, up: .02 }, notice: .16, linger: 1.1, lift: .71,
  },
  {
    name: "Jam", tint: [.84, .069, .38], cloud: .08, ridges: 6, deep: .078,
    inside: "swirl", insideTint: [1, .58, .34],
    eyes: { apart: .49, size: .071, up: .04 }, notice: .195, linger: .95, lift: .61,
  },
  {
    name: "Cloud Nine", tint: [.83, .83, 1], cloud: .47, ridges: 14, deep: .045,
    inside: "flakes", insideTint: [1, .72, .18],
    eyes: { apart: .48, size: .068, up: .005 }, notice: .235, linger: .88, lift: .44,
  },
];
