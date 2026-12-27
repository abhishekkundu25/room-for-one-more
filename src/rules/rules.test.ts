import { describe, expect, it } from "vitest";
import { makeJar } from "../jar/index.ts";
import { JAR, RADIUS, RING, type GameEvent, type JarEvent, type Keep, type MakeJar } from "../contract.ts";
import { flat } from "./flat.ts";
import { makeGame } from "./index.ts";

function memory(): Keep {
  const entries = new Map<string, string>();
  return { get: name => entries.get(name) ?? null, set: (name, value) => entries.set(name, value) };
}

const today = () => new Date(2026, 11, 27);
const ignore = () => {};
const merge = (of: number): JarEvent => ({ kind: "merge", of, slot: of < 10 ? 0 : -1, x: 0, y: .5 });
const out: JarEvent = { kind: "out", slot: 2, side: -1 };

function scene(keep = memory()) {
  const events: GameEvent[] = [], input: JarEvent[] = [];
  const pulls: number[] = [];
  let top = 0;
  const scripted: MakeJar = seed => ({
    ...flat(seed),
    get top() { return top; },
    step(_, hear) { for (const e of input.splice(0)) hear(e); },
    pull(_, __, strength) { pulls.push(strength); },
  });
  const game = makeGame(scripted, keep, today);
  function step(seconds: number, ...next: JarEvent[]) {
    input.push(...next);
    game.step(seconds, e => events.push(e));
  }
  return { game, events, step, pulls, pile(y: number) { top = y; } };
}

describe("hand", () => {
  it("opens ready, ignores another tap and refills exactly at .45, even on a slow frame", () => {
    const { game, step, events } = scene();
    const { state } = game, next = state.next;
    expect(state).toMatchObject({ mode: "free", phase: "ready", drops: 0 });
    game.aim(2);
    game.drop();
    game.drop();
    step(.449);
    expect(state.phase).toBe("falling");
    step(.001);
    expect(state).toMatchObject({ phase: "ready", drops: 1, holds: next });
    expect(events.map(e => e.kind)).toEqual(["ready", "drop", "ready"]);
  });

  it("keeps small jellies in the late preview and deals the same order at either pace", () => {
    function tail(delay: number) {
      const { game, step } = scene();
      game.start("today");
      const draws = [];
      for (let n = 1; n <= 350; n++) {
        if (n >= 150) draws.push(game.state.holds);
        game.drop();
        game.jar.clear();
        step(delay);
      }
      return draws;
    }
    const fast = tail(.45);
    expect(fast).toEqual(tail(2.5));
    expect(new Set(fast)).toEqual(new Set([0, 1, 2, 3, 4]));
    expect(fast.filter(k => k >= 3).length).toBeGreaterThan(.5 * fast.length);
  });

  it("uses the local date each time Today starts and deals only the five small kinds", () => {
    function order(hour: number, day = 23) {
      const game = makeGame(flat, memory(), () => new Date(2026, 3, day, hour));
      game.start("today");
      return Array.from({ length: 20 }, () => {
        const of = game.state.holds;
        game.drop();
        game.step(.45, ignore);
        return of;
      });
    }
    expect(order(0)).toEqual(order(23));
    expect(order(0)).not.toEqual(order(0, 24));
    expect(order(0).every(k => k >= 0 && k <= 4)).toBe(true);
  });
});

describe("what stays", () => {
  it("restores a real pile, the hand, score and future order even after midnight", () => {
    const keep = memory();
    const original = makeGame(flat, keep, today);
    original.start("today");
    for (let n = 0; n < 6; n++) {
      original.aim(-.5);
      original.drop();
      original.step(2, ignore);
    }
    const copy = makeGame(flat, keep, () => new Date(2026, 11, 28));
    expect(copy.state.total).toBeGreaterThan(0);
    expect(copy.state).toEqual(original.state);
    expect(copy.jar.save().jellies.map(j => j.kind)).toEqual(original.jar.save().jellies.map(j => j.kind));
    for (let n = 0; n < 8; n++) {
      original.drop();
      copy.drop();
      original.step(.45, ignore);
      copy.step(.45, ignore);
      expect(copy.state.next).toBe(original.state.next);
    }
  });

  it("restores the soft jar and follows the same drops from the saved frame", () => {
    const keep = memory();
    const g = makeGame(makeJar, keep, today);
    g.start("today");
    for (let n = 0; n < 8; n++) {
      g.aim(.18 * ((n % 3) - 1));
      g.drop();
      g.step(.45, ignore);
    }
    const copy = makeGame(makeJar, keep, today);
    for (const game of [g, copy]) {
      game.aim(-.19);
      game.drop();
      game.step(.9, ignore);
    }
    expect(copy.jar.save()).toEqual(g.jar.save());
    expect(copy.state.next).toBe(g.state.next);
    expect(copy.state.total).toBe(g.state.total);
  });

  it("does not duplicate a dropped jelly on reload", () => {
    const keep = memory(), g = makeGame(flat, keep, today);
    g.drop();
    const copy = makeGame(flat, keep, today);
    expect(copy.state.phase).toBe("falling");
    copy.step(.45, ignore);
    expect(copy.state.holds).toBe(g.state.next);
    expect(copy.jar.save().jellies).toHaveLength(1);
  });

  it("starts fresh for broken, obsolete or inaccessible storage", () => {
    for (const bad of ["{", "null", '{"version":0}', '{"version":1,"made":[]}', "[]"]) {
      const g = makeGame(flat, { get: () => bad, set: ignore }, today);
      expect(g.state).toMatchObject({ phase: "ready", mode: "free", drops: 0 });
    }
    function denied(): never { throw Error("storage unavailable"); }
    const g = makeGame(flat, { get: denied, set: denied }, today);
    g.drop();
    expect(g.state.drops).toBe(1);
  });

  it("starts a new game in the same mode after a loss and keeps discoveries and the best", () => {
    const keep = memory(), a = scene(keep);
    a.game.start("today");
    a.game.drop();
    a.step(1, merge(6), out);
    expect(a.game.state.phase).toBe("over");
    const b = scene(keep);
    expect(b.game.state).toMatchObject({ phase: "ready", total: 0, drops: 0, best: a.game.state.total, mode: "today" });
    expect(b.game.state.made[7]).toBe(1);
    b.step(1, merge(6), out);
    expect(b.events.some(e => e.kind === "found")).toBe(false);
    expect(b.events.at(-1)).toMatchObject({ kind: "over", isBest: false });
  });
});

describe("a run", () => {
  it("rewards each link and larger kinds, and resets the chain on a real drop", () => {
    const { game, events, step } = scene();
    game.drop();
    step(.5, merge(2), merge(2));
    game.drop();
    step(.1, merge(3));
    const scores = events.filter(e => e.kind === "score");
    expect(scores.map(e => e.chain)).toEqual([1, 2, 1]);
    expect(scores[1].gain).toBeGreaterThan(scores[0].gain);
    expect(scores[2].gain).toBeGreaterThan(scores[0].gain);
    expect(scores.reduce((n, e) => n + e.gain, 0)).toBe(game.state.total);
    expect(events.filter(e => e.kind === "found").map(e => e.of)).toEqual([3, 4]);
  });

  it("warns of height and the rim but only a fall ends play, after the last chain", () => {
    const { game, events, step, pile } = scene();
    pile(JAR.rim);
    step(1 / 60);
    expect(game.state.danger).toBeLessThan(.1);
    step(3);
    expect(game.state.danger).toBeGreaterThan(.5);
    const warnings = events.filter(e => e.kind === "danger");
    expect(warnings.length).toBeGreaterThan(1);
    expect(new Set(warnings.map(e => e.level)).size).toBe(warnings.length);
    pile(0);
    const j = game.jar.jellies;
    j.place[0] = 2;
    j.x[0] = .49;
    j.y[0] = JAR.rim;
    step(3);
    expect(game.state.danger).toBeGreaterThan(.8);
    expect(game.state.phase).toBe("ready");
    step(.5, out);
    game.drop();
    expect(game.state.drops).toBe(0);
    step(.5, merge(5));
    step(.5, merge(6));
    expect(game.state.phase).toBe("falling");
    step(1);
    expect(events.at(-1)).toMatchObject({ kind: "over", slot: 2, total: game.state.total, largest: 7, isBest: true });
    step(3);
    expect(events.filter(e => e.kind === "over")).toHaveLength(1);
  });

  it("waits for the spill to land up to 2.5 seconds and keeps the jar moving after over", () => {
    for (const lands of [true, false]) {
      const { game, step, events } = scene();
      const j = game.jar.jellies;
      j.id[2] = 5;
      j.place[2] = 3;
      j.y[2] = 1;
      step(1.5, out);
      expect(game.state.phase).toBe("falling");
      if (lands) j.y[2] = .05;
      step(.1);
      expect(game.state.phase).toBe(lands ? "over" : "falling");
      step(1);
      expect(game.state.phase).toBe("over");
      step(.1, { kind: "land", slot: 2, x: .7, y: .06, force: .1 });
      expect(events.at(-1)?.kind).toBe("land");
    }
  });

  it("finishes the secret in the soft jar even after a reload", () => {
    const keep = memory();
    function body(kind: number, x: number, y: number) {
      const ring = [];
      for (let p = 0; p < RING; p++) {
        const angle = 2 * Math.PI * p / RING;
        ring.push(x + RADIUS[kind] * Math.cos(angle), y + RADIUS[kind] * Math.sin(angle));
      }
      return { kind, ring };
    }
    const game = makeGame(makeJar, keep, today);
    game.drop();
    game.jar.load({ version: 1, jellies: [
      body(10, -.13, .30), body(10, -.13, .90), body(5, .3, .17), body(0, .35, .43),
    ] });
    game.step(.7, ignore);
    const copy = makeGame(makeJar, keep, today);
    const events: GameEvent[] = [];
    copy.step(2, e => events.push(e));
    expect(events).toContainEqual(expect.objectContaining({ kind: "secret", progress: 1 }));
    expect(copy.jar.save().jellies.map(j => j.kind)).toEqual([5]);
    expect(copy.state.total).toBeGreaterThan(10000);
  });

  it("completes the secret and leaves play open", () => {
    const { game, step, events, pulls } = scene();
    step(2, merge(10));
    const progress = events.filter(e => e.kind === "secret").map(e => e.progress);
    expect(progress[0]).toBe(0);
    expect(progress.at(-1)).toBe(1);
    expect(progress).toEqual([...progress].sort((a, b) => a - b));
    expect(pulls[0]).toBeGreaterThan(0);
    expect(pulls.at(-1)).toBe(0);
    expect(game.state.phase).toBe("ready");
    expect(game.state.made).toHaveLength(11);
  });
});
