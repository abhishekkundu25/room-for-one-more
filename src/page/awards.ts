import { JAR, RADIUS, type GameEvent, type Jellies, type Picture } from "../contract";
import { LOOKS } from "../picture/kinds/looks";
import { lettering } from "./name";
import { points } from "./points";
import { mini } from "./mini";

const still = matchMedia("(prefers-reduced-motion: reduce)");
const score = document.getElementById("score")!;
const found = document.getElementById("found")!;
const gains = document.getElementById("gains")!;
const done = document.getElementById("done")!;
const queue: number[] = [];
let waiting = "";

function announce() {
  const kind = queue[0];
  found.hidden = false;
  mini(found.querySelector("i")!, kind);
  found.querySelector("span")!.textContent = "New · " + LOOKS[kind].name;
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
  const dy = target.top + target.height / 2 - point.y;
  const word = document.createElement("span");
  word.textContent = "+" + points(event.gain);
  word.style.top = point.y + "px";
  word.style.fontSize = 21 + 4 * Math.min(4, event.chain - 1) + "px";
  gains.append(word);
  const edge = word.offsetWidth / 2 + 4;
  const x = Math.max(edge, Math.min(innerWidth - edge, point.x));
  word.style.left = x + "px";
  const dx = target.left + target.width / 2 - x;
  const animation = word.animate(still.matches ? [{ opacity: 1 }, { opacity: 0 }] : [
    { transform: "translateY(0)", opacity: 0 },
    { transform: "translateY(-12px)", opacity: 1, offset: .12 },
    { transform: "translateY(-36px)", opacity: 1, offset: .52, easing: "ease-in" },
    { transform: `translate(${dx}px,${dy}px) scale(.45)`, opacity: 0 },
  ], 830);
  animation.onfinish = () => word.remove();
}

export function complete(text: string) {
  for (const animation of done.getAnimations()) animation.cancel();
  if (innerWidth <= innerHeight && document.getElementById("praise")) {
    waiting = text;
    done.hidden = true;
    return;
  }
  done.hidden = false;
  done.textContent = text;
  const animation = done.animate([{ opacity: 0 }, { opacity: 1, offset: .08 }, { opacity: 1, offset: .86 }, { opacity: 0 }], 2300);
  animation.onfinish = () => { done.hidden = true; };
}

export function praise(event: Extract<GameEvent, {kind: "word"}>, picture: Picture, j: Jellies) {
  document.getElementById("praise")?.remove();
  const word = lettering(event.text, "praise");
  gains.append(word);
  const point = picture.onScreen(event.x, event.y);
  const space = picture.onScreen(-.58, 0).x;
  const beside = innerWidth > innerHeight && space > 100;
  const width = beside ? space - 32 : innerWidth - 32;
  word.style.fontSize = "40px";
  let size = Math.min(26 + 9 * event.size, 40 * width / word.offsetWidth);
  word.style.fontSize = size + "px";
  let x, y;
  if (beside) {
    x = event.x < 0 ? space - word.offsetWidth / 2 - 4 : innerWidth - space + word.offsetWidth / 2 + 4;
    y = Math.min(innerHeight - 62, Math.max(172, innerHeight * .42, point.y));
    if (event.x < 0 && !found.hidden) y = Math.max(y, innerHeight * .74);
  } else {
    if (!done.hidden) {
      const age = Number(done.getAnimations()[0]?.currentTime);
      if (age < 900) waiting = done.textContent!;
      done.hidden = true;
    }
    // Leave the merge itself and the jelly in the hand clear, even with a full jar.
    let top = event.y;
    for (let i = 0; i < j.end; i++) {
      if (j.id[i] && j.place[i]) top = Math.max(top, j.y[i] + RADIUS[j.kind[i]]);
    }
    y = picture.onScreen(0, top).y - size - 12;
    if (y < picture.onScreen(0, JAR.rim).y + size / 2) {
      const belowScore = done.parentElement!.getBoundingClientRect().bottom + 4;
      // The camera reserves the top 100 px. The hand comes back before the sky closes.
      size = Math.min(size, Math.max(26, 100 - belowScore));
      word.style.fontSize = size + "px";
      y = belowScore + size / 2;
    }
    const edge = word.offsetWidth / 2 + 14;
    x = Math.max(edge, Math.min(innerWidth - edge, point.x));
  }
  word.style.left = x + "px";
  word.style.top = y + "px";
  const animation = word.animate(still.matches ? [{ opacity: 1 }, { opacity: 1, offset: .8 }, { opacity: 0 }] : [
    { opacity: 0, transform: "scale(.75, .45)" },
    { opacity: 1, transform: "scale(.96, 1.1)", offset: .12 },
    { transform: "none", offset: .24 },
    { opacity: 1, transform: "none", offset: .74 },
    { opacity: 0, transform: "translateY(-.32em)" },
  ], 1350);
  animation.onfinish = () => {
    if (!word.isConnected) return;
    word.remove();
    if (waiting) complete(waiting);
    waiting = "";
  };
}

export function clearAwards() {
  waiting = "";
  for (const animation of done.getAnimations()) animation.cancel();
  done.hidden = true;
  queue.length = 0;
  for (const animation of found.getAnimations()) animation.cancel();
  found.hidden = true;
  gains.replaceChildren();
}
