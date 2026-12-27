import { JAR, MOST, RADIUS, RING, type JarEvent, type MakeJar } from "../contract.ts";

const HZ = 120, rim = JAR.rim, span = RING * 2;
const unit = [1, .965925826, .866025404, .707106781, .5, .258819045, 0, -.258819045, -.5, -.707106781, -.866025404, -.965925826];
function cos(i: number) { return i % 24 < 12 ? unit[i % 12] : -unit[i % 12]; }
const clamp = (v: number, limit: number) => Math.max(-limit, Math.min(limit, v));

export const makeJar: MakeJar = () => {
  const floats = () => new Float32Array(MOST);
  const id = new Int32Array(MOST), kind = new Int8Array(MOST), place = new Uint8Array(MOST);
  const x = floats(), y = floats(), vx = floats(), vy = floats(), press = floats(), age = floats(), turn = floats();
  const melt = floats(), mate = new Int16Array(MOST).fill(-1), ring = new Float32Array(MOST * span);
  const touch = new Uint8Array(MOST * MOST);
  let end = 0, serial = 0, held = -1, ticks = 0, top = 0, unrest = 0;
  let px = 0, py = 0, pull = 0, reach = 0;
  function outline(i: number) {
    const r = RADIUS[kind[i]];
    for (let k = 0, p = i * span; k < RING; k++, p += 2) {
      ring[p] = x[i] + r * cos(k);
      ring[p + 1] = y[i] + r * cos(k + 18);
    }
  }
  function remove(i: number) {
    id[i] = 0;
    if (mate[i] >= 0) {
      melt[mate[i]] = 0;
      mate[mate[i]] = -1;
    }
    mate[i] = -1;
    touch.fill(0, i * MOST, (i + 1) * MOST);
    for (let j = 0; j < i; j++) touch[j * MOST + i] = 0;
    while (end && !id[end - 1]) end--;
  }
  function birth(of: number, cx: number, cy: number, state: number) {
    const i = id.indexOf(0);
    if (i < 0) return -1;
    end = Math.max(end, i + 1);
    id[i] = ++serial;
    kind[i] = of;
    x[i] = cx;
    y[i] = cy;
    place[i] = state;
    age[i] = vx[i] = vy[i] = press[i] = melt[i] = turn[i] = 0;
    outline(i);
    return i;
  }
  function aim(at: number) {
    if (held < 0) return;
    const r = RADIUS[kind[held]];
    x[held] = clamp(at, .5 - r);
    y[held] = rim + .17;
    outline(held);
  }
  function clear() {
    while (end) remove(end - 1);
    held = -1;
    serial = ticks = unrest = top = pull = 0;
  }
  type Hear = (e: JarEvent) => void;
  function land(i: number, heard: Hear) {
    if (place[i] !== 1) return;
    place[i] = 2;
    heard({kind:"land", slot:i, x:x[i], y:y[i], force:Math.min(1, Math.abs(vy[i]) / 4)});
  }
  function tick(heard: Hear) {
    top = unrest = 0;
    for (let i = 0; i < end; i++) {
      if (!id[i]) continue;
      age[i] += 1 / HZ;
      if (i === held) continue;
      if (pull && kind[i] < 5 && place[i] === 2) {
        const dx = px - x[i], dy = py - y[i], d = Math.sqrt(dx*dx + dy*dy);
        if (d < reach) {
          if (d < .04) { remove(i); continue; }
          vx[i] = 3 * pull * dx / d;
          vy[i] = 3 * pull * dy / d;
        }
      }
      vy[i] -= 7 / HZ;
      x[i] += vx[i] / HZ;
      y[i] += vy[i] / HZ;
    }
    for (let pass = 0; pass < 4; pass++) {
      for (let i = 0; i < end; i++) {
        if (!id[i] || !place[i]) continue;
        const r = RADIUS[kind[i]];
        for (let j = i + 1; j < end && place[i] !== 3; j++) {
          if (!id[j] || !place[j] || place[j] === 3) continue;
          const dx = x[j]-x[i], dy = y[j]-y[i], s = RADIUS[kind[j]], p = i * MOST + j;
          const d = Math.sqrt(dx*dx + dy*dy) || 1e-8;
          if (d > r+s+.001) { touch[p] = 0; continue; }
          land(i, heard);
          land(j, heard);
          if (!pass && kind[i] === kind[j] && mate[i] < 0 && mate[j] < 0 && ++touch[p] >= 12) {
            mate[i] = j;
            mate[j] = i;
            heard({kind:"melt", a:i, b:j, x:(x[i]+x[j])/2, y:(y[i]+y[j])/2});
          }
          const nx = dx/d, ny = dy/d, w = s*s/(s*s+r*r);
          const push = r+s-d - (mate[i] === j ? r*melt[i] : 0);
          if (push <= 0 && mate[i] !== j) continue;
          x[i] -= nx*push*w; y[i] -= ny*push*w;
          x[j] += nx*push*(1-w); y[j] += ny*push*(1-w);
          const speed = Math.max(0, (vx[i]-vx[j])*nx + (vy[i]-vy[j])*ny);
          vx[i] -= nx*speed*w; vy[i] -= ny*speed*w;
          vx[j] += nx*speed*(1-w); vy[j] += ny*speed*(1-w);
        }
        if (y[i] < r) {
          land(i, heard);
          y[i] = r; vy[i] = Math.max(0, vy[i]); vx[i] *= .92;
        }
        const side = x[i] < 0 ? -1 : 1;
        if (place[i] !== 3 && Math.abs(x[i]) > .5 && y[i] > rim) {
          place[i] = 3;
          heard({kind:"out", slot:i, side});
        }
        if (place[i] === 3) {
          x[i] = side * Math.max(.5 + r, Math.abs(x[i]));
          vx[i] *= .97;
        } else if (y[i] <= rim && Math.abs(x[i]) > .5-r) {
          x[i] = side*(.5-r);
          vx[i] = side*Math.min(0, side*vx[i]);
        }
      }
    }
    for (let i = 0; i < end; i++) {
      if (!id[i] || i === held) continue;
      const j = mate[i];
      if (j > i) {
        melt[j] = melt[i] += 1 / (.22 * HZ);
        unrest = 1;
        if (melt[i] >= 1) {
          const cx = (x[i]+x[j])/2, cy = (y[i]+y[j])/2, of = kind[i];
          const dx = (vx[i]+vx[j])/2, dy = (vy[i]+vy[j])/2;
          remove(i); remove(j);
          const slot = of+1 < RADIUS.length ? birth(of+1,cx,cy,2) : -1;
          if (slot >= 0) { vx[slot] = dx; vy[slot] = dy; }
          heard({kind:"merge", of, slot, x:cx, y:cy});
          continue;
        }
      }
      outline(i);
      unrest = Math.min(1, Math.max(unrest, Math.abs(vx[i]), Math.abs(vy[i])));
      if (place[i] === 2) top = Math.max(top, y[i]+RADIUS[kind[i]]);
    }
  }
  return {
    jellies: {get end() {return end;}, id, kind, x, y, vx, vy, turn, press, age, ring, place, mate, melt},
    get top() {return top;}, get unrest() {return unrest;},
    hold(of, at) {
      if (held >= 0) remove(held);
      held = birth(of,at,rim+.17,0);
      aim(at);
      return held;
    },
    aim,
    drop() {
      if (held < 0) return;
      place[held] = 1;
      held = -1;
      unrest = 1;
    },
    step(dt, heard) {
      ticks += dt * HZ;
      while (ticks >= 1 - 1e-9) { ticks--; tick(heard); }
    },
    pull(cx, cy, strength, radius) { px = cx; py = cy; pull = strength; reach = radius; },
    clear,
    save() {
      const jellies = [];
      for (let i = 0; i < end; i++) if (id[i] && place[i] && place[i] !== 3)
        jellies.push({kind:kind[i], ring:Array.from(ring.subarray(i*span,(i+1)*span))});
      return {version:1, jellies};
    },
    load(from) {
      clear();
      for (const jelly of from.jellies) {
        let cx = 0, cy = 0;
        for (let k = 0; k < span; k += 2) { cx += jelly.ring[k]; cy += jelly.ring[k+1]; }
        birth(jelly.kind,cx/RING,cy/RING,2);
        top = Math.max(top, cy/RING+RADIUS[jelly.kind]);
      }
    },
  };
};
