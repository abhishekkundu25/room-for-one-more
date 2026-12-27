import { JAR, RADIUS, type GameEvent, type MakeJar } from "../src/contract.ts";
import { makeGame } from "../src/rules/index.ts";
import { flat } from "../src/rules/flat.ts";
import { choose, players, type Player } from "../src/rules/players.ts";
import { makeJar } from "../src/jar/index.ts";

function play(jar: MakeJar, player: Player, day: number) {
  const game = makeGame(jar, { get: () => null, set() {} }, () => new Date(2026, 0, day));
  game.start("today");
  let seed = Math.imul(day, 2654435761);
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const { state, jar: { jellies: j } } = game;
  let first = 0, tick = 0, last = -1000, warned = 0, warning = 0, out = 0, invalid = 0, half = 0, highest = 0, largest = 0;
  function hear(e: GameEvent) {
    if (e.kind === "merge") largest = Math.max(largest, e.of + 1);
    if (e.kind === "merge" && !first) first = state.drops;
    if (e.kind === "out" && !out) {
      out = tick;
      warning = warned;
      if (j.place[e.slot] !== 3 || Math.abs(j.x[e.slot]) < .5) invalid++;
      let area = 0;
      for (let i = 0; i < j.end; i++) if (j.id[i] && j.place[i]) area += Math.PI * RADIUS[j.kind[i]] ** 2;
      if (area < JAR.rim / 2) half++;
    }
    if (e.kind === "over" && !out) invalid++;
  }
  const interval = player === "rush" || player === "still" ? 27 : 72;
  while (state.phase !== "over" && state.drops <= 350 && tick < 40000) {
    if (state.phase === "ready" && tick - last >= interval) {
      if (player !== "still") game.aim(choose(player, game, random));
      game.drop();
      last = tick;
    }
    tick += 3;
    game.step(3 / 60, hear);
    warned = state.danger >= .1 ? warned + 3 : 0;
    highest = Math.max(highest, game.jar.top);
  }
  return { day, largest, drops: state.drops, score: state.total, early: +(first > 0 && first <= 6), warned: +(warning >= 120),
    invalid, half, unfinished: +(state.phase !== "over"), highest };
}

const [which = "soft", count = "100", only = "", start = "1"] = process.argv.slice(2);
for (const player of players) {
  if (only && !only.split(",").includes(player)) continue;
  const begin = performance.now();
  const rows = Array.from({ length: Number(count) }, (_, i) => play(which === "flat" ? flat : makeJar, player, Number(start) + i));
  const mean = (field: keyof typeof rows[number]) => +(rows.reduce((sum, r) => sum + r[field], 0) / rows.length).toFixed(2);
  console.log(which, player, count, mean("drops"), mean("score"), mean("early"), mean("warned"), mean("invalid"), mean("half"), mean("unfinished"), mean("largest"), Math.max(...rows.map(r=>r.largest)), Math.max(...rows.map(r=>r.highest)).toFixed(2), ((performance.now()-begin)/1000).toFixed(1));
}
