import { expect, it } from "vitest";
import { makeJar } from "../jar/index.ts";
import { makeJuice } from "./index.ts";

it("splashes from a real seam in both directions, wets the skin and leaves a pool that drains", () => {
  const jar = makeJar(19),
    j = jar.jellies,
    juice = makeJuice(39);
  let at = 0;
  for (let n = 0; n < 2; n++) {
    jar.hold(7, 0);
    jar.drop();
    for (let frame = 0; frame < 90; frame++) {
      jar.step(1 / 60, (e) => {
        juice.hear(e, j);
        if (e.kind === "melt") at = juice.end;
      });
      juice.step(1 / 60, j, false);
    }
  }
  expect(at).toBeGreaterThan(0);
  expect(juice.end).toBeGreaterThan(at);
  const seen = juice.x.slice(0, juice.end);
  expect(Math.min(...seen)).toBeLessThan(-0.1);
  expect(Math.max(...seen)).toBeGreaterThan(0.1);
  expect(juice.y.slice(0, juice.end).some((y) => y > 0.16)).toBe(true);
  const before = jar.save();
  juice.step(1.5, j, false);
  expect(juice.y.slice(0, juice.end).some((y) => y < 0.025)).toBe(true);
  juice.step(3, j, false);
  expect(juice.end).toBe(0);
  expect(jar.save()).toEqual(before);
});

it("lifts a pool into beads, then splashes back down, with bounded storage and reproducible motion", () => {
  const j = makeJar(1).jellies,
    juice = makeJuice(17);
  function spray() {
    for (let n = 0; n < 10; n++) juice.hear({ kind: "merge", slot: -1, of: 7, x: 0, y: 0.5 }, j);
    juice.step(2, j, false);
  }
  spray();
  expect(juice.end).toBe(600);
  const pool = juice.y.slice();
  expect(pool.reduce((a, b) => a + b) / 600).toBeLessThan(0.14);
  juice.step(1.5, j, true);
  expect(juice.y.reduce((a, b) => a + b) / 600).toBeGreaterThan(0.2);
  expect(juice.x.every((x) => Math.abs(x) < 0.5)).toBe(true);
  expect(juice.y.every((y) => y >= 0 && y <= 1.64)).toBe(true);
  juice.step(1.5, j, false);
  expect(juice.y.reduce((a, b) => a + b) / 600).toBeLessThan(0.14);
  juice.clear();
  expect(juice.end).toBe(0);
  spray();
  expect(juice.y).toEqual(pool);
});
it("keeps ordinary merges dry, splashes on gold or chain four, and never pays twice", () => {
  const j = makeJar(1).jellies,
    juice = makeJuice(3);
  const merge = { kind: "merge" as const, of: 2, slot: 0, x: 0, y: 0.4 };
  const score = { kind: "score" as const, of: 2, gain: 5, total: 8, chain: 3, x: 0, y: 0.4 };
  juice.hear({ kind: "melt", a: 0, b: 1, x: 0, y: 0.4 }, j);
  juice.hear(merge, j);
  juice.hear(score, j);
  expect(juice.end).toBe(0);
  juice.hear(merge, j);
  juice.hear({ ...score, chain: 4 }, j);
  const small = juice.end;
  expect(small).toBeGreaterThan(0);
  juice.hear({ ...merge, guest: 2 }, j);
  const gold = juice.end;
  expect(gold).toBeGreaterThan(2 * small);
  juice.hear({ ...score, chain: 4 }, j);
  juice.hear(merge, j);
  juice.hear({ ...score, chain: 5 }, j);
  juice.hear({ kind: "float", on: true, seconds: 7, merges: 0 }, j);
  juice.hear(merge, j);
  juice.hear({ ...score, chain: 4 }, j);
  juice.hear({ ...merge, of: 6 }, j);
  expect(juice.end).toBe(gold);
});

it("drenches the pile and front glass separately, then drains the deep pool before six seconds", () => {
  const jar = makeJar(3),
    j = jar.jellies,
    juice = makeJuice(22);
  for (const [kind, x] of [[10, -0.12], [5, 0.32], [2, 0.04], [4, -0.32]]) {
    jar.hold(kind, x);
    jar.drop();
    jar.step(3, () => {});
  }
  const event = { kind: "burst" as const, slot: 0, x: j.x[0], y: j.y[0], gain: 1 };
  jar.burst!(0);
  juice.hear(event, j);
  expect(juice.end).toBe(600);
  expect(new Set(juice.kind).size).toBeGreaterThanOrEqual(5);
  const front = juice.front!;
  expect(front.filter(Boolean).length).toBe(480);
  const wet = new Set();
  for (let frame = 1; frame <= 360; frame++) {
    jar.step(1 / 60, () => {});
    juice.step(1 / 60, j, false);
    if (frame <= 120) {
      for (let k = 1; k < j.end; k++) {
        if (wet.has(k)) continue;
        for (let i = 0; i < juice.end; i++) {
          if (front[i]) continue;
          for (let p = k * 48; p < k * 48 + 48; p += 2) {
            if (Math.hypot(j.ring[p] - juice.x[i], j.ring[p + 1] - juice.y[i]) < 0.023) wet.add(k);
          }
        }
      }
    }
    if (frame === 36) {
      expect(Math.max(...juice.y)).toBeGreaterThan(1);
      expect(Math.min(...juice.x)).toBeLessThan(-0.4);
      expect(Math.max(...juice.x)).toBeGreaterThan(0.4);
    }
    if (frame === 120) expect(juice.y.filter((v) => v > 0.15).length).toBeGreaterThan(300);
    if (frame === 240) {
      const pool = juice.y.slice(0, juice.end);
      expect(pool.filter((v) => v < 0.15).length).toBeGreaterThan(420);
      expect(pool.filter((v) => v > 0.06 && v < 0.15).length).toBeGreaterThan(40);
    }
    if (frame === 300) expect(juice.end).toBeGreaterThan(0);
  }
  expect(wet.size).toBe(3);
  expect(juice.end).toBe(0);
  juice.hear({ kind: "merge", slot: -1, x: 0, y: 0.5, of: 7 }, j);
  expect(front.slice(0, juice.end).some(Boolean)).toBe(false);
});
