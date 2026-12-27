import { JAR, RADIUS, type Picture } from '../contract'

import { Frame } from './frame'

export function makePicture(canvas: HTMLCanvasElement): Picture {
  const ctx = canvas.getContext('2d')!
  const frame = new Frame()
  return {
    resize(width, height, density) {
      frame.fit(width, height)
      canvas.width = width * density
      canvas.height = height * density
      ctx.setTransform(density, 0, 0, density, 0, 0)
    },
    jarX(x) { return frame.jarX(x) },
    onScreen(x, y) { return frame.onScreen(x, y) },
    hear() {},
    draw(_, game) {
      ctx.fillStyle = '#100f14'
      ctx.fillRect(0, 0, frame.width, frame.height)
      ctx.save()
      ctx.translate(frame.x, frame.y)
      ctx.scale(frame.scale, -frame.scale)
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
