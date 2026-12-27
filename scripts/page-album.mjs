import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium, webkit } from "./silent.mjs";

const out = ".builds/22";
mkdirSync(out, { recursive: true });

async function album(browser, name) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.setDefaultTimeout(4000);
  const shot = tag => page.screenshot({ path: out + "/" + name + "-" + tag + ".png" });
  const saved = () => page.evaluate(() => localStorage.getItem("room.game"));
  const ready = () => page.locator("#wake").waitFor({ state: "detached" });
  const grid = page.locator("#kinds"), buttons = grid.locator("button");
  const tap = id => page.locator("#" + id).tap();
  await page.addInitScript(() => { Math.random = () => .1; });
  await page.goto("http://localhost:5920/");
  await ready();
  await tap("collection");
  assert.equal(await buttons.count(), 0);
  assert.equal(await grid.locator(".unknown").count(), 11);
  assert.equal(await grid.textContent(), "");
  await shot("sleepers");
  await page.touchscreen.tap(6, 14);
  await page.locator("#shelf").waitFor({ state: "hidden" });
  await page.touchscreen.tap(195, 600);
  await page.waitForTimeout(600);
  await page.touchscreen.tap(195, 600);
  await tap("collection");
  assert.equal(JSON.parse(await saved()).run.total, 0);
  assert.equal(await buttons.count(), 1);
  await shot("first");
  const first = await buttons.first().textContent();
  await buttons.first().tap();
  assert.equal(await page.locator("#who").textContent(), first);
  const before = await saved();
  await page.waitForTimeout(680);
  await shot("awake");
  const box = await page.locator("#poke").boundingBox();
  await page.mouse.move(box.x + box.width * .73, box.y + box.height * .23);
  await page.mouse.down();
  await page.waitForTimeout(185);
  await shot("poked");
  await page.mouse.up();
  await page.waitForTimeout(330);
  await shot("released");
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(250);
  await shot("side");
  assert.equal(await saved(), before);
  await tap("back");
  assert.equal(await page.evaluate(() => document.activeElement.textContent), first);
  await buttons.first().press("Enter");
  await page.keyboard.press("Space");
  await page.touchscreen.tap(8, 18);
  await page.locator("#shelf").waitFor({ state: "hidden" });
  await page.waitForTimeout(150);
  await shot("resume");
  await page.locator("#score").waitFor({ state: "visible" });
  assert.equal(JSON.parse(await saved()).run.drops, 2);
  // Points gather for two seconds before they are written.
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("room.game")).run.total > 0, null, { timeout: 2500 });

  // Show the same album a returning player with every discovery sees.
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem("room.game"));
    save.made.fill(1);
    save.lessons = 3;
    localStorage.setItem("room.game", JSON.stringify(save));
  });
  await page.reload();
  await ready();
  await tap("collection");
  assert.equal(await buttons.count(), 13);
  for (const [width, height] of [[844, 390], [568, 320], [320, 568], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(90);
    await shot("family-" + width);
    const overflow = await page.locator("#shelf").evaluate(d => [d.scrollWidth - d.clientWidth, d.scrollHeight - d.clientHeight]);
    assert.deepEqual(overflow, [0, 0], name + " at " + width);
  }
  for (const button of await buttons.all()) {
    const title = await button.textContent();
    await button.tap();
    assert.equal(await page.locator("#who").textContent(), title);
    assert.ok((await page.locator("#about").textContent()).split(" ").length <= 8);
    await page.waitForTimeout(550);
    await shot(title.replace(" ", ""));
    await tap("poke");
    await page.waitForTimeout(145);
    await shot(title.replace(" ", "") + "-tap");
    await tap("back");
  }
  await page.keyboard.press("Escape");
  await page.locator("#shelf").waitFor({ state: "hidden" });
  assert.deepEqual(errors, []);
  console.log(name, "discovery, pause, poke, rotation, back, close, layouts and all 13 portraits passed");
  await page.context().close();
}

for (const [name, engine] of Object.entries({ chromium, webkit })) {
  const browser = await engine.launch();
  try { await album(browser, name); }
  finally { await browser.close(); }
}
