import { RADIUS, RING } from "../src/contract";
import { makeFaces } from "../src/faces";
import { makeJar } from "../src/jar";
import { makePicture } from "../src/picture";
import { LOOKS } from "../src/picture/kinds/looks";
import { makeGame } from "../src/rules";

const canvas = document.querySelector<HTMLCanvasElement>("#jar")!;
const picture = makePicture(canvas);
const game = makeGame(makeJar, { get: () => null, set() {} }, () => new Date(2026, 0, 5));
const j = game.jar.jellies;

function pose(slot: number, kind: number, x: number, y: number, radius = RADIUS[kind]) {
  j.kind[slot] = kind;
  j.x[slot] = x;
  j.y[slot] = y;
  for (let n = 0; n < RING; n++) {
    const angle = n * Math.PI * 2 / RING;
    const p = (slot * RING + n) * 2;
    j.ring[p] = x + Math.cos(angle) * radius * (1 + j.press[slot] * .13);
    j.ring[p + 1] = y + Math.sin(angle) * radius * (1 - j.press[slot] * .24);
  }
}

function scene(count: number) {
  game.jar.clear();
  for (let i = 0; i < count; i++) {
    game.jar.hold(i, 0);
    game.jar.drop();
    j.place[i] = 2;
    j.age[i] = 4;
  }
  return makeFaces();
}

function portrait(row: string, label: string, size: number, radius: number) {
  const target = document.createElement("canvas");
  target.width = target.height = Math.round(size * 2);
  target.style.width = size + "px";
  const centre = picture.onScreen(0, .65);
  const r = (picture.onScreen(radius, .65).x - centre.x) * 1.13;
  const zoom = canvas.width / width;
  target.getContext("2d")!.drawImage(canvas, (centre.x-r)*zoom, (centre.y-r)*zoom, 2*r*zoom, 2*r*zoom,
    0, 0, target.width, target.height);
  const figure = document.createElement("figure");
  const caption = document.createElement("figcaption");
  caption.textContent = label;
  figure.append(target, caption);
  document.getElementById(row)!.append(figure);
}

const params = new URLSearchParams(location.search);
const solo = Number(params.get("solo") ?? -1);
const width = 740;
if (params.has("spill") || LOOKS[solo]) {
  const faces = makeFaces();
  if (params.has("spill")) {
    game.start("today");
    let seed = 7;
    for (let n = 0; game.state.phase !== "over" && n < 3000; n++) {
      if (n % 14 === 0 && game.state.phase === "ready") {
        seed = seed * 16807 % 2147483647;
        game.aim((seed / 2147483647 - .5) * .8);
        game.drop();
      }
      game.step(.05, faces.hear);
      faces.step(.05, j, game.state.danger);
    }
    if (game.state.phase !== "over") throw new Error("The jar did not spill");
    picture.resize(390, 844, 2);
    picture.draw(.8, game, faces);
  } else {
    game.jar.clear();
    game.jar.hold(solo, 0);
    game.jar.drop();
    game.jar.step(4, () => {});
    faces.step(.5, j, 0);
    picture.resize(650, 900, 1);
    picture.draw(Number(params.get("time")), game, faces);
  }
  const target = document.createElement("canvas");
  target.width = canvas.width;
  target.height = canvas.height;
  if (params.has("spill")) target.style.width = "390px";
  target.getContext("2d")!.drawImage(canvas, 0, 0);
  document.body.replaceChildren(target);
  picture.dispose();
} else {
  gallery();
}
function gallery() {
  picture.resize(390, 844, 2);
  const phone = picture.onScreen(1, 0).x - picture.onScreen(0, 0).x;
  picture.resize(width, 1280, 2);
  for (const [i, look] of LOOKS.entries()) {
    const faces = scene(1);
    pose(0, i, 0, .65);
    faces.now[0].open = look.lift;
    picture.draw(1/60, game, faces);
    portrait("large", look.name, 208, RADIUS[i]);
    portrait("phone", look.name, RADIUS[i] * phone * 2.26, RADIUS[i]);
  }

  const moods = ["Asleep", "Aiming", "Pressed", "Startled", "Melting", "Born", "Blink", "Awake", "At the rim", "Fell out"];
  for (const mood of moods) {
    const pair = mood === "Melting";
    const faces = scene(2);
    pose(0, 6, pair ? -RADIUS[6] : 0, .65);
    pose(1, 0, .41, 1.42);
    j.place[1] = 0;
    let frames = 35, danger = 0;
    if (mood === "Asleep") j.id[1] = 0;
    if (mood === "Pressed") {
      j.press[0] = 1;
      pose(0, 6, 0, .65);
    }
    if (mood === "Startled") {
      faces.hear({ kind: "land", slot: 1, x: 0, y: .65 + RADIUS[6] + RADIUS[0], force: 1 });
      frames = 4;
    }
    if (pair) {
      pose(1, 6, RADIUS[6], .65);
      j.place[1] = 2;
      j.mate[0] = 1;
      j.mate[1] = 0;
      j.melt[0] = j.melt[1] = .18;
      frames = 7;
    }
    if (mood === "Born" || mood === "Blink" || mood === "Awake") {
      faces.hear({ kind: "merge", slot: 0, of: 5, x: 0, y: .65 });
      frames = mood === "Born" ? 10 : mood === "Blink" ? 17 : 24;
      j.id[1] = 0;
    }
    if (mood === "At the rim") {
      pose(1, 0, -.49, 1.27);
      j.place[1] = 2;
      danger = .9;
    }
    if (mood === "Fell out") {
      pose(1, 0, .58, .06);
      j.place[1] = 3;
      faces.hear({ kind: "out", slot: 1, side: 1 });
    }
    for (let n = 0; n < frames; n++) faces.step(1 / 60, j, danger);
    picture.draw(1/60, game, faces);
    portrait("moods", mood, 166, pair ? 2*RADIUS[6] : RADIUS[6]);
  }

  // Reserve space for each press target even when the game changes its radii.
  const centres = [
    [-.443, .493], [.424, .426], [.009, .096], [.019, .361], [-.363, 1.083], [.344, 1.064],
    [-.009, 1.045], [.285, .194], [-.287, .233], [-.268, .725], [.213, .677],
  ];
  const faces = scene(centres.length);
  const sizes = centres.map(([x, y], i) => {
    let r = Math.min(RADIUS[i], .5 - Math.abs(x), y);
    for (const [k, [u, v]] of centres.entries()) {
      if (i !== k) r = Math.min(r, Math.hypot(x-u, y-v) * RADIUS[i] / (RADIUS[i]+RADIUS[k]));
    }
    return r;
  });
  let since = 0;
  let held = -1;
  canvas.onpointerdown = event => {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left, y = event.clientY - rect.top;
    let closest = 1.15;
    for (let i = 0; i < j.end; i++) {
      const p = picture.onScreen(j.x[i], j.y[i]);
      const d = Math.hypot(x-p.x, y-p.y) / (picture.onScreen(j.x[i]+sizes[i], j.y[i]).x-p.x);
      if (d < closest) {
        closest = d;
        held = i;
      }
    }
    if (held >= 0) canvas.setAttribute("aria-label", "Pressing " + LOOKS[held].name);
    canvas.setPointerCapture(event.pointerId);
  };
  canvas.onlostpointercapture = () => {
    if (held >= 0) faces.hear({ kind: "merge", slot: held, of: Math.max(0, held - 1), x: j.x[held], y: j.y[held] });
    held = -1;
    canvas.setAttribute("aria-label", "Jar of eleven jellies");
  };
  new ResizeObserver(() => picture.resize(canvas.clientWidth, canvas.clientHeight, Math.min(2, devicePixelRatio))).observe(canvas);
  let previous = performance.now();
  function frame(time: number) {
    const dt = Math.min(.05, (time-previous)/1000);
    previous = time;
    since += dt;
    for (let i = 0; i < j.end; i++) {
      j.age[i] += dt;
      j.vy[i] = i === held || since < .45 ? .11 : 0;
      j.press[i] += ((held === i ? 1 : 0) - j.press[i]) * (1-Math.exp(-dt*18));
      pose(i, i, centres[i][0], centres[i][1], sizes[i]);
    }
    faces.step(dt, j, 0);
    picture.draw(dt, game, faces);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
