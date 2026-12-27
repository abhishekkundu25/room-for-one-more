import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";

const offline: Plugin = {
  name: "offline",
  apply: "build",
  enforce: "post",
  writeBundle({ dir }, bundle) {
    if (!bundle["index.html"]) return;
    const files = Object.keys(bundle).filter(name => name.startsWith("assets/"));
    files.push("index.html", "icon-48.png", "manifest.webmanifest", "jellies.webp");
    const hash = createHash("sha256");
    for (const file of files) hash.update(file).update(readFileSync(dir + "/" + file));
    const script = readFileSync("src/sw.js", "utf8")
      .replace('"VERSION"', JSON.stringify(hash.digest("hex").slice(0, 16)))
      .replace('["FILES"]', JSON.stringify(files.map(file => file === "index.html" ? "./" : file)));
    writeFileSync(dir + "/sw.js", script);
  },
};

export default defineConfig({
  base: "./",
  plugins: [offline],
  build: { target: "es2023", chunkSizeWarningLimit: 1500 },
});
