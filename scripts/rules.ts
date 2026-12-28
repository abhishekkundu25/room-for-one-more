import { mkdirSync, writeFileSync } from "node:fs";
import { JAR, RADIUS, type GameEvent, type MakeJar } from "../src/contract.ts";
import { makeJar } from "../src/jar/index.ts";
import { makeStiffJar } from "../src/jar/stiff.ts";
import { makeGame } from "../src/rules/index.ts";
import { choose, players, star, type Player, type Timing } from "../src/rules/players.ts";

function play(jar: MakeJar, player: Player, day: number, interval: number, timing: Timing) {
  const game = makeGame(jar, { get: () => null, set() {} }, () => new Date(2026, 0, day));
  if (!firstGame) game.drop();
  game.start("today");
  let throws = day;
  const useStar = star(game, timing, () => ((throws = Math.imul(throws, 1664525) + 1013904223) >>> 0) / 4294967296);
  let inFlight = 0, at70 = 0, airPoints = 0, empty = 0, lastReturn = -1000, words = 0, previousWord = -1000, close = 0;
  let clear = 0, firstStar = 0, floats = 0, air = 0, rescues = 0, gold = 0, wild = 0;
  const trial = player === "planner" ? jar(0) : undefined;
  let seed = Math.imul(day, 2654435761);
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const { state, jar: { jellies: j } } = game;
  let first = 0, tick = 0, last = -1000, warned = 0, lead = 0, spill = -1;
  let invalid = false, half = false, lastMerge = -1000, sinceMerge = 0, highest = 0, largest = 0;
  let above = 0, longest = 0, hot = 0, high = 0, highLead = 0;
  let tens = 0, firstTen = 0, near = false, lastBurst = -1000;
  const bursts: number[] = [], lateFloats: number[] = [];
  let brim = -1;
  function hear(e: GameEvent) {
    if (e.kind === "brim") brim = tick;
    if (e.kind === "burst") {
      if (state.floats || brim < 0 || tick - brim !== 15 || j.id[e.slot]) throw Error("Invalid burst");
      bursts.push(state.drops);
      lastBurst = tick;
      brim = -1;
    }
    if (e.kind === "score") {
      if (state.drops <= 70) at70 = e.total;
      if (state.floats) inFlight += e.gain;
    }
    if (e.kind === "star" && !firstStar) firstStar = tick / 60;
    if (e.kind === "float" && e.on) floats++;
    if (e.kind === "float" && !e.on) {
      if (e.gain !== inFlight) throw Error("Float total differs from its merges");
      if (firstTen) lateFloats.push(inFlight);
      airPoints += inFlight;
      inFlight = 0;
      if (!e.merges) empty++;
      air += e.merges;
      last = lastReturn = tick;
    }
    if (e.kind === "word") {
      if (tick - previousWord < 300) close++;
      previousWord = tick;
      words++;
    }
    if (e.kind === "word" && e.text === "Saved!") rescues++;
    if (e.kind === "word" && e.text === "Clear sky") clear++;
    if (e.kind === "merge" && e.guest === 1) wild++;
    if (e.kind === "merge" && e.guest === 2) gold++;
    if (e.kind === "melt" && j.kind[e.a] === 10) near = true;
    if (e.kind === "merge") {
      largest = Math.max(largest, e.of + 1);
      if (e.of === 9) {
        tens++;
        if (!firstTen) firstTen = state.drops;
      }
      lastMerge = tick;
      if (!first) first = state.drops;
    }
    if (e.kind === "out" && spill < 0) {
      spill = e.slot;
      sinceMerge = (tick - lastMerge) / 60;
      lead = warned / 60;
      highLead = high / 60;
      if (tick - lastBurst < 120) throw Error("Lost within two seconds of bursting");
      if (state.floats || tick - lastReturn < 120) invalid = true;
      if (!j.id[spill] || j.place[spill] !== 3 || j.x[spill] * e.side < .5 || j.y[spill] < JAR.rim) invalid = true;
      let area = 0;
      for (let i = 0; i < j.end; i++) if (j.id[i] && j.place[i]) area += Math.PI * RADIUS[j.kind[i]] ** 2;
      half = area < JAR.rim / 2;
    }
    if (e.kind === "over" && (e.slot !== spill || spill < 0 || e.total !== state.total)) invalid = true;
  }
  // Three ticks per observation keeps .45, 1.2 and 2.5 seconds exact.
  while (state.phase !== "over" && state.drops < 1000 && tick < 180000) {
    useStar(.05);
    if (!state.floats && state.phase === "ready" && tick - last >= interval) {
      if (player !== "still") game.aim(choose(player, game, random, trial));
      game.drop();
      last = tick;
    }
    tick += 3;
    game.step(.05, hear);
    if (tens >= 2 && !near) {
      for (let a = 0; a < j.end; a++) {
        if (!j.id[a] || j.kind[a] !== 10 || j.place[a] !== 2) continue;
        for (let b = a + 1; b < j.end; b++) {
          if (!j.id[b] || j.kind[b] !== 10 || j.place[b] !== 2) continue;
          if (Math.hypot(j.x[a] - j.x[b], j.y[a] - j.y[b]) <= 2.2 * RADIUS[10]) near = true;
        }
      }
    }
    high = state.danger >= .5 ? high + 3 : 0;
    if (spill < 0 && high) hot += 3;
    warned = state.danger >= .1 ? warned + 3 : 0;
    highest = Math.max(highest, game.jar.top);
    above = game.jar.top > 1.7 ? above + 3 : 0;
    longest = Math.max(longest, above / 60);
  }
  return {
    day, drops: state.drops, score: state.total, seconds: tick / 60, first, lead, invalid, half,
    bursts, lateFloats, at70, airPoints, empty, words, close, tens, firstTen, near, clear, firstStar, floats, air, rescues, wild, gold,
    sinceMerge, hot: 100 * hot / tick, highLead, unfinished: state.phase !== "over", highest, longest, largest,
  };
}

const [which = "soft", count = "100", only = "", start = "1", pace, timing = "hold", first] = process.argv.slice(2);
if (timing !== "hold" && timing !== "never" && timing !== "instant") throw Error("Use hold, instant or never");
const firstGame = first === "new";
if (which !== "stiff" && which !== "soft") throw Error("Use soft or stiff");
mkdirSync(".builds/02/peak", { recursive: true });
for (const player of players) {
  if (player === "planner" && !only) continue;
  if (only && !only.split(",").includes(player)) continue;
  const interval = pace ? Number(pace) : player === "rush" || player === "still" ? 27 : 150;
  const begin = performance.now();
  const rows = Array.from({ length: Number(count) }, (_, i) =>
    play(which === "stiff" ? makeStiffJar : makeJar, player, Number(start) + i, interval, timing));
  writeFileSync(`.builds/02/peak/${which}-${player}-${timing}${firstGame ? "-new" : ""}-${interval}-${start}.json`, JSON.stringify(rows));
  type Row = typeof rows[number];
  const mean = (field: keyof Row) => (rows.reduce((sum, r) => sum + Number(r[field]), 0) / rows.length).toFixed(1);
  const n = (test: (r: Row) => boolean) => rows.filter(test).length;
  const scores = rows.map(r => r.score).sort((a, b) => a - b);
  const middle = (scores[Math.floor((scores.length - 1) / 2)] + scores[Math.floor(scores.length / 2)]) / 2;
  console.log(which, player, timing, count, mean("drops"), mean("score"), mean("seconds"),
    "middle", middle, "best", scores.at(-1),
    "early", n(r => r.first > 0 && r.first <= 6), "warned", n(r => r.lead >= 2),
    "hot", mean("hot"), "highLead", n(r => r.highLead >= 2), "lead", mean("lead"), "invalid", n(r => r.invalid), "half", n(r => r.half), "unfinished", n(r => r.unfinished),
    "9", n(r => r.largest >= 9), "10", n(r => r.largest >= 10),
    "star", mean("firstStar"), "floats", mean("floats"), "air", mean("air"), "rescues", mean("rescues"), "clear", mean("clear"),
    "empty", mean("empty"), "words", mean("words"), "wild", mean("wild"), "gold", mean("gold"), "two", n(r => r.tens >= 2), "near", n(r => r.near), "secret", n(r => r.largest > 10),
    "bursts", rows.reduce((sum, r) => sum + r.bursts.length, 0),
    "peak", Math.max(...rows.map(r => r.highest)).toFixed(2), "above", Math.max(...rows.map(r => r.longest)),
    ((performance.now() - begin) / 1000).toFixed(1) + "s");
}
