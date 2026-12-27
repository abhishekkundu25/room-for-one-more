import { makeJar } from "../src/jar";
import { makeGame } from "../src/rules";
export { RADIUS, RING } from "../src/contract";
export { makeJuice } from "../src/juice";
export { makeSound } from "../src/sound";

export function round() {
  const game = makeGame(makeJar, { get: () => null, set() {} }, () => new Date(2026, 0, 3));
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
