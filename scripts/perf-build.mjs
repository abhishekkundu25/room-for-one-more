// Two versions side by side: node scripts/perf-build.mjs <name> [commit]. Without a commit it takes the working tree.
// Each gets the game and the frozen moments of today's perf.html, in .builds/perf/<name>/.
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { build } from "vite";

const [name, commit] = process.argv.slice(2);
if (!name) throw Error("Which name?");
const root = resolve("."), out = resolve(".builds/perf", name), vite = resolve("node_modules/vite/bin/vite.js");
let from = root;
rmSync(out, { recursive: true, force: true });
if (commit) {
  from = resolve(".builds/perf/source", name);
  rmSync(from, { recursive: true, force: true });
  mkdirSync(from, { recursive: true });
  execFileSync("sh", ["-c", `git archive "$1" | tar -x -C "$2"`, "sh", commit, from]);
  copyFileSync("scripts/perf.html", from + "/scripts/perf.html");
}
execFileSync(process.execPath, [vite, "build", "--logLevel", "warn", "--outDir", out + "/game", "--emptyOutDir"], { cwd: from, stdio: "inherit" });
await build({
  root: from, base: "./", configFile: false, logLevel: "warn",
  build: { target: "es2023", outDir: out + "/moments", emptyOutDir: true, chunkSizeWarningLimit: 1500, rollupOptions: { input: from + "/scripts/perf.html" } },
});
console.log("Built", name, commit ?? "from the working tree");
