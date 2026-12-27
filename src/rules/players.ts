import { JAR, RADIUS, type Game, type Guest, type Jar } from "../contract.ts";

export const players = ["random", "careful", "centre", "edge", "alternate", "lowest", "rush", "still", "planner"] as const;
export type Player = typeof players[number];

function guest(jar: Jar): Guest {
  const j = jar.jellies;
  for (let i = 0; i < j.end; i++) if (j.id[i] && !j.place[i]) return (j.guest?.[i] ?? 0) as Guest;
  return 0;
}

export function choose(player: Player, game: Game, random: () => number, trial?: Jar): number {
  const { state, jar: { jellies: j } } = game;
  const r = RADIUS[state.holds], edge = .5 - r, wild = guest(game.jar) === 1;
  switch (player) {
    case "planner": {
      if (!trial) throw Error("A planner needs a second jar");
      return plan(game, trial);
    }
    case "random": case "rush": return edge * (2 * random() - 1);
    case "centre": case "still": return 0;
    case "edge": return -edge;
    case "alternate": return state.drops % 2 ? .32 : -.32;
  }
  let best = Infinity, aim = 0;
  // Sample where the falling circle first meets the surface. No access to future draws or trial drops.
  for (let p = 0; p <= 60; p++) {
    const x = edge * (p / 30 - 1);
    let y = r, hit = -1;
    for (let i = 0; i < j.end; i++) {
      if (!j.id[i] || !j.place[i] || j.place[i] === 3) continue;
      const h2 = (r + RADIUS[j.kind[i]]) ** 2 - (x - j.x[i]) ** 2;
      if (h2 <= 0) continue;
      const height = j.y[i] + Math.sqrt(h2);
      if (height > y) { y = height; hit = i; }
    }
    let cost = y;
    if (player === "careful") {
      cost += 1.4 * Math.abs(x - (.36 - .18 * state.holds));
      if (wild && hit >= 0 && j.kind[hit] < 10 && j.mate[hit] < 0) {
        cost = -j.kind[hit] + Math.abs(x - j.x[hit]);
      } else if (hit >= 0 && j.kind[hit] === state.holds && j.mate[hit] < 0) {
        cost -= 2.2 - Math.abs(x - j.x[hit]) * 5;
        for (let i = 0; i < j.end; i++) {
          if (j.id[i] && j.place[i] === 2 && j.kind[i] === state.holds + 1 &&
            Math.hypot(j.x[i] - x, j.y[i] - y + r) < 2.4 * RADIUS[j.kind[i]]) cost -= .45;
        }
      } else {
        cost += Math.max(0, y + r - JAR.rim) * 3;
        if (hit >= 0 && j.kind[hit] === state.next) cost += .24;
        if (hit >= 0 && j.kind[hit] < state.holds) cost += .15;
      }
    }
    if (cost < best) { best = cost; aim = x; }
  }
  return aim;
}

// Try the careful player’s aim and seven alternatives in a copy of the visible pile.
function plan(game: Game, trial: Jar) {
  const { holds, next } = game.state;
  let aim = choose("careful", game, Math.random);
  const pile = game.jar.save(), edge = .5 - RADIUS[holds];
  const j = trial.jellies, special = guest(game.jar);
  let best = Infinity;
  for (let p = -1; p <= 6; p++) {
    const x = p === -1 ? aim : edge * (p / 3 - 1);
    trial.load(pile);
    trial.hold(holds, x, special);
    trial.drop();
    let cost = p === -1 ? -.35 : 0;
    trial.step(.95, e => {
      if (e.kind === "out") cost += 100;
      if (e.kind === "melt") cost -= .7;
      if (e.kind === "merge" && e.guest === 1) cost -= e.of;
    });
    cost += trial.top + Math.max(0, trial.top - JAR.rim) * 3;
    for (let i = 0; i < j.end; i++) {
      if (!j.id[i] || j.place[i] !== 2) continue;
      const kind = j.kind[i];
      cost += .4 * Math.abs(j.x[i] - Math.max(-.35, .35 - .17 * kind));
      if (kind === next && j.mate[i] < 0) {
        let open = true;
        for (let b = 0; b < j.end; b++) {
          if (j.id[b] && j.y[b] > j.y[i] && Math.abs(j.x[b] - j.x[i]) < RADIUS[j.kind[b]] + RADIUS[next]) open = false;
        }
        if (open) cost -= .35;
      }
    }
    if (cost < best) { best = cost; aim = x; }
  }
  return aim;
}

export type Timing = "hold" | "instant" | "never";

// Try to pull the largest pair together. The hand gets a new target every .6 seconds.
export function star(game: Game, timing: Timing, random: () => number) {
  const { state, jar } = game, j = jar.jellies;
  let target = -1, age = 0, tx = 0, ty = 0;
  return (dt: number) => {
    if (state.hasStar && timing !== "never") {
      let edge = false;
      for (let i = 0; i < j.end; i++) {
        if (j.id[i] && j.place[i] === 2 && j.mate[i] < 0 && j.y[i] >= JAR.rim
          && .5 - Math.abs(j.x[i]) <= .5 * RADIUS[j.kind[i]]) edge = true;
      }
      if (timing === "instant" || edge || state.danger > .8) game.float?.();
    }
    if (!state.floats) { age = 0; target = -1; return; }
    if (!age) {
      let best = -1, from = -1;
      target = -1;
      for (let a = 0; a < j.end; a++) {
        if (!j.id[a] || !j.place[a] || j.mate[a] >= 0 || j.kind[a] <= best) continue;
        for (let b = a + 1; b < j.end; b++) {
          if (j.id[b] && j.place[b] && j.mate[b] < 0 && j.kind[a] === j.kind[b]) {
            best = j.kind[a];
            from = a;
            target = b;
            break;
          }
        }
      }
      if (from >= 0) {
        const aim = random() - .5;
        tx = j.x[target] + aim * (Math.abs(aim) > .4 ? .72 : .17);
        ty = j.y[target];
        jar.grab?.(j.x[from], j.y[from]);
      }
    }
    age += dt;
    if (target >= 0 && age <= .15 && j.id[target]) jar.drag?.(tx, ty);
    else if (target >= 0) { jar.letGo?.(); target = -1; }
    if (age >= .6 - 1e-9) age = 0;
  };
}
