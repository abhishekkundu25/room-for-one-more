import { JAR, KINDS, MOST, RADIUS, RING, type JarEvent, type MakeJar } from "../contract.ts";

// Rigid reference for the players. Circles have mass proportional to area and no spin.
export const flat: MakeJar = () => {
  const floats = () => new Float32Array(MOST);
  const j = {
    end: 0, id: new Int32Array(MOST), kind: new Int8Array(MOST), place: new Uint8Array(MOST),
    x: floats(), y: floats(), vx: floats(), vy: floats(), turn: floats(), press: floats(),
    ring: new Float32Array(2 * RING * MOST), age: floats(), melt: floats(), mate: new Int16Array(MOST).fill(-1),
  };
  const { id, kind, place, x, y, vx, vy, age, mate, melt, ring } = j;
  const contact = new Uint8Array(MOST * MOST);
  const dt = 1 / 120;
  let hand = -1, serial = 0, rest = 0, top = 0, unrest = 0;
  function shape(i: number) {
    for (let p = 0; p < RING; p++) {
      const at = (i * RING + p) * 2, angle = 2 * Math.PI * p / RING;
      ring[at] = x[i] + RADIUS[kind[i]] * Math.cos(angle);
      ring[at + 1] = y[i] + RADIUS[kind[i]] * Math.sin(angle);
    }
  }
  function add(of: number, at: number, height: number) {
    const i = id.indexOf(0);
    if (i < 0) throw Error("Full jar");
    j.end = Math.max(j.end, i + 1);
    id[i] = ++serial;
    place[i] = 2;
    kind[i] = of;
    x[i] = at;
    y[i] = height;
    vx[i] = vy[i] = age[i] = melt[i] = 0;
    mate[i] = -1;
    contact.fill(0, i * MOST, (i + 1) * MOST);
    for (let a = 0; a < i; a++) contact[a * MOST + i] = 0;
    shape(i);
    return i;
  }
  function aim(at: number) {
    if (hand < 0) return;
    const edge = .5 - RADIUS[kind[hand]];
    x[hand] = Math.min(edge, Math.max(-edge, at));
    shape(hand);
  }
  function land(i: number, hear: (event: JarEvent) => void) {
    if (place[i] !== 1) return;
    place[i] = 2;
    hear({ kind: "land", slot: i, x: x[i], y: y[i], force: Math.min(1, -vy[i] / 4) });
  }
  function tick(hear: (event: JarEvent) => void) {
    for (let i = 0; i < j.end; i++) {
      if (!id[i] || i === hand) continue;
      age[i] += dt;
      x[i] += vx[i] * dt;
      y[i] += (vy[i] -= 8 * dt) * dt;
      vx[i] *= .98;
    }
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < j.end; i++) {
        if (!id[i] || i === hand || place[i] === 3) continue;
        const r = RADIUS[kind[i]];
        for (let b = i + 1; b < j.end; b++) {
          if (!id[b] || b === hand || place[b] === 3) continue;
          const s = RADIUS[kind[b]], dx = x[b] - x[i], dy = y[b] - y[i], d2 = dx * dx + dy * dy;
          const pair = i * MOST + b;
          if (d2 > (r + s + .002) ** 2) {
            contact[pair] = 0;
            continue;
          }
          const d = Math.sqrt(d2), nx = d ? dx / d : .001, ny = d ? dy / d : 1;
          if (!pass && mate[i] < 0 && mate[b] < 0 && kind[i] === kind[b] && ++contact[pair] >= 12) {
            mate[i] = b;
            mate[b] = i;
            hear({ kind: "melt", a: i, b, x: (x[i] + x[b]) / 2, y: (y[i] + y[b]) / 2 });
          }
          const depth = (r + s) * (mate[i] === b ? 1 - .55 * melt[i] : 1) - d;
          if (depth <= 0 && mate[i] !== b) continue;
          land(i, hear);
          land(b, hear);
          const w = s * s / (r * r + s * s);
          const push = Math.max(0, (vx[i] - vx[b]) * nx + (vy[i] - vy[b]) * ny);
          x[i] -= nx * depth * w;
          y[i] -= ny * depth * w;
          x[b] += nx * depth * (1 - w);
          y[b] += ny * depth * (1 - w);
          vx[i] -= nx * push * w;
          vy[i] -= ny * push * w;
          vx[b] += nx * push * (1 - w);
          vy[b] += ny * push * (1 - w);
        }
        if (y[i] < r) {
          land(i, hear);
          y[i] = r;
          vy[i] = 0;
          vx[i] *= .88;
        }
        const side = x[i] < 0 ? -1 : 1, gap = .5 - Math.abs(x[i]), up = Math.max(0, y[i] - JAR.rim);
        if (up > 0 && gap < 0 && mate[i] < 0) {
          place[i] = 3;
          hear({ kind: "out", slot: i, side });
        } else if (gap < r && up < r) {
          const wall = Math.sqrt(r * r - up * up);
          if (gap < wall) {
            x[i] = side * (.5 - wall);
            vx[i] = side * Math.min(0, side * vx[i]);
          }
        }
      }
    }
    top = unrest = 0;
    for (let i = 0; i < j.end; i++) {
      if (!id[i] || i === hand || place[i] === 3) continue;
      const b = mate[i];
      if (b > i) {
        melt[i] = melt[b] = melt[i] + dt / .22;
        if (melt[i] >= 1) {
          const of = kind[i], cx = (x[i] + x[b]) / 2, cy = (y[i] + y[b]) / 2;
          id[i] = id[b] = 0;
          const slot = of === KINDS - 1 ? -1 : add(of + 1, cx, cy);
          hear({ kind: "merge", of, slot, x: cx, y: cy });
          continue;
        }
      }
      if (place[i] === 2) top = Math.max(top, y[i] + RADIUS[kind[i]]);
      unrest = Math.max(unrest, Math.abs(vx[i]), Math.abs(vy[i]));
    }
  }
  return {
    jellies: j, aim,
    get top() { return top; },
    get unrest() { return Math.min(1, unrest); },
    hold(of, at) {
      hand = add(of, at, Math.max(JAR.rim + .25, top + RADIUS[of]));
      place[hand] = 0;
      aim(at);
      return hand;
    },
    drop() {
      vx[hand] = serial % 2 ? .001 : -.001;
      place[hand] = 1;
      hand = -1;
    },
    step(seconds, hear) {
      rest += seconds;
      while (rest >= dt - 1e-10) {
        tick(hear);
        rest -= dt;
      }
    },
    pull() {},
    clear() {
      id.fill(0);
      j.end = serial = rest = top = unrest = 0;
      hand = -1;
    },
    save() {
      const jellies = [];
      for (let i = 0; i < j.end; i++) {
        if (!id[i] || i === hand || place[i] === 3) continue;
        shape(i);
        jellies.push({ kind: kind[i], ring: Array.from(ring.subarray(i * 2 * RING, (i + 1) * 2 * RING)) });
      }
      return { version: 1, jellies };
    },
    load(from) {
      this.clear();
      for (const body of from.jellies) add(body.kind, body.ring[0] - RADIUS[body.kind], body.ring[1]);
    },
  };
};
