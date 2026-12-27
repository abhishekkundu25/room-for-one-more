export class Frame {
  width = 1
  height = 1
  scale = 1
  x = 0
  y = 0

  fit(width: number, height: number) {
    this.width = width
    this.height = height
    const upright = width <= height
    const above = upright ? 100 : 8
    const below = upright ? 60 : 26
    this.scale = Math.max(1, Math.min(width / 1.16, (height - above - below) / 1.73))
    this.x = width * .5
    this.y = (height + above - below) * .5 + .75 * this.scale
  }

  jarX(clientX: number) { return (clientX - this.x) / this.scale }
  onScreen(x: number, y: number) {
    return { x: this.x + x * this.scale, y: this.y - y * this.scale }
  }
}
