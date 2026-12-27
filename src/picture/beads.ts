import { InstancedBufferAttribute, InstancedBufferGeometry, type PlaneGeometry } from 'three'
import { JAR } from '../contract'

const capacity = 24

export function makeBeads(plane: PlaneGeometry) {
  const geometry = new InstancedBufferGeometry()
  geometry.setIndex(plane.index)
  geometry.setAttribute('position', plane.getAttribute('position'))
  const drops = new InstancedBufferAttribute(new Float32Array(4 * capacity), 4)
  geometry.setAttribute('drop', drops)
  geometry.instanceCount = 0
  let next = 0, last = 0
  return {
    geometry,
    splash(x: number, y: number, count: number, time: number) {
      if (Math.abs(x) > .5 || y > JAR.rim) return
      last = time
      for (let i = 0; i < count; i++) {
        drops.setXYZW(next, x, y, time, (next + 1) * .618034 % 1)
        next = (next + 1) % capacity
      }
      geometry.instanceCount = Math.min(capacity, geometry.instanceCount + count)
      drops.needsUpdate = true
    },
    clear() {
      geometry.instanceCount = next = 0
    },
    active(time: number) {
      return geometry.instanceCount > 0 && time < last + 2
    },
  }
}

export const flight = `
in vec4 drop;
out vec2 uv, world;
out float fade;
void main(){
  float t=time-drop.z, seed=drop.w;
  float size=fract(seed*21.61+.27);
  float wet=fract(seed*seed*3.8+.19);
  float flight=.085+.062*wet;
  float u=min(1.,t/flight);
  float run=max(0.,t-flight);
  float life=1.04+.77*size;
  fade=smoothstep(0.,.044,t)*(1.-smoothstep(.58*life,life,t));
  float radius=(.005+.0065*size)*(.61+.39*fade);
  vec2 end=drop.xy+vec2((seed-.5)*.43,.04+.15*wet);
  end.x=clamp(end.x,-.48+.04*wet,.48-.04*wet);
  end.y=min(end.y,rimY-.052-.03*size);
  world=mix(drop.xy,end,u);
  world.y+=.08*u*(1.-u)-(.046+.036*wet)*run*run;
  fade*=smoothstep(.003,.038,world.y);
  uv=position.xy*1.18;
  world+=uv*radius*vec2(1.,1.+.36*run);
  gl_Position=fade>0.?project(world,0.):vec4(3.,3.,0.,1.);
}`

export const water = `
in vec2 uv, world;
in float fade;
void main(){
  float r=length(uv);
  float aa=max(.12,.56*fwidth(r));
  float alpha=fade*(1.-smoothstep(1.-aa,1.+aa,r));
  vec3 light=texture(lightMap,lightUV(world-.048*uv)).rgb;
  vec2 pin=uv-vec2(-.32,.43);
  float glint=exp(-dot(pin,pin)*9.);
  float base=smoothstep(.21,.84,-uv.y)*exp(-38.*(r-.72)*(r-.72));
  vec3 c=light*.27+.044+vec3(.94,.94,1.)*glint+vec3(.96,.75,.51)*base*.66;
  outColor=vec4(c, .21+.32*r+.38*glint)*alpha;
}`
