import { makeJar } from "../src/jar";
import { makeGame } from "../src/rules";
export { RADIUS, RING } from "../src/contract";
export { makeSound } from "../src/sound";

export function round() {
  const game = makeGame(makeJar, { get: () => null, set() {} }, () => new Date(2026, 0, 3));
  game.start("today");
  return game;
}
