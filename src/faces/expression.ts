import type { Face } from "../contract";

// One beat is a destination, in seconds from the start. Omitted features
// return to the live face. "toward" follows a neighbour, negative looks away.
type Pose = Partial<Face> & { toward?: number };
type Beat = readonly [seconds: number, pose: Pose];
export type Scene = readonly Beat[];
export interface Character {
  rest: Required<Pick<Face, "open" | "wide" | "lookX" | "lookY" | "lid" | "wink">>;
  blink: number;
  wait: number;
  idle: Scene;
  drop: Scene;
  squeeze: Scene;
  twin: Scene;
  drenched: Scene;
  float: Scene;
  friend?: { kind: number; scene: Scene };
}

// Fill both ends of each transition once. NaN means to follow the live gaze
// or blink. All the other controls have a fixed neutral value.
type Frame = Required<Face> & { time: number; toward: number };
export type Sequence = readonly Frame[];
function frame(time: number, p: Pose): Frame {
  return {
    time, open: p.open ?? NaN, wide: p.wide ?? NaN, squint: p.squint ?? NaN,
    toward: p.toward ?? NaN, lookX: p.lookX ?? NaN, lookY: p.lookY ?? NaN,
    wink: p.wink ?? 0, lid: p.lid ?? 0, warmth: p.warmth ?? 0, smile: p.smile ?? 0, gape: p.gape ?? 0,
    mouth: p.mouth ?? (p.smile != null || p.gape != null ? 1 : 0),
  };
}

export function prepare(scene: Scene): Sequence {
  const frames = scene.map(([time, p]) => frame(time, p));
  const end = frames[frames.length - 1].time + .25;
  frames.unshift(frame(0, {}));
  frames.push(frame(end, {}));
  return frames;
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const live = (value: number, base: number) => Number.isNaN(value) ? base : value;

export function clear(face: Face) {
  face.mouth = face.gape = face.smile = face.warmth = face.lid = face.wink = 0;
}

export interface Performance { scene: Sequence; time: number; x: number; y: number }

export function play(face: Face, act: Performance) {
  const { scene, time, x, y } = act;
  const end = scene.length - 1;
  if (time < 0 || time > scene[end].time) return;
  let n = 1;
  while (time > scene[n].time) n++;
  const a = scene[n - 1], b = scene[n];
  const u = (time - a.time) / (b.time - a.time);
  const t = u * u * (3 - 2 * u);
  face.open = mix(live(a.open, face.open), live(b.open, face.open), t);
  face.wide = mix(live(a.wide, face.wide), live(b.wide, face.wide), t);
  face.squint = mix(live(a.squint, face.squint), live(b.squint, face.squint), t);
  face.lookX = mix(live(a.lookX, live(a.toward * x, face.lookX)), live(b.lookX, live(b.toward * x, face.lookX)), t);
  face.lookY = mix(live(a.lookY, live(a.toward * y, face.lookY)), live(b.lookY, live(b.toward * y, face.lookY)), t);
  face.wink = mix(n === 1 ? face.wink ?? 0 : a.wink, n === end ? face.wink ?? 0 : b.wink, t);
  face.lid = mix(n === 1 ? face.lid ?? 0 : a.lid, n === end ? face.lid ?? 0 : b.lid, t);
  face.warmth = mix(a.warmth, b.warmth, t);
  face.mouth = mix(a.mouth, b.mouth, t);
  // Keep the silhouette as it fades in and out.
  face.smile = mix(a.mouth ? a.smile : b.smile, b.mouth ? b.smile : a.smile, t);
  face.gape = mix(a.mouth ? a.gape : b.gape, b.mouth ? b.gape : a.gape, t);
}
