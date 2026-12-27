import { makeJar } from "../src/jar/index.ts";
import { RADIUS, RING } from "../src/contract.ts";

// Measure below a fixed cut so the scalloped top of the pile doesn't count as empty space.
const cut = 0.55;
function filled(points: Float32Array) {
  let twice = 0;
  for (let p = 0; p < points.length; p += 2) {
    const q = (p + 2) % points.length;
    const x = points[p],
      y = points[p + 1],
      dx = points[q] - x,
      dy = points[q + 1] - y;
    const t = dy === 0 ? 0 : Math.min(1, Math.max(0, (cut - y) / dy));
    const left = Math.min(y, cut),
      right = Math.min(points[q + 1], cut),
      mid = Math.min(y + dy * t, cut);
    twice -= dx * (left * t + mid + right * (1 - t));
  }
  return twice / 2;
}
let empty = 0,
  dropped = 0;
for (let seed = 1; seed <= 20; seed++) {
  const jar = makeJar(seed);
  let state = seed;
  const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  const jellies = Array.from({ length: 16 }, (_, n) => {
    const row = Math.floor(n / 4),
      col = n % 4;
    const kind = 2 + ((row * 2 + col + seed) % 4),
      r = RADIUS[kind];
    const x = (col - 1.5) * 0.248 + 0.006 * (random() - 0.5),
      y = 0.15 + row * 0.27 + 0.008 * (random() - 0.5);
    return {
      kind,
      ring: Array.from(
        { length: RING * 2 },
        (_, p) => (p % 2 ? y : x) + r * (p % 2 ? Math.sin : Math.cos)((Math.floor(p / 2) * Math.PI) / 12),
      ),
    };
  });
  jar.load({ version: 1, jellies });
  let changed = false;
  jar.step(8, (e) => {
    if (e.kind === "merge" || e.kind === "out") changed = true;
  });
  if (changed || jar.unrest) {
    dropped++;
    continue;
  }
  let area = 0;
  for (let i = 0; i < 16; i++) area += filled(jar.jellies.ring.subarray(i * RING * 2, (i + 1) * RING * 2));
  empty += 1 - area / cut;
}
console.log({ resting: 20 - dropped, empty: empty / (20 - dropped) });
