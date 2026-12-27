import { JAR, KINDS, RADIUS, type GameEvent, type Jar, type JarEvent, type MakeGame, type Mode, type State } from "../contract.ts";
import { read, type Save } from "./save.ts";

function danger(jar: Jar) {
  const j = jar.jellies;
  let near = (jar.top / JAR.rim - .78) / .36;
  for (let i = 0; i < j.end; i++) {
    if (!j.id[i] || j.place[i] !== 2) continue;
    const radius = RADIUS[j.kind[i]], gap = .5 - Math.abs(j.x[i]);
    if (gap < radius && j.y[i] >= JAR.rim) near = Math.max(near, 1 - .25 * gap / radius);
  }
  return Math.max(0, Math.min(1, near));
}

export const makeGame: MakeGame = (makeJar, keep, now) => {
  const jar = makeJar(0);
  const saved = read(keep);
  const made: number[] = saved?.made ?? Array(KINDS).fill(0);
  const state: { -readonly [K in keyof State]-?: State[K] } = {
    mode: saved?.mode ?? "free", phase: "ready", holds: 0, next: 0, total: 0, best: saved?.best ?? 0,
    drops: 0, danger: 0, made, juice: 0, hasStar: false, floats: 0, pace: 1, feat: null,
  };
  const events: GameEvent[] = [];
  let seed = 0, x = 0, wait = 0, chain = 0, largest = 0;
  let out = -1, falling = 0, quiet = 0, level = 0, settle = 0;
  let uses = 0, merges = 0, safe = 0;
  let secret = 0, cx = 0, cy = 0;
  let heard: (event: GameEvent) => void;

  function save() {
    const { mode, best, total, drops, holds, next } = state;
    const run = out < 0 ? {
      holds, next, drops, total, seed, x, wait, chain, largest, jar: jar.save(),
      star: { juice: state.juice, floats: state.floats, uses, merges, safe },
      secret: secret > 0 ? { cx, cy, left: secret } : undefined,
    } : null;
    const record: Save = { version: 1, mode, best, made, run };
    try {
      keep.set("game", JSON.stringify(record));
    } catch {
      // A full store must not stop play.
    }
  }

  function draw() {
    seed = (seed + 0x9e3779b9) >>> 0;
    let bits = Math.imul(seed ^ (seed >>> 16), 0x21f0aaad);
    bits = Math.imul(bits ^ (bits >>> 15), 0x735a2d97);
    const p = ((bits ^ (bits >>> 15)) >>> 0) / 4294967296;
    // Two kinds through drop six give the opening lesson a chance even with a wandering hand.
    if (state.drops < 5) return p < .52 ? 1 : 2;
    const late = Math.min(1, Math.max(0, (state.drops - 78) / 56));
    if (p < .24 - .14 * late) return 0;
    if (p < .46 - .25 * late) return 1;
    if (p < .66 - .31 * late) return 2;
    return p < .84 - .22 * late ? 3 : 4;
  }

  function ready() {
    state.phase = "ready";
    jar.hold(state.holds, x);
    events.push({ kind: "ready", holds: state.holds, next: state.next });
  }

  function start(mode: Mode) {
    jar.clear();
    events.length = 0;
    const date = now();
    seed = mode === "today" ? Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000 : Math.random() * 4294967296;
    x = wait = chain = largest = falling = quiet = level = settle = secret = 0;
    out = -1;
    uses = merges = safe = state.floats = state.juice = 0;
    state.hasStar = false;
    state.mode = mode;
    state.drops = state.total = state.danger = 0;
    state.holds = draw();
    state.next = draw();
    ready();
    save();
  }

  function resume(run: NonNullable<Save["run"]>) {
    jar.load(run.jar);
    ({ seed, x, wait, chain, largest } = run);
    if (run.star) {
      ({ uses, merges, safe } = run.star);
      state.juice = run.star.juice;
      state.hasStar = state.juice === 1;
      state.floats = run.star.floats;
      if (state.floats) events.push({ kind: "float", on: true, seconds: state.floats, merges });
    }
    if (run.secret) {
      ({ cx, cy, left: secret } = run.secret);
      jar.pull(cx, cy, 1, 2);
      settle = secret;
    }
    state.drops = run.drops;
    state.total = run.total;
    state.holds = run.holds;
    state.next = run.next;
    if (wait > 0) state.phase = "falling";
    else ready();
  }

  function listen(event: JarEvent) {
    heard(event);
    if (event.kind === "out" && out < 0) {
      out = event.slot;
      state.phase = "falling";
      quiet = 0;
      save();
    }
    if (event.kind === "melt" || event.kind === "land") quiet = 0;
    if (event.kind !== "merge") return;
    const { of, slot, x, y } = event;
    let gain = 3 ** of * ++chain;
    if (state.floats) {
      gain += 100 * ++merges;
    } else if (!state.hasStar && out < 0 && !safe) {
      state.juice = Math.min(1, state.juice + (3 + of + Math.min(4, chain)) / (120 + uses * 150));
      heard({ kind: "juice", level: state.juice });
      if (state.juice === 1) {
        state.hasStar = true;
        heard({ kind: "star" });
      }
    }
    state.total += gain;
    heard({ kind: "score", gain, total: state.total, chain, x, y, of });
    if (slot >= 0) {
      largest = Math.max(largest, of + 1);
      if (++made[of + 1] === 1) heard({ kind: "found", of: of + 1, slot });
    } else {
      cx = x;
      cy = y;
      secret = 1;
      jar.pull(x, y, 1, 2);
      heard({ kind: "secret", x, y, progress: 0 });
    }
    quiet = 0;
    settle = 1;
  }

  function float() {
    if (!state.hasStar || out >= 0 || state.floats) return;
    const j = jar.jellies;
    let count = 0;
    for (let i = 0; i < j.end; i++) if (j.id[i] && j.place[i]) count++;
    state.floats = Math.min(9, 6 + Math.max(0, count - 8) * .25);
    state.hasStar = false;
    state.juice = state.danger = merges = chain = 0;
    uses++;
    jar.float?.(true);
    events.push({ kind: "juice", level: 0 }, { kind: "float", on: true, seconds: state.floats, merges });
    save();
  }

  function advance(dt: number) {
    if (state.phase === "over") {
      jar.step(dt, heard);
      return;
    }
    const before = state.total;
    if (secret > 0) {
      secret = Math.max(0, secret - dt);
      if (!secret) jar.pull(cx, cy, 0, 0);
      heard({ kind: "secret", x: cx, y: cy, progress: 1 - secret });
    }
    jar.step(dt, listen);
    // A single deformed frame should not start a warning.
    safe = Math.max(0, safe - dt);
    if (state.floats && (state.floats -= dt) <= 1e-9) {
      state.floats = 0;
      jar.letGo?.();
      jar.float?.(false);
      safe = 2;
      settle = 2;
      save();
      heard({ kind: "float", on: false, seconds: 0, merges });
    }
    const target = state.floats || safe ? 0 : danger(jar);
    state.danger = out < 0 ? Math.max(state.danger - dt, Math.min(state.danger + 2 * dt, target)) : 1;
    const tenth = Math.floor(state.danger * 10);
    if (tenth !== level) {
      level = tenth;
      heard({ kind: "danger", level: level / 10 });
    }
    if (out >= 0) {
      // Give the last landing time to start a melt. Each link buys the next the same time.
      quiet += dt;
      falling += dt;
      const j = jar.jellies;
      if (falling < 2.5 && j.id[out] && j.y[out] > RADIUS[j.kind[out]] * 1.08) return;
      if (quiet < .7 || secret > 0) return;
      for (let i = 0; i < j.end; i++) if (j.id[i] && j.mate[i] >= 0) return;
      const { total } = state, isBest = total > state.best;
      state.phase = "over";
      state.best = Math.max(state.best, total);
      save();
      heard({ kind: "over", total, best: state.best, isBest, largest, slot: out });
      return;
    }
    let changed = before !== state.total;
    if (wait > 0 && (wait -= dt) <= 1e-9) {
      wait = 0;
      state.holds = state.next;
      state.next = draw();
      ready();
      changed = true;
    }
    if (settle > 0 && (settle -= dt) <= 0) changed = true;
    if (changed) save();
  }

  if (saved?.run) {
    try { resume(saved.run); }
    catch { start(state.mode); }
  } else start(state.mode);

  return {
    jar, state, start, float,
    aim(at) {
      if (out >= 0 || !Number.isFinite(at)) return;
      x = Math.max(-.5, Math.min(.5, at));
      jar.aim(x);
    },
    drop() {
      if (state.floats || state.phase !== "ready") return;
      state.phase = "falling";
      state.drops++;
      made[state.holds]++;
      largest = Math.max(largest, state.holds);
      chain = 0;
      wait = .45;
      settle = 1.5;
      jar.drop();
      const edge = .5 - RADIUS[state.holds];
      events.push({ kind: "drop", of: state.holds, x: Math.max(-edge, Math.min(edge, x)) });
      save();
    },
    step(dt, hear) {
      heard = hear;
      for (const event of events) heard(event);
      events.length = 0;
      while (dt > 1e-10) {
        const part = Math.min(dt, .05, state.floats || Infinity, wait > 0 && out < 0 ? wait : Infinity);
        advance(part);
        dt -= part;
      }
      for (const event of events) heard(event);
      events.length = 0;
    },
  };
};
