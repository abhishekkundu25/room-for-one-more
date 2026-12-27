// Compares two builds on the same frozen moments, pixel by pixel, then their cost in turns.
// node scripts/perf-picture.mjs <old> <new> [webkit] [cost] [look] [only=full,float] [rounds=7] [walk=200]
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium, webkit } from "./silent.mjs";
import { serve } from "./perf-serve.mjs";

const [old, now, ...rest] = process.argv.slice(2);
const option = (name, usual) => rest.find(a => a.startsWith(name + "="))?.split("=")[1] ?? usual;
const only = option("only")?.split(","), rounds = Number(option("rounds", 7));
const sizes = { phone: [390, 844, Number(option("density", 3))], desk: [1440, 900, 2] };
const server = await serve();
const browser = await (rest.includes("webkit") ? webkit : chromium).launch();
const middle = list => list.toSorted((a, b) => a - b)[list.length >> 1];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on("pageerror", e => { console.error(e.message); process.exitCode = 1; });
  page.on("console", m => { if (m.type() === "error") { console.error(m.text()); process.exitCode = 1; } });
  for (const [size, shape] of Object.entries(sizes)) {
    if (option("size", size) !== size) continue;
    await page.goto(server.url);
    const names = await page.evaluate(async ({ builds, shape }) => {
      window.sides = [];
      for (const name of builds) {
        const side = document.createElement("iframe");
        side.style.cssText = `position:fixed;left:0;top:0;border:0;width:${shape[0]}px;height:${shape[1]}px`;
        side.src = `/${name}/moments/scripts/perf.html`;
        document.body.append(side);
        await new Promise(done => { side.onload = done; });
        while (!side.contentWindow.scenes) await new Promise(next => setTimeout(next, 20));
        side.contentWindow.size(...shape);
        await side.contentWindow.prepare();
        sides.push(side.contentWindow);
      }
      return sides[0].scenes;
    }, { builds: [old, now], shape });
    const walk = Number(option("walk", 0));
    if (walk) names.push(...Array(walk).fill("walk"));
    let looks = 0, most = 0;
    for (const name of names) {
      if (only && !only.includes(name) && name !== "walk") continue;
      const { url, ...result } = await page.evaluate(name => {
        const [a, b] = sides.map(side => side.show(name));
        if (a.width !== b.width || a.height !== b.height) return { size: [a.width, a.height, b.width, b.height] };
        let worst = 0, off = 0, light = 0, x0 = Infinity, x1 = -1, y0 = Infinity, y1 = -1;
        const sheet = document.createElement("canvas");
        sheet.width = a.width;
        sheet.height = a.height;
        const pen = sheet.getContext("2d"), image = pen.createImageData(a.width, a.height);
        for (let i = 0; i < a.pixels.length; i += 4) {
          let d = 0;
          for (let c = 0; c < 3; c++) {
            d = Math.max(d, Math.abs(a.pixels[i + c] - b.pixels[i + c]));
            light += a.pixels[i + c];
          }
          const x = i / 4 % a.width, y = a.height - 1 - Math.floor(i / 4 / a.width), at = 4 * (y * a.width + x);
          if (d > 2) {
            off++;
            x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
          }
          worst = Math.max(worst, d);
          image.data[at] = Math.min(255, d * 24);
          image.data[at + 1] = b.pixels[i + 1] / 3;
          image.data[at + 2] = b.pixels[i + 2] / 3;
          image.data[at + 3] = 255;
        }
        pen.putImageData(image, 0, 0);
        return { worst, off, mean: +(light / a.pixels.length * 4 / 3).toFixed(1), box: off ? [x0, y0, x1, y1] : undefined, errors: a.error || b.error || undefined, url: off ? sheet.toDataURL() : undefined };
      }, name);
      if (url) {
        mkdirSync(".builds/perf/off", { recursive: true });
        writeFileSync(`.builds/perf/off/${now}-${size}-${name}${name === "walk" ? looks : ""}.png`, Buffer.from(url.split(",")[1], "base64"));
      }
      if (name === "walk") {
        looks++;
        most = Math.max(most, result.worst ?? 255);
        if (result.off || result.size) console.log(size, "walk", looks, JSON.stringify(result));
        if (rest.includes("look") && looks % Math.ceil(walk / 21) === 0) {
          const picture = await page.evaluate(() => {
            sides[1].show("same");
            return sides[1].document.querySelector("canvas").toDataURL();
          });
          mkdirSync(".builds/perf/look", { recursive: true });
          writeFileSync(`.builds/perf/look/walk-${String(looks).padStart(3, "0")}.png`, Buffer.from(picture.split(",")[1], "base64"));
        }
        if (looks === walk) console.log(size, "walk of", walk, "pictures, worst", most);
        continue;
      }
      if (rest.includes("look")) {
        for (const i of [0, 1]) {
          const picture = await page.evaluate(({ name, i }) => {
            sides[i].show(name);
            return sides[i].document.querySelector("canvas").toDataURL();
          }, { name, i });
          mkdirSync(".builds/perf/look", { recursive: true });
          writeFileSync(`.builds/perf/look/${size}-${name}-${[old, now][i]}.png`, Buffer.from(picture.split(",")[1], "base64"));
        }
      }
      let cost = "";
      if (rest.includes("cost")) {
        const times = await page.evaluate(async rounds => {
          const times = sides.map(() => ({ gpu: [], script: [] }));
          for (let round = -1; round < rounds; round++) {
            for (const [i, side] of sides.entries()) {
              const { gpu, script } = await side.cost(16);
              if (round < 0) continue;
              times[i].gpu.push(gpu);
              times[i].script.push(script);
            }
          }
          return times;
        }, rounds);
        const [a, b] = times.map(t => middle(t.gpu)), change = middle(times[0].gpu.map((t, i) => times[1].gpu[i] / t - 1));
        cost = ` graphics ${a.toFixed(3)} -> ${b.toFixed(3)} ms (${(100 * change).toFixed(1)} %)`;
      }
      console.log(size, name.padEnd(12), JSON.stringify(result), cost);
    }
  }
} finally {
  await browser.close();
  server.close();
}
