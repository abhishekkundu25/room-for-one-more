import { RADIUS, RING, type Jellies } from '../contract'

// Sweep the falling circle against the actual pile, stopping at first contact.
export function landing(j: Jellies, hand: number, target: { set(x: number, y: number, radius: number): void }) {
  if (hand < 0) return target.set(0, 0, 0)
  const r = RADIUS[j.kind[hand]]
  let x = j.x[hand],
    y = 0,
    top = r
  for (let i = 0; i < j.end; i++) {
    if (!j.id[i] || j.place[i] !== 2) continue
    for (let k = i * RING * 2; k < (i + 1) * RING * 2; k += 2) {
      const dx = j.ring[k] - j.x[hand]
      if (Math.abs(dx) >= r) continue
      const h = j.ring[k + 1] + Math.sqrt(r * r - dx * dx)
      if (h <= top) continue
      top = h
      x = j.ring[k]
      y = j.ring[k + 1]
    }
  }
  target.set(x, y, r)
}
