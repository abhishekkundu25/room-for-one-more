import { expect, it } from "vitest";
import { JAR, RADIUS, RING, type Jar, type JarEvent } from "../contract.ts";
import { makeJar } from "./index.ts";
import { makeStiffJar } from "./stiff.ts";

const quiet = () => {};
function circle(kind: number, x: number, y: number) {
  return {
    kind,
    ring: Array.from(
      { length: RING * 2 },
      (_, p) => (p % 2 ? y : x) + RADIUS[kind] * (p % 2 ? Math.sin : Math.cos)((Math.floor(p / 2) * 2 * Math.PI) / RING),
    ),
  };
}
function bounds(jar: Jar) {
  const j = jar.jellies;
  let left = Infinity,
    right = -Infinity,
    low = Infinity,
    high = -Infinity;
  for (let i = 0; i < j.end; i++)
    if (j.id[i])
      for (let p = i * 48; p < i * 48 + 48; p += 2) {
        left = Math.min(left, j.ring[p]);
        right = Math.max(right, j.ring[p]);
        low = Math.min(low, j.ring[p + 1]);
        high = Math.max(high, j.ring[p + 1]);
      }
  return [left, right, low, high];
}
function area(jar: Jar) {
  const ring = jar.jellies.ring;
  let sum = 0;
  for (let i = 0, j = 46; i < 48; j = i, i += 2) sum += ring[j] * ring[i + 1] - ring[i] * ring[j + 1];
  return sum / 2;
}

it("sags under weight, rings more slowly when heavy, and sleeps without creeping", () => {
  function sample(k: number, jar = makeJar(0)) {
    jar.hold(k, 0);
    jar.drop();
    const crossings = [];
    let prev = 0;
    for (let tick = 0; tick < 360; tick++) {
      jar.step(1 / 120, quiet);
      const [l, r, b, t] = bounds(jar);
      const ratio = (r - l) / (t - b);
      // The broad first splat can hold its maximum for several ticks.
      if (jar.jellies.place[0] === 2 && ratio > 1.08 && prev <= 1.08) crossings.push(tick);
      prev = ratio;
    }
    expect(jar.unrest).toBe(0);
    const before = bounds(jar);
    jar.step(5, quiet);
    expect(bounds(jar)).toEqual(before);
    expect(area(jar) / (12 * Math.sin(Math.PI / 12) * RADIUS[k] ** 2)).toBeCloseTo(1, 3);
    return { ratio: prev, period: crossings[1] - crossings[0] };
  }
  const big = sample(10),
    small = sample(0);
  expect(big.ratio).toBeGreaterThan(1.15);
  expect(big.ratio).toBeLessThan(1.25);
  expect(small.ratio).toBeLessThan(1.08);
  expect(big.period).toBeGreaterThan(small.period);
  expect(sample(10, makeStiffJar(0)).ratio).toBeLessThan(1.02);
});

it("touches for a tenth, draws together, inherits the joined outline and eases its area", () => {
  for (let kind = 0; kind < 10; kind++) {
    const jar = makeJar(1),
      r = RADIUS[kind];
    jar.load({ version: 1, jellies: [circle(kind, -r * 0.92, r), circle(kind, r * 0.92, r)] });
    let melt = 0,
      merge = 0;
    for (let frame = 1; frame <= 24 && !merge; frame++) {
      const before = bounds(jar);
      jar.step(1 / 60, (e) => {
        if (e.kind === "melt") melt = frame;
        if (e.kind === "merge") merge = frame;
      });
      if (merge) {
        const after = bounds(jar);
        expect(Math.max(...after.map((v, k) => Math.abs(v - before[k])))).toBeLessThan(0.02);
      }
    }
    expect(melt).toBe(6);
    expect((merge - melt) / 60).toBeCloseTo(0.22, 2);
    jar.step(0.36, quiet);
    expect(area(jar) / (12 * Math.sin(Math.PI / 12) * RADIUS[kind + 1] ** 2)).toBeCloseTo(1, 2);
  }
});

it("keeps a new large jelly inside both walls as it swells on landing or lifts into float", () => {
  for (const float of [false, true]) {
    const jar = makeJar(1);
    jar.load({ version: 1, jellies: [circle(9, -0.25, 0.8), circle(9, 0.25, 0.96)] });
    for (let tick = 0; tick < 100; tick++) {
      if (float && tick === 58) jar.float!(true);
      jar.step(1 / 120, quiet);
      const [left, right] = bounds(jar);
      expect(left).toBeGreaterThanOrEqual(-0.500001);
      expect(right).toBeLessThanOrEqual(0.500001);
    }
    expect(jar.jellies.kind[0]).toBe(10);
  }
});

it("settles when a small jelly carries the pile in a glass corner", () => {
  const jar = makeJar(1);
  const pile = [
    [9, 0.191, 0.542],
    [4, 0.068, 0.145],
    [3, 0.363, 0.206],
    [6, -0.296, 0.176],
    [8, -0.246, 0.83],
    [5, -0.319, 1.22],
    [4, 0.258, 0.965],
    [2, -0.394, 0.449],
    [3, 0.005, 1.109],
    [0, 0.442, 0.058],
  ];
  jar.load({ version: 1, jellies: pile.map(([kind, x, y]) => circle(kind, x, y)) });
  jar.step(10, quiet);
  expect(jar.unrest).toBe(0);
});

it("remembers a brief touch across the gap before landing", () => {
  const jar = makeJar(3),
    r = RADIUS[0];
  jar.load({ version: 1, jellies: [circle(0, 0, 0.02 + r), circle(0, 0, 0.02 + 3 * r)] });
  jar.step(8 / 120, quiet);
  const { ring, mate } = jar.jellies;
  const top = Math.max(...ring.slice(0, 48).filter((_, p) => p % 2));
  const bottom = Math.min(...ring.slice(48, 96).filter((_, p) => p % 2));
  expect(bottom - top).toBeGreaterThan(0.001);
  expect(mate[0]).toBe(-1);
  jar.step(10 / 120, quiet);
  expect(mate[0]).toBe(1);
});

it("takes the first touch at either lip and keeps the pair together under an outward push", () => {
  for (const side of [-1, 1]) {
    const jar = makeJar(3),
      r = RADIUS[4],
      x = side * 0.49,
      events: string[] = [];
    jar.load({ version: 1, jellies: [circle(4, x, JAR.rim + r), circle(4, x, JAR.rim + 3 * r)] });
    jar.poke!(x - side * r, JAR.rim + r, 1);
    const hear = (e: JarEvent) => events.push(e.kind);
    jar.step(1 / 120, hear);
    expect(events).toEqual(["melt"]);
    jar.step(0.22, hear);
    expect(events).toEqual(["melt", "merge"]);
    expect(jar.jellies.kind[0]).toBe(5);
    expect(side * jar.jellies.x[0]).toBeGreaterThan(0.45);
    expect(side * jar.jellies.x[0]).toBeLessThanOrEqual(0.5);
  }
});

it("lets a jelly slide inward during a chain but releases a teetering one after the last melt", () => {
  for (const x of [0.5 - 0.45 * RADIUS[2], 0.495]) {
    const jar = makeJar(3);
    jar.load({
      version: 1,
      jellies: [circle(2, x, JAR.rim + RADIUS[2]), circle(0, -0.2, JAR.rim), circle(0, -0.082, JAR.rim)],
    });
    jar.step(0.6, quiet);
    expect(jar.jellies.place[0]).toBe(2);
    expect(jar.jellies.y[0]).toBeLessThan(JAR.rim + RADIUS[2]);
    jar.step(0.9, quiet);
    expect(jar.jellies.place[0]).toBe(x < 0.48 ? 2 : 3);
    expect(jar.jellies.y[0]).toBeLessThan(JAR.rim);
  }
});

it("lets go after two and a half seconds even if new melts keep coming", () => {
  const jar = makeJar(3);
  jar.load({
    version: 1,
    jellies: [circle(2, 0.495, JAR.rim + RADIUS[2]), circle(0, -0.2, JAR.rim), circle(0, -0.082, JAR.rim)],
  });
  let out = 0,
    lastMerge = 0;
  for (let tick = 1; tick <= 330 && !out; tick++) {
    if (tick % 24 === 1) {
      jar.hold(0, -0.15);
      jar.drop();
    }
    jar.step(1 / 120, (e) => {
      if (e.kind === "out" && e.slot === 0) out = tick;
      if (e.kind === "merge") lastMerge = tick;
    });
  }
  expect(out).toBeGreaterThan(300);
  expect(out - lastMerge).toBeLessThan(48);
});

it("can slide back from the rounded lip or cross it and land on the table", () => {
  for (const start of [0.435, 0.475]) {
    const jar = makeJar(3),
      r = RADIUS[2],
      events: JarEvent[] = [];
    jar.load({ version: 1, jellies: [circle(2, start, JAR.rim + r)] });
    jar.hold(0, 0);
    jar.step(3, (e) => events.push({ ...e }));
    const j = jar.jellies;
    expect(events.some((e) => e.kind === "out")).toBe(start > 0.46);
    expect(j.place[0]).toBe(start > 0.46 ? 3 : 2);
    expect(j.end).toBe(start > 0.46 ? 1 : 2);
    expect(j.y[0]).toBeLessThan(r * 1.05);
  }
});

it("draws a strand and takes only the small ones in reach", () => {
  const jar = makeJar(1);
  jar.load({ version: 1, jellies: [circle(0, -0.3, 0.25), circle(5, 0, 0.24), circle(1, 0.4, 0.12)] });
  jar.pull(-0.28, 0.69, 1, 0.5);
  jar.step(0.05, quiet);
  const j = jar.jellies;
  expect(Math.max(...j.ring.slice(0, 48)) - j.y[0]).toBeGreaterThan(2 * RADIUS[0]);
  jar.step(0.4, quiet);
  jar.pull(0, 0, 0, 0);
  expect(j.id[0]).toBe(0);
  expect(j.id[1] * j.id[2]).toBeGreaterThan(0);
});

it("continues a saved melt and the next release exactly after a JSON round trip", () => {
  const left = makeJar(19),
    right = makeJar(19);
  left.load({ version: 1, jellies: [circle(2, -0.09, 0.098), circle(2, 0.09, 0.098)] });
  left.step(0.179, quiet);
  left.hold(1, 0.18);
  right.load(JSON.parse(JSON.stringify(left.save())));
  for (const jar of [left, right]) {
    jar.drop();
    jar.step(0.91, quiet);
  }
  expect(right.save()).toEqual(left.save());
});

it("keeps two unlike resting surfaces in contact", () => {
  const jar = makeJar(3);
  jar.load({ version: 1, jellies: [circle(5, 0, 0.2), circle(0, 0, 0.55)] });
  jar.step(4, quiet);
  const ring = jar.jellies.ring;
  const top = Math.max(...ring.slice(0, 48).filter((_, i) => i % 2));
  const bottom = Math.min(...ring.slice(48, 96).filter((_, i) => i % 2));
  expect(jar.unrest).toBe(0);
  expect(bottom - top).toBeCloseTo(0, 5);
});

it("trails a fast hand, falls on the guide, flattens and clears the floor again", () => {
  const jar = makeJar(23),
    s = jar.jellies;
  jar.hold(0, -0.3);
  jar.aim(0.21);
  jar.step(0.016, quiet);
  const [left, right] = bounds(jar);
  expect((left + right) / 2).toBeLessThan(0.21);
  jar.drop();
  jar.step(0.25, quiet);
  expect(s.x[0]).toBeCloseTo(0.21, 6);
  const [l, r, b, t] = bounds(jar);
  expect(t - b).toBeGreaterThan(r - l);
  let splat = 1,
    lift = 0,
    peaks = 0,
    extended = false;
  for (let tick = 0; tick < 160; tick++) {
    jar.step(1 / 120, quiet);
    if (s.place[0] !== 2) continue;
    const [, , low, high] = bounds(jar);
    const h = (high - low) / (2 * RADIUS[0]);
    splat = Math.min(splat, h);
    if (splat < 0.7) lift = Math.max(lift, low);
    if (!extended && h > 0.99) {
      peaks++;
      extended = true;
    }
    if (h < 0.96) extended = false;
  }
  expect(splat).toBeGreaterThan(0.6);
  expect(splat).toBeLessThan(0.7);
  expect(lift).toBeGreaterThan(0.015);
  expect(peaks).toBeGreaterThanOrEqual(4);
});

it("passes a weakening ripple from contact to contact", () => {
  const jar = makeJar(31);
  jar.load({ version: 1, jellies: [1, 2, 1, 2, 1].map((kind, i) => circle(kind, 0, 0.1 + i * 0.18)) });
  jar.step(4, quiet);
  jar.poke!(0, 0.08, 1);
  const peak = [0, 0, 0, 0, 0],
    arrival = [0, 0, 0, 0, 0];
  for (let t = 1; t <= 30; t++) {
    jar.step(1 / 120, quiet);
    for (let i = 0; i < 5; i++) {
      const v = jar.jellies.shiver![i];
      if (v > peak[i]) {
        peak[i] = v;
        arrival[i] = t;
      }
    }
  }
  expect(peak[4]).toBeGreaterThan(0.1);
  for (let i = 1; i < 5; i++) {
    expect(peak[i]).toBeLessThan(peak[i - 1]);
    expect(arrival[i]).toBeGreaterThan(arrival[i - 1]);
  }
});

it("sinks under the finger, spreads sideways and overshoots on release", () => {
  const jar = makeJar(12);
  jar.hold(4, 0.1);
  jar.drop();
  jar.step(3, quiet);
  const [l, r, , top] = bounds(jar);
  jar.poke!(0.1, 0.22, 1);
  jar.step(0.18, quiet);
  const [left, right, , height] = bounds(jar);
  expect(height / top).toBeLessThan(0.72);
  expect(right - left).toBeGreaterThan(r - l);
  jar.poke!(0, 0, 0);
  jar.step(0.12, quiet);
  expect(bounds(jar)[3]).toBeGreaterThan(top);
  jar.step(4, quiet);
  expect(jar.unrest).toBe(0);
});

it("threads a narrow gap, then widens on the other side", () => {
  const jar = makeJar(1);
  const left = RADIUS[4],
    right = RADIUS[8],
    drop = 1;
  jar.load({ version: 1, jellies: [circle(4, left - 0.5, left), circle(8, 0.5 - right, right)] });
  jar.step(2, quiet);
  expect(1 - 2 * (left + right)).toBeLessThan(2 * RADIUS[drop]);
  const i = jar.hold(drop, left - right);
  jar.drop();
  const j = jar.jellies;
  let thin = 0,
    wide = 0;
  for (let k = 0; k < 160; k++) {
    jar.step(1 / 120, quiet);
    const ring = j.ring.subarray(i * 48, (i + 1) * 48);
    const xs = ring.filter((_, p) => p % 2 === 0),
      ys = ring.filter((_, p) => p % 2 === 1);
    const ratio = (Math.max(...ys) - Math.min(...ys)) / (Math.max(...xs) - Math.min(...xs));
    if (j.place[i] === 2 && j.y[i] > 0.13 && j.y[i] < 0.32) thin = Math.max(thin, ratio);
    if (j.y[i] < 0.1) wide = Math.max(wide, 1 / ratio);
  }
  expect(thin).toBeGreaterThan(1.2);
  expect(wide).toBeGreaterThan(1.2);
  expect(j.y[i]).toBeLessThan(RADIUS[drop]);
});

it("rescues a jelly over the lip, holds it above the rim, then brings it back safely", () => {
  const jar = makeJar(7),
    s = jar.jellies;
  jar.load({ version: 1, jellies: [circle(2, 0.499, JAR.rim + 0.1)] });
  const events: JarEvent[] = [];
  const hear = (e: JarEvent) => events.push({ ...e });
  jar.float!(true);
  jar.step(0.8, hear);
  expect(jar.grab!(s.x[0], s.y[0])).toBe(0);
  jar.drag!(1, 2);
  jar.step(0.7, hear);
  expect(s.y[0]).toBeGreaterThan(JAR.rim);
  expect(bounds(jar)[1]).toBeLessThanOrEqual(0.500001);
  expect(bounds(jar)[3]).toBeLessThanOrEqual(1.600001);
  jar.float!(false);
  jar.step(2, hear);
  expect(events.some((e) => e.kind === "out")).toBe(false);
  expect(s.y[0]).toBeLessThan(0.12);
  expect(s.bands![0].slot).toBe(-1);
  expect(jar.grab!(s.x[0], s.y[0])).toBe(-1);
});

it("previews each grip without taking it, saves both bands, and releases them on a merge", () => {
  const jar = makeJar(10),
    s = jar.jellies;
  jar.load({ version: 1, jellies: [circle(2, -0.3, 0.25), circle(2, 0.3, 0.25)] });
  jar.float!(true);
  jar.step(0.8, quiet);
  expect(s.end).toBe(2);
  for (const i of [0, 1] as const) {
    expect(jar.target!(s.x[i], s.y[i], i)).toBe(i);
    expect(s.bands![i].slot).toBe(-1);
    expect(jar.grab!(s.x[i], s.y[i], i)).toBe(i);
    expect(jar.target!(s.x[i], s.y[i], i === 0 ? 1 : 0)).toBe(-1);
    jar.drag!(0, 0.9, i);
  }
  const copy = makeJar(10);
  copy.load(JSON.parse(JSON.stringify(jar.save())));
  for (let k = 0; k < 60; k++) copy.step(1 / 60, quiet);
  jar.step(1, quiet);
  expect(copy.jellies.ring).toEqual(s.ring);
  expect(s.bands!.map((b) => b.slot)).toEqual([-1, -1]);
  expect(s.end).toBe(1);
  expect(s.kind[0]).toBe(3);
});

it("carries a flick between frames and hits its mate across the jar", () => {
  const jar = makeJar(12),
    s = jar.jellies;
  jar.load({ version: 1, jellies: [circle(1, -0.34, 0.4), circle(1, 0.34, 0.4)] });
  jar.float!(true);
  jar.grab!(s.x[0], s.y[0]);
  jar.drag!(s.x[1], s.y[1] + 0.04);
  jar.letGo!();
  expect(s.vx[0]).toBeGreaterThan(3);
  jar.step(0.6, quiet);
  expect(s.end).toBe(1);
  expect(s.kind[0]).toBe(2);
});

it("remembers wild and gold in the hand and pile and clears the guest on expiry or merge", () => {
  for (const special of [1, 2] as const)
    for (const ofKind of [3, 10]) {
      const jar = makeJar(6),
        s = jar.jellies;
      jar.hold(ofKind, 0);
      jar.drop();
      jar.step(2, quiet);
      const slot = jar.hold(special === 1 ? 0 : ofKind, 0, special);
      jar.load(JSON.parse(JSON.stringify(jar.save())));
      expect(s.guest![slot]).toBe(special);
      jar.drop();
      jar.step(0.1, quiet);
      jar.load(JSON.parse(JSON.stringify(jar.save())));
      expect(s.guest![slot]).toBe(special);
      if (special === 2 && ofKind === 10) jar.tame!(slot);
      const merges: JarEvent[] = [];
      jar.step(2, (e) => {
        if (e.kind === "merge") merges.push({ ...e });
      });
      const expired = special === 2 && ofKind === 10;
      expect(merges).toEqual([expect.objectContaining({ of: ofKind, guest: expired ? 0 : special })]);
      expect(s.guest!.some(Boolean)).toBe(false);
    }
});

it("reports the secret for wild and the largest, with or without gravity", () => {
  for (const floats of [false, true]) {
    const jar = makeJar(11),
      j = jar.jellies;
    jar.hold(10, 0);
    jar.drop();
    jar.step(2, quiet);
    const slot = jar.hold(0, 0, 1);
    jar.drop();
    if (floats) {
      jar.float!(true);
      expect(jar.grab!(j.x[slot], j.y[slot])).toBe(slot);
      jar.drag!(j.x[0], j.y[0]);
    }
    const events: JarEvent[] = [];
    jar.step(2, (e) => {
      if (e.kind === "merge") events.push({ ...e });
    });
    expect(events).toEqual([expect.objectContaining({ of: 10, slot: -1, guest: 1 })]);
    expect(j.end).toBe(0);
  }
});

it("flows off a small shoulder above an empty hollow before going to sleep", () => {
  const jar = makeJar(1);
  // The left arch from the second playtest. The orange sits between glass and a little blue.
  const pile = [
    [6, -0.322, 0.855],
    [1, -0.15, 0.698],
    [1, -0.43, 1.07],
    [0, -0.05, 0.78],
    [8, 0.052, 0.484],
    [0, 0.185, 0.761],
    [2, 0.34, 0.76],
    [1, 0.427, 0.602],
    [2, 0.41, 0.451],
    [3, 0.385, 0.26],
    [1, 0.33, 0.081],
    [0, 0.445, 0.063],
    [4, 0.107, 0.15],
    [2, -0.399, 0.101],
    [0, -0.442, 0.22],
  ];
  jar.load({ version: 1, jellies: pile.map(([kind, x, y]) => circle(kind, x, y)) });
  jar.step(0.8, quiet);
  expect(jar.jellies.y[0]).toBeGreaterThan(0.76);
  const copy = makeJar(1);
  copy.load(JSON.parse(JSON.stringify(jar.save())));
  jar.step(2.2, quiet);
  copy.step(2.2, quiet);
  expect(jar.jellies.y[0]).toBeLessThan(0.45);
  expect(jar.save()).toEqual(copy.save());
  jar.step(5, quiet);
  expect(jar.unrest).toBe(0);
});

it("rounds the base of a fingertip dent on the largest jelly", () => {
  const jar = makeJar(1),
    r = RADIUS[10];
  jar.load({ version: 1, jellies: [circle(10, 0, r)] });
  jar.step(2, quiet);
  jar.poke!(0, r * 1.5, 1);
  jar.step(0.2, quiet);
  const j = jar.jellies;
  const depth = j.ring[13] - j.y[0];
  expect(depth).toBeLessThan(0.45 * r);
  // A shallow rise over the first two neighbouring rays gives the bottom a rounded arc.
  for (const p of [9, 17]) expect(j.ring[p] - j.ring[13]).toBeLessThan(0.1 * r);
});

it("saves the ripeness and phase of a growing shiver without waking the pile", () => {
  const jar = makeJar(34),
    j = jar.jellies;
  jar.hold(10, 0);
  jar.drop();
  jar.step(4, quiet);
  const base = j.ring.slice();
  function amplitude(drops: number) {
    jar.ripen!(0, drops / 12);
    const copy = makeJar(34);
    copy.load(JSON.parse(JSON.stringify(jar.save())));
    expect(copy.jellies.ripe![0]).toBeCloseTo(drops / 12);
    let peak = 0;
    for (let n = 0; n < 120; n++) {
      jar.step(1 / 60, quiet);
      copy.step(1 / 60, quiet);
      for (let k = 0; k < 2 * RING; k++) {
        peak = Math.max(peak, Math.abs(j.ring[k] - base[k]));
        if (j.ring[k] !== copy.jellies.ring[k]) throw Error("shiver changed after reload");
      }
    }
    expect(jar.unrest).toBe(0);
    return peak;
  }
  expect(amplitude(8)).toBe(0);
  const first = amplitude(9);
  expect(first).toBeGreaterThan(0.003);
  expect(amplitude(12)).toBeGreaterThan(first * 1.8);
  const old = JSON.parse(JSON.stringify(jar.save()));
  old.jellies[0].motion.pop();
  jar.load(old);
  expect(j.ripe![0]).toBe(0);
});

it("pushes neighbours out gently, keeps their room inside the glass and clears ripeness on reuse", () => {
  const jar = makeJar(0),
    j = jar.jellies;
  jar.load({ version: 1, jellies: [circle(10, -0.12, 0.34), circle(3, 0.32, 0.22), circle(5, 0, 0.88)] });
  jar.step(4, quiet);
  jar.ripen!(1, 1);
  jar.burst!(1);
  expect(j.ripe![1]).toBe(0);
  expect(j.id[1]).toBeTruthy();
  jar.ripen!(0, 1);
  const before = j.y[2];
  jar.burst!(0);
  expect(j.id[0]).toBe(0);
  expect(j.vx[1]).toBeGreaterThan(0);
  expect(j.shiver![1]).toBeGreaterThan(0);
  expect(j.vy[2]).toBeGreaterThan(0);
  expect(j.vy[2]).toBeLessThan(0.25);
  jar.step(6, (e) => expect(e.kind).not.toBe("out"));
  expect(j.y[2]).toBeLessThan(before - 0.2);
  expect(jar.unrest).toBe(0);
  expect(jar.hold(10, 0)).toBe(0);
  expect(j.ripe![0]).toBe(0);
});

it("settles after a failed squeeze instead of bouncing up to try the same gap again", () => {
  const jar = makeJar(0);
  jar.load({ version: 1, jellies: [circle(5, 0.31, 0.165), circle(5, -0.31, 0.165), circle(6, 0, 0.35)] });
  jar.step(6, quiet);
  expect(jar.unrest).toBe(0);
});
