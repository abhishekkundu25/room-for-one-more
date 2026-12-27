import { RADIUS, RING, type Jellies } from "../contract";

// Where the sight line first crosses a skin, in jar widths from the eye.
function crossing(j: Jellies, slot: number, eye: number, nx: number, ny: number) {
  const start = slot * RING * 2, end = start + RING * 2;
  let x = j.ring[end - 2] - j.x[eye], y = j.ring[end - 1] - j.y[eye];
  let side = x * ny - y * nx;
  for (let p = start; p < end; p += 2) {
    const u = j.ring[p] - j.x[eye], v = j.ring[p + 1] - j.y[eye];
    const next = u * ny - v * nx;
    if ((next > 0) !== (side > 0)) {
      const d = (side * (u * nx + v * ny) - next * (x * nx + y * ny)) / (side - next);
      if (d >= 0) return d;
    }
    x = u;
    y = v;
    side = next;
  }
  return Infinity;
}

function blocked(j: Jellies, i: number, k: number, nx: number, ny: number, distance: number) {
  for (let b = 0; b < j.end; b++) {
    if (b === i || b === k || !j.id[b]) continue;
    if (crossing(j, b, i, nx, ny) < distance) return true;
  }
  return false;
}

export function pairClosest(j: Jellies, rest: Float32Array, partner: Int16Array) {
  const settled = .4;
  let best = .5 * RADIUS[0], a = -1, b = -1;
  for (let i = 0; i < j.end; i++) {
    if (!j.id[i] || rest[i] < settled || partner[i] >= 0) continue;
    for (let k = i + 1; k < j.end; k++) {
      if (!j.id[k] || rest[k] < settled || partner[k] >= 0 || j.kind[i] !== j.kind[k]) continue;
      const dx = j.x[k] - j.x[i], dy = j.y[k] - j.y[i];
      const d = Math.sqrt(dx * dx + dy * dy);
      // At rest each skin can bulge out to 1.5 radii.
      if (!d || d > 3 * RADIUS[j.kind[i]] + best) continue;
      const nx = dx / d, ny = dy / d;
      const gap = d - crossing(j, i, i, nx, ny) - crossing(j, k, k, -nx, -ny);
      if (gap < 0 || gap >= best || blocked(j, i, k, nx, ny, d)) continue;
      best = gap;
      a = i;
      b = k;
    }
  }
  if (a < 0) return false;
  partner[a] = b;
  partner[b] = a;
  return true;
}
