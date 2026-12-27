import { JAR, RADIUS, type Picture } from '../contract'

export function makePicture(canvas: HTMLCanvasElement): Picture {
  const ctx = canvas.getContext('2d')!
  let w = 1, h = 1, scale = 1
  return {
    resize(width, height, density) {
      w = width
      h = height
      scale = Math.min(w / 1.16, h / 2.1)
      canvas.width = w * density
      canvas.height = h * density
      ctx.setTransform(density, 0, 0, density, 0, 0)
    },
    jarX(x) { return (x - w / 2) / scale },
    onScreen(x, y) { return { x: w / 2 + x * scale, y: h / 2 + (.74 - y) * scale } },
    hear() {},
    draw(_, game) {
      ctx.fillStyle = '#100f14'
      ctx.fillRect(0, 0, w, h)
      ctx.save()
      ctx.translate(w / 2, h / 2 + .74 * scale)
      ctx.scale(scale, -scale)
      ctx.strokeStyle = '#baaea1'
      ctx.lineWidth = .008
      ctx.beginPath()
      ctx.roundRect(-.51, -.02, 1.02, JAR.rim + .02, .04)
      ctx.stroke()
      const j = game.jar.jellies
      for (let i = 0; i < j.end; i++) {
        if (!j.id[i]) continue
        ctx.fillStyle = `hsl(${340 + j.kind[i] * 77} 85% 65%)`
        ctx.beginPath()
        ctx.arc(j.x[i], j.y[i], RADIUS[j.kind[i]], 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    },
    dispose() {},
  }
}
