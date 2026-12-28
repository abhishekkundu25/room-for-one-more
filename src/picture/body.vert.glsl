#ifdef LIGHT
out vec2 uv;
flat out vec2 shift;
flat out float held;
flat out vec3 tint;
#else
flat out vec3 body;
flat out vec4 motion;
out vec2 contour;
out vec3 normal;
out vec3 local;
out vec2 world;
flat out vec4 dye, bits, mould, eyes, face, join, nextDye, nextBits, nextShape, lips;
#endif
vec3 origin;

vec2 point(int i) {
  int j = (i+24)%24;
  vec4 pair = readBody(12+j/2);
  return (j%2==0 ? pair.xy : pair.zw) - origin.xy;
}

void main() {
  vec4 info = readBody(0);
  origin=info.xyz;

#ifndef LIGHT
  body=info.xyz;
  dye=readBody(1);
  bits=readBody(2);
  mould=readBody(3);
  eyes=readBody(4);
  face=readBody(5);
  join=readBody(6);
  nextDye=readBody(7);
  nextBits=readBody(8);
  nextShape=readBody(9);
  motion=readBody(10);
  lips=readBody(11);
#endif

  // Uniform cubic B-spline. Restore the radius it removes from a regular 24-gon.
  int i=int(position.x);
  vec2 a=point(i-1), b=point(i), c=point(i+1), d=point(i+2);
  float t=fract(position.x), r=position.y, z=position.z;
  vec2 u=.5*(c-a), v=.5*(a-2.*b+c), w=(3.*(b-c)+d-a)/6.;
  vec2 ray=1.01149*((a+4.*b+c)/6.+t*(u+t*(v+t*w)));
#ifdef LIGHT
  vec4 next=readBody(7);
  held=max(0.,readBody(6).w-3.);
  float melt=readBody(6).z;
  tint=mix(readBody(1).rgb,next.rgb,smoothstep(.23,.95,melt));
  tint*=1.+.51*next.w-.13*melt*melt;
  vec4 wave=readBody(10);
  tint*=1.+.18*wave.w+.08*wave.z;
  shift=clamp(wave.yx,vec2(-.65),vec2(.65))*vec2(-.52,.34);
  vec2 p=origin.xy+ray*r*3.;
  if(readBody(6).w==0.){
    tint*=handAlpha();
    p.y+=(still?0.:.21*air);
  }
  if(readBody(6).w==3.) p.y-=.052*(1.-smoothstep(.28,1.,origin.y));
  gl_Position=vec4(lightUV(p)*2.-1.,0.,1.);
  uv=r*3.*vec2(cos(position.x*.261799388),sin(position.x*.261799388));
#else
  contour=ray;
  vec2 tangent=u+t*(2.*v+3.*t*w);
  vec2 radialNormal=normalize(ray+vec2(1e-8));
  vec2 n=mix(radialNormal,normalize(vec2(tangent.y,-tangent.x)+vec2(1e-8)),.3+.52*r*r);
  if(join.w==5.) n=mix(radialNormal,n,r*r);
  float theta=position.x*.261799388;
  vec2 radial=vec2(cos(theta),sin(theta));
  float phase=theta*mould.x;
  float wave=cos(phase)*mould.y;
  float thickness=1.+info.w*.32;
  float ridge=r*r*wave;
  local=vec3(r*radial,z*thickness*(1.+ridge));
  normal=vec3(n*r*thickness, z*clamp(dot(ray,n)/body.z,.45,1.65));
  normal.xy+=r*r*vec2(-n.y,n.x)*sin(phase)*mould.x*mould.y*.12;
  // Keep the curvature positive even in a mould with many narrow ribs.
  float fluting=min(.125,4./max(1.,mould.x*mould.x));
  world=body.xy+ray*r*(1.+fluting*ridge)+local.z*body.z*lean;
  if(join.z>0.){
    vec2 axis=normalize(join.xy+vec2(1e-7));
    float toward=dot(ray,axis)/body.z;
    float neck=smoothstep(.02,.86,toward)*smoothstep(0.,.58,join.z);
    world+=axis*neck*r*body.z*.31*(1.-smoothstep(.55,.96,join.z));
    normal.xy-=axis*dot(normal.xy,axis)*neck;
  }
  if(join.w==0.){ world.y+=(still?0.:.21*air); body.y+=(still?0.:.21*air); }
  if(join.w==3.) world.y-=.052*(1.-smoothstep(.28,1.,body.y));
  gl_Position=project(world,local.z*body.z);
#endif
}
