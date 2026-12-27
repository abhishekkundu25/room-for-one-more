import { KINDS, type GameEvent, type MakeGame, type Mode, type State } from "../contract.ts";

export const makeGame: MakeGame = (makeJar, keep, now) => {
  const jar = makeJar(0);
  const state: { -readonly [K in keyof State]: State[K] } = {
    mode: "free", phase: "ready", holds: 0, next: 0, total: 0, best: Number(keep.get("best")) || 0,
    drops: 0, danger: 0, made: Array(KINDS).fill(0),
  };
  const events: GameEvent[] = [];
  let seed = 0, x = 0, wait = 0, chain = 0, largest = 0;

  function draw() {
    seed = (seed + 0x9e3779b9) >>> 0;
    let bits = Math.imul(seed ^ (seed >>> 16), 0x21f0aaad);
    bits = Math.imul(bits ^ (bits >>> 15), 0x735a2d97);
    const p = ((bits ^ (bits >>> 15)) >>> 0) / 4294967296;
    if (state.drops < 5) return p < .52 ? 1 : 2;
    return p < .24 ? 0 : p < .46 ? 1 : p < .66 ? 2 : p < .84 ? 3 : 4;
  }

  function ready() {
    state.phase = "ready";
    state.holds = state.next;
    state.next = draw();
    jar.hold(state.holds, x);
    events.push({ kind: "ready", holds: state.holds, next: state.next });
  }

  function start(mode: Mode) {
    jar.clear();
    events.length = 0;
    const date = now();
    seed = mode === "today" ? date.getFullYear() * 10000 + date.getMonth() * 100 + date.getDate() : Math.random() * 4294967296;
    x = wait = chain = largest = 0;
    state.mode = mode;
    state.drops = state.total = state.danger = 0;
    state.next = draw();
    ready();
  }

  start("free");
  return {
    jar, state, start,
    aim(at) {
      x = at;
      jar.aim(x);
    },
    drop() {
      if (state.phase !== "ready") return;
      state.phase = "falling";
      state.drops++;
      chain = 0;
      wait = .45;
      jar.drop();
      events.push({ kind: "drop", of: state.holds, x });
    },
    step(dt, heard) {
      for (const event of events) heard(event);
      events.length = 0;
      jar.step(dt, event => {
        heard(event);
        if (state.phase === "over") return;
        if (event.kind === "merge") {
          const { of, x, y, slot } = event;
          const gain = (3 ** of) * ++chain;
          state.total += gain;
          heard({ kind: "score", gain, total: state.total, chain, x, y, of });
          if (slot !== -1) {
            largest = Math.max(largest, of + 1);
            if (!(state.made as number[])[of + 1]++) heard({ kind: "found", of: of + 1, slot });
          }
        }
        if (event.kind === "out") {
          state.phase = "over";
          const isBest = state.total > state.best;
          state.best = Math.max(state.best, state.total);
          keep.set("best", String(state.best));
          heard({ kind: "over", total: state.total, best: state.best, isBest, largest, slot: event.slot });
        }
      });
      if (state.phase === "falling" && (wait -= dt) <= 1e-9) ready();
    },
  };
};
