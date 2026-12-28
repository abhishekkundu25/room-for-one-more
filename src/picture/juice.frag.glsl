in vec2 uv, world;
uniform sampler2D juiceMap, under;
float mass(vec2 p) { return texture(juiceMap,p).a; }
float gleam(vec2 p) { return exp(-dot(p,p)); }
float shine(float p) { return exp(-p*p); }

void main() {
  float foot=1.-smoothstep(.035,.11,world.y);
  float wall=shine((abs(world.x)-.5)/.023);
  float ripple=.00082*sin(world.x*26.+time*2.2)+.00048*sin(world.x*46.-time*2.8);
  float flatten=min(.022,world.y*1.27);
  vec2 at=uv+vec2(0.,foot*(flatten/1.7-wall*.0038-ripple));
  // As the flood settles, a slow swell remains and the pool climbs the glass.
  float pool=smoothstep(1.8,3.3,burst.z)*(1.-smoothstep(5.35,5.9,burst.z))*(1.-smoothstep(.24,.39,world.y));
  if(pool>0.){
    float roll=.005*sin(world.x*12.+time*2.2)+.003*sin(world.x*20.-time*1.6);
    at.y-=pool*(roll+.017*shine((abs(world.x)-.5)/.038))/1.7;
  }
  vec4 field=texture(juiceMap,at);
  float d=field.a;
  float aa=max(.004,.55*fwidth(d));
  if(d<.069-aa) discard;
  // The slope of the whole liquid gives one reflection across a join.
  vec2 dx=vec2(.005,0.), dy=vec2(0.,.00294);
  vec2 slope=vec2(mass(at-dx)-mass(at+dx),mass(at-dy)-mass(at+dy));
  vec3 n=normalize(vec3(slope,.029+.52*max(0.,d-.069)));
  // Draw a little colour from nearby syrup, without thickening the boundary.
  vec4 mixDye=field+.52*(texture(juiceMap,at+dx*4.)+texture(juiceMap,at-dx*4.)+
    texture(juiceMap,at+dy*4.)+texture(juiceMap,at-dy*4.));
  vec3 tint=clamp(mixDye.rgb/max(.002,mixDye.a),0.,1.);
  vec3 lamp=texture(lightMap,lightUV(world-.045*n.xy)).rgb;
  float film=smoothstep(.42,.94,texture(neighbours,lightUV(world)).a);
  float deep=smoothstep(.069,.4,d);
  float edge=1.-n.z;
  vec3 c=pow(tint,vec3(.77+.65*n.z))*(.62-.40*n.y-.2*deep);
  c+=sqrt(tint)*(.42*gleam((n.xy-vec2(.12,-.54))*vec2(1.45,3.))+.23*deep);
  c+=.16*lamp+(.11+.39*edge)*tint;
  c+=vec3(.85,.94,1.)*(.94*gleam((n.xy-vec2(-.34,.61))*vec2(4.,7.))+
    .56*gleam((n.xy-vec2(.34,-.84))*vec2(3.,14.)));
  c+=vec3(1.,.94,.86)*(.49*edge*edge+.32*shine((n.y-.83)*14.)+
    .34*shine((n.x+.84)*14.)*smoothstep(-.56,.13,n.y));
  float alpha=smoothstep(.069-aa,.069+aa,d);
  float cover=.6+.18*smoothstep(.06,.23,d)-.34*film;
  float resting=.76*max(foot,wall);
  vec3 stain=pow(tint,vec3(1.42))*(.87-.29*n.y)+.19*sqrt(tint);
  stain+=.31*shine((n.y-.85)*8.)*sqrt(tint)+.16*edge*tint+.09*lamp;
  cover=mix(cover,.84,resting);
  c=mix(c*(cover+.15),stain*cover,resting);
  if(burst.z>=0. && burst.z<5.9){
    // A thick lip around a thinner sheet. Light bends furthest at the lip,
    // then gathers again a little way down the other side.
    vec3 v=normalize(vec3(slope,.012+.22*max(0.,d-.069)));
    float rim=1.-smoothstep(.07,.17,d);
    float scale=.008+.009*deep;
    vec3 behind=texture(under,uv-scale*v.xy*vec2(1.,.588)).rgb;
    vec3 dye=pow(tint,vec3(1.22));
    float dense=.23+.27*deep+.14*rim;
    vec3 ray=behind*(.56+.44*sqrt(tint));
    vec3 light=mix(ray,dye*(.88-.52*v.y),dense);
    light+=sqrt(tint)*(.08+.26*shine((v.y+.73)*4.));
    float strip=shine((v.x+.78)*10.)*smoothstep(-.6,.24,v.y);
    float pane=gleam((v.xy-vec2(-.29,.66))*vec2(4.,6.));
    float lip=.22*rim+.58*shine((v.y-.87)*14.)+.36*strip;
    light+=vec3(1.,.94,.88)*(lip+.72*pane+.33*shine((v.y+.9)*19.));
    light=mix(light,stain+.23*sqrt(tint)*rim+.62*shine((v.y-.81)*8.),.77*foot);
    if(pool>0.){
      float arc=1.-smoothstep(.038,.13,mass(at+dy*1.23));
      float glint=.28+.34*shine((world.x+.24)*6.)+.24*shine((world.x-.34)*9.);
      light+=pool*glint*arc*vec3(1.,.93,.78);
    }
    float strength=(1.-smoothstep(4.6,5.9,burst.z))*(1.-.31*film*smoothstep(.18,.51,burst.z));
    c=mix(c,light,strength);
    cover=mix(cover,1.,strength);
  }
  outColor=vec4(c,cover)*alpha;
}
