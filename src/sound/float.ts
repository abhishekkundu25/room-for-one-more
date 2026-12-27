import type { Jellies } from "../contract";
import type { voices } from "./voices";

const pulses = [1.5, 1, .64, .39, .22, .124];

export function flight(band: ReturnType<typeof voices>) {
  const held = [-1, -1], ids = [0, 0];
  let next = 0, beat = 0, pulse = 0;

  function start(at: number) {
    band.float(at, true);
    join(at);
  }

  // Take up a float that has already begun.
  function join(at: number) {
    next = at + .39;
    beat = pulse = 0;
    held.fill(-1);
  }

  function step(at: number, j: Jellies, left: number, music: boolean) {
    // Clearing the last pair can cut several seconds off the clock at once.
    if (left <= pulses[pulse]) {
      while (left <= pulses[pulse + 1]) pulse++;
      if (pulse === pulses.length - 1) band.hush(at);
      else if (left - pulses[pulse + 1] > .04) band.warning(at, pulse, pulses[pulse] - pulses[pulse + 1]);
      pulse++;
    }
    if (left > pulses[0] && at >= next) {
      if (music) band.drift(at, beat);
      next = at + (++beat % 2 ? .48 : .39);
    }
    if (!j.bands) return;
    for (let f = 0; f < 2; f++) {
      const before = held[f], slot = j.bands[f].slot;
      if (before === slot) continue;
      // A merge can free the band and recycle its slot in the same frame.
      if (before >= 0 && j.id[before] === ids[f] && !j.melt[before]) {
        const vx = j.vx[before], speed = Math.hypot(vx, j.vy[before]);
        band.fling(at, j.x[before], vx, speed);
      }
      held[f] = slot;
      if (slot >= 0) ids[f] = j.id[slot];
    }
  }

  return { start, join, step };
}
