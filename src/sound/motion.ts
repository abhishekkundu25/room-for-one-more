import { JAR, MOST, RADIUS, RING, type Jellies } from "../contract";
import type { voices } from "./voices";

export function motion(band: ReturnType<typeof voices>) {
  const wave = new Float32Array(MOST);
  let nextWave = 0, nextSqueeze = 0, pressed = false, holdUntil = 0;
  let finger = 0, depth = 0, nextTouch = 0, touchKind = 0, touchX = 0;
  let landing = 0, weight = 0, tip = 0, base = 0, direction = 0;
  let gap = 0;

  // Follow one impact, even when several jellies land in the same frame.
  function land(id: number, force: number) {
    landing = id;
    weight = force;
    direction = tip = base = 0;
  }

  function swing(at: number, kind: number, x: number, bend: number) {
    if (!direction) {
      direction = 1;
      base = tip = bend;
      return;
    }
    if ((bend - tip) * direction >= 0) tip = bend;
    else if (Math.abs(bend - tip) > .002) {
      const span = Math.abs(tip - base);
      if (direction < 0 && span > .035) {
        band.swing(at, kind, x, weight * Math.min(1, Math.sqrt(span)));
      }
      base = tip;
      tip = bend;
      direction *= -1;
    }
  }

  function step(at: number, j: Jellies, over: boolean) {
    let pressure = 0, side = 0, ripple = 0, front = 0, poke = 0, slot = 0;
    let inGap = false, moving = false;
    for (let i = 0; i < j.end; i++) {
      const id = j.id[i];
      if (!id || (j.place[i] !== 2 && !(over && j.place[i] === 3))) {
        wave[i] = 0;
        continue;
      }
      const shock = j.shiver?.[i] ?? 0;
      if (shock > ripple && shock - wave[i] > .075) {
        ripple = shock;
        front = i;
      }
      wave[i] = shock;
      if (over) {
        const touch = j.poke?.[i] ?? 0;
        if (touch > poke) {
          poke = touch;
          slot = i;
        }
        continue;
      }
      const r = RADIUS[j.kind[i]];
      if (j.y[i] > JAR.rim - .18 * r && Math.abs(j.x[i]) > .5 - r) holdUntil = at + .24;
      if (j.press[i] > pressure) {
        pressure = j.press[i];
        side = j.x[i];
      }
      const descending = j.vy[i] < -.14 && j.press[i] > .14;
      if (j.melt[i] || (id !== landing && id !== gap && !descending)) continue;

      let left = Infinity, right = -Infinity, bottom = Infinity, top = -Infinity;
      for (let p = 2 * i * RING; p < 2 * (i + 1) * RING; p += 2) {
        left = Math.min(left, j.ring[p]);
        right = Math.max(right, j.ring[p]);
        bottom = Math.min(bottom, j.ring[p + 1]);
        top = Math.max(top, j.ring[p + 1]);
      }
      const width = (right - left) / (2 * r), height = (top - bottom) / (2 * r);
      if (id === landing) {
        moving = true;
        swing(at, j.kind[i], j.x[i], width - height);
      }
      if (!gap && descending && width < .89 && height > 1.05) {
        gap = id;
        if (at >= nextSqueeze) band.squeeze(at, j.x[i]);
        nextSqueeze = at + .35;
      }
      if (gap === id) {
        inGap = width < .96;
        if (!inGap) band.slip(at, j.kind[i], j.x[i]);
      }
    }
    if (!inGap) gap = 0;
    if (!moving) landing = 0;

    // Follow the advancing edge of a wave without counting every contact as an impact.
    if (ripple && at >= nextWave && (!over || finger || poke)) {
      band.shiver(at, j.x[front], ripple, over);
      nextWave = at + .027;
    }
    if (over) {
      if (poke > .06 && (finger || poke >= depth) && j.id[slot] !== finger && at >= nextTouch) {
        finger = j.id[slot];
        touchKind = j.kind[slot];
        touchX = j.x[slot];
        band.poke(at, touchKind, touchX, false);
        nextTouch = at + .08;
      } else if (finger && (poke < .025 || (j.id[slot] === finger && poke < depth * .8))) {
        band.poke(at, touchKind, touchX, true);
        finger = 0;
      }
      depth = poke;
      return;
    }
    finger = depth = 0;
    if (!pressed && pressure > .68 && at >= nextSqueeze) {
      band.squeeze(at, side);
      nextSqueeze = at + 1.4;
      pressed = true;
    }
    if (pressure < .51) pressed = false;
    band.rim(at, at < holdUntil);
  }

  return { land, step };
}
