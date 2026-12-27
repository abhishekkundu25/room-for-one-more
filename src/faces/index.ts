import { JAR, MOST, RADIUS, type Faces, type Jellies } from "../contract";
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

export function makeFaces(): Faces {
  const now = Array.from({ length: MOST }, () => ({ open: 0, squint: 0, lookX: 0, lookY: 0, wide: 0 }));
  const floats = () => new Float32Array(MOST);
  const id = new Int32Array(MOST), age = floats(), awake = floats(), delay = floats();
  const born = floats(), hit = floats(), moving = new Int16Array(MOST);
  const impact = floats(), landX = floats(), landY = floats(), newborn = new Uint8Array(MOST);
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
          born[i] = 0;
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
        const mate = j.mate[i];
        const staring = watch >= 0 && watch !== i;
        const urgent = watch >= 0 || mate >= 0 || hit[i] > 0 || born[i] > 0;
        const stirred = urgent || aim || j.place[i] < 2 || motionNear(j, i, moving, count);
        if (stirred && !awake[i]) delay[i] = j.place[i] < 2 ? 0 : notice;
        awake[i] = stirred ? look.linger * (.82 + .35 * phase) : Math.max(0, awake[i] - dt);
        delay[i] = urgent ? 0 : Math.max(0, delay[i] - dt);
        const alert = awake[i] > 0 && delay[i] === 0;
        const target = watch >= 0 ? watch : mate >= 0 ? mate : hand;
        let dx = 0, dy = 0;
        if (alert && target >= 0 && target !== i) {
          dx = j.x[target] - j.x[i];
          dy = j.y[target] - j.y[i];
        } else if (i === fallen) {
          dx = -j.x[i];
          dy = .5 - j.y[i];
        } else if (i === hand || j.place[i] === 1) {
          dy = -.55;
          dx = -j.x[i] * .6;
        }
        const length = Math.max(.09, Math.sqrt(dx * dx + dy * dy));
        const follow = 1 - Math.exp(-dt / (urgent ? .038 : notice));
        const breath = Math.sin(j.age[i] * (2.3 - .08 * j.kind[i]) + phase * 6.28);
        face.lookX += (dx / length - face.lookX) * follow;
        face.lookY += ((alert ? dy / length : .083 * breath) - face.lookY) * follow;
        const surprise = staring ? .44 : 0;
        face.wide = Math.max(hit[i], face.wide - dt * 3.6, Math.min(surprise, face.wide + dt * 4));
        const squeeze = j.press[i] * (staring ? .12 : 1) * (1 - face.wide);
        face.squint += (squeeze - face.squint) * (1 - Math.exp(-dt * 22));
        const blink = born[i] > .34 || (born[i] < .21 && born[i] > .135);
        const lift = staring ? 1 : alert ? Math.max(look.lift, face.wide) : .018 * (1 + breath);
        const rate = born[i] > 0 ? 50 : urgent ? 32 : alert ? 15 : 6;
        face.open += ((blink ? 0 : lift) - face.open) * (1 - Math.exp(-dt * rate));
        born[i] = Math.max(0, born[i] - dt);
        hit[i] = Math.max(0, hit[i] - dt * 4);
      }
      impact.fill(0);
      newborn.fill(0);
    },
  };
}
