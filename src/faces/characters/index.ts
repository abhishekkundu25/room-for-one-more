import { KINDS, type Portrait } from "../../contract";
import { clear, play, type Character } from "../expression";
import { pip } from "./pip";
import { fizz } from "./fizz";
import { sunny } from "./sunny";
import { velvet } from "./velvet";
import { minty } from "./minty";
import { blush } from "./blush";
import { honeycomb } from "./honeycomb";
import { blueMoon } from "./blue-moon";
import { sprout } from "./sprout";
import { jam } from "./jam";
import { cloudNine } from "./cloud-nine";
import { wild } from "./wild";
import { gold } from "./gold";

export const cast: readonly Character[] = [
  pip, fizz, sunny, velvet, minty, blush, honeycomb, blueMoon, sprout, jam, cloudNine, wild, gold,
];

export function role(kind: number, guest = 0) {
  return guest ? KINDS + guest - 1 : kind;
}

export const portrait: Portrait = (face, kind, guest, seconds, pokedFor = Infinity) => {
  const who = cast[role(kind, guest)];
  const time = seconds % who.wait;
  clear(face);
  const rest = who.rest;
  face.open = rest.open * Math.min(1, Math.abs(time - 3.6) / who.blink, seconds * 6);
  face.squint = 0;
  face.wide = rest.wide ?? 0;
  face.lookX = rest.lookX ?? 0;
  face.lookY = rest.lookY ?? 0;
  face.lid = rest.lid ?? 0;
  face.wink = rest.wink ?? 0;
  if (pokedFor < who.squeeze[who.squeeze.length - 1][0] + .25) {
    play(face, who.squeeze, pokedFor);
  } else if (pokedFor > time) {
    play(face, who.idle, time - .38);
  }
};
