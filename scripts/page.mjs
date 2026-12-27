import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium, webkit } from "./silent.mjs";

const out = ".builds/04";
mkdirSync(out, { recursive: true });
const sizes = [[390,844], [844,390], [768,1024], [1440,900]];
const url = "http://localhost:5740/";
const only = process.argv.slice(2);
const pick = name => !only.length || only.some(arg => name.includes(arg));

async function ready(page) {
  await page.waitForFunction(() => !document.getElementById("wake"), null, { polling: 20, timeout: 8000 });
}

// Advance a frame at a time. Inputs, game and renderer all run as shipped.
function clock() {
  let next = 0, time = 0;
  const frames = new Map();
  window.requestAnimationFrame = f => { frames.set(++next, f); return next; };
  window.cancelAnimationFrame = id => frames.delete(id);
  window.advance = (count, ms = 50) => {
    for (let i = 0; i < count; i++) {
      time += ms;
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
  await ready(page);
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
    await page.keyboard.press("ArrowLeft");
    await advance(2);
    assert.equal(await page.locator("#jar").evaluate(el => getComputedStyle(el).outlineStyle), "none");
    assert.ok(await page.locator("#aim").isVisible());
    await shot("aim");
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
  const score = await page.locator("#total").textContent();
  assert.match(score, /^[1-9]\d{0,2}(,\d{3})*$/);
  assert.equal(await page.locator("#score").textContent(), score);
  assert.ok(!await page.locator("#goal").isVisible());
  await page.waitForTimeout(350);
  assert.match(await page.locator("#record").textContent(), /^Largest · /);
  assert.equal(await page.locator("#ladder .mini").count(), 11);
  assert.equal(await page.locator("#ladder .largest:not(.unknown)").count(), 1);
  await shot("end");
  if (width === 1440) {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.waitForFunction(() => document.querySelector("#jar").width === 1280, null, { polling: 20 });
    await advance(4);
    await page.locator("#total").evaluate(el => { el.textContent = "123,456"; });
    await shot("six");
    await page.locator("#total").evaluate((el, value) => { el.textContent = value; }, score);
  }
  if (width === 390 && touch) {
    assert.equal(await page.evaluate(() => window.sent), undefined);
    await click("share");
    await page.waitForFunction(() => window.sent > 1000, null, { polling: 40 });
    const download = page.waitForEvent("download");
    await click("save");
    await (await download).saveAs(out + "/" + name + "-photo.png");
  }
  const again = await page.locator("#again").boundingBox();
  const before = performance.now();
  if (touch) await page.locator("#again").tap({ force: true });
  else await page.keyboard.press("Enter");
  await advance(1);
  const elapsed = Math.round(performance.now() - before);
  assert.ok(elapsed < 1000);
  if (touch) {
    assert.equal(await page.locator("#jar").evaluate(el => getComputedStyle(el).outlineStyle), "none");
    await page.evaluate(() => advance(1, 10));
    await page.touchscreen.tap(again.x + again.width / 2, again.y + again.height / 2);
    await advance(14);
    assert.ok(await page.locator("#name:not(.melt)").isVisible(), "tapping Again twice must leave the first jelly in hand");
  }
  assert.equal(await page.locator("#score").textContent(), "0");
  assert.equal(await page.locator("#best").textContent(), score);
  assert.ok(!await page.locator("#end").isVisible());
  await click("collection");
  assert.equal(await page.locator("#kinds .mini").count(), 11);
  await shot("shelf");
  await page.keyboard.press("Escape");
  await click("settings");
  await click("today");
  assert.ok(!await page.locator("#drawer").isVisible());
  await click("settings");
  assert.equal(await page.locator("#today").getAttribute("aria-pressed"), "true");
  await click("music");
  await page.keyboard.press("m");
  await shot("settings");
  await click("new");
  await advance(1);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.context().setOffline(true);
  await page.reload();
  await ready(page);
  await advance(2);
  await click("settings");
  for (const [id, expected] of [["today", "true"], ["music", "false"], ["sound", "false"]]) {
    assert.equal(await page.locator("#" + id).getAttribute("aria-pressed"), expected);
  }
  assert.deepEqual(errors, []);
  console.log(name, drops, "attempts,", score, "points, replay in", elapsed, "ms, offline reload passed");
  await page.context().close();
}

async function star(browser, name) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(clock);
  await page.addInitScript(() => { Math.random = () => .42; });
  await page.goto(url);
  await ready(page);
  const advance = n => page.evaluate(n => advance(n), n);
  const button = page.locator("#star"), lesson = page.locator("#lesson");
  await advance(2);
  let drops = 0;
  while (!await page.getByText("Tap the star: everything floats", { exact: true }).isVisible() && drops < 90) {
    await page.touchscreen.tap(100 + 95 * (drops++ % 3), 550);
    if (await advance(12)) break;
  }
  await page.waitForTimeout(1100);
  await page.setViewportSize({ width: 320, height: 568 });
  await page.waitForFunction(() => document.querySelector("#jar").width === 320, null, { polling: 20 });
  await advance(1);
  const preview = await page.evaluate(() => {
    const diameter = parseFloat(document.body.style.getPropertyValue("--diameter"));
    const width = document.querySelector("#next i").offsetWidth;
    return { diameter, width };
  });
  assert.ok(Math.abs(preview.width - preview.diameter) < 1);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(() => document.querySelector("#jar").width === 390, null, { polling: 20 });
  const box = await button.boundingBox();
  assert.ok(box && box.width >= 56 && box.height >= 56);
  assert.equal(await lesson.textContent(), "Tap the star: everything floats");
  assert.equal(await page.locator("#bonus").innerText(), "×2");
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  // The captured drag belongs to the jar even if it ends on the star.
  await page.mouse.move(180, 460);
  await page.mouse.down();
  await page.mouse.move(x, y);
  await page.mouse.up();
  await advance(1);
  assert.ok(await button.isVisible());
  await page.touchscreen.tap(x, y);
  await advance(3);
  assert.ok(!await button.isVisible());
  assert.equal(await lesson.textContent(), "Throw two alike together");
  const score = async () => Number((await page.locator("#score").textContent()).replaceAll(",", ""));
  const before = await score();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Space");
  await advance(14);
  await page.waitForTimeout(350);
  await page.screenshot({ path: out + "/" + name + ".png" });
  assert.ok(await page.locator("#count").isVisible());
  const first = await page.locator("#count").boundingBox();
  let grew = false, multiplied = false;
  const directions = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
  for (let i = 0; i < 27 && await page.locator("#next.away").count(); i++) {
    await page.keyboard.press(directions[i % directions.length]);
    await page.keyboard.press("Space");
    await advance(10);
    const height = await page.evaluate(() => document.querySelector("#count")?.offsetHeight);
    if (height > first.height) grew = true;
    if (await page.locator("#gains > span b").count()) multiplied = true;
    if (i === 3) {
      await page.waitForTimeout(230);
      await page.screenshot({ path: out + "/" + name + "-count.png" });
    }
  }
  assert.ok(grew && multiplied);
  assert.ok(await page.locator("#sum").isVisible());
  assert.equal(await score(), before);
  await page.waitForTimeout(450);
  await page.screenshot({ path: out + "/" + name + "-sum.png" });
  await page.waitForFunction(() => !document.querySelector("#sum"), null, { polling: 30, timeout: 2500 });
  assert.ok(await score() > before);
  assert.ok(!await lesson.isVisible());
  assert.ok(!await page.locator("#end").isVisible());
  assert.deepEqual(errors, []);
  console.log(name, "star after", drops, "drops, drag, tap and return passed");
  await page.context().close();
}

async function revisit(browser, name) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await page.addInitScript(clock);
  await page.addInitScript(() => {
    Math.random = () => .1;
    window.ticks = 0;
    Object.defineProperty(navigator, "vibrate", { value: () => { window.ticks++; return true; } });
  });
  await page.goto(url);
  await ready(page);
  const advance = n => page.evaluate(n => advance(n), n);
  const tap = () => page.touchscreen.tap(195, 500);
  const click = id => page.locator("#" + id).click({ force: true });
  const score = () => page.locator("#score").textContent();
  await advance(2);
  await tap();
  await advance(4);
  await tap();
  await advance(1);
  assert.ok(await page.locator("#next i.queued").isVisible());
  await advance(4);
  assert.ok(!await page.locator("#next i.queued").isVisible());
  assert.equal(await score(), "0");
  await page.reload();
  await ready(page);
  await advance(30);
  assert.notEqual(await score(), "0", "the queued tap should complete a pair after reload");
  assert.equal(await page.evaluate(() => window.ticks), 0);
  assert.equal(await page.locator("#lesson").innerText(), "Straight onto its match: ×3");
  await page.waitForTimeout(220);
  await page.screenshot({ path: out + "/" + name + "-direct.png" });
  await page.reload();
  await ready(page);
  await advance(2);
  await tap();
  await advance(10);
  await tap();
  await advance(32);
  assert.ok(await page.evaluate(() => window.ticks > 0), "first touch enables vibration");
  assert.ok(!await page.locator("#lesson").isVisible(), "the direct hit lesson is only shown once");
  const before = await score();
  await click("settings");
  await click("today");
  assert.ok(await page.locator("#question").isVisible());
  await page.screenshot({ path: out + "/" + name + ".png" });
  await click("keep");
  assert.equal(await score(), before);
  await click("settings");
  assert.equal(await page.locator("#free").getAttribute("aria-pressed"), "true");
  await click("today");
  await click("change");
  assert.equal(await score(), "0");
  await click("settings");
  assert.equal(await page.locator("#today").getAttribute("aria-pressed"), "true");
  console.log(name, "queued tap, vibration on return and mode confirmation passed");
  await page.context().close();
}

for (const [engine, type] of Object.entries({ chromium, webkit })) {
  const browser = await type.launch();
  try {
    if (pick(engine + "-revisit")) await revisit(browser, engine + "-revisit");
    if (pick(engine + "-star")) await star(browser, engine + "-star");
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
