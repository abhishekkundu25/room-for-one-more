// Each row shows the same character at rest, acting twice, and answering two pokes.
export function sheet(large) {
  const canvas = document.querySelector('canvas')
  const sheet = document.createElement('canvas')
  const ctx = sheet.getContext('2d')
  const scale = 390 / 1.16
  const w = large ? 288 : 244
  const heights = Array.from({ length: 13 }, (_, i) => large ? w : Math.ceil(scale * RADIUS[i > 10 ? 2 : i] * 2 + 22))
  sheet.width = w * 5
  sheet.height = heights.reduce((a, b) => a + b)
  const album = makeJar(4)
  const images = {}
  picture.resize(390, 844, 2)
  ctx.fillStyle = '#0d0908'
  ctx.fillRect(0, 0, sheet.width, sheet.height)
  let y = 0
  for (let i = 0; i < 13; i++) {
    const kind = i > 10 ? 2 : i, guest = i > 10 ? i - 10 : 0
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
  const pixels = ctx.getImageData(0, 0, sheet.width, sheet.height), a = pixels.data
  for (let i = 0; i < a.length; i += 4) a[i] = a[i + 1] = a[i + 2] = .213 * a[i] + .715 * a[i + 1] + .072 * a[i + 2]
  ctx.putImageData(pixels, 0, 0)
  images[name + '-grey'] = sheet.toDataURL()
  return images
}
