import { HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry, type PlaneGeometry, UnsignedByteType, WebGLRenderTarget } from 'three'
import type { Juice } from '../contract'
import { LOOKS } from './kinds/looks'

export function makeFilm(plane: PlaneGeometry, halfFloat: boolean) {
  const field = new WebGLRenderTarget(640, 1088, {
    depthBuffer: false, type: halfFloat ? HalfFloatType : UnsignedByteType,
  })
  const geometry = new InstancedBufferGeometry()
  geometry.setIndex(plane.index)
  geometry.setAttribute('position', plane.getAttribute('position'))
  const stream = new InstancedBufferAttribute(new Float32Array(600 * 4), 4)
  const dye = new InstancedBufferAttribute(new Float32Array(600 * 4), 4)
  geometry.setAttribute('stream', stream)
  geometry.setAttribute('dye', dye)
  function update(juice: Juice) {
    const n = Math.min(juice.end, stream.count)
    for (let i = 0; i < n; i++) {
      stream.setXYZW(i, juice.x[i], juice.y[i], juice.vx[i], juice.vy[i])
      const tint = LOOKS[juice.kind[i]].tint
      dye.setXYZW(i, tint[0], tint[1], tint[2], juice.radius[i])
    }
    geometry.instanceCount = n
    stream.needsUpdate = dye.needsUpdate = true
  }
  return { field, geometry, update }
}

// Add mass and coloured mass into the same field, stretching along the current.
export const current = `
in vec4 stream, dye;
out vec2 uv;
flat out vec4 tint;
void main() {
  float speed=length(stream.zw);
  vec2 axis=speed>.0001?stream.zw/speed:vec2(1.,0.);
  float calm=1.-smoothstep(.12,.74,speed);
  float floorFilm=calm*(1.-smoothstep(.029,.077,stream.y));
  float openAir=smoothstep(rimY-.035,rimY+.01,stream.y);
  float wall=calm*smoothstep(.472,.496,abs(stream.x))*(1.-floorFilm)*(1.-openAir);
  // Thin each airborne drop before it reaches the edge of the fluid field.
  float fade=1.-openAir*max(smoothstep(.408,.49,abs(stream.x)),smoothstep(1.55,1.635,stream.y));
  float stretch=1.+min(1.12,.53*speed);
  uv=position.xy*3.4;
  vec2 p=uv*dye.w*sqrt(fade)*vec2(stretch,inversesqrt(stretch));
  p=mat2(axis,vec2(-axis.y,axis.x))*p;
  // A resting drop spreads sideways. The last film thins towards the glass.
  p.x*=1.+2.25*floorFilm;
  p.y*=1.+1.68*wall;
  p+=stream.xy;

  p.x=mix(p.x,sign(stream.x)*.5,.61*wall);
  gl_Position=vec4(p.x*2.,p.y/(1.7*.5)-1.,0.,1.);
  tint=vec4(dye.rgb,1.)*fade;
}`
export const mass = `
in vec2 uv;
flat in vec4 tint;
void main(){
  outColor=tint*(.115*exp(-.55*dot(uv,uv)));
}`
export const filmVertex = `
out vec2 uv;
out vec2 world;
void main(){
  uv=.5+.5*position.xy;
  world=vec2(uv.x-.5,uv.y*1.7);
  gl_Position=project(world,0.);
}`
