import "./page/page.css";
import { JAR, RADIUS, STAR_BONUS, type GameEvent, type Keep, type Mode } from "./contract";
import { makeJuice } from "./juice";
import { makeJar } from "./jar";
import { makeGame } from "./rules";
import { makeFaces } from "./faces";
import { makePicture } from "./picture";
import { LOOKS } from "./picture/kinds/looks";
import { makeSound } from "./sound";
import { engrave, lettering } from "./page/name";
import { threePairs } from "./page/star";
import { hand } from "./page/hand";
import { clearAwards, complete, discover, gain, paying, payout, praise } from "./page/awards";
import { photo } from "./page/photo";
import { pour, POUR_TIME } from "./page/pour";
import { points } from "./page/points";
import { focusRing } from "./page/focus";
import { light, prepare, reveal } from "./page/wake";
import { makeAlbum } from "./page/album";
import { mini } from "./page/mini";

light();
const keep: Keep = {
  get(key) { try { return localStorage.getItem("room." + key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem("room." + key, value); } catch { /* Private storage can be full. */ } },
};
// WebKit skips buttons with an implicit tab index when full keyboard access is off.
for (const button of document.querySelectorAll("button")) button.tabIndex = 0;

window.addEventListener("pointerdown", () => document.body.classList.add("pointer"), true);
window.addEventListener("keydown", () => document.body.classList.remove("pointer"), true);

const el = (id: string) => document.getElementById(id)!;
let title = lettering("", "name");
document.body.append(title);
const canvas = el("jar") as HTMLCanvasElement;
const drawer = el("drawer") as HTMLDialogElement, shelf = el("shelf") as HTMLDialogElement;
const hint = document.createElement("span");
hint.id = "squeeze";
hint.textContent = "Press the jelly to squeeze it.";
const ladder = document.createElement("span");
ladder.id = "ladder";
ladder.setAttribute("role", "group");
ladder.setAttribute("aria-label", "Kinds from smallest to largest");
const task = document.createElement("span");
task.id = "task";

const game = makeGame(makeJar, keep, () => new Date());
const juice = makeJuice(0);
const picture = makePicture(canvas), faces = makeFaces();
picture.resize(innerWidth, innerHeight, devicePixelRatio);
const prepared = prepare(picture, game.state.holds);
// Opening the sound blocks for a moment. The graphics driver compiles meanwhile.
const sound = makeSound(juice);
light();
await prepared;
const focus = focusRing(el("aim"), canvas, game, picture);
const paused = () => drawer.open || shelf.open;
const controls = hand(canvas, game, picture, () => start(game.state.mode), toggleSound, paused);

const star = el("star"), lesson = el("lesson");
el("bonus").textContent = "×" + STAR_BONUS;
let ripeLesson = "";
let taughtDirect = keep.get("direct") === "1";
let learning = keep.get("floated") !== "1";
let seen = Number(keep.get("stars") ?? (learning ? 0 : 1));
function note(text: string, temporary = false) {
  for (const animation of lesson.getAnimations()) animation.cancel();
  lesson.classList.toggle("bonus", temporary);
  lesson.hidden = !text;
  lesson.textContent = text;
  if (temporary) {
    const fade = lesson.animate([{ opacity: 1, offset: .9 }, { opacity: 0 }], 4800);
    fade.onfinish = () => { lesson.hidden = true; };
  }
}
function offerStar(ready: boolean, earned = false) {
  star.hidden = !ready;
  note("");
  if (!ready) return;
  const second = earned && seen === 1;
  if (!seen || second) keep.set("stars", String(++seen));
  if (second) note("While the star waits, points count double", true);
}
function invite() {
  if (star.hidden || !learning || seen !== 1 || lesson.classList.contains("bonus") && !lesson.hidden) return;
  const enough = threePairs(game.jar.jellies);
  if (enough && lesson.hidden) note("Tap the star: everything floats");
  if (!enough && !lesson.hidden) note("");
}
star.onpointerdown = e => {
  if (e.button !== 0) return;
  e.preventDefault();
  controls.float();
};
star.onclick = controls.float;

let muted = keep.get("mute") === "1", music = keep.get("music") !== "0";
function audio() {
  sound.mute(muted);
  sound.music(music);
  el("sound").setAttribute("aria-pressed", String(!muted));
  el("music").setAttribute("aria-pressed", String(music));
}
function toggleSound() {
  muted = !muted;
  keep.set("mute", muted ? "1" : "0");
  audio();
}
el("sound").onclick = toggleSound;
el("music").onclick = () => {
  music = !music;
  keep.set("music", music ? "1" : "0");
  audio();
};
audio();
for (const event of ["pointerdown", "pointerup", "touchend", "keydown"]) {
  window.addEventListener(event, () => sound.wake(), { capture: true, passive: true });
}

const canTick = matchMedia("(pointer: coarse)").matches && typeof navigator.vibrate === "function";
let touched = false;
window.addEventListener("touchend", () => { touched = true; }, { once: true, passive: true });
let ticks = canTick && keep.get("ticks") !== "0";
if (canTick) {
  const button = document.createElement("button");
  button.className = "toggle";
  button.textContent = "Vibration";
  button.tabIndex = 0;
  button.setAttribute("aria-pressed", String(ticks));
  button.onclick = () => {
    ticks = !ticks;
    button.setAttribute("aria-pressed", String(ticks));
    keep.set("ticks", ticks ? "1" : "0");
  };
  el("music").after(button);
}

function changeMode(mode: Mode) {
  if (mode === game.state.mode) return;
  if (game.state.drops < 2 || game.state.phase === "over") return start(mode);
  const today = mode === "today";
  el("options").hidden = true;
  el("switch").hidden = false;
  el("question").textContent = today ? "Start today’s jar? This one is lost." : "Start a free game? This jar is lost.";
  el("change").textContent = today ? "Start Today" : "Start Free";
  el("change").onclick = () => start(mode);
  el("keep").focus();
}
// The game stands still under a panel, and the page may not come back from it.
function stop() {
  controls.cancel();
  game.save?.();
  sound.rest?.(true);
}
el("settings").onclick = () => {
  stop();
  const today = game.state.mode === "today";
  el("options").hidden = false;
  el("switch").hidden = true;
  el("today").setAttribute("aria-pressed", String(today));
  el("free").setAttribute("aria-pressed", String(!today));
  el("explain").textContent = today ? "The same order for everyone today." : "A fresh mix every game.";
  drawer.showModal();
};
el("keep").onclick = () => drawer.close();
el("today").onclick = () => changeMode("today");
el("free").onclick = () => changeMode("free");
el("new").onclick = () => start(game.state.mode);
el("again").onclick = () => start(game.state.mode, POUR_TIME);
let album: ReturnType<typeof makeAlbum> | undefined;
el("collection").onclick = () => {
  stop();
  album ??= makeAlbum(shelf, game.state, picture, () => picture.draw(0, game, faces, juice), resume);
  album.open();
};
for (const panel of [drawer, shelf]) {
  panel.onclick = e => {
    if (e.target !== panel) return;
    const box = panel.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) panel.close();
  };
}

el("share").hidden = !navigator.canShare?.({ files: [new File([], "jar.png", { type: "image/png" })] });
for (const id of ["save", "share"]) {
  el(id).onclick = async () => {
    try {
      // Copy in the same turn as the draw. WebGL may discard the pixels immediately after.
      picture.draw(0, game, faces, juice);
      await photo(canvas, game, picture, id === "share");
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) el(id).textContent = "Try again";
    }
  };
}

const next = document.querySelector<HTMLElement>("#next i")!;
function sizePreview() {
  const diameter = picture.onScreen(RADIUS[4], 0).x - picture.onScreen(-RADIUS[4], 0).x;
  document.body.style.setProperty("--diameter", diameter + "px");
}
function preview(kind: number) {
  mini(next, kind);
  next.style.scale = String(RADIUS[kind] / RADIUS[4]);
}
let leaving: ReturnType<typeof pour>;
let placeTitle = false, previousBest = 0;
function show() {
  previousBest = game.state.best;
  offerStar(!!game.state.hasStar);
  el("next").classList.toggle("away", !!game.state.floats);
  if (!game.state.drops && !title.querySelector("canvas")) {
    // Only a fresh jar shows the name.
    const name = lettering(document.title, "name");
    title.replaceWith(name);
    title = name;
  }
  title.hidden = game.state.drops > 0;
  placeTitle = !title.hidden;
  title.classList.remove("melt");
  el("end").hidden = true;
  el("goal").hidden = game.state.total > 0 || keep.get("learned") === "1";
  el("score").hidden = !game.state.total;
  el("best").parentElement!.hidden = !game.state.best;
  el("score").textContent = points(game.state.total);
  el("best").textContent = points(game.state.best);
  preview(game.state.next);
}
function start(mode: Mode, delay = 0) {
  drawer.close();
  controls.reset(delay);
  clearAwards();
  juice.clear();
  leaving = game.state.phase === "over" && !matchMedia("(prefers-reduced-motion: reduce)").matches
    ? pour(game, faces) : undefined;
  game.start(mode);
  show();
  canvas.focus();
}
// The camera shifts after a spill, so the centre of the glass can move either way.
function placeResult() {
  const end = el("end");
  const left = picture.onScreen(-.54, 0).x;
  const right = innerWidth - picture.onScreen(.54, 0).x;
  const useRight = left < 245 && right > left;
  end.classList.toggle("right", useRight);
  end.style.setProperty("--room", Math.floor(useRight ? right : left) + "px");
}

function hear(event: GameEvent) {
  picture.hear(event);
  sound.hear(event, game.jar.jellies);
  faces.hear(event);
  juice.hear(event, game.jar.jellies);
  if (event.kind === "ripe" && event.lesson) {
    ripeLesson = event.lesson;
    note(ripeLesson, true);
  }
  if (event.kind === "brim") controls.hold(true);
  if (event.kind === "burst") {
    if (ripeLesson && lesson.textContent === ripeLesson) note("");
    controls.hold(false);
    payout(event, game.state);
  }
  if (event.kind === "word") praise(event, picture, game.jar.jellies);
  if (event.kind === "feat") complete(event.text);
  if (event.kind === "star") offerStar(true, true);
  if (event.kind === "out" || event.kind === "float") offerStar(false);
  if (event.kind === "float") {
    el("next").classList.toggle("away", event.on);
    payout(event, game.state);
    if (event.on && learning) note("Throw two alike together");
    if (!event.on) controls.land();
  }
  if (event.kind === "melt" && learning && controls.hit(event.a, event.b)) {
    note("");
    keep.set("floated", "1");
    learning = false;
  }
  if (event.kind === "drop" && game.state.drops === 1) title.classList.add("melt");
  if (event.kind === "ready") {
    preview(event.next);
    if (event.lesson) note(event.lesson, true);
    controls.ready();
  }
  if (event.kind === "found") discover(event.of);
  if (event.kind === "score") {
    if (ticks && touched) navigator.vibrate(8 + 2 * event.of);
    el("score").hidden = false;
    gain(event, picture, !!game.state.floats);
    if (!taughtDirect && event.times === 3 && !game.state.floats) {
      note("Straight onto its match: ×3", true);
      taughtDirect = true;
      keep.set("direct", "1");
    }
    if (!el("goal").hidden) {
      el("goal").hidden = true;
      keep.set("learned", "1");
    }
  }
  if (event.kind === "over") {
    controls.cancel();
    clearAwards();
    placeResult();
    el("end").hidden = false;
    el("goal").hidden = true;
    el("best").textContent = points(event.best);
    el("score").textContent = el("total").textContent = points(event.total);
    el("record").textContent = !previousBest ? "Largest · " + LOOKS[event.largest].name : event.isBest ? "New best" : event.best === event.total ? "Best matched"
      : event.total >= .6 * event.best ? `${points(event.best - event.total)} to match your best` : "";
    const feat = game.state.feat;
    if (feat) {
      task.textContent = "Next · " + feat.text;
      el("record").append(task);
    }
    ladder.replaceChildren(...LOOKS.map(({ name }, i) => {
      const icon = document.createElement("i");
      mini(icon, i, game.state.made[i] > 0);
      if (i === event.largest) {
        icon.classList.add("largest");
        icon.setAttribute("aria-label", name + ", largest this game");
      }
      return icon;
    }));
    el("record").append(ladder, hint);
    hint.hidden = !game.jar.poke || keep.get("squeezed") === "1";
    if (!hint.hidden) keep.set("squeezed", "1");
    el("again").focus();
  }
}

let last = 0, frame = 0, stirred = false;
// Whatever the player does shows in the very next frame.
const wake = () => { stirred = true; };
for (const event of ["pointerdown", "pointermove", "pointerup", "pointercancel", "keydown", "keyup"]) {
  window.addEventListener(event, wake, { capture: true, passive: true });
}
// Under a panel nothing moves, except for a portrait.
function resume() {
  if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
}
for (const panel of [drawer, shelf]) {
  panel.addEventListener("close", () => {
    sound.rest?.(false);
    resume();
  });
}

function draw(time: number) {
  frame = 0;
  if (paused() && !album?.live) {
    last = 0;
    return;
  }
  frame = requestAnimationFrame(draw);
  // Breath and dust stay soft at 30 pictures a second, and at 15 once the game has ended.
  // The gaps are a little shorter than that, to hit every second refresh at 60 and at any other rhythm.
  const gap = shelf.open || game.state.phase !== "over" ? 26 : 60;
  if (picture.calm && !stirred && !controls.holding && !paying && time - last < gap) return;
  stirred = false;
  const dt = last ? Math.min((time - last) / 1000, picture.calm ? .07 : .05) : 0;
  last = time;
  if (!paused()) {
    controls.step(dt);
    const holding = controls.holding;
    game.step(dt, hear);
    // A star pressed during the breath can start a float just after the burst.
    if (holding && !controls.holding) controls.ready();
    next.classList.toggle("queued", controls.queued);
    invite();
    faces.step(dt, game.jar.jellies, game.state.danger);
    juice.step(dt * (game.state.pace ?? 1), game.jar.jellies, !!game.state.floats);
    sound.step(dt, game);
    if (leaving && !leaving.step(dt)) leaving = undefined;
    picture.draw(dt, leaving?.scene ?? game, leaving?.eyes ?? faces, juice, controls.hover);
    focus();
    if (placeTitle) {
      // Only after the draw has the camera come back from the previous spill.
      sizePreview();
      const ceiling = picture.onScreen(0, JAR.rim + .17 + RADIUS[2]).y;
      title.style.setProperty("--ceiling", ceiling + "px");
      title.classList.toggle("stacked", ceiling - el("next").getBoundingClientRect().bottom > 108);
      placeTitle = false;
    }
  } else album?.step(dt);
}
function resize() {
  picture.resize(innerWidth, innerHeight, devicePixelRatio);
  // The new size has emptied the canvas.
  wake();
  sizePreview();
  placeTitle = game.state.drops === 0;
  if (paused()) picture.draw(0, game, faces, juice);
  if (shelf.open) album?.fit();
  if (game.state.phase === "over") placeResult();
}
window.addEventListener("resize", resize);
document.addEventListener("visibilitychange", () => {
  cancelAnimationFrame(frame);
  controls.cancel();
  if (document.hidden) game.save?.();
  last = frame = 0;
  sound.mute(document.hidden || muted);
  for (const animation of document.getAnimations()) {
    if (document.hidden) animation.pause();
    else animation.play();
  }
  resume();
});
window.addEventListener("pagehide", () => game.save?.());
resize();
show();
draw(0);
reveal(game, picture, canvas, !keep.get("woke"));
keep.set("woke", "1");
engrave();

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => { /* Play online if the cache is unavailable. */ });
}
