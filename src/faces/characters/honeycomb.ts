import type { Character } from "../expression";

const doze = { open: .02, lookY: -.46 };
const yawn = { open: .03, lookY: .37, gape: 1, warmth: .39 };
const hungry = { open: .76, toward: 1, smile: .81, gape: .48 };

export const honeycomb: Character = {
  rest: { open: .17, wide: 0, lookX: 0, lookY: -.46, lid: 0, wink: -.29 },
  blink: .64, wait: 9.1,
  idle: [[.37, { open: .44, gape: .25 }], [.92, yawn], [1.48, yawn], [1.93, { ...doze, gape: .22 }], [2.34, doze]],
  drop: [[.09, doze], [.41, doze], [.53, { open: 1, wide: 1, gape: .67 }], [.83, { open: .34, gape: .36 }]],
  squeeze: [[.16, { ...doze, smile: -.8, gape: .36 }], [.57, doze], [1.21, doze]],
  drenched: [[.16, { ...hungry, lookY: .77 }], [.36, { ...hungry, gape: .88 }],
    [.51, { open: .12, smile: .74, gape: .03 }], [.69, hungry], [.91, { ...doze, smile: .94, warmth: .68 }]],
  twin: [[.06, { open: .33, smile: .62 }], [.18, { open: 0, smile: .86, warmth: .66 }]],
  float: [[.43, doze], [2.29, doze], [2.88, yawn], [3.49, { open: .48, lookY: .72 }]],
  friend: { kind: 0, scene: [[.42, hungry], [.84, hungry], [1.02, { ...hungry, gape: 0 }], [1.24, hungry], [1.62, doze]] },
};
