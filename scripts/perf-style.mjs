// Style and layout work of one float, the very same in each build: node scripts/perf-style.mjs <old> <new> [rounds=7]
import { readFileSync } from "node:fs";
import { chromium } from "./silent.mjs";
import { serve } from "./perf-serve.mjs";

const [old, now, ...rest] = process.argv.slice(2);
const rounds = Number(rest.find(a => a.startsWith("rounds="))?.split("=")[1] ?? 7);
const game = JSON.parse(readFileSync(".builds/perf/saves.json", "utf8")).float;
const server = await serve(), browser = await chromium.launch(), all = { [old]: [], [now]: [] };
const middle = list => list.toSorted((a, b) => a - b)[list.length >> 1];
for (let round = 0; round < rounds; round++) for (const build of round % 2 ? [now, old] : [old, now]) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
  const page = await context.newPage(), cdp = await context.newCDPSession(page);
  await page.addInitScript(game => {
    if (!localStorage.getItem("room.game")) localStorage.setItem("room.game", game);
    localStorage.setItem("room.woke", 1);
    Math.random = () => .4;
    // Every refresh is a sixtieth of a second, and the hand follows a script.
    const ask = requestAnimationFrame.bind(window), press = code => dispatchEvent(new KeyboardEvent("keydown", { code }));
    let frame = 0;
    window.merges = 0;
    window.requestAnimationFrame = f => ask(() => {
      frame++;
      if (frame === 240) press("KeyF");
      if (frame > 260 && frame % 24 === 0) press(["ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown", "ArrowRight"][frame / 24 % 5]);
      if (frame > 260 && frame % 24 === 6) press("Space");
      window.frame = frame;
      f(frame * 1000 / 60);
    });
  }, game);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 });
  await cdp.send("Performance.enable");
  await page.goto(server.url + build + "/game/");
  await page.waitForFunction(() => window.frame > 235, null, { polling: 5 });
  const read = async () => Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map(m => [m.name, m.value]));
  const a = await read();
  await page.waitForFunction(() => window.frame > 900, null, { polling: 100, timeout: 60000 });
  const b = await read();
  all[build].push([1000 * (b.LayoutDuration - a.LayoutDuration), 1000 * (b.RecalcStyleDuration - a.RecalcStyleDuration), b.LayoutCount - a.LayoutCount, b.RecalcStyleCount - a.RecalcStyleCount]);
  if (!round) console.log(build, "score", await page.locator("#score").textContent());
  await context.close();
}
for (const build of [old, now]) console.log(build.padEnd(8), "layout ms", middle(all[build].map(r => r[0])).toFixed(1), "style ms", middle(all[build].map(r => r[1])).toFixed(1), "layouts", middle(all[build].map(r => r[2])), "styles", middle(all[build].map(r => r[3])), "| sums", all[build].map(r => (r[0] + r[1]).toFixed(1)).join(" "));
await browser.close();
server.close();
