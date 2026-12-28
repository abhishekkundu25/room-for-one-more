import type { Character } from "../expression";

const grin = { open: 1, toward: 1, smile: 1, gape: .32, warmth: .34 };
const wink = { ...grin, wink: -1, lid: .28, gape: .6, squint: 0 };

export const wild: Character = {
  rest: { open: .96, wide: 0, lookX: .61, lookY: 0, lid: .24, wink: -.58 },
  blink: .1, wait: 5.4,
  idle: [[.17, grin], [.36, wink], [.61, wink], [.76, grin], [.89, wink], [1.16, grin]],
  drop: [[.09, grin], [.28, wink], [.54, grin]],
  squeeze: [[.15, wink], [.38, { ...wink, wink: 1 }], [.63, wink], [.94, grin]],
  drenched: [[.13, grin], [.37, wink], [.55, grin], [.79, { ...wink, wink: 1 }]],
  twin: [[.07, wink], [.18, grin]],
  float: [[.19, wink], [.46, { ...grin, toward: -1 }], [.73, { ...wink, wink: 1, toward: -1 }], [1.1, grin]],
};
