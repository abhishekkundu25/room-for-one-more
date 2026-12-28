import type { Character } from "../expression";

const hello = { open: 1, toward: 1, wide: .35 };
const beam = { open: .12, smile: 1, warmth: .76, toward: .55 };
const friend = { ...hello, smile: 1, warmth: .49 };

export const sunny: Character = {
  rest: { open: 1, wide: .23, lookX: .47, lookY: 0, lid: 0, wink: 0 },
  blink: .18, wait: 6.2,
  idle: [[.22, hello], [.48, friend], [.83, { ...friend, gape: .67 }], [1.16, { ...friend, wink: .93 }], [1.42, friend], [1.76, friend]],
  drop: [[.11, { open: 1, wide: .75, gape: .42 }], [.37, { open: 1, smile: .93 }], [.59, beam]],
  squeeze: [[.08, { ...beam, lid: -.83 }], [.38, { open: .72, lid: -.91, smile: .94, squint: 0 }], [.84, beam]],
  drenched: [[.18, { ...friend, gape: .54 }], [.53, beam], [.86, { ...friend, wink: -1 }]],
  twin: [[.06, { ...friend, gape: .78 }], [.16, { ...beam, gape: .64 }]],
  float: [[.22, { ...friend, lookX: -.91 }], [.39, beam], [.66, { ...friend, lookX: .91 }],
    [.87, beam], [1.2, { ...friend, lookY: .92 }]],
  friend: { kind: 8, scene: [[.2, hello], [.52, friend], [.79, { ...friend, wink: -1 }], [1.13, beam], [1.6, friend]] },
};
