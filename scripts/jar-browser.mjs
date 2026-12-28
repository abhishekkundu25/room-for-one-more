import { RADIUS } from "../src/contract.ts";
import { build } from "vite";
import { strict as assert } from "node:assert";
import { chromium, webkit } from "./silent.mjs";

const peak = process.argv.includes("--float");
const outDir = peak ? ".builds/12/browser" : ".builds/01/browser";
if (peak)
  await build({
    configFile: false,
    logLevel: "error",
    build: {
      outDir: ".builds/13/browser",
      lib: { entry: "src/juice/index.ts", name: "juiceModule", formats: ["iife"], fileName: () => "juice.js" },
    },
  });
await build({
  configFile: false,
  logLevel: "error",
  build: { outDir, lib: { entry: "src/jar/index.ts", name: "jarModule", formats: ["iife"], fileName: () => "jar.js" } },
});

function replay(fps) {
  const jar = window.jarModule.makeJar(23),
    state = jar.jellies;
  const events = [],
    frames = [];
  function hear(event) {
    events.push({ ...event });
  }
  function capture() {
    for (let k = 0; k < fps / 4; k++) jar.step(1 / fps, hear);
    let bytes = "";
    for (const data of Object.values(state))
      if (ArrayBuffer.isView(data)) bytes += String.fromCharCode(...new Uint8Array(data.buffer));
    frames.push([
      state.bands?.map((b) => ({ ...b })),
      state.end,
      state.fingerX,
      state.fingerY,
      jar.top,
      jar.unrest,
      btoa(bytes),
    ]);
  }
  for (let i = 0; i < 60; i++) {
    jar.hold((i * 3 + Math.floor(i / 7)) % 5, 0, window.juiceModule && i % 17 === 7 ? (i % 2 ? 1 : 2) : 0);
    jar.aim(((i * 17) % 31) / 31 - 0.5);
    if (i % 8 === 0) capture();
    jar.drop();
    capture();
    capture();
    if (window.juiceModule && (i === 16 || i === 40)) {
      jar.float(true);
      for (let f = 0; f < 24; f++) {
        if (f % 3 === 0) {
          const finger = f % 2;
          for (let k = 0; k < state.end; k++) {
            const slot = (f + k) % state.end;
            if (state.id[slot] && jar.grab(state.x[slot], state.y[slot], finger) >= 0) break;
          }
          jar.drag(finger ? 0.3 : -0.32, 1.45 - f * 0.046, finger);
        }
        if (f % 3 === 1) jar.letGo((f - 1) % 2);
        capture();
      }
      jar.float(false);
      capture();
    }
  }
  for (let i = 0; i < state.end; i++)
    if (state.id[i]) {
      jar.poke(state.x[i], state.y[i] + 0.03, 1);
      capture();
      jar.poke(0, 0, 0);
      capture();
      break;
    }
  jar.clear();
  for (const [kind, x] of [[10, -0.12], [5, 0.32], [2, 0.04], [4, -0.32]]) {
    jar.hold(kind, x);
    jar.drop();
    for (let i = 0; i < 6; i++) capture();
  }
  for (let drops = 9; drops <= 12; drops++) {
    jar.ripen(0, drops / 12);
    for (let i = 0; i < 6; i++) capture();
    jar.load(JSON.parse(JSON.stringify(jar.save())));
  }
  if (state.ripe[0] !== 1) throw Error("Lost ripeness");
  const event = { kind: "burst", slot: 0, x: state.x[0], y: state.y[0], gain: 1 };
  jar.burst(0);
  if (state.id[0]) throw Error("Did not burst");
  const juice = window.juiceModule?.makeJuice(22);
  juice?.hear(event, state);
  const save = jar.save();
  for (let i = 0; i < 24; i++) capture();
  if (juice) {
    // A moving skin is sampled at frame end. Supply the same 60 Hz inputs to both liquid solvers.
    jar.load(save);
    for (let i = 0; i < 360; i++) {
      jar.step(1 / 60, hear);
      juice.step(1 / 60, state, false);
      if (i % 15 !== 0) continue;
      let bytes = "";
      for (const data of Object.values(juice))
        if (ArrayBuffer.isView(data)) bytes += String.fromCharCode(...new Uint8Array(data.buffer));
      frames.push([juice.end, btoa(bytes)]);
    }
    if (juice.end) throw Error("Pool did not drain");
  }
  return JSON.stringify({ events, frames });
}

function measure({ copies, radii }) {
  const juice = window.juiceModule?.makeJuice(1);
  const liquid = [];
  const jars = Array.from({ length: copies }, () => window.jarModule.makeJar(0));
  // Checkerboard keeps all sixty in motion without ripe pairs touching.
  const layout = {
    version: 1,
    jellies: Array.from({ length: 60 }, (_, n) => {
      const row = Math.floor(n / 7),
        col = n % 7;
      const kind = (row + col) % 2,
        r = radii[kind];
      const x = (col - 3) * 0.128,
        y = 0.1 + row * 0.128;
      return {
        kind,
        ring: Array.from(
          { length: 48 },
          (_, k) => (k % 2 ? y : x) + r * (k % 2 ? Math.sin : Math.cos)((Math.floor(k / 2) * Math.PI) / 12),
        ),
      };
    }),
  };
  const times = [];
  let merges = 0,
    moving = 0;
  function start(jar) {
    jar.load(layout);
    if (juice) {
      jar.float(true);
      const j = jar.jellies;
      for (let f = 0; f < 2; f++) {
        const i = f ? 45 : 10;
        jar.grab(j.x[i], j.y[i], f);
        jar.drag(f ? -0.35 : 0.35, f ? 0.18 : 1.4, f);
      }
      juice.clear();
      for (let i = 0; i < 12; i++)
        juice.hear({ kind: "merge", slot: -1, x: ((i % 3) - 1) * 0.29, y: 0.2 + Math.floor(i / 3) * 0.27, of: 7 }, j);
    } else jar.poke(0, 0.61, 1);
  }
  const hear = (e) => {
    if (e.kind === "merge") merges++;
  };
  const frames = juice ? 8 : 16;
  for (let batch = -25; batch < 1600 / frames; batch++) {
    for (const jar of jars) start(jar);
    for (let f = 0; f < frames; f++) {
      if (f === 3)
        for (const jar of jars) {
          if (juice) {
            jar.letGo(0);
            jar.letGo(1);
          } else jar.poke(0, 0, 0);
        }
      const start = performance.now();
      for (let j = 0; j < copies; j++) jars[j].step(1 / 60, hear);
      const elapsed = performance.now() - start;
      if (batch >= 0) times.push(elapsed);
      if (juice) {
        if (juice.end !== 600) throw Error("missing drops");
        const begin = performance.now();
        juice.step(1 / 60, jars[0].jellies, true);
        const cost = performance.now() - begin;
        if (batch >= 0) liquid.push(cost);
      }
      if (batch === 99) moving = Math.max(moving, jars[0].jellies.shiver.filter((v) => v > 0.01).length);
    }
  }
  // Subtract the cost of reading the counter itself. No timing samples in this loop.
  const heap = [];
  if (performance.memory && copies === 1) {
    const jar = jars[0];
    for (let trial = 0; trial < 20; trial++) {
      start(jar);
      const before = performance.memory.usedJSHeapSize;
      for (let i = 0; i < frames; i++) {
        if (!juice && i === 3) jar.poke(0, 0, 0);
        jar.step(1 / 60, hear);
        if (juice) juice.step(1 / 60, jar.jellies, true);
      }
      const after = performance.memory.usedJSHeapSize;
      const control = performance.memory.usedJSHeapSize - after;
      if (trial >= 10) heap.push(after - before - control);
    }
  }
  times.sort((a, b) => a - b);
  liquid.sort((a, b) => a - b);
  return {
    juice: juice ? [liquid[800], liquid[1584], liquid.reduce((a, b) => a + b, 0) / liquid.length] : undefined,
    heap,
    copies,
    merges,
    moving,
    n: times.length,
    p50: times[800],
    p99: times[1584],
    mean: times.reduce((a, b) => a + b) / times.length,
  };
}

function burstCost() {
  const jar = window.jarModule.makeJar(23);
  const j = jar.jellies;
  const quiet = () => {};
  for (const [kind, x] of [[10, -0.12], [5, 0.32], [2, 0.04], [4, -0.32], [6, 0.25], [1, 0.04]]) {
    jar.hold(kind, x);
    jar.drop();
    jar.step(2, quiet);
  }
  jar.ripen(0, 1);
  const save = jar.save();
  const event = { kind: "burst", slot: 0, x: j.x[0], y: j.y[0], gain: 1 };
  const times = [], starts = [];
  for (let trial = 0; trial <= 5; trial++) {
    jar.load(save);
    const juice = window.juiceModule.makeJuice(trial);
    const before = performance.now();
    jar.burst(0);
    juice.hear(event, j);
    starts.push(performance.now() - before);
    if (j.id[0] || juice.end !== 600) throw Error("Incomplete burst");
    for (let frame = 0; frame < 360; frame++) {
      jar.step(1 / 60, quiet);
      const start = performance.now();
      juice.step(1 / 60, j, false);
      const cost = performance.now() - start;
      if (trial) times.push(cost);
    }
    if (juice.end) throw Error("Pool did not drain");
  }
  times.sort((a, b) => a - b);
  return { starts, p50: times[900], p99: times[1782], mean: times.reduce((a, b) => a + b, 0) / times.length };
}

let expected;
for (const engine of [chromium, webkit]) {
  const name = engine === chromium ? "Chromium" : "WebKit";
  const browser = await engine.launch({ args: engine === chromium ? ["--enable-precise-memory-info"] : [] });
  try {
    console.log(name, browser.version());
    const page = await browser.newPage();
    await page.addScriptTag({ path: outDir + "/jar.js" });
    if (peak) await page.addScriptTag({ path: ".builds/13/browser/juice.js" });
    for (const fps of [20, 60, 144]) {
      const actual = await page.evaluate(replay, fps);
      expected ??= actual;
      assert.ok(actual === expected, name + " diverged at " + fps + " Hz");
      console.log(name, fps, "Hz matched all bytes and events");
    }
    for (let trial = 1; trial <= 3; trial++)
      console.log(name, trial, await page.evaluate(measure, { copies: 1, radii: RADIUS }));
    if (peak) console.log(name, "burst", await page.evaluate(burstCost));
    if (engine === chromium) {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      if (peak) console.log(name, "burst 4x CPU slowdown", await page.evaluate(burstCost));
    }
    for (let trial = 1; trial <= 3; trial++)
      console.log(
        name,
        engine === chromium ? "4x CPU slowdown" : "4 jars at native speed",
        trial,
        await page.evaluate(measure, { copies: engine === chromium ? 1 : 4, radii: RADIUS }),
      );
  } finally {
    await browser.close();
  }
}
