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

const rest: Pose = {};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mouth = (p: Pose) => p.mouth ?? (p.smile != null || p.gape != null ? 1 : 0);

export function clear(face: Face) {
  face.mouth = face.gape = face.smile = face.warmth = face.lid = face.wink = 0;
}

export function play(face: Face, scene: Scene, time: number, x = .78, y = .1) {
  let n = 0;
  while (n < scene.length && time > scene[n][0]) n++;
  const last = n ? scene[n - 1][0] : 0;
  const next = n === scene.length ? last + .25 : scene[n][0];
  if (time < 0 || time > next) return;
  const a = n ? scene[n - 1][1] : rest;
  const b = n === scene.length ? rest : scene[n][1];
  const u = (time - last) / (next - last);
  const t = u * u * (3 - 2 * u);
  face.open = mix(a.open ?? face.open, b.open ?? face.open, t);
  face.wide = mix(a.wide ?? face.wide, b.wide ?? face.wide, t);
  face.squint = mix(a.squint ?? face.squint, b.squint ?? face.squint, t);
  face.lookX = mix(a.lookX ?? (a.toward == null ? face.lookX : x * a.toward),
                   b.lookX ?? (b.toward == null ? face.lookX : x * b.toward), t);
  face.lookY = mix(a.lookY ?? (a.toward == null ? face.lookY : y * a.toward),
                   b.lookY ?? (b.toward == null ? face.lookY : y * b.toward), t);
  face.wink = mix(a.wink ?? (a === rest ? face.wink ?? 0 : 0), b.wink ?? (b === rest ? face.wink ?? 0 : 0), t);
  face.lid = mix(a.lid ?? (a === rest ? face.lid ?? 0 : 0), b.lid ?? (b === rest ? face.lid ?? 0 : 0), t);
  face.warmth = mix(a.warmth ?? 0, b.warmth ?? 0, t);
  face.mouth = mix(mouth(a), mouth(b), t);
  // Keep the silhouette as it fades in and out.
  face.smile = mix(a.smile ?? (mouth(a) ? 0 : b.smile ?? 0), b.smile ?? (mouth(b) ? 0 : a.smile ?? 0), t);
  face.gape = mix(a.gape ?? (mouth(a) ? 0 : b.gape ?? 0), b.gape ?? (mouth(b) ? 0 : a.gape ?? 0), t);
}
