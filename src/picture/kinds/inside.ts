// Rest coordinates pin both planes of inclusions to the jelly. Looking through the
// moving surface shifts the deeper plane further, and leaves it a little hazier.
export const INSIDE = /* glsl */ `
vec3 ijHash(vec2 cell) {
  vec3 p = fract(cell.xyx * vec3(.1031,.1030,.0973));
  p += dot(p, p.yzx + 33.33);
  return fract((p.xxy+p.yzz)*p.zyx);
}
mat2 ijTurn(float a) {
  float c=cos(a), s=sin(a);
  return mat2(c,s,-s,c);
}
vec3 ijBits(vec3 color, vec2 uv, float style, vec3 tint, float seed, float pixel, float haze) {
  float frequency = style > 1.5 && style < 2.5 ? 2.13 : 2.65;
  vec2 grid = uv*frequency + vec2(2.3,-1.7)*seed;
  vec3 h = ijHash(floor(grid)+seed*41.);
  vec2 q = fract(grid)-.5-(h.xy-.5)*.47;
  float size = .09+.12*h.z;
  float blur = 1.5*pixel+.014+haze*.04;
  float mask = smoothstep(.23,.51,length(uv))*(1.-.52*haze);
  if (style < 1.5) {
    vec2 v = ijTurn(6.28*h.x)*q;
    float d = length(v*vec2(2.05,1.));
    float pip = 1.-smoothstep(-blur,blur,d-.89*size);
    return mix(color, tint*(.88+.22*v.y/size), mask*pip*.85);
  }
  if (style < 2.5) {
    float d = length(q);
    float body = 1.-smoothstep(-blur,blur,d-size);
    float edge = smoothstep(-blur,blur,d-.69*size)*body;
    float pearl = 1.-smoothstep(.06*size,.31*size+blur,length(q-vec2(-.35,.55)*size));
    color *= 1.-mask*(.3*edge+.14*body);
    return color + mask*tint*(.85*pearl+edge*clamp(.23-.57*q.y/size,0.,.95));
  }
  vec2 v = ijTurn(6.28*h.z)*q;
  float d = max(abs(v.x)*.86+abs(v.y),abs(v.y)*1.78);
  float foil = 1.-smoothstep(-blur,blur,d-size*.59);
  return mix(color, tint*(.68+.62*h.y), mask*foil*.63*smoothstep(.21,.52,h.x));
}
// Pearl at the centre, a warmer caustic around it. The refracted and
// reflected colours slide past one another as the surface changes shape.
vec3 ijOpal(vec3 c, vec2 uv, vec3 normal, vec3 gold, float time) {
  vec2 q = uv+vec2(.02,.075);
  float tide = time*.24;
  float r = length(q)+.026*sin(5.*q.x+3.*q.y+tide);
  float a = 3.*q.x+1.9*q.y+.8*sin(4.*q.y+.33*sin(tide))+3.2*normal.z+tide;
  vec3 nacre = .5+.5*cos(a+vec3(0.,2.1,4.2));
  float pearl = 1.-smoothstep(.07,.54,r);
  float band = 1.-smoothstep(.0,.24,abs(r-.60));
  float light = 1.-smoothstep(.0,.071,abs(r-.65));
  c = mix(c,vec3(1.,.89,.74),.67*pearl);
  c += .14*nacre;
  c = mix(c,.37*c+.72*nacre+.14*gold,band*.91);
  c += light*(.15+.32*smoothstep(-.56,.3,q.y))*gold;
  return c;
}
// A twist of pulled sugar. Clear seams between stripes stay legible without hue.
vec3 ijWild(vec3 c, vec3 p, vec3 n, float pixel, float time) {
  vec2 q=ijTurn(.64)*(p.xy-.10*n.xy*p.z);
  float t=.56*sin(2.75*q.x+.4*sin(time*1.7))+3.16*q.y+.68*p.z;
  float stripe=fract(t);
  float w=.058+pixel*1.52;
  vec3 dye=.5+.5*cos((floor(t)+.68)*1.0472+vec3(0.,-2.094,2.094));
  dye=.018+.95*dye*dye;
  float seam=smoothstep(.406-w,.406+w,abs(stripe-.5));
  float edge=1.-smoothstep(.0,.06+w,abs(stripe-.8));
  float light=dot(c,vec3(.28,.52,.20));
  float fold=.83+.19*sin(4.8*stripe);
  vec3 ribbon=pow(dye,vec3(.64+.73*p.z))*(.22+light*1.16)*fold;
  ribbon+=.078*c+.18*sqrt(dye)*edge;
  vec3 sugar=c*vec3(1.,.92,.78)+.14;
  return mix(c,mix(ribbon,sugar,seam*.88),smoothstep(.14,.5,p.z));
}
float ijGleam(vec2 p,float w) {
  p=abs(p);
  float d=max(p.x,p.y)*.25+min(p.x,p.y);
  return 1.-smoothstep(.022-w,.05+w,d);
}
// A fluted shell of gold leaf around the original flavour.
vec3 ijGold(vec3 c, vec3 p, vec3 n, vec3 tint, float pixel, float time) {
  float r=length(p.xy);
  float w=.014+pixel*.63;
  float a=atan(p.y,p.x+.0001);
  float cut=cos(12.*a);
  float shade=.5+.5*cos(4.*a+.56*cut+1.5*n.y+.3*sin(time*1.6));
  float light=dot(c,vec3(.4,.55,.05));
  vec3 heart=pow(tint,vec3(.64+p.z*(.9+.38*n.y)))*(.17+1.06*light-.28*n.y);
  heart+=sqrt(tint)*(.05+.16*smoothstep(.39,.67,r)+.13*max(0.,-n.y));
  vec3 leaf=mix(vec3(.53,.17,.006),vec3(1.32,.99,.26),shade);
  leaf*=.83+.19*cut;
  float ring=1.-smoothstep(.0,.036+w,abs(r-.675));
  vec3 foil=mix(heart,.21*c+.79*leaf,smoothstep(.67-w,.67+w,r));
  foil+=vec3(1.,.86,.37)*ring*.72;
  float flash=ijGleam(p.xy-vec2(.47,.52),w)+ijGleam((p.xy+vec2(.53,.42))*1.22,w);
  foil+=vec3(1.,.92,.65)*flash*(1.2+.32*sin(time*2.8));
  return mix(c,foil,smoothstep(.16,.36,p.z));
}
vec3 insideJelly(vec3 color, vec3 p, vec3 normal, float style, vec3 tint, float seed, float time) {
  float pixel = max(length(dFdx(p.xy)),length(dFdy(p.xy)));
  if (style < .5) return color;
  if (style > 7.5) return ijGold(color,p,normal,tint,pixel,time);
  if (style > 6.5) return ijWild(color,p,normal,pixel,time);
  float depth = clamp(p.z,0.,1.);
  vec2 bend = normal.xy*depth;
  vec2 uv = p.xy-.19*bend;
  float glass = smoothstep(.24,.62,depth);
  vec3 c = color;
  if (style < 3.5) {
    float gold = smoothstep(.45,.72,tint.r-tint.b);
    if (style > 2.5) c = mix(c,ijOpal(c,uv,normal,tint,time),gold);
    c = ijBits(c,ijTurn(1.1)*(p.xy-.34*bend)*1.36,style,tint,seed+2.,pixel*1.36,1.);
    c = ijBits(c,uv,style,tint,seed,pixel,0.);
  } else if (style < 4.5) {
    vec2 q = uv+vec2(.14,.37);
    float r = length(q);
    vec2 v = ijTurn(r*5.45+.4*seed+.045*sin(time*1.4))*q;
    float w = .035+pixel;
    float silk = 1.-smoothstep(.03,.16+w,abs(v.y+.07));
    float fold = 1.-smoothstep(0.,w+.017,abs(v.y-.09));
    float gold = smoothstep(.24,.66,tint.r-tint.b);
    float thread = 1.-smoothstep(.0,.024+pixel,abs(v.y+.135));
    float inner = 1.-smoothstep(.01,.07+pixel,abs(v.y-.21));
    float flow = smoothstep(.01,.22,r)*smoothstep(.25,.49,length(uv));
    c = mix(c,tint,(.38*silk+.25*fold)*flow);
    c += gold*flow*(tint*(.32*thread+.2*inner)+vec3(.14,.14,.04)*silk);
    c += gold*vec3(.13,.02,.12)*(1.-smoothstep(.4,.85,length(uv-vec2(.12,.37))));
  } else if (style < 5.5) {
    vec2 q = uv+vec2(.035,.085);
    float d = length(q);
    float w = .124+pixel;
    float heart = 1.-smoothstep(.48-w,.48+w,d);
    float light = 1.-smoothstep(.0,.65,length(q+vec2(.10,.28)));
    c = mix(c,tint*(.46+.64*light),.61*heart);
    c += tint*(.18*light+.11*(1.-smoothstep(.0,.08+w,abs(d-.46))));
    c += .15*sqrt(tint)*heart*(1.-smoothstep(.0,.17,length(q-vec2(-.21,.24))));
  } else {
    float y = uv.y+.12*depth+.035*sin(5.*uv.x+seed);
    float w = .03+pixel;
    float cream = 1.-smoothstep(.065,.065+w,abs(y+.28));
    float milk = 1.-smoothstep(.025,.025+w,abs(y-.49));
    c = mix(c,tint,.52*cream+.41*milk+.23*(1.-smoothstep(-.55,-.45,y)));
  }
  return mix(color,c,glass);
}
`;
