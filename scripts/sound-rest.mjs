// The audio clock stops while nobody listens and starts again: node scripts/sound-rest.mjs <build in .builds/perf>
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium, webkit } from "./silent.mjs";
import { serve } from "./perf-serve.mjs";

const saves = JSON.parse(readFileSync(".builds/perf/saves.json", "utf8")), server = await serve();
for (const [name, engine] of Object.entries({ chromium, webkit })) {
  const browser = await engine.launch(), page = await browser.newPage({ viewport: { width: 1100, height: 800 }, serviceWorkers: "block" });
  await page.addInitScript(game => {
    if (!localStorage.getItem("room.game")) localStorage.setItem("room.game", game);
    localStorage.setItem("room.woke", 1);
    window.made = 0;
    const Real = AudioContext;
    window.AudioContext = class extends Real { constructor(...a) { super(...a); window.device = this; } };
    const make = BaseAudioContext.prototype.createGain;
    BaseAudioContext.prototype.createGain = function () { made++; return make.call(this); };
  }, saves.float);
  await page.goto(server.url + process.argv[2] + "/game/");
  await page.locator("#wake").waitFor({ state: "detached" });
  const state = (is, timeout = 7000) => page.waitForFunction(is => device.state === is, is, { timeout, polling: 50 });
  const drop = async (n, side = 40) => { for (let i = 0; i < n; i++) { await page.mouse.click(550 + (i % 2 ? side : -side), 500); await page.waitForTimeout(650); } };
  await drop(1);
  await state("running", 1500);
  await page.locator("#settings").click();
  await state("suspended");
  await page.keyboard.press("Escape");
  await state("running", 1500);
  await page.keyboard.press("m");
  await page.waitForTimeout(100);
  const before = await page.evaluate(() => made);
  await drop(3);
  await page.keyboard.press("f");
  await state("suspended");
  await drop(2);
  assert.equal(await page.evaluate(() => made), before, "no voices for nobody");
  await page.keyboard.press("m");
  await state("running", 1500);
  await page.waitForTimeout(1200);
  assert.ok(!await page.locator("#end").isVisible(), "still in the game");
  assert.ok(await page.evaluate(() => made) > before, "the float goes on with its sound");
  await page.waitForTimeout(6000);
  for (let i = 0; i < 60 && !await page.locator("#end").isVisible(); i++) await drop(1, 220);
  await page.locator("#end").waitFor({ timeout: 9000 });
  await state("suspended", 9000);
  await page.mouse.click(550, 640);
  await state("running", 1500);
  await state("suspended", 9000);
  await page.locator("#again").click();
  await state("running", 1500);
  console.log(name, "sleeps under a panel, when muted and after the end, and wakes each time");
  await browser.close();
}
server.close();
