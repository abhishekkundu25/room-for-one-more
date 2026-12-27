import { KINDS, type Portrait } from "../../contract";
import { clear, play, prepare, type Character } from "../expression";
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

const characters = [
  pip, fizz, sunny, velvet, minty, blush, honeycomb, blueMoon, sprout, jam, cloudNine, wild, gold,
];

export const cast: readonly Character[] = characters.map(c => ({
  ...c, idle: prepare(c.idle), drop: prepare(c.drop), squeeze: prepare(c.squeeze),
  twin: prepare(c.twin), float: prepare(c.float),
  friend: c.friend && { kind: c.friend.kind, scene: prepare(c.friend.scene) },
}));

export function role(kind: number, guest = 0) {
  return guest ? KINDS + guest - 1 : kind;
}

const album = { scene: cast[0].idle, time: 0, x: .78, y: .1 };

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
    album.scene = who.squeeze;
    album.time = pokedFor;
  } else if (pokedFor > time) {
    album.scene = who.idle;
    album.time = time - .38;
  } else return;
  play(face, album);
};
