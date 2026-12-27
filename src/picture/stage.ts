import {
  AdditiveBlending, BufferGeometry, Camera, GLSL3, InstancedBufferGeometry, Mesh,
  PlaneGeometry, RawShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderer, WebGLRenderTarget,
} from 'three'
import { JAR } from '../contract'
import { Bodies, dome } from './body'
import type { Frame } from './frame'
import { INSIDE } from './kinds/inside'
import bodyVertex from './body.vert.glsl?raw'
import bodyFragment from './body.frag.glsl?raw'
import glass from './glass.glsl?raw'

const shared = `
precision highp float;
precision highp int;
precision highp sampler2D;
uniform vec4 frame;
uniform vec2 lean;
uniform float time, pixel, rimY;
uniform vec3 aim, eclipse;
uniform sampler2D lightMap, neighbours;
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

export function makeStage(canvas: HTMLCanvasElement, bodies: Bodies) {
  const gpu = new WebGLRenderer({canvas, alpha: false, antialias: false})
  gpu.autoClear = false
  gpu.setClearAlpha(0)
  const camera = new Camera()
  const lights = new WebGLRenderTarget(384, 384, {depthBuffer: false, count: 2})
  const uniforms = {
    rows: {value: bodies.texture}, lightMap: {value: lights.texture}, neighbours: {value: lights.textures[1]},
    frame: {value: new Vector4()}, lean: {value: new Vector2()}, aim: {value: new Vector3()},
    gaze: {value: .22}, time: {value: 0}, pixel: {value: 0}, rimY: {value: JAR.rim}, eclipse: {value: new Vector3()},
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

  const plane = new PlaneGeometry(2, 2)
  const quads = new InstancedBufferGeometry()
  quads.setIndex(plane.index)
  quads.setAttribute('position', plane.attributes.position)
  const halos = mesh(quads, `
    out vec2 uv;
    flat out vec3 tint;
    void main(){
      vec4 body=readBody(0);
      vec4 join=readBody(6);
      float fuse=smoothstep(.53,.98,join.z);
      vec2 p=body.xy+.5*join.xy*fuse+position.xy*body.z*3.*mix(1.,1./readBody(9).x,fuse);
      gl_Position=vec4(lightUV(p)*2.-1.,0.,1.);
      uv=position.xy*3.;
      vec4 next=readBody(7);
      float melt=join.z;
      tint=mix(readBody(1).rgb,next.rgb,smoothstep(.23,.95,melt));
      tint*=1.+.6*next.w+.22*melt*melt-.46*fuse;
    }`, `
    layout(location=1) out vec4 silhouettes;
    in vec2 uv;
    flat in vec3 tint;
    void main(){
      float d=dot(uv,uv);
      outColor=vec4(tint*.72*exp(-d*.68),1.);
      float shade=.76-.3*uv.y;
      silhouettes=vec4(tint*shade,1.)*(1.-smoothstep(.885,1.11,d));
    }`)
  halos.material.transparent = true
  halos.material.blending = AdditiveBlending
  halos.material.premultipliedAlpha = true
  const back = mesh(plane, screen, glass)
  const front = mesh(plane, screen, '#define FRONT\n' + glass)
  front.material.transparent = front.material.premultipliedAlpha = true
  const jelly = mesh(dome(), bodyVertex, INSIDE + bodyFragment)
  jelly.material.transparent = true
  jelly.material.depthTest = jelly.material.depthWrite = true

  return {
    uniforms,
    resize(width: number, height: number, density: number) {
      gpu.setSize(Math.round(width * density), Math.round(height * density), false)
    },
    paint(f: Frame) {
      uniforms.gaze.value = bodies.spilled ? .38 : .22
      uniforms.frame.value.set((f.width / 2 - f.x) / f.scale, (f.y - f.height / 2) / f.scale,
        2 * f.scale / f.width, 2 * f.scale / f.height)
      uniforms.pixel.value = f.width / (canvas.width * f.scale)
      jelly.geometry.instanceCount = quads.instanceCount = bodies.count
      gpu.setRenderTarget(lights)
      gpu.clear()
      gpu.render(halos, camera)
      gpu.setRenderTarget(null)
      gpu.clear()
      gpu.render(back, camera)
      gpu.render(jelly, camera)
      gpu.render(front, camera)
    },
    dispose() {
      for (const obj of [back, jelly, front, halos]) obj.material.dispose()
      for (const buffer of [jelly.geometry, quads, plane, bodies.texture, lights]) buffer.dispose()
      gpu.dispose()
    },
  }
}
