import { KINDS, MOST, RADIUS, type Face, type Jellies } from "../contract";
import { cast, role } from "./characters";
import { play, type Sequence } from "./expression";

const sunny = 2, velvet = 3, blush = 5, cloudNine = KINDS - 1, wild = KINDS;
const smallAct = 1, falling = 2, pressure = 3, meeting = 4;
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
    slot: -1, id: 0, role: 0, scene: [] as Sequence, time: 0, target: -1,
    priority: 0, x: 0, y: 0,
  }));
  // Each trigger fires once on the rising edge, even under sustained pressure.
  const squeeze = 1, finger = 2, drop = 4, twin = 8;
  const ids = new Int32Array(MOST), previous = new Uint8Array(MOST);
  let gold = -1, drops = 0, priorFriend = -1, greeted = false;
  const last = new Float32Array(cast.length);
  const timing = { clock: 0, wait: 5.5 };
  let prior = -1, floating = false, turn = 0;

  function start(j: Jellies, i: number, scene: Sequence, priority: number, target = -1) {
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
      if (k === prior || k === priorFriend || (!floating && room <= 0 && j.place[i] !== 0)) continue;
      if (floating && k === cloudNine) {
        if (greeted) continue;
        greeted = true;
        lead = i;
        break;
      }
      const score = (timing.clock - last[k]) / cast[k].wait + (j.id[i] * .618 + turn * .37) % 1;
      if (score > best) {
        lead = i;
        best = score;
      }
    }
    if (lead < 0) return;
    const k = who(j, lead), c = cast[k];
    const previousLead = prior;
    prior = k;
    priorFriend = -1;
    timing.wait = floating ? 1.63 : Math.max(5.5, Math.min(9.4, c.wait));
    turn++;
    if (!floating && room > 1 && c.friend && c.friend.kind !== previousLead && turn % 2 === 0) {
      const other = neighbour(j, lead, c.friend.kind);
      if (other >= 0 && pairs[other] < 0) {
        start(j, lead, c.friend.scene, smallAct, other);
        priorFriend = c.friend.kind;
        const reply = cast[c.friend.kind];
        start(j, other, reply.friend?.kind === k ? reply.friend.scene : reply.idle, smallAct, lead);
        return;
      }
    }
    const target = k === velvet ? -1 : neighbour(j, lead);
    start(j, lead, floating ? c.float : c.idle, smallAct, target);
    if (!floating && room > 1 && target >= 0 && pairs[target] < 0 &&
        (k === sunny || k === wild) && who(j, target) === blush && previousLead !== blush) {
      priorFriend = blush;
      start(j, target, cast[blush].idle, smallAct, lead);
    }
  }

  return {
    drop() {
      if (gold >= 0) drops++;
    },
    // A moment of calm in a float. The finger or a throw takes priority.
    cloud(j: Jellies) {
      for (let n = 0; n < actors.length; n++) {
        const a = actors[n];
        if (a.priority === smallAct && a.role === cloudNine && a.time < 1.15 && j.id[a.slot] === a.id) return a.slot;
      }
      return -1;
    },
    step(dt: number, j: Jellies, pairs: Int16Array, floats: boolean, busy: boolean, silent: boolean) {
      timing.clock += dt;
      const change = floating !== floats;
      floating = floats;
      if (change) {
        greeted = false;
        timing.wait = floats ? .48 : 5.5;
      }
      for (let n = 0; n < actors.length; n++) {
        const a = actors[n], i = a.slot;
        if (i < 0) continue;
        if (silent || change || j.id[i] !== a.id || i >= j.end || who(j, i) !== a.role ||
            a.time >= a.scene[a.scene.length - 1].time ||
            (a.priority === smallAct && (busy || pairs[i] >= 0)) ||
            (a.priority === falling && j.place[i] !== 1)) {
          a.slot = -1;
          a.priority = 0;
        }
      }
      let count = 0, paired = 0, idle = !busy;
      for (let i = 0; i < j.end; i++) {
        if (!j.id[i]) continue;
        if (j.place[i] === 2) count++;
        if (pairs[i] >= 0) paired++;
        const known = ids[i] === j.id[i];
        const before = known ? previous[i] : 0;
        const pressed = j.press[i] > (before & squeeze ? .43 : .77);
        const poke = (j.poke?.[i] ?? 0) > .06;
        const state = (pressed ? squeeze : 0) | (poke ? finger : 0) |
          (j.place[i] === 1 ? drop : 0) | (j.mate[i] >= 0 ? twin : 0);
        const fresh = state & ~before;
        previous[i] = state;
        ids[i] = j.id[i];
        if (poke || j.place[i] === 1 || j.mate[i] >= 0) idle = false;
        if (j.guest?.[i] === 2 && j.place[i] === 2) {
          if (i !== gold || !known) {
            gold = i;
            drops = 0;
          }
          // Gold fades on the ninth drop after its own.
          if (!silent && drops === 8) {
            start(j, i, cast[KINDS + 1].float, pressure);
            drops++;
          }
        }
        if (silent || !fresh) continue;
        const k = who(j, i), c = cast[k];
        if (fresh & twin) {
          const mate = j.mate[i];
          start(j, i, k === wild ? cast[who(j, mate)].twin : c.twin, meeting, mate);
        } else if (fresh & drop) {
          start(j, i, c.drop, falling);
        } else if (fresh & finger || (known && pressed && !floating && j.place[i] === 2 && timing.clock - last[k] > 2)) {
          start(j, i, c.squeeze, pressure);
        }
      }
      if (silent || !idle) timing.wait = floating ? .48 : 5.5;
      else if ((timing.wait -= dt) <= 0) {
        timing.wait = .5;
        // The hand is outside the jar. A pair already uses two places.
        feature(j, pairs, Math.floor(.3 * count) - paired);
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
