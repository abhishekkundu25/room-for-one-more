in vec3 normal;
in vec3 local;
in vec2 world;
flat in vec4 dye, bits, mould, eyes, face, join, nextDye;
flat in vec3 body;

float spot(vec2 p){ return exp(-dot(p,p)); }

vec3 eye(vec3 color, vec2 p, vec3 n) {
  // Follow the bulge, but stay upright as the mould rolls.
  p+=.09*(n.xy-p);
  p-=face.xy*.16+vec2(0.,eyes.z);
  p.x=abs(p.x)-eyes.x;
  float size=max(eyes.y*(1.+.28*eyes.w),1.48*pixel/body.z);
  float lid=face.z*(1.-.82*face.w);
  p/=size;
  p.y+=(1.-lid)*.32*(1.-p.x*p.x);
  float aa=max(.04,pixel/size/body.z*.64);
  float h=mix(max(.13,aa*.7),1.23,lid);
  float d=length(p/vec2(.87,h))-1.;
  vec3 ink=vec3(.048,.027,.048)+.044*color;
  ink+=.86*smoothstep(.34,.8,lid)*(1.-smoothstep(.23-aa,.23+aa,length(p-vec2(-.21,.4))));
  return mix(color,ink,1.-smoothstep(-aa,aa,d));
}

void main() {
  vec3 n=normalize(normal);
  float z=max(n.z,0.);
  vec2 q=(world-body.xy)/body.z;
  vec4 bounce=texture(lightMap,lightUV(world+.3*body.z*n.xy));
  float path=local.z*(1.15+.34*n.y);
  vec3 trans=pow(max(dye.rgb,vec3(.002)),vec3(.45+path));
  float through=spot((q-vec2(.07,-.52))*vec2(1.23,2.15));
  float edge=pow(max(0.,1.-z),4.);
  vec3 c=trans*(.46-.18*n.y+.46*through)+dye.rgb*(.15+.17*dye.w);
  c+=through*through*sqrt(dye.rgb)*.29;
  c+=vec3(.36,.27,.25)*dye.w*(.6+.4*n.y);
  c+=bounce.rgb*(.09+edge*.47);
  float s=sin(mould.w), co=cos(mould.w);
  vec3 inner=n;
  inner.xy=mat2(co,-s,s,co)*n.xy;
  c=insideJelly(c,local,inner,bits.w,bits.rgb,mould.z,time);
  c=eye(c,q,n);

  // A large softbox, its two panes, a strip on the right and a warm kicker below.
  vec2 windowUV=mat2(.90,-.435,.435,.90)*(n.xy-vec2(-.415,.57));
  float blur=.016+pixel/body.z*.55;
  vec2 box=abs(windowUV)-vec2(.203,.098);
  float pane=1.-smoothstep(-blur,blur,max(box.x,box.y));
  pane*=.23+.77*smoothstep(.004,.01+blur,abs(windowUV.x+.05));
  vec3 spec=vec3(.84,.89,1.)*(.57*pane+.13*spot(windowUV*vec2(3.,5.)));
  spec+=.73*spot((n.xy-vec2(-.21,.74))*37.);
  spec+=vec3(.98,.87,.69)*(.54*spot((n.xy-vec2(.79,.32))*vec2(19.,4.5))+
      .68*spot((n.xy-vec2(.42,-.83))*vec2(8.,30.)));
  c*=1.-.38*smoothstep(.34,.73,q.y);
  c+=.23*sqrt(dye.rgb)*spot((q-vec2(.03,-.71))*vec2(1.6,6.));
  c+=spec*(1.-.51*c);
  c=mix(c,.34*dye.rgb+.18*bounce.rgb,(1.-smoothstep(.19,.54,z))*.82);
  c+=edge*(vec3(.39,.35,.37)+.66*dye.rgb)*(.25+.72*abs(n.y));
  c*=1.-.85*smoothstep(.38,.65,bounce.a)*(1.-smoothstep(.12,.47,z));
  float aa=clamp((1.-length(local.xy))*body.z/pixel+.45,0.,1.);
  outColor=vec4(c,aa);
}
