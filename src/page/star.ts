import type { Jellies } from "../contract";

export function threePairs(j: Jellies) {
  let odd = 0, pairs = 0;
  for (let i = 0; i < j.end; i++) {
    // The player needs pairs that will still be there after the current melt.
    if (!j.id[i] || j.place[i] !== 2 || j.mate[i] >= 0 || j.guest?.[i] === 1) continue;
    const bit = 1 << j.kind[i];
    if ((odd & bit) && ++pairs === 3) return true;
    odd ^= bit;
  }
  return false;
}
