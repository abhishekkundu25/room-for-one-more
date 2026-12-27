import { JAR, RADIUS, RING, type Jellies } from '../contract'

const top = JAR.rim + 0.19 + RADIUS[4]
const half = 0.58

export class Frame {
  width = 1
  height = 1
  scale = 1
  x = 0
  y = 0
  private high = top
  private left = half
  private right = half

  fit(width: number, height: number) {
    this.width = width
    this.height = height
    const upright = width <= height
    const above = upright ? 100 : 8
    const below = upright ? 60 : 26
    const high = this.high
    this.scale = Math.max(1, Math.min(width / (this.left + this.right), (height - above - below) / (high + 0.11)))
    this.x = width * 0.5 + (this.left - this.right) * this.scale * 0.5
    this.y = (height + above - below) * 0.5 + (high - 0.11) * 0.5 * this.scale
  }

  follow(j: Jellies, dt: number, still: boolean, air: number) {
    let left = half,
      right = half,
      high = top + air * .075
    for (let i = 0; i < j.end; i++) {
      if (!j.id[i]) continue
      const radius = RADIUS[j.kind[i]]
      high = Math.max(high, j.y[i] + radius + 0.013)
      if (air && j.place[i]) {
        for (let p = i * RING * 2 + 1; p < (i + 1) * RING * 2; p += 2) high = Math.max(high, j.ring[p] + .013)
      }
      if (j.place[i] === 3) {
        const space = radius + 0.07
        left = Math.max(left, space - j.x[i])
        right = Math.max(right, space + j.x[i])
      }
    }
    // Keep the hand visible immediately. Ease back once it descends into the jar.
    if (!still && j.end > 1) {
      const ease = 1 - Math.exp(-dt * 14)
      if (left > half) left = this.left + ease * (left - this.left)
      if (right > half) right = this.right + ease * (right - this.right)
      if (high < this.high) high = this.high + ease * (high - this.high)
    }
    if (this.left !== left || this.right !== right || this.high !== high) {
      this.high = high
      this.left = left
      this.right = right
      this.fit(this.width, this.height)
    }
  }

  jarX(clientX: number) {
    return (clientX - this.x) / this.scale
  }
  onScreen(x: number, y: number) {
    return { x: this.x + x * this.scale, y: this.y - y * this.scale }
  }
}
