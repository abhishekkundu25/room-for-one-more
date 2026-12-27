import { build, preview } from 'vite'
import { chromium, webkit } from './silent.mjs'

const dir = '.builds/03'
const outDir = dir + '/build'
await build({logLevel:'warn', build:{outDir, rollupOptions:{input:'scripts/picture.html'}}})
const server = await preview({build:{outDir}, preview:{port:5730,strictPort:true,host:'127.0.0.1'}})
let browser
try {
  const engine = process.argv.includes('webkit') ? webkit : chromium
  browser = await engine.launch()
  const page = await browser.newPage({deviceScaleFactor:2,viewport:{width:390,height:844}})
  page.on('pageerror',e=>{ console.error(e); process.exitCode=1 })
  page.on('console',m=>{if(m.type()!=='debug')console.log(m.text())})
  await page.goto('http://127.0.0.1:5730/scripts/picture.html')
  await page.waitForFunction(()=>window.scene !== undefined,undefined,{timeout:5000})
  for(const name of ['hand','full']){
    await page.evaluate(name=>scene(name),name)
    await page.screenshot({path:dir+'/'+name+'.png'})
  }
} finally {
  await browser?.close()
  await server.close()
}
