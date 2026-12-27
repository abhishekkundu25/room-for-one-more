import { makeJar } from "../src/jar/index.ts";
import { makeGame } from "../src/rules/index.ts";
import { choose, star } from "../src/rules/players.ts";
import { makeJuice } from "../src/juice/index.ts";

let total = 0,
  wet = 0,
  large = 0,
  gold = 0,
  air = 0;
for (let day = 1; day <= 10; day++) {
  const game = makeGame(makeJar, { get: () => null, set() {} }, () => new Date(2026, 0, day));
  game.drop();
  game.start("today");
  let seed = day,
    last = -1000,
    merges = 0,
    splashes = 0;
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const use = star(game, "hold", random),
    juice = makeJuice(day);
  const state = game.state;
  for (let tick = 0; tick < 90000 && state.phase !== "over" && state.drops < 500; tick += 3) {
    use(0.05);
    if (!state.floats && state.phase === "ready" && tick - last >= 120) {
      game.aim(choose("careful", game, random));
      game.drop();
      last = tick;
    }
    game.step(0.05, (e) => {
      if (e.kind === "float" && !e.on) last = tick + 3;
      if (e.kind === "merge") {
        last = tick + 3;
        merges++;
        // Measure each merge in isolation, even when the live pool would already be full.
        juice.clear();
        juice.step(0, game.jar.jellies, !!state.floats);
        if (e.of >= 7) large++;
        else if (e.guest === 2) gold++;
      }
      juice.hear(e, game.jar.jellies);
      if (e.kind === "score" && juice.end) {
        splashes++;
        if (state.floats) air++;
      }
    });
  }
  total += merges;
  wet += splashes;
  console.log({ day, drops: state.drops, over: state.phase === "over", merges, splashes });
}
const chains = wet - gold - large;
console.log({ total, wet, large, gold, chains, air, percent: (100 * wet) / total });
