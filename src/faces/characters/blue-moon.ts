import type { Character } from "../expression";

const dream = { open: .79, lookY: .97, lookX: -.2, wide: .44 };
const sigh = { open: .27, lookY: .65, gape: .62, lid: -.64 };
const bliss = { open: .06, smile: 1, warmth: .84, lookY: .72 };

export const blueMoon: Character = {
  rest: { open: .85, wide: 0, lookX: -.29, lookY: .82, lid: -.36, wink: 0 },
  blink: .47, wait: 8.1,
  idle: [
    [.22, { open: .67, lookY: .09, lookX: -.41 }], [.86, dream],
    [1.24, { ...dream, lookX: .33 }], [1.52, sigh], [1.86, sigh],
    [2.19, { open: .04, lookY: .3, smile: .58 }], [2.59, { open: .11, lookY: .43, smile: .62 }],
  ],
  drop: [[.15, dream], [.39, sigh], [.71, { ...sigh, gape: .25 }]],
  squeeze: [[.24, { ...dream, lid: -.64, squint: 0 }], [1.17, dream], [1.61, sigh]],
  drenched: [[.29, { ...dream, gape: .45 }], [.68, bliss], [1.08, { ...dream, smile: .88 }]],
  twin: [[.07, { open: 1, wide: .86, gape: .48 }], [.21, { open: .62, warmth: .65, smile: .8 }]],
  float: [[.41, { ...dream, smile: 1, gape: .6 }], [.86, bliss], [1.71, bliss], [2.19, { ...dream, smile: 1 }]],
};
