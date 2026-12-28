import { JAR, KINDS, MOST, RADIUS, type Face, type Faces, type Jellies } from "../contract";
import { Ripening } from "./ripe";
import { makeDirector } from "./director";
import { cast, role } from "./characters";
import { pairClosest } from "./pairs";
import { landing } from "./landing";
import { GOLD, LOOKS, WILD } from "../picture/kinds/looks";

function appearance(j: Jellies, i: number) {
  const guest = j.guest?.[i];
  return guest === 1 ? WILD : guest === 2 ? GOLD : LOOKS[j.kind[i]];
}

function band(j: Jellies, i: number) {
  const b = j.bands;
  return b?.[0].slot === i ? b[0] : b?.[1].slot === i ? b[1] : null;
}

function match(j: Jellies, i: number) {
  let nearest = -1, distance = Infinity;
  const wild = j.guest?.[i] === 1;
  for (let k = 0; k < j.end; k++) {
    if (k === i || !j.id[k] || !j.place[k] || j.mate[k] >= 0) continue;
    if (!wild && j.kind[k] !== j.kind[i] && j.guest?.[k] !== 1) continue;
    const d = (j.x[k] - j.x[i]) ** 2 + (j.y[k] - j.y[i]) ** 2;
    if (d < distance) {
      distance = d;
      nearest = k;
    }
  }
  return nearest;
}

function motionNear(j: Jellies, i: number, moving: Int16Array, count: number) {
  for (let n = 0; n < count; n++) {
    const k = moving[n];
    const dx = j.x[k] - j.x[i], dy = j.y[k] - j.y[i];
    const reach = RADIUS[j.kind[i]] + RADIUS[j.kind[k]] + .16;
    if (dx * dx + dy * dy < reach * reach) return true;
  }
  return false;
}

// A damped spring relative to the body. The gaze has its own target, so
// a change of mind doesn't send the eyes bouncing across the jelly.
function swing() {
  const last = new Float32Array(MOST), offset = new Float32Array(MOST);
  const speed = new Float32Array(MOST), gaze = new Float32Array(MOST);
  return {
    reset(i: number, position: number) {
      last[i] = position;
      offset[i] = speed[i] = gaze[i] = 0;
    },
    step(i: number, position: number, radius: number, time: number, target: number, follow: number) {
      const shift = (last[i] - position) / radius;
      const lag = Math.max(-.65, Math.min(.65, offset[i] + shift));
      last[i] = position;
      speed[i] = (speed[i] - time * lag) / (1 + time * (.83 + time));
      offset[i] = lag + time * speed[i];
      gaze[i] += (target - gaze[i]) * follow;
      return Math.max(-1, Math.min(1, gaze[i] + offset[i]));
    },
  };
}

export function makeFaces(): Faces {
  const now: Face[] = Array.from({ length: MOST }, () => ({
    open: 0, squint: 0, lookX: 0, lookY: 0, wide: 0,
    lid: 0, wink: 0, mouth: 0, smile: 0, gape: 0, warmth: 0,
  }));
  const director = makeDirector(now);
  const ripe = new Ripening();
  // Keep filtering the physical reaction under the performance. A cut to
  // danger can then show the live eyes again in the very same frame.
  const live = Array.from({ length: MOST }, () => ({ open: 0, squint: 0, lookX: 0, lookY: 0, wide: 0 }));
  const floats = () => new Float32Array(MOST);
  const id = new Int32Array(MOST), age = floats(), awake = floats(), delay = floats();
  const born = floats(), hit = floats(), moving = new Int16Array(MOST);
  const impact = floats(), landX = floats(), landY = floats(), newborn = new Uint8Array(MOST);
  const horizontal = swing(), vertical = swing();
  const contact = { x: 0, y: 0, set(x: number, y: number) { this.x = x; this.y = y; } };
  const rest = floats(), partner = new Int16Array(MOST), edge = floats();
  const brace = floats(), wave = floats(), shock = floats();
  const touch = floats(), linger = floats(), fingerX = floats(), fingerY = floats();
  // Negative while held, then seconds left to follow this throw.
  const flight = floats(), matches = new Int16Array(MOST);
  let floating = false, bang = 0;
  let handId = 0, handX = 0, fallen = -1;

  return {
    now,
    hear(event) {
      ripe.hear(event);
      if (event.kind === "drop") director.drop();
      else if (event.kind === "float") {
        floating = event.on;
        bang = floating ? 0 : .15;
        flight.fill(0);
        wave.fill(0);
        brace.fill(0);
      } else if (event.kind === "land") {
        const i = event.slot;
        impact[i] = Math.max(impact[i], event.force);
        landX[i] = event.x;
        landY[i] = event.y;
      } else if (event.kind === "merge" && event.slot >= 0) {
        newborn[event.slot] = 1;
      } else if (event.kind === "over" || (event.kind === "out" && fallen < 0)) {
        fallen = event.slot;
      }
    },
    step(dt, j, danger) {
      let hand = -1, count = 0, rim = -1, risk = 0, rider = -1, thrown = -1;
      let high = -1, largest = -1;
      // A new game can replace a float without a return to gravity.
      if (j.end === 1 && j.place[0] === 0 && j.id[0] === 1) {
        floating = false;
        bang = 0;
        ripe.clear();
      }
      if (fallen >= 0 && (!j.id[fallen] || j.place[fallen] !== 3)) fallen = -1;
      for (let i = 0; i < j.end; i++) {
        if (!j.id[i]) continue;
        if (id[i] !== j.id[i] || j.age[i] < age[i]) {
          const face = live[i], look = appearance(j, i);
          id[i] = j.id[i];
          horizontal.reset(i, j.x[i]);
          vertical.reset(i, j.y[i]);
          rest[i] = flight[i] = born[i] = brace[i] = wave[i] = shock[i] = touch[i] = linger[i] = 0;
          awake[i] = hit[i] = face.wide = face.squint = face.lookX = face.lookY = 0;
          face.open = j.place[i] < 2 ? look.lift : 0;
        }
        if (newborn[i]) born[i] = .42;
        age[i] = j.age[i];
        edge[i] = 0;
        if (j.ripe && j.kind[i] === KINDS - 1 && j.place[i] === 2 && j.mate[i] < 0 &&
            (largest < 0 || i === ripe.brim || (largest !== ripe.brim && j.ripe[i] > j.ripe[largest]))) largest = i;
        if (j.place[i] === 0) hand = i;
        else if (j.place[i] === 3 && fallen < 0) fallen = i;
        else if (!floating && j.place[i] === 2) {
          const r = RADIUS[j.kind[i]];
          // Compare the gap to the lip in body radii, so a big neighbour
          // higher in the middle cannot steal attention from a small spill.
          const gap = JAR.width / 2 - Math.abs(j.x[i]);
          const score = 1.1 - (gap + Math.max(0, JAR.rim - j.y[i])) / r;
          // The front of the glass bows below the lip. A jelly half a
          // radius below it already looks a third of the way out.
          const height = (j.y[i] - JAR.rim) / r;
          if (j.mate[i] < 0 && (height >= -.5 || (height > -1 && gap < r / 3))) {
            const above = Math.min(1, Math.max(0, height + .5));
            const beyond = Math.min(1, Math.max(0, 1 - gap / r));
            edge[i] = .14 + .26 * above + .23 * beyond;
            if (high < 0 || edge[i] > edge[high]) high = i;
          }
          if (danger > 0 && j.y[i] + r > JAR.rim && score > risk) {
            risk = score;
            rim = i;
          }
        }
        const speed2 = j.vx[i] ** 2 + j.vy[i] ** 2;
        const quiet = !floating && !bang && !edge[i] && j.place[i] === 2 && j.mate[i] < 0 && j.guest?.[i] !== 1 && speed2 < .02 ** 2;
        rest[i] = quiet ? rest[i] + dt : 0;
        if (speed2 > .08 ** 2) moving[count++] = i;
        if (floating) {
          if (band(j, i)) {
            rider = i;
            flight[i] = -1;
          } else {
            // Only a fast release earns a turn of the whole jar's heads.
            if (flight[i] < 0 && speed2 > .55 ** 2) flight[i] = .48;
            else flight[i] = Math.max(0, flight[i] - dt);
            if (flight[i] && (thrown < 0 || flight[i] > flight[thrown])) thrown = i;
          }
        }
      }
      const aim = hand >= 0 && (handId !== j.id[hand] || Math.abs(handX - j.x[hand]) > .006);
      handId = hand < 0 ? 0 : j.id[hand];
      if (aim) handX = j.x[hand];
      const watch = floating ? (thrown >= 0 ? thrown : rider) : fallen >= 0 ? fallen : rim;
      const cloud = floating && watch < 0 ? director.cloud(j) : -1;
      if (floating && watch < 0) {
        for (let i = 0; i < j.end; i++) {
          if (j.id[i] && j.mate[i] < 0) matches[i] = cloud >= 0 ? cloud : match(j, i);
        }
      }
      partner.fill(-1);
      if (!floating && !bang && watch < 0) {
        // The second pass skips both members of the first pair.
        for (let pair = 0; pair < 2; pair++) {
          if (!pairClosest(j, rest, partner)) break;
        }
      }

      let first = -1, second = -1;
      if (high >= 0 && watch < 0 && !bang) {
        let near = Infinity, next = Infinity;
        for (let i = 0; i < j.end; i++) {
          if (!j.id[i] || j.place[i] !== 2 || edge[i] || !awake[i] || delay[i] || partner[i] >= 0 || j.mate[i] >= 0) continue;
          const d = (j.x[i] - j.x[high]) ** 2 + (j.y[i] - j.y[high]) ** 2;
          if (d > (RADIUS[j.kind[i]] + RADIUS[j.kind[high]] + .13) ** 2) continue;
          if (d < near) {
            second = first;
            next = near;
            first = i;
            near = d;
          } else if (d < next) {
            second = i;
            next = d;
          }
        }
      }
      for (let i = 0; i < j.end; i++) {
        if (!j.id[i] || !impact[i]) continue;
        // A landing belongs to the falling slot. The one underneath feels it too.
        hit[i] = Math.max(hit[i], impact[i]);
        for (let k = 0; k < j.end; k++) {
          if (k === i || !j.id[k] || j.place[k] !== 2) continue;
          const dx = j.x[k] - landX[i], dy = landY[i] - j.y[k];
          const reach = RADIUS[j.kind[k]] + RADIUS[j.kind[i]] + .038;
          if (dy > 0 && dx * dx + dy * dy < reach * reach) hit[k] = Math.max(hit[k], impact[i]);
        }
      }
      for (let i = 0; i < j.end; i++) {
        if (!j.id[i]) continue;
        const face = live[i], look = appearance(j, i);
        const phase = (j.id[i] * .618034) % 1;
        const notice = look.notice * (.66 + .85 * phase);
        const radius = RADIUS[j.kind[i]], mate = j.mate[i];
        const pressure = j.poke?.[i] ?? 0;
        const poked = pressure > .06;
        if (poked) {
          touch[i] += dt;
          linger[i] = .27;
          fingerX[i] = j.fingerX ?? j.x[i];
          fingerY[i] = j.fingerY ?? j.y[i];
        } else {
          touch[i] = 0;
          linger[i] = Math.max(0, linger[i] - dt);
        }
        const finger = linger[i] > 0;
        const staring = !finger && watch >= 0 && watch !== i;
        // Count a wave on arrival only. Leave a beat for the startled eyes
        // to open before the blink travels on to the next neighbour.
        const shiver = j.shiver?.[i] ?? 0;
        if (!floating && !bang && shiver > .11 && shock[i] <= .11 && !wave[i] && !brace[i]) wave[i] = .38;
        shock[i] = shiver;
        const urgent = floating || bang > 0 || finger || wave[i] > .15 || watch >= 0 || mate >= 0 || hit[i] > 0 || born[i] > 0;
        const stirred = urgent || aim || j.place[i] < 2 || motionNear(j, i, moving, count);
        if (stirred && !awake[i]) delay[i] = j.place[i] < 2 ? 0 : notice;
        awake[i] = stirred ? look.linger * (.82 + .35 * phase) : Math.max(0, awake[i] - dt);
        delay[i] = urgent ? 0 : Math.max(0, delay[i] - dt);
        const paired = partner[i] >= 0;
        const peeking = edge[i] > 0 && (watch < 0 || watch === i);
        const alert = peeking || paired || (awake[i] > 0 && delay[i] === 0);
        const held = flight[i] < 0 ? band(j, i) : null;
        let target = watch >= 0 ? watch : mate >= 0 ? mate : hand;
        if ((i === first || i === second) && (j.age[high] + (i === first ? 0 : 1.6)) % 3.6 < .74) target = high;
        else if (paired) target = partner[i];
        else if (floating && mate >= 0) target = mate;
        else if (floating && watch < 0) target = matches[i];
        let dx = 0, dy = 0;
        if (held) {
          dx = held.x - j.x[i];
          dy = held.y - j.y[i];
        } else if (flight[i] > 0 && mate < 0) {
          dx = j.vx[i];
          dy = j.vy[i];
        } else if (finger) {
          dx = fingerX[i] - j.x[i];
          dy = fingerY[i] - j.y[i];
        } else if (peeking) {
          const out = (j.age[i] + 3 * phase) % 3.8 < 2.15;
          dx = (j.x[i] < 0 ? -1 : 1) * (out ? .64 : -.94);
          dy = out ? -.86 : -.37;
        } else if (alert && target >= 0 && target !== i && (floating || j.place[i] !== 1)) {
          dx = j.x[target] - j.x[i];
          dy = j.y[target] - j.y[i];
        } else if (floating) {
          const a = phase * 6.28 + j.age[i] * (1.7 + phase);
          dx = .066 * Math.sin(a);
          dy = .025 + .048 * Math.cos(a * 1.37);
        } else if (i === fallen) {
          dx = -j.x[i];
          dy = .5 - j.y[i];
        } else if (j.place[i] < 2) {
          landing(j, i, contact);
          dx = contact.x - j.x[i];
          dy = contact.y - j.y[i];
          const gap = -dy - Math.sqrt(Math.max(0, radius * radius - dx * dx));
          if (j.place[i] === 1 && j.vy[i] < -.15 && gap < -.075 * j.vy[i]) brace[i] = .055;
        }
        // A deep dent brings the skin right up to the eyes. Save the full
        // glance for when the finger lifts and there is room to move.
        const reach = finger ? 1 - .22 * pressure : 1;
        const scale = reach / Math.max(finger ? .26 * radius : .09, Math.sqrt(dx * dx + dy * dy));
        const follow = 1 - Math.exp(-dt / (peeking ? .1 : urgent ? .038 : notice));
        const breath = Math.sin(j.age[i] * (2.3 - .08 * j.kind[i]) + phase * 6.28);
        const time = dt * (42 - j.kind[i] * 1.5);
        const lagRadius = flight[i] ? radius * 4 : radius;
        face.lookX = horizontal.step(i, j.x[i], lagRadius, time, dx * scale, follow);
        face.lookY = vertical.step(i, j.y[i], j.place[i] === 1 ? 12 * radius : lagRadius, time,
          alert ? dy * scale : .083 * breath, follow);
        const surprise = floating ? (flight[i] ? 1 : .62 + .2 * phase) : staring ? .44 : edge[i];
        face.wide = Math.max(hit[i], face.wide - dt * 3.6, Math.min(surprise, face.wide + dt * 4));
        const flinch = poked && touch[i] < .13;
        // Squint into the tug of a fast drag and spring wide on release.
        const pull = held ? Math.min(.68, .22 * (j.vx[i] ** 2 + j.vy[i] ** 2)) : 0;
        const squeeze = floating ? pull : flinch ? 1 : j.press[i] * (finger ? .27 : staring || paired || peeking ? .12 : 1) * (1 - face.wide);
        face.squint += (squeeze - face.squint) * (1 - Math.exp(-dt * (flinch ? 44 : 22)));
        const ripple = wave[i] < .30 && wave[i] > .235 && mate < 0 && !finger && !born[i];
        const blink = bang > 0 || ripple || brace[i] > 0 || born[i] > .34 || (born[i] < .21 && born[i] > .135);
        let lift = floating || staring || finger ? 1 : alert ? Math.max(look.lift, face.wide) : .018 * (1 + breath);
        if (cloud >= 0 && !held && mate < 0) lift = .67;
        if (peeking) lift = .84 + .25 * edge[i];
        if (paired) {
          const blinkTime = (rest[i] + 2 * phase) % (4 + 1.5 * phase);
          lift = .86 * Math.min(1, Math.max(0, Math.abs(blinkTime - .25) - .055) / .15);
        }
        const atEase = !urgent && !peeking && !paired && alert && j.place[i] !== 1;
        const out = now[i];
        out.lid = out.wink = 0;
        if (atEase) {
          const resting = cast[role(j.kind[i], j.guest?.[i])].rest;
          out.lid = resting.lid;
          out.wink = resting.wink;
          lift = resting.open;
        }
        const rate = blink || born[i] > 0 ? 50 : urgent ? 32 : alert ? 15 : 6;
        face.open += ((blink ? 0 : lift) - face.open) * (1 - Math.exp(-dt * rate));
        out.mouth = out.smile = out.gape = out.warmth = 0;
        out.open = face.open;
        out.squint = face.squint;
        out.wide = face.wide;
        out.lookX = face.lookX;
        out.lookY = face.lookY;
        wave[i] = Math.max(0, wave[i] - dt);
        brace[i] = Math.max(0, brace[i] - dt);
        born[i] = Math.max(0, born[i] - dt);
        hit[i] = Math.max(0, hit[i] - dt * 4);
      }
      const quiet = !floating && (watch >= 0 || high >= 0 || danger > .55);
      if (floating || watch >= 0) ripe.clear();
      director.step(dt, j, partner, floating, floating ? watch >= 0 : aim || count > 0,
        bang > 0 || quiet || ripe.brim >= 0 || ripe.splashing);
      if (watch < 0 && (largest >= 0 || ripe.splashing || ripe.brim >= 0)) {
        ripe.step(dt, j, now, high === largest ? -1 : largest, floating || quiet);
      }
      bang = Math.max(0, bang - dt);
      impact.fill(0);
      newborn.fill(0);
    },
  };
}

export { portrait } from "./characters";
