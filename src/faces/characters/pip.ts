import type { Character } from "../expression";

const alarm = { open: 1, wide: 1, lid: -.72, gape: .68 };
const peep = { open: .91, lid: -.66, wide: .6 };
const hide = { open: .02, smile: -.66, warmth: .32 };
const relief = { open: .08, smile: .88, warmth: .56 };

export const pip: Character = {
  rest: { open: 1, wide: .84, lookX: 0, lookY: 0, lid: -.36, wink: 0 },
  blink: .09, wait: 5.2,
  idle: [
    [.1, { ...peep, lookX: -.94 }], [.32, { ...peep, lookX: -.94 }],
    [.41, { ...alarm, lookX: .93 }], [.69, { ...alarm, lookX: .93 }],
    [.78, hide], [.95, hide], [1.08, { ...peep, wink: -.98, lookY: .53 }], [1.42, hide],
  ],
  drop: [[.09, alarm], [.15, { open: 0, gape: 1 }], [.45, { open: 0, gape: 1 }], [.62, peep]],
  squeeze: [[.08, hide], [.27, hide], [.38, { ...alarm, wink: 1, smile: -.85, gape: .14 }], [.76, hide]],
  drenched: [[.11, { ...alarm, toward: 1 }], [.31, { ...peep, toward: 1, wink: 1 }], [.55, relief], [.82, relief]],
  twin: [[.04, alarm], [.13, relief], [.28, relief]],
  float: [[.15, { ...alarm, lookX: -.75 }], [.32, { ...alarm, lookX: .75 }],
    [.48, { ...alarm, lookX: -.75 }], [.82, { open: 1, smile: 1, gape: .7, lookY: .84 }], [1.45, relief]],
  friend: { kind: 10, scene: [[.13, { ...alarm, toward: 1 }], [.41, hide],
    [.78, { ...peep, toward: 1, wink: 1 }], [1.24, relief]] },
};
