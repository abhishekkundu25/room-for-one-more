import { KINDS, RADIUS, type Guest, type Picture, type State } from "../contract";
import { makeFaces, portrait } from "../faces";
import { makeJar } from "../jar";
import { family, mini } from "./mini";

const lines = [
  "Checks twice that the floor is still there.",
  "Still laughing about something from Tuesday.",
  "Saved you the seat with the best view.",
  "Chose this jar for the mirrors.",
  "Almost impressed. Almost.",
  "Practised saying hello. Forgot the second syllable.",
  "Five more minutes. Then five more pancakes.",
  "Keeps a window seat for the stars.",
  "You’re standing on my lawn.",
  "Waits for applause before entering an empty room.",
  "Knows the ending. Won’t spoil it.",
  "Borrowed your smile. It fits.",
  "Starts the applause. Just in case.",
];

const el = (id: string) => document.getElementById(id)!;
const quiet = () => {};

export function makeAlbum(shelf: HTMLDialogElement, state: State, picture: Picture, redraw: () => void, resume: () => void) {
  const grid = el("kinds"), page = el("portrait"), poke = el("poke");
  // A poke belongs to this jelly alone, even if the game is paused mid-throw.
  const jar = makeJar(1), j = jar.jellies, faces = makeFaces();
  let kind = 0, guest: Guest = 0, seconds = 0, since = Infinity;
  let x = 0, y = 0, radius = 0, finger = -1, pressed = false;

  function step(dt: number) {
    if (page.hidden) return;
    seconds += dt;
    since += dt;
    if (pressed && finger < 0 && since >= .08) {
      jar.poke?.(0, 0, 0);
      pressed = false;
    }
    jar.step(dt, quiet);
    portrait(faces.now[0], kind, guest, seconds, since);
    picture.portrait?.(dt, j, faces, x, y, radius);
  }
  function fit() {
    if (page.hidden) return;
    const box = poke.getBoundingClientRect();
    radius = box.width / 2;
    x = box.left + radius;
    y = box.top + radius;
    step(0);
  }
  function press(px: number, py: number) {
    const scale = RADIUS[kind] / radius;
    jar.poke?.(j.x[0] + (px - x) * scale, j.y[0] + (y - py) * scale, .72);
    pressed = true;
  }
  poke.onpointerdown = e => {
    if (e.button || finger >= 0) return;
    finger = e.pointerId;
    poke.setPointerCapture(finger);
    since = 0;
    press(e.clientX, e.clientY);
  };
  poke.onpointermove = e => {
    if (finger === e.pointerId) press(e.clientX, e.clientY);
  };
  poke.onlostpointercapture = e => {
    if (finger === e.pointerId) finger = -1;
  };
  poke.onclick = e => {
    if (e.detail) return;
    since = 0;
    press(x, y - radius * .4);
  };

  function show(showing: boolean) {
    page.hidden = !showing;
    grid.hidden = el("shelf-title").hidden = showing;
    shelf.setAttribute("aria-labelledby", showing ? "who" : "shelf-title");
    shelf.classList.toggle("showing", showing);
  }
  function meet(index: number, from: HTMLElement) {
    guest = index < KINDS ? 0 : index === KINDS ? 1 : 2;
    kind = guest ? 1 : index;
    seconds = 0;
    since = Infinity;
    finger = -1;
    pressed = false;
    jar.clear();
    jar.hold(kind, 0, guest);
    jar.drop();
    jar.step(2, quiet);
    el("who").textContent = family[index].name;
    el("about").textContent = lines[index];
    poke.setAttribute("aria-label", "Poke " + family[index].name);
    show(true);
    poke.focus({ preventScroll: true });
    fit();
    resume();
    el("back").onclick = () => {
      show(false);
      redraw();
      from.focus();
    };
  }
  function open() {
    show(false);
    grid.replaceChildren();
    for (const [i, look] of family.entries()) {
      const guest = i >= KINDS;
      if (guest && !((state.guestsSeen ?? 0) & (i - KINDS + 1))) continue;
      const known = guest || state.made[i] > 0;
      const box = document.createElement(known ? "button" : "div");
      const icon = document.createElement("i");
      mini(icon, i, known);
      box.append(icon);
      if (known) {
        icon.setAttribute("aria-hidden", "true");
        box.append(look.name);
        box.tabIndex = 0;
        box.onclick = () => meet(i, box);
      } else {
        icon.style.animationDelay = -i * .71 + "s";
      }
      grid.append(box);
    }
    shelf.showModal();
  }
  return {
    open, step, fit,
    get live() { return shelf.open && !page.hidden; },
  };
}
