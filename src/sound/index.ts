import type { Sound } from "../contract";

export function makeSound(): Sound {
  return {
    wake() {},
    hear() {},
    step() {},
    mute() {},
    music() {},
  };
}
