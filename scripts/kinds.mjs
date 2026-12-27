import { build, preview } from "vite";
import { chromium, webkit } from "./silent.mjs";

const outDir = ".builds/06";
const config = { build: { outDir: outDir + "/site", rolldownOptions: { input: "kinds.html" } },
  preview: { host: "127.0.0.1", port: 5760, strictPort: true } };
await build(config);
const server = await preview(config);
let browser;
try {
  const useWebKit = process.argv.includes("webkit");
  browser = await (useWebKit ? webkit : chromium).launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 1400 } });
  page.on("pageerror", error => { console.error(error); process.exitCode = 1; });
  page.on("console", message => {
    if (message.type() === "error") { console.error(message.text()); process.exitCode = 1; }
  });
  await page.goto("http://127.0.0.1:5760/kinds.html");
  await page.waitForSelector("#moods figure:last-child", { timeout: 6000 });
  await page.waitForTimeout(300);
  if (useWebKit) {
    await page.screenshot({ path: outDir + "/webkit.png", fullPage: true });
  } else {
    await page.screenshot({ path: outDir + "/eleven.png", fullPage: true });
    await page.locator("#moods").screenshot({ path: outDir + "/eyes.png" });
    const cdp = await page.context().newCDPSession(page);
    for (const type of ["deuteranopia", "protanopia", "none"]) {
      await cdp.send("Emulation.setEmulatedVisionDeficiency", { type });
      if (type !== "none") await page.locator("#phone").screenshot({ path: outDir + "/" + type + ".png" });
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  await page.evaluate(() => window.scrollTo(0, 0));
  let pressed = 0;
  const jar = page.locator("#jar");
  for (const [x,y] of [[58,518],[325,539],[198,641],[201,558],[83,337],[301,342],
      [192,349],[283,611],[106,599],[112,447],[261,463]]) {
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.waitForTimeout(175);
    const label = await jar.getAttribute("aria-label");
    if (label !== "Pressing " + await page.locator("#large figcaption").nth(pressed).innerText()) {
      throw new Error("Missed jelly " + pressed + " at " + x + ", " + y);
    }
    if (++pressed === 11 && !useWebKit) await page.screenshot({ path: outDir + "/press.png" });
    await page.mouse.up();
  }
} finally {
  await browser?.close();
  await server.close();
}
