import { writeFile } from 'node:fs/promises'
import { build, preview } from 'vite'
import { crowd, sheet as expressions } from './picture-faces.mjs'
import { sequence } from './picture-peak.mjs'
import { ripening } from './picture-ripe.mjs'
import { chromium, webkit } from './silent.mjs'

const dir = process.argv.includes('ripe') ? '.builds/ripe' : '.builds/20'
const outDir = dir + '/build'
await build({ logLevel: 'warn', build: { outDir, rollupOptions: { input: 'scripts/picture.html' } } })
const server = await preview({ build: { outDir }, preview: { port: 5730, strictPort: true, host: '127.0.0.1' } })
let browser
try {
  const engine = process.argv.includes('webkit') ? webkit : chromium
  browser = await engine.launch()
  const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: 390, height: 844 } })
  page.on('pageerror', (e) => {
    console.error(e)
    process.exitCode = 1
  })
  page.on('console', (m) => {
    if (m.type() === 'error') process.exitCode = 1
    if (m.type() !== 'debug') console.log(m.text())
  })
  await page.addInitScript((serial) => {
    window.still = matchMedia('(prefers-reduced-motion: reduce)')
    const gl = WebGL2RenderingContext.prototype
    if (serial) {
      const get = gl.getExtension
      gl.getExtension = function (name) {
        return name === 'KHR_parallel_shader_compile' ? null : get.call(this, name)
      }
    }
    const source = gl.shaderSource
    window.longest = window.textures = 0
    window.links = window.draws = window.uploads = 0
    const send = gl.texSubImage2D
    gl.texSubImage2D = function (...args) {
      uploads++
      send.apply(this, args)
    }
    for (const key of ['drawElements', 'drawElementsInstanced']) {
      const draw = gl[key]
      gl[key] = function (...args) {
        draws++
        draw.apply(this, args)
      }
    }
    const linked = gl.linkProgram
    gl.linkProgram = function (program) {
      links++
      linked.call(this, program)
    }
    const used = new WeakSet()
    const use = gl.useProgram
    gl.useProgram = function (program) {
      use.call(this, program)
      if (!program || used.has(program)) return
      used.add(program)
      const count = this.getProgramParameter(program, this.ACTIVE_UNIFORMS)
      let n = 0
      for (let i = 0; i < count; i++) {
        const uniform = this.getActiveUniform(program, i)
        if (uniform.type === this.SAMPLER_2D) n += uniform.size
      }
      textures = Math.max(textures, n)
    }
    gl.shaderSource = function (shader, text) {
      longest = Math.max(longest, text.length)
      source.call(this, shader, text)
    }
  }, process.argv.includes('serial'))
  await page.goto('http://127.0.0.1:5730/scripts/picture.html')
  await page.waitForFunction(() => window.scene !== undefined, undefined, { timeout: 5000 })
  console.log(
    await page.evaluate(async () => {
      const canvas = document.querySelector('canvas')
      const gl = canvas.getContext('webgl2')
      const parallel = !!gl.getExtension('KHR_parallel_shader_compile')
      const before = canvas.toDataURL()
      const start = performance.now(),
        progress = []
      await picture.prepare((n) => progress.push(n))
      if (progress[0] !== 0 || progress.at(-1) !== 1 || progress.some((n, i) => i && n <= progress[i - 1]))
        throw Error('Invalid preparation progress ' + progress)
      if (canvas.toDataURL() !== before || draws !== links || links !== 8 || gl.getError())
        throw Error('Expected eight draws offscreen, got ' + draws + ' for ' + links + ' programs')
      return { parallel, progress, prepared: performance.now() - start }
    }),
  )
  if (process.argv.includes('ripe')) {
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 })
      for (const [key, url] of Object.entries(await page.evaluate(ripening)))
        await writeFile(dir + '/' + key + '.png', Buffer.from(url.split(',')[1], 'base64'))
    }
    await page.setViewportSize({ width: 390, height: 844 })
  }
  if (process.argv.includes('faces')) {
    for (const [key, url] of Object.entries(await page.evaluate(crowd)))
      await writeFile(dir + '/' + key + '.png', Buffer.from(url.split(',')[1], 'base64'))
    for (const large of [false, true]) {
      const images = await page.evaluate(expressions, large)
      for (const [key, url] of Object.entries(images))
        await writeFile(dir + '/' + key + '.png', Buffer.from(url.split(',')[1], 'base64'))
    }
  }
  await page.evaluate(() => pile())
  await page.screenshot({ path: dir + '/high.png' })
  await page.evaluate(() => showPile(1))
  await page.screenshot({ path: dir + '/low.png' })
  for (const name of ['hand', 'full', 'largest']) {
    await page.evaluate((name) => scene(name), name)
    await page.screenshot({ path: dir + '/' + name + '.png' })
  }
  if (process.argv.includes('check')) {
    await page.evaluate(() => {
      scene('full')
      const canvas = document.querySelector('canvas')
      const paused = canvas.toDataURL()
      const album = makeJar(1)
      album.hold(1, 0)
      picture.portrait(0.1, album.jellies, faces, 163, 355, 124)
      const gl = canvas.getContext('webgl2'),
        pixel = new Uint8Array(4)
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
      if (pixel.join() !== '13,9,8,255') throw Error('Unexpected album backdrop ' + pixel)
      draw(0)
      if (canvas.toDataURL() !== paused) throw Error('Album altered the paused game')
      picture.portrait(0.1, album.jellies, faces, 163, 355, 124)
    })
    await page.screenshot({ path: dir + '/portrait.png', scale: 'css' })
    for (const name of ['aim-left', 'aim-right', 'gold', 'spray']) {
      await page.evaluate(guide, name)
      await page.screenshot({ path: dir + '/' + name + '.png', scale: 'css' })
    }
    for (const [width, height] of [
      [320, 568],
      [568, 320],
      [390, 844],
      [844, 390],
      [1440, 900],
      [1920, 800],
    ]) {
      await page.setViewportSize({ width, height })
      await page.evaluate(() => {
        scene('hand')
        jar.hold(RADIUS.length - 1, 0)
        draw()
        checkRings()
        scene('full')
        jar.hold(4, 0.5 - RADIUS[4])
        draw()
        checkRings()
        if (longest > 20000 || textures > 12) throw Error('Shader exceeds limits')
        for (const x of [-0.5, 0.03, 0.5]) {
          if (Math.abs(picture.jarX(picture.onScreen(x, 0.345).x) - x) > 1e-6) throw Error('Aim drift')
        }
        const high = picture.onScreen(0, JAR.rim + 0.17 + RADIUS[4])
        const low = picture.onScreen(0.54, -0.08)
        if (
          high.y < (innerWidth < innerHeight ? 100 : 0) ||
          low.x > innerWidth ||
          low.y > innerHeight - (innerWidth < innerHeight ? 60 : 0)
        )
          throw Error('Frame')
      })
      await page.screenshot({ path: dir + '/' + width + '.png', scale: 'css' })
      await page.evaluate(() => {
        jar.float(true)
        game.state.floats = 6
        picture.hear({ kind: 'float', on: true, seconds: 7, merges: 0 })
        step(58)
        draw(0.6)
        checkRings()
        if (picture.onScreen(0, 1.64).y < 0 || picture.onScreen(0.54, -0.08).y > innerHeight) throw Error('Float frame')
      })
      await page.screenshot({ path: dir + '/sky-' + width + '.png', scale: 'css' })
      await page.evaluate(() => {
        draw()
        const fixed = picture.onScreen(0.5, JAR.rim)
        const j = jar.jellies
        if (jar.grab(j.x[0], j.y[0]) < 0) throw Error('Float frame check needs a throw')
        jar.drag(0.18, 1.58)
        for (let i = 0; i < 15; i++) {
          if (i === 3) jar.letGo()
          step(4)
          draw(4 / 60)
          checkRings()
          const moved = picture.onScreen(0.5, JAR.rim)
          if (moved.x !== fixed.x || moved.y !== fixed.y) throw Error('Float moved the camera during a throw')
        }
      })
    }
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.waitForFunction(() => still.matches, undefined, { timeout: 2500 })
    await page.evaluate(() => {
      scene('hand')
      const canvas = document.querySelector('canvas')
      const before = canvas.toDataURL()
      picture.hear({ kind: 'land', slot: 0, x: 0, y: 0.2, force: 1 })
      draw(0.1)
      if (canvas.toDataURL() !== before) throw Error('Motion in still scene')
    })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.waitForFunction(() => !still.matches, undefined, { timeout: 2500 })
    if (await page.evaluate(() => links !== 8)) throw Error('Compiled another program during play')
    console.log(await page.evaluate(restore))
    await page.evaluate(() => {
      const canvas = document.querySelector('canvas')
      const width = canvas.width
      // A calm jar is drawn less often on purpose, so keep something moving. The hand has to be still.
      for (let i = 0; i < 90; i++) {
        jar.jellies.ring[0] += i % 2 ? 0.01 : -0.01
        draw(1 / 30)
      }
      if (canvas.width >= width) throw Error('Slow frames did not lower resolution')
      scene('full')
    })
  }
  if (process.argv.includes('motion')) {
    for (const name of ['melt', 'small', 'out', 'secret', 'land']) {
      const url = await page.evaluate(sheet, name)
      await writeFile(dir + '/' + name + '.png', Buffer.from(url.split(',')[1], 'base64'))
    }
  }
  if (process.argv.includes('peak')) {
    for (const name of ['ordinary', 'splash', 'float', 'great', 'bang', 'pool']) {
      const images = await page.evaluate(sequence, name)
      for (const [key, url] of Object.entries(images))
        await writeFile(dir + '/' + key + '.png', Buffer.from(url.split(',')[1], 'base64'))
    }
  }
  if (process.argv.includes('bench')) {
    await page.setViewportSize({ width: 1440, height: 900 })
    // The slow frame check can leave the page one density step down.
    await page.reload()
    await page.evaluate(() => picture.prepare(() => {}))
    console.log(await page.evaluate(bench, false))
    if (process.argv.includes('ripe')) {
      console.log(await page.evaluate(bench, true))
      console.log(await page.evaluate(ripening, true))
    }
  }
} finally {
  await browser?.close()
  await server.close()
}

function sheet(name) {
  const sheet = document.createElement('canvas'),
    src = document.querySelector('canvas')
  const out = name === 'out',
    secret = name === 'secret',
    melt = name === 'melt'
  const w = out ? 195 : 260,
    h = out ? 422 : 160
  sheet.width = 4 * w
  sheet.height = 4 * h
  const ctx = sheet.getContext('2d')
  const r = RADIUS[4]
  scene('full')
  if (out)
    load([
      [1, -0.21, 0.082],
      [4, 0.54, JAR.rim + r],
    ])
  if (secret) jar.pull(0, 0.55, 1, 2)
  if (melt) {
    load([
      [4, -r + 0.001, r],
      [4, r - 0.001, r],
    ])
    step(5)
  }
  if (name === 'small') {
    const a = RADIUS[0],
      b = RADIUS[4]
    load([
      [0, -a + 0.001, a],
      [0, a - 0.001, a],
      [4, -b - 2 * a, b],
      [3, 2 * a + RADIUS[3], RADIUS[3]],
      [2, 0, 2 * a + RADIUS[2]],
    ])
    step(5)
  }
  if (name === 'land') {
    jar.clear()
    jar.hold(4, 0)
    jar.drop()
    step(33)
  }
  for (let i = 0; i < 16; i++) {
    if (secret) picture.hear({ kind: 'secret', x: 0, y: 0.55, progress: (i + 1) / 16 })
    const frames = out ? 10 : secret ? 3 : 1
    for (let k = 0; k < frames; k++) {
      step(1)
      draw()
    }
    const p = picture.onScreen(0, secret ? 0.55 : name === 'small' ? 0.087 : r)
    if (out) {
      const j = jar.jellies
      const at = picture.onScreen(j.x[0], j.y[0])
      const floor = picture.onScreen(0, 0).y
      const scale = floor - picture.onScreen(0, 1).y
      if (Math.abs(picture.jarX(at.x) - j.x[0]) > 1e-6 || Math.abs((floor - at.y) / scale - j.y[0]) > 1e-6)
        throw Error('Press drift during spill')
      ctx.drawImage(src, (i % 4) * w, Math.floor(i / 4) * h, w, h)
    } else if (name === 'small')
      ctx.drawImage(src, 2 * p.x - w / 2, 2 * p.y - h / 2, w, h, (i % 4) * w, Math.floor(i / 4) * h, w, h)
    else ctx.drawImage(src, 2 * p.x - w, 2 * p.y - h, 2 * w, 2 * h, (i % 4) * w, Math.floor(i / 4) * h, w, h)
  }
  return sheet.toDataURL()
}

async function bench(burst) {
  const canvas = document.querySelector('canvas'),
    gl = canvas.getContext('webgl2')
  const pixel = new Uint8Array(4)
  const finish = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
  const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2')
  const times = [],
    gpu = []
  scene('full')
  const juice = makeJuice(81)
  const splash = { kind: 'burst', slot: 0, x: 0, y: 0.4, gain: 6000 }
  if (burst) {
    load([[10, 0, 0.4]])
    juice.hear(splash, jar.jellies)
    for (let i = 0; i < 18; i++) juice.step(1 / 60, jar.jellies, false)
  }
  load(Array.from({ length: 60 }, (_, i) => [i % 3, ((i % 8) - 3.5) * 0.12, 0.08 + Math.floor(i / 8) * 0.15]))
  if (!burst)
    for (let i = 0; i < 24; i++) {
      juice.hear(
        { kind: 'merge', x: ((i % 5) - 2) * 0.162, y: 0.1 + Math.floor(i / 5) * 0.22, of: 7 + (i % 3), slot: 0 },
        jar.jellies,
      )
    }
  if (juice.end !== 600) throw Error('Peak load needs 600 drops')
  if (!burst) {
    game.state.floats = 6
    jar.float(true)
    jar.grab(-0.42, 0.08)
    jar.drag(-0.14, 0.44)
    jar.grab(0.42, 0.08, 1)
    jar.drag(0.28, 0.7, 1)
    if (jar.jellies.bands.some((b) => b.slot < 0)) throw Error('Peak load needs both grips')
  } else picture.hear(splash)
  for (let i = 0; i < 60; i++) portrait(faces.now[i], i % 3, 0, 0.91)
  const render = () => picture.draw(1 / 60, game, faces, juice)
  for (let i = 0; i < 36; i++) render()
  finish()
  for (let batch = 0; batch < 11; batch++) {
    await new Promise((resolve) => requestAnimationFrame(resolve))
    picture.hear(burst ? splash : { kind: 'merge', of: 7, slot: 0, x: 0, y: 0.4 })
    const query = timer && gl.createQuery()
    if (query) gl.beginQuery(timer.TIME_ELAPSED_EXT, query)
    const start = performance.now()
    for (let frame = 0; frame < 16; frame++) render()
    if (query) gl.endQuery(timer.TIME_ELAPSED_EXT)
    finish()
    times.push(+((performance.now() - start) / 16).toFixed(2))
    if (query) {
      await new Promise((resolve) => requestAnimationFrame(resolve))
      if (gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE) && !gl.getParameter(timer.GPU_DISJOINT_EXT)) {
        gpu.push(+(gl.getQueryParameter(query, gl.QUERY_RESULT) / 16e6).toFixed(3))
      }
      gl.deleteQuery(query)
    }
  }
  if (longest > 20000 || textures > 12 || gl.getError() !== 0) throw Error('Peak rendering failure')
  gpu.sort((a, b) => a - b)
  times.sort((a, b) => a - b)
  if (canvas.width !== 2880 || canvas.height !== 1800) throw Error('Wrong benchmark density')
  return { scene: burst ? 'burst' : 'float', size: [canvas.width, canvas.height], longest, textures, gpu, times }
}

async function restore() {
  scene('full')
  const canvas = document.querySelector('canvas')
  const gl = canvas.getContext('webgl2')
  const ext = gl.getExtension('WEBGL_lose_context')
  if (!ext) return 'No WEBGL_lose_context'
  draw(0)
  const before = canvas.toDataURL()
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(Error('Context stayed lost')), 3500)
    canvas.addEventListener('webglcontextlost', () => setTimeout(() => ext.restoreContext(), 100), { once: true })
    canvas.addEventListener(
      'webglcontextrestored',
      () => {
        clearTimeout(timeout)
        resolve()
      },
      { once: true },
    )
    ext.loseContext()
    // A picture asked for while there is no context is skipped.
    draw(0)
  })
  draw(0)
  if (canvas.toDataURL() !== before) throw Error('Another picture after restore')
  const buf = new Uint8Array(4)
  const p = picture.onScreen(0.04, JAR.rim + 0.17)
  gl.readPixels(Math.round(p.x * 2), canvas.height - Math.round(p.y * 2), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, buf)
  if (gl.getError() !== 0 || buf[0] < 100) throw Error('Hand missing after restore ' + buf)
  const dry = buf.slice()
  const juice = makeJuice(23)
  juice.hear({ kind: 'merge', of: 7, x: 0, y: 0.24, slot: 0 }, jar.jellies)
  picture.draw(0, game, faces, juice)
  gl.readPixels(Math.round(p.x * 2), canvas.height - Math.round(p.y * 2), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, buf)
  if (!juice.end || dry.some((c, i) => Math.abs(c - buf[i]) > 2))
    throw Error('Juice obscures dry hand after restore ' + dry + ' vs ' + buf)
  return 'Hand stays clear above a splash after context restore'
}

function guide(name) {
  scene('hand')
  if (name === 'spray') {
    game.state.floats = 7
    const juice = makeJuice(81)
    const j = jar.jellies
    jar.float(true)
    juice.hear({ kind: 'merge', of: 7, x: 0, y: 1.41, slot: 0 }, j)
    for (let i = 0; i < juice.end; i++) {
      juice.x[i] = i % 2 ? 0.493 : -0.493
      juice.y[i] = 1.31 + (i % 28) * 0.011
    }
    picture.draw(0.7, game, faces)
    const canvas = document.querySelector('canvas')
    const dry = canvas.toDataURL()
    picture.draw(0, game, faces, juice)
    if (!juice.end || canvas.toDataURL() !== dry) throw Error('Spray stuck to an invisible wall above the rim')
    for (let i = 0; i < juice.end; i++) juice.x[i] *= (i % 28) / 28 + 0.08
    picture.draw(0, game, faces, juice)
    return
  }
  if (name === 'gold') {
    const rows = []
    for (let k = 0; k < 5; k++) rows.push([k, -0.19, 0.15 + 0.26 * k], [k, 0.19, 0.15 + 0.26 * k])
    load(rows)
    for (let k = 0; k < 5; k++) jar.jellies.guest[2 * k + 1] = 2
    jar.hold(2, 0, 2)
  } else {
    load([
      [6, -0.205, 0.29],
      [5, 0.185, 0.29],
    ])
    const left = name === 'aim-left'
    const hand = jar.hold(0, left ? -0.016 : 0.014, 1)
    const slot = landing(jar.jellies, hand, {
      set(x, y, radius) {
        if (Math.sign(x) !== (left ? -1 : 1) || y < 0.35 || radius !== RADIUS[0])
          throw Error('Landing mark missed the near shoulder')
      },
    })
    if (slot !== (left ? 0 : 1)) throw Error('Wrong jelly lit in a gap')
  }
  faces.step(1 / 60, jar.jellies, 0)
  draw()
}
