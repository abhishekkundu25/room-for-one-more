// What a typical minute of the real page costs, in turns.
// node scripts/perf-minute.mjs <old> <new> [rounds=5] [hz=60] [slow=1] [only=calm,drops] [size=phone|desk] [seconds=5]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { makeJar } from "../src/jar/index.ts";
import { makeGame } from "../src/rules/index.ts";
import { choose } from "../src/rules/players.ts";
import { chromium } from "./silent.mjs";
import { serve } from "./perf-serve.mjs";

const [old, now, ...rest] = process.argv.slice(2);
const option = (name, usual) => rest.find(a => a.startsWith(name + "="))?.split("=")[1] ?? usual;
const rounds = Number(option("rounds", 5)), hz = Number(option("hz", 60)), slow = Number(option("slow", 1)), seconds = Number(option("seconds", 5));
const shape = option("size", "phone") === "desk" ? { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true };
// `only=star` waits with a star in the corner. Seconds of each in one minute: thinking, dropping, a float, the end, a panel.
const minute = { calm: 22, drops: 20, float: 6, end: 8, panel: 4 };
const only = option("only")?.split(",") ?? Object.keys(minute);

// Games to go on with, made by the real rules.
function saves() {
  let seed = 11, text = null, last = null;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const real = Math.random;
  Math.random = random;
  const found = {};
  const count = j => j.id.filter(Boolean).length;
  while (!found.calm || !found.float || !found.end) {
    const game = makeGame(makeJar, { get: () => null, set: (_, value) => { text = value; } }, () => new Date(2026, 11, 28));
    game.start("free");
    const step = n => { for (let i = 0; i < n; i++) game.step(1 / 60, () => {}); };
    while (game.state.phase !== "over") {
      game.aim(choose(game.state.drops % 3 ? "careful" : "random", game, random));
      game.drop();
      last = text;
      step(100);
      if (game.state.phase === "over") break;
      if (!found.calm && !game.state.hasStar && count(game.jar.jellies) > 21) {
        step(500);
        if (game.jar.unrest === 0) {
          // Saved by the settling clock, or by the next touch of the rules.
          found.calm = text;
        }
      }
      if (!found.float && game.state.hasStar && count(game.jar.jellies) > 21) found.float = text;
    }
    found.end ??= last;
  }
  Math.random = real;
  return { ...found, drops: found.calm, panel: found.calm };
}

function instruments(hz) {
  window.drawn = 0;
  window.longest = 0;
  window.graphics = 0;
  window.pending = [];
  let gl, timer;
  const context = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...args) {
    const made = context.call(this, type, ...args);
    if (type === "webgl2" && this.id === "jar") {
      gl = made;
      timer = gl.getExtension("EXT_disjoint_timer_query_webgl2");
    }
    return made;
  };
  let drew = false;
  for (const name of ["drawElements", "drawElementsInstanced", "drawArrays", "drawArraysInstanced"]) {
    const draw = WebGL2RenderingContext.prototype[name];
    WebGL2RenderingContext.prototype[name] = function (...args) { drew = true; draw.apply(this, args); };
  }
  let ask = window.requestAnimationFrame.bind(window);
  if (hz !== 60) {
    // A screen with another rhythm.
    let serial = 0, waiting = new Map(), due = false;
    ask = f => {
      waiting.set(++serial, f);
      if (!due) {
        due = true;
        const at = Math.ceil((performance.now() + .5) * hz / 1000) * 1000 / hz;
        setTimeout(() => {
          due = false;
          const all = waiting;
          waiting = new Map();
          for (const f of all.values()) f(at);
        }, Math.max(0, at - performance.now()));
      }
      return serial;
    };
    window.cancelAnimationFrame = id => waiting.delete(id);
  }
  window.requestAnimationFrame = f => ask(time => {
    const query = timer && gl.createQuery();
    drew = false;
    if (query) gl.beginQuery(timer.TIME_ELAPSED_EXT, query);
    const start = performance.now();
    try { f(time); }
    finally {
      window.longest = Math.max(window.longest, performance.now() - start);
      if (query) gl.endQuery(timer.TIME_ELAPSED_EXT);
    }
    if (drew) {
      window.drawn++;
      if (query) pending.push(query);
    } else if (query) gl.deleteQuery(query);
    while (pending.length && gl.getQueryParameter(pending[0], gl.QUERY_RESULT_AVAILABLE)) {
      const done = pending.shift();
      window.graphics += gl.getQueryParameter(done, gl.QUERY_RESULT) / 1e6;
      gl.deleteQuery(done);
    }
  });
}

mkdirSync(".builds/perf", { recursive: true });
const kept = ".builds/perf/saves.json";
if (!existsSync(kept)) writeFileSync(kept, JSON.stringify(saves()));
const games = JSON.parse(readFileSync(kept, "utf8"));
const server = await serve();
const browser = await chromium.launch();
const root = await browser.newBrowserCDPSession();
const wait = ms => new Promise(done => setTimeout(done, ms));
const middle = list => list.toSorted((a, b) => a - b)[list.length >> 1];

async function scene(build, name) {
  const context = await browser.newContext({ ...shape, serviceWorkers: "block" });
  const page = await context.newPage();
  page.on("pageerror", e => { console.error(build, name, e.message); process.exitCode = 1; });
  await page.addInitScript(instruments, hz);
  await page.addInitScript(game => {
    if (localStorage.getItem("room.game")) return;
    for (const [key, value] of Object.entries({ game, woke: 1, learned: 1, stars: 2, floated: 1, direct: 1, squeezed: 1 })) localStorage.setItem("room." + key, value);
  }, games[name] ?? games.float);
  const cdp = await context.newCDPSession(page);
  if (slow > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: slow });
  await cdp.send("Performance.enable");
  await page.goto(server.url + build + "/game/");
  await page.locator("#wake").waitFor({ state: "detached" });
  const { width, height } = shape.viewport, middleX = width / 2, reach = Math.min(width * .4, height * .27);
  await page.mouse.move(middleX + 20, height * .6);
  // The first touch starts the sound, as in a real game.
  await page.keyboard.press("Shift");
  await wait(name === "calm" || name === "star" ? 2500 : 700);
  if (name === "panel") {
    await page.locator("#settings").click();
    // The last sounds ring for five seconds.
    await wait(5500);
  }
  if (name === "end") {
    // Nearly full already. Keep dropping at the wall until one falls out.
    for (let i = 0; i < 40 && !await page.locator("#end").isVisible(); i++) {
      await page.mouse.click(middleX + (i % 2 ? -reach : reach), height * .55);
      await wait(700);
    }
    await wait(6000);
  }
  if (name === "float") await page.keyboard.press("f");
  await wait(300);
  const read = async () => {
    const all = await root.send("SystemInfo.getProcessInfo");
    const { metrics } = await cdp.send("Performance.getMetrics");
    const page_ = await page.evaluate(() => [drawn, graphics]);
    return { drawn: page_[0], graphics: page_[1], main: metrics.find(m => m.name === "TaskDuration").value * 1000,
      processor: all.processInfo.reduce((sum, p) => sum + p.cpuTime * 1000, 0), at: performance.now() };
  };
  const before = await read();
  await page.evaluate(() => { longest = 0; });
  const end = before.at + seconds * 1000;
  let seed = 5;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  while (performance.now() < end) {
    if (name === "drops") {
      const x = middleX + (2 * random() - 1) * reach;
      await page.mouse.move(x, height * .55, { steps: 6 });
      await page.mouse.down();
      await page.mouse.up();
      await wait(850);
    } else if (name === "float") {
      await page.mouse.move(middleX + (2 * random() - 1) * reach, height * (.4 + .35 * random()));
      await page.mouse.down();
      await page.mouse.move(middleX + (2 * random() - 1) * reach, height * (.4 + .35 * random()), { steps: 7 });
      await page.mouse.up();
      await wait(280);
    } else await wait(Math.min(250, Math.max(0, end - performance.now())));
  }
  const after = await read(), span = (after.at - before.at) / 1000;
  const longest = await page.evaluate(() => longest);
  await context.close();
  return { ...Object.fromEntries(["drawn", "graphics", "main", "processor"].map(key => [key, (after[key] - before[key]) / span])), longest };
}

try {
  const all = {};
  for (let round = 0; round < rounds; round++) {
    for (const name of only) for (const build of round % 2 ? [now, old] : [old, now]) {
      ((all[name] ??= {})[build] ??= []).push(await scene(build, name));
    }
  }
  const total = { [old]: {}, [now]: {} };
  console.log(`${hz} Hz, processor ${slow}x slower, ${shape.viewport.width} x ${shape.viewport.height} at ${shape.deviceScaleFactor}, middle of ${rounds}; milliseconds in a second, and the longest single one`);
  for (const name of only) for (const build of [old, now]) {
    const row = {};
    for (const key of ["drawn", "graphics", "main", "processor", "longest"]) {
      row[key] = middle(all[name][build].map(r => r[key]));
      total[build][key] = (total[build][key] ?? 0) + row[key] * minute[name];
    }
    console.log(name.padEnd(6), build.padEnd(8), Object.entries(row).map(([key, value]) => key + " " + value.toFixed(1).padStart(6)).join("   "));
  }
  if (only.length === 5) for (const key of ["drawn", "graphics", "main", "processor"]) {
    const a = total[old][key], b = total[now][key];
    console.log("minute", key.padEnd(10), a.toFixed(0).padStart(7), "->", b.toFixed(0).padStart(7), `(${(100 * (b / a - 1)).toFixed(0)} %)`);
  }
} finally {
  await browser.close();
  server.close();
}
