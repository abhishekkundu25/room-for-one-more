import { RADIUS, RING, type Jellies, type Picture } from '../contract'
import { Frame } from './frame'
import { Bodies } from './body'
import { makeStage } from './stage'

// Sweep the falling circle against the actual pile, stopping at first contact.
function landing(j: Jellies, hand: number, target: {set(x:number, y:number, radius:number): void}) {
  if (hand < 0) return target.set(0, 0, 0)
  const r = RADIUS[j.kind[hand]]
  let x = j.x[hand], y = 0, top = r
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

export function makePicture(canvas: HTMLCanvasElement): Picture {
  const frame = new Frame()
  const bodies = new Bodies()
  const stage = makeStage(canvas, bodies)
  const { aim, time, lean, eclipse } = stage.uniforms
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  let speed = 0
  return {
    resize(width, height, density) {
      frame.fit(width, height)
      stage.resize(width, height, density)
    },
    jarX(x) { return frame.jarX(x) },
    onScreen(x, y) { return frame.onScreen(x, y) },
    hear(event) {
      if (event.kind === 'land') speed = Math.max(-1.3, speed - event.force ** 2)
      if (event.kind === 'merge' && event.slot >= 0) bodies.born[event.slot] = 1
      if (event.kind === 'secret') eclipse.value.set(event.x, event.y, event.progress)
    },
    draw(dt, game, faces) {
      const j = game.jar.jellies
      frame.spill(j)
      bodies.update(j, faces, dt)
      landing(j, bodies.hand, aim.value)
      if (still.matches) {
        lean.value.set(0, 0)
        speed = 0
      } else {
        time.value += dt
        const x = bodies.hand < 0 ? 0 : j.x[bodies.hand]
        lean.value.x += (.069 * x - lean.value.x) * (1 - Math.exp(-dt * 8))
        const step = Math.min(dt, .04)
        speed = (speed - 410 * step * lean.value.y) * Math.exp(-step * 15)
        lean.value.y += speed * step
      }
      if (!game.state.drops && game.state.phase === 'ready') eclipse.value.z = 0
      stage.paint(frame)
    },
    dispose: stage.dispose,
  }
}
