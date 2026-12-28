import { JAR, KINDS, RADIUS, type GameEvent, type Juice, type Sound } from "../contract";
import { splashes } from "../juice";
import { flight } from "./float";
import { motion } from "./motion";
import { voices } from "./voices";

// The bass, right hand and spaces turn around at different times.
const roots = [0, -2, -1, -3, 0, -1, -2, -2];
const answers = [[7, 5, 3], [6, 8, 7], [5, 4, 1], [4, 6, 5], [3, 5, 6]];
const spaces = [11, 10, 13, 9, 12, 14, 11];
const first = (kind: number) => 5 - Math.floor((kind - 1) / 2);

export function makeSound(juice?: Juice): Sound {
  // Opening the output can block a frame. Do it during load, before the first touch.
  let ctx: AudioContext;
  try {
    ctx = new AudioContext({ latencyHint: "interactive" });
  } catch {
    return { wake() {}, hear() {}, step() {}, mute() {}, music() {} };
  }
  const band = voices(ctx);
  let feel = motion(band);
  const sky = flight(band);
  let floating = false, count = 0, slow = false;
  let heldUntil = 0, shower = 0, ripe = 0, ripeX = 0;
  let drip = 0, wet = 0, bloom = 0, spark = 0;
  let awake = false, muted = false, music = true, over = false;
  let nextBeat = .26, tick = 0, phrase = 0, space = 0;
  let plop = 0, pull = 0, secret = false;
  let force = 0, kind = 0, x = 0;
  let start = 0, ring = 0, glint = 0;
  let falling = -1, hit = false;
  let resting = false, nap = 0;
  const notes: { kind: number; x: number; degree?: number; chain: number }[] = [];

  function wake() {
    awake = true;
    if (document.hidden || muted || resting) return;
    if (ctx.state !== "running") void ctx.resume().catch(() => {});
    if (over) doze();
  }
  // A running clock keeps the audio hardware awake, even in silence. Stop it once the last tail has rung.
  function doze() {
    clearTimeout(nap);
    nap = window.setTimeout(() => {
      if (muted || resting || over) void ctx.suspend().catch(() => {});
    }, 5000);
  }
  // While nobody listens, remember only where the game is.
  function follow(e: GameEvent) {
    if (e.kind === "float") {
      floating = e.on;
      count = e.merges;
    }
    if (e.kind === "score" && floating) count++;
    if (e.kind === "out" && falling < 0) falling = e.slot;
    if (e.kind === "over") over = true;
    if ((over && e.kind === "drop") || e.kind === "ready") {
      over = secret = hit = false;
      falling = -1;
    }
  }
  if (ctx.state === "running") void ctx.suspend().catch(() => {});
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) void ctx.suspend().catch(() => {});
    else if (awake) wake();
  });

  function gravity(at: number, off: boolean, merges = 0) {
    floating = off;
    force = wet = 0;
    if (off) {
      notes.length = ring = 0;
      count = merges;
      sky.start(at);
    } else {
      band.float(at, false);
      feel = motion(band);
      nextBeat = at + .65;
      tick = 0;
      plop = at + .11;
    }
  }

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
      const change = muted !== on, at = ctx.currentTime;
      muted = on;
      band.mute(on, awake);
      if (!awake || !change) return;
      if (on) {
        band.rim(at, false);
        notes.length = force = ripe = 0;
        doze();
        return;
      }
      band.place(at, floating, over);
      feel = motion(band);
      if (floating) sky.join(at);
      nextBeat = at + .26;
      wake();
    },
    rest(on) {
      resting = on;
      if (on) doze();
      else if (awake) wake();
    },
    music(on) {
      music = on;
      band.music(on, awake);
    },
    hear(e, j) {
      let at = ctx.currentTime + .004;
      if (e.kind === "brim") {
        if (awake && ctx.state !== "running") wake();
        // Time spent with a suspended clock is already silent.
        heldUntil = ctx.state === "running" ? at + e.seconds : at;
        notes.length = force = ripe = 0;
        band.hold(at);
        return;
      }
      if (heldUntil) {
        // A queued drop or a restored hand can arrive while the jar is still frozen.
        if (e.kind !== "burst") return;
        if (awake && !muted) at = Math.max(at, heldUntil);
        band.release(at);
        heldUntil = 0;
      }
      if (!awake || document.hidden) {
        if (e.kind === "float") count = e.merges;
        return;
      }
      if (muted) return follow(e);
      if (over || (falling >= 0 && e.kind === "ready")) {
        if (e.kind !== "ready" && e.kind !== "drop") return;
        band.restart(at);
        over = secret = hit = false;
        falling = -1;
        glint = ring = pull = plop = 0;
        tick = 0;
        nextBeat = at + .26;
      }
      if ((e.kind === "merge" || e.kind === "score") && at >= wet && splashes(e, floating)) {
        band.splash(at, e.x, e.of / (KINDS - 1), floating);
        wet = at + .146;
      }
      switch (e.kind) {
        case "ripe":
          if (e.share > ripe && !floating) {
            if (ctx.state !== "running") wake();
            ripe = e.share;
            ripeX = j.x[e.slot];
          }
          break;
        case "burst":
          if (ctx.state !== "running") wake();
          band.burst(at, e.x);
          shower = at + 1.7;
          plop = at + .21;
          nextBeat = at + 1.35;
          tick = 0;
          break;
        case "float":
          gravity(at, e.on, e.merges);
          if (!e.on) band.bang(at, e.merges, !!juice?.end);
          break;
        case "ready":
          if (j.guest) {
            for (let i = 0; i < j.end; i++) {
              if (j.id[i] && !j.place[i] && j.guest[i]) band.guest(at, j.x[i], j.guest[i] === 2, floating);
            }
          }
          break;
        case "juice":
          if (e.level > 0 && e.level < 1 && at >= spark) {
            band.spark(at, e.level);
            spark = at + .14;
          }
          break;
        case "star":
          band.star(at);
          break;
        case "feat":
          band.feat(at);
          break;
        case "merge":
          if (e.guest) band.guest(at, e.x, e.guest === 2, floating);
          break;
        case "drop":
          // The hardware can take longer to start than the whole breath before a burst.
          if (ctx.state !== "running") wake();
          band.drop(at, e.of, e.x);
          break;
        case "land":
          if (floating) break;
          if (e.slot === falling && e.y < RADIUS[j.kind[e.slot]] * 1.7) splat(at, e.x);
          if (falling < 0 && e.force > force && e.force >= .075 && at >= plop) {
            force = e.force;
            feel.land(j.id[e.slot], force);
            kind = j.kind[e.slot];
            x = e.x;
          }
          break;
        case "melt":
          if (!floating && at >= pull) {
            band.melt(at, e.x);
            pull = at + .082;
          }
          break;
        case "score":
          if (floating) {
            notes.push({ kind: e.of + 1, x: e.x, chain: ++count });
            break;
          }
          if (e.of === KINDS - 1) break;
          if (e.chain === 1) start = first(e.of + 1);
          notes.push({ kind: e.of + 1, x: e.x, degree: start + e.chain - 1, chain: e.chain });
          break;
        case "found":
          if (!floating && at >= glint) {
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
          doze();
          break;
      }
    },
    step(_dt, game) {
      if (heldUntil) {
        if (game.state.drops !== 0) return;
        // A new game can replace a frozen jar from the settings panel.
        band.release(ctx.currentTime + .004);
        heldUntil = 0;
      }
      if (!awake || muted || document.hidden) return;
      const at = ctx.currentTime + .004;
      const j = game.jar.jellies;
      if (over) return feel.step(at, j, true);
      const left = game.state.floats ?? 0;
      // The page can resume a saved float before the first touch, or restart during one.
      if ((left > 0) !== floating) gravity(at, left > 0, count);
      if (ripe) {
        if (!floating) band.ripen(at, ripe, ripeX);
        ripe = 0;
      }
      if (juice && !floating && at >= drip) {
        // The spray bounces. The film on the front runs into the pool without rebounding.
        let speed = .18, slot = -1;
        for (let i = 0; i < juice.end; i++) {
          if (juice.y[i] >= 2 * juice.radius[i]) continue;
          const impact = juice.front?.[i] ? -juice.vy[i] * .36 : juice.vy[i];
          if (impact > speed) {
            speed = impact;
            slot = i;
          }
        }
        if (slot >= 0) {
          const heavy = at < shower;
          band.drip(at, juice.x[slot], juice.radius[slot], heavy ? 1.5 * speed : speed);
          drip = at + (heavy ? .042 : juice.front?.[slot] ? .17 : .096);
        }
      }
      const pace = game.state.pace ?? 1;
      if (!slow && pace < 1) band.slow(at, floating);
      slow = pace < 1;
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
        // Keep the last notes of a run, even if gravity returns on the same frame.
        if (note.degree === undefined) band.rise(ring, note.x, note.chain, close);
        else {
          band.ring(ring, note.kind, note.x, note.degree, note.chain, close);
          if (note.kind >= 7 && ring >= bloom) {
            band.bloom(ring, first(note.kind));
            bloom = ring + .51;
          }
        }
        ring += notes.length > 2 ? .078 : .112;
      }
      if (floating) return sky.step(at, j, left, music && !muted);
      // The last chain can keep scoring while the jelly falls outside the jar.
      if (falling >= 0) {
        // A slow landing may be too soft for the jar to report.
        if (j.y[falling] <= RADIUS[j.kind[falling]] * 1.08 && j.vy[falling] >= -1.1) splat(at, j.x[falling]);
        band.rim(at, !hit);
        return;
      }
      feel.step(at, j, false);
      if (!slow) accompany(at, game.jar.top / JAR.rim);
    },
  };
}
