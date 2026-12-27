import { readFileSync, readdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { build, preview } from 'vite'
import { chromium } from './silent.mjs'

const outDir = '.builds/20/game'
await build({ logLevel: 'warn', build: { outDir } })
const files = [
  'index.html',
  'jellies.webp',
  'icon-48.png',
  'manifest.webmanifest',
  'sw.js',
  ...readdirSync(outDir + '/assets').map((name) => 'assets/' + name),
]
console.log(
  'Gzip bytes',
  files.reduce((sum, file) => sum + gzipSync(readFileSync(outDir + '/' + file)).length, 0),
)
const server = await preview({ build: { outDir }, preview: { port: 5730, strictPort: true, host: '127.0.0.1' } })
let browser
try {
  browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })
  page.on('pageerror', (e) => {
    console.error(e)
    process.exitCode = 1
  })
  await page.goto('http://127.0.0.1:5730/')
  await page.locator('#wake').waitFor({ state: 'detached', timeout: 5000 })
  console.log(await page.evaluate(play))
  await page.waitForTimeout(450)
  await page.screenshot({ path: '.builds/20/end.png', scale: 'css' })
} finally {
  await browser?.close()
  await server.close()
}

async function play() {
  const canvas = document.querySelector('#jar'),
    end = document.querySelector('#end'),
    star = document.querySelector('#star')
  const gl = canvas.getContext('webgl2'),
    pixel = new Uint8Array(4)
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))
  await frame()
  gl.readPixels(canvas.width / 2, canvas.height - 180, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
  if (Math.max(...pixel.slice(0, 3)) < 60) throw Error('First frame missing hand ' + pixel)
  const first = performance.now()
  let last = await frame(),
    late = 0,
    frames = 0,
    worst = 0,
    attempts = 0,
    floats = 0,
    seed = 8,
    next = last
  while (end.hidden && last - first < 55000) {
    if (last >= next) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      canvas.dispatchEvent(
        new PointerEvent('pointermove', {
          pointerType: 'mouse',
          clientX: floats || last - first > 25000 ? 930 : 720 + 490 * (seed / 2 ** 32 - 0.5),
        }),
      )
      if (!star.hidden && !floats) {
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF' }))
        floats++
      } else window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }))
      attempts++
      next = last + 340
    }
    const now = await frame()
    if (now - last > 25) late++
    worst = Math.max(worst, now - last)
    last = now
    frames++
  }
  return { first, frames, late, worst, attempts, floats, over: !end.hidden, width: canvas.width }
}
