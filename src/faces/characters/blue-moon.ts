import type { Character } from "../expression";

const dream = { open: .79, lookY: .97, lookX: -.2, wide: .44 };
const sigh = { open: .08, lookY: .42, gape: .58, lid: -.48 };
const bliss = { open: .06, smile: 1, warmth: .84, lookY: .72 };

export const blueMoon: Character = {
  blink: .47, wait: 8.1,
  idle: [[.51, dream], [1.08, { ...dream, lookX: .29 }], [1.57, sigh], [2.16, { ...dream, smile: .48 }]],
  drop: [[.15, dream], [.39, sigh], [.71, { ...sigh, gape: .25 }]],
  squeeze: [[.24, { ...dream, lid: -.64, squint: 0 }], [1.17, dream], [1.61, sigh]],
  twin: [[.07, { open: 1, wide: .86, gape: .48 }], [.21, { open: .62, warmth: .65, smile: .8 }]],
  float: [[.41, { ...dream, smile: 1, gape: .6 }], [.86, bliss], [1.71, bliss], [2.19, { ...dream, smile: 1 }]],
};
