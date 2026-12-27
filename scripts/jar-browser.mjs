import { build } from "vite";
import { strict as assert } from "node:assert";
import { chromium, webkit } from "./silent.mjs";

const outDir = ".builds/01/browser";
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
    frames.push([state.end, state.fingerX, state.fingerY, jar.top, jar.unrest, btoa(bytes)]);
  }
  for (let i = 0; i < 60; i++) {
    jar.hold((i * 3 + Math.floor(i / 7)) % 5, 0);
    jar.aim(((i * 17) % 31) / 31 - 0.5);
    if (i % 8 === 0) capture();
    jar.drop();
    capture();
    capture();
  }
  for (let i = 0; i < state.end; i++)
    if (state.id[i]) {
      jar.poke(state.x[i], state.y[i] + 0.03, 1);
      capture();
      jar.poke(0, 0, 0);
      capture();
      break;
    }
  return JSON.stringify({ events, frames });
}

function measure(copies) {
  const jars = Array.from({ length: copies }, () => window.jarModule.makeJar(0));
  // Checkerboard keeps all sixty in motion without ripe pairs touching.
  const layout = {
    version: 1,
    jellies: Array.from({ length: 60 }, (_, n) => {
      const row = Math.floor(n / 7),
        col = n % 7;
      const kind = (row + col) % 2,
        r = kind ? 0.076 : 0.057;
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
    jar.poke(0, 0.61, 1);
  }
  const hear = (e) => {
    if (e.kind === "merge") merges++;
  };
  for (let batch = -25; batch < 100; batch++) {
    for (const jar of jars) start(jar);
    for (let f = 0; f < 16; f++) {
      if (f === 3) for (const jar of jars) jar.poke(0, 0, 0);
      const start = performance.now();
      for (let j = 0; j < copies; j++) jars[j].step(1 / 60, hear);
      const elapsed = performance.now() - start;
      if (batch >= 0) times.push(elapsed);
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
      for (let i = 0; i < 16; i++) {
        if (i === 3) jar.poke(0, 0, 0);
        jar.step(1 / 60, hear);
      }
      const after = performance.memory.usedJSHeapSize;
      const control = performance.memory.usedJSHeapSize - after;
      if (trial >= 10) heap.push(after - before - control);
    }
  }
  times.sort((a, b) => a - b);
  return {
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

let expected;
for (const engine of [chromium, webkit]) {
  const name = engine === chromium ? "Chromium" : "WebKit";
  const browser = await engine.launch({ args: engine === chromium ? ["--enable-precise-memory-info"] : [] });
  try {
    console.log(name, browser.version());
    const page = await browser.newPage();
    await page.addScriptTag({ path: outDir + "/jar.js" });
    for (const fps of [20, 60, 144]) {
      const actual = await page.evaluate(replay, fps);
      expected ??= actual;
      assert.ok(actual === expected, name + " diverged at " + fps + " Hz");
      console.log(name, fps, "Hz matched all bytes and events");
    }
    for (let trial = 1; trial <= 3; trial++) console.log(name, trial, await page.evaluate(measure, 1));
    if (engine === chromium) {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    }
    for (let trial = 1; trial <= 3; trial++)
      console.log(
        name,
        engine === chromium ? "4x CPU slowdown" : "4 jars at native speed",
        trial,
        await page.evaluate(measure, engine === chromium ? 1 : 4),
      );
  } finally {
    await browser.close();
  }
}
