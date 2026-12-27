import type { Picture } from '../contract'
import { landing } from '../faces/landing'
import { Frame } from './frame'
import { Bodies } from './body'
import { makeStage } from './stage'

export function makePicture(canvas: HTMLCanvasElement): Picture {
  const frame = new Frame()
  const bodies = new Bodies()
  const stage = makeStage(canvas, bodies)
  const { aim, time, lean, eclipse, air } = stage.uniforms
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  let speed = 0,
    density = 1,
    late = 0,
    samples = 0

  function resize(width: number, height: number, ratio: number) {
    frame.fit(width, height)
    // Bound the buffer on big displays to the measured laptop workload.
    density = Math.min(ratio, Math.sqrt(5_200_000 / (width * height)))
    stage.resize(width, height, density)
    late = samples = 0
  }
  return {
    resize,
    jarX(x) {
      return frame.jarX(x)
    },
    onScreen(x, y) {
      return frame.onScreen(x, y)
    },
    hear(event) {
      if (event.kind === 'land') {
        speed = Math.max(-1.3, speed - event.force ** 2)
        if (event.force > .6) stage.beads.splash(event.x, event.y, Math.round(2 + 7.5 * (event.force - .6)), time.value)
      }
      if (event.kind === 'merge' && event.slot >= 0) {
        bodies.born[event.slot] = 1
        stage.beads.splash(event.x, event.y, 2 + Math.floor(event.of / 3), time.value)
      }
      if (event.kind === 'secret') eclipse.value.set(event.x, event.y, event.progress)
    },
    draw(dt, game, faces, juice) {
      const j = game.jar.jellies
      if (dt > 0.025) late++
      if (dt > 0 && ++samples === 90) {
        if (late >= 9 && density > 1) resize(frame.width, frame.height, Math.max(1, density * 0.75))
        late = samples = 0
      }
      const floating = (game.state.floats ?? 0) > 0
      const start = !game.state.drops && game.state.phase === 'ready'
      air.value = start ? 0 : Math.min(1, Math.max(0, air.value + dt * (floating ? 1.8 : -1.45)))
      stage.uniforms.still.value = still.matches
      frame.follow(j, dt, still.matches)
      bodies.update(j, faces, dt)
      landing(j, bodies.hand, aim.value)
      if (floating) aim.value.set(0, 0, 0)
      if (still.matches) {
        lean.value.set(0, 0)
        speed = 0
      } else {
        time.value += dt
        const x = bodies.hand < 0 ? 0 : j.x[bodies.hand]
        lean.value.x += (0.069 * x - lean.value.x) * (1 - Math.exp(-dt * 8))
        const step = Math.min(dt, 0.04)
        speed = (speed - 410 * step * lean.value.y) * Math.exp(-step * 15)
        lean.value.y += speed * step
      }
      if (start) eclipse.value.z = 0
      if (start || still.matches) stage.beads.clear()
      stage.paint(frame, juice)
    },
    dispose: stage.dispose,
  }
}
