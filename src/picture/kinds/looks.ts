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
    name: "Pip", tint: [.92, .055, .29], cloud: .09, ridges: 0, deep: 0,
    inside: "seeds", insideTint: [1, .76, .38],
    eyes: { apart: .57, size: .122, up: .025 }, notice: .045, linger: 2.4, lift: 1,
  },
  {
    name: "Fizz", tint: [.07, .68, .86], cloud: .04, ridges: 6, deep: .058,
    inside: "bubbles", insideTint: [.76, 1, 1],
    eyes: { apart: .54, size: .113, up: .07 }, notice: .06, linger: 2.1, lift: .97,
  },
  {
    name: "Sunny", tint: [.97, .61, .082], cloud: .14, ridges: 9, deep: .069,
    inside: "core", insideTint: [.98, .26, .04],
    eyes: { apart: .58, size: .1, up: .045 }, notice: .085, linger: 1.7, lift: .94,
  },
  {
    name: "Velvet", tint: [.43, .16, .8], cloud: .16, ridges: 0, deep: 0,
    inside: "swirl", insideTint: [1, .57, .94],
    eyes: { apart: .48, size: .097, up: .055 }, notice: .07, linger: 1.95, lift: .9,
  },
  {
    name: "Minty", tint: [.075, .77, .46], cloud: .07, ridges: 5, deep: .074,
    inside: "flakes", insideTint: [.92, 1, .51],
    eyes: { apart: .54, size: .092, up: .005 }, notice: .12, linger: 1.5, lift: .88,
  },
  {
    name: "Blush", tint: [.95, .39, .55], cloud: .36, ridges: 11, deep: .048,
    inside: "layers", insideTint: [1, .88, .69],
    eyes: { apart: .49, size: .082, up: .065 }, notice: .105, linger: 1.65, lift: .83,
  },
  {
    name: "Honeycomb", tint: [.86, .325, .045], cloud: .04, ridges: 7, deep: .055,
    inside: "bubbles", insideTint: [1, .89, .56],
    eyes: { apart: .47, size: .08, up: .03 }, notice: .14, linger: 1.38, lift: .82,
  },
  {
    name: "Blue Moon", tint: [.075, .21, .69], cloud: .1, ridges: 8, deep: .075,
    inside: "core", insideTint: [.45, .8, .98],
    eyes: { apart: .52, size: .078, up: .065 }, notice: .175, linger: 1.2, lift: .74,
  },
  {
    name: "Sprout", tint: [.53, .77, .078], cloud: .19, ridges: 4, deep: .098,
    inside: "seeds", insideTint: [.11, .21, .045],
    eyes: { apart: .44, size: .075, up: .02 }, notice: .16, linger: 1.1, lift: .71,
  },
  {
    name: "Jam", tint: [.76, .033, .245], cloud: .07, ridges: 6, deep: .078,
    inside: "swirl", insideTint: [1, .72, .31],
    eyes: { apart: .49, size: .071, up: .04 }, notice: .195, linger: .95, lift: .61,
  },
  {
    name: "Cloud Nine", tint: [.51, .55, .88], cloud: .23, ridges: 14, deep: .045,
    inside: "flakes", insideTint: [1, .77, .255],
    eyes: { apart: .48, size: .068, up: .005 }, notice: .235, linger: .88, lift: .44,
  },
];

// The guests borrow a kind's size. Gold also keeps that kind's colour at its heart.
export const WILD: JellyLook = {
  name: "Wild", tint: [.74, .82, .98], cloud: .31, ridges: 0, deep: 0,
  inside: "none", insideTint: [1, .97, .87],
  eyes: { apart: .56, size: .112, up: .04 }, notice: .05, linger: 2.3, lift: 1,
};

export const GOLD: JellyLook = {
  name: "Gold", tint: [1, .56, .045], cloud: .06, ridges: 12, deep: .074,
  inside: "none", insideTint: [1, .9, .48],
  eyes: { apart: .55, size: .104, up: .05 }, notice: .08, linger: 1.9, lift: .98,
};
