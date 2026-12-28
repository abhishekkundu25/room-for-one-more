import { JAR, MOST, type Juice } from '../contract'
import { Bodies, dome, stride } from './body'
import { makeGpu, Vec, type Blend, type Shape, type Target } from './gl'
import { makeBeads, flight, water } from './beads'
import { Frame } from './frame'
import { makeJar } from '../jar'
import { makeJuice } from '../juice'
import { makeFaces } from '../faces'
import { INSIDE } from './kinds/inside'
import bodyVertex from './body.vert.glsl?raw'
import bodyFragment from './body.frag.glsl?raw'
import { makeFilm, current, mass, filmVertex } from './juice'
import filmFragment from './juice.frag.glsl?raw'
import night from './night.glsl?raw'
import glass from './glass.glsl?raw'

const shared = `
precision highp float;
precision highp int;
precision highp sampler2D;
uniform vec4 frame;
uniform vec2 lean;
uniform float time, pixel, rimY, air;
uniform bool still;
uniform vec3 aim, eclipse, impact, wave, radiance, burst;
uniform sampler2D lightMap, neighbours;
float handAlpha(){return 1.-smoothstep(0.,.64,air);}
vec2 lightUV(vec2 p){return (p-vec2(0.,.75))*.5+.5;}
`
const vertex = shared + `
in vec3 position;
uniform sampler2D rows;
vec4 readBody(int i){return texelFetch(rows,ivec2(i,gl_InstanceID),0);}
vec4 project(vec2 world,float z){return vec4((world-frame.xy)*frame.zw,-z,1.);}
`
const fragment = shared + 'layout(location=0) out vec4 outColor;\n'
const screen = `
out vec2 world;
void main(){
  world=frame.xy+position.xy/frame.zw;
  gl_Position=vec4(position.xy,0.,1.);
}`
// The front of the glass covers only what it can light.
const pane = `
uniform vec4 box;
out vec2 world;
void main(){
  world=mix(box.xy,box.zw,.5+.5*position.xy);
  gl_Position=project(world,0.);
}`

export function makeStage(canvas: HTMLCanvasElement, bodies: Bodies) {
  const vec = (x = 0, y = 0, z = 0, w = 0) => ({ value: new Vec(x, y, z, w) })
  const uniforms = {
    burst: vec(0, 0, 6), impact: vec(0, 1), wave: vec(0, 0, 1), radiance: vec(), reach: vec(), bands: { value: [new Vec(), new Vec()] },
    spark: vec(), meter: vec(), air: { value: 0 }, still: { value: false }, hasJuice: { value: false },
    frame: vec(), lean: vec(), beam: vec(), aim: vec(), box: vec(), album: vec(), gaze: { value: .22 },
    time: { value: 0 }, pixel: { value: 0 }, rimY: { value: JAR.rim as number }, eclipse: vec(),
  }
  const gpu = makeGpu(canvas, uniforms), { gl } = gpu
  const colour = [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE] as const
  const soft = { width: 384, height: 384, format: colour }
  const lights = gpu.target([gpu.texture({ name: 'lightMap', ...soft }), gpu.texture({ name: 'neighbours', ...soft })])
  const clouds = gpu.target([gpu.texture({ name: 'clouds', width: 1, height: 1, format: colour })])
  const rows = gpu.texture({
    name: 'rows', width: stride, height: MOST, format: [gl.RGBA32F, gl.RGBA, gl.FLOAT], data: bodies.data, near: true,
  })
  const plane: Shape = {
    attributes: [{ name: 'position', size: 3, data: new Float32Array([-1, 1, 0, 1, 1, 0, -1, -1, 0, 1, -1, 0]) }],
    index: new Uint16Array([0, 2, 1, 2, 3, 1]),
  }
  const film = makeFilm(plane, gpu)
  const under = gpu.target([gpu.texture({ name: 'under', width: 512, height: 870, format: colour })])
  const noise = new Uint8Array(256 * 256)
  let seed = 13
  for (let i = 0; i < noise.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    noise[i] = seed >>> 24
  }
  gpu.texture({ name: 'mist', width: 256, height: 256, format: [gl.R8, gl.RED, gl.UNSIGNED_BYTE], data: noise, repeat: true })
  const mesh = (shape: Shape, vs: string, fs: string, blend?: Blend, depth?: boolean) =>
    gpu.pass(shape, vertex + vs, fragment + fs, blend, depth)

  const drops = mesh(film.shape, current, mass, 'add')
  const liquid = mesh(plane, filmVertex, filmFragment, 'premultiplied')
  const halos = mesh(dome([96, 96]), '#define LIGHT\n' + bodyVertex, `
    layout(location=1) out vec4 silhouettes;
    in vec2 uv;
    flat in vec2 shift;
    flat in float held;
    flat in vec3 tint;
    void main(){
      float d=dot(uv,uv);
      outColor=vec4(tint*.57,.36)*exp(-dot(uv-shift,uv-shift)*.63);
      if(held>0.){
        float halo=length(uv)-1.;
        outColor.rgb+=held*(.57*exp(-130.*halo*halo)+.29*exp(-14.*halo*halo))*vec3(.74,.88,1.);
      }
      float edge=1.-smoothstep(.62,1.52,d);
      silhouettes=vec4(tint,1.)*edge;
    }`, 'add')
  const beads = makeBeads(plane)
  const wet = mesh(beads.shape, flight, water, 'premultiplied')
  // Only the broad clouds use a smaller buffer. Pinpoints of light stay sharp.
  const sky = mesh(plane, screen, '#define CLOUDS\n' + night)
  const back = mesh(plane, screen, night + glass)
  const front = mesh(plane, pane, '#define FRONT\n' + glass, 'premultiplied')
  // The edge needs the points, the middle does not. Slivers of a pixel cost more than what they show.
  const jelly = mesh(dome([24, 24, 24, 48, 48, 48, 96, 96, 96]), bodyVertex, INSIDE + bodyFragment, 'over', true)

  // The strength of the sky under which the soft light was drawn. A lost context loses the light.
  let lit = -1
  canvas.addEventListener('webglcontextrestored', () => { lit = -1 })

  // Left, low, right and high edge of what the front glass can light, in jar widths.
  function fitPane() {
    const { box, frame, wave, impact, eclipse, aim, beam, meter, spark, bands, air } = uniforms
    const { x, y, z, w } = frame.value
    // The great moments reach the edges of the screen.
    if (uniforms.burst.value.z < 1 || wave.value.z < 1 || impact.value.y < .9 || (eclipse.value.z > 0 && eclipse.value.z < 1)) {
      box.value.set(x - 1 / z, y - 1 / w, x + 1 / z, y + 1 / w)
      return
    }
    let left = -.6, right = .6, low = -.12, high = JAR.rim + .12
    const reach = (px: number, py: number, by: number) => {
      left = Math.min(left, px - by)
      right = Math.max(right, px + by)
      low = Math.min(low, py - by)
      high = Math.max(high, py + by)
    }
    if (aim.value.z) high = Math.max(high, beam.value.y + .05, aim.value.y + aim.value.z + .05)
    if (meter.value.y > 0) reach(spark.value.x, spark.value.y, .14)
    if (air.value > 0) for (const { x, y, z, w } of bands.value) {
      const by = .13 + .04 * Math.hypot(z - x, w - y)
      reach(x, y, by)
      reach(z, w, by)
    }
    box.value.set(left, low, right, high)
  }

  const passes = [back, jelly, front, halos, wet, drops, liquid, sky]

  return {
    uniforms, beads,
    async prepare(told: (share: number) => void) {
      let done = 0
      const advance = () => told(++done / (passes.length + 2))
      told(0)
      await Promise.all(passes.map(async pass => {
        await gpu.ready(pass)
        advance()
      }))

      // Exercise the real render targets, vertex arrays and blends, including the rare passes.
      const target = gpu.target([gpu.texture({ name: 'trial', width: 96, height: 160, format: colour })], true)
      const frame = new Frame()
      frame.fit(390, 844)
      const jar = makeJar(1), juice = makeJuice(1)
      jar.hold(10, 0)
      jar.drop()
      jar.step(.35, () => {})
      jar.ripen?.(0, 1)
      bodies.update(jar.jellies, makeFaces(), 0, -1, uniforms.aim.value, true)
      juice.hear({ kind: 'merge', slot: 0, of: 7, x: 0, y: .5 }, jar.jellies)
      uniforms.burst.value.set(0, .5, .12)
      uniforms.air.value = 1
      uniforms.wave.value.set(0, .5, .23)
      beads.splash(0, .5, 4, -.1)
      try {
        this.paint(frame, juice, target)
        const finished = gpu.finished()
        advance()
        await finished
      } finally {
        gpu.drop(target)
        uniforms.burst.value.z = 6
        uniforms.air.value = 0
        uniforms.wave.value.z = 1
        beads.clear()
      }
      advance()
    },
    resize(width: number, height: number, density: number) {
      gpu.resize(clouds, Math.ceil(width * density / 4), Math.ceil(height * density / 4))
      const w = Math.round(width * density), h = Math.round(height * density)
      if (canvas.width !== w) canvas.width = w
      if (canvas.height !== h) canvas.height = h
    },
    portrait(f: Frame, seconds: number) {
      const { album, time, lean, air, impact, wave, burst } = uniforms
      const t = time.value, x = lean.value.x, y = lean.value.y, sky = air.value
      const bang = impact.value.z, ring = wave.value.z, age = burst.value.z
      time.value = seconds
      lean.value.set(0, 0)
      air.value = impact.value.z = 0
      wave.value.z = 1
      burst.value.z = 6
      album.value.set(bodies.data[0], bodies.data[1], bodies.data[2])
      this.paint(f)
      album.value.z = 0
      time.value = t
      lean.value.set(x, y)
      air.value = sky
      impact.value.z = bang
      wave.value.z = ring
      burst.value.z = age
    },
    paint(f: Frame, juice?: Juice, target: Target | null = null) {
      uniforms.gaze.value = bodies.spilled ? .38 : .22 + .09 * uniforms.air.value
      uniforms.frame.value.set((f.width / 2 - f.x) / f.scale, (f.y - f.height / 2) / f.scale,
        2 * f.scale / f.width, 2 * f.scale / f.height)
      uniforms.pixel.value = f.width / (canvas.width * f.scale)
      fitPane()
      jelly.count = bodies.count
      halos.count = bodies.live
      const glow = bodies.glow || lit !== uniforms.air.value
      // Begin a new pass before sending anything, or the chip has to interrupt the last one and take it up again.
      gpu.into(glow ? lights : target)
      if (bodies.fresh) gpu.refill(rows, bodies.count)
      bodies.fresh = false
      if (glow) {
        gpu.draw(halos)
        lit = uniforms.air.value
      }
      uniforms.hasJuice.value = !!juice?.end
      if (juice?.end) {
        drops.count = film.update(juice)
        gpu.into(film.field)
        gpu.draw(drops)
      }
      if (uniforms.air.value > 0) {
        gpu.into(clouds, false)
        gpu.draw(sky)
      }
      gpu.into(target)
      gpu.draw(back)
      gpu.draw(jelly)
      if (uniforms.album.value.z > 0) return
      if (juice?.end) {
        // Only the deep sheets of the burst refract the faces through the glass.
        if (uniforms.burst.value.z >= 0 && uniforms.burst.value.z < 5.9) {
          const width = target?.width ?? canvas.width, height = target?.height ?? canvas.height
          const x = (f.x - .5 * f.scale) * width / f.width, y = (1 - f.y / f.height) * height
          gpu.copy(target, under, x, y, x + f.scale * width / f.width, y + 1.7 * f.scale * height / f.height)
        }
        gpu.draw(liquid)
      }
      gpu.draw(front)
      wet.count = beads.count
      if (beads.active(uniforms.time.value)) gpu.draw(wet)
    },
    dispose: gpu.dispose,
  }
}
