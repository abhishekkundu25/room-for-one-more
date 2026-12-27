import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium, webkit } from "./silent.mjs";

const out = ".builds/04";
mkdirSync(out, { recursive: true });
const sizes = [[390,844], [844,390], [768,1024], [1440,900]];
const url = "http://localhost:5740/";
const only = process.argv.slice(2);
const pick = name => !only.length || only.some(arg => name.includes(arg));

// Advance a frame at a time. Inputs, game and renderer all run as shipped.
function clock() {
  let next = 0, time = 0;
  const frames = new Map();
  window.requestAnimationFrame = f => { frames.set(++next, f); return next; };
  window.cancelAnimationFrame = id => frames.delete(id);
  window.advance = count => {
    for (let i = 0; i < count; i++) {
      time += 50;
      const callbacks = [...frames.values()];
      frames.clear();
      for (const f of callbacks) f(time);
    }
    return !document.querySelector("#end").hidden;
  };
  Object.defineProperty(navigator, "share", { value: async ({ files }) => {
    window.sent = files[0].size;
  } });
  Object.defineProperty(navigator, "canShare", { value: () => true });
}

async function play(browser, name, width, height, touch) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, reducedMotion: touch ? "no-preference" : "reduce" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  page.setDefaultTimeout(4000);
  await page.addInitScript(clock);
  await page.goto(url);
  const advance = n => page.evaluate(n => advance(n), n);
  const shot = tag => page.screenshot({ path: out + "/" + name + "-" + tag + ".png" });
  const click = id => page.locator("#" + id).click({ force: true });
  await advance(2);
  assert.deepEqual(errors, []);
  assert.ok(await page.locator("#goal").isVisible());
  await shot("open");
  if (!touch) {
    for (const id of ["jar", "collection", "settings"]) {
      await page.keyboard.press("Tab");
      assert.equal(await page.evaluate(() => document.activeElement.id), id);
    }
    await page.keyboard.press("Enter");
    assert.ok(await page.locator("#drawer").isVisible());
    await page.keyboard.press("Escape");
    await page.keyboard.press("r");
  }
  let seed = 8, drops = 0, over = false;
  while (!over && drops < 240) {
    seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
    if (touch) {
      await page.touchscreen.tap(Math.round(width / 2 + (seed / 2**32 - .5) * Math.min(width * .84, height * .52)), Math.round(height * .7));
    } else {
      const arrow = seed & 4096 ? "ArrowLeft" : "ArrowRight";
      await page.keyboard.down(arrow);
      over = await advance(1 + seed % 8);
      await page.keyboard.up(arrow);
      if (over) break;
      await page.keyboard.press("Space");
    }
    over = await advance(11);
    if (++drops === 18) await shot("play");
  }
  assert.ok(over, "A game must end");
  const score = Number(await page.locator("#total").textContent());
  assert.ok(score > 0);
  assert.ok(!await page.locator("#goal").isVisible());
  await page.waitForTimeout(350);
  await shot("end");
  if (width === 1440) {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.waitForFunction(() => document.querySelector("#jar").width === 1280, null, { polling: 20 });
    await advance(4);
    await page.locator("#total").evaluate(el => { el.textContent = "123,456"; });
    await shot("six");
    await page.locator("#total").evaluate((el, value) => { el.textContent = value; }, String(score));
  }
  if (width === 390 && touch) {
    assert.equal(await page.evaluate(() => window.sent), undefined);
    await click("share");
    await page.waitForFunction(() => window.sent > 1000, null, { polling: 40 });
    const download = page.waitForEvent("download");
    await click("save");
    await (await download).saveAs(out + "/" + name + "-photo.png");
  }
  const before = performance.now();
  if (touch) await page.locator("#again").tap({ force: true });
  else await page.keyboard.press("Enter");
  await advance(1);
  const elapsed = Math.round(performance.now() - before);
  assert.ok(elapsed < 1000);
  assert.equal(await page.locator("#score").textContent(), "0");
  assert.equal(await page.locator("#best").textContent(), String(score));
  assert.ok(!await page.locator("#end").isVisible());
  await click("collection");
  assert.equal(await page.locator("#kinds .mini").count(), 11);
  await shot("shelf");
  await page.keyboard.press("Escape");
  await click("settings");
  await click("today");
  await click("music");
  await page.keyboard.press("m");
  await shot("settings");
  await click("new");
  await advance(1);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.context().setOffline(true);
  await page.reload();
  await advance(2);
  await click("settings");
  for (const [id, expected] of [["today", "true"], ["music", "false"], ["sound", "false"]]) {
    assert.equal(await page.locator("#" + id).getAttribute("aria-pressed"), expected);
  }
  assert.deepEqual(errors, []);
  console.log(name, drops, "attempts,", score, "points, replay in", elapsed, "ms, offline reload passed");
  await page.context().close();
}

for (const [engine, type] of Object.entries({ chromium, webkit })) {
  const browser = await type.launch();
  try {
    for (const [width,height] of sizes) {
      for (const input of ["touch", "keys"]) {
        const name = [engine, width, input].join("-");
        if (pick(name)) await play(browser, name, width, height, input === "touch");
      }
    }
  } finally {
    await browser.close();
  }
}
