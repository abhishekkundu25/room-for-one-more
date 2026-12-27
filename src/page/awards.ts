import type { GameEvent, Picture } from "../contract";
import { LOOKS } from "../picture/kinds/looks";
import { mini } from "./mini";

const still = matchMedia("(prefers-reduced-motion: reduce)");
const score = document.getElementById("score")!;
const found = document.getElementById("found")!;
const gains = document.getElementById("gains")!;
const queue: number[] = [];

function announce() {
  const kind = queue[0];
  found.hidden = false;
  mini(found.querySelector("i")!, kind);
  found.querySelector("span")!.textContent = LOOKS[kind].name;
  const animation = found.animate([{ opacity: 0 }, { opacity: 1, offset: .12 }, { opacity: 1, offset: .8 }, { opacity: 0 }], 1000);
  animation.onfinish = () => {
    queue.shift();
    if (queue.length) announce();
    else found.hidden = true;
  };
}

export function discover(kind: number) {
  if (queue.push(kind) === 1) announce();
}

export function gain(event: Extract<GameEvent, {kind: "score"}>, picture: Picture) {
  const point = picture.onScreen(event.x, event.y);
  const target = score.getBoundingClientRect();
  const dx = target.left + target.width / 2 - point.x;
  const dy = target.top + target.height / 2 - point.y;
  const word = document.createElement("span");
  word.textContent = "+" + event.gain;
  word.style.left = point.x + "px";
  word.style.top = point.y + "px";
  word.style.fontSize = 21 + 4 * Math.min(4, event.chain - 1) + "px";
  gains.append(word);
  const animation = word.animate(still.matches ? [{ opacity: 1 }, { opacity: 0 }] : [
    { transform: "translateY(0)", opacity: 0 },
    { transform: "translateY(-12px)", opacity: 1, offset: .12 },
    { transform: "translateY(-36px)", opacity: 1, offset: .52, easing: "ease-in" },
    { transform: `translate(${dx}px,${dy}px) scale(.45)`, opacity: 0 },
  ], 830);
  animation.onfinish = () => word.remove();
}

export function clearAwards() {
  queue.length = 0;
  for (const animation of found.getAnimations()) animation.cancel();
  found.hidden = true;
  gains.replaceChildren();
}
