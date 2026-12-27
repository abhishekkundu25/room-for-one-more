import { RADIUS, type Game, type Picture } from "../contract";
import { LOOKS } from "../picture/kinds/looks";

const el = (id: string) => document.getElementById(id)!;
const wake = el("wake");
const still = matchMedia("(prefers-reduced-motion: reduce)");

// Code and styles, sound, portraits, ten graphics steps and the first frame.
let done = 0;
export function light(steps = 1) {
  done += steps;
  el("light").style.transform = `translateY(${Math.max(0, 100 - done * 100 / 14)}%)`;
}

export async function prepare(picture: Picture, kind: number) {
  const tint = LOOKS[kind].tint.map(c => Math.round(255 * c));
  el("light").style.color = `rgb(${tint.join(" ")})`;
  const strip = new Image();
  strip.src = "./jellies.webp";
  let ready = 0;
  await Promise.all([
    strip.decode().then(() => light()),
    picture.prepare?.(share => {
      light(10 * (share - ready));
      ready = share;
    }),
  ]);
}

export function reveal(game: Game, picture: Picture, canvas: HTMLCanvasElement, first: boolean) {
  light();
  const j = game.jar.jellies;
  const hand = j.id.findIndex((id, i) => !!id && !j.place[i]);
  if (!first || still.matches || hand === -1 || game.state.drops) {
    wake.remove();
    return;
  }

  // Carry the actual pixels of the first hand through the last part of the hop.
  const pip = el("pip"), r = RADIUS[j.kind[hand]];
  const target = picture.onScreen(j.x[hand], j.y[hand]);
  const dx = target.x - innerWidth / 2, dy = target.y - innerHeight / 2;
  const diameter = 2 * (picture.onScreen(r, 0).x - picture.onScreen(0, 0).x);
  const scale = diameter / pip.offsetWidth;
  const twin = document.createElement("canvas");
  twin.id = "twin";
  const density = canvas.width / innerWidth;
  twin.width = twin.height = Math.round(diameter * density);
  twin.getContext("2d")!.drawImage(canvas,
    target.x * density - twin.width / 2, target.y * density - twin.height / 2,
    twin.width, twin.height, 0, 0, twin.width, twin.height);
  pip.append(twin);
  el("slow").hidden = true;
  const duration = Math.max(560, 920 - performance.now());
  const at = (progress: number, x: number, y: number) =>
    `translate(${dx * progress}px,${dy * progress}px) scale(${x},${y})`;
  const timing: KeyframeAnimationOptions = { duration, fill: "both" };
  el("sleep").animate([{ opacity: 1, offset: .2 }, { opacity: 0, offset: .27 }, { opacity: 0 }], timing);
  el("eyes").animate([
    { opacity: 0, transform: "scaleY(.05)", offset: .21 },
    { opacity: 1, transform: "scaleY(1.15)", offset: .32 },
    { opacity: 1, transform: "none", offset: .39 }, { opacity: 1 },
  ], timing);
  el("glass").animate([{ opacity: 1, offset: .53 }, { opacity: 0, offset: .74 }, { opacity: 0 }], timing);
  twin.animate([{ opacity: 0 }, { opacity: 0, offset: .53 }, { opacity: 1, offset: .74 }], timing);
  el("pool").animate([{ opacity: 1, offset: .5 }, { opacity: 0, offset: .74 }, { opacity: 0 }], timing);
  el("dawn").animate([{ opacity: 1, offset: .76 }, { opacity: 0, offset: 1 }], timing);
  const hop = pip.animate([
    { transform: "none", offset: .4, easing: "ease-in" },
    { transform: "translateY(9%) scale(1.13,.82)", offset: .5, easing: "ease-in" },
    { transform: at(.34, .76, 1.14), offset: .6, easing: "ease-out" },
    { transform: at(1, scale, scale), offset: .8 },
    { transform: at(1, scale, scale), opacity: 1, offset: .93 },
    { transform: at(1, scale, scale), opacity: 0 },
  ], timing);
  const finish = () => {
    wake.remove();
    for (const event of ["pointerdown", "keydown", "resize"]) window.removeEventListener(event, finish, true);
  };
  wake.classList.add("ready");
  wake.style.pointerEvents = "none";
  for (const event of ["pointerdown", "keydown", "resize"]) window.addEventListener(event, finish, true);
  hop.onfinish = finish;
}
