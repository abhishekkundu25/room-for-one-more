export function sequence(name) {
  const sheet = document.createElement('canvas'),
    canvas = document.querySelector('canvas')
  const pool = name === 'pool',
    cols = pool ? 2 : 4
  const ctx = sheet.getContext('2d'),
    w = pool ? 702 : 308,
    h = pool ? 150 : 500
  sheet.width = cols * w
  sheet.height = (12 / cols) * h
  const juice = makeJuice(34),
    j = jar.jellies
  const images = {}
  scene('full')
  const float = name === 'float' || name === 'bang'
  const great = name === 'great'
  if (!float) {
    const k = great || pool ? 7 : 3,
      r = RADIUS[k]
    load([
      [k, -r + 0.002, 0.62],
      [k, r - 0.002, 0.62],
      [2, -0.24, 0.1],
      [4, 0.12, 0.15],
      [0, -0.42, 0.21],
      [1, 0.38, 0.36],
    ])
    if (name === 'splash') j.guest[0] = 2
  } else {
    j.guest[j.kind.findIndex((k, i) => k === 2 && j.id[i] && j.place[i] === 2)] = 2
    jar.float(true)
    game.state.floats = 7
    hear({ kind: 'float', on: true, seconds: 7, merges: 0 })
  }
  game.state.juice = float ? 0 : 0.4
  if (!float) picture.draw(0.4, game, faces, juice)
  const times =
    name === 'pool'
      ? [60, 99, 160, 260, 370, 450, 540, 640, 760, 880, 990, 1160]
      : name === 'bang'
        ? [405, 410, 415, 419, 423, 426, 430, 434, 439, 445, 454, 468]
        : float
          ? [6, 18, 48, 90, 130, 160, 192, 280, 347, 415, 437, 486]
          : [1, 6, 12, 18, 24, 28, 33, 40, 48, 59, 86, 165]
  function hear(e) {
    juice.hear(e, j)
    picture.hear(e)
    faces.hear(e)
    if (e.kind === 'merge' && !float) {
      game.state.juice += 0.12
      hear({ kind: 'juice', level: game.state.juice })
    }
  }
  let frame = 0
  for (const [i, end] of times.entries()) {
    while (frame < end) {
      frame++
      if (float) {
        if (frame === 124) jar.grab(j.x[0], j.y[0])
        if (frame === 127) jar.drag(0.34, 0.94)
        if (frame === 135) jar.letGo()
        game.state.floats = Math.max(0, 7 - frame / 60)
        if (frame === 420) {
          jar.float(false)
          hear({ kind: 'float', on: false, seconds: 0, merges: 0 })
        }
      }
      jar.step(1 / 60, hear)
      juice.step(1 / 60, j, game.state.floats > 0)
      faces.step(1 / 60, j, 0)
      if (!pool || frame === end)
        picture.draw(
          pool ? (end - (times[i - 1] ?? 0)) / 60 : 1 / 60,
          game,
          faces,
          juice,
          float && frame > 37 && frame < 100 ? 0 : -1,
        )
    }
    const a = picture.onScreen(0, pool ? 0.05 : 0.79)
    const sw = pool ? w : 730,
      sh = pool ? h : 1186
    ctx.drawImage(
      canvas,
      a.x * 2 - sw * 0.5,
      a.y * 2 - sh * 0.5,
      sw,
      sh,
      (i % cols) * w,
      Math.floor(i / cols) * h,
      w,
      h,
    )
    if (i === 2 || i === 4 || i === 6 || i === 10) images[name + end] = canvas.toDataURL()
  }
  if (name === 'ordinary' && juice.end) throw Error('Ordinary pair sprayed juice')
  if ((great || name === 'splash') && !juice.end) throw Error('Missing rare splash')
  images[name] = sheet.toDataURL()
  return images
}
