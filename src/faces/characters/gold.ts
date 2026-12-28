import type { Character } from "../expression";

const smug = { open: .58, smile: .8, wink: .55, warmth: .91, lookY: .24 };
const shine = { open: 1, wide: .58, smile: 1, warmth: 1 };
const worry = { open: .88, wide: .77, lid: -1, smile: -.81 };

export const gold: Character = {
  rest: { open: .62, wide: 0, lookX: -.38, lookY: .23, lid: 0, wink: .36 },
  blink: .21, wait: 6.3,
  idle: [[.22, smug], [.66, { ...smug, lookX: .83 }], [.83, shine], [1.18, { ...smug, lookX: -.83 }], [1.58, smug]],
  drop: [[.13, shine], [.38, smug], [.63, { ...smug, wink: -.55 }]],
  squeeze: [[.16, { ...worry, gape: .82 }], [.42, { ...smug, lid: .9, smile: -.75, squint: 0 }], [.91, smug]],
  drenched: [[.17, { ...worry, gape: .53 }], [.48, shine], [.93, smug]],
  twin: [[.05, smug], [.16, shine]],
  float: [[.23, shine], [.63, smug], [.91, { ...worry, lookX: -.86 }], [1.22, { ...worry, lookX: .86 }], [1.66, worry]],
};
