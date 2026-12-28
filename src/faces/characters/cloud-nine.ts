import type { Character } from "../expression";

const kind = { open: .09, smile: .59, warmth: .53, lookY: -.22 };
const nod = { ...kind, open: .01, lookY: -.51 };
const serene = { ...kind, open: .04, lookY: .18, warmth: .83 };

export const cloudNine: Character = {
  rest: { open: .09, wide: 0, lookX: 0, lookY: .07, lid: 0, wink: 0 },
  blink: .71, wait: 9.7,
  idle: [[.61, kind], [1.12, nod], [1.61, kind], [2.23, serene]],
  drop: [[.22, kind], [.63, serene]],
  squeeze: [[.29, nod], [.81, { ...kind, squint: 0 }], [1.42, serene]],
  drenched: [[.27, kind], [.73, serene]],
  twin: [[.08, kind], [.19, serene]],
  float: [[.56, kind], [1.1, serene], [1.83, serene], [2.43, kind]],
  friend: { kind: 0, scene: [[.34, { ...kind, toward: 1, lookY: 0 }], [1.11, nod], [1.54, kind]] },
};
