// How soon a calm jar answers: node scripts/perf-wake.mjs <build>... Counts refreshes and milliseconds from a move of the
// pointer to the next picture, and pictures under the static panels.
import { readFileSync } from "node:fs";
import { chromium, webkit } from "./silent.mjs";
import { serve } from "./perf-serve.mjs";

const game = JSON.parse(readFileSync(".builds/perf/saves.json", "utf8")).calm;
const server = await serve();
for (const [engine, type] of Object.entries({ chromium, webkit })) {
  const browser = await type.launch();
  for (const build of process.argv.slice(2)) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
    const page = await context.newPage();
    await page.addInitScript(game => {
      if (!localStorage.getItem("room.game")) localStorage.setItem("room.game", game);
      localStorage.setItem("room.woke", 1);
      window.asked = window.refreshes = window.drawn = 0;
      window.answers = [];
      const ask = requestAnimationFrame.bind(window);
      window.requestAnimationFrame = f => { asked++; return ask(f); };
      const draw = WebGL2RenderingContext.prototype.drawElementsInstanced;
      WebGL2RenderingContext.prototype.drawElementsInstanced = function (...args) {
        draw.apply(this, args);
        drawn++;
        if (window.moved) answers.push([refreshes - moved[0], performance.now() - moved[1]]);
        window.moved = undefined;
      };
      ask(function count() { refreshes++; ask(count); });
      addEventListener("pointermove", () => { window.moved ??= [refreshes, performance.now()]; }, true);
    }, game);
    await page.goto(server.url + build + "/game/");
    await page.locator("#wake").waitFor({ state: "detached" });
    await page.waitForTimeout(2500);
    for (let i = 0; i < 30; i++) {
      await page.mouse.move(150 + i % 2 * 90, 500);
      await page.waitForTimeout(900 + i * 7.3 % 33);
    }
    const answers = await page.evaluate(() => answers);
    const times = answers.map(a => a[1]).sort((a, b) => a - b);
    const still = async () => {
      await page.waitForTimeout(400);
      return page.evaluate(async () => {
        const a = [asked, drawn];
        await new Promise(done => setTimeout(done, 2000));
        return "asked " + (asked - a[0]) + " drawn " + (drawn - a[1]);
      });
    };
    await page.locator("#settings").click();
    const settings = await still();
    await page.keyboard.press("Escape");
    await page.locator("#collection").click();
    const album = await still();
    await page.locator("#kinds button").first().click();
    const portrait = await still();
    await page.locator("#back").click();
    const back = await still();
    await page.keyboard.press("Escape");
    const after = await still();
    console.log(engine, build, answers.length + " moves, refreshes until the picture, most", Math.max(...answers.map(a => a[0])),
      "ms middle", times[times.length >> 1].toFixed(1), "most", times.at(-1).toFixed(1), "\n  2 s of settings:", settings, "| album:", album, "| portrait:", portrait, "| back:", back, "| closed:", after);
    await context.close();
  }
  await browser.close();
}
server.close();
