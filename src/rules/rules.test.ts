import { describe, expect, it } from "vitest";
import { makeJar } from "../jar/index.ts";
import { JAR, RADIUS, RING, type Game, type GameEvent, type JarEvent, type Keep, type MakeGame, type MakeJar } from "../contract.ts";
import { flat } from "./flat.ts";
import { makeGame as make } from "./index.ts";

function memory(): Keep {
  const entries = new Map<string, string>();
  return { get: name => entries.get(name) ?? null, set: (name, value) => entries.set(name, value) };
}

// A page that closes writes what is still waiting. Opening the next one on the same storage closes the last.
const pages = new WeakMap<Keep, Game>();
const makeGame: MakeGame = (jar, keep, now) => {
  pages.get(keep)?.save?.();
  const game = make(jar, keep, now);
  pages.set(keep, game);
  return game;
};

const today = () => new Date(2026, 11, 27);
const ignore = () => {};
const merge = (of: number): JarEvent => ({ kind: "merge", of, slot: of < 10 ? 0 : -1, x: 0, y: .5 });
const out: JarEvent = { kind: "out", slot: 2, side: -1 };

function body(kind: number, x: number, y: number) {
  const ring = [];
  for (let p = 0; p < RING; p++) {
    const angle = 2 * Math.PI * p / RING;
    ring.push(x + RADIUS[kind] * Math.cos(angle), y + RADIUS[kind] * Math.sin(angle));
  }
  return { kind, ring };
}

function scene(keep = memory()) {
  const events: GameEvent[] = [], input: JarEvent[] = [];
  const pulls: number[] = [];
  let top = 0;
  const scripted: MakeJar = seed => ({
    ...flat(seed),
    get top() { return top; },
    grab(x) { return x > .5 ? -1 : 0; },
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

  it("archives old points once, keeping discoveries and starting with a reachable best", () => {
    const keep = memory();
    const old = JSON.stringify({ version: 1, mode: "today", best: 300000, made: [1, 2, 3, 0, 0, 0, 0, 0, 0, 0, 0], run: null });
    keep.set("game", old);
    const game = makeGame(flat, keep, today);
    expect(game.state).toMatchObject({ best: 0, total: 0, mode: "today" });
    expect(game.state.made[2]).toBe(3);
    game.drop();
    expect(makeGame(flat, keep, today).state.drops).toBe(1);
    expect(keep.get("game-v1")).toBe(old);
  });

  it("writes a chain once in two seconds, and what is left as soon as the page closes", () => {
    let writes = 0;
    const keep = memory(), run = scene({ get: keep.get, set(name, value) { writes++; keep.set(name, value); } });
    const total = () => JSON.parse(keep.get("game")!).run.total;
    run.game.drop();
    run.step(.45);
    writes = 0;
    for (let i = 0; i < 60; i++) run.step(1 / 60, merge(0));
    expect(writes).toBe(0);
    expect(total()).toBe(0);
    run.game.save?.();
    expect(writes).toBe(1);
    expect(total()).toBe(run.game.state.total);
    run.game.save?.();
    expect(writes).toBe(1);
    for (let i = 0; i < 150; i++) run.step(1 / 60, merge(0));
    expect(writes).toBe(2);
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
    expect(copy.state.total).toBeGreaterThan(1000);
  });

  it("scores the secret equally with a guest and keeps the words quiet", () => {
    const ordinary = scene(), visitor = scene();
    ordinary.step(2, merge(10));
    visitor.step(2, { kind: "merge", guest: 1, of: 10, slot: -1, x: 0, y: .5 });
    expect(visitor.game.state.total).toBe(ordinary.game.state.total);
    expect(visitor.pulls).toEqual(ordinary.pulls);
    expect(visitor.events.some(e => e.kind === "word")).toBe(false);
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

describe("the star", () => {
  function charged(keep = memory()) {
    const run = scene(keep);
    run.step(1, ...Array.from({ length: 25 }, () => merge(1)));
    return run;
  }

  it("doubles points while the star waits, including a direct hit and its chain", () => {
    const { game, events, step } = charged();
    const j = game.jar.jellies;
    game.aim(.25);
    const slot = j.id.findIndex(id => !!id);
    j.x[slot + 1] = .25;
    j.kind[slot + 1] = game.state.holds;
    game.drop();
    game.aim(-.25);
    step(.5, { kind: "melt", a: slot, b: slot + 1, x: .25, y: .4 }, merge(2), merge(3));
    game.drop();
    step(.1, merge(2));
    expect(events.filter(e => e.kind === "score").slice(-3).map(e => [e.base, e.times, e.gain])).toEqual([
      [26, 6, 26 * 3 * 2], [41, 6, (41 * 3 + 10) * 2], [26, 2, 26 * 2],
    ]);
  });

  it("charges faster after every float down to half the starting cost", () => {
    const { game, step } = scene();
    for (const cost of [120, 110, 100, 90, 80, 70, 60, 60]) {
      step(.1, merge(1));
      expect(game.state.juice).toBeCloseTo(5 / cost);
      step(1, ...Array.from({ length: 20 }, () => merge(1)));
      game.float?.();
      step(.7);
      expect(game.state.juice).toBe(0);
    }
  });

  it("keeps one star, slows on the lip and honours a rescue up to the spill", () => {
    const { game, events, step } = charged();
    const j = game.jar.jellies;
    j.place[0] = 2;
    j.x[0] = -.5 + .9 * RADIUS[j.kind[0]];
    j.y[0] = JAR.rim;
    step(.05);
    expect(game.state.pace).toBe(1);
    j.x[0] = -.48;
    step(.05);
    expect(game.state.pace).toBe(.1);
    expect(game.state.juice).toBe(1);
    expect(events.filter(e => e.kind === "star")).toHaveLength(1);
    game.float?.();
    game.float?.();
    game.drop();
    expect(game.state).toMatchObject({ pace: 1, hasStar: false, juice: 0, drops: 0, floats: 6 });
    step(.7);
    expect(events.filter(e => e.kind === "float").map(e => e.on)).toEqual([true, false]);
    expect(events.filter(e => e.kind === "word").map(e => e.text)).toContain("Saved!");
    step(1.9);
    expect(game.state.danger).toBe(0);
    const late = charged();
    late.step(.1, out);
    late.game.float?.();
    expect(late.game.state.floats).toBe(0);
  });

  it("pulls a jelly off the lip in the soft jar and resumes the same drift and safe return", () => {
    const keep = memory(), date = () => new Date(2026, 0, 1);
    const game = makeGame(makeJar, keep, date);
    game.start("today");
    for (let i = 0; i < 60 && !game.state.hasStar; i++) {
      game.drop();
      game.step(1.2, ignore);
    }
    expect(game.state.hasStar).toBe(true);
    game.drop();
    game.jar.load({ version: 1, jellies: [
      body(0, .485, JAR.rim + .02), body(0, -.4, .2), body(1, .18, .75),
    ] });
    game.step(.01, ignore);
    game.float?.();
    const events: GameEvent[] = [];
    game.step(.44, e => events.push(e));
    expect(events).toContainEqual(expect.objectContaining({ kind: "word", text: "Saved!" }));
    const copy = makeGame(makeJar, keep, date);
    expect(copy.state.floats).toBe(6);
    for (const g of [game, copy]) {
      g.step(9.55, e => events.push(e));
      expect(g.state).toMatchObject({ phase: "ready", danger: 0, floats: 0 });
    }
    expect(events.some(e => e.kind === "out")).toBe(false);
    expect(copy.jar.save()).toEqual(game.jar.save());
  });

  it("multiplies prices by merge count and reports the whole float across a reload", () => {
    const keep = memory();
    const { game, events, step } = charged(keep);
    const j = game.jar.jellies;
    for (let i = 0; i < 20; i++) {
      j.id[i] = i + 1;
      j.place[i] = 2;
      j.kind[i] = 3;
    }
    Object.assign(j, { end: 20 });
    game.float?.();
    expect(game.state.floats).toBe(10);
    step(.05, merge(7));
    const first = events.filter(e => e.kind === "score").at(-1)!;
    expect(first.chain).toBe(1);
    expect(first).toMatchObject({ base: 268, times: 1, gain: 268 });
    const copy = scene(keep);
    expect(copy.game.state.floats).toBe(10);
    copy.step(.05, merge(0));
    const second = copy.events.find(e => e.kind === "score")!;
    expect(second.chain).toBe(2);
    expect(second).toMatchObject({ base: 10, times: 2, gain: 20 });
    copy.step(12.4);
    expect(copy.game.state.floats).toBeCloseTo(0, 6);
    expect(copy.events).toContainEqual({ kind: "float", on: false, seconds: 0, merges: 2, gain: 288 });
    expect(copy.game.state.juice).toBe(0);
  });

  it("starts the clock on a successful grab, even if the throw comes before the next tick", () => {
    const { game, step } = charged();
    game.jar.load({ version: 1, jellies: [body(0, -.2, .3), body(0, .2, .3)] });
    game.float?.();
    expect(game.jar.grab?.(1, 0)).toBe(-1);
    step(1);
    expect(game.state.floats).toBe(6);
    expect(game.jar.grab?.(.2, .3)).toBe(0);
    game.jar.letGo?.();
    step(.2);
    expect(game.state.floats).toBeCloseTo(5.8);
  });

  it("pays for clearing the sky and returns after a breath", () => {
    const { game, step, events } = charged();
    const before = game.state.total;
    game.float?.();
    step(.3, merge(1));
    expect(game.state.floats).toBeGreaterThan(0);
    expect(events.filter(e => e.kind === "score").at(-1)!.gain).toBe(16 + 500 + Math.floor(before / 2));
    step(.4);
    expect(game.state.floats).toBe(0);
    expect(events).toContainEqual(expect.objectContaining({ kind: "word", text: "Clear sky" }));
  });

  it("counts only ground points since the last return, even after reloading in the air", () => {
    const keep = memory();
    const { game, step } = charged(keep);
    game.float?.();
    step(.7, merge(2));
    const returned = game.state.total;
    step(1, ...Array.from({ length: 25 }, () => merge(1)));
    const ground = game.state.total - returned;
    game.float?.();
    const copy = scene(keep);
    copy.step(.1, { kind: "merge", guest: 2, of: 2, slot: 0, x: 0, y: .5 });
    expect(copy.game.state.total - game.state.total).toBe(26 * 10 + 500 + Math.floor(ground / 2));
  });

  it("caps the clear bonus even when the star waited a long time", () => {
    const { game, step } = charged();
    step(1, ...Array.from({ length: 40 }, () => merge(8)));
    const before = game.state.total;
    expect(before).toBeGreaterThan(24000);
    game.float?.();
    step(.1, merge(3));
    expect(game.state.total - before).toBe(12000 + 41);
  });

  it("credits an immediate first float while its announcement waits behind the star", () => {
    const keep = memory();
    const { game, events, step } = scene(keep);
    game.drop();
    step(3, merge(1), merge(1));
    step(3, merge(4));
    expect(events.some(e => e.kind === "word")).toBe(false);
    expect(game.state.feat?.text).toBe("Fill the star");
    step(.01, ...Array.from({ length: 20 }, () => merge(1)));
    expect(game.state.feat?.text).toBe("Tap a star to float");
    game.float?.();
    expect(game.state.feat?.done).toBe(8);
    expect(scene(keep).game.state.feat?.done).toBe(8);
    const announcements = () => events.filter(e => e.kind === "feat").map(e => e.text);
    step(2.4);
    expect(announcements().at(-1)).toBe("Fill the star");
    step(.2);
    expect(announcements().slice(-2)).toEqual(["Fill the star", "Tap a star to float"]);
    step(3);
    expect(announcements()).toHaveLength(4);
  });

  it("names the next kind and credits later goals silently when already achieved", () => {
    const keep = memory(), a = scene(keep);
    a.step(.1, merge(1), merge(1));
    expect(a.game.state.feat?.text).toBe("Make Blush");
    a.step(1, merge(1), merge(1), merge(1), merge(6));
    expect(a.game.state.feat?.text).toBe("Fill the star");
    expect(scene(keep).game.state.feat).toEqual(a.game.state.feat);
    a.step(10);
    expect(a.events.filter(e => e.kind === "feat").map(e => e.text)).toEqual([
      "Make two merges with one drop", "Make Blush",
    ]);
    expect(a.game.state.feat?.done).toBe(6);
  });

  it("recovers completed goals from the shelf and unfinished game in an older save", () => {
    const keep = memory(), a = scene(keep);
    a.step(.1, merge(1), merge(1), merge(6));
    a.game.save?.();
    const old = JSON.parse(keep.get("game")!);
    delete old.records;
    delete old.feats;
    keep.set("game", JSON.stringify(old));
    const copy = scene(keep);
    expect(copy.game.state.feat?.text).toBe("Fill the star");
    copy.step(3);
    expect(copy.events.some(e => e.kind === "feat")).toBe(false);
  });

  it("uses personal records when the original list runs out", () => {
    const keep = memory();
    scene(keep);
    keep.set("game", JSON.stringify({ ...JSON.parse(keep.get("game")!), feats: 2 ** 25 - 1, records: { chain: 7, air: 8, next: "chain" } }));
    const a = scene(keep);
    expect(a.game.state.feat?.text).toBe("A chain of 8");
    a.step(.1, ...Array.from({ length: 10 }, () => merge(0)));
    expect(a.game.state.feat?.text).toBe("9 in one float");
    expect(scene(keep).game.state.feat).toEqual(a.game.state.feat);
  });

  it("praises the final length once, after the melting stops", () => {
    const { game, events, step } = scene();
    step(.2, merge(1), merge(2), merge(3), merge(4));
    const j = game.jar.jellies;
    j.mate[0] = 1;
    step(1);
    expect(events.some(e => e.kind === "word")).toBe(false);
    j.mate[0] = -1;
    step(2, merge(7), merge(8));
    expect(events.filter(e => e.kind === "word").map(e => e.text)).toEqual(["6 in a row!"]);
  });

  it("slows briefly on four links or a big merge and announces the next feat once", () => {
    const keep = memory(), a = scene(keep);
    const first = a.game.state.feat!;
    expect(first.of).toBe(25);
    a.step(.01, merge(1), merge(1), merge(1), merge(1));
    expect(a.game.state.pace).toBeLessThan(1);
    expect(a.events.filter(e => e.kind === "feat").map(e => e.text)).toEqual([first.text]);
    const b = scene(keep);
    expect(b.game.state.feat).toEqual(a.game.state.feat);
    expect(b.game.state.pace).toBeLessThan(1);
    b.step(.4);
    expect(b.game.state.pace).toBe(1);
    b.step(.05, merge(7));
    expect(b.game.state.pace).toBeLessThan(1);
    expect(b.events.filter(e => e.kind === "feat").some(e => e.text === first.text)).toBe(false);
  });
});

describe("visitors", () => {
  it("teaches each guest the first time it reaches the hand, including across games", () => {
    const keep = memory(), lessons: string[] = [];
    for (let day = 1; day <= 12; day++) {
      const game = makeGame(flat, keep, () => new Date(2026, 0, day));
      game.drop();
      game.start("today");
      for (let n = 0; n < 20; n++) {
        game.drop();
        game.step(.45, e => { if (e.kind === "ready" && e.lesson) lessons.push(e.lesson); });
      }
    }
    expect(makeGame(flat, keep, () => new Date(2026, 0, 13)).state.guestsSeen).toBe(3);
    expect(lessons.sort()).toEqual(["Gold: melt it soon for x10", "This one melts with anything"]);
  });

  it("deals one guest at a time after the first game and keeps gold for the next eight drops", () => {
    const keep = memory();
    const still: MakeJar = seed => {
      const jar = makeJar(seed);
      jar.step = ignore;
      return jar;
    };
    const game = makeGame(still, keep, () => new Date(2026, 11, 23));
    const j = game.jar.jellies;
    for (let n = 0; n < 30; n++) {
      game.drop();
      game.step(.45, ignore);
      expect(j.guest!.some(Boolean)).toBe(false);
    }
    expect(game.state.guestsSeen).toBe(0);
    game.start("today");
    let seen = -1;
    for (let n = 1; n <= 20; n++) {
      seen = j.guest!.findIndex(Boolean);
      if (seen >= 0) break;
      game.drop();
      game.step(.45, ignore);
    }
    expect(game.state.drops + 1).toBeGreaterThanOrEqual(15);
    expect(seen).toBeGreaterThanOrEqual(0);
    const copy = makeGame(still, keep, () => new Date(2026, 11, 23));
    const guests = copy.jar.jellies.guest!;
    expect(game.state.guestsSeen).toBe(2);
    expect(copy.state.guestsSeen).toBe(2);
    expect(guests[seen]).toBe(j.guest![seen]);
    expect(guests[seen]).toBe(2);
    for (let n = 0; n <= 8; n++) {
      copy.drop();
      copy.step(.45, ignore);
      expect(guests[seen]).toBe(2);
    }
    copy.drop();
    expect(guests[seen]).toBe(0);
  });

  it("multiplies a gold merge by ten, and awards wild by the matched kind", () => {
    const { game, step } = scene();
    step(.2, { kind: "merge", guest: 2, of: 3, slot: 0, x: 0, y: .5 });
    expect(game.state.total).toBe(410);
    step(.2, { kind: "merge", guest: 1, of: 6, slot: 0, x: 0, y: .5 });
    expect(game.state.total).toBe(410 + 168 + 10);
    expect(game.state.made[7]).toBe(1);
  });
});

describe("Cloud Nine", () => {
  // Use the real jar, including its saves and burst, but choose when a landing settles.
  function pile(keep = memory()) {
    const events: GameEvent[] = [], input: JarEvent[] = [];
    let moving = false;
    const still: MakeJar = seed => {
      const jar = makeJar(seed), j = jar.jellies;
      return {
        ...jar,
        get unrest() { return Number(moving); },
        step(_, hear) {
          for (let i = 0; i < j.end; i++) if (j.id[i] && j.place[i] === 1) {
            j.place[i] = 2;
            j.y[i] = .3;
            hear({ kind: "land", slot: i, x: j.x[i], y: .3, force: 1 });
          }
          for (const event of input.splice(0)) hear(event);
        },
      };
    };
    const game = makeGame(still, keep, today);
    function step(dt: number, ...next: JarEvent[]) {
      input.push(...next);
      game.step(dt, e => events.push(e));
    }
    function drops(count: number) {
      for (let n = 0; n < count; n++) { game.drop(); step(.5); }
    }
    if (!game.state.drops) {
      game.drop();
      game.jar.load({ version: 1, jellies: [body(10, 0, .4)] });
      step(.5);
    }
    return { game, step, drops, events, j: game.jar.jellies, move(on: boolean) { moving = on; } };
  }

  it("counts landings at rest, gives one lesson and resumes a held breath without paying twice", () => {
    const keep = memory(), a = pile(keep);
    a.drops(8);
    a.move(true);
    a.drops(1);
    a.step(5);
    expect(a.j.ripe?.[0]).toBeCloseTo(8 / 12);
    a.move(false);
    a.step(.05);
    expect(a.events.filter(e => e.kind === "ripe" && e.lesson)).toEqual([
      { kind: "ripe", slot: 0, share: .75, lesson: "It is ripe. Match it, or let it burst" },
    ]);
    const b = pile(keep);
    b.drops(3);
    expect(b.events).toContainEqual({ kind: "brim", slot: 0, seconds: .25 });
    expect(b.events.some(e => e.kind === "ripe" && e.lesson)).toBe(false);
    const c = pile(keep);
    c.step(.199);
    expect(c.j.id[0]).toBeTruthy();
    c.step(.001);
    expect(c.j.id[0]).toBe(0);
    expect(c.game.state.total).toBe(6000);
    expect(c.events.filter(e => e.kind === "burst")).toHaveLength(1);
    expect(c.events.some(e => e.kind === "score")).toBe(false);
    expect(c.events.some(e => e.kind === "word" && e.text === "Cloudburst!")).toBe(true);
    const d = pile(keep);
    d.j.y[1] = JAR.rim + .1;
    d.j.x[1] = -.48;
    d.step(1.99);
    expect(d.game.state.danger).toBe(0);
    d.step(.2);
    expect(d.game.state.danger).toBeGreaterThan(0);
    expect(d.game.state.total).toBe(6000);
    expect(d.events.some(e => e.kind === "burst")).toBe(false);
    expect(d.game.state.juice).toBe(0);
    d.step(.1, merge(1));
    expect(d.game.state.juice).toBeCloseTo(5 / 180);
    d.game.start("today");
    d.step(.1, merge(1));
    expect(d.game.state.juice).toBeCloseTo(5 / 120);
  });

  it("waits for an open lip and a finished chain, then bursts each jelly on its own clock", () => {
    const { game, j, events, drops, step } = pile();
    drops(1);
    j.kind[1] = 10;
    drops(10);
    j.y[2] = JAR.rim;
    j.x[2] = .47;
    drops(1);
    expect(j.ripe?.[0]).toBe(1);
    expect(j.ripe?.[1]).toBeCloseTo(11 / 12);
    expect(events.some(e => e.kind === "brim")).toBe(false);
    j.y[2] = .3;
    j.mate[2] = 3;
    step(1);
    expect(events.some(e => e.kind === "brim")).toBe(false);
    j.mate[2] = -1;
    step(.4, merge(1));
    expect(events.some(e => e.kind === "brim")).toBe(false);
    step(1);
    expect(j.id[0]).toBe(0);
    expect(j.id[1]).toBeTruthy();
    drops(1);
    step(3);
    expect(events.filter(e => e.kind === "burst").map(e => e.slot)).toEqual([0, 1]);
    expect(game.state.total).toBe(12016);
    const before = game.state.juice!;
    step(.1, merge(1));
    expect(game.state.juice! - before).toBeCloseTo(5 / 240);
  });

  it("credits a former finisher with the new feat and honours a star tapped during the breath", () => {
    const keep = memory();
    pile(keep).game.save?.();
    keep.set("game", JSON.stringify({ ...JSON.parse(keep.get("game")!), feats: 2 ** 24 - 1 }));
    const { game, events, step, drops } = pile(keep);
    expect(game.state.feat?.text).toBe("Let the largest one burst");
    step(1, ...Array.from({ length: 25 }, () => merge(1)));
    drops(12);
    game.float?.();
    expect(game.state.floats).toBe(0);
    step(.25);
    expect(events.filter(e => e.kind === "burst" || e.kind === "float").map(e => e.kind)).toEqual(["burst", "float"]);
    expect(events.filter(e => e.kind === "feat").map(e => e.text)).toEqual(["Let the largest one burst"]);
    expect(game.state.feat?.done).toBe(25);
  });

  it("carries a pending drop through a float and awards the secret instead if matched", () => {
    const { game, j, step, drops, events } = pile();
    drops(11);
    step(1, ...Array.from({ length: 25 }, () => merge(1)));
    game.drop();
    game.float?.();
    step(3);
    expect(game.state.floats).toBeGreaterThan(0);
    expect(j.ripe?.[0]).toBeCloseTo(11 / 12);
    j.id[0] = 0;
    step(15, merge(10));
    expect(events.some(e => e.kind === "secret")).toBe(true);
    expect(events.some(e => e.kind === "brim" || e.kind === "burst")).toBe(false);
    expect(events.filter(e => e.kind === "score").at(-1)?.gain).toBe(15000);
  });
});
