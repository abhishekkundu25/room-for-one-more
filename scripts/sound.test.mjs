import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { chain, peak, phone, studio } from "./sound.mjs";

let s;
before(async () => { s = await studio(); });
after(async () => { await s?.close(); });

// Summing native voices in a different order can change the last PCM bit.
function sameAudio(a, b) {
  assert.equal(a.length, b.length);
  let max = 0;
  for (let i = 0; i < a.length; i += 2) max = Math.max(max, Math.abs(a.readInt16LE(i) - b.readInt16LE(i)));
  assert.ok(max <= 1, `maximum sample difference ${max}`);
}

function rms(data, from, to, channel = 0) {
  let sum = 0, count = 0;
  for (let i = Math.round(from * 48000); i < Math.round(to * 48000); i++) {
    sum += (data.readInt16LE(4 * i + 2 * channel) / 32768) ** 2;
    count++;
  }
  return Math.sqrt(sum / count);
}

// Search the rendered sound for the strongest pitch in a 100 ms Hann window.
function pitch(data, from) {
  const start = Math.round(from * 48000);
  const window = Array.from({ length: 480 }, (_, i) =>
    data.readInt16LE(4 * (start + 10 * i)) * (1 - Math.cos(2 * Math.PI * i / 480)));
  let peak = 0, hz = 0;
  for (let f = 46; f <= 1200; f += 2) {
    const c = 2 * Math.cos(2 * Math.PI * f / 4800);
    let x = 0, y = 0;
    for (const v of window) [x, y] = [v + c * x - y, x];
    const power = x * x + y * y - c * x * y;
    if (power > peak) { peak = power; hz = f; }
  }
  return hz;
}

test("a single touch starts the guarded audio clock", async () => {
  assert.ok((await s.wake()).first >= 0);
});

test("ten merges sing ten rising pentatonic notes, even across changes of size", async () => {
  const take = chain(10);
  const { data } = await s.render({ ...take, music: true, fill: 1 });
  const expected = [294, 330, 370, 440, 494, 587, 659, 740, 880, 988];
  for (const audio of [data, phone(data)]) {
    const notes = take.events.map(e => pitch(audio, e.at + .085));
    assert.ok(notes.every((v, i) => Math.abs(v / expected[i] - 1) < .018), notes.join(", "));
  }
});

test("a simultaneous chain separates into attacks and leaves headroom", async () => {
  const { data, peak, delta } = await s.render(chain(10, 0));
  assert.ok(peak < .8 && delta < .09);
  assert.ok(pitch(data, .26) < pitch(data, .99));
  assert.ok(rms(data, .96, 1.04) > .05);
});

test("a crowd landing at once makes only its strongest plop", async () => {
  const land = { at: .1, kind: "land", slot: 0, of: 4, force: .86, x: .1 };
  const take = { seconds: .8, music: false, events: [land] };
  const solo = await s.render(take);
  const crowd = Array.from({ length: 60 }, (_, slot) => ({ ...land, of: slot % 11, slot, force: .43 }));
  const all = await s.render({ ...take, events: [...crowd, land] });
  assert.ok(solo.rms > .005);
  sameAudio(solo.data, all.data);
});

test("all eleven sizes have distinct strikes, with longer tails for heavier bodies", async () => {
  const events = Array.from({ length: 11 }, (_, of) => ({ at: of * .7, kind: "land", of, slot: 0, x: 0, force: 1 }));
  const { data } = await s.render({ seconds: 8, music: false, events });
  const tails = events.map(e => rms(data, e.at + .15, e.at + .24));
  assert.ok(tails.every((v, i) => !i || v > tails[i - 1]), tails.join(", "));
});

test("more music fills the jar, its switch leaves effects and mute silences both", async () => {
  const take = { seconds: 6, events: [] };
  const thin = await s.render(take), full = await s.render({ ...take, fill: 1 });
  assert.ok(thin.rms > .001 && full.rms > thin.rms * 1.1);
  const { data } = await s.render({ seconds: 3.2, fill: 1, events: [
    { at: .6, kind: "music", on: false }, { at: 1.4, kind: "score", chain: 1, of: 3, x: 0 },
    { at: 1.7, kind: "music", on: true }, { at: 1.8, kind: "mute", on: true },
    { at: 2.3, kind: "drop", of: 2, x: 0 },
  ] });
  assert.equal(rms(data, 1.1, 1.4), 0);
  assert.ok(rms(data, 1.42, 1.59) > .03);
  assert.equal(rms(data, 2.1, 3.1), 0);
});

test("the rim breath yields to one splat, then silence until a restart", async () => {
  const { data } = await s.render({ seconds: 3.2, music: false, events: [
    { at: .1, kind: "pile", fill: 1, x: .49, y: 1.28 },
    { at: 1, kind: "out", slot: 0, side: 1 },
    { at: 1.35, kind: "pile", fill: 1, x: .6, y: .04 },
    { at: 1.8, kind: "over", slot: 0, isBest: false },
    { at: 2.8, kind: "ready" }, { at: 2.9, kind: "drop", x: 0, of: 0 },
  ] });
  assert.ok(rms(data, .6, .95) > .004);
  assert.ok(rms(data, 1.36, 1.44) > .02);
  assert.equal(rms(data, 2.3, 2.8), 0);
  assert.ok(rms(data, 2.9, 3) > .003);
});

test("the squeeze, melt, discovery and record each speak in their own window", async () => {
  const { data } = await s.render({ seconds: 5, music: false, events: [
    { at: .1, kind: "pile", fill: .7, press: .88 },
    { at: 1, kind: "melt", x: 0 },
    { at: 1.6, kind: "found", of: 4, slot: 0 },
    { at: 3, kind: "over", slot: 0, isBest: true },
  ] });
  const pressure = rms(data, .14, .24);
  assert.ok(pressure > .001 && pressure < rms(data, 1.04, 1.18));
  assert.ok(rms(data, 1.78, 2.18) > .01);
  assert.ok(rms(data, 3.7, 4.1) > .02);
});

test("progress updates leave one uninterrupted secret cue", async () => {
  const events = Array.from({ length: 61 }, (_, i) => ({ at: i / 60, kind: "secret", progress: i / 60, x: 0 }));
  const a = await s.render({ seconds: 3, music: false, events });
  const b = await s.render({ seconds: 3, music: false, events: events.slice(0, 1) });
  assert.ok(a.rms > .01 && a.peak < .8 && a.delta < .09);
  sameAudio(a.data, b.data);
});

test("the largest landing keeps its long tail on a phone and the merge still leads", async () => {
  const { data } = await s.render({ seconds: 3.5, music: false, events: [
    { at: 0, kind: "land", slot: 0, of: 0, force: 1, x: 0 },
    { at: .7, kind: "land", slot: 0, of: 10, force: 1, x: 0 },
    { at: 1.4, kind: "land", slot: 0, of: 1, force: .5, x: 0 },
    { at: 2, kind: "score", of: 9, chain: 1, x: 0 },
  ] });
  const small = phone(data);
  assert.ok(rms(small, .82, .94) > 5 * rms(small, .12, .24));
  assert.ok(rms(small, .7, .86) > .3 * rms(data, .7, .86));
  for (const audio of [data, small]) assert.ok(rms(audio, 2, 2.16) > 1.5 * rms(audio, 1.4, 1.56));
});

test("the breath lasts through a long fall and only the first outside impact gets a splat", async () => {
  const { data } = await s.render({ seconds: 5, music: false, events: [
    { at: .1, kind: "pile", fill: 1, x: .49, y: 1.28 },
    { at: .6, kind: "out", slot: 0, side: 1 },
    { at: .8, kind: "land", slot: 0, x: .54, y: 1.24, of: 0, force: 1 },
    { at: 1.8, kind: "land", slot: 1, x: 0, y: .07, of: 0, force: 1 },
    { at: 3, kind: "land", slot: 0, x: .6, y: .08, of: 0, force: 1 },
    { at: 3.6, kind: "pile", fill: 1, x: .6, y: .04 },
    { at: 3.8, kind: "over", slot: 0, isBest: false },
  ] });
  assert.ok(rms(data, 2.8, 3) > .003);
  assert.ok(rms(data, 3.01, 3.09) > 5 * rms(data, 2.8, 3));
  assert.equal(rms(data, 3.6, 4.9), 0);
});

test("rebound follows a reversal of the skin, even after a long hold", async () => {
  function bounce(turn) {
    return s.render({ seconds: 2, music: false, events: [
      { at: 0, kind: "land", slot: 0, of: 2, x: 0, force: 1 },
      { at: 0, kind: "shape", width: 1.26, height: .73 },
      { at: .18, kind: "shape", width: .84, height: 1.16 },
      { at: turn, kind: "shape", width: .95, height: 1.05 },
    ] });
  }
  const early = await bounce(.6), late = await bounce(1.1);
  assert.ok(rms(early.data, .6, .69) > .009);
  assert.equal(rms(late.data, .6, .69), 0);
  assert.ok(rms(late.data, 1.1, 1.19) > .009);
  assert.equal(rms(early.data, 1.1, 1.19), 0);
});

test("a squeezed jelly gives one plop when its width returns", async () => {
  const { data } = await s.render({ seconds: 1.6, music: false, events: [
    { at: 0, kind: "shape", width: .72, height: 1.31, vy: -.35, press: .52 },
    { at: .7, kind: "shape", width: .8, height: 1.22 },
    { at: .9, kind: "shape" },
  ] });
  assert.ok(rms(data, 0, .17) > .003);
  assert.equal(rms(data, .7, .9), 0);
  assert.ok(rms(data, .9, .99) > .02);
  assert.equal(rms(data, 1.35, 1.6), 0);
});

test("after the end the finger presses and releases once, lower on a large jelly", async () => {
  const { data } = await s.render({ seconds: 4, music: false, events: [
    { at: 0, kind: "over", slot: 1, isBest: false },
    { at: .8, kind: "shape", of: 0, poke: 1 },
    { at: 1.7, kind: "shape", poke: 0 },
    { at: 2.5, kind: "shape", of: 10, poke: 1 },
    { at: 3.1, kind: "shape", poke: 0 },
  ] });
  assert.ok(rms(data, .8, .9) > .04);
  assert.equal(rms(data, 1.4, 1.7), 0);
  assert.ok(rms(data, 1.7, 1.8) > .015);
  assert.ok(pitch(data, .84) > 1.5 * pitch(data, 2.54));
});

test("a whole pile shivering together stays as quiet as a single shiver", async () => {
  const events = Array.from({ length: 60 }, (_, slot) => ({ at: .1, kind: "shape", slot, shiver: .8 }));
  const all = await s.render({ seconds: 1, music: false, events });
  const one = await s.render({ seconds: 1, music: false, events: events.slice(0, 1) });
  assert.ok(one.peak > .006 && one.peak < .1);
  sameAudio(all.data, one.data);
  assert.equal(rms(all.data, .4, 1), 0);
});

test("a real drop rings, settles, then responds to a press and release", async () => {
  for (const single of [0, 8]) {
    const { data } = await s.render({ single, seconds: 5.5, music: false });
    assert.ok(rms(data, .9, 1.15) > .001);
    assert.equal(rms(data, 2.8, 3), 0);
    assert.ok(rms(data, 4, 4.15) > .035);
    assert.ok(rms(phone(data), 4, 4.15) > .018);
    assert.ok(rms(data, 4.5, 4.55) > .025);
    assert.equal(rms(data, 5.3, 5.5), 0);
  }
});

test("the shiver crosses the pile as each side moves", async () => {
  const { data } = await s.render({ seconds: 1, music: false, events: [
    { at: .1, kind: "shape", x: -.4, slot: 0, shiver: .75 },
    { at: .2, kind: "shape", x: .4, slot: 1, shiver: .48 },
  ] });
  assert.ok(rms(data, .1, .15, 0) > 2 * rms(data, .1, .15, 1));
  assert.ok(rms(data, .2, .25, 1) > 2 * rms(data, .2, .25, 0));
});

test("the tune keeps climbing through ten float merges across new chains and sizes", async () => {
  const take = peak();
  const { data, delta, peak: high } = await s.render(take);
  const strikes = take.events.filter(e => e.kind === "score" && e.at > 3);
  const expected = [330, 370, 440, 494, 587, 659, 740, 880, 988, 1175];
  for (const audio of [data, phone(data)]) {
    const notes = strikes.map(e => pitch(audio, e.at + .085));
    assert.ok(notes.every((v, i) => Math.abs(v / expected[i] - 1) < .018), notes.join(", "));
    assert.ok(rms(audio, 11, 11.19) > 5 * rms(audio, 10.94, 11));
  }
  assert.ok(high < .7 && delta < .12);
});

test("gravity takes the bass away, spreads the room, then lands under the melody", async () => {
  const { data } = await s.render(peak());
  function width(from, to) {
    let side = 0, mid = 0;
    for (let i = Math.round(from * 48000); i < to * 48000; i++) {
      const l = data.readInt16LE(4 * i), r = data.readInt16LE(4 * i + 2);
      side += (l - r) ** 2;
      mid += (l + r) ** 2;
    }
    return Math.sqrt(side / mid);
  }
  assert.ok(pitch(data, 2.9) < 200);
  for (let i = 3.08; i < 10.85; i += .1) assert.ok(pitch(data, i) > 275, String(i));
  assert.ok(width(3.1, 4) > width(1.55, 2.95) * 2);
  assert.ok(pitch(data, 11.08) < 110);
  assert.ok(rms(data, 10.45, 10.85) > rms(data, 9.5, 9.95));
  assert.ok(rms(data, 11, 11.22) > 1.6 * rms(data, 10.45, 10.85));
});

const lift = { at: 0, kind: "float", on: true, merges: 0, seconds: 7 };
const back = { at: 7, kind: "float", on: false, merges: 0, seconds: 0 };

test("both hands release independently, with no retrigger from ordinary drift", async () => {
  const { data } = await s.render({ seconds: 5.3, music: false, events: [
    lift, { at: 2, kind: "band", slot: 1 }, { at: 2.1, kind: "band", slot: 0, finger: 1 },
    { at: 3, kind: "shape", slot: 1, x: -.36, vx: -2 },
    { at: 3, kind: "band", slot: -1 },
    { at: 4, kind: "shape", x: .33, vx: 2 },
    { at: 4, kind: "band", slot: -1, finger: 1 },
  ] });
  assert.equal(rms(data, 2.7, 3), 0);
  assert.ok(rms(data, 3, 3.13) > 2 * rms(data, 3, 3.13, 1));
  assert.ok(rms(data, 4, 4.13, 1) > 2 * rms(data, 4, 4.13));
  assert.equal(rms(data, 4.6, 5.3), 0);
});

test("turning music off leaves the countdown, while mute also silences the bang", async () => {
  const { data } = await s.render({ seconds: 8, events: [
    lift, { at: 3, kind: "music", on: false }, { at: 6.6, kind: "mute", on: true }, back,
  ] });
  assert.ok(rms(data, 2.6, 3) > .025);
  assert.equal(rms(data, 3.6, 5.5), 0);
  assert.ok(rms(data, 5.6, 6.5) > .04);
  assert.equal(rms(data, 6.9, 8), 0);
});

test("juice climbs, the star answers, guests differ and slow motion sounds once", async () => {
  const { data } = await s.render({ seconds: 8.6, music: false, events: [
    { at: 0, kind: "juice", level: .1 }, { at: .6, kind: "juice", level: .97 },
    { at: 1, kind: "star" }, { at: 3, kind: "shape", place: 0, guest: 1 }, { at: 3, kind: "ready" },
    { at: 3.8, kind: "shape", place: 0, guest: 2 }, { at: 3.8, kind: "ready" },
    { at: 5.5, kind: "pace", value: .3 }, { at: 7, kind: "pace", value: 1 },
    { at: 7.1, kind: "feat" },
  ] });
  assert.ok(pitch(data, .19) < pitch(data, .79));
  assert.ok(rms(data, 1.3, 1.5) > .03);
  assert.ok(rms(data, 3, 3.07) > .02 && rms(data, 3.8, 3.87) === 0);
  assert.ok(rms(data, 3.9, 4.05) > .02);
  assert.ok(rms(data, 5.5, 5.75) > .01);
  assert.equal(rms(data, 6.5, 7.2), 0);
  assert.ok(rms(data, 7.45, 7.9) > .03);
});

test("a saved run continues its tune and a new one begins at the first note", async () => {
  const note = { at: 3, kind: "score", of: 2, chain: 1, x: 0 };
  const { data } = await s.render({ seconds: 7.5, music: false, events: [
    { ...lift, merges: 5 }, note, { at: 3.5, kind: "clock", left: 0 },
    { ...lift, at: 4 }, { ...note, at: 7 },
  ] });
  assert.ok(Math.abs(pitch(data, 3.085) - 659) < 10);
  assert.ok(Math.abs(pitch(data, 7.085) - 330) < 5);
});

test("clearing the last pair skips expired beats and lands on the new clock", async () => {
  const { data } = await s.render({ seconds: 4.4, music: false, events: [
    lift, { at: 3, kind: "clock", left: .65 }, { ...back, at: 3.65 },
  ] });
  assert.equal(rms(data, 3, 3.015), 0);
  assert.ok(rms(data, 3.1, 3.5) > .04);
  assert.ok(rms(data, 3.65, 3.8) > 5 * rms(data, 3.59, 3.65));
  assert.ok(pitch(data, 3.74) < 110);
});

test("an ordinary merge adds no spray to the pull, meter and note", async () => {
  const melt = { at: .1, kind: "melt", x: 0, y: .4, a: 0, b: 1 };
  const merge = { at: .25, kind: "merge", x: 0, y: .4, slot: -1, of: 5 };
  const meter = { at: .25, kind: "juice", level: .6 };
  const score = { ...merge, kind: "score", chain: 3 };
  const render = events => s.render({ seconds: 1.5, music: false, liquid: true, events });
  const plain = await render([melt, meter, score]);
  const joined = await render([melt, merge, meter, score]);
  sameAudio(plain.data, joined.data);
  assert.ok(rms(joined.data, .14, .24) > .01 && rms(joined.data, .26, .35) > .05);
});

test("drops land after big pairs, timely gold and the fourth grounded merge", async () => {
  for (const [of, guest, chain, wet] of [[5, 0, 3, false], [2, 1, 1, false], [6, 0, 1, false], [7, 0, 1, true],
    [1, 2, 1, true], [2, 0, 4, true], [0, 0, 5, false]]) {
    const pair = { at: .1, of, x: .1, y: .75 };
    const events = [{ ...pair, kind: "merge", slot: -1, guest }, { ...pair, kind: "score", chain }];
    const take = { seconds: 1.8, music: false, events };
    const dry = await s.render(take), jar = await s.render({ ...take, liquid: true });
    if (!wet) sameAudio(dry.data, jar.data);
    else {
      // Nothing can reach the floor at once. The late drips require the real solver.
      sameAudio(dry.data.subarray(0, 48000), jar.data.subarray(0, 48000));
      let delta = 0;
      for (let i = 48000; i < dry.data.length; i += 2) {
        delta = Math.max(delta, Math.abs(dry.data.readInt16LE(i) - jar.data.readInt16LE(i)));
      }
      assert.ok(delta > 200, [of, guest, chain, delta].join(", "));
    }
  }
});

test("the fourth float merge has its note without a grounded splash", async () => {
  const take = chain => s.render({ seconds: 3, music: false, liquid: true, events: [
    lift, { at: 2, kind: "merge", slot: -1, of: 2, x: 0, y: .4 },
    { at: 2, kind: "score", of: 2, x: 0, y: .4, chain },
  ] });
  sameAudio((await take(3)).data, (await take(4)).data);
});

const brim = { kind: "brim", slot: 0, seconds: .25, at: 1 };
const burst = { kind: "burst", slot: 0, gain: 6000, x: .09, y: .33, at: 1.25 };

test("ripeness rises with drops and fades away when the player waits", async () => {
  const events = Array.from({ length: 12 }, (_, i) => ({ at: i, kind: "ripe", slot: 0, share: (i + 1) / 12 }));
  const { data } = await s.render({ seconds: 15, music: false, events });
  const notes = events.map(e => pitch(data, e.at + .27));
  const levels = events.map(e => rms(data, e.at + .2, e.at + .42));
  const expected = [73, 82, 92, 110, 123, 147, 165, 185, 220, 247, 294, 330];
  assert.ok(notes.every((f, i) => Math.abs(f - expected[i]) <= 4), notes.join(", "));
  assert.ok(levels[0] < .01 && levels[8] > levels[0] * 3 && levels[11] > levels[8] && levels[11] < .075);
  assert.equal(rms(data, 14, 15), 0);
});

function silent(data, from, to) {
  // Include the scheduler's four milliseconds of lookahead at both edges.
  const bytes = t => 4 * Math.round((t + .004) * 48000);
  assert.ok(data.subarray(bytes(from), bytes(to)).every(b => b === 0));
}

test("the breath cuts all tails, holds through a queued drop and waits for the actual burst", async () => {
  const { data } = await s.render({ seconds: 3, fill: 1, events: [
    { kind: "score", at: .8, of: 9, chain: 1, x: .1 }, { kind: "feat", at: .84 }, brim,
    { kind: "ready", at: 1 }, { kind: "drop", at: 1.1, x: -.3, of: 3 },
    { kind: "mute", at: 1.15, on: true }, { kind: "mute", at: 1.3, on: false },
    { ...burst, at: 1.75 },
  ] });
  assert.ok(rms(data, .85, .99) > .07);
  silent(data, 1, 1.75);
  assert.ok(rms(data, 1.87, 2.01) > .18);
});

test("an early burst event still leaves a quarter second of silence on the audio clock", async () => {
  const { data } = await s.render({ seconds: 2, events: [brim, { ...burst, at: 1.2 }] });
  silent(data, 1, 1.25);
  assert.ok(rms(data, 1.35, 1.55) > .2);
});

test("muted ripening, breath and burst start no sound and leave the next drop audible", async () => {
  const { data, max } = await s.render({ seconds: 2.4, music: false, events: [
    { kind: "mute", on: true, at: 0 }, { kind: "ripe", slot: 0, share: .92, at: .4 }, brim, burst,
    { kind: "mute", on: false, at: 1.6 }, { kind: "drop", of: 3, x: .2, at: 2 },
  ] });
  assert.equal(max, 1);
  silent(data, 0, 2);
  assert.ok(rms(data, 2, 2.07) > .01);
});

test("the bloom swells more slowly than the float impact and leaves a wide chord", async () => {
  const take = events => s.render({ seconds: 4, music: false, events });
  const { data, delta, peak } = await take([brim, burst]);
  const bang = await take([{ ...back, at: burst.at }]);
  assert.ok(rms(data, 1.25, 1.29) < rms(bang.data, 1.25, 1.29) / 3);
  assert.ok(rms(data, 1.36, 1.55) > .2 && rms(phone(data), 1.36, 1.55) > .06);
  assert.ok(pitch(data, 1.46) < 90 && peak < .68 && delta < .1);
  let side = 0, mid = 0;
  for (let i = 1.6 * 48000; i < 2.25 * 48000; i++) {
    const l = data.readInt16LE(i * 4), r = data.readInt16LE(i * 4 + 2);
    side += (l - r) ** 2;
    mid += (l + r) ** 2;
  }
  assert.ok(side > .08 * mid && rms(data, 2, 2.25) > .08);
});

test("twelve real drops give a quarter second of zero samples, then a burst and a draining jar", async () => {
  const { harvest, drops, remaining, data } = await s.render({ seconds: 28, ripening: true, liquid: true });
  const [hold, pop] = harvest.slice(-2);
  assert.equal(drops, 12);
  const { resumeMs } = await s.wake(true);
  const flight = hold.at - harvest.findLast(e => e.kind === "drop").at;
  assert.ok(resumeMs < flight * 1000, `resume took ${resumeMs} ms, landing took ${flight} s`);
  assert.equal(hold.kind, "brim");
  assert.equal(pop.kind, "burst");
  assert.ok(Math.abs(pop.at - hold.at - .25) < 1e-6);
  silent(data, hold.at, pop.at);
  assert.ok(rms(data, pop.at + .1, pop.at + .3) > .2);
  assert.equal(remaining, 0);

  const dry = await s.render({ seconds: 28, ripening: true });
  function difference(from, to) {
    let max = 0;
    const start = Math.round((pop.at + from) * 48000) * 4;
    const end = Math.round((pop.at + to) * 48000) * 4;
    for (let i = start; i < end; i += 2) max = Math.max(max, Math.abs(data.readInt16LE(i) - dry.data.readInt16LE(i)));
    return max;
  }
  assert.ok(difference(0, 1) > 300, "spray returning to the floor");
  assert.ok(difference(2, 5) > 100, "slower film running down the glass");
  assert.ok(difference(6, 7) <= 1, "quiet once the liquid has drained");
});
