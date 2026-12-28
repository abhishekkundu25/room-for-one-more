import type { Character } from "../expression";

const hold = { open: .52, smile: .72, warmth: .36, lookY: .36 };
const ha = { open: .06, smile: 1, gape: .93, warmth: .76, lookY: -.12, squint: 0 };
const hee = { open: .7, smile: 1, gape: .26, warmth: .55, lookY: .29 };
const laugh = [[.1, ha], [.25, hee], [.38, ha], [.54, hee], [.69, ha], [.91, hold]] as const;

export const fizz: Character = {
  rest: { open: .88, wide: 0, lookX: 0, lookY: .24, lid: 0, wink: -.19 },
  blink: .13, wait: 5.8,
  idle: [[.23, hold], [.57, hold], [.69, ha], [.85, hee], [.98, ha], [1.11, hee], [1.28, ha], [1.52, hold]],
  drop: [[.09, { ...hee, open: 1, wide: .83, gape: .85 }], [.35, ha], [.49, hee], [.66, ha]],
  squeeze: laugh,
  drenched: laugh,
  twin: [[.04, hee], [.12, ha], [.22, hee]],
  float: [[.18, { ...hee, lookX: 1 }], [.36, { ...hee, lookX: 0, lookY: 1 }],
    [.54, { ...hee, lookX: -1 }], [.72, { ...hee, lookX: 0, lookY: -1 }], [.9, ha], [1.06, hee], [1.23, ha]],
};
