import { JAR, RADIUS, type Game } from "../contract.ts";

export const players = ["random", "careful", "centre", "edge", "alternate", "lowest", "rush", "still"] as const;
export type Player = typeof players[number];

export function choose(player: Player, game: Game, random: () => number) {
  const { state, jar: { jellies: j } } = game;
  const r = RADIUS[state.holds], edge = .5 - r;
  switch (player) {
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
      if (hit >= 0 && j.kind[hit] === state.holds && j.mate[hit] < 0) {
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
