import type { Character } from "../expression";

const cool = { open: .37, lookX: -.89, lookY: .07, lid: .13, squint: 0 };
const shut = { ...cool, open: 0 };
const grin = { ...cool, smile: .98, warmth: .39 };

export const minty: Character = {
  rest: { open: .38, wide: 0, lookX: .73, lookY: 0, lid: 0, wink: 0 },
  blink: .55, wait: 8.6,
  idle: [[.3, cool], [.93, cool], [1.38, shut], [1.62, shut], [1.95, { ...cool, lookX: .87 }]],
  drop: [[.11, cool], [.71, cool]],
  squeeze: [[.19, cool], [.58, shut], [.86, shut], [1.27, cool]],
  drenched: [[.2, cool], [.5, shut], [.74, grin], [1, cool]],
  twin: [[.04, { open: .45, lookY: .12 }], [.1, { open: .22, lookY: -.53 }], [.19, { open: .45, lookY: .05 }]],
  float: [[.32, cool], [.94, cool], [1.12, grin], [1.62, grin], [1.84, cool]],
  friend: { kind: 3, scene: [[.28, { open: .38, toward: 1 }], [.87, { open: .22, toward: 1 }], [1.57, shut]] },
};
