import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium, webkit } from "./silent.mjs";

const out = ".builds/22", url = "http://localhost:5920/";
const viewport = { width: 390, height: 844 };
mkdirSync(out, { recursive: true });

async function strip(page, name, shots) {
  const image = await page.evaluate(async shots => {
    const strip = document.createElement("canvas");
    strip.width = shots.length * 195;
    strip.height = 422;
    const pen = strip.getContext("2d");
    for (const [i, data] of shots.entries()) {
      const frame = new Image();
      frame.src = "data:image/png;base64," + data;
      await frame.decode();
      pen.drawImage(frame, i * 195, 0, 195, 422);
    }
    return strip.toDataURL().split(",")[1];
  }, shots.map(s => s.toString("base64")));
  writeFileSync(out + "/" + name + ".png", Buffer.from(image, "base64"));
}

async function slow(browser, name) {
  const page = await browser.newPage({ viewport, serviceWorkers: "block" });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  if (name === "chromium") {
    const session = await page.context().newCDPSession(page);
    await session.send("Emulation.setCPUThrottlingRate", { rate: 6 });
  } else {
    // WebKit has no CPU throttle. Occupy five of every six main-thread slices near startup.
    await page.addInitScript(() => {
      setTimeout(function load() {
        const end = performance.now() + 50;
        while (performance.now() < end) {}
        if (document.getElementById("wake") && end < 10000) setTimeout(load, 10);
      }, 6100);
    });
  }
  await page.addInitScript(() => {
    window.stages = [];
    new MutationObserver(records => {
      for (const record of records) {
        if (record.target.id === "light") window.stages.push(record.target.style.transform);
      }
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ["style"] });
  });
  let release;
  const stalled = new Promise(resolve => { release = resolve; });
  await page.route("**/assets/main-*.js", async route => { await stalled; await route.continue(); });
  await page.goto(url, { waitUntil: "domcontentloaded" });
  const shots = [await page.screenshot()];
  const size = () => page.locator("#glass").boundingBox();
  const before = await size();
  await page.waitForTimeout(950);
  const after = await size();
  assert.ok(Math.abs(before.height - after.height) > 2);
  shots.push(await page.screenshot());
  await page.waitForFunction(() => getComputedStyle(document.querySelector("#slow")).opacity === "1", null, { timeout: 8500 });
  shots.push(await page.screenshot());
  release();
  for (let i = 0; i < 20 && await page.locator("#wake").count(); i++) {
    shots.push(await page.screenshot());
    await page.waitForTimeout(30);
  }
  await page.locator("#wake").waitFor({ state: "detached", timeout: 4000 });
  shots.push(await page.screenshot());
  const stages = await page.evaluate(() => window.stages);
  assert.ok(stages.length >= 4 && stages.at(-1) === "translateY(0%)");
  assert.deepEqual(errors, []);
  await strip(page, name + "-slow", shots);
  console.log(name, "sleep, six-second hint, progress and hand passed,", shots.length, "frames");
  await page.context().close();
}

async function reduced(browser) {
  const page = await browser.newPage({ viewport, reducedMotion: "reduce", serviceWorkers: "block" });
  await page.addInitScript(() => {
    window.hopped = false;
    new MutationObserver(() => {
      if (document.getElementById("twin")) window.hopped = true;
    }).observe(document, { subtree: true, childList: true });
  });
  await page.goto(url);
  await page.locator("#wake").waitFor({ state: "detached", timeout: 5000 });
  assert.equal(await page.evaluate(() => window.hopped), false);
  await page.context().close();
}

async function retry(browser, name, failure) {
  const page = await browser.newPage({ viewport, serviceWorkers: "block" });
  if (failure === "graphics") {
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        if (type === "webgl2" && !sessionStorage.getItem("failed")) {
          sessionStorage.setItem("failed", "1");
          return null;
        }
        return get.call(this, type, ...args);
      };
    });
  } else {
    await page.route("**/assets/" + failure + "-*.js", route => route.fulfill({ status: 503 }));
  }
  await page.goto(url);
  await page.locator("#retry").waitFor({ timeout: 4000 });
  await page.screenshot({ path: out + "/" + name + "-retry.png" });
  await page.unrouteAll();
  await page.locator("#retry a").click();
  await page.locator("#wake").waitFor({ state: "detached", timeout: 5000 });
  console.log(name, failure, "retry passed");
  await page.context().close();
}

for (const [name, engine] of Object.entries({ chromium, webkit })) {
  const browser = await engine.launch();
  try {
    await slow(browser, name);
    await reduced(browser);
    for (const failure of ["index", "main", "graphics"]) await retry(browser, name, failure);
  } finally {
    await browser.close();
  }
}
