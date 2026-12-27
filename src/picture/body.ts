import { DataTexture, Float32BufferAttribute, FloatType, InstancedBufferGeometry, RGBAFormat, type Vector3 } from 'three'
import { MOST, RADIUS, RING, type Faces, type Jellies } from '../contract'
import { landing } from '../faces/landing'
import { GOLD, LOOKS, WILD } from './kinds/looks'

const steps = RING * 4
const styles = ['none', 'seeds', 'bubbles', 'flakes', 'swirl', 'core', 'layers']

export function dome(bands = 12) {
  const vertices = [], indices = []
  for (let band = 0; band <= bands; band++) {
    const angle = band * Math.PI / (2 * bands)
    for (let i = 0; i < steps; i++) {
      vertices.push(i / 4, Math.sin(angle), Math.cos(angle))
      const a = band * steps + i, b = band * steps + (i + 1) % steps
      if (band) {
        indices.push(a - steps, a, b)
        if (band > 1) indices.push(a - steps, b, b - steps)
      }
    }
  }
  const geometry = new InstancedBufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  return geometry
}

// Each row holds one body's material, expression and boundary. Only live rows are drawn.
const stride = 12 + RING / 2
export class Bodies {
  readonly data = new Float32Array(MOST * stride * 4)
  readonly texture = new DataTexture(this.data, stride, MOST, RGBAFormat, FloatType)
  readonly born = new Float32Array(MOST)
  spilled = false
  hand = -1
  count = 0

  update(j: Jellies, faces: Faces, dt: number, hover: number, aim: Vector3, floating: boolean, portrait = false) {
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
      a.set(LOOKS[next].insideTint, p)
      p += 3
      a[p++] = styles.indexOf(LOOKS[next].inside)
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
    }
    this.texture.needsUpdate = true
  }
}
