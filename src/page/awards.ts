import { JAR, RADIUS, type GameEvent, type Jellies, type Picture, type State } from "../contract";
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
export let paying = false;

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

function count(merges: number) {
  document.getElementById("count")?.remove();
  const word = lettering("×" + merges, "count");
  word.style.setProperty("--rise", Math.min(merges - 1, 7) * 1.3 + "vmin");
  gains.append(word);
  if (!still.matches) word.animate([
    { transform: "scale(.8, .65)" },
    { transform: "scale(1.16, 1.25)", offset: .32 },
    { transform: "scale(1.06, .93)", offset: .65 },
    { transform: "none" },
  ], 350);
  return word;
}

export function payout(event: Extract<GameEvent, {kind: "float" | "burst"}>, state: State) {
  const burst = event.kind === "burst";
  if (!burst && event.on) {
    if (event.merges) count(event.merges);
    return;
  }
  const counter = document.getElementById("count");
  const from = counter?.getBoundingClientRect();
  counter?.remove();
  if (!event.gain) {
    score.textContent = points(state.total);
    return;
  }
  document.getElementById("sum")?.remove();
  for (const gain of gains.querySelectorAll(":scope > span")) gain.remove();
  const sum = lettering("+" + points(event.gain), "sum");
  paying = true;
  if (burst) {
    sum.classList.add("burst");
    for (const letter of sum.querySelectorAll("canvas")) {
      const drip = document.createElement("i");
      drip.style.animationDelay = letter.style.animationDelay;
      letter.replaceWith(drip);
      drip.append(letter);
    }
  }
  gains.append(sum);
  if (sum.offsetWidth > innerWidth * .8) {
    sum.style.fontSize = parseFloat(getComputedStyle(sum).fontSize) * innerWidth * .8 / sum.offsetWidth + "px";
  }
  const to = score.getBoundingClientRect(), origin = sum.getBoundingClientRect();
  const at = (box: DOMRect, size: number) => {
    const x = box.x + box.width / 2 - origin.x - origin.width / 2;
    const y = box.y + box.height / 2 - origin.y - origin.height / 2;
    return `translate(${x}px,${y}px) scale(${size})`;
  };
  const flight = sum.animate(still.matches ? [
    { opacity: 1 }, { opacity: 1, offset: .8 }, { opacity: 0 },
  ] : [
    { transform: from ? at(from, .35) : "scale(.35)", easing: "ease-out", opacity: burst ? 0 : 1 },
    { opacity: 1, offset: .08 },
    { transform: "scale(1.07, 1.16)", offset: .21 },
    { transform: "scale(1.05, .94)", offset: .30 },
    { transform: "none", offset: .41 },
    { transform: "none", offset: .59 },
    { transform: burst ? "translateY(.26em)" : "none", offset: .69, easing: "ease-in" },
    { transform: at(to, .25), opacity: 1, offset: .97 },
    { transform: at(to, .22), opacity: 0 },
  ], { delay: burst ? 190 : 0, duration: burst ? 1710 : 1350, fill: "both" });
  flight.onfinish = () => {
    if (!sum.isConnected) return;
    sum.remove();
    paying = false;
    score.textContent = points(state.total);
    if (!still.matches) score.animate([{ scale: "1.22 .83" }, { scale: ".96 1.1" }, { scale: "1" }], 320);
  };
}

export function gain(event: Extract<GameEvent, {kind: "score"}>, picture: Picture, floating: boolean) {
  if (!floating && !paying) score.textContent = points(event.total);
  const point = picture.onScreen(event.x, event.y);
  const target = (floating ? count(event.chain) : score).getBoundingClientRect();
  const dy = target.top + target.height / 2 - point.y;
  const word = document.createElement("span");
  const times = event.times ?? 1;
  word.textContent = "+" + points(event.base ?? event.gain);
  if (times > 1) {
    const multiple = document.createElement("b");
    multiple.textContent = " ×" + times;
    word.append(multiple);
  }
  word.style.top = point.y + "px";
  word.style.fontSize = 21 + (floating ? 1.5 : 4) * Math.min(4, event.chain - 1) + "px";
  gains.append(word);
  const edge = word.offsetWidth / 2 + 4;
  const x = Math.max(edge, Math.min(innerWidth - edge, point.x));
  word.style.left = x + "px";
  // A fast second match in the same spot takes over the first label.
  for (const previous of gains.querySelectorAll(":scope > span")) {
    if (previous === word) continue;
    const box = previous.getBoundingClientRect();
    if (box.right > x - edge && box.left < x + edge && box.bottom > point.y - word.offsetHeight && box.top < point.y + word.offsetHeight / 2) previous.remove();
  }
  const dx = target.left + target.width / 2 - x;
  const animation = word.animate(still.matches ? [{ opacity: 1 }, { opacity: 0 }] : [
    { transform: "translateY(0)", opacity: 0 },
    { transform: "translateY(-12px)", opacity: 1, offset: .12 },
    { transform: "translateY(-36px)", opacity: 1, offset: .52, easing: "ease-in" },
    { transform: `translate(${dx}px,${dy}px) scale(.45)`, opacity: 0 },
  ], floating ? 650 : 830);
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
  const sum = document.getElementById("sum");
  if (sum && !sum.querySelector("strong")) {
    const caption = document.createElement("strong");
    caption.textContent = event.text;
    sum.append(caption);
    return;
  }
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
  paying = false;
  waiting = "";
  for (const animation of done.getAnimations()) animation.cancel();
  done.hidden = true;
  queue.length = 0;
  for (const animation of found.getAnimations()) animation.cancel();
  found.hidden = true;
  gains.replaceChildren();
}
