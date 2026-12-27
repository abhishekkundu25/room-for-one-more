import type { Character } from "../expression";

const pose = { open: .73, wink: .67, lookY: .42, toward: 1, lid: .24 };
const admire = { ...pose, smile: .62, warmth: .35, wink: .35 };
const offended = { open: 1, wide: .72, gape: .65, lid: -.75 };

export const velvet: Character = {
  blink: .4, wait: 7.2,
  idle: [[.27, pose], [.65, pose], [.99, { ...admire, open: .03 }],
    [1.36, { ...admire, wink: -.66 }], [1.94, { ...admire, wink: -.66 }]],
  drop: [[.12, { ...pose, lookX: -.62 }], [.52, { ...pose, smile: -.32, lookX: -.76 }]],
  squeeze: [[.19, offended], [.41, { ...offended, squint: 0 }], [.73, { ...pose, lookX: -.93, smile: -.88 }],
    [1.15, { open: .03, smile: -.8, lookY: .53 }]],
  twin: [[.05, { open: .84, wink: .56 }], [.15, { open: .55, smile: .76, warmth: .55 }]],
  float: [[.22, admire], [.71, { ...pose, wink: -1, smile: .79 }], [1.13, { ...admire, lookX: -.75 }], [1.74, pose]],
  friend: { kind: 4, scene: [[.28, pose], [.77, { ...pose, open: .38 }], [1.24, { ...pose, open: .14 }],
    [1.76, { ...pose, toward: -.88, smile: -.35 }]] },
};
