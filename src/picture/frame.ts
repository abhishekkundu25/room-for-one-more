import { JAR, RADIUS, type Jellies } from '../contract'

export class Frame {
  width = 1
  height = 1
  scale = 1
  x = 0
  y = 0
  private left = .58
  private right = .58

  fit(width: number, height: number) {
    this.width = width
    this.height = height
    const upright = width <= height
    const above = upright ? 100 : 8
    const below = upright ? 60 : 26
    const high = JAR.rim + .19 + RADIUS[4]
    this.scale = Math.max(1, Math.min(width / (this.left + this.right), (height - above - below) / (high + .11)))
    this.x = width * .5 + (this.left - this.right) * this.scale * .5
    this.y = (height + above - below) * .5 + (high - .11) * .5 * this.scale
  }

  spill(j: Jellies) {
    let left = .58, right = .58
    for (let i = 0; i < j.end; i++) {
      if (j.id[i] && j.place[i] === 3) {
        const space = RADIUS[j.kind[i]] + .07
        left = Math.max(left, space - j.x[i])
        right = Math.max(right, space + j.x[i])
      }
    }
    if (this.left !== left || this.right !== right) {
      this.left = left
      this.right = right
      this.fit(this.width, this.height)
    }
  }

  jarX(clientX: number) { return (clientX - this.x) / this.scale }
  onScreen(x: number, y: number) {
    return { x: this.x + x * this.scale, y: this.y - y * this.scale }
  }
}
