// Each row shows the same character at rest, acting twice, and answering two pokes.
export function sheet(large) {
  const canvas = document.querySelector('canvas')
  const sheet = document.createElement('canvas')
  const ctx = sheet.getContext('2d')
  const scale = 390 / 1.16
  const w = large ? 288 : 244
  const heights = Array.from({ length: 13 }, (_, i) => (large ? w : Math.ceil(scale * RADIUS[i > 10 ? 2 : i] * 2 + 22)))
  sheet.width = w * 5
  sheet.height = heights.reduce((a, b) => a + b)
  const album = makeJar(4)
  const images = {}
  picture.resize(390, 844, 2)
  ctx.fillStyle = '#0d0908'
  ctx.fillRect(0, 0, sheet.width, sheet.height)
  let y = 0
  for (let i = 0; i < 13; i++) {
    const kind = i > 10 ? 2 : i,
      guest = i > 10 ? i - 10 : 0
    album.clear()
    album.hold(kind, 0, guest)
    const r = large ? 123 : scale * RADIUS[kind]
    const h = heights[i]
    for (const [n, t] of [4, 0.91, 1.58, 0.24, 0.74].entries()) {
      portrait(faces.now[0], kind, guest, n < 3 ? t : 4, n < 3 ? Infinity : t)
      picture.portrait(0.02, album.jellies, faces, 195, 422, r)
      ctx.drawImage(canvas, 390 - w, 844 - h, 2 * w, 2 * h, n * w, y, w, h)
    }
    y += h
  }
  const name = large ? 'album' : 'phone'
  images[name] = sheet.toDataURL()
  const pixels = ctx.getImageData(0, 0, sheet.width, sheet.height),
    a = pixels.data
  for (let i = 0; i < a.length; i += 4) a[i] = a[i + 1] = a[i + 2] = 0.213 * a[i] + 0.715 * a[i + 1] + 0.072 * a[i + 2]
  ctx.putImageData(pixels, 0, 0)
  images[name + '-grey'] = sheet.toDataURL()
  return images
}

// Find a crowded moment with a face in the path of the meter. Freeze only the
// jar, so that several different expressions can be tried on the same skin.
export function crowd() {
  const run = makeGame(makeJar, { get: () => null, set() {} }, () => new Date(2026, 11, 27))
  const j = run.jar.jellies
  let seed = 7,
    best = Infinity,
    saved,
    slot
  run.start('today')
  for (let i = 0; i < 95 && run.state.phase !== 'over'; i++) {
    seed = (seed * 16807) % 2147483647
    run.aim((seed / 2147483647 - 0.5) * 0.86)
    run.drop()
    for (let n = 0; n < 42; n++) {
      run.step(1 / 60, () => {})
      if (j.end < 16) continue
      for (let k = 0; k < j.end; k++) {
        if (!j.id[k] || j.place[k] !== 2 || j.mate[k] >= 0) continue
        const lip = JAR.rim - 0.033 * Math.sqrt(1 - (j.x[k] / 0.534) ** 2)
        const d = Math.abs(j.y[k] - 0.2 * RADIUS[j.kind[k]] - lip)
        if (d < best) {
          best = d
          saved = run.jar.save()
          slot = k
        }
      }
    }
  }
  if (best > 0.01) throw Error('Need a mouth crossing the meter')
  scene('hand')
  jar.load(saved)
  const pile = jar.jellies,
    images = {}
  const canvas = document.querySelector('canvas')
  game.state.juice = pile.x[slot] + 0.5
  for (const [index, t] of [0.12, 0.24, 0.39, 0.72].entries()) {
    for (let i = 0; i < pile.end; i++) {
      if (!pile.id[i]) continue
      const face = faces.now[i]
      portrait(face, pile.kind[i], pile.guest[i], 4, t)
      if (i === slot) Object.assign(face, { open: 1, mouth: 1, smile: 1, gape: 0.22, lookX: 0, lookY: 0 })
    }
    draw(index ? 0 : 0.9)
    images['crowd' + index] = canvas.toDataURL()
  }
  const gl = canvas.getContext('webgl2')
  const at = picture.onScreen(pile.x[slot], pile.y[slot] - 0.2 * RADIUS[pile.kind[slot]])
  const pixels = () => {
    const rgb = new Uint8Array(32 * 16 * 4)
    gl.readPixels(
      Math.round(at.x * 2) - 16,
      canvas.height - Math.round(at.y * 2) - 8,
      32,
      16,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      rgb,
    )
    return rgb
  }
  const bright = pixels()
  game.state.juice = 0
  draw(0)
  const dark = pixels()
  let ink = 0,
    strongest = 0
  for (let i = 0; i < dark.length; i += 4) {
    if (Math.max(dark[i], dark[i + 1], dark[i + 2]) > 50) continue
    ink++
    strongest = Math.max(strongest, bright[i], bright[i + 1], bright[i + 2])
  }
  if (ink < 6 || strongest > 90) throw Error('Meter washed out the mouth ' + [ink, strongest])
  console.log('Mouth pixels under meter', ink, strongest)
  console.log('Crowd', pile.id.filter(Boolean).length, 'press', Math.max(...pile.press), 'rim offset', best)
  return images
}
