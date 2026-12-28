import { makeJar } from "../src/jar";
import { makeGame } from "../src/rules";
export { RADIUS, RING } from "../src/contract";
export { makeJuice } from "../src/juice";
export { makeSound } from "../src/sound";

export function round(jar = makeJar) {
  const game = makeGame(jar, { get: () => null, set() {} }, () => new Date(2026, 0, 3));
  game.start("today");
  return game;
}

// Isolate one real landing and a finger press without waiting for a whole game.
export function specimen(kind) {
  const jar = makeJar(0);
  const slot = jar.hold(kind, 0);
  jar.drop();
  return {
    jar, state: {},
    step(frame, hear) {
      if (frame === 180) hear({ kind: "over", slot, isBest: false });
      if (frame === 240) jar.poke(jar.jellies.x[slot], jar.jellies.y[slot], 1);
      if (frame === 270) jar.poke(0, 0, 0);
      jar.step(1 / 60, hear);
    },
  };
}

// Seed just the largest jelly. The rules and real landings decide when it bursts.
export function ripening() {
  const game = round(seed => {
    const jar = makeJar(seed), clear = jar.clear;
    jar.clear = () => {
      clear();
      jar.hold(10, 0);
      jar.drop();
      jar.step(3, () => {});
    };
    return jar;
  });
  let next = 0;
  return {
    jar: game.jar, state: game.state,
    step(frame, hear) {
      const n = game.state.drops;
      if (n < 12 && frame >= next && game.state.phase === "ready" && game.jar.unrest < .05) {
        game.aim(n % 2 ? .35 : -.35);
        game.drop();
        next = frame + 90;
      }
      game.step(1 / 60, hear);
    },
  };
}
