import type { GameEvent } from "../contract.ts";

const steps = [
  ["chain", 2, "Make two merges with one drop"],
  ["kind", 5, "Make the sixth kind"],
  ["star", 1, "Fill the star"],
  ["float", 1, "Tap a star to float"],
  ["air", 2, "Make two merges in one float"],
  ["chain", 3, "Make three merges with one drop"],
  ["drops", 60, "Keep 60 drops in play"],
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
  ["drops", 140, "Keep 140 drops in play"],
  ["kind", 9, "Make the tenth kind"],
  ["float", 3, "Use three stars in one game"],
  ["air", 8, "Make eight merges in one float"],
  ["chain", 7, "Make seven merges with one drop"],
  ["kind", 10, "Make the largest jelly"],
] as const;

export function feats(done = 0) {
  function next() {
    let count = 0, text = "";
    for (let i = 0; i < steps.length; i++) {
      if (done & (1 << i)) count++;
      else if (!text) text = steps[i][2];
    }
    return text ? { text, done: count, of: steps.length } : null;
  }
  let current = next();
  return {
    get bits() { return done; },
    get current() { return current; },
    reach(action: typeof steps[number][0], value: number, tell: (e: GameEvent) => void) {
      const shown = current?.text;
      for (let i = 0; i < steps.length; i++) {
        const [what, goal, text] = steps[i];
        if (done & (1 << i) || what !== action || value < goal) continue;
        done |= 1 << i;
        current = next();
        if (text === shown) tell({ kind: "feat", id: what + goal, text });
      }
    },
  };
}
