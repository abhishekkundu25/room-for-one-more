import { LOOKS } from "../picture/kinds/looks.ts";
import type { GameEvent } from "../contract.ts";
import type { Save } from "./save.ts";

const steps = [
  ["chain", 2, "Make two merges with one drop"],
  ["kind", 5, `Make ${LOOKS[5].name}`],
  ["star", 1, "Fill the star"],
  ["float", 1, "Tap a star to float"],
  ["air", 2, "Make two merges in one float"],
  ["chain", 3, "Make three merges with one drop"],
  ["drops", 60, "Drop 60 jellies in one game"],
  ["kind", 7, `Make ${LOOKS[7].name}`],
  ["wild", 1, "Melt a wild jelly"],
  ["gold", 1, "Melt a gold jelly before it fades"],
  ["air", 4, "Make four merges in one float"],
  ["chain", 4, "Make four merges with one drop"],
  ["crowd", 16, "Lift 16 jellies with one star"],
  ["float", 2, "Use two stars in one game"],
  ["kind", 8, `Make ${LOOKS[8].name}`],
  ["rescue", 1, "Save a jelly on the rim with a star"],
  ["air", 5, "Make five merges in one float"],
  ["chain", 5, "Make five merges with one drop"],
  ["drops", 140, "Drop 140 jellies in one game"],
  ["kind", 9, `Make ${LOOKS[9].name}`],
  ["float", 3, "Use three stars in one game"],
  ["air", 8, "Make eight merges in one float"],
  ["chain", 7, "Make seven merges with one drop"],
  ["kind", 10, `Make ${LOOKS[10].name}`],
  ["burst", 1, "Let the largest one burst"],
] as const;

type Action = typeof steps[number][0];

export function feats(saved: Save | null) {
  let done = saved?.feats ?? 0;
  const records: NonNullable<Save["records"]> = saved?.records ?? { chain: 0, air: 0, next: "chain" };

  function mark(action: Action, value: number) {
    if (action === "chain" || action === "air") records[action] = Math.max(records[action], value);
    for (let i = 0; i < steps.length; i++) {
      if (steps[i][0] === action && value >= steps[i][1]) done |= 1 << i;
    }
  }

  // Older saves knew the shelf and the finished goals, but kept no personal records.
  if (saved && !saved.records) {
    mark("kind", saved.made.findLastIndex(n => n > 0));
    steps.forEach(([action, goal], i) => { if (done & (1 << i)) mark(action, goal); });
    if (saved.run) {
      const { drops, chain, star } = saved.run;
      mark("drops", drops);
      if (!star?.floats) mark("chain", chain);
      if (star) {
        if (star.uses || star.juice === 1) mark("star", 1);
        mark("float", star.uses);
        mark("air", star.merges);
      }
    }
  }

  function next() {
    const count = steps.filter((_, i) => done & (1 << i)).length;
    const step = steps.find((_, i) => !(done & (1 << i)));
    if (step) return { action: step[0], goal: step[1], text: step[2], done: count, of: steps.length };
    const action = records.next, goal = records[action] + 1;
    const text = action === "chain" ? `A chain of ${goal}` : `${goal} in one float`;
    return { action, goal, text, done: count, of: steps.length };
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
    records,
    get current() { return current; },
    step(dt: number, tell: (e: GameEvent) => void) {
      if (pause > 0) pause -= dt;
      if (waiting.length) announce(tell);
    },
    reach(action: Action, value: number, tell: (e: GameEvent) => void) {
      const { action: target, goal, text } = current;
      const before = done;
      mark(action, value);
      const hit = action === target && value >= goal;
      if (hit && current.done === steps.length) records.next = action === "chain" ? "air" : "chain";
      if (hit || done !== before) current = next();
      if (!hit) return;
      waiting.push({ kind: "feat", id: action + goal, text });
      announce(tell);
    },
  };
}
