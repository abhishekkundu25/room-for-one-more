import type { Face } from "../contract";

// One beat is a destination, in seconds from the start. Omitted features
// return to the live face. "toward" follows a neighbour, negative looks away.
type Pose = Partial<Face> & { toward?: number };
type Beat = readonly [seconds: number, pose: Pose];
export type Scene = readonly Beat[];
export interface Character {
  rest: Pose & { open: number };
  blink: number;
  wait: number;
  idle: Scene;
  drop: Scene;
  squeeze: Scene;
  twin: Scene;
  float: Scene;
  friend?: { kind: number; scene: Scene };
}

// Resolve the sparse poses once. Identically shaped records keep interpolation
// on the numeric path even as different characters take turns.
function pose(p: Pose): Pose {
  return {
    open: p.open, wide: p.wide, squint: p.squint, toward: p.toward, lookX: p.lookX, lookY: p.lookY,
    wink: p.wink, lid: p.lid, warmth: p.warmth, smile: p.smile, gape: p.gape, mouth: p.mouth ?? (p.smile != null || p.gape != null ? 1 : 0),
  };
}

export function prepare(scene: Scene): Scene {
  return scene.map(([time, p]) => [time, pose(p)]);
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
function blend(a: number | undefined, b: number | undefined, t: number, base: number) {
  if (a == null) return b == null ? base : mix(base, b, t);
  return b == null ? mix(a, base, t) : mix(a, b, t);
}

const rest = pose({});

export function clear(face: Face) {
  face.mouth = face.gape = face.smile = face.warmth = face.lid = face.wink = 0;
}

export interface Performance { scene: Scene; time: number; x: number; y: number }

export function play(face: Face, act: Performance) {
  const { scene, time, x, y } = act;
  let n = 0;
  while (n < scene.length && time > scene[n][0]) n++;
  const last = n ? scene[n - 1][0] : 0;
  const next = n === scene.length ? last + .25 : scene[n][0];
  if (time < 0 || time > next) return;
  const a = n ? scene[n - 1][1] : rest;
  const b = n === scene.length ? rest : scene[n][1];
  const u = (time - last) / (next - last);
  const t = u * u * (3 - 2 * u);
  face.open = blend(a.open, b.open, t, face.open);
  face.wide = blend(a.wide, b.wide, t, face.wide);
  face.squint = blend(a.squint, b.squint, t, face.squint);
  const ax = a.lookX ?? (a.toward == null ? undefined : x * a.toward);
  const bx = b.lookX ?? (b.toward == null ? undefined : x * b.toward);
  face.lookX = blend(ax, bx, t, face.lookX);
  const ay = a.lookY ?? (a.toward == null ? undefined : y * a.toward);
  const by = b.lookY ?? (b.toward == null ? undefined : y * b.toward);
  face.lookY = blend(ay, by, t, face.lookY);
  face.wink = mix(a.wink ?? (a === rest ? face.wink ?? 0 : 0), b.wink ?? (b === rest ? face.wink ?? 0 : 0), t);
  face.lid = mix(a.lid ?? (a === rest ? face.lid ?? 0 : 0), b.lid ?? (b === rest ? face.lid ?? 0 : 0), t);
  face.warmth = mix(a.warmth ?? 0, b.warmth ?? 0, t);
  face.mouth = mix(a.mouth ?? 0, b.mouth ?? 0, t);
  // Keep the silhouette as it fades in and out.
  face.smile = mix(a.smile ?? (a.mouth ? 0 : b.smile ?? 0), b.smile ?? (b.mouth ? 0 : a.smile ?? 0), t);
  face.gape = mix(a.gape ?? (a.mouth ? 0 : b.gape ?? 0), b.gape ?? (b.mouth ? 0 : a.gape ?? 0), t);
}
