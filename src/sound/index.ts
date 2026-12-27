import { JAR, KINDS, RADIUS, type Sound } from "../contract";
import { voices } from "./voices";

// The bass, right hand and spaces turn around at different times.
const roots = [0, -2, -1, -3, 0, -1, -2, -2];
const answers = [[7, 5, 3], [6, 8, 7], [5, 4, 1], [4, 6, 5], [3, 5, 6]];
const spaces = [11, 10, 13, 9, 12, 14, 11];
const first = (kind: number) => 5 - Math.floor((kind - 1) / 2);

export function makeSound(): Sound {
  // Opening the output can block a frame. Do it during load, before the first touch.
  let ctx: AudioContext;
  try {
    ctx = new AudioContext({ latencyHint: "interactive" });
  } catch {
    return { wake() {}, hear() {}, step() {}, mute() {}, music() {} };
  }
  const band = voices(ctx);
  let awake = false, muted = false, music = true, over = false;
  let nextBeat = .26, tick = 0, phrase = 0, space = 0;
  let plop = 0, pull = 0, squeeze = 0, pressed = false, secret = false;
  let force = 0, kind = 0, x = 0;
  let start = 0, ring = 0, glint = 0;
  let falling = -1, hit = false, holdUntil = 0;
  const notes: { kind: number; x: number; degree: number; chain: number }[] = [];

  function wake() {
    awake = true;
    if (!document.hidden && ctx.state !== "running") void ctx.resume().catch(() => {});
  }
  if (ctx.state === "running") void ctx.suspend().catch(() => {});
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) void ctx.suspend().catch(() => {});
    else if (awake) wake();
  });

  function splat(at: number, x: number) {
    if (hit) return;
    hit = true;
    band.rim(at, false);
    band.splat(at, Math.sign(x) * .56);
  }

  function accompany(now: number, fill: number) {
    if (nextBeat > now + .09) return;
    const at = Math.max(now, nextBeat);
    const root = roots[phrase % roots.length];
    const answer = answers[phrase % answers.length];
    const room = at > ring + .4;
    if (music && !muted) {
      if (tick === 0) band.key(at, root, room ? .059 : .03, -.17);
      if (tick === 3 && fill > .25) band.key(at, root + 3, .032, .19);
      if (room && tick === 6 && (phrase % 3 || fill > .5)) band.chime(at, answer[0], .031, .34);
      if (room && tick === spaces[space] && fill > .48) band.chime(at, answer[1], .026, -.39);
      if (tick === 8 && fill > .68) band.key(at, root - 5, .05, .03);
      if (room && tick === 14 && fill > .78) band.key(at, answer[2], .034, .23);
    }
    nextBeat = at + .39;
    if (++tick === 16) {
      tick = 0;
      phrase++;
      if (phrase % answers.length === 0) space = (space + 1) % spaces.length;
    }
  }

  return {
    wake,
    mute(on) {
      muted = on;
      band.mute(on, awake);
    },
    music(on) {
      music = on;
      band.music(on, awake);
    },
    hear(e, j) {
      if (!awake || document.hidden) return;
      const at = ctx.currentTime + .004;
      if (over || (falling >= 0 && e.kind === "ready")) {
        if (e.kind !== "ready" && e.kind !== "drop") return;
        band.restart(at);
        over = pressed = secret = hit = false;
        falling = -1;
        holdUntil = glint = ring = pull = plop = squeeze = 0;
        tick = 0;
        nextBeat = at + .26;
      }
      switch (e.kind) {
        case "drop":
          band.drop(at, e.of, e.x);
          break;
        case "land":
          if (e.slot === falling && e.y < RADIUS[j.kind[e.slot]] * 1.7) splat(at, e.x);
          if (falling < 0 && e.force > force && e.force >= .075 && at >= plop) {
            force = e.force;
            kind = j.kind[e.slot];
            x = e.x;
          }
          break;
        case "melt":
          if (at >= pull) {
            band.melt(at, e.x);
            pull = at + .082;
          }
          break;
        case "score":
          if (e.of === KINDS - 1) break;
          if (e.chain === 1) start = first(e.of + 1);
          notes.push({ kind: e.of + 1, x: e.x, degree: start + e.chain - 1, chain: e.chain });
          break;
        case "found":
          if (at >= glint) {
            band.found(Math.max(at, ring), first(e.of));
            glint = at + .85;
          }
          break;
        case "secret":
          if (!secret) band.secret(at, e.x);
          secret = e.progress < 1;
          break;
        case "out":
          if (falling < 0) falling = e.slot;
          break;
        case "over":
          over = true;
          force = 0;
          notes.length = 0;
          splat(at, j.x[e.slot]);
          band.end(at, e.isBest);
          break;
      }
    },
    step(_dt, game) {
      if (!awake || over || document.hidden) return;
      const at = ctx.currentTime + .004;
      const j = game.jar.jellies;
      if (force) {
        band.land(at, kind, x, force);
        force = 0;
        plop = at + .074;
      }
      // Let simultaneous merges speak separately, even when the simulation catches up.
      if (notes.length && ring < at + .045) {
        const note = notes.shift()!;
        const close = notes.length > 0 || (ring > 0 && at - ring < .045);
        ring = Math.max(ring, at);
        band.ring(ring, note.kind, note.x, note.degree, note.chain, close);
        ring += notes.length > 2 ? .078 : .112;
      }
      // The last chain can keep scoring while the jelly falls outside the jar.
      if (falling >= 0) {
        // A slow landing may be too soft for the jar to report.
        if (j.y[falling] <= RADIUS[j.kind[falling]] * 1.08 && j.vy[falling] >= -1.1) splat(at, j.x[falling]);
        band.rim(at, !hit);
        return;
      }
      let pressure = 0, side = 0, rim = false;
      for (let i = 0; i < j.end; i++) {
        if (!j.id[i] || j.place[i] !== 2) continue;
        if (j.press[i] > pressure) {
          pressure = j.press[i];
          side = j.x[i];
        }
        const radius = RADIUS[j.kind[i]];
        if (j.y[i] > JAR.rim - .18 * radius && Math.abs(j.x[i]) > .5 - radius) rim = true;
      }
      if (!pressed && pressure > .68 && at >= squeeze) {
        band.squeeze(at, side);
        squeeze = at + 1.4;
        pressed = true;
      }
      if (pressure < .51) pressed = false;
      if (rim) holdUntil = at + .24;
      band.rim(at, at < holdUntil);
      accompany(at, game.jar.top / JAR.rim);
    },
  };
}
