import { RADIUS, type Picture } from '../contract'
import { Frame } from './frame'
import { Bodies } from './body'
import { makeStage } from './stage'

export function makePicture(canvas: HTMLCanvasElement): Picture {
  const frame = new Frame()
  const bodies = new Bodies()
  const stage = makeStage(canvas, bodies)
  const { aim, time } = stage.uniforms
  return {
    resize(width, height, density) {
      frame.fit(width, height)
      stage.resize(width, height, density)
    },
    jarX(x) { return frame.jarX(x) },
    onScreen(x, y) { return frame.onScreen(x, y) },
    hear() {},
    draw(dt, game, faces) {
      const j = game.jar.jellies
      bodies.update(j, faces)
      time.value += dt
      const hand = bodies.hand
      if (hand >= 0) aim.value.set(j.x[hand], 0, RADIUS[j.kind[hand]])
      else aim.value.set(0, 0, 0)
      stage.paint(frame)
    },
    dispose: stage.dispose,
  }
}
