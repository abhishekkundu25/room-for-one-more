// From opening the page to the first picture, in turns, always with empty caches.
// node scripts/perf-load.mjs <old> <new> [rounds=7]
import { readFileSync } from "node:fs";
import { chromium } from "./silent.mjs";
import { serve } from "./perf-serve.mjs";

const [old, now, ...rest] = process.argv.slice(2);
const rounds = Number(rest.find(a => a.startsWith("rounds="))?.split("=")[1] ?? 7);
const saved = JSON.parse(readFileSync(".builds/perf/saves.json", "utf8")).calm;
const server = await serve(), browser = await chromium.launch();
const middle = list => list.toSorted((a, b) => a - b)[list.length >> 1];
const cases = {
  "this Mac, first visit": {},
  "this Mac, game to go on with": { saved },
  "1.6 Mbit/s, 150 ms, processor 6x slower": { slow: 6 },
};
try {
  for (const [name, { saved, slow }] of Object.entries(cases)) {
    const all = { [old]: [], [now]: [] };
    for (let round = -1; round < rounds; round++) for (const build of round % 2 ? [now, old] : [old, now]) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, serviceWorkers: "block" });
      const page = await context.newPage(), cdp = await context.newCDPSession(page);
      page.on("pageerror", e => { console.error(build, e.message); process.exitCode = 1; });
      let bytes = 0;
      cdp.on("Network.loadingFinished", e => { bytes += e.encodedDataLength; });
      await cdp.send("Network.enable");
      await cdp.send("Performance.enable");
      if (slow) {
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: slow });
        await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 7.5e5 / 8 });
      }
      await page.addInitScript(saved => {
        if (saved) {
          localStorage.setItem("room.game", saved);
          localStorage.setItem("room.woke", "1");
        }
        const seen = new MutationObserver(() => {
          const wake = document.getElementById("wake");
          if (!document.getElementById("again") || wake && !wake.classList.contains("ready")) return;
          seen.disconnect();
          window.shown = performance.now();
        });
        seen.observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
      }, saved);
      await page.goto(server.url + build + "/game/");
      const shown = await (await page.waitForFunction(() => window.shown)).jsonValue();
      const paint = await page.evaluate(() => performance.getEntriesByName("first-contentful-paint")[0]?.startTime);
      await page.waitForTimeout(300);
      await cdp.send("HeapProfiler.collectGarbage");
      const { metrics } = await cdp.send("Performance.getMetrics");
      if (round >= 0) all[build].push([shown, paint, bytes, metrics.find(m => m.name === "JSHeapUsedSize").value]);
      await context.close();
    }
    for (const build of [old, now]) {
      const [shown, paint, bytes, heap] = [0, 1, 2, 3].map(k => middle(all[build].map(r => r[k])));
      console.log(name.padEnd(40), build.padEnd(8), "first picture", shown.toFixed(0), "ms, sleeping glass", paint?.toFixed(0), "ms, loaded", (bytes / 1000).toFixed(0), "kB, script memory", (heap / 1e6).toFixed(1), "MB");
    }
    console.log("  difference, middle of pairs", middle(all[old].map((r, i) => all[now][i][0] - r[0])).toFixed(0), "ms");
  }
} finally {
  await browser.close();
  server.close();
}
