export async function ripening(measure = false) {
  const canvas = document.querySelector('canvas')
  const sheet = document.createElement('canvas')
  const desktop = innerWidth > innerHeight
  const w = desktop ? 450 : 290,
    h = desktop ? 282 : 420
  const breath = document.createElement('canvas'),
    pool = document.createElement('canvas')
  breath.width = 920
  breath.height = 460
  pool.width = 704
  pool.height = 1080
  const scale = () => 2 * (picture.onScreen(0, 0).y - picture.onScreen(0, 1).y)
  const gl = canvas.getContext('webgl2')
  sheet.width = w * 4
  sheet.height = h * 4
  const ctx = sheet.getContext('2d')
  const j = jar.jellies,
    juice = makeJuice(22),
    images = {}
  scene('largest')
  jar.ripen(0, 0.75)
  for (let i = 0; i < 36; i++) draw()
  const sent = uploads
  for (let i = 0; i < 12; i++) draw()
  if (uploads !== sent || !picture.calm) throw Error('A quiet band woke the jar')
  scene('hand')
  load([
    [10, -0.125, 0.414],
    [2, -0.376, 0.112],
    [0, -0.143, 0.068],
    [6, 0.28, 0.205],
    [1, 0.41, 0.49],
    [3, 0.175, 0.59],
    [5, -0.285, 0.87],
    [4, 0.319, 0.9],
    [0, 0.006, 0.82],
    [1, -0.075, 0.99],
    [2, 0.375, 1.15],
    [0, -0.42, 1.09],
  ])
  step(180, false)
  game.state.juice = 0.57
  const hear = (e) => {
    picture.hear(e)
    faces.hear(e)
    juice.hear(e, j)
  }
  const frame = (pause = false) => {
    if (!pause) jar.step(1 / 60, hear)
    faces.step(1 / 60, j, 0)
    juice.step(1 / 60, j, false)
    picture.draw(1 / 60, game, faces, juice)
  }
  let cell = 0
  function save(name) {
    const p = picture.onScreen(0, 0.65)
    const sw = desktop ? canvas.width : 1.12 * scale(),
      sh = desktop ? canvas.height : 1.62 * scale()
    ctx.drawImage(
      canvas,
      desktop ? 0 : p.x * 2 - sw / 2,
      desktop ? 0 : p.y * 2 - sh / 2,
      sw,
      sh,
      (cell % 4) * w,
      Math.floor(cell / 4) * h,
      w,
      h,
    )
    cell++
    if (!desktop) images[name] = canvas.toDataURL()
  }
  function smile(index) {
    const p = picture.onScreen(x, y)
    const r = 0.4 * scale()
    breath
      .getContext('2d')
      .drawImage(
        canvas,
        p.x * 2 - r,
        p.y * 2 - r,
        2 * r,
        2 * r,
        (index % 4) * 230,
        Math.floor(index / 4) * 230,
        230,
        230,
      )
  }
  for (let i = 0; i <= 12; i++) {
    jar.ripen(0, i / 12)
    hear({ kind: 'ripe', slot: 0, share: i / 12 })
    for (let n = 0; n < 12; n++) frame()
    if ([0, 6, 9, 12].includes(i)) save('drop' + i)
  }
  hear({ kind: 'brim', slot: 0, seconds: 0.25 })
  const x = j.x[0],
    y = j.y[0]
  const tick = () => new Promise(requestAnimationFrame)
  for (let n = 1; n <= 15; n++) {
    if (measure) await tick()
    frame(true)
    if (measure) continue
    if (n === 10) save('brim')
    if (n >= 10) smile(n - 10)
  }
  let last = measure ? await tick() : 0
  jar.burst(0)
  hear({ kind: 'burst', slot: 0, x, y, gain: 6000 })
  if (j.id[0] || juice.end !== 600 || !juice.front.some(Boolean)) throw Error('No burst')
  if (measure) {
    const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2')
    const queries = [],
      gaps = []
    for (let n = 0; n < 360; n++) {
      if (timer) {
        const query = gl.createQuery()
        queries.push(query)
        gl.beginQuery(timer.TIME_ELAPSED_EXT, query)
      }
      frame()
      if (timer) gl.endQuery(timer.TIME_ELAPSED_EXT)
      const now = await tick()
      gaps.push(now - last)
      last = now
    }
    await tick()
    const gpu = []
    for (const q of queries) {
      if (gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) gpu.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6)
      gl.deleteQuery(q)
    }
    if (timer && gl.getParameter(timer.GPU_DISJOINT_EXT)) throw Error('Timer interrupted')
    gpu.sort((a, b) => a - b)
    return {
      burstFrames: gaps.length,
      late: gaps.filter((g) => g > 25).length,
      worstGap: Math.max(...gaps),
      samples: gpu.length,
      median: gpu[gpu.length >> 1],
      p99: gpu[Math.floor(0.99 * gpu.length)],
      peak: gpu.at(-1),
      aboveSix: gpu.filter((t) => t > 6).length,
    }
  }
  for (let n = 1; n <= 360; n++) {
    frame()
    if (n <= 2) smile(n + 5)
    if ([1, 4, 9, 18, 28, 46, 86, 168, 225, 273, 360].includes(n)) save('burst' + n)
    if (n >= 195 && n <= 315 && n % 15 === 0) {
      const a = picture.onScreen(0, 0.15)
      const r = 0.55 * scale()
      pool
        .getContext('2d')
        .drawImage(canvas, a.x * 2 - r, a.y * 2 - 0.17 * r, 2 * r, 0.34 * r, 0, 120 * (n / 15 - 13), 704, 120)
    }
  }
  if (links !== 8) throw Error('New programs during burst')
  console.log('Burst', { x, y, left: juice.end, longest, textures })
  if (gl.getError() || juice.end) throw Error('Burst did not drain cleanly')
  if (!desktop) {
    images.smile = breath.toDataURL()
    images.meniscus = pool.toDataURL()
  }
  images[desktop ? 'desk' : 'ripe'] = sheet.toDataURL()
  return images
}
