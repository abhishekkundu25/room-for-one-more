import { describe, expect, it } from "vitest";
import { pace } from "./pace";

// A device that needs `cost` ms for a picture at full density, on a screen with 60 refreshes a second.
function run(quality: ReturnType<typeof pace>, seconds: number, cost: (time: number) => number, full = 2, steady: (time: number) => boolean = () => true) {
  const changes: [number, number][] = [];
  for (let time = 0; time < seconds;) {
    const dt = Math.max(1, Math.ceil(cost(time) * quality.share ** 2 / 16.7)) / 60;
    time += dt;
    if (quality.took(dt, steady(time), full)) changes.push([time, quality.share]);
  }
  return changes;
}

describe("sharpness", () => {
  it("stays on a fast device, also with a hitch now and then", () => {
    expect(run(pace(), 200, t => Math.floor(t * 60) % 40 === 0 ? 40 : 6)).toEqual([]);
  });

  it("steps down within two seconds and settles where the device keeps up", () => {
    const quality = pace(), changes = run(quality, 15, () => 28);
    expect(changes[0][0]).toBeLessThan(2);
    expect(quality.share).toBe(.75);
    expect(changes.length).toBe(1);
  });

  it("tries the way up once and never flips back and forth", () => {
    const quality = pace(), changes = run(quality, 900, () => 28);
    expect(changes.map(c => c[1])).toEqual([.75, 1, .75]);
    expect(changes[1][0]).toBeGreaterThan(20);
  });

  it("comes back after a passing load", () => {
    const quality = pace();
    run(quality, 120, t => t < 4 ? 40 : 5);
    expect(quality.share).toBe(1);
  });

  it("waits until a float or a drag is over", () => {
    const changes = run(pace(), 15, () => 28, 2, t => t > 9);
    expect(changes[0][0]).toBeGreaterThan(9);
    expect(changes[0][0]).toBeLessThan(9.1);
  });

  it("goes below the density of a plain screen, but not far", () => {
    const quality = pace();
    run(quality, 15, () => 28, 1);
    expect(quality.share).toBe(.75);
    run(quality, 15, () => 90, 1);
    expect(quality.share).toBe(.75);
  });

  it("returns to the sharp picture for good when pixels are not the reason", () => {
    const quality = pace();
    let changes = 0;
    // A phone that saves power shows 30 pictures a second, whatever is drawn.
    for (let i = 0; i < 9000; i++) if (quality.took(1 / 30, true, 2)) changes++;
    expect(quality.share).toBe(1);
    expect(changes).toBe(5);
  });
});
