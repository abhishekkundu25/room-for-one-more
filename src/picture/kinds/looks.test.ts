import { expect, test } from "vitest";
import { KINDS } from "../../contract";
import { LOOKS, WILD, GOLD } from "./looks";

test("each kind has a name, a mould, a filling and a temper within bounds", () => {
  expect(LOOKS).toHaveLength(KINDS);
  expect(new Set(LOOKS.map(l => l.name)).size).toBe(KINDS);
  expect(new Set(LOOKS.map(l => l.inside)).size).toBe(6);
  for (const l of [...LOOKS, WILD, GOLD]) {
    expect(l.name.length).toBeGreaterThan(0);
    for (const n of [...l.tint, ...l.insideTint, l.cloud, l.lift, l.notice, l.eyes.apart, l.eyes.size]) {
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThanOrEqual(1);
    }
    expect(Number.isInteger(l.ridges)).toBe(true);
    expect(l.ridges).toBeGreaterThanOrEqual(0);
    expect(l.ridges).toBeLessThanOrEqual(16);
    expect(l.deep).toBeGreaterThanOrEqual(0);
    expect(l.deep).toBeLessThanOrEqual(.1);
    expect(l.deep === 0).toBe(l.ridges === 0);
    expect(l.eyes.apart).toBeGreaterThan(l.eyes.size * 2.6);
    expect(Math.abs(l.eyes.up) + l.eyes.size).toBeLessThan(.4);
    expect(l.notice).toBeGreaterThan(0);
    expect(l.linger).toBeGreaterThan(1.6 * l.notice);
    expect(l.linger).toBeLessThan(3);
  }
});

// Full-strength protan and deutan transforms (Machado et al.). Check the
// transmitted light in linear RGB, separately from the rendered phone samples.
const views = [
  [[1,0,0],[0,1,0],[0,0,1]],
  [[.152,1.053,-.205],[.115,.786,.099],[-.004,-.048,1.052]],
  [[.367,.861,-.228],[.280,.673,.047],[-.012,.043,.969]],
];
test("all pairs separate by light or by both filling and mould, even at equal size", () => {
  for (const view of views) {
    const rgb = LOOKS.map(({ tint: [r,g,b] }) => view.map(([x,y,z]) => Math.min(1, Math.max(0,x*r+y*g+z*b))));
    for (const [i, a] of LOOKS.entries()) {
      for (let j = 0; j < i; j++) {
        const b = LOOKS[j];
        const distance = Math.hypot(...rgb[i].map((c,k) => c-rgb[j][k]));
        const form = a.inside !== b.inside && Math.abs(a.ridges-b.ridges) >= 3;
        expect(distance >= .2 || form, a.name + " / " + b.name).toBe(true);
      }
    }
  }
});
