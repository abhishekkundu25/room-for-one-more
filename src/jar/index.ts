import { JAR, MOST, RADIUS, RING, type Band, type Guest, type JarEvent, type MakeJar, type JarSave } from "../contract.ts";

const HZ = 120,
  rim = JAR.rim,
  sky = 1.6,
  lip = 0.014,
  span = RING * 2;
const unit = [
  1, 0.965925826, 0.866025404, 0.707106781, 0.5, 0.258819045, 0, -0.258819045, -0.5, -0.707106781, -0.866025404,
  -0.965925826,
];
function cos(i: number) {
  return i % 24 < 12 ? unit[i % 12] : -unit[i % 12];
}
const ux = Float64Array.from({ length: RING }, (_, i) => cos(i));
const uy = Float64Array.from({ length: RING }, (_, i) => cos(i + 18));
const clamp = (v: number, limit: number) => Math.max(-limit, Math.min(limit, v));
type Hear = (event: JarEvent) => void;

export const makeJar: MakeJar = (seed) => solver(seed, 1);

export function solver(seed: number, give: number): ReturnType<MakeJar> {
  const floats = () => new Float32Array(MOST);
  const id = new Int32Array(MOST),
    kind = new Int8Array(MOST),
    guest = new Uint8Array(MOST),
    place = new Uint8Array(MOST);
  const x = floats(),
    y = floats(),
    vx = floats(),
    vy = floats(),
    press = floats(),
    age = floats(),
    turn = floats();
  const ripe = floats(),
    melt = floats(),
    mate = new Int16Array(MOST).fill(-1),
    ring = new Float32Array(MOST * span);
  const touch = new Uint8Array(MOST * MOST);
  const frequency = new Float64Array(MOST);
  const radius = floats(),
    spin = floats(),
    rx = floats(),
    ry = floats(),
    last = floats();
  const a = floats(),
    b = floats(),
    da = floats(),
    db = floats(),
    swell = floats();
  const lobe = new Float32Array(MOST * RING),
    neck = floats(),
    joinedArea = floats();
  const limit = new Float32Array(MOST * RING),
    raysX = new Float32Array(MOST * RING),
    raysY = new Float32Array(MOST * RING);
  let end = 0,
    serial = 0,
    held = -1,
    ticks = 0,
    still = 0,
    quietTicks = 0;
  // Fixed fields let the engine update both numbers without allocating boxes per vertex.
  const level = { top: 0, unrest: 0 };
  let px = 0,
    py = 0,
    pull = 0,
    reach = 0;
  const strand = floats();
  const poke = floats(),
    shiver = floats(),
    delay = new Uint8Array(MOST),
    launch = new Uint8Array(MOST);
  const finger = { x: 0, y: 0, strength: 0, slot: -1 };
  const bendX = floats(),
    bendY = floats();
  const bands: [Band, Band] = [
    { slot: -1, x: 0, y: 0 },
    { slot: -1, x: 0, y: 0 },
  ];
  const flight = new Uint8Array(MOST),
    creep = new Uint8Array(MOST);
  let opening = 0,
    floating = false,
    safe = 0,
    afterMelt = 0,
    chainTicks = 0;
  function float(on: boolean) {
    if (floating === on) return;
    floating = on;
    afterMelt = chainTicks = 0;
    safe = on ? 0 : 2 * HZ;
    opening = on ? 84 : 0;
    let height = 0.24;
    for (let i = 0; i < end; i++) if (id[i] && place[i] && place[i] !== 3) height = Math.max(height, y[i] + radius[i]);
    const room = Math.max(0, sky - height);
    still = quietTicks = 0;
    finger.slot = bands[0].slot = bands[1].slot = -1;
    finger.strength = 0;
    for (let i = 0; i < end; i++)
      if (id[i] && place[i] && place[i] !== 3) {
        const angle = Math.abs(Math.imul(seed ^ id[i], 2654435761)) % RING;
        vx[i] = on ? 0.1 * ux[angle] + 0.1 * x[i] : clamp(vx[i] * 0.25, 0.3);
        vy[i] = on
          ? room * (0.2 + (1.32 * y[i]) / height) + 0.12 * uy[angle] + 0.09 - Math.max(0, y[i] - 1.35) * 1.4
          : -0.85;
        creep[i] = launch[i] = flight[i] = 0;
        da[i] += (on ? -0.16 : 0.2) * frequency[i];
        pulse(i, 0.52);
      }
  }
  function drift(i: number) {
    const band = bands[0].slot === i ? bands[0] : bands[1].slot === i ? bands[1] : null;
    if (band && mate[i] < 0) {
      const dx = band.x - x[i],
        dy = band.y - y[i];
      // A band stretches instead of driving through a packed corner.
      const gain = Math.min(31, (4.8 - 4.3 * press[i] ** 4) / Math.sqrt(dx * dx + dy * dy));
      vx[i] += (dx * gain - vx[i]) * 0.34;
      vy[i] += (dy * gain - vy[i]) * 0.34;
    } else {
      const phase = (id[i] * 7) % RING;
      const drag = flight[i] ? 0.007 : 0.013;
      if (flight[i]) flight[i]--;
      vx[i] += (0.032 * ux[phase] + 0.125 * (y[i] - sky * 0.5) - 0.04 * x[i] - vx[i]) * drag;
      vy[i] += (0.037 * uy[phase] - 0.125 * x[i] + 0.05 * (sky * 0.5 - y[i]) - vy[i]) * drag;
    }
    const k = (frequency[i] ** 2 * 0.24) / (1 + vx[i] * vx[i] + vy[i] * vy[i]);
    da[i] += k * (vx[i] * vx[i] - vy[i] * vy[i]);
    db[i] += k * 2 * vx[i] * vy[i];
  }
  function pulse(i: number, force: number) {
    if (force < 0.1 || shiver[i] >= force) return;
    shiver[i] = force;
    delay[i] = 5;
  }

  function transmit(i: number, j: number, k: number) {
    const energy = 0.65 * shiver[i];
    if (delay[i] !== 1 || energy < 0.1 || shiver[j] >= energy) return;
    const nx = normalX[k],
      ny = normalY[k];
    pulse(j, energy);
    const kick = give * 0.125 * frequency[j] * energy;
    da[j] -= kick * (nx * nx - ny * ny);
    db[j] -= kick * 2 * nx * ny;
  }
  function ripple() {
    for (let k = 0; k < count; k++) {
      const i = left[k],
        j = right[k];
      if (j < 0) continue;
      if (delay[i] === 1) transmit(i, j, k);
      if (delay[j] === 1) transmit(j, i, k);
    }
    for (let i = 0; i < end; i++)
      if (id[i]) {
        if (delay[i]) delay[i]--;
        else shiver[i] = shiver[i] < 0.001 ? 0 : shiver[i] * 0.915;
      }
  }
  const landEvent = Array.from({ length: MOST }, (_, slot) => ({ kind: "land" as const, slot, x: 0, y: 0, force: 0 }));
  const meltEvent = Array.from({ length: MOST }, (_, a) => ({ kind: "melt" as const, a, b: 0, x: 0, y: 0 }));
  const mergeEvent = Array.from({ length: MOST }, () => ({
    kind: "merge" as const,
    guest: 0 as Guest,
    of: 0,
    slot: 0,
    x: 0,
    y: 0,
  }));
  const outEvent = Array.from({ length: MOST }, (_, slot) => ({ kind: "out" as const, slot, side: 1 as 1 | -1 }));

  function remove(i: number) {
    if (finger.slot === i) {
      finger.slot = -1;
      finger.strength = 0;
    }
    if (bands[0].slot === i) bands[0].slot = -1;
    if (bands[1].slot === i) bands[1].slot = -1;
    ripe[i] = creep[i] = flight[i] = guest[i] = 0;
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
    setRadius(i, RADIUS[of]);
    x[i] = cx;
    y[i] = cy;
    place[i] = state;
    age[i] = vx[i] = vy[i] = press[i] = melt[i] = turn[i] = 0;
    spin[i] = ry[i] = a[i] = b[i] = da[i] = db[i] = swell[i] = joinedArea[i] = neck[i] = strand[i] = 0;
    shiver[i] = poke[i] = delay[i] = launch[i] = bendX[i] = bendY[i] = 0;
    last[i] = -1;
    rx[i] = 1;
    return i;
  }

  function aim(at: number) {
    if (held < 0) return;
    const r = radius[held];
    // The aim stays under the finger. Only the hanging skin trails the hand.
    const target = clamp(at, 0.5 - r);
    if (target !== x[held]) {
      b[held] = clamp(b[held] + (x[held] - target) / r, 0.48);
      x[held] = target;
    }
    let height = rim + Math.max(0.17, r);
    for (let j = 0; j < end; j++)
      if (id[j] && place[j] && place[j] !== 3) {
        const d = r + radius[j],
          dx = x[held] - x[j];
        if (d > Math.abs(dx)) height = Math.max(height, y[j] + Math.sqrt(d * d - dx * dx));
      }
    y[held] = height;
    for (let k = 0, p = held * span; k < RING; k++, p += 2) {
      const lag = b[held],
        stretch = 1 + 0.38 * Math.abs(lag) + a[held];
      ring[p] = x[held] + r * (stretch * ux[k] + lag * (0.57 - 0.42 * uy[k]));
      ring[p + 1] = height + (r * uy[k]) / stretch;
    }
  }
  function sway() {
    if (held < 0) return;
    const i = held;
    db[i] = (db[i] - 0.053 * b[i]) * 0.84;
    b[i] = clamp(b[i] + db[i], 0.48);
    da[i] = (da[i] - 0.105 * a[i]) * 0.9;
    a[i] += da[i];
    aim(x[i]);
  }

  function clear() {
    while (end) remove(end - 1);
    held = -1;
    floating = false;
    safe = opening = afterMelt = chainTicks = 0;
    for (const band of bands) band.x = band.y = 0;
    finger.x = finger.y = finger.strength = 0;
    finger.slot = -1;
    serial = ticks = level.unrest = level.top = pull = still = quietTicks = px = py = reach = 0;
  }
  function impact(i: number, k: number, heard: Hear) {
    const nx = normalX[k],
      ny = normalY[k],
      speed = normal[k] * (i === left[k] ? weight[k] : 1 - weight[k]);
    if (place[i] !== 1 && (speed < 1.1 || age[i] - last[i] < 0.18)) return;
    if (place[i] === 1) {
      place[i] = 2;
      let h = Math.imul(seed ^ id[i], 0x9e3779b1);
      h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
      vx[i] += (0.028 * h) / 2147483648;
    }
    last[i] = age[i];
    const event = landEvent[i];
    event.x = x[i];
    event.y = y[i];
    event.force = Math.min(1, speed / 4);
    // Keep this impulse local. Passing a double to pulse here boxes every hard landing.
    if (event.force >= 0.1 && event.force > shiver[i]) {
      shiver[i] = event.force;
      delay[i] = 5;
    }
    heard(event);
    const kick = give * Math.min(speed, 4) * 0.119 * frequency[i];
    da[i] -= kick * (nx * nx - ny * ny);
    db[i] -= kick * 2 * nx * ny;
  }

  // The two components of a standing wave with two bulges, in world space.
  function setRadius(i: number, r: number) {
    radius[i] = r;
    frequency[i] = 0.335 * Math.sqrt(0.1 / radius[i]);
  }
  // A bridge can carry weight for a moment. If there is clear space below its
  // middle, let its shoulders flow past the two supports before it can sleep.
  function bridge(i: number) {
    const r = radius[i];
    if (y[i] < 1.25 * r || Math.abs(vx[i]) > 0.12 || Math.abs(vy[i]) > 0.16 || press[i] < 0.14) return false;
    const clearance = (0.5 - Math.abs(x[i]) < 1.2 * r ? 0.32 : 0.59) * r;
    for (let k = 0; k < end; k++) {
      if (!id[k] || !place[k] || k === i || place[k] === 3) continue;
      const below = y[i] - y[k];
      if (below > 0 && below < radius[k] + 1.55 * r && Math.abs(x[i] - x[k]) < radius[k] + clearance) return false;
    }
    return true;
  }
  function yieldSide(i: number) {
    return Math.max(0, Math.min(1, (creep[i] - 24) / 104, (254 - creep[i]) / 42));
  }
  function advance(i: number) {
    if (joinedArea[i]) {
      const t = Math.min(1, age[i] / 0.35);
      const rest = RADIUS[kind[i]];
      const pulse = 1 + give * 0.082 * 16 * t * t * (1 - t) * (1 - t);
      setRadius(i, pulse * Math.sqrt(joinedArea[i] + (rest * rest - joinedArea[i]) * t * t * (3 - 2 * t)));
      if (t === 1) joinedArea[i] = 0;
    }
    const r = radius[i],
      f = frequency[i];
    // One slow squeeze per obstruction. A trapped spring pumping every few seconds
    // would keep a genuinely full jar awake.
    if (give && !floating && place[i] === 2 && mate[i] < 0) {
      if (creep[i] === 254) {
        if (vy[i] < -0.5) creep[i] = 0;
      } else if (creep[i] >= 24 || bridge(i)) {
        creep[i]++;
        level.unrest = Math.max(level.unrest, 0.055);
      } else creep[i] = 0;
    } else creep[i] = 0;
    const sag = floating ? 0 : place[i] === 1 ? -0.085 * give : Math.min(0.057, r * r * 1.2) * give - 0.21 * yieldSide(i);
    da[i] = (da[i] - f * f * (a[i] - sag)) * (1 - 0.192 * f);
    db[i] = (db[i] - f * f * b[i]) * (1 - 0.192 * f);
    a[i] = clamp(a[i] + da[i], 0.4);
    b[i] = clamp(b[i] + db[i], 0.4);
    if (!floating && place[i] === 1) {
      a[i] += (launch[i] ? 0.15 : -0.075) * 0.28 - a[i] * 0.28;
      da[i] = 0;
      b[i] *= 0.74;
    }
    if (poke[i]) {
      const squash = 0.27 * poke[i] * f * f;
      da[i] -= squash * (bendX[i] * bendX[i] - bendY[i] * bendY[i]);
      db[i] -= squash * 2 * bendX[i] * bendY[i];
    }
    const angle = clamp(spin[i] / HZ, 0.1);
    turn[i] += angle;
    const inv = 1 / Math.sqrt(1 + angle * angle);
    const old = rx[i];
    rx[i] = (old - angle * ry[i]) * inv;
    ry[i] = (ry[i] + angle * old) * inv;
    spin[i] *= 0.94;
    if (floating && place[i] !== 3) drift(i);
    else {
      vx[i] *= 0.996;
      if (launch[i]) launch[i]--;
      else vy[i] -= 7 / HZ;
    }
    if (finger.slot === i || poke[i]) {
      const strength = finger.slot === i ? finger.strength : 0;
      poke[i] += (strength - poke[i]) * 0.36;
      if (poke[i] < 0.001) poke[i] = 0;
      if (strength) {
        const dx = finger.x - x[i],
          dy = finger.y - y[i];
        const d = Math.sqrt(dx * dx + dy * dy);
        bendX[i] = d < 0.15 * r ? 0 : dx / d;
        bendY[i] = d < 0.15 * r ? 1 : dy / d;
        vx[i] -= bendX[i] * strength * 0.028;
        vy[i] -= bendY[i] * strength * 0.028;
      }
    }
    if (!floating && y[i] < 1.25 * r && age[i] - last[i] > 0.025 && age[i] - last[i] < 0.075 && da[i] < 0)
      vy[i] += give * 0.19;
    if (pull && kind[i] < 5 && place[i] === 2 && mate[i] < 0) {
      const dx = px - x[i],
        dy = py - y[i],
        d = Math.sqrt(dx * dx + dy * dy);
      if (d < reach || strand[i]) {
        if (d < 0.028) {
          remove(i);
          return;
        }
        strand[i] = Math.min(1, strand[i] + pull * 0.075);
        vx[i] = (dx / d) * (1.2 + 2 * strand[i]) * pull;
        vy[i] = (dy / d) * (1.2 + 2 * strand[i]) * pull;
      }
    } else strand[i] = 0;
    if (!floating && !safe && y[i] > rim && place[i] === 2 && mate[i] < 0) {
      // On the crown of the heap even a tiny lean runs downhill.
      const height = y[i] - rim;
      const lean = x[i] === 0 ? (id[i] % 2 ? -0.001 : 0.001) : x[i];
      vx[i] = clamp(vx[i] + clamp(lean * (0.09 + height * height * 6), 0.016 + height * 0.18), 1.15);
    }
    if (place[i] === 3) {
      vx[i] *= 0.94;
      if (y[i] > rim && Math.abs(x[i]) < 0.5 + lip + r * 0.5) vx[i] = (x[i] < 0 ? -1 : 1) * Math.max(0.21, Math.abs(vx[i]));
    }
  }

  function support(i: number, nx: number, ny: number) {
    return radius[i] * (1 + swell[i] + a[i] * (nx * nx - ny * ny) + 2 * b[i] * nx * ny);
  }

  // Sequential impulses. Each row stores the total normal and friction impulses for this tick.
  const rows = (MOST * (MOST + 5)) / 2;
  const left = new Int16Array(rows),
    right = new Int16Array(rows);
  const column = () => new Float64Array(rows);
  const normalX = column(),
    normalY = column(),
    bias = column(),
    normal = column(),
    tangent = column(),
    weight = column(),
    friction = column(),
    softness = column();
  let count = 0;
  function contact(i: number, j: number, nx: number, ny: number, depth: number, mu: number, heard: Hear) {
    const speed = (vx[i] - (j < 0 ? 0 : vx[j])) * nx + (vy[i] - (j < 0 ? 0 : vy[j])) * ny;
    const joined = mate[i] >= 0 && mate[i] === j;
    if (!joined && depth < 0 && depth + speed / HZ < 0) return;
    left[count] = i;
    right[count] = j;
    normalX[count] = nx;
    normalY[count] = ny;
    friction[count] = mu;
    bias[count] = depth;
    normal[count] = speed;
    prepare(count++, heard);
  }

  // Pass a row index so hot calls do not box the contact coordinates.
  function prepare(k: number, heard: Hear) {
    const i = left[k],
      j = right[k],
      ny = normalY[k],
      depth = bias[k],
      speed = normal[k];
    const joined = mate[i] >= 0 && mate[i] === j;
    const r = radius[i],
      s = j < 0 ? 0 : radius[j];
    let w = j < 0 ? 1 : (s * s) / (r * r + s * s);
    if (floating && j >= 0 && mate[i] < 0 && mate[j] < 0 && Boolean(flight[i]) !== Boolean(flight[j])) {
      // A fast throw parts its neighbours. As it slows it has their weight again.
      const moving = flight[i] ? i : j;
      const force = Math.min(1, (vx[moving] ** 2 + vy[moving] ** 2) * 0.5) * Math.max(0, 1 - press[moving] ** 4);
      friction[k] *= 1 - 0.92 * force;
      w += ((moving === i ? 0.075 : 0.925) - w) * force;
    }
    weight[k] = w;
    if (speed > 0 && (!joined || place[i] === 1 || place[j] === 1)) {
      impact(i, k, heard);
      if (j >= 0) impact(j, k, heard);
    }
    const load = give * (j < 0 ? (ny === -1 ? Math.min(0.145, r * 0.6) : 0.087) * r : 0.083 * (r + s));
    const dent = joined || depth < 0 ? depth : Math.max(depth * 0.03, depth - load);
    softness[k] = joined ? 0.38 : give * 1.04 * Math.min(1, Math.max(0.06, 1 - dent / (0.195 * (r + s))));

    normal[k] = tangent[k] = 0;
    const limit = joined ? 1.6 : 0.68;
    bias[k] = Math.max(-limit, Math.min(limit, dent * HZ * (joined ? 0.23 : 0.55 - 0.32 * give)));
    if (floating && joined) {
      softness[k] = 0.1;
      bias[k] = Math.max(-2.8, Math.min(2.8, depth * HZ * 0.32));
    }
    if (floating && j < 0 && speed > 0.48) {
      softness[k] = 0.16;
      bias[k] = Math.max(bias[k], speed * 0.48);
    }
  }

  function flat(i: number, nx: number, ny: number, heard: Hear) {
    const d = support(i, nx, ny),
      depth = nx ? d + Math.abs(x[i]) - 0.5 : ny < 0 ? d - y[i] : d + y[i] - sky;
    // Write the row directly so a floating jar never boxes the depth for every wall test.
    const speed = vx[i] * nx + vy[i] * ny;
    if (depth < 0 && depth + speed / HZ < 0) return;
    left[count] = i;
    right[count] = -1;
    normalX[count] = nx;
    normalY[count] = ny;
    friction[count] = ny < 0 ? 0.17 : 0.03;
    bias[count] = depth;
    normal[count] = speed;
    prepare(count++, heard);
  }
  function glass(i: number, heard: Hear) {
    const r = radius[i];
    if (y[i] < r * 1.6) flat(i, 0, -1, heard);
    if ((floating || safe) && place[i] !== 3) {
      flat(i, x[i] < 0 ? -1 : 1, 0, heard);
      if (floating) flat(i, 0, 1, heard);
      return;
    }
    const side = x[i] < 0 ? -1 : 1,
      gap = 0.5 + lip - Math.abs(x[i]),
      up = Math.max(0, y[i] - rim + lip);
    if (Math.abs(gap) < r * 1.6 + lip && up < r * 1.6 + lip) {
      const d = Math.sqrt(gap * gap + up * up) || 1e-9;
      const nx = (side * (place[i] === 3 ? -Math.abs(gap) : gap)) / d,
        ny = -up / d;
      const depth = support(i, nx, ny) + lip - d;
      if (up && depth > 0) {
        vx[i] *= 0.955;
        vy[i] *= 0.96;
      }
      contact(i, -1, nx, ny, depth, up ? 0.11 : 0.03, heard);
    }
  }
  function gather(i: number, heard: Hear) {
    glass(i, heard);
    const r = radius[i];
    for (let j = i + 1; j < end; j++) {
      if (!id[j] || !place[j] || ((place[i] === 3) !== (place[j] === 3) && Math.min(y[i], y[j]) < rim) || strand[j])
        continue;
      const dx = x[j] - x[i],
        dy = y[j] - y[i],
        sum = r + radius[j],
        square = dx * dx + dy * dy;
      const p = i * MOST + j;
      if (square > 2.56 * sum * sum && mate[i] !== j) {
        if (touch[p]) touch[p]--;
        continue;
      }
      const d = Math.sqrt(square),
        nx = d ? dx / d : 0,
        ny = d ? dy / d : 1;
      let depth = support(i, nx, ny) + support(j, nx, ny) - d;
      const flow = creep[i] || creep[j] ? Math.max(yieldSide(i), yieldSide(j)) : 0;
      if (flow && Math.abs(nx) > 0.38) {
        const side = Math.max(ny < 0.2 ? r * yieldSide(i) : 0, ny > -0.2 ? radius[j] * yieldSide(j) : 0);
        depth -= Math.min(0.42 * sum, 0.58 * side);
      }
      const guided =
        floating &&
        (flight[i] || flight[j] || bands[0].slot === i || bands[0].slot === j || bands[1].slot === i || bands[1].slot === j);
      const parting = opening && !guided;
      if (parting && mate[i] !== j && depth > -0.14 * sum) {
        const push = 0.003 * (opening / 84);
        vx[i] -= nx * push;
        vy[i] -= ny * push;
        vx[j] += nx * push;
        vy[j] += ny * push;
      }
      const match = guest[i] === 1 || guest[j] === 1 || kind[i] === kind[j];
      if (
        !match &&
        floating &&
        Boolean(flight[i]) !== Boolean(flight[j]) &&
        depth > -0.4 * sum &&
        mate[i] < 0 &&
        mate[j] < 0
      ) {
        // Part the water ahead of a throw. The neighbour takes the shorter route around it.
        const m = flight[i] ? i : j,
          k = m === i ? j : i;
        const speed = Math.sqrt(vx[m] * vx[m] + vy[m] * vy[m]);
        if (speed > 0.8) {
          const ux = vx[m] / speed,
            uy = vy[m] / speed;
          const along = ux * (x[k] - x[m]) + uy * (y[k] - y[m]);
          if (along > 0) {
            const side = ux * (y[k] - y[m]) - uy * (x[k] - x[m]);
            const push = (side < 0 ? -1 : 1) * Math.max(0, 1 - Math.abs(side) / sum) * speed * 0.21;
            vx[k] -= uy * push;
            vy[k] += ux * push;
          }
        }
      }
      if (place[i] !== 3 && place[j] !== 3 && match && mate[i] < 0 && mate[j] < 0) {
        const small = Math.min(r, radius[j]);
        if (floating && !parting && depth > -small) {
          const tug = guided ? 0.042 * (1 + Math.min(0, depth / small)) : 0.00065 * Math.max(0, 1 + depth / (small * 0.36));
          vx[i] += nx * tug;
          vy[i] += ny * tug;
          vx[j] -= nx * tug;
          vy[j] -= ny * tug;
        }
        // Each tick together takes five ticks apart to forget. Near the mouth
        // there may be only one tick between the first touch and the fall.
        const atRim = !floating && Math.max(y[i] + r, y[j] + radius[j]) >= rim;
        const closing = atRim ? Math.max(0, (vx[i] - vx[j]) * nx + (vy[i] - vy[j]) * ny) / HZ : 0;
        if (parting) touch[p] = 0;
        else if ((floating && d > 1.18 * sum) || depth + closing < (guided ? -0.22 * small : -0.001)) {
          if (touch[p]) touch[p]--;
        } else if (atRim || (touch[p] += 5) >= 5 * (guided ? 2 : floating ? 5 : 0.1 * HZ)) {
          mate[i] = j;
          mate[j] = i;
          const e = meltEvent[i];
          e.b = j;
          e.x = (x[i] + x[j]) / 2;
          e.y = (y[i] + y[j]) / 2;
          heard(e);
        }
      }
      if (mate[i] === j) {
        if (!floating) afterMelt = 1 + 0.4 * HZ;
        depth = sum * (0.95 - 0.45 * melt[i]) - d;
      }
      const mu = Math.max(0.06, 0.32 - 1.8 * Math.max(0, y[i] - rim, y[j] - rim));
      contact(i, j, nx, ny, depth, mu * (1 - 0.9 * flow), heard);
    }
  }
  function solve() {
    for (let pass = 0; pass < (give === 1 ? (floating ? 9 : 5) : 14); pass++)
      for (let k = 0; k < count; k++) {
        const i = left[k],
          j = right[k],
          nx = normalX[k],
          ny = normalY[k],
          w = weight[k];
        const dx = vx[i] - (j < 0 ? 0 : vx[j]),
          dy = vy[i] - (j < 0 ? 0 : vy[j]);
        const joined = j >= 0 && mate[i] === j;
        const change = (dx * nx + dy * ny + bias[k] - softness[k] * normal[k]) / (1 + softness[k]);
        const impulse = joined ? change : Math.max(-normal[k], change);
        normal[k] += impulse;
        const slip = dy * nx - dx * ny + spin[i] * radius[i] + (j < 0 ? 0 : spin[j] * radius[j]);
        const drag = clamp(tangent[k] + slip * 0.62, Math.abs(normal[k]) * friction[k]) - tangent[k];
        tangent[k] += drag;
        const ix = nx * impulse - ny * drag,
          iy = ny * impulse + nx * drag;
        vx[i] -= w * ix;
        vy[i] -= w * iy;
        spin[i] -= (0.6 * w * drag) / radius[i];
        if (j >= 0) {
          vx[j] += (1 - w) * ix;
          vy[j] += (1 - w) * iy;
          spin[j] -= (0.6 * (1 - w) * drag) / radius[j];
        }
      }
  }
  function plane(i: number, nx: number, ny: number, d: number) {
    const start = i * RING;
    for (let p = start; p < start + RING; p++) {
      const dot = nx * raysX[p] + ny * raysY[p];
      if (dot * limit[p] > d && dot > 0) limit[p] = Math.max(0.001, d) / dot;
    }
  }
  function skin(i: number) {
    const r = radius[i];
    for (let k = 0, p = i * RING; k < RING; k++, p++) {
      raysX[p] = rx[i] * ux[k] - ry[i] * uy[k];
      raysY[p] = ry[i] * ux[k] + rx[i] * uy[k];
      limit[p] = Math.min(r * 1.5, RADIUS[kind[i]] * 1.75);
      if (poke[i]) {
        const dot = Math.max(0, raysX[p] * bendX[i] + raysY[p] * bendY[i]);
        limit[p] = Math.min(limit[p], (r * (1.5 - poke[i] * (0.91 + 0.282 * dot * dot))) / Math.max(0.01, dot));
      }
    }
    if (y[i] < 1.5 * r) plane(i, 0, -1, y[i]);
    if (floating && place[i] !== 3) plane(i, 0, 1, Math.max(sky - y[i], 0.68 * r));
    const side = x[i] < 0 ? -1 : 1;
    wall(i, side);
    // A fresh merge can swell wide enough to touch both walls at once.
    if (1.5 * r > 0.5 + Math.abs(x[i])) wall(i, -side);
  }
  function wall(i: number, side: number) {
    if ((floating || safe) && place[i] !== 3) {
      plane(i, side, 0, 0.5 - side * x[i]);
      return;
    }
    const r = radius[i],
      gap = 0.5 + lip - side * x[i],
      up = Math.max(0, y[i] - rim + lip);
    if (Math.abs(gap) < 1.5 * r + lip && up < 1.5 * r + lip) {
      const d = Math.sqrt(gap * gap + up * up) || 1e-9;
      if (place[i] === 3 && gap > 0) plane(i, 0, -1, y[i] - rim);
      else plane(i, (side * gap) / d, -up / d, d - lip);
    }
  }
  const free = new Float64Array(RING),
    length = new Float64Array(RING);
  function fit() {
    for (let i = 0; i < end; i++) if (id[i] && place[i]) skin(i);
    for (let i = 0; i < end; i++)
      if (id[i] && place[i] && !strand[i]) {
        for (let j = i + 1; j < end; j++) {
          if (
            !id[j] ||
            !place[j] ||
            ((place[i] === 3) !== (place[j] === 3) && Math.min(y[i], y[j]) < rim) ||
            mate[i] === j ||
            strand[j]
          )
            continue;
          const dx = x[j] - x[i],
            dy = y[j] - y[i],
            sq = dx * dx + dy * dy;
          if (sq > 2.25 * (radius[i] + radius[j]) ** 2) continue;
          const d = Math.sqrt(sq) || 1e-9,
            nx = dx / d,
            ny = dy / d;
          const h = support(i, nx, ny),
            g = support(j, nx, ny);
          const cut = (d * h) / (h + g);
          plane(i, nx, ny, cut);
          plane(j, -nx, -ny, d - cut);
        }
      }
  }
  // Two fading oscillations, then a pause. The age clock also runs while the pile sleeps.
  function tremor(i: number) {
    const heat = 4 * (ripe[i] - 0.75);
    const t = Math.round(age[i] * HZ) % Math.round(198 - 90 * heat);
    return t < 48 ? radius[i] * (0.028 + 0.042 * heat) * uy[t % RING] * (1 - t / 48) ** 2 : 0;
  }
  function shape(i: number) {
    const r = radius[i],
      start = i * RING;
    const shake = ripe[i] >= 0.75 ? tremor(i) : 0;
    const amp = a[i] * a[i] + b[i] * b[i];
    let scale = 1 + swell[i],
      squeeze = 0;
    for (let k = 0, p = start; k < RING; k++, p++) {
      const nx = raysX[p],
        ny = raysY[p];
      const strain = a[i] * (nx * nx - ny * ny) + 2 * b[i] * nx * ny;
      const wave = (r * (1 - amp)) / Math.sqrt(1 + amp - 2 * strain);
      free[k] = neck[i] ? wave + (lobe[p] - wave) * neck[i] : wave;
      if (shake) free[k] += shake * ux[(k * 3) % RING];
      squeeze = Math.max(squeeze, 1 - limit[p] / r);
    }
    for (let pass = 0; pass < 3; pass++) {
      let area = 0,
        slope = 0;
      let prev = Math.min(limit[start + RING - 1], free[RING - 1] * scale),
        movable = prev < limit[start + RING - 1] ? 1 : 0;
      for (let k = 0, p = start; k < RING; k++, p++) {
        const v = (length[k] = Math.min(limit[p], free[k] * scale)),
          m = v < limit[p] ? 1 : 0;
        area += v * prev;
        slope += v * prev * (m + movable);
        prev = v;
        movable = m;
      }
      if (pass === 2 || Math.abs(area - RING * r * r) < 0.0005 * r * r) break;
      // Near a jam, just one free ray can make the Newton slope vanish. Bound the relative correction.
      scale = Math.max(0.58, Math.min(1.45, scale * (1 + (RING * r * r - area) / Math.max(slope, area))));
    }
    if (still < 42) {
      swell[i] += (Math.min(0.23, scale - 1) - swell[i]) * 0.28;
      press[i] += (Math.min(1, squeeze * 3.5) - press[i]) * 0.19;
      neck[i] = Math.max(0, neck[i] - 0.045);
    }
    for (let k = 0, p = start; k < RING; k++, p++) {
      const dx = raysX[p] * length[k],
        dy = raysY[p] * length[k];
      let sx = x[i] + dx,
        sy = y[i] + dy;
      if (strand[i]) {
        const t = strand[i],
          dot = dx * (px - x[i]) + dy * (py - y[i]);
        const u = Math.max(0, dot / (r * Math.max(0.01, Math.sqrt((px - x[i]) ** 2 + (py - y[i]) ** 2))));
        sx = x[i] + dx * (1 - 0.84 * t) + (px - x[i]) * u * u * t * 0.8;
        sy = y[i] + dy * (1 - 0.84 * t) + (py - y[i]) * u * u * t * 0.8;
      }
      ring[2 * p] = sx;
      ring[2 * p + 1] = sy;
      if (still < 42 && place[i] === 2 && Math.abs(vy[i]) < 0.32 && Math.abs(vx[i]) < 0.32)
        level.top = Math.max(level.top, sy);
    }
  }
  // Outermost crossing of a ray with one parent's polygon, measured from their shared middle.
  function edge(i: number, event: (typeof mergeEvent)[number], ray: number) {
    const cx = event.x,
      cy = event.y,
      nx = ux[ray],
      ny = uy[ray];
    const start = i * span;
    let far = 0,
      ax = ring[start + span - 2] - cx,
      ay = ring[start + span - 1] - cy,
      side = ax * ny - ay * nx;
    for (let k = start; k < start + span; k += 2) {
      const bx = ring[k] - cx,
        by = ring[k + 1] - cy,
        next = bx * ny - by * nx;
      if (side < 0 !== next < 0) {
        const t = side / (side - next);
        far = Math.max(far, (ax + t * (bx - ax)) * nx + (ay + t * (by - ay)) * ny);
      }
      ax = bx;
      ay = by;
      side = next;
    }
    free[ray] = Math.max(free[ray], far);
  }

  function merge(i: number, j: number, heard: Hear) {
    const special = Math.max(guest[i], guest[j]) as Guest;
    const w = kind[i] === kind[j] ? 0.5 : radius[i] ** 2 / (radius[i] ** 2 + radius[j] ** 2);
    const cx = x[i] * w + x[j] * (1 - w),
      cy = y[i] * w + y[j] * (1 - w),
      of = guest[i] === 1 ? kind[j] : kind[i];
    const dx = vx[i] * w + vx[j] * (1 - w),
      dy = vy[i] * w + vy[j] * (1 - w),
      omega = (spin[i] + spin[j]) / 2;
    const ex = (x[j] - x[i]) / 2,
      ey = (y[j] - y[i]) / 2,
      r = radius[i];
    const orbit = ex * (vy[j] - vy[i]) - ey * (vx[j] - vx[i]);
    const e = mergeEvent[i];
    e.x = cx;
    e.y = cy;
    remove(i);
    remove(j);
    const slot = of + 1 < RADIUS.length ? birth(of + 1, cx, cy, 2) : -1;
    if (slot >= 0) {
      vx[slot] = dx;
      vy[slot] = dy;
      neck[slot] = 1;
      pulse(slot, 0.92);
      let area = 0;
      const start = slot * RING;
      for (let k = 0; k < RING; k++) {
        free[k] = 0.35 * r;
        edge(i, e, k);
        edge(j, e, k);
        const h = free[k];
        lobe[start + k] = h;
        if (k) area += h * lobe[start + k - 1];
      }
      joinedArea[slot] = (area + lobe[start] * lobe[start + RING - 1]) / RING;
      setRadius(slot, Math.sqrt(joinedArea[slot]));
      spin[slot] = (r * r * omega + orbit) / joinedArea[slot];
      const q = (give * 0.31) / (ex * ex + ey * ey + 1e-9);
      a[slot] = q * (ex * ex - ey * ey);
      b[slot] = q * 2 * ex * ey;
    }
    e.guest = special;
    e.slot = slot;
    e.of = of;
    heard(e);
  }
  function tick(heard: Hear) {
    level.top = level.unrest = count = 0;
    if (afterMelt) afterMelt--;
    for (let i = 0; i < end; i++)
      if (id[i]) {
        age[i] += 1 / HZ;
        if (place[i]) advance(i);
      }
    for (let i = 0; i < end; i++) if (id[i] && place[i] && !strand[i]) gather(i, heard);
    solve();
    chainTicks = afterMelt ? chainTicks + 1 : 0;
    ripple();
    for (let i = 0; i < end; i++)
      if (id[i] && place[i]) {
        const r = radius[i];
        // In a loaded pile the skin can pump energy into a neighbour after a delayed bulge.
        if (
          !floating &&
          place[i] === 2 &&
          y[i] < rim &&
          press[i] > 0.16 &&
          age[i] - last[i] > 0.6 &&
          !shiver[i] &&
          !strand[i]
        ) {
          vx[i] *= 0.92;
          // Under a heavy load the floor and side can trade a tiny impulse every tick.
          const corner = quietTicks >= 42 && y[i] < 0.9 * r && Math.abs(x[i]) > 0.5 - 0.9 * r;
          vy[i] *= corner ? 0.85 : 0.92;
        }
        if (Math.abs(vx[i]) + Math.abs(vy[i]) < 0.025) spin[i] *= 0.6;
        // Rising through the pile costs energy. A push from below must not become a launch.
        if (!floating && place[i] === 2 && !strand[i] && y[i] > 1.5 * r && vy[i] > 0)
          vy[i] /= Math.sqrt(1 + 7 * vy[i] * vy[i]);
        // Ease a rescue back through the mouth, even if the pile was already above it.
        if (floating && place[i] !== 3) {
          if (y[i] > sky - 0.68 * r) vy[i] = Math.min(vy[i], 0);
          else vy[i] = Math.min(vy[i], (sky - 0.68 * r - y[i]) * HZ);
        }
        if (!floating && !safe && place[i] !== 3 && y[i] + vy[i] / HZ > rim) {
          const gap = 0.5 - Math.abs(x[i]);
          if (mate[i] >= 0) {
            // Keep both halves on the lip until their common centre takes over.
            if (x[i] * vx[i] > 0) vx[i] = clamp(vx[i], Math.max(0, gap * HZ));
          } else if (chainTicks && chainTicks <= 2.5 * HZ && gap < r) {
            // Syrupy drag along the lip. Leave gravity and the slide inward free.
            const grip = 1 - (gap / r) ** 2;
            if (x[i] * vx[i] > 0) vx[i] *= 1 - grip;
            spin[i] *= 1 - 0.35 * grip;
            level.unrest = Math.max(level.unrest, 0.055);
          }
        }
        x[i] += vx[i] / HZ;
        y[i] += vy[i] / HZ;
        if (y[i] < 0.68 * r) {
          y[i] = 0.68 * r;
          vy[i] = Math.max(0, vy[i]);
        }
        // Keep the separation, but dissipate recoil above a half-radius hop (v² = 2gh).
        if (!floating && !strand[i] && vy[i] > 0 && vy[i] * vy[i] > 7 * r) vy[i] = Math.sqrt(7 * r);

        if (!floating && !safe && place[i] !== 3 && mate[i] < 0 && Math.abs(x[i]) > 0.5 && y[i] > rim) {
          if (held >= 0) {
            remove(held);
            held = -1;
          }
          place[i] = 3;
          const e = outEvent[i];
          e.side = x[i] < 0 ? -1 : 1;
          heard(e);
        }
        if (place[i] === 3 && y[i] > rim) x[i] = (x[i] < 0 ? -1 : 1) * Math.max(0.5001, Math.abs(x[i]));
        if (y[i] <= rim || safe || floating) {
          if (place[i] === 3) x[i] = (x[i] < 0 ? -1 : 1) * Math.max(0.5 + 0.7 * r, Math.abs(x[i]));
          else if (Math.abs(x[i]) > 0.5 - 0.7 * r) {
            x[i] = clamp(x[i], 0.5 - 0.7 * r);
            if (x[i] * vx[i] > 0) vx[i] = 0;
          }
        }
      }
    for (let i = 0; i < end; i++) {
      const j = mate[i];
      if (j > i) {
        melt[j] = melt[i] += 1 / ((floating ? 0.15 : 0.22) * HZ);
        level.unrest = 1;
        if (melt[i] >= 1) merge(i, j, heard);
      }
    }
    fit();
    for (let i = 0; i < end; i++)
      if (id[i] && place[i]) {
        shape(i);
        level.unrest = Math.min(
          1,
          Math.max(
            level.unrest,
            Math.abs(vx[i]),
            Math.abs(vy[i]),
            Math.abs(spin[i]) * radius[i] * 0.35,
            Math.abs(da[i]) * 8,
            Math.abs(db[i]) * 8,
          ),
        );
      }
    sway();
    if (opening) opening--;
    if (safe > 1 || (safe && level.unrest < 0.15)) safe--;
    quietTicks = level.unrest < 0.07 && !floating ? quietTicks + 1 : 0;
    if (!floating && !safe && !afterMelt && level.unrest < 0.047 && !pull && !finger.strength) {
      if (++still === 42) {
        for (let i = 0; i < end; i++) vx[i] = vy[i] = spin[i] = 0;
        level.unrest = 0;
        // Cache the sleeping contact planes with the final swell, just as on reload.
        if (kind.includes(RADIUS.length - 1)) fit();
      }
    } else still = 0;
  }
  // Ring-only saves remain valid for hand-built scenes. Live saves also retain the integrator.
  const columns = [
    id,
    place,
    x,
    y,
    vx,
    vy,
    turn,
    press,
    age,
    melt,
    mate,
    radius,
    spin,
    rx,
    ry,
    last,
    a,
    b,
    da,
    db,
    swell,
    neck,
    joinedArea,
    strand,
    poke,
    shiver,
    delay,
    launch,
    bendX,
    bendY,
    guest,
    flight,
    creep,
    ripe,
  ];
  function save() {
    const jellies = [];
    const contacts = [];
    for (let i = 0; i < end; i++)
      if (id[i]) {
        if (i !== held)
          jellies.push({
            kind: kind[i],
            ring: Array.from(ring.subarray(i * span, (i + 1) * span)),
            slot: i,
            motion: columns.map((field) => field[i]),
            lobe: neck[i] ? Array.from(lobe.subarray(i * RING, (i + 1) * RING)) : undefined,
          });
        for (let j = i + 1; j < end; j++) if (touch[i * MOST + j]) contacts.push([i * MOST + j, touch[i * MOST + j] / 5]);
      }
    const hand = held < 0 ? null : { slot: held, kind: kind[held], motion: columns.map((field) => field[held]) };
    const clock = {
      finger: { ...finger },
      floating,
      opening,
      safe,
      afterMelt,
      chainTicks,
      bands: bands.map((band) => ({ ...band })),
      serial,
      ticks,
      top: level.top,
      unrest: level.unrest,
      still,
      quietTicks,
      px,
      py,
      pull,
      reach,
      hand,
      contacts,
    };
    return { version: 1 as const, jellies, clock };
  }
  function resume(from: ReturnType<typeof save>) {
    const c = from.clock;
    floating = c.floating ?? false;
    opening = c.opening ?? 0;
    safe = c.safe ?? 0;
    quietTicks = c.quietTicks ?? 0;
    afterMelt = c.afterMelt ?? 0;
    chainTicks = c.chainTicks ?? 0;
    if (c.bands) for (let f = 0; f < 2; f++) Object.assign(bands[f], c.bands[f]);
    if (c.finger) Object.assign(finger, c.finger);
    if (
      ![c.serial, c.ticks, c.top, c.unrest, c.still, c.px, c.py, c.pull, c.reach].every(Number.isFinite) ||
      Math.abs(c.ticks) > 1
    )
      throw Error("Invalid clock");
    ({ serial, ticks, top: level.top, unrest: level.unrest, still, px, py, pull, reach } = c);
    function restore(body: { slot: number; kind: number; motion: number[] }) {
      const i = body.slot;
      if (
        !Number.isInteger(i) ||
        i < 0 ||
        i >= MOST ||
        id[i] ||
        !RADIUS[body.kind] ||
        (body.motion.length !== 24 &&
          body.motion.length !== 30 &&
          body.motion.length !== 31 &&
          body.motion.length !== 32 &&
          body.motion.length !== 33 &&
          body.motion.length !== columns.length) ||
        !body.motion.every(Number.isFinite)
      )
        throw Error("Invalid jelly");
      end = Math.max(end, i + 1);
      kind[i] = body.kind;
      columns.forEach((field, k) => (field[i] = body.motion[k] ?? 0));
      setRadius(i, radius[i]);
    }
    for (const body of from.jellies) {
      restore(body);
      ring.set(body.ring, body.slot * span);
      if (body.lobe) lobe.set(body.lobe, body.slot * RING);
    }
    if (still === 42) fit();
    for (const [pair, n] of c.contacts) touch[pair] = n * 5;
    if (c.hand) {
      restore(c.hand);
      held = c.hand.slot;
      aim(x[held]);
    }
  }
  function target(cx: number, cy: number, f: 0 | 1 = 0) {
    if (!floating) return -1;
    let best = Infinity,
      slot = -1;
    for (let i = 0; i < end; i++)
      if (id[i] && place[i] && place[i] !== 3 && i !== bands[1 - f].slot && mate[i] < 0) {
        const d = ((cx - x[i]) ** 2 + (cy - y[i]) ** 2) / (radius[i] + 0.035) ** 2;
        if (d <= 1 && d < best) {
          slot = i;
          best = d;
        }
      }
    return slot;
  }
  return {
    target,
    jellies: {
      get end() {
        return end;
      },
      id,
      bands,
      guest,
      kind,
      x,
      y,
      vx,
      vy,
      turn,
      press,
      poke,
      shiver,
      ripe,
      get fingerX() {
        return finger.x;
      },
      get fingerY() {
        return finger.y;
      },
      age,
      ring,
      place,
      mate,
      melt,
    },
    get top() {
      return level.top;
    },
    get unrest() {
      return level.unrest;
    },
    float,
    grab(cx, cy, f = 0) {
      const slot = target(cx, cy, f);
      if (slot >= 0) flight[slot] = 0;
      bands[f].slot = slot;
      bands[f].x = cx;
      bands[f].y = cy;
      return slot;
    },
    drag(cx, cy, f = 0) {
      if (bands[f].slot < 0) return;
      flight[bands[f].slot] = 1;
      bands[f].x = cx;
      bands[f].y = cy;
    },
    letGo(f = 0) {
      const band = bands[f],
        i = band.slot;
      // A short flick may arrive entirely between two physics steps.
      if (i >= 0 && mate[i] < 0 && flight[i]) {
        const dx = band.x - x[i],
          dy = band.y - y[i],
          d = Math.sqrt(dx * dx + dy * dy);
        if (d > 0.035 && dx * vx[i] + dy * vy[i] < d * 0.35) {
          const gain = Math.min(21, 4 / d);
          // A flick on the first beat rides the rising water with its target.
          vx[i] = dx * gain;
          vy[i] = dy * gain + (opening ? 0.6 * Math.max(0, vy[i]) : 0);
        }
        flight[i] = Math.abs(vx[i]) + Math.abs(vy[i]) > 0.18 ? 72 : 0;
      }
      band.slot = -1;
    },
    ripen(slot, share) {
      if (id[slot] && kind[slot] === RADIUS.length - 1) ripe[slot] = Math.max(0, Math.min(1, share));
    },
    burst(slot) {
      if (!id[slot] || kind[slot] !== RADIUS.length - 1 || place[slot] !== 2 || mate[slot] >= 0 || floating) return;
      for (let i = 0; i < end; i++) {
        if (i === slot || !id[i] || place[i] !== 2) continue;
        const dx = x[i] - x[slot],
          dy = y[i] - y[slot],
          d = Math.sqrt(dx * dx + dy * dy);
        const strength = Math.min(1, 5 - (4 * d) / (radius[i] + radius[slot]));
        if (strength <= 0 || !d) continue;
        const nx = dx / d,
          ny = dy / d,
          kick = give * 0.16 * frequency[i] * strength;
        vx[i] += 0.24 * strength * nx;
        vy[i] += 0.24 * strength * ny;
        da[i] -= kick * (nx * nx - ny * ny);
        db[i] -= kick * 2 * nx * ny;
        pulse(i, strength);
      }
      remove(slot);
      safe = 2 * HZ;
      still = quietTicks = 0;
      level.unrest = 1;
    },
    tame(slot) {
      guest[slot] = 0;
    },
    hold(of, at, special = 0) {
      if (held >= 0 && kind[held] === of) {
        guest[held] = special;
        aim(at);
        return held;
      }
      if (held >= 0) remove(held);
      // Continuing after a spill keeps the pile and clears the table.
      for (let i = 0; i < end; i++) if (id[i] && place[i] === 3 && y[i] < radius[i] * 1.25) remove(i);
      held = birth(of, clamp(at, 0.5 - RADIUS[of]), rim + 0.17, 0);
      if (held >= 0) {
        a[held] = -0.065;
        guest[held] = special;
      }
      aim(at);
      return held;
    },
    aim,
    drop() {
      if (held < 0) return;
      place[held] = 1;
      launch[held] = 5;
      b[held] *= 0.26;
      da[held] = db[held] = 0;
      held = -1;
      level.unrest = 1;
      still = quietTicks = 0;
    },
    step(dt, heard) {
      ticks += dt * HZ;
      while (ticks >= 1 - 1e-9) {
        ticks--;
        if (still < 42) tick(heard);
        else {
          for (let i = 0; i < end; i++)
            if (id[i]) {
              age[i] += 1 / HZ;
              if (ripe[i] >= 0.75) shape(i);
            }
          sway();
        }
      }
    },
    poke(cx, cy, strength) {
      const old = finger.slot;
      let nearest = -1,
        best = 1.45;
      if (strength > 0)
        for (let i = 0; i < end; i++)
          if (id[i] && place[i] >= 2) {
            const d = ((cx - x[i]) ** 2 + (cy - y[i]) ** 2) / (radius[i] * radius[i]);
            if (d < best) {
              best = d;
              nearest = i;
            }
          }
      if (old >= 0 && old !== nearest) {
        pulse(old, 1);
        const kick = 0.38 * frequency[old] * Math.sqrt(poke[old]);
        da[old] += kick * (bendX[old] ** 2 - bendY[old] ** 2);
        db[old] += kick * 2 * bendX[old] * bendY[old];
      }
      finger.slot = nearest;
      finger.strength = nearest < 0 ? 0 : Math.min(1, strength);
      if (nearest >= 0) {
        finger.x = cx;
        finger.y = cy;
        if (nearest !== old) pulse(nearest, finger.strength);
      }
      still = quietTicks = 0;
    },
    pull(cx, cy, strength, radius) {
      px = cx;
      py = cy;
      pull = strength;
      reach = radius;
      still = quietTicks = 0;
    },
    clear,
    save,
    load(from: JarSave) {
      clear();
      if ("clock" in from) return resume(from as ReturnType<typeof save>);
      for (const jelly of from.jellies) {
        let cx = 0,
          cy = 0;
        for (let k = 0; k < span; k += 2) {
          cx += jelly.ring[k];
          cy += jelly.ring[k + 1];
        }
        const i = birth(jelly.kind, cx / RING, cy / RING, 2);
        if (i >= 0) ring.set(jelly.ring, i * span);
        level.top = Math.max(level.top, cy / RING + RADIUS[jelly.kind]);
      }
    },
  };
}
