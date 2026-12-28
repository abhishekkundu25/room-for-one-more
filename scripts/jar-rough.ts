import { JAR, MOST, RADIUS, RING, type JarEvent } from "../src/contract.ts";
import { makeJar } from "../src/jar/index.ts";

const frames = [1 / 144, 1 / 120, 1 / 90, 1 / 60, 1 / 30, 1 / 20];
const peakMode = process.argv.includes("--float"),
  burstMode = process.argv.includes("--burst");
let trials = 0, bursts = 0, minTop = Infinity, maxTop = 0, low = Infinity, high = 0, bodies = 0;
let floats = 0,
  swept = 0,
  protectedUntil = -1;
const first = Number(process.argv[2] ?? 0),
  games = Number(process.argv[3] ?? 100);
const modes = [17, 123456789, 0xf00d];
const jar = makeJar(modes[first]),
  s = jar.jellies;
let seed = modes[first],
  spills = 0,
  snapshots = 0,
  drops = 0,
  peak = 0,
  longest = 0,
  maxRadius = 0;
const prevX = s.x.slice(),
  prevY = s.y.slice(),
  prevId = s.id.slice();
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2 ** 32;
}
const lowId = s.id.slice(),
  lowAt = new Float64Array(MOST);
let clock = 0,
  firstSpill = 0,
  flags = 0,
  initial = 0;
function hear(e: JarEvent) {
  if (e.kind === "merge") {
    for (let i = 0; i < s.end; i++)
      if (s.id[i] && s.place[i] !== 3 && s.y[i] < JAR.rim * 0.8) {
        lowId[i] = s.id[i];
        lowAt[i] = clock;
      }
  } else if (e.kind === "out") {
    spills++;
    if (clock <= protectedUntil) fail("out in safety period", e.slot);
    if (!firstSpill) firstSpill = drops;
    if (lowId[e.slot] === s.id[e.slot] && clock - lowAt[e.slot] < 1) {
      flags++;
      if (firstSpill === drops) initial++;
      console.log("out within 1 s of a merge from below 80% rim", {
        drops,
        firstSpill,
        slot: e.slot,
        elapsed: clock - lowAt[e.slot],
      });
    }
  }
}
function fail(why: string, i: number) {
  throw Error(
    JSON.stringify({
      why,
      i,
      first,
      seed,
      drops,
      snapshots,
      id: s.id[i],
      place: s.place[i],
      kind: s.kind[i],
      x: s.x[i],
      y: s.y[i],
      vx: s.vx[i],
      vy: s.vy[i],
      unrest: jar.unrest,
      top: jar.top,
    }),
  );
}

function check() {
  snapshots++;
  if (!Number.isFinite(jar.top + jar.unrest)) fail("jar", 0);
  peak = Math.max(peak, jar.top);
  for (let i = 0; i < s.end; i++)
    if (s.id[i]) {
      const x = s.x[i],
        y = s.y[i],
        r = RADIUS[s.kind[i]];
      if (!Number.isFinite(x + y + s.vx[i] + s.vy[i] + s.turn[i] + s.age[i] + s.press[i] + s.melt[i])) fail("body", i);
      if (s.place[i] !== 3 && Math.abs(x) > 0.500001) fail("escaped", i);
      if (s.place[i] === 3 && Math.abs(x) < 0.499999) fail("returned through glass", i);
      const start = i * RING * 2;
      let dx = s.ring[start + 46] - x,
        dy = s.ring[start + 47] - y;
      for (let p = start; p < start + RING * 2; p += 2) {
        const a = s.ring[p] - x,
          b = s.ring[p + 1] - y;
        if (!(dx * b - dy * a > 0)) fail("inside out or NaN", i);
        const rr = (a * a + b * b) / (r * r);
        if (rr > 1.8 * 1.8) fail("spike", i);
        maxRadius = Math.max(maxRadius, rr);
        if (s.ring[p + 1] < -1e-6) fail("floor", i);
        if (
          s.ring[p + 1] < JAR.rim - 0.014 &&
          (s.place[i] === 3 ? Math.abs(s.ring[p]) < 0.499999 : Math.abs(s.ring[p]) > 0.500001)
        )
          fail("wall", i);
        dx = a;
        dy = b;
      }
      if (s.id[i] !== prevId[i]) continue;
      for (let j = 0; j < i; j++)
        if (s.id[j] && s.id[j] === prevId[j]) {
          const dx = x - s.x[j],
            dy = y - s.y[j];
          if (dx * (prevX[i] - prevX[j]) + dy * (prevY[i] - prevY[j]) < 0) fail("pair crossed", i);
        }
    }
  prevX.set(s.x);
  prevY.set(s.y);
  prevId.set(s.id);
}

// Fill by dropping real pieces. Reject only before bursting, while the pile is underfull or already spilling.
function fullJar() {
  const at = Math.floor(random() * 8);
  let slot = -1;
  const before = spills;
  for (let n = 0; n < 30; n++) {
    const k = n === at ? RADIUS.length - 1 : Math.floor(random() * 7);
    const i = jar.hold(k, random() - 0.5);
    if (n === at) slot = i;
    jar.drop();
    drops++;
    jar.step(0.65, hear);
    if (spills !== before) return false;
    if (n < at || jar.top < JAR.rim * 0.87) continue;
    jar.step(6, hear);
    if (spills !== before || jar.unrest || !s.id[slot] || s.kind[slot] !== RADIUS.length - 1) return false;
    if (jar.top < 0.9 * JAR.rim) continue;
    if (jar.top > JAR.rim) return false;
    jar.ripen!(slot, 1);
    jar.step(random(), hear);
    minTop = Math.min(minTop, jar.top);
    maxTop = Math.max(maxTop, jar.top);
    low = Math.min(low, s.y[slot]);
    high = Math.max(high, s.y[slot]);
    bodies += s.id.filter(Boolean).length;
    check();
    jar.burst!(slot);
    if (s.id[slot]) fail("did not burst", slot);
    bursts++;
    clock = 0;
    protectedUntil = 2;
    let tick = 0;
    do {
      clock = ++tick / 120;
      jar.step(1 / 120, hear);
      check();
      if (spills !== before) fail("spill after burst", slot);
      if (clock > 15) fail("trembling after burst", slot);
    } while (tick < 240 || jar.unrest);
    longest = Math.max(longest, clock);
    return true;
  }
  return false;
}

for (let g = 0; g < games; g++) {
  jar.clear();
  firstSpill = 0;
  protectedUntil = -1;
  prevId.fill(0);
  lowId.fill(0);
  if (burstMode) {
    if (++trials > games * 40) throw Error("not enough full jars");
    if (!fullJar()) g--;
    continue;
  }
  const fixed = g % 3 === 0 ? 0 : g % 3 === 1 ? random() - 0.5 : null;
  for (let n = 0; n < 150; n++) {
    const k = Math.floor(random() * 5),
      at = fixed ?? random() - 0.5;
    if (jar.hold(k, at, peakMode && n % 17 === 4 ? (n % 2 ? 1 : 2) : 0) < 0) fail("full", MOST - 1);
    jar.drop();
    drops++;
    const when = peakMode && random() < 0.035 ? random() * 0.45 : Infinity;
    for (let t = 0; t < 0.45;) {
      if (t >= when && t < when + 0.05 && clock > protectedUntil) {
        floats++;
        jar.float!(true);
        protectedUntil = Infinity;
        const duration = 6 + random() * 3;
        for (let time = 0, next = 0; time < duration;) {
          if (time >= next) {
            for (const finger of [0, 1] as const) {
              jar.letGo!(finger);
              const i = Math.floor(random() * s.end);
              if (s.id[i] && jar.grab!(s.x[i], s.y[i], finger) >= 0) {
                swept++;
                jar.drag!(random() * 1.2 - 0.6, random() * 1.8 - 0.1, finger);
              }
            }
            next += random() * 0.5;
          }
          const dt = frames[Math.floor(random() * frames.length)];
          time += dt;
          // Two opposite throws can pass cleanly around one another in a 20 Hz frame.
          // Check each internal step for crossings.
          for (let left = dt; left > 1e-9; left -= 1 / 120) {
            const h = Math.min(left, 1 / 120);
            clock += h;
            jar.step(h, hear);
            check();
          }
        }
        jar.float!(false);
        protectedUntil = clock + 2 - 1e-8;
      }
      const dt = frames[Math.floor(random() * frames.length)];
      clock += dt;
      jar.step(dt, hear);
      t += dt;
      check();
    }
  }
  let wait = 0;
  while (jar.unrest > 0 && wait < 300) {
    clock += 0.05;
    jar.step(0.05, hear);
    check();
    wait++;
  }
  if (jar.unrest > 0) fail("trembling", 0);
  longest = Math.max(wait * 0.05, longest);
}
if (burstMode) console.log({ first, trials, bursts, minTop, maxTop, low, high, bodies, snapshots, longest });
else console.log({
  first,
  games,
  floats,
  swept,
  drops,
  snapshots,
  spills,
  flags,
  initial,
  peak,
  longest,
  maxRadius: Math.sqrt(maxRadius),
});
if (flags) process.exitCode = 1;
