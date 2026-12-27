import { JAR, MOST, RADIUS, type Faces, type Jellies } from "../contract";
import { landing } from "./landing";
import { LOOKS } from "../picture/kinds/looks";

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
  const now = Array.from({ length: MOST }, () => ({ open: 0, squint: 0, lookX: 0, lookY: 0, wide: 0 }));
  const floats = () => new Float32Array(MOST);
  const id = new Int32Array(MOST), age = floats(), awake = floats(), delay = floats();
  const born = floats(), hit = floats(), moving = new Int16Array(MOST);
  const impact = floats(), landX = floats(), landY = floats(), newborn = new Uint8Array(MOST);
  const horizontal = swing(), vertical = swing();
  const contact = { x: 0, y: 0, set(x: number, y: number) { this.x = x; this.y = y; } };
  const brace = floats(), wave = floats(), shock = floats();
  const touch = floats(), linger = floats(), fingerX = floats(), fingerY = floats();
  let handId = 0, handX = 0, fallen = -1;

  return {
    now,
    hear(event) {
      if (event.kind === "land") {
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
      let hand = -1, count = 0, rim = -1, risk = 0;
      if (fallen >= 0 && (!j.id[fallen] || j.place[fallen] !== 3)) fallen = -1;
      for (let i = 0; i < j.end; i++) {
        if (!j.id[i]) continue;
        if (id[i] !== j.id[i] || j.age[i] < age[i]) {
          const face = now[i], look = LOOKS[j.kind[i]];
          id[i] = j.id[i];
          horizontal.reset(i, j.x[i]);
          vertical.reset(i, j.y[i]);
          born[i] = brace[i] = wave[i] = shock[i] = touch[i] = linger[i] = 0;
          awake[i] = hit[i] = face.wide = face.squint = face.lookX = face.lookY = 0;
          face.open = j.place[i] < 2 ? look.lift : 0;
        }
        if (newborn[i]) born[i] = .42;
        age[i] = j.age[i];
        if (j.place[i] === 0) hand = i;
        else if (j.place[i] === 3 && fallen < 0) fallen = i;
        else if (danger > 0 && j.place[i] === 2) {
          const r = RADIUS[j.kind[i]];
          // Compare the gap to the lip in body radii, so a big neighbour
          // higher in the middle cannot steal attention from a small spill.
          const gap = JAR.width / 2 - Math.abs(j.x[i]);
          const score = 1.1 - (gap + Math.max(0, JAR.rim - j.y[i])) / r;
          if (j.y[i] + r > JAR.rim && score > risk) {
            risk = score;
            rim = i;
          }
        }
        if (j.vx[i] ** 2 + j.vy[i] ** 2 > .08 ** 2) moving[count++] = i;
      }
      const aim = hand >= 0 && (handId !== j.id[hand] || Math.abs(handX - j.x[hand]) > .006);
      handId = hand < 0 ? 0 : j.id[hand];
      if (aim) handX = j.x[hand];
      const watch = fallen >= 0 ? fallen : rim;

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
        const face = now[i], look = LOOKS[j.kind[i]];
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
        if (shiver > .11 && shock[i] <= .11 && !wave[i] && !brace[i]) wave[i] = .38;
        shock[i] = shiver;
        const urgent = finger || wave[i] > .15 || watch >= 0 || mate >= 0 || hit[i] > 0 || born[i] > 0;
        const stirred = urgent || aim || j.place[i] < 2 || motionNear(j, i, moving, count);
        if (stirred && !awake[i]) delay[i] = j.place[i] < 2 ? 0 : notice;
        awake[i] = stirred ? look.linger * (.82 + .35 * phase) : Math.max(0, awake[i] - dt);
        delay[i] = urgent ? 0 : Math.max(0, delay[i] - dt);
        const alert = awake[i] > 0 && delay[i] === 0;
        const target = watch >= 0 ? watch : mate >= 0 ? mate : hand;
        let dx = 0, dy = 0;
        if (finger) {
          dx = fingerX[i] - j.x[i];
          dy = fingerY[i] - j.y[i];
        } else if (alert && target >= 0 && target !== i && (watch >= 0 || j.place[i] !== 1)) {
          dx = j.x[target] - j.x[i];
          dy = j.y[target] - j.y[i];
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
        const length = Math.max(finger ? .26 * radius : .09, Math.sqrt(dx * dx + dy * dy)) / reach;
        const follow = 1 - Math.exp(-dt / (urgent ? .038 : notice));
        const breath = Math.sin(j.age[i] * (2.3 - .08 * j.kind[i]) + phase * 6.28);
        const time = dt * (42 - j.kind[i] * 1.5);
        face.lookX = horizontal.step(i, j.x[i], radius, time, dx / length, follow);
        face.lookY = vertical.step(i, j.y[i], j.place[i] === 1 ? 12 * radius : radius, time,
          alert ? dy / length : .083 * breath, follow);
        const surprise = staring ? .44 : 0;
        face.wide = Math.max(hit[i], face.wide - dt * 3.6, Math.min(surprise, face.wide + dt * 4));
        const flinch = poked && touch[i] < .13;
        const squeeze = flinch ? 1 : j.press[i] * (finger ? .27 : staring ? .12 : 1) * (1 - face.wide);
        face.squint += (squeeze - face.squint) * (1 - Math.exp(-dt * (flinch ? 44 : 22)));
        const ripple = wave[i] < .30 && wave[i] > .235 && mate < 0 && !finger && !born[i];
        const blink = ripple || brace[i] > 0 || born[i] > .34 || (born[i] < .21 && born[i] > .135);
        const lift = staring || finger ? 1 : alert ? Math.max(look.lift, face.wide) : .018 * (1 + breath);
        const rate = blink || born[i] > 0 ? 50 : urgent ? 32 : alert ? 15 : 6;
        face.open += ((blink ? 0 : lift) - face.open) * (1 - Math.exp(-dt * rate));
        wave[i] = Math.max(0, wave[i] - dt);
        brace[i] = Math.max(0, brace[i] - dt);
        born[i] = Math.max(0, born[i] - dt);
        hit[i] = Math.max(0, hit[i] - dt * 4);
      }
      impact.fill(0);
      newborn.fill(0);
    },
  };
}
