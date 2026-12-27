// Print the game's own glass and faces for the home screen, the shelf and link previews.
import { writeFileSync } from "node:fs";
import { build } from "vite";
import { chromium } from "./silent.mjs";

const bundle = await build({
  configFile: false, logLevel: "error",
  build: { write: false, lib: { entry: "art.js", formats: ["iife"], name: "art" } },
  plugins: [{
    name: "portraits",
    resolveId(id) { if (id.endsWith("/art.js")) return id; },
    load(id) {
      if (id.endsWith("/art.js")) return `
        export { makePicture } from "./src/picture";
        export { makeJar } from "./src/jar";
        export { makeFaces, portrait } from "./src/faces";
        export { KINDS, RING, RADIUS } from "./src/contract";`;
    },
  }],
});
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.addScriptTag({ content: bundle[0].output[0].code });
  const files = await page.evaluate(() => {
    const { makePicture, makeJar, makeFaces, portrait, KINDS, RING, RADIUS } = art;
    const scene = document.createElement("canvas"), picture = makePicture(scene);
    const jar = makeJar(1), faces = makeFaces(), j = jar.jellies;
    const files = {};
    const game = { jar, state: { phase: "ready", danger: 0 } };
    function put(kind, x, y, guest = 0) {
      const r = RADIUS[kind];
      const slot = jar.hold(kind, x, guest);
      jar.drop();
      // Eyes open, before the first idle expression.
      portrait(faces.now[slot], kind, guest, .25);
      j.place[slot] = 2;
      j.x[slot] = x;
      j.y[slot] = y;
      j.age[slot] = 1;
      for (let i = 0; i < RING; i++) {
        const p = (slot * RING + i) * 2;
        j.ring[p] = x + r * Math.cos(i * 2 * Math.PI / RING);
        j.ring[p + 1] = y + r * Math.sin(i * 2 * Math.PI / RING);
      }
    }
    function context(w, h) {
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      return canvas.getContext("2d");
    }
    picture.resize(1800, 1800, 1);
    // Leave transparent space for filtering between neighbours at small sizes.
    const size = 192, pad = size / 16, cell = size + 2 * pad;
    const strip = context(cell * (KINDS + 2), cell);
    for (let i = 0; i < KINDS + 2; i++) {
      const guest = Math.max(0, i - KINDS + 1);
      const kind = guest ? 1 : i;
      jar.clear();
      put(kind, 0, .72, guest);
      const r = RADIUS[kind];
      picture.draw(0, game, faces);
      const a = picture.onScreen(-r, .72 + r), b = picture.onScreen(r, .72 - r);
      strip.save();
      strip.beginPath();
      strip.arc((i + .5) * cell, cell / 2, size / 2 - 1, 0, Math.PI * 2);
      strip.clip();
      strip.drawImage(scene, a.x, a.y, b.x-a.x, b.y-a.y, i*cell + pad, pad, size, size);
      strip.restore();
    }
    files["jellies.webp"] = strip.canvas.toDataURL("image/webp", .91);
    jar.clear();
    picture.resize(1700, 1700, 1);
    put(2, 0, .72);
    const edge = RADIUS[2] * 1.42;
    picture.draw(0, game, faces);
    const a = picture.onScreen(-edge, .72 + edge), b = picture.onScreen(edge, .72 - edge);
    for (const size of [48, 180, 192, 512]) {
      const icon = context(size, size);
      icon.imageSmoothingQuality = "high";
      icon.drawImage(scene, a.x, a.y, b.x-a.x, b.y-a.y, 0, 0, size, size);
      files["icon-" + size + ".png"] = icon.canvas.toDataURL();
    }
    jar.clear();
    picture.resize(1200, 630, 1);
    for (const [kind, x] of [
      [3,-.36],[5,-.15],[2,.11],[6,.29],[0,-.27],[4,-.35],[1,-.41],[7,.09],
      [2,-.21],[4,.36],[0,.25],[3,-.39],[1,-.25],[5,-.04],[2,.19],[0,.32],
    ]) {
      jar.hold(kind, x);
      jar.drop();
      jar.step(.8, () => {});
    }
    jar.hold(1, .11);
    for (let i = 0; i < 32; i++) faces.step(1/60, j, 0);
    picture.draw(0, game, faces);
    const cover = context(1200, 630);
    cover.drawImage(scene, 0, 0);
    cover.fillStyle = "#fff1db";
    cover.font = "600 57px ui-rounded, system-ui";
    cover.fillText("Room for", 76, 294);
    cover.fillText("One More", 76, 363);
    files["preview.jpg"] = cover.canvas.toDataURL("image/jpeg", .93);
    return files;
  });
  for (const [name, url] of Object.entries(files)) {
    if (process.argv.includes("--strip") && name !== "jellies.webp") continue;
    writeFileSync("public/" + name, Buffer.from(url.split(",")[1], "base64"));
  }
} finally {
  await browser.close();
}
