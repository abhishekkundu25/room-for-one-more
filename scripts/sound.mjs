// node scripts/sound.mjs [--webkit] writes files only. Nothing plays.
import { build } from "vite";
import { execFileSync, spawnSync } from "node:child_process";
import { chromium, webkit } from "./silent.mjs";

const dir = ".builds/17";
const rate = 48000;

export async function studio() {
  await build({
    configFile: false, publicDir: false, logLevel: "error",
    build: { outDir: dir + "/build", lib: { entry: "scripts/sound-game.mjs", name: "jar", formats: ["iife"], fileName: () => "sound.js" } },
  });
  const browser = await (process.argv.includes("--webkit") ? webkit : chromium).launch();
  return {
    close: () => browser.close(),
    async wake() {
      const page = await browser.newPage({ hasTouch: true });
      try {
        await page.addScriptTag({ path: dir + "/build/sound.js" });
        await page.evaluate(() => {
          window.AudioContext = class extends AudioContext {
            constructor(options) {
              super(options);
              if (this.destination.gain?.value !== 0) throw Error("Expected silent output");
              window.device = this;
            }
          };
          const game = window.jar.round();
          const start = performance.now();
          const sound = window.jar.makeSound();
          window.times = { open: performance.now() - start };
          if (!window.device) throw Error("No muted device");
          window.addEventListener("touchend", () => {
            game.drop();
            const events = [];
            game.step(1 / 60, e => events.push(e));
            const begin = performance.now();
            sound.wake();
            window.times.wake = performance.now() - begin;
            for (const event of events) sound.hear(event, game.jar.jellies);
            sound.step(1 / 60, game);
            window.times.first = performance.now() - begin;
          });
        });
        await page.touchscreen.tap(90, 90);
        await page.waitForFunction(() => window.times.first !== undefined && window.device.currentTime > .03 && window.device.state === "running", null, { timeout: 3000 });
        return await page.evaluate(() => window.times);
      } finally {
        await page.close();
      }
    },
    async render(take) {
      const page = await browser.newPage();
      try {
        await page.addScriptTag({ path: dir + "/build/sound.js" });
        const { pcm, ...stats } = await page.evaluate(record, { rate, ...take });
        return { ...stats, data: Buffer.from(pcm, "base64") };
      } finally {
        await page.close();
      }
    },
  };
}

async function record({ rate, seconds, events, music = true, fill = 0, single }) {
  const specimen = single !== undefined ? window.jar.specimen(single) : null;
  const live = events || specimen ? null : window.jar.round();
  function play(game, frame, hear) {
    if (frame % 54 === 0 && game.state.phase === "ready") {
      game.aim(.43 * Math.cos(frame * .31));
      game.drop();
    }
    game.step(1 / 60, hear);
  }
  if (live) {
    const rehearsal = window.jar.round();
    let frame = 0;
    while (rehearsal.state.phase !== "over" && frame < 7200) play(rehearsal, frame++, () => {});
    seconds = Math.ceil(frame / 60) + 4;
  }
  let now = 0;
  const ctx = new OfflineAudioContext(2, Math.round(seconds * rate), rate);
  // Advance the scheduler in frames, then render the native graph in one pass.
  Object.defineProperty(ctx, "currentTime", { get: () => now });
  ctx.resume = async () => {};
  window.AudioContext = function () { return ctx; };
  const changes = [];
  for (const proto of [OscillatorNode.prototype, AudioBufferSourceNode.prototype]) {
    for (const [action, n] of [["start", 1], ["stop", -1]]) {
      const run = proto[action];
      proto[action] = function (time, ...args) {
        changes.push([time, n]);
        return run.call(this, time, ...args);
      };
    }
  }
  const { RING, RADIUS } = window.jar;
  const j = { end: 60, id: Array.from({ length: 60 }, (_, i) => i + 1),
    ring: new Float32Array(60 * RING * 2), melt: new Float32Array(60),
    poke: new Float32Array(60), shiver: new Float32Array(60), kind: Array(60).fill(0), place: Array(60).fill(2),
    x: Array(60).fill(0), vy: Array(60).fill(0), y: Array(60).fill(.3), press: Array(60).fill(0) };
  const game = { state: {}, jar: { top: fill * 1.25, jellies: j } };
  const sound = window.jar.makeSound();
  sound.music(music);
  sound.wake();
  let cursor = 0, score = 0, longest = 0, cost = 0;
  const fall = {};
  function hear(event) {
    if (event.kind === "out" && fall.slot === undefined) {
      fall.slot = event.slot;
      fall.out = now;
    }
    if (event.kind === "land" && event.slot === fall.slot && event.y < .5) fall.land ??= now;
    if (event.kind === "over") fall.over = now;
    if (event.kind === "score") {
      score++;
      longest = Math.max(longest, event.chain);
    }
    const start = performance.now();
    sound.hear(event, (live || specimen).jar.jellies);
    cost += performance.now() - start;
  }
  const ms = [];
  for (let frame = 0; frame < seconds * 60; frame++) {
    now = frame / 60;
    cost = 0;
    if (live) play(live, frame, hear);
    if (specimen) specimen.step(frame, hear);
    const t = performance.now();
    while (events && cursor < events.length && events[cursor].at <= now + 1e-6) {
      const e = events[cursor++];
      if (e.kind === "music") sound.music(e.on);
      else if (e.kind === "mute") sound.mute(e.on);
      else if (e.kind === "shape") {
        const i = e.slot ?? 0;
        j.kind[i] = e.of ?? j.kind[i];
        j.x[i] = e.x ?? 0;
        j.press[i] = e.press ?? 0;
        j.vy[i] = e.vy ?? 0;
        j.poke[i] = e.poke ?? 0;
        j.shiver[i] = e.shiver ?? 0;
        for (let k = 0; k < RING; k++) {
          const angle = k * 2 * Math.PI / RING, r = RADIUS[j.kind[i]];
          j.ring[2 * (i * RING + k)] = j.x[i] + Math.cos(angle) * r * (e.width ?? 1);
          j.ring[2 * (i * RING + k) + 1] = j.y[i] + Math.sin(angle) * r * (e.height ?? 1);
        }
      } else if (e.kind === "pile") {
        game.jar.top = e.fill * 1.25;
        j.press[0] = e.press ?? 0;
        j.x[0] = e.x ?? 0;
        j.y[0] = e.y ?? .3;
      } else {
        if (e.kind === "land") j.kind[e.slot] = e.of;
        sound.hear(e, j);
      }
    }
    sound.step(1 / 60, live || specimen || game);
    ms.push(performance.now() - t + cost);
  }
  const audio = await ctx.startRendering();
  const bytes = new Uint8Array(audio.length * 4), view = new DataView(bytes.buffer);
  let peak = 0, delta = 0, energy = 0;
  for (let c = 0; c < 2; c++) {
    const channel = audio.getChannelData(c);
    let last = 0;
    for (let i = 0; i < channel.length; i++) {
      const v = channel[i];
      peak = Math.max(peak, Math.abs(v));
      delta = Math.max(delta, Math.abs(v - last));
      energy += v * v;
      last = v;
      view.setInt16(4 * i + c * 2, Math.round(32767 * v), true);
    }
  }
  let active = 0, max = 0;
  for (const [, n] of changes.sort((a, b) => a[0] - b[0])) max = Math.max(max, active += n);
  if (active) throw Error("Unbalanced sources");
  let raw = "";
  for (let i = 0; i < bytes.length; i += 16384) raw += String.fromCharCode(...bytes.subarray(i, i + 16384));
  ms.sort((a, b) => a - b);
  const result = live ? { drops: live.state.drops, ended: live.state.phase === "over", merges: score, longest, fall } : {};
  return { pcm: btoa(raw), ...result, peak, delta, rms: Math.sqrt(energy / (audio.length * 2)), max, frames: ms.length,
    p99: ms[Math.floor(ms.length * .99)], worst: ms.at(-1), slow: ms.filter(t => t >= 1).length };
}

export function chain(count, gap = .34) {
  const events = Array.from({ length: count }, (_, i) => ({
    at: .2 + i * gap, kind: "score", of: i % 10, chain: i + 1, x: 0, y: .4,
  }));
  return { seconds: count * gap + 3, events, music: false };
}

// Two second-order sections roll off the bass at 24 dB/octave.
export function phone(data) {
  return execFileSync("ffmpeg", ["-loglevel", "error", "-f", "s16le", "-ar", String(rate), "-ac", "2", "-i", "-",
    "-af", "highpass=f=300,highpass=f=300", "-f", "s16le", "-"], { input: data, maxBuffer: data.length + 4096 });
}

function save(name, { data, ...stats }) {
  const file = dir + "/" + name + ".wav";
  const ffmpeg = (...args) => execFileSync("ffmpeg", ["-loglevel", "error", "-y", ...args]);
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-f", "s16le", "-ar", String(rate), "-ac", "2", "-i", "-", file], { input: data });
  ffmpeg("-i", file, "-lavfi", "showspectrumpic=s=1200x480:stop=1600:scale=log:drange=69:color=intensity", "-frames:v", "1", dir + "/" + name + ".png");
  const analysis = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", file,
    "-af", "ebur128=peak=true:framelog=verbose,highpass=f=4000,highpass=f=4000,astats=measure_perchannel=none:measure_overall=RMS_level",
    "-f", "null", "-"], { stdio: ["ignore", "ignore", "pipe"] });
  if (analysis.status) throw Error(analysis.stderr);
  const log = analysis.stderr.toString();
  if (stats.rms === undefined) {
    let energy = 0;
    for (let i = 0; i < data.length; i += 2) energy += (data.readInt16LE(i) / 32768) ** 2;
    stats.rms = Math.sqrt(2 * energy / data.length);
  }
  const high = Number(log.match(/RMS level dB: ([-.0-9]+)/)?.[1]) - 20 * Math.log10(stats.rms);
  console.log(file, stats, "4 kHz high-pass relative dB", high.toFixed(1), log.slice(log.lastIndexOf("Summary:"), log.indexOf("[Parsed_astats")));
}

if (import.meta.main) {
  const s = await studio();
  try {
    console.log("Silent device, ms", await s.wake());
    save("chain", await s.render(chain(10)));
    save("bounce", await s.render({ single: 0, seconds: 5.5, music: false }));
    const game = await s.render({});
    save("game", game);
    save("phone", { data: phone(game.data) });
  } finally {
    await s.close();
  }
}
