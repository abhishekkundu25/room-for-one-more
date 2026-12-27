import { KINDS, MOST, RADIUS, type Face, type Jellies } from "../contract";
import { cast, role } from "./characters";
import { play, type Scene } from "./expression";

const who = (j: Jellies, i: number) => role(j.kind[i], j.guest?.[i]);

function neighbour(j: Jellies, i: number, kind = -1) {
  let best = Infinity, slot = -1;
  for (let k = 0; k < j.end; k++) {
    if (k === i || !j.id[k] || j.place[k] !== 2 || j.mate[k] >= 0 || (kind >= 0 && who(j, k) !== kind)) continue;
    const dx = j.x[i] - j.x[k], dy = j.y[i] - j.y[k];
    const gap = Math.sqrt(dx * dx + dy * dy) - RADIUS[j.kind[i]] - RADIUS[j.kind[k]];
    if (gap < best && (kind < 0 || gap < .16)) {
      best = gap;
      slot = k;
    }
  }
  return slot;
}

export function makeDirector(faces: Face[]) {
  const actors = Array.from({ length: 3 }, () => ({
    slot: -1, id: 0, role: 0, scene: [] as Scene, time: 0, target: -1,
    priority: 0, x: 0, y: 0,
  }));
  const ids = new Int32Array(MOST), previous = new Uint8Array(MOST);
  const last = new Float32Array(cast.length);
  const timing = { clock: 0, wait: 5.5 };
  let prior = -1, floating = false, turn = 0;

  function start(j: Jellies, i: number, scene: Scene, priority: number, target = -1) {
    let a = actors[0];
    for (let n = 0; n < actors.length; n++) {
      const b = actors[n];
      if (b.slot === i) {
        a = b;
        break;
      }
      if (b.priority < a.priority) a = b;
    }
    if (a.priority > priority || (a.priority === priority && a.slot !== i)) return;
    a.priority = priority;
    a.slot = i;
    a.id = j.id[i];
    a.role = who(j, i);
    a.scene = scene;
    a.time = 0;
    a.target = target;
    last[a.role] = timing.clock;
  }

  function feature(j: Jellies, pairs: Int16Array, room: number) {
    let best = -1, lead = -1;
    for (let i = 0; i < j.end; i++) {
      if (!j.id[i] || j.mate[i] >= 0 || pairs[i] >= 0 || j.place[i] === 1) continue;
      const k = who(j, i);
      if (k === prior) continue;
      const score = (timing.clock - last[k]) / cast[k].wait + (j.id[i] * .618 + turn * .37) % 1;
      if (score > best) {
        lead = i;
        best = score;
      }
    }
    if (lead < 0) return;
    const k = who(j, lead), c = cast[k];
    prior = k;
    timing.wait = floating ? 1.63 : c.wait;
    turn++;
    if (!floating && room > 1 && c.friend && turn % 2 === 0) {
      const other = neighbour(j, lead, c.friend.kind);
      if (other >= 0 && pairs[other] < 0) {
        start(j, lead, c.friend.scene, 1, other);
        const reply = cast[c.friend.kind];
        start(j, other, reply.friend?.kind === k ? reply.friend.scene : reply.idle, 1, lead);
        return;
      }
    }
    const target = k === 3 ? -1 : neighbour(j, lead);
    start(j, lead, floating ? c.float : c.idle, 1, target);
  }

  return {
    step(dt: number, j: Jellies, pairs: Int16Array, floats: boolean, busy: boolean, silent: boolean) {
      timing.clock += dt;
      const change = floating !== floats;
      floating = floats;
      if (change) timing.wait = floats ? .48 : 5.5;
      for (let n = 0; n < actors.length; n++) {
        const a = actors[n], i = a.slot;
        if (i < 0) continue;
        if (silent || change || j.id[i] !== a.id || i >= j.end || who(j, i) !== a.role ||
            a.time >= a.scene[a.scene.length - 1][0] + .25 ||
            (a.priority === 1 && (busy || pairs[i] >= 0)) ||
            (a.priority === 2 && j.place[i] !== 1)) {
          a.slot = -1;
          a.priority = 0;
        }
      }
      let count = 0, paired = 0, idle = !busy;
      for (let i = 0; i < j.end; i++) {
        if (!j.id[i]) continue;
        count++;
        if (pairs[i] >= 0) paired++;
        const before = ids[i] === j.id[i] ? previous[i] : 0;
        const pressed = j.press[i] > (before & 1 ? .43 : .77);
        const poke = (j.poke?.[i] ?? 0) > .06;
        const state = +pressed | (+poke << 1) | (+(j.place[i] === 1) << 2) | (+(j.mate[i] >= 0) << 3);
        const fresh = state & ~before;
        const known = ids[i] === j.id[i];
        previous[i] = state;
        ids[i] = j.id[i];
        if (poke || j.place[i] === 1 || j.mate[i] >= 0) idle = false;
        if (silent || !fresh) continue;
        const k = who(j, i), c = cast[k];
        if (fresh & 8) {
          const mate = j.mate[i];
          start(j, i, k === KINDS ? cast[who(j, mate)].twin : c.twin, 4, mate);
        } else if (fresh & 4) {
          start(j, i, c.drop, 2);
        } else if (fresh & 2 || (known && pressed && !floating && j.place[i] === 2 && timing.clock - last[k] > 2)) {
          start(j, i, c.squeeze, 3);
        }
      }
      if (silent || !idle) timing.wait = floating ? .48 : 5.5;
      else if ((timing.wait -= dt) <= 0) {
        timing.wait = .5;
        const room = Math.max(1, Math.floor(.3 * count)) - paired;
        if (floating || room > 0) feature(j, pairs, room);
      }
      for (let n = 0; n < actors.length; n++) {
        const a = actors[n], i = a.slot;
        if (i < 0) continue;
        const f = faces[i], k = a.target;
        const wide = f.wide;
        a.time += dt;
        let x = j.x[i] < 0 ? -.89 : .89, y = .12;
        if (k >= 0 && j.id[k]) {
          const dx = j.x[k] - j.x[i], dy = j.y[k] - j.y[i];
          const distance = Math.max(.01, Math.sqrt(dx * dx + dy * dy));
          x = dx / distance;
          y = dy / distance;
        }
        a.x = x;
        a.y = y;
        play(f, a);
        if (floating) f.wide = Math.max(wide, f.wide);
      }
    },
  };
}
