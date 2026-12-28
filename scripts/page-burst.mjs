import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { makeJar } from "../src/jar/index.ts";
import { makeGame } from "../src/rules/index.ts";
import { chromium, webkit } from "./silent.mjs";

const out = ".builds/04", url = "http://localhost:5740/";
mkdirSync(out, { recursive: true });
const points = new Intl.NumberFormat("en-US").format;

function save(drops, star) {
  const jar = makeJar(0);
  for (const [kind, x] of [[10,-.14],[6,.29],[2,.1],[3,.35],[0,-.39],[4,-.15],[1,.4]]) {
    jar.hold(kind, x);
    jar.drop();
    jar.step(2, () => {});
  }
  jar.ripen(0, drops / 12);
  return JSON.stringify({
    version: 2, mode: "free", best: 19876, made: Array(11).fill(1), lessons: 3, taughtRipe: drops >= 9,
    run: {
      holds: 0, next: 1, total: 12345, drops: 98, seed: 42, x: 0, wait: 0, chain: 0, largest: 10,
      jar: jar.save(), star: { juice: star ? 1 : .56, floats: 0, uses: 1, merges: 0, safe: 0 },
    },
  });
}

// Find the landing with the same jar and the same steps as the page.
function play(record) {
  const game = makeGame(makeJar, { get: () => record, set() {} }, () => new Date(0));
  const events = {};
  game.step(0, () => {});
  game.step(.05, () => {});
  game.drop();
  for (let i = 1; i <= 120; i++) {
    game.step(.05, e => { events[e.kind] = { ...e, frame: i }; });
    if (events.burst) break;
  }
  assert.ok(events.brim && events.burst && events.word);
  return events;
}

async function visit(browser, name, record, reducedMotion = "no-preference") {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.setDefaultTimeout(4000);
  await page.addInitScript(record => {
    localStorage.setItem("room.game", record);
    localStorage.setItem("room.woke", "1");
    localStorage.setItem("room.floated", "1");
    const frames = new Map();
    let next = 0, time = 0;
    window.requestAnimationFrame = fn => { frames.set(++next, fn); return next; };
    window.cancelAnimationFrame = id => frames.delete(id);
    window.advance = count => {
      for (let i = 0; i < count; i++) {
        time += 50;
        const pending = [...frames.values()];
        frames.clear();
        for (const fn of pending) fn(time);
      }
    };
  }, record);
  await page.goto(url);
  await page.waitForFunction(() => !document.getElementById("wake"), null, { polling: 20 });
  const step = count => page.evaluate(count => advance(count), count);
  const stored = () => page.evaluate(() => {
    window.dispatchEvent(new Event("pagehide"));
    return JSON.parse(localStorage.getItem("room.game"));
  });
  const shot = tag => page.screenshot({ path: out + "/" + name + "-" + tag + ".png" });
  const close = async () => {
    assert.deepEqual(errors, []);
    await page.context().close();
  };
  await step(2);
  return { page, step, stored, shot, close };
}

async function burst(browser, name, star) {
  const record = save(11, star);
  const { brim, burst, word } = play(record);
  const { page, step, stored, shot, close } = await visit(browser, name, record, star ? "reduce" : "no-preference");
  const score = () => page.locator("#score").textContent();
  if (!star) await shot("ripe");
  await page.keyboard.press("Space");
  await step(brim.frame);
  assert.ok((await stored()).run.brim);
  if (!star) await shot("brim");
  await page.touchscreen.tap(125, 550);
  await page.touchscreen.tap(234, 550);
  await step(1);
  assert.equal((await stored()).run.drops, 99);
  assert.ok(await page.locator("#next i.queued").count());
  if (star) await page.keyboard.press("KeyF");
  await step(burst.frame - brim.frame - 1);
  const sum = page.locator("#sum");
  assert.equal(await sum.locator("strong").textContent(), word.text);
  assert.equal(await score(), points(12345));
  assert.equal(await page.locator("#next i.queued").count(), 0);
  const after = (await stored()).run;
  assert.equal(after.total, 12345 + burst.gain);
  assert.equal(after.drops, star ? 99 : 100);
  if (star) {
    assert.ok(after.star.floats > 0);
    assert.equal(await sum.evaluate(el => el.getAnimations({ subtree: true }).length), 1);
  } else {
    let last = 0;
    for (const ms of [0, 150, 400, 800, 1100, 1300, 1450, 1650, 1800]) {
      await step((ms - last) / 50);
      last = ms;
      await sum.evaluate((el, t) => {
        for (const a of el.getAnimations({ subtree: true })) { a.pause(); a.currentTime = t; }
      }, ms);
      await shot("burst-" + ms);
    }
  }
  await sum.evaluate(el => { for (const a of el.getAnimations({ subtree: true })) a.finish(); });
  await sum.waitFor({ state: "detached" });
  assert.equal(await score(), points((await stored()).run.total));
  if (!star) {
    let over = false, i = 0;
    while (!over && i++ < 200) {
      await page.touchscreen.tap(80 + (i * 59 % 230), 540);
      await step(12);
      over = await page.locator("#end").isVisible();
    }
    assert.ok(over);
    assert.equal(await page.locator("#total").textContent(), await score());
    assert.ok(Number((await score()).replaceAll(",", "")) >= 12345 + burst.gain);
    await page.locator("#again").tap({ force: true });
    await step(12);
    assert.equal(await score(), "0");
    console.log(name, "played to the spill and restarted after", i, "more attempts");
  }
  await close();
  console.log(name, star ? "reduced motion and deferred star" : "one queued tap and score", burst.gain, word.text);
}

async function lesson(browser, name) {
  const { page, step, stored, shot, close } = await visit(browser, name, save(8, false));
  await page.keyboard.press("Space");
  await step(60);
  assert.equal(await page.locator("#lesson").innerText(), "It is ripe. Match it, or let it burst");
  assert.equal((await stored()).taughtRipe, true);
  await shot("lesson");
  await close();
}

writeFileSync(out + "/ripe.json", save(11, false));
for (const [name, engine] of Object.entries({ chromium, webkit })) {
  const browser = await engine.launch();
  try {
    await lesson(browser, name);
    await burst(browser, name, false);
    await burst(browser, name, true);
  } finally { await browser.close(); }
}
