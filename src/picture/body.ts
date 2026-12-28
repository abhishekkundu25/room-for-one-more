import { MOST, RADIUS, RING, type Faces, type Jellies } from '../contract'
import { landing } from '../faces/landing'
import { GOLD, LOOKS, WILD } from './kinds/looks'
import type { Shape, Vec } from './gl'

const styles = ['none', 'seeds', 'bubbles', 'flakes', 'swirl', 'core', 'layers']

// Rings of points from the pole to the edge. Each ring has as many as the one inside it, or twice as many.
export function dome(rings: number[]): Shape {
  const vertices: number[] = [], indices: number[] = []
  let first = 0
  rings.forEach((count, band) => {
    const angle = band * Math.PI / (2 * (rings.length - 1)), inner = rings[band - 1], start = vertices.length / 3
    for (let i = 0; i < count; i++) {
      vertices.push(i * RING / count, Math.sin(angle), Math.cos(angle))
      if (!band) continue
      const a = first + Math.floor(i * inner / count), b = first + Math.ceil((i + 1) * inner / count) % inner
      const c = start + i, d = start + (i + 1) % count
      indices.push(a, c, d)
      if (band > 1 && (inner === count || i % 2)) indices.push(a, d, b)
    }
    first = start
  })
  return { attributes: [{ name: 'position', size: 3, data: new Float32Array(vertices) }], index: new Uint16Array(indices) }
}

// Each row holds one body's material, expression and boundary. Only live rows are drawn.
export const stride = 12 + RING / 2
// The numbers in a row that the soft light depends on: place, colour, melting, waves and the ring.
const lights = Array.from({ length: stride * 4 }, (_, k) => k < 7 && k !== 3 || k > 25 && k < 32 || k > 39 && k < 44 || k > 47)
export class Bodies {
  readonly data = new Float32Array(MOST * stride * 4)
  readonly born = new Float32Array(MOST)
  brim = -1
  private readonly skin = new Float32Array(stride * 4)
  private readonly rate = new Float32Array(MOST)
  private readonly offset = new Float32Array(MOST)
  spilled = false
  hand = -1
  count = 0
  live = 0
  /** Seconds since a skin moved or a face last acted. Glances and blinks do not count. */
  quiet = 0
  /** The rows are not on the graphics chip yet. */
  fresh = true
  /** The soft light has to be drawn again. */
  glow = true
  private readonly before = new Float32Array(this.data.length)
  private readonly lit = new Float32Array(this.data.length)
  private rows = 0

  update(j: Jellies, faces: Faces, dt: number, hover: number, aim: Vec, floating: boolean, portrait = false, time = 0, burst = 6) {
    this.spilled = false
    this.hand = -1
    this.count = 0
    const a = this.data
    const end = portrait ? 1 : j.end
    let youngest = 0
    for (let i = 0; i < end; i++) {
      youngest = Math.max(youngest, j.id[i])
      if (j.id[i] && !j.place[i]) this.hand = i
    }
    const target = landing(j, floating ? -1 : this.hand, aim)
    for (let i = 0; i < end; i++) {
      if (!portrait) this.born[i] = j.place[i] === 2 ? Math.max(0, this.born[i] - dt * 3.8) : 0
      if (!j.id[i]) continue
      if (j.place[i] === 3) this.spilled = true
      const k = j.kind[i], guest = j.guest?.[i], face = faces.now[i]
      const look = guest === 1 ? WILD : guest === 2 ? GOLD : LOOKS[k]
      const filling = guest === 2 ? LOOKS[k] : look
      const row = this.count++ * stride * 4
      let p = row
      if (j.place[i] === 0) {
        // The ring trails the hand. Only the landing light follows the true aim.
        let x = 0, y = 0
        for (let n = i * RING * 2; n < (i + 1) * RING * 2; n += 2) {
          x += j.ring[n]
          y += j.ring[n + 1]
        }
        a[p++] = x / RING
        a[p++] = y / RING
      } else {
        a[p++] = j.x[i]
        a[p++] = j.y[i]
      }
      a[p++] = RADIUS[k]
      a[p++] = j.press[i]
      a.set(filling.tint, p)
      p += 3
      a[p++] = filling.cloud
      a.set(filling.insideTint, p)
      p += 3
      a[p++] = guest === 1 ? 7 : styles.indexOf(filling.inside) + (guest === 2 ? 8 : 0)
      a[p++] = look.ridges
      a[p++] = look.deep
      a[p++] = j.id[i] * .618034 % 1
      a[p++] = j.turn[i]
      a[p++] = look.eyes.apart * .5
      a[p++] = look.eyes.size * (1 + .28 * face.wide)
      a[p++] = look.eyes.up
      a[p++] = face.lid ?? 0
      a[p++] = face.lookX
      a[p++] = face.lookY
      a[p++] = face.open * (1 - .82 * face.squint)
      a[p++] = face.wink ?? 0
      const mate = j.mate[i], delta = p
      a[p++] = mate < 0 ? 0 : j.x[mate] - j.x[i]
      a[p++] = mate < 0 ? 0 : j.y[mate] - j.y[i]
      a[p++] = j.melt[i]
      const held = j.bands?.[0].slot === i || j.bands?.[1].slot === i
      a[p++] = held ? 5 : hover === i ? 4 : target === i ? -1 : j.place[i]
      const base = guest === 1 && mate >= 0 ? j.kind[mate] : k
      const next = Math.min(base + 1, LOOKS.length - 1)
      a.set(LOOKS[next].tint, p)
      p += 3
      a[p++] = portrait ? 0 : this.born[i] ** 2
      // Until a match there is no next filling. Use those channels to keep the
      // colour band in phase, changing its speed only when another drop lands.
      const share = j.ripe?.[i]
      if (share && mate < 0 && !portrait) {
        const rate = Math.fround(5 * share * share)
        if (this.rate[i] !== rate) {
          this.offset[i] += time * (this.rate[i] - rate)
          this.rate[i] = rate
        }
        a[p++] = this.rate[i]
        a[p++] = this.offset[i]
        a[p++] = Number(i === this.brim)
        a[p++] = -share
      } else {
        if (!portrait) this.rate[i] = this.offset[i] = 0
        a.set(LOOKS[next].insideTint, p)
        p += 3
        a[p++] = styles.indexOf(LOOKS[next].inside)
      }
      a[p++] = RADIUS[k] / RADIUS[next]
      a[p++] = LOOKS[next].cloud
      a[p++] = (youngest + 1) * .618034 % 1
      a[p++] = LOOKS[next].deep
      // The second moments follow the stretch and tilt of the actual skin.
      const motion = p
      p += 4
      a[p++] = face.mouth ?? 0
      a[p++] = face.smile ?? 0
      a[p++] = face.gape ?? 0
      a[p++] = face.warmth ?? 0
      const poke = j.poke?.[i] ?? 0
      let stretch = 0, tilt = 0, dentX = 0, dentY = 0
      for (let n = i * RING * 2; n < (i + 1) * RING * 2; n += 2) {
        a[p++] = j.ring[n]
        a[p++] = j.ring[n + 1]
        const x = j.ring[n] - a[row], y = j.ring[n + 1] - a[row + 1]
        stretch += x*x - y*y
        tilt += 2*x*y
        if (poke) {
          const weight = Math.max(0, .36 - (x*x + y*y) / RADIUS[k] ** 2) ** 2
          dentX += x * weight
          dentY += y * weight
        }
      }
      const area = RING * RADIUS[k] ** 2
      a[motion] = stretch / area
      a[motion + 1] = tilt / area
      a[motion + 2] = poke
      // Without a mate, the same two channels point into the finger dent.
      if (poke && mate < 0) {
        const length = Math.max(.04 * RADIUS[k], Math.hypot(dentX, dentY))
        a[delta] = dentX / length
        a[delta + 1] = dentY / length
      }
      a[motion + 3] = j.shiver?.[i] ?? 0
      if (!portrait && i === this.brim) {
        for (let n = 0; n < this.skin.length; n++) this.skin[n] = a[row + n]
        this.skin[34] = 2
      }
    }
    this.live = this.count
    // Hold the last outline just long enough for its skin to open into the syrup.
    if (!portrait && burst >= 0 && burst < .2 && this.skin[2] && this.count < MOST)
      a.set(this.skin, this.count++ * stride * 4)
    else if (!portrait && burst >= .2) this.skin[2] = 0
    this.compare(dt)
  }

  // Send and light only what has changed, and tell how long nothing has.
  private compare(dt: number) {
    const { data, before, lit } = this
    const width = stride * 4, length = this.count * width
    let changed = false, moved = this.glow = this.live !== this.rows
    this.rows = this.live
    for (let i = 0; i < length; i++) {
      const k = i % width, step = Math.abs(data[i] - before[i])
      if (step) {
        changed = true
        // Jar widths a second for places, a share of the whole for the rest.
        if ((k < 17 || k > 23) && step > dt * (k < 4 || k > 47 ? .012 : 1)) moved = true
        before[i] = data[i]
      }
      // A tenth of a pixel is not worth a new light. Compare with what was lit, so that small steps add up.
      if (lights[k] && Math.abs(data[i] - lit[i]) > .0001) this.glow = true
    }
    if (changed) this.fresh = true
    if (this.glow) lit.set(data)
    if (dt) this.quiet = moved ? 0 : this.quiet + dt
  }
}
