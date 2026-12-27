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
