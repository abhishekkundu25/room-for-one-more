import {
  AdditiveBlending, BufferGeometry, Camera, DataTexture, GLSL3, LinearFilter, Mesh, RedFormat, RepeatWrapping,
  PlaneGeometry, RawShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderer, WebGLRenderTarget,
} from 'three'
import { JAR, type Juice } from '../contract'
import { Bodies, dome } from './body'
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
uniform vec3 aim, eclipse, impact, wave, radiance;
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
  const gpu = new WebGLRenderer({canvas, alpha: false, antialias: false})
  gpu.autoClear = false
  const camera = new Camera()
  const lights = new WebGLRenderTarget(384, 384, {depthBuffer: false, count: 2})
  const clouds = new WebGLRenderTarget(1, 1, {depthBuffer: false})
  const plane = new PlaneGeometry(2, 2)
  const film = makeFilm(plane, gpu.extensions.has('EXT_color_buffer_float') || gpu.extensions.has('EXT_color_buffer_half_float'))
  const noise = new Uint8Array(256 * 256)
  let seed = 13
  for (let i = 0; i < noise.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    noise[i] = seed >>> 24
  }
  const mist = new DataTexture(noise, 256, 256, RedFormat)
  mist.magFilter = mist.minFilter = LinearFilter
  mist.wrapS = mist.wrapT = RepeatWrapping
  mist.needsUpdate = true
  const uniforms = {
    impact: {value: new Vector3(0,1,0)}, wave: {value: new Vector3(0,0,1)}, radiance: {value: new Vector3()},
    reach: {value: new Vector2()}, bands: {value: [new Vector4(0,0,0,0), new Vector4(0,0,0,0)]},
    clouds: {value: clouds.texture},
    spark: {value: new Vector2()}, meter: {value: new Vector3()}, mist: {value: mist}, air: {value: 0}, still: {value: false},
    juiceMap: {value: film.field.texture}, hasJuice: {value: false},
    rows: {value: bodies.texture}, lightMap: {value: lights.texture}, neighbours: {value: lights.textures[1]},
    frame: {value: new Vector4()}, lean: {value: new Vector2()}, beam: {value: new Vector2()}, aim: {value: new Vector3()},
    box: {value: new Vector4()}, album: {value: new Vector3()}, gaze: {value: .22}, time: {value: 0}, pixel: {value: 0}, rimY: {value: JAR.rim}, eclipse: {value: new Vector3()},
  }
  function mesh<G extends BufferGeometry>(geometry: G, vs: string, fs: string) {
    const material = new RawShaderMaterial({
      glslVersion: GLSL3, vertexShader: vertex + vs, fragmentShader: fragment + fs,
      uniforms, depthTest: false, depthWrite: false,
    })
    const mesh = new Mesh(geometry, material)
    mesh.frustumCulled = false
    return mesh
  }

  const drops = mesh(film.geometry, current, mass)
  drops.material.transparent = drops.material.premultipliedAlpha = true
  drops.material.blending = AdditiveBlending
  const liquid = mesh(plane, filmVertex, filmFragment)
  liquid.material.transparent = liquid.material.premultipliedAlpha = true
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
    }`)
  halos.material.transparent = true
  halos.material.blending = AdditiveBlending
  halos.material.premultipliedAlpha = true
  const beads = makeBeads(plane)
  const wet = mesh(beads.geometry, flight, water)
  wet.material.transparent = wet.material.premultipliedAlpha = true
  // Only the broad clouds use a smaller buffer. Pinpoints of light stay sharp.
  const sky = mesh(plane, screen, '#define CLOUDS\n' + night)
  const back = mesh(plane, screen, night + glass)
  const front = mesh(plane, pane, '#define FRONT\n' + glass)
  front.material.transparent = front.material.premultipliedAlpha = true
  // The edge needs the points, the middle does not. Slivers of a pixel cost more than what they show.
  const jelly = mesh(dome([24, 24, 24, 48, 48, 48, 96, 96, 96]), bodyVertex, INSIDE + bodyFragment)
  jelly.material.transparent = true
  jelly.material.depthTest = jelly.material.depthWrite = true

  // The strength of the sky under which the soft light was drawn. A lost context loses the light.
  let lit = -1
  canvas.addEventListener('webglcontextrestored', () => { lit = -1 })

  // Left, low, right and high edge of what the front glass can light, in jar widths.
  function fitPane() {
    const { box, frame, wave, impact, eclipse, aim, beam, meter, spark, bands, air } = uniforms
    const { x, y, z, w } = frame.value
    // The great moments reach the edges of the screen.
    if (wave.value.z < 1 || impact.value.y < .9 || (eclipse.value.z > 0 && eclipse.value.z < 1)) {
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
        await gpu.compileAsync(pass, camera)
        advance()
      }))

      // Exercise the real render targets, vertex arrays and blends, including the rare passes.
      const target = new WebGLRenderTarget(96, 160)
      const frame = new Frame()
      frame.fit(390, 844)
      const jar = makeJar(1), juice = makeJuice(1)
      jar.hold(8, 0)
      jar.drop()
      jar.step(.35, () => {})
      bodies.update(jar.jellies, makeFaces(), 0, -1, uniforms.aim.value, true)
      juice.hear({ kind: 'merge', slot: 0, of: 7, x: 0, y: .5 }, jar.jellies)
      uniforms.air.value = 1
      uniforms.wave.value.set(0, .5, .23)
      beads.splash(0, .5, 4, -.1)
      try {
        this.paint(frame, juice, target)
        const finished = gpu.readRenderTargetPixelsAsync(target, 0, 0, 1, 1, new Uint8Array(4))
        advance()
        await finished
      } finally {
        gpu.setRenderTarget(null)
        target.dispose()
        uniforms.air.value = 0
        uniforms.wave.value.z = 1
        beads.clear()
      }
      advance()
    },
    resize(width: number, height: number, density: number) {
      clouds.setSize(Math.ceil(width * density / 4), Math.ceil(height * density / 4))
      gpu.setSize(Math.round(width * density), Math.round(height * density), false)
    },
    portrait(f: Frame, seconds: number) {
      const { album, time, lean, air, impact, wave } = uniforms
      const t = time.value, x = lean.value.x, y = lean.value.y, sky = air.value
      const bang = impact.value.z, ring = wave.value.z
      time.value = seconds
      lean.value.set(0, 0)
      air.value = impact.value.z = 0
      wave.value.z = 1
      album.value.fromArray(bodies.data)
      this.paint(f)
      album.value.z = 0
      time.value = t
      lean.value.set(x, y)
      air.value = sky
      impact.value.z = bang
      wave.value.z = ring
    },
    paint(f: Frame, juice?: Juice, target: WebGLRenderTarget | null = null) {
      uniforms.gaze.value = bodies.spilled ? .38 : .22 + .09 * uniforms.air.value
      uniforms.frame.value.set((f.width / 2 - f.x) / f.scale, (f.y - f.height / 2) / f.scale,
        2 * f.scale / f.width, 2 * f.scale / f.height)
      uniforms.pixel.value = f.width / (canvas.width * f.scale)
      fitPane()
      jelly.geometry.instanceCount = halos.geometry.instanceCount = bodies.count
      // Context restoration resets the clear alpha to one, which means a full field of juice.
      gpu.setClearAlpha(0)
      if (bodies.glow || lit !== uniforms.air.value) {
        gpu.setRenderTarget(lights)
        gpu.clear()
        gpu.render(halos, camera)
        lit = uniforms.air.value
      }
      uniforms.hasJuice.value = !!juice?.end
      if (juice?.end) {
        film.update(juice)
        gpu.setRenderTarget(film.field)
        gpu.clear()
        gpu.render(drops, camera)
      }
      if (uniforms.air.value > 0) {
        gpu.setRenderTarget(clouds)
        gpu.render(sky, camera)
      }
      gpu.setRenderTarget(target)
      gpu.clear()
      gpu.render(back, camera)
      gpu.render(jelly, camera)
      if (uniforms.album.value.z > 0) return
      if (juice?.end) gpu.render(liquid, camera)
      gpu.render(front, camera)
      if (beads.active(uniforms.time.value)) gpu.render(wet, camera)
    },
    dispose() {
      for (const obj of passes) obj.material.dispose()
      for (const buffer of [jelly.geometry, halos.geometry, beads.geometry, plane, bodies.texture, lights, film.field, film.geometry, mist, clouds]) buffer.dispose()
      gpu.dispose()
    },
  }
}
