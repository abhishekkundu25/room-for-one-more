out vec3 normal;
out vec3 local;
out vec2 world;
flat out vec4 dye, bits, mould, eyes, face, join, nextDye;
flat out vec3 body;

vec2 point(int i) {
  int j = (i+24)%24;
  vec4 pair = readBody(8+j/2);
  return (j%2==0 ? pair.xy : pair.zw) - body.xy;
}

void main() {
  vec4 info = readBody(0);
  body=info.xyz;
  dye=readBody(1);
  bits=readBody(2);
  mould=readBody(3);
  eyes=readBody(4);
  face=readBody(5);
  join=readBody(6);
  nextDye=readBody(7);

  // Catmull-Rom keeps the outline and the moving reflection tangent across a seam.
  int i=int(position.x);
  vec2 a=point(i-1), b=point(i), c=point(i+1), d=point(i+2);
  float t=fract(position.x), r=position.y, z=position.z;
  vec2 u=.5*(c-a), v=.5*(2.*a-5.*b+4.*c-d), w=.5*(3.*(b-c)+d-a);
  vec2 ray=b+t*(u+t*(v+t*w)), tangent=u+t*(2.*v+3.*t*w);
  vec2 n=normalize(vec2(tangent.y,-tangent.x)+vec2(1e-8));
  float theta=position.x*.261799388;
  vec2 radial=vec2(cos(theta),sin(theta));
  float phase=theta*mould.x;
  float wave=cos(phase)*mould.y;
  float thickness=1.+info.w*.32;
  float ridge=r*r*wave;
  local=vec3(r*radial,z*thickness*(1.+ridge));
  normal=vec3(n*r*thickness, z*clamp(dot(ray,n)/body.z,.45,1.65));
  normal.xy+=r*r*vec2(-n.y,n.x)*sin(phase)*mould.x*mould.y*.53;
  world=body.xy+ray*r*(1.+.25*ridge)+local.z*body.z*lean;
  gl_Position=project(world,local.z*body.z);
}
