import { JAR, RADIUS, type MakeJuice } from "../contract.ts";

const cap = 600;
export const makeJuice: MakeJuice = (seed) => {
  const field = () => new Float32Array(cap);
  const x = field(),
    y = field(),
    vx = field(),
    vy = field(),
    radius = field(),
    life = field(),
    kind = new Int8Array(cap);
  let end = 0,
    old = 0,
    state = seed,
    ticks = 0;
  function random() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  function burst(cx: number, cy: number, of: number, dx: number, dy: number) {
    const size = RADIUS[of],
      n = 12 + of * 3;
    for (let side = -1; side <= 1; side += 2) {
      const speed = 1.1 + random() * 0.7;
      for (let k = 0; k < n; k++) {
        const i = end < cap ? end++ : old++ % cap;
        const t = k / n,
          offset = side * (size * 0.8 + k * 0.005),
          kick = side * speed * (0.35 + t),
          scatter = (random() - 0.5) * 0.18;
        x[i] = cx + dx * offset;
        y[i] = cy + dy * offset;
        vx[i] = dx * kick - dy * scatter;
        vy[i] = dy * kick + dx * scatter + 0.44;
        radius[i] = 0.009 + 0.004 * random();
        kind[i] = of;
        life[i] = 6 + random() * 5;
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
    },
    hear(event, j) {
      if (event.kind === "melt") {
        const { a, b } = event,
          dx = j.x[b] - j.x[a],
          dy = j.y[b] - j.y[a],
          d = Math.sqrt(dx * dx + dy * dy);
        burst(event.x, event.y, j.kind[a], d ? dy / d : 1, d ? -dx / d : 0);
      }
      if (event.kind === "merge") burst(event.x, event.y, event.of, 0.8, 0.6);
    },
    step(dt, j, floats) {
      ticks += dt * 60;
      while (ticks >= 1 - 1e-9) {
        ticks--;
        for (let i = 0; i < end; i++) {
          vx[i] *= floats ? 0.96 : 0.989;
          vy[i] = floats ? vy[i] * 0.96 : vy[i] * 0.989 - 0.088;
          x[i] += vx[i] / 60;
          y[i] += vy[i] / 60;
          for (let k = 0; k < j.end; k++) {
            if (!j.id[k] || !j.place[k] || j.place[k] === 3) continue;
            const dx = x[i] - j.x[k],
              dy = y[i] - j.y[k],
              sq = dx * dx + dy * dy,
              r = RADIUS[j.kind[k]];
            if (sq >= r * r || !sq) continue;
            const d = Math.sqrt(sq),
              nx = dx / d,
              ny = dy / d;
            x[i] += nx * (r - d);
            y[i] += ny * (r - d);
            const dot = Math.min(0, nx * (vx[i] - j.vx[k]) + ny * (vy[i] - j.vy[k]));
            vx[i] = (vx[i] - nx * dot) * 0.94;
            vy[i] = (vy[i] - ny * dot) * 0.94;
          }
          const r = radius[i];
          if (Math.abs(x[i]) > 0.5 - r) {
            x[i] = x[i] < 0 ? r - 0.5 : 0.5 - r;
            vx[i] *= -0.14;
          }
          if (y[i] < r) {
            y[i] = r;
            vy[i] *= -0.14;
            vx[i] *= 0.92;
          }
          if (y[i] > JAR.rim - r) {
            y[i] = JAR.rim - r;
            vy[i] *= -0.24;
          }
          if (floats) continue;
          life[i] -= 1 / 60;
          if (life[i] < 1) radius[i] *= 0.95;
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
    },
  };
};
