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

it("can slide back from the rounded lip or cross it and land on the table", () => {
  for (const start of [0.445, 0.475]) {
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
  jar.load({ version: 1, jellies: [circle(6, RADIUS[6] - 0.5, RADIUS[6]), circle(9, 0.5 - RADIUS[9], RADIUS[9])] });
  jar.step(2, quiet);
  const i = jar.hold(0, RADIUS[6] - RADIUS[9]);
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
  expect(j.y[i]).toBeLessThan(0.08);
});
