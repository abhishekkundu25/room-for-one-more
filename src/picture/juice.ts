import type { Juice } from '../contract'
import { LOOKS } from './kinds/looks'
import type { Attribute, Gpu, Shape } from './gl'

const most = 600

export function makeFilm(plane: Shape, gpu: Gpu) {
  const { gl } = gpu
  const field = gpu.target([gpu.texture({
    name: 'juiceMap', width: 640, height: 1088,
    format: gpu.halfFloat ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE],
  })])
  const stream: Attribute = { name: 'stream', size: 4, data: new Float32Array(most * 4), each: true }
  const dye: Attribute = { name: 'dye', size: 4, data: new Float32Array(most * 4), each: true }
  /** Tells how many drops there are. */
  function update(juice: Juice) {
    const n = Math.min(juice.end, most), a = stream.data, b = dye.data
    for (let i = 0, p = 0; i < n; i++, p += 4) {
      a[p] = juice.x[i]
      a[p + 1] = juice.y[i]
      a[p + 2] = juice.vx[i]
      a[p + 3] = juice.vy[i]
      const tint = LOOKS[juice.kind[i]].tint
      b[p] = tint[0]
      b[p + 1] = tint[1]
      b[p + 2] = tint[2]
      b[p + 3] = juice.radius[i] * (juice.front?.[i] ? -1 : 1)
    }
    stream.dirty = dye.dirty = true
    return n
  }
  return { field, shape: { index: plane.index, attributes: [...plane.attributes, stream, dye] }, update }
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
  vec2 p=uv*abs(dye.w)*sqrt(fade)*vec2(stretch,inversesqrt(stretch));
  p=mat2(axis,vec2(-axis.y,axis.x))*p;
  // On the near glass a drop pulls a short trail of syrup behind it.
  if(dye.w<0.) p*=vec2(1.19,1.82-.52*floorFilm);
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
