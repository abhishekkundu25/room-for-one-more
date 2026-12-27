// How long the shaders take when the machine has never seen them, and how long they are in the language of the chip.
// node scripts/perf-start.mjs <old> <new> [rounds=9] [serial]
import { chromium } from "./silent.mjs";
import { serve } from "./perf-serve.mjs";

const [old, now, ...rest] = process.argv.slice(2);
const rounds = Number(rest.find(a => a.startsWith("rounds="))?.split("=")[1] ?? 9);
const server = await serve(), browser = await chromium.launch();
const middle = list => list.toSorted((a, b) => a - b)[list.length >> 1];
const times = { [old]: [], [now]: [] }, sizes = {};
try {
  for (let round = 0; round <= rounds; round++) for (const build of round % 2 ? [now, old] : [old, now]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on("pageerror", e => { console.error(e.message); process.exitCode = 1; });
    await page.addInitScript(serial => {
      const gl = WebGL2RenderingContext.prototype, source = gl.shaderSource, get = gl.getExtension;
      window.shaders = [];
      // A number that was never compiled before, so that no cache can answer.
      const never = (1 + Math.random()).toFixed(9);
      gl.shaderSource = function (shader, text) {
        const out = text.includes("gl_Position") ? `gl_Position=vec4(${never});` : `outColor=vec4(${never});`;
        source.call(this, shader, text.replace(/void main\(\)\s*{/, m => `${m} if(time==-${never}){${out}return;}`));
      };
      const compile = gl.compileShader;
      gl.compileShader = function (shader) {
        compile.call(this, shader);
        if (window.words) shaders.push(get.call(this, "WEBGL_debug_shaders").getTranslatedShaderSource(shader).length);
      };
      if (serial) gl.getExtension = function (name) { return name === "KHR_parallel_shader_compile" ? null : get.call(this, name); };
    }, rest.includes("serial"));
    // The first round only counts letters, since asking for them waits for the compiler.
    if (!round) await page.addInitScript(() => { window.words = true; });
    await page.goto(server.url + build + "/moments/scripts/perf.html");
    await page.waitForFunction(() => window.scenes);
    const [time, sizes_] = await page.evaluate(async () => {
      size(390, 844, 2);
      const start = performance.now();
      await prepare();
      const time = performance.now() - start;
      return [time, shaders];
    });
    if (round) times[build].push(time);
    if (!round) sizes[build] = sizes_;
    await page.context().close();
  }
  for (const build of [old, now]) console.log(build, "cold ms", times[build].map(t => t.toFixed(0)).join(" "), "middle", middle(times[build]).toFixed(1), "\n  translated", sizes[build].join(" "), "total", sizes[build].reduce((a, b) => a + b, 0));
} finally {
  await browser.close();
  server.close();
}
