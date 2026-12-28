import type { Character } from "../expression";

const shy = { open: .81, toward: 1, lid: -.59, warmth: .46 };
const hide = { open: .02, toward: -.69, lookY: -.51, warmth: 1, smile: .33 };
const peek = { ...shy, wink: .95, warmth: .91, smile: .59 };

export const blush: Character = {
  rest: { open: .64, wide: 0, lookX: -.34, lookY: -.74, lid: -.44, wink: 0 },
  blink: .27, wait: 7.7,
  idle: [[.21, shy], [.41, shy], [.58, hide], [1, hide], [1.21, peek], [1.61, peek], [1.84, hide]],
  drop: [[.11, hide], [.43, hide], [.57, { ...peek, lookY: -.54 }]],
  squeeze: [[.12, { ...shy, gape: .39 }], [.29, hide], [.87, hide], [1.14, peek]],
  drenched: [[.24, hide], [.56, peek], [.78, { ...peek, wink: .42 }], [.94, hide]],
  twin: [[.04, hide], [.13, { ...peek, wink: .42 }], [.22, { ...shy, smile: .86, warmth: 1 }]],
  float: [[.21, hide], [.56, peek], [.87, hide], [1.25, { ...peek, wink: -1 }], [1.68, shy]],
};
