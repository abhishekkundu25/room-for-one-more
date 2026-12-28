import type { Character } from "../expression";

const queen = { open: .34, lookY: .62, smile: .5, warmth: .49 };
const bow = { open: 0, lookY: -.76, smile: .8, warmth: .82 };
const flourish = { open: 1, wide: .81, smile: 1, gape: .63, warmth: 1 };
const gasp = { open: 1, wide: 1, gape: .95, lid: -.64, squint: 0 };

export const jam: Character = {
  rest: { open: .81, wide: .38, lookX: 0, lookY: .37, lid: .14, wink: 0 },
  blink: .31, wait: 6.5,
  idle: [[.27, queen], [.63, { ...queen, lookX: -.77 }], [.92, { ...queen, lookX: .77 }],
    [1.17, flourish], [1.42, bow], [1.75, bow], [2.09, queen]],
  drop: [[.11, queen], [.33, flourish], [.6, bow], [.92, queen]],
  squeeze: [[.18, gasp], [.61, gasp], [.86, { ...queen, lid: .96, smile: -.96 }], [1.32, { ...queen, smile: -.76 }]],
  drenched: [[.15, gasp], [.37, flourish], [.65, bow], [.92, bow], [1.12, queen]],
  twin: [[.05, gasp], [.12, flourish], [.21, bow]],
  float: [[.22, queen], [.46, { ...flourish, lookX: -1 }], [.76, bow],
    [1.12, { ...flourish, lookX: 1 }], [1.44, bow], [1.98, queen]],
  friend: { kind: 7, scene: [[.29, { ...queen, toward: 1 }], [.68, { ...flourish, toward: 1 }],
    [1.19, { ...gasp, toward: 1 }], [1.62, { ...queen, toward: -1, smile: -.63 }]] },
};
