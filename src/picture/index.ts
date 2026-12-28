import { RADIUS, RING, type Picture } from '../contract'
import { splashes } from '../juice'
import { LOOKS } from './kinds/looks'
import { Frame } from './frame'
import { Bodies } from './body'
import { makeStage } from './stage'
import { pace } from './pace'

export function makePicture(canvas: HTMLCanvasElement): Picture {
  const frame = new Frame()
  const album = new Frame()
  let albumTime = 0
  const bodies = new Bodies()
  const stage = makeStage(canvas, bodies)
  const { aim, time, lean, eclipse, air, meter, spark, impact, wave, radiance, burst } = stage.uniforms
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  const handheld = matchMedia('(pointer: coarse)')
  let poured = false,
    duration = 0,
    speed = 0,
    full = 1,
    held = 0,
    waited = 0,
    asleep = false
  const quality = pace()

  function resize(width: number, height: number, ratio: number) {
    frame.fit(width, height)
    // Bound the buffer on big displays to the measured laptop workload. In the hand nobody sees more than two pixels to a point.
    full = Math.min(ratio, handheld.matches ? 2 : ratio, Math.sqrt(5_200_000 / (width * height)))
    quality.rest()
    stage.resize(width, height, full * quality.share)
  }
  return {
    get calm() {
      return asleep
    },
    prepare: told => stage.prepare(told),
    resize,
    portrait(dt, j, faces, x, y, r) {
      if (r <= 0 || !j.id[0]) return
      bodies.update(j, faces, dt, -1, aim.value, true, true)
      const radius = RADIUS[j.kind[0]]
      album.width = frame.width
      album.height = frame.height
      album.scale = r / radius
      album.x = x - bodies.data[0] * album.scale
      album.y = y + bodies.data[1] * album.scale
      if (!still.matches) albumTime += dt
      stage.portrait(album, albumTime)
      asleep = bodies.quiet > .15
    },
    jarX(x) {
      return frame.jarX(x)
    },
    onScreen(x, y) {
      return frame.onScreen(x, y)
    },
    hear(event) {
      if (event.kind === 'brim') {
        bodies.brim = event.slot
        burst.value.z = -event.seconds
      }
      if (event.kind === 'burst') {
        bodies.brim = -1
        burst.value.set(event.x, event.y, 0)
      }
      if (event.kind === 'float') {
        duration = event.on ? event.seconds : 0
        if (!event.on) impact.value.y = 0
      }
      if (event.kind === 'juice' && event.level > 0) meter.value.y = 1
      if (event.kind === 'land') speed = Math.max(-1.3, speed - event.force ** 2)
      if (event.kind === 'merge') {
        spark.value.set(event.x, event.y)
        poured = splashes(event, duration > 0)
        if (poured) stage.beads.splash(event.x, event.y, 2 + Math.floor(event.of / 3), time.value)
      }
      if (event.kind === 'score' && !poured && splashes(event, duration > 0)) {
        stage.beads.splash(event.x, event.y, 2, time.value)
      }
      if (event.kind === 'merge' && event.slot >= 0) {
        bodies.born[event.slot] = 1
        if (poured && event.of >= 7) {
          wave.value.set(event.x, event.y, 0)
          radiance.value.set(...LOOKS[event.of + 1].tint)
        }
      }
      if (event.kind === 'secret') eclipse.value.set(event.x, event.y, event.progress)
    },
    draw(dt, game, faces, juice, hover = -1) {
      const j = game.jar.jellies
      // A calm jar is drawn less often on purpose. Change the sharpness only while the hand is still or empty.
      const at = bodies.hand < 0 ? -1 : j.x[bodies.hand]
      waited = at === held ? waited + dt : 0
      held = at
      const steady = !game.state.floats && !air.value && (at === -1 || waited > .1)
      if (dt && !asleep && quality.took(dt, steady, full)) stage.resize(frame.width, frame.height, full * quality.share)
      const left = game.state.floats ?? 0
      const floating = left > 0
      const start = !game.state.drops && game.state.phase === 'ready'
      air.value = start ? 0 : Math.min(1, Math.max(0, air.value + dt * (floating ? 1.8 : -1.45)))
      stage.uniforms.still.value = still.matches
      const level = game.state.juice ?? 0
      const fill = floating ? left / Math.max(left, duration) : level
      const instant = still.matches || floating || start || !level || level < meter.value.x
      meter.value.x += (fill - meter.value.x) * (instant ? 1 : 1 - Math.exp(-dt * 11))
      meter.value.y = still.matches || start || floating ? 0 : Math.max(0, meter.value.y - dt * 2.1)
      meter.value.z = floating && left < 1.5 ? (still.matches ? .6 : .5 + .5 * Math.cos(left * 4 * Math.PI)) : 0
      const calm = still.matches || start
      const pour = burst.value
      if (calm) {
        bodies.brim = -1
        pour.z = 6
      } else if (bodies.brim >= 0) {
        pour.set(j.x[bodies.brim], j.y[bodies.brim], Math.min(-.001, pour.z + dt))
      } else if (pour.z < 6) pour.z = Math.min(6, pour.z + dt * (game.state.pace ?? 1))
      // Pull the sky in, let the weight return, then answer at the foot of the jar.
      const age = impact.value.y
      if (!calm && age < .19 && age + dt >= .19) speed = -1.8
      impact.value.y = calm ? 1 : Math.min(1, age + dt)
      impact.value.x = calm ? 0 : floating ? Math.max(0, 1 - left / .19) : Math.max(0, 1 - impact.value.y * 5)
      impact.value.z = Math.exp(-(((impact.value.y - .23) / .122) ** 2))
      wave.value.z = calm ? 1 : Math.min(1, wave.value.z + dt * Math.max(.62, game.state.pace ?? 1))
      const { scale } = frame
      frame.follow(j, dt, still.matches, floating)
      bodies.update(j, faces, dt, floating ? hover : -1, aim.value, floating, false, time.value, pour.z)
      for (let i = 0; i < 2; i++) {
        const band = j.bands?.[i], line = stage.uniforms.bands.value[i]
        if (floating && band && band.slot >= 0 && j.id[band.slot]) {
          const s = band.slot
          line.set(j.x[s], j.y[s], band.x, band.y)
          // Start the thread at the stretched shoulder, even on a long pull.
          const dx = band.x - j.x[s], dy = band.y - j.y[s]
          let edge = 0
          for (let k = s * 2 * RING; k < (s + 1) * 2 * RING; k += 2)
            edge = Math.max(edge, (j.ring[k] - j.x[s]) * dx + (j.ring[k + 1] - j.y[s]) * dy)
          stage.uniforms.reach.value[i ? 'y' : 'x'] = Math.max(.01, edge / Math.max(.001, Math.hypot(dx, dy)))
        } else line.set(0, 0, 0, 0)
      }
      if (aim.value.z) stage.uniforms.beam.value.set(j.x[bodies.hand], j.y[bodies.hand] - aim.value.z)
      if (still.matches) {
        lean.value.set(0, 0)
        speed = 0
      } else {
        if (bodies.brim < 0) time.value += dt
        const x = bodies.hand < 0 ? 0 : j.x[bodies.hand]
        lean.value.x += (0.069 * x - lean.value.x) * (1 - Math.exp(-dt * 8))
        const step = Math.min(dt, 0.04)
        speed = (speed - 410 * step * lean.value.y) * Math.exp(-step * 15)
        lean.value.y += speed * step
      }
      if (start) {
        eclipse.value.z = duration = 0
        poured = false
      }
      if (start || still.matches) stage.beads.clear()
      stage.paint(frame, juice)
      const tilt = Math.abs(lean.value.y) + Math.abs(speed) * .1 + Math.abs(.069 * (bodies.hand < 0 ? 0 : j.x[bodies.hand]) - lean.value.x)
      asleep = bodies.quiet > .15 && pour.z >= 1 && !juice?.end && !air.value && !meter.value.y && impact.value.y === 1 && wave.value.z === 1
        && !(eclipse.value.z > 0 && eclipse.value.z < 1) && !stage.beads.active(time.value)
        && Math.abs(frame.scale - scale) < .1 && (still.matches || tilt < .002)
    },
    dispose: stage.dispose,
  }
}
