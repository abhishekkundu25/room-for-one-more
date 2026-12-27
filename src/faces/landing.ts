import { RADIUS, RING, type Jellies } from '../contract'

// Sweep the falling circle against every edge. Return the slot it touches first, or -1 for the floor.
export function landing(j: Jellies, hand: number, target: { set(x: number, y: number, radius: number): void }) {
  if (hand < 0) {
    target.set(0, 0, 0)
    return -1
  }
  const r = RADIUS[j.kind[hand]], aim = j.x[hand]
  let x = aim, y = 0, top = r, slot = -1
  for (let i = 0; i < j.end; i++) {
    if (!j.id[i] || j.place[i] !== 2) continue
    const start = i * RING * 2, end = start + RING * 2
    for (let k = start; k < end; k += 2) {
      const next = k + 2 === end ? start : k + 2
      const left = j.ring[k] < j.ring[next] ? k : next
      const right = left === k ? next : k
      const a = j.ring[left] - aim, b = j.ring[right] - aim
      if (a >= r || b <= -r) continue
      // The highest centre is at the tangency or the nearer end of this segment.
      const dx = b - a, dy = j.ring[right + 1] - j.ring[left + 1]
      const offset = dx ? Math.max(a, Math.min(b, r * dy / Math.sqrt(dx * dx + dy * dy))) : a
      const height = j.ring[left + 1] + (dx ? (offset - a) / dx * dy : Math.max(dy, 0))
      const h = height + Math.sqrt(r * r - offset * offset)
      if (h <= top) continue
      top = h
      x = aim + offset
      y = height
      slot = i
    }
  }
  target.set(x, y, r)
  return slot
}
