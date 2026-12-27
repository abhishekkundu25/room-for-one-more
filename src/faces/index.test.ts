import { getHeapStatistics } from "node:v8";
import { expect, test } from "vitest";
import { JAR, KINDS, MOST, RADIUS, RING, type Jellies } from "../contract";
import { makeFaces } from "./index";

function scene(end: number) {
  const floats = () => new Float32Array(MOST);
  const j = {
    end, id: Int32Array.from({length: MOST}, (_,i) => i < end ? i+1 : 0),
    guest: new Uint8Array(MOST), bands: [{slot: -1, x: 0, y: 0}, {slot: -1, x: 0, y: 0}],
    poke: floats(), shiver: floats(), fingerX: 0, fingerY: 0,
    kind: new Int8Array(MOST), ring: new Float32Array(MOST * RING * 2),
    x: floats(), y: floats(), vx: floats(), vy: floats(), turn: floats(), age: floats(),
    press: floats(), melt: floats(), mate: new Int16Array(MOST).fill(-1), place: new Uint8Array(MOST).fill(2),
  } satisfies Jellies;
  const faces = makeFaces();
  function advance(frames: number, danger = 0) {
    for (let n = 0; n < frames; n++) {
      for (let i = 0; i < end; i++) j.age[i] += 1/60;
      faces.step(1/60, j, danger);
    }
  }
  return { j, faces, advance, now: faces.now };
}

test("breathes in sleep, notices nearby motion and settles back to sleep", () => {
  const { j, advance, now } = scene(3);
  j.x.set([-.4, -.23, .4]);
  advance(30);
  const first = now[0].lookY;
  advance(60);
  expect(now[0].lookY).not.toBeCloseTo(first);
  j.vy[1] = -.7;
  advance(22);
  expect(now[0].open).toBeGreaterThan(.9);
  expect(now[2].open).toBeLessThan(.04);
  j.vy[1] = 0;
  advance(240);
  expect(now[0].open).toBeLessThan(.04);
});

test("follows the hand at individual speeds and squints under pressure", () => {
  const { j, advance, now } = scene(4);
  j.place[3] = 0;
  j.kind[2] = 10;
  j.y[3] = 1.4;
  j.x[3] = -.4;
  advance(3);
  expect(now[1].open).toBeGreaterThan(now[0].open);
  advance(40);
  expect(now[0].lookX).toBeLessThan(-.2);
  expect(now[0].lookY).toBeGreaterThan(.9);
  expect(now[2].open).toBeLessThan(.5);
  j.x[3] = .4;
  j.press[0] = 1;
  advance(20);
  expect(now[0].squint).toBeGreaterThan(.9);
  expect(now[0].lookX).toBeGreaterThan(.2);
});

test.each([0,1])("a landing in slot %i startles the one below immediately", slot => {
  const { j, advance, faces, now } = scene(3);
  j.y[slot] = 2 * RADIUS[0];
  j.x[2] = .4;
  faces.hear({ kind: "land", slot, x: 0, y: j.y[slot], force: 1 });
  advance(1);
  expect(now[1-slot].wide).toBe(1);
  expect(now[2].wide).toBe(0);
  j.id[1-slot] = 4;
  advance(1);
  expect(now[1-slot].wide).toBe(0);
  advance(22);
  expect(now[slot].wide).toBe(0);
});

test("mates look at each other and their successor opens, blinks, opens", () => {
  const { j, advance, faces, now } = scene(2);
  j.mate.set([1,0]);
  j.x.set([-.06,.06]);
  advance(6);
  expect(now[0].lookX).toBeGreaterThan(.9);
  expect(now[1].lookX).toBeLessThan(-.9);
  j.id.set([3,0]);
  j.mate.fill(-1);
  j.kind[0] = 1;
  faces.hear({ kind: "merge", of: 0, slot: 0, x: 0, y: 0 });
  advance(2);
  expect(now[0].open).toBeLessThan(.1);
  advance(8);
  expect(now[0].open).toBeGreaterThan(.9);
  advance(7);
  expect(now[0].open).toBeLessThan(.1);
  advance(7);
  expect(now[0].open).toBeGreaterThan(.9);
});

test("a high pile in the middle leaves everyone's attention on the hand", () => {
  const { j, advance, now } = scene(3);
  j.place[2] = 0;
  j.kind[1] = 10;
  j.x.set([0, -.08, .4]);
  j.y.set([.5, JAR.rim, 1.4]);
  advance(25, .9);
  expect(now[0].lookX).toBeGreaterThan(.3);
});

test("everyone looks past the hand to the rim and down at the fallen one", () => {
  const { j, advance, faces, now } = scene(4);
  j.x.set([0,.46,-.3,-.1]);
  j.kind[3] = 10;
  j.press[3] = 1;
  j.y.set([.6,JAR.rim,1.4,.4]);
  j.place[2] = 0;
  advance(15,.9);
  expect(now[0].lookX).toBeGreaterThan(.4);
  expect(now[2].lookX).toBeGreaterThan(.8);
  j.place[1] = 3;
  j.x[1] = .58;
  j.y[1] = .07;
  faces.hear({ kind: "over", slot: 1, best: 0, total: 0, largest: 0, isBest: false });
  advance(240);
  expect(now[0].lookY).toBeLessThan(-.6);
  expect(now[3].lookY).toBeLessThan(-.3);
  expect(now[3].open).toBeGreaterThan(.95);
  expect(now[3].squint).toBeLessThan(.1);
  expect(now[1].lookX).toBeLessThan(-.5);
});

test("the hand looks at first contact, trails a flick, then swings back", () => {
  const { j, advance, now } = scene(2);
  j.place[0] = 0;
  j.y[0] = 1.4;
  j.x[0] = -.3;
  advance(30);
  expect(now[0].lookY).toBeLessThan(-.94);
  expect(Math.abs(now[0].lookX)).toBeLessThan(.01);
  j.x[0] = .2;
  advance(1);
  expect(now[0].lookX).toBeLessThan(-.2);
  advance(6);
  expect(now[0].lookX).toBeGreaterThan(.01);
  j.ring.set([.16, 1.24], RING * 2);
  advance(30);
  expect(now[0].lookX).toBeLessThan(-.2);
  expect(now[0].lookY).toBeLessThan(-.8);
});

test.each(["floor", "pile", "pile near a spill"])("squeezes shut before hitting the %s, then reopens", surface => {
  const { j, advance, now, faces } = scene(3);
  const top = surface === "floor" ? 0 : .5;
  const danger = surface === "pile near a spill" ? .9 : 0;
  if (danger) {
    j.x[2] = .46;
    j.y[2] = JAR.rim;
  }
  j.ring.set([0, top], RING * 2);
  j.place[0] = 1;
  j.y[0] = top + RADIUS[0] + .4;
  j.vy[0] = -2;
  advance(5);
  expect(now[0].open).toBeGreaterThan(.9);
  for (let n = 4; n > 0; n--) {
    j.y[0] = top + RADIUS[0] + 2 * n / 60;
    advance(1, danger);
  }
  expect(now[0].open).toBeLessThan(.1);
  j.place[0] = 2;
  j.vy[0] = 0;
  faces.hear({ kind: "land", slot: 0, x: 0, y: j.y[0], force: .9 });
  j.shiver[0] = .9;
  advance(7);
  expect(now[0].open).toBeGreaterThan(.8);
  advance(3);
  expect(now[0].open).toBeGreaterThan(.9);
});

test("only the poked jelly squints and follows the finger, then resumes watching the spill", () => {
  const { j, advance, now } = scene(3);
  j.x.set([0, -.3, .6]);
  j.y.set([.55, .5, .07]);
  j.place[2] = 3;
  advance(25);
  j.press[0] = j.poke[0] = 1;
  j.fingerX = -.04;
  j.fingerY = .59;
  advance(5);
  expect(now[0].squint).toBeGreaterThan(.8);
  expect(now[1].squint).toBeLessThan(.1);
  advance(14);
  expect(now[0].lookX).toBeLessThan(-.5);
  expect(now[0].lookY).toBeGreaterThan(.5);
  expect(now[0].squint).toBeLessThan(.4);
  j.fingerX = .04;
  advance(10);
  expect(now[0].lookX).toBeGreaterThan(.5);
  j.press[0] = j.poke[0] = 0;
  advance(4);
  expect(now[0].lookY).toBeGreaterThan(.4);
  advance(35);
  expect(now[0].lookY).toBeLessThan(-.5);
});

test("a passing shiver blinks each pair of eyes once in order and lets them sleep", () => {
  const { j, advance, now } = scene(4);
  j.place[3] = 0;
  j.y[3] = 1.4;
  advance(28);
  const closed = [-1, -1, -1];
  for (let frame = 0; frame < 36; frame++) {
    if (frame % 3 === 0 && frame < 9) j.shiver[frame / 3] = .65 ** (1 + frame / 3);
    advance(1);
    for (let i = 0; i < 3; i++) {
      if (now[i].open < .16 && closed[i] < 0) closed[i] = frame;
      if (frame > 18) expect(now[i].open).toBeGreaterThan(.8);
    }
  }
  expect(closed[0]).toBeGreaterThanOrEqual(0);
  expect(closed[1]).toBeGreaterThan(closed[0]);
  expect(closed[2]).toBeGreaterThan(closed[1]);
  j.shiver.fill(0);
  advance(260);
  expect(now[0].open).toBeLessThan(.04);
});

test("in a float even sleepy eyes wake, find a match or look around, then close at the bang", () => {
  const { j, advance, faces, now } = scene(4);
  j.kind.set([10, 10, 2, 4]);
  j.x.set([-.3, .3, 0, .05]);
  j.y.set([.35, .35, .62, .8]);
  j.press.fill(1);
  advance(90);
  faces.hear({ kind: "float", on: true, seconds: 7, merges: 0 });
  j.shiver.fill(.52);
  advance(8);
  for (const f of now.slice(0, 4)) expect(f.open).toBeGreaterThan(.95);
  advance(14);
  expect(now[0].lookX).toBeGreaterThan(.8);
  expect(now[1].lookX).toBeLessThan(-.8);
  const x = now[2].lookX, y = now[2].lookY;
  advance(43);
  expect(Math.hypot(now[2].lookX - x, now[2].lookY - y)).toBeGreaterThan(.25);
  for (const f of now.slice(0, 4)) {
    expect(f.wide).toBeGreaterThan(.5);
    expect(f.squint).toBeLessThan(.15);
  }
  faces.hear({ kind: "float", on: false, seconds: 0, merges: 0 });
  advance(4);
  for (const f of now.slice(0, 4)) expect(f.open).toBeLessThan(.05);
  advance(20);
  expect(now[2].open).toBeGreaterThan(.8);
  advance(240);
  expect(now[2].open).toBeLessThan(.04);
});

test("both riders follow their own fingers, lead a throw and turn heads until the throw is over", () => {
  const { j, advance, faces, now } = scene(4);
  j.kind.set([0, 1, 2, 2]);
  j.x.set([-.32, .3, 0, .18]);
  j.y.set([.45, .85, .45, .45]);
  faces.hear({ kind: "float", on: true, seconds: 7, merges: 0 });
  Object.assign(j.bands[0], { slot: 0, x: -.32, y: .8 });
  Object.assign(j.bands[1], { slot: 1, x: .04, y: .85 });
  j.vy[0] = 2;
  advance(15);
  expect(now[0].squint).toBeGreaterThan(.5);
  expect(now[0].lookY).toBeGreaterThan(.9);
  expect(now[1].lookX).toBeLessThan(-.9);
  j.bands[0].slot = -1;
  j.vy[0] = 0;
  j.vx[0] = 1.35;
  advance(10);
  expect(now[0].lookX).toBeGreaterThan(.9);
  expect(now[0].wide).toBeGreaterThan(.94);
  expect(now[0].squint).toBeLessThan(.08);
  expect(now[2].lookX).toBeLessThan(-.9);
  j.bands[1].slot = -1;
  j.vx[0] = 0;
  advance(33);
  expect(now[2].lookX).toBeGreaterThan(.8);
});

test("Wild catches any free eye but the hand and a melting pair are already spoken for", () => {
  const { j, advance, faces, now } = scene(5);
  j.guest[1] = 1;
  j.x.set([0, -.32, .15, .3, .2]);
  j.kind[1] = 3;
  j.place[2] = 0;
  j.mate.set([4, 3], 3);
  faces.hear({ kind: "float", on: true, seconds: 6, merges: 1 });
  advance(18);
  expect(now[0].lookX).toBeLessThan(-.9);
  expect(now[1].lookX).toBeGreaterThan(.9);
  expect(now[3].lookX).toBeLessThan(-.9);
});

test("starting again during a float puts the first jelly back on landing watch", () => {
  const { j, advance, faces, now } = scene(2);
  faces.hear({ kind: "float", on: true, seconds: 7, merges: 0 });
  advance(20);
  j.end = 1;
  j.age[0] = 0;
  j.place[0] = 0;
  j.y[0] = 1.4;
  advance(20);
  expect(now[0].wide).toBe(0);
  expect(now[0].lookY).toBeLessThan(-.9);
});

function place(j: Jellies, slot: number, x: number, y: number, kind = 0, width = RADIUS[kind]) {
  j.kind[slot] = kind;
  j.x[slot] = x;
  j.y[slot] = y;
  for (let n = 0; n < RING; n++) {
    const t = n * Math.PI * 2 / RING, p = 2 * (slot * RING + n);
    j.ring[p] = x + width * Math.cos(t);
    j.ring[p + 1] = y + RADIUS[kind] * Math.sin(t);
  }
}

test("a quiet pair keep looking through a slow blink while their neighbour sleeps", () => {
  const { j, advance, now } = scene(3);
  place(j, 0, -RADIUS[3] - .01, .2, 3);
  place(j, 1, RADIUS[3] + .01, .2, 3);
  place(j, 2, -.14, .4);
  j.press[0] = 1;
  advance(200);
  let low = 1, high = 0, closing = 0;
  for (let frame = 0; frame < 360; frame++) {
    advance(1);
    expect(now[0].lookX).toBeGreaterThan(.98);
    expect(now[1].lookX).toBeLessThan(-.98);
    expect(now[0].squint).toBeLessThan(.2);
    expect(now[2].open).toBeLessThan(.04);
    low = Math.min(low, now[0].open);
    high = Math.max(high, now[0].open);
    if (now[0].open < .5) closing++;
  }
  expect(low).toBeLessThan(.15);
  expect(high).toBeGreaterThan(.72);
  expect(closing).toBeGreaterThan(8);
  expect(closing).toBeLessThan(50);
});

test("the two smallest clear skin gaps win, with no jelly in two pairs", () => {
  const { j, advance, now } = scene(7);
  const r = RADIUS[0];
  place(j, 0, -.14, .1);
  place(j, 1, -.14 + 2*r + .013, .1);
  place(j, 2, -.14 + 4*r + .017, .1);
  place(j, 3, -.08, .4);
  place(j, 4, .08, .4, 0, .075);
  place(j, 5, -.2, .8, 4, .195);
  place(j, 6, .2, .8, 4, .195);
  advance(90);
  expect(now[1].lookX).toBeGreaterThan(.9);
  expect(now[2].lookX).toBeLessThan(-.9);
  expect(now[5].lookX).toBeGreaterThan(.9);
  expect(now[6].lookX).toBeLessThan(-.9);
  for (const i of [0,3,4]) expect(now[i].open).toBeLessThan(.04);
});

test("a sliver of another skin, a wide gap or moving bodies do not promise a match", () => {
  const { j, advance, now } = scene(5);
  place(j, 0, -RADIUS[3] - .01, .25, 3);
  place(j, 1, RADIUS[3] + .01, .25, 3);
  place(j, 2, 0, .25 + RADIUS[0] - .003);
  place(j, 3, -1.4 * RADIUS[0], .8);
  place(j, 4, 1.4 * RADIUS[0], .8);
  advance(120);
  for (const f of now.slice(0, 5)) expect(f.open).toBeLessThan(.04);
  j.id[2] = 0;
  j.vx[0] = .06;
  advance(120);
  expect(now[1].open).toBeLessThan(.04);
  j.vx[0] = 0;
  j.guest[0] = 1;
  advance(90);
  expect(now[1].open).toBeLessThan(.04);
  j.guest[0] = 2;
  advance(90);
  expect(now[1].lookX).toBeLessThan(-.9);
});

test("the rim and the spill still command both members of a quiet pair", () => {
  const { j, advance, now } = scene(3);
  place(j, 0, -RADIUS[3] - .01, .25, 3);
  place(j, 1, RADIUS[3] + .01, .25, 3);
  place(j, 2, .46, JAR.rim);
  advance(90);
  expect(now[1].lookX).toBeLessThan(-.9);
  advance(16, .8);
  for (const f of now.slice(0,2)) expect(f.lookY).toBeGreaterThan(.8);
  j.place[2] = 3;
  j.y[2] = .07;
  advance(45);
  for (const f of now.slice(0,2)) {
    expect(f.lookX).toBeGreaterThan(.8);
    expect(f.open).toBeGreaterThan(.95);
  }
});

test("a jelly above the glass stays open under pressure, looks out and back, and relaxes below it", () => {
  const { j, advance, now } = scene(4);
  place(j, 0, -.05, JAR.rim - .48 * RADIUS[4], 4);
  place(j, 1, .33, JAR.rim - .23 * RADIUS[5], 5);
  place(j, 2, -.38, JAR.rim - .8 * RADIUS[2], 2);
  place(j, 3, 0, .5, 3);
  j.press.fill(1);
  advance(210);
  let outward = 0, inward = 0;
  for (let k = 0; k < 360; k++) {
    advance(1);
    for (const i of [0, 1]) {
      expect(now[i].open).toBeGreaterThan(.8);
      expect(now[i].squint).toBeLessThan(.15);
      expect(now[i].lookY).toBeLessThan(-.25);
    }
    expect(now[1].wide).toBeGreaterThan(now[0].wide);
    if (now[1].lookX > .45) outward++;
    if (now[1].lookX < -.7) inward++;
    expect(now[2].open).toBeLessThan(.04);
    expect(now[3].open).toBeLessThan(.04);
  }
  expect(outward).toBeGreaterThan(45);
  expect(inward).toBeGreaterThan(45);
  place(j, 1, .33, .65, 5);
  place(j, 2, -JAR.width / 2 + .2 * RADIUS[2], j.y[2], 2);
  advance(200);
  expect(now[1].open).toBeLessThan(.04);
  expect(now[2].open).toBeGreaterThan(.8);
  expect(now[2].wide).toBeGreaterThan(now[0].wide);
});

test("only two already awake neighbours glance at a high jelly before real danger", () => {
  const { j, advance, now } = scene(6);
  place(j, 0, .23, JAR.rim - .02, 2);
  place(j, 1, .23, 1.03, 1);
  place(j, 2, .05, 1.13, 0);
  place(j, 3, .4, 1.04, 3);
  place(j, 4, -.36, .5, 4);
  j.id[5] = 0;
  advance(220);
  for (let i = 1; i <= 4; i++) expect(now[i].open).toBeLessThan(.04);
  j.id[5] = 6;
  j.place[5] = 0;
  j.y[5] = 1.6;
  const glanced = new Set<number>();
  for (let k = 0; k < 360; k++) {
    j.x[5] = -.4 + .025 * Math.sin(k);
    advance(1);
    for (let i = 1; i <= 4; i++) {
      const dx = j.x[0] - j.x[i], dy = j.y[0] - j.y[i];
      if (now[i].open > .4 && now[i].lookX * dx + now[i].lookY * dy > .99 * Math.hypot(dx, dy)) glanced.add(i);
    }
  }
  expect([...glanced].sort()).toEqual([1, 2]);
  j.x[0] = .48;
  advance(18, .9);
  for (const i of [1,2,3,4,5]) {
    expect(now[i].open).toBeGreaterThan(.95);
    expect(now[i].lookX).toBeGreaterThan(.25);
  }
});

test("a full jar keeps the same faces and stays within a heap probe's noise after warmup", () => {
  const { j, faces, now, advance } = scene(MOST);
  const original = now.slice();
  for (let i = 0; i < MOST; i++) {
    j.kind[i] = i % KINDS;
    j.x[i] = (i % 10) / 10 - .5;
    j.y[i] = Math.floor(i/10) * .15;
    j.press[i] = i / MOST;
    j.vx[i] = i % 5 === 0 ? .3 : 0;
  }
  advance(3000);
  let least = Infinity;
  for (let n = 0; n < 5; n++) {
    const start = getHeapStatistics().used_heap_size;
    advance(1000);
    const growth = getHeapStatistics().used_heap_size - start;
    if (growth >= 0) least = Math.min(least, growth);
  }
  expect(least).toBeLessThan(8192);
  expect(now.length).toBe(MOST);
  for (let i = 0; i < MOST; i++) {
    expect(faces.now[i]).toBe(original[i]);
    const f = now[i];
    for (const v of [f.open, f.squint, f.wide, Math.abs(f.lookX), Math.abs(f.lookY)]) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
  }
});

test("a minute at rest leaves at least seven in ten asleep and gives different characters turns", () => {
  const { j, now, advance } = scene(11);
  for (let i = 0; i < 11; i++) place(j, i, (i % 4 - 1.5) * .21, .2 + Math.floor(i / 4) * .3, i);
  let acting = false;
  const starts: number[] = [];
  let prior = -1;
  for (let frame = 0; frame < 3600; frame++) {
    advance(1);
    const active = now.slice(0, 11).flatMap((face, i) =>
      face.open > .06 || face.mouth! > .03 || face.warmth! > .03 || Math.abs(face.lookX) > .08 ? [i] : []);
    expect(active.length).toBeLessThanOrEqual(3);
    if (active.length && !acting) {
      starts.push(frame);
      expect(active).not.toContain(prior);
      prior = active[0];
    }
    acting = active.length > 0;
  }
  expect(starts.length).toBeGreaterThanOrEqual(6);
  for (let n = 1; n < starts.length; n++) {
    expect(starts[n] - starts[n-1]).toBeGreaterThanOrEqual(290);
    expect(starts[n] - starts[n-1]).toBeLessThanOrEqual(610);
  }
});

test("a spill interrupts even a full cast in one frame and leaves the eye springs intact", () => {
  const { j, now, advance } = scene(7);
  for (let i = 0; i < 7; i++) place(j, i, (i - 3) * .12, .4, 1);
  j.poke.fill(1);
  advance(6);
  expect(now.filter(f => f.mouth! > .9)).toHaveLength(3);
  j.poke.fill(0);
  j.place[6] = 3;
  advance(1);
  for (const face of now.slice(0, 7)) {
    expect(face.mouth).toBe(0);
    expect(face.warmth).toBe(0);
    expect(face.wink).toBe(0);
  }
  advance(28);
  expect(now[0].lookX).toBeGreaterThan(.95);
});

test("Pip screams on the way down, Minty keeps a level gaze and Wild mirrors its mate", () => {
  const { j, now, advance } = scene(3);
  place(j, 0, -.2, .6, 0);
  place(j, 1, .2, .6, 4);
  place(j, 2, 0, .41, 1);
  j.place[0] = j.place[1] = 1;
  j.vy[0] = j.vy[1] = -2;
  advance(13);
  expect(now[0].gape).toBeGreaterThan(.9);
  expect(now[0].open).toBeLessThan(.05);
  expect(now[1].mouth).toBe(0);
  expect(now[1].open).toBeCloseTo(.37);
  j.guest[0] = 1;
  j.place[0] = 2;
  j.mate[0] = 2;
  j.mate[2] = 0;
  advance(7);
  expect(now[0].smile).toBeGreaterThan(.9);
  expect(now[0].gape).toBeCloseTo(now[2].gape!);
  j.id[0] = 44;
  j.guest[0] = 0;
  j.mate.fill(-1);
  advance(1);
  expect(now[0].mouth).toBe(0);
});

test("a squeeze draws a glare, then lets the same jelly doze under the weight", () => {
  const { j, now, advance } = scene(1);
  place(j, 0, 0, .5, 8);
  advance(190);
  j.press[0] = 1;
  advance(24);
  expect(now[0].lid).toBeGreaterThan(.9);
  expect(now[0].smile).toBeLessThan(-.8);
  expect(now[0].lookY).toBeGreaterThan(.9);
  advance(105);
  expect(now[0].mouth).toBe(0);
  expect(now[0].open).toBeLessThan(.05);
});

test("Cloud Nine briefly draws quiet looks in a float, until a finger takes over", () => {
  const { j, faces, now, advance } = scene(3);
  place(j, 0, -.29, .5, 10);
  place(j, 1, .24, .5, 2);
  place(j, 2, .26, .79, 1);
  faces.hear({ kind: "float", on: true, seconds: 7, merges: 0 });
  advance(66);
  expect(now[0].smile).toBeGreaterThan(.5);
  expect(now[1].lookX).toBeLessThan(-.9);
  expect(now[2].lookX).toBeLessThan(-.7);
  Object.assign(j.bands[0], { slot: 1, x: .43, y: .5 });
  advance(12);
  expect(now[0].mouth).toBe(0);
  expect(now[1].lookX).toBeGreaterThan(.9);
});

test("Gold notices its last chance and loses the expression when it turns ordinary", () => {
  const { j, faces, now, advance } = scene(2);
  j.guest[1] = 2;
  advance(5);
  for (let k = 0; k < 8; k++) {
    faces.hear({ kind: "drop", of: 0, x: 0 });
    advance(15);
  }
  advance(47);
  expect(now[1].lid).toBeLessThan(-.9);
  expect(now[1].smile).toBeLessThan(-.7);
  j.guest[1] = 0;
  advance(1);
  expect(now[1].mouth).toBe(0);
});
