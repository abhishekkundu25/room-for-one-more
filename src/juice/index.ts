import { RADIUS, RING, type GameEvent, type Jellies, type MakeJuice } from "../contract.ts";

const ceiling = 1.64,
  cap = 600,
  cells = 32,
  stride = cells + 2,
  rows = Math.ceil(ceiling * cells);
const firstWet = 7;
export function splashes(event: GameEvent, floating = false) {
  if (event.kind === "merge") return event.of >= firstWet || event.guest === 2;
  return event.kind === "score" && !floating && event.chain === 4 && event.of < firstWet;
}

export const makeJuice: MakeJuice = (seed) => {
  const field = () => new Float32Array(cap);
  const x = field(),
    y = field(),
    vx = field(),
    vy = field(),
    radius = field(),
    life = field(),
    kind = new Int8Array(cap);
  const heads = new Int16Array(stride * (rows + 2)),
    next = new Int16Array(cap);
  let airborne = false,
    floating = false,
    poured = false;
  let end = 0,
    old = 0,
    state = seed,
    ticks = 0;
  function random() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  }

  // A sheet leaves each side of the seam. Its lips have different speeds so it tears as it opens.
  function burst(
    cx: number,
    cy: number,
    of: number,
    dx: number,
    dy: number,
    along: number,
    across: number,
    second: boolean,
    small = false,
  ) {
    const r = RADIUS[of],
      lanes = small ? 1 : second ? 2 : 3,
      n = small ? 9 : 6 + of * 2;
    for (let side = -1; side <= 1; side += 2) {
      const speed = (second ? 0.66 : 1) * (1.1 + random() * 0.5 + r * 2);
      const curl = side * (0.45 + random() * 0.6) + across * 0.22;
      for (let row = 0; row < lanes; row++) {
        const lane = row - (lanes - 1) * 0.5,
          reach = 0.76 + 0.24 * random();
        for (let k = 0; k < n; k++) {
          const i = end < cap ? end++ : old++ % cap;
          const t = k / n,
            mist = k === n - 1 && random() < 0.55;
          const distance = side * (r * (second ? 1.08 : 0.42) + k * 0.009),
            offset = lane * 0.011 + t * t * curl * 0.065;
          const kick = side * speed * reach * (0.19 + t) * (mist ? 1.28 : 1) + 0.18 * along;
          const twist = t * ((t - 0.4) * curl + lane * 0.43) + (mist ? random() - 0.5 : 0);
          x[i] = cx + dx * distance - dy * offset;
          y[i] = cy + dy * distance + dx * offset;
          vx[i] = dx * kick - dy * twist;
          vy[i] = dy * kick + dx * twist + 0.38 + 0.33 * t;
          radius[i] = mist ? 0.004 + 0.003 * random() : 0.01 + 0.004 * random() - 0.0015 * t;
          kind[i] = of;
          life[i] = 4.1 + random() * 0.8;
        }
      }
    }
  }
  // One visit per pair. Resist compression strongly and draw a stretched neck back together gently.
  function join(i: number, k: number) {
    const dx = x[k] - x[i],
      dy = y[k] - y[i],
      sq = dx * dx + dy * dy;
    if (sq >= 0.029 * 0.029) return;
    const d = Math.sqrt(sq) || 1e-6,
      rest = 0.66 * (radius[i] + radius[k]);
    const stretch = d - rest;
    const step = stretch < 0 ? stretch * 0.32 : Math.min(stretch, 0.029 - d) * 0.06;
    const sx = (step * dx) / d,
      sy = (step * dy) / d;
    x[i] += sx;
    y[i] += sy;
    x[k] -= sx;
    y[k] -= sy;
    const drag = (0.029 - d) * 4;
    const ux = (vx[k] - vx[i]) * drag + sx * 13,
      uy = (vy[k] - vy[i]) * drag + sy * 13;
    vx[i] += ux;
    vy[i] += uy;
    vx[k] -= ux;
    vy[k] -= uy;
  }

  // The ring's rays stay in angular order. Bisect the half facing the drop to find the wet edge.
  function wet(j: Jellies, k: number, i: number, floats: boolean) {
    const dx = x[i] - j.x[k],
      dy = y[i] - j.y[k],
      ring = j.ring,
      start = k * 2 * RING;
    let a = (ring[start] - j.x[k]) * dy > (ring[start + 1] - j.y[k]) * dx ? 0 : RING / 2,
      b = a + RING / 2;
    while (b - a > 1) {
      const m = (a + b) >> 1,
        p = start + 2 * m;
      if ((ring[p] - j.x[k]) * dy > (ring[p + 1] - j.y[k]) * dx) a = m;
      else b = m;
    }
    const p = start + a * 2,
      q = b === RING ? start : start + b * 2;
    const ex = ring[q + 1] - ring[p + 1],
      ey = ring[p] - ring[q],
      len = Math.sqrt(ex * ex + ey * ey) || 1e-6;
    const nx = ex / len,
      ny = ey / len,
      gap = (x[i] - ring[p]) * nx + (y[i] - ring[p + 1]) * ny;
    if (gap > radius[i] * 0.8) return;
    const correction = 0.43 * radius[i] - gap;
    x[i] += nx * correction;
    y[i] += ny * correction;
    const ux = vx[i] - j.vx[k],
      uy = vy[i] - j.vy[k],
      dot = Math.min(0.02, nx * ux + ny * uy);
    vx[i] = j.vx[k] + (ux - nx * dot) * 0.75;
    vy[i] = j.vy[k] + (uy - ny * dot) * 0.75;
    if (!floats) life[i] -= y[i] < 0.11 ? 0.004 : 0.013;
  }
  function coat(j: Jellies, k: number, floats: boolean) {
    let l = 0.5,
      r = -0.5,
      b = Infinity,
      t = 0;
    for (let p = k * 2 * RING; p < (k + 1) * 2 * RING; p += 2) {
      l = Math.min(l, j.ring[p]);
      r = Math.max(r, j.ring[p]);
      b = Math.min(b, j.ring[p + 1]);
      t = Math.max(t, j.ring[p + 1]);
    }
    const left = Math.max(0, Math.floor((l + 0.48) * cells)),
      right = Math.min(cells - 1, Math.floor((r + 0.52) * cells));
    const bottom = Math.max(0, Math.floor((b - 0.02) * cells)),
      top = Math.min(rows - 1, Math.floor((t + 0.02) * cells));
    for (let row = bottom; row <= top; row++)
      for (let col = left; col <= right; col++)
        for (let i = heads[(row + 1) * stride + col + 1]; i >= 0; i = next[i]) wet(j, k, i, floats);
  }

  function flow(j: Jellies, floats: boolean) {
    if (airborne !== floats) {
      airborne = floats;
      for (let i = 0; i < end; i++) {
        if (floats) {
          // A continuous wave lifts the pool in scallops, so neighbouring drops leave together.
          const u = x[i] * 5.5,
            wave = 1 - 4 * (u - Math.round(u)) ** 2;
          vy[i] += (0.33 + 0.95 * wave) * (1 - Math.min(1, y[i] / ceiling));
          vx[i] += 0.24 * (Math.round(u) - u);
        } else vy[i] -= 1.15;
      }
    }
    heads.fill(-1);
    for (let i = 0; i < end; i++) {
      vx[i] *= floats ? 0.966 : 0.99;
      vy[i] = floats ? vy[i] * 0.966 : vy[i] * 0.99 - 0.057;
      x[i] = Math.max(-0.499, Math.min(0.499, x[i] + vx[i] / 60));
      y[i] = Math.max(0.001, Math.min(ceiling - 0.001, y[i] + vy[i] / 60));
      const cell = (1 + Math.floor(y[i] * cells)) * stride + 1 + Math.floor((x[i] + 0.5) * cells);
      for (let row = cell - stride; row <= cell + stride; row += stride)
        for (let c = row - 1; c <= row + 1; c++) for (let k = heads[c]; k >= 0; k = next[k]) join(i, k);
      next[i] = heads[cell];
      heads[cell] = i;
    }
    for (let k = 0; k < j.end; k++) if (j.id[k] && j.place[k] && j.place[k] !== 3) coat(j, k, floats);
    for (let i = 0; i < end; i++) {
      const r = radius[i] * 0.6;
      if (Math.abs(x[i]) > 0.5 - r) {
        x[i] = x[i] < 0 ? r - 0.5 : 0.5 - r;
        vx[i] *= -0.1;
        vy[i] *= 0.76;
      }
      if (y[i] < r) {
        y[i] = r;
        if (vy[i] < -1.1) {
          vx[i] += vy[i] * (random() - 0.5) * 0.86;
          vy[i] *= -0.32;
        } else vy[i] *= -0.08;
        vx[i] *= 0.85;
      }
      if (y[i] > ceiling - r) {
        y[i] = ceiling - r;
        vy[i] *= -0.22;
      }
      life[i] -= 1 / 60;
      if (life[i] < 1) radius[i] *= 0.94;
      if (life[i] <= 0) {
        end--;
        x[i] = x[end];
        y[i] = y[end];
        vx[i] = vx[end];
        vy[i] = vy[end];
        kind[i] = kind[end];
        radius[i] = radius[end];
        life[i] = life[end];
        i--;
      }
    }
  }
  return {
    get end() {
      return end;
    },
    x,
    y,
    vx,
    vy,
    radius,
    kind,
    clear() {
      end = old = ticks = 0;
      state = seed;
      airborne = floating = poured = false;
    },
    hear(event, j) {
      if (event.kind === "burst") {
        const start = event.slot * 2 * RING;
        end = cap;
        for (let i = 0; i < cap; i++) {
          const edge = Math.floor(i / 25);
          const p = start + 2 * edge, q = start + 2 * ((edge + 1) % RING);
          const u = (i % 5) / 5, t = Math.floor(i % 25 / 5) / 4;
          const dx = j.ring[p] * (1 - u) + j.ring[q] * u - event.x;
          const dy = j.ring[p + 1] * (1 - u) + j.ring[q + 1] * u - event.y;
          x[i] = event.x + dx * (0.7 + 0.3 * t);
          y[i] = event.y + dy * (0.7 + 0.3 * t);
          vx[i] = dx * (2 + 4 * t);
          vy[i] = dy * (2 + 4 * t) + 1;
          radius[i] = 0.011 + 0.003 * random();
          kind[i] = edge % 6;
          life[i] = 5 + 0.8 * random();
        }
      }
      if (event.kind === "float") floating = event.on;
      if (event.kind === "melt") {
        const { a, b } = event;
        if (j.kind[a] < firstWet || j.kind[b] < firstWet) return;
        const dx = j.x[b] - j.x[a],
          dy = j.y[b] - j.y[a],
          d = Math.sqrt(dx * dx + dy * dy) || 1;
        const ux = j.vx[a] + j.vx[b],
          uy = j.vy[a] + j.vy[b];
        burst(
          event.x,
          event.y,
          j.guest?.[a] === 1 ? j.kind[b] : j.kind[a],
          dy / d,
          -dx / d,
          (ux * dy - uy * dx) / d,
          (ux * dx + uy * dy) / d,
          false,
        );
      }
      if (event.kind === "merge" || event.kind === "score") {
        const small = event.kind === "score";
        if (!small) poured = false;
        if (poured || !splashes(event, floating)) return;
        poured = !small;
        const k = small ? -1 : event.slot,
          dy = random() - 0.5;
        burst(
          event.x,
          event.y,
          event.of,
          Math.sqrt(1 - dy * dy),
          dy,
          k >= 0 ? j.vx[k] : 0,
          k >= 0 ? j.vy[k] : 0,
          true,
          small,
        );
      }
    },
    step(dt, j, floats) {
      floating = floats;
      ticks += dt * 60;
      while (ticks >= 1 - 1e-9) {
        ticks--;
        if (end) flow(j, floats);
      }
    },
  };
};
