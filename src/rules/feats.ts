import type { GameEvent } from "../contract.ts";

const steps = [
  ["chain", 2, "Make two merges with one drop"],
  ["kind", 5, "Make the sixth kind"],
  ["star", 1, "Fill the star"],
  ["float", 1, "Tap a star to float"],
  ["air", 2, "Make two merges in one float"],
  ["chain", 3, "Make three merges with one drop"],
  ["drops", 60, "Drop 60 jellies in one game"],
  ["kind", 7, "Make the eighth kind"],
  ["wild", 1, "Melt a wild jelly"],
  ["gold", 1, "Melt a gold jelly before it fades"],
  ["air", 4, "Make four merges in one float"],
  ["chain", 4, "Make four merges with one drop"],
  ["crowd", 16, "Lift 16 jellies with one star"],
  ["float", 2, "Use two stars in one game"],
  ["kind", 8, "Make the ninth kind"],
  ["rescue", 1, "Save a jelly on the rim with a star"],
  ["air", 5, "Make five merges in one float"],
  ["chain", 5, "Make five merges with one drop"],
  ["drops", 140, "Drop 140 jellies in one game"],
  ["kind", 9, "Make the tenth kind"],
  ["float", 3, "Use three stars in one game"],
  ["air", 8, "Make eight merges in one float"],
  ["chain", 7, "Make seven merges with one drop"],
  ["kind", 10, "Make the largest jelly"],
] as const;

export function feats(done = 0) {
  let active = -1;
  function next() {
    active = steps.findIndex((_, i) => !(done & (1 << i)));
    if (active < 0) return null;
    const count = steps.filter((_, i) => done & (1 << i)).length;
    return { text: steps[active][2], done: count, of: steps.length };
  }
  let current = next();
  const waiting: Extract<GameEvent, { kind: "feat" }>[] = [];
  let pause = 0;

  function announce(tell: (e: GameEvent) => void) {
    if (pause > 0 || !waiting.length) return;
    pause = 2.5;
    tell(waiting.shift()!);
  }
  return {
    get bits() { return done; },
    get current() { return current; },
    step(dt: number, tell: (e: GameEvent) => void) {
      if (pause > 0) pause -= dt;
      if (waiting.length) announce(tell);
    },
    reach(action: typeof steps[number][0], value: number, tell: (e: GameEvent) => void) {
      if (active < 0) return;
      const [what, goal, text] = steps[active];
      if (what !== action || value < goal) return;
      done |= 1 << active;
      current = next();
      waiting.push({ kind: "feat", id: what + goal, text });
      announce(tell);
    },
  };
}
