import type { Character } from "../expression";

const pose = { open: .73, wink: .67, lookY: .42, toward: 1, lid: .24 };
const admire = { ...pose, smile: .62, warmth: .35, wink: .35 };
const offended = { open: 1, wide: .72, gape: .65, lid: -.75 };

export const velvet: Character = {
  rest: { open: .55, wide: 0, lookX: -.88, lookY: .26, lid: .21, wink: .47 },
  blink: .4, wait: 7.2,
  idle: [
    [.24, { ...pose, wink: .85, lid: .48 }], [.61, { ...pose, wink: .85, lid: .48 }],
    [.79, { open: .05, smile: -.53 }], [1.08, { ...pose, toward: -1, smile: -.53 }],
    [1.47, { ...pose, toward: -1, smile: -.53 }], [1.62, { ...admire, wink: -.62, open: .99 }],
    [2.04, { ...admire, wink: -.62, open: .99 }],
  ],
  drop: [[.12, { ...pose, lookX: -.62 }], [.52, { ...pose, smile: -.32, lookX: -.76 }]],
  squeeze: [[.19, offended], [.41, { ...offended, squint: 0 }], [.73, { ...pose, lookX: -.93, smile: -.88 }],
    [1.15, { open: .03, smile: -.8, lookY: .53 }]],
  drenched: [[.12, offended], [.35, { ...pose, toward: -1, smile: -.95 }],
    [.66, { ...pose, toward: 1, smile: -.87 }], [.98, { open: .02, lookY: .5, smile: -.61 }]],
  twin: [[.05, { open: .84, wink: .56 }], [.15, { open: .55, smile: .76, warmth: .55 }]],
  float: [[.22, admire], [.71, { ...pose, wink: -1, smile: .79 }], [1.13, { ...admire, lookX: -.75 }], [1.74, pose]],
  friend: { kind: 4, scene: [[.28, pose], [.77, { ...pose, open: .38 }], [1.24, { ...pose, open: .14 }],
    [1.76, { ...pose, toward: -.88, smile: -.35 }]] },
};
