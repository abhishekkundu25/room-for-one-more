import type { Character } from "../expression";

const glare = { open: .77, lid: 1, toward: 1, smile: -.94, squint: 0 };
const bah = { ...glare, gape: .57, lid: .76 };
const soft = { open: .47, lid: .37, smile: .72, warmth: .51 };

export const sprout: Character = {
  rest: { open: .78, wide: 0, lookX: 0, lookY: -.21, lid: .74, wink: 0 },
  blink: .17, wait: 6.9,
  idle: [[.17, glare], [.66, glare], [.83, bah], [.96, glare], [1.11, bah], [1.42, { ...glare, toward: -.75 }]],
  drop: [[.07, bah], [.17, glare], [.29, bah], [.39, glare], [.56, bah]],
  squeeze: [[.18, { ...bah, lookY: 1 }], [.4, { ...glare, lookY: 1 }], [1.16, { ...glare, lookY: 1 }]],
  drenched: [[.13, { ...bah, lookY: -.91 }], [.37, { ...glare, lookY: -.91 }],
    [.57, bah], [.74, glare], [.88, bah], [1.08, glare]],
  twin: [[.05, glare], [.15, soft], [.23, soft]],
  float: [[.19, bah], [.51, glare], [.83, bah], [1.26, soft], [1.64, soft], [1.83, glare]],
  friend: { kind: 2, scene: [[.15, glare], [.65, glare], [1.06, { ...soft, toward: 1 }], [1.57, { ...soft, toward: -.6 }]] },
};
