in vec2 world;
uniform vec3 meter;
uniform vec2 spark, beam;
const vec3 honey=vec3(1.,.72,.46);
const vec3 sky=vec3(.69,.82,1.);
float sq(float x){return x*x;}
float gleam(float x){return exp(-x*x);}
float spot(vec2 p){return exp(-dot(p,p));}
float line(float x,float w){
  return gleam(x/max(pixel,w))*min(1.,w/pixel);
}
float grain(vec2 p){
  return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));
}

#ifdef FRONT
uniform vec4 bands[2];
uniform vec2 reach;
vec3 ribbon(vec2 p,vec4 ends,float radius){
  vec2 v=ends.zw-ends.xy;
  float d=length(v);
  if(d<.002) return vec3(0.);
  v/=d;
  vec2 q=p-ends.xy;
  float t=dot(q,v)/d;
  float u=clamp(t,0.,1.);
  float bow=u*(1.-u);
  float side=dot(q,vec2(-v.y,v.x))+.14*d*bow*v.x;
  float width=.006+.009*exp(-16.*bow);
  float dist=length(vec2(side,(t-u)*d));
  if(dist>.12) return vec3(0.);
  float tip=length(p-ends.zw);
  float glow=gleam(dist/.024)+gleam(tip/.048);
  float edge=1.-smoothstep(width-pixel,width+pixel,dist);
  float bead=1.-smoothstep(.016-pixel,.016+pixel,tip);
  float streak=line(side-.002,.0025)*edge+line(tip-.012,.0025);
  float start=smoothstep(.87,1.04,length(q)/radius);
  return (vec3(.19,.71,1.)*(.23*glow+.61*edge+.38*bead)+vec3(.88,.94,1.)*.93*streak)*start;
}
#else
uniform vec3 album;
uniform sampler2D juiceMap;
uniform bool hasJuice;
float dust(vec2 p) {
  vec2 grid=(p+time*vec2(-.004,.007))*4.5;
  vec2 cell=floor(grid);
  vec3 seed=fract(cell.xyx*vec3(.1031,.103,.0973));
  seed+=dot(seed,seed.yzx+33.33);
  seed=fract((seed.xxy+seed.yzz)*seed.zyx);
  vec2 centre=.21+.58*seed.xy+.09*sin(time*vec2(.39,.24)+seed.yz*6.28);
  float radius=mix(.012,.064,seed.z*seed.z);
  return spot((fract(grid)-centre)/radius)*(.21-.17*seed.z)*smoothstep(.25,.67,seed.y);
}
vec3 room(vec2 p, vec4 glow) {
  // The sky hides the wall, and the table ends at its far edge. Work out only what shows.
  vec3 wall=vec3(0.), table=vec3(0.);
  if(p.y>.07 && air<1.){
    vec2 lamp=(p-vec2(-.12,.52))*vec2(1.95,1.54);
    wall=vec3(.024,.02,.031)+vec3(.22,.129,.072)*spot(lamp);
    wall+=vec3(.11,.078,.044)*spot(lamp*2.)+glow.rgb*.27;
    wall+=honey*dust(p)*spot(lamp*.72);
    wall+=sky*.039*spot((p-vec2(.36,1.16))*vec2(2.,3.));
  }
  float y=p.y+.054;
  float x=p.x/(1.-min(0.,y)*1.6);
  if(p.y<(air>0.?.65:.145)){
    vec3 hash=fract(floor(p.xyx*vec3(520.,1100.,520.))*vec3(.1031,.103,.0973));
    hash+=dot(hash,hash.yzx+33.33);
    float stone=fract((hash.x+hash.y)*hash.z)-.5;
    vec3 pool=texture(lightMap,lightUV(vec2(x,.07))).rgb;
    pool+=texture(lightMap,lightUV(vec2(x,.25))).rgb*.38;
    if(hasJuice && abs(x)<.54 && y<.2){
      vec2 base=vec2(x+.5,.009);
      vec4 syrup=texture(juiceMap,base)+texture(juiceMap,base+vec2(.019,.006))+texture(juiceMap,base-vec2(.019,.003));
      pool+=syrup.rgb*(.37/max(.68,syrup.a))*gleam(x*1.3)*(1.-smoothstep(.48,.54,abs(x)));
    }
    table=vec3(.048,.041,.047)+honey*.14*gleam(x*1.9)*gleam(y*4.);
    table+=(.79*pool+.055*honey)*gleam(y*7.)*(.87+.11*stone);
    table+=honey*.17*line(abs(x)-.42,.016)*gleam(y*10.);
    table*=1.-.86*spot(vec2(p.x*1.92,y*22.));
    table+=(.022+.14*table)*stone;
  }
  vec3 c=mix(table,wall,smoothstep(.07,.145,p.y));
  c+=honey*.037*line(p.y-.107,.007)*gleam(x*.94);
  if(air>0.){
    vec3 openSky=night(p)+.17*glow.rgb;
    openSky+=table*.24*gleam(y*4.);
    c=mix(c,openSky,smoothstep(0.,1.,air));
  }
  return c+.009*(grain(gl_FragCoord.xy)-.5);
}
#endif

void main(){
  vec2 p=world;
  float x=abs(p.x);
  vec4 glow=texture(lightMap,lightUV(p));
#ifndef FRONT
  if(album.z>0.){
    vec2 q=(p-album.xy)/album.z;
    vec3 c=vec3(13.,9.,8.)/255.+(.14*honey+.23*glow.rgb)*spot(q*.82);
    outColor=vec4(c,1.);
    return;
  }
  vec3 c=room(p,glow);
  if(wave.z<1.){
    vec2 delta=p-wave.xy;
    float peak=smoothstep(0.,.085,wave.z)*(1.-smoothstep(.11,.64,wave.z));
    c+=(sqrt(radiance)+.19)*peak*(.38*spot(delta*1.73)+.55*spot(delta*3.7));
  }
  if(burst.z<2.2){
    float t=burst.z;
    vec2 d=p-burst.xy;
    float flood=smoothstep(-.02,.089,t)*(1.-smoothstep(.22,1.8,t));
    vec3 sun=mix(vec3(1.,.32,.13),honey,spot(d*2.2));
    c+=sun*flood*(.32*spot(d*1.22)-.06*spot(d*2.7)+.34*line(p.y+.045,.14)*gleam(p.x));
  }
  if(impact.y<.9){
    c+=vec3(1.,.69,.48)*impact.z*(.29*spot(p*vec2(1.49,1.42))+.43*spot(p*vec2(1.54,5.)));
  }
  if(x>.57 || p.y<-.12 || p.y>rimY+.1){
    outColor=vec4(c,1.);
    return;
  }
#endif
  float side=sign(p.x);
  float bow=sqrt(max(0.,1.-sq(x/.534)));
  vec3 warm=mix(honey,sky,smoothstep(-.44,.27,p.x));
  warm=mix(warm,mix(vec3(.72,.51,1.),vec3(.38,.85,1.),smoothstep(-.5,.5,p.x)),air);
  float low=-.043-.035*bow;
  float foot=low+.025;
  float turn=max(0.,.003-p.y);
  float wall=length(vec2(max(0.,x-.468),turn))-.052;
  float band=smoothstep(low,low+.019,p.y)*(1.-smoothstep(rimY-.013,rimY+.008,p.y));
  float shell=1.-smoothstep(-pixel,pixel,x-.48-.04*smoothstep(-.056,-.014,p.y));
  float lip=(p.y-rimY);
  vec3 light=vec3(0.);
#ifdef FRONT
  vec3 c=vec3(0.);
  float shade=0.;
  float rim=lip+(.033-lean.y*.31)*bow;
  if(meter.x>.0001 && abs(rim)<.11) {
    float head=meter.x-.50;
    float u=p.x-head;
    float end=max(-p.x-.50,u);
    float fill=1.-smoothstep(-pixel,pixel,length(vec2(max(0.,end),rim))-.008);
    float tip=spot(vec2(u,rim)/.014);
    vec3 nectar=mix(vec3(1.,.29,.045),vec3(1.,.77,.21),.52+.48*sin(9.*p.x+time*1.6));
    nectar=mix(nectar,mix(vec3(.42,.87,1.),vec3(1.,.49,.095),meter.z),air);
    float charge=.66+.23*meter.y+.37*meter.z;
    shade+=.82*fill;
    light+=nectar*charge*(fill+.35*line(rim,.021)*gleam(max(end,0.)/.02));
    light+=vec3(1.,.93,.8)*(.36*fill*line(rim-.003,.002)+tip*.7);
    light+=nectar*(.27+.42*meter.y)*spot(vec2(u,rim)/.034);
    light+=honey*meter.z*line(rim,.024)*(1.-smoothstep(.49,.53,x));
  }
  if(meter.y>0.){
    float t=1.-meter.y;
    float head=meter.x-.5;
    float target=rimY-.033*sqrt(max(0.,1.-sq(head/.534)));
    vec2 glint=mix(spark,vec2(head,target),smoothstep(0.,1.,t));
    glint.x+=.064*sin(t*3.14159)*sign(head-spark.x);
    vec2 q=p-glint;
    float fade=smoothstep(.02,.18,t)*(1.-smoothstep(.87,1.,t));
    light+=fade*(vec3(1.,.85,.57)*spot(q/.009)+honey*.38*spot(q/.024));
  }
  // The middle of the pane is clear.
  if(x>.2 || p.y<.05 || p.y>rimY-.21){
    float base=p.y-low;
    float behind=smoothstep(.115,.54,glow.a);
    float strip=x+side*lean.x*bow-.008*behind;
    float reflection=.013*gleam((strip-.385)/.07)+.064*gleam((strip-.445)/.021);
    reflection+=.25*line(strip-.46,.003+.004*behind)+.06*line(strip-.466,.002);
    reflection*=.27+.73*gleam((p.y-.87)/.52);
    light+=warm*reflection*band*(1.-.82*behind);
    light+=warm*band*gleam((p.y-.99)/.23)*(.13*line(strip-.439,.012)+.07*line(strip-.419,.004));
    light+=warm*.035*gleam((strip-.414)/.027)*band;
    light+=warm*(.62*line(base-.008,.0023)+.21*line(base-.014,.002))*shell;
    light+=(.16*warm+.66*glow.rgb)*line(p.y-foot-.016,.005)*shell;
    light+=warm*(.32*line(wall+.002,.002)+.21*line(wall+.013,.0016))*band;
    shade+=.39*line(base-.022,.007)*shell;
    shade+=.22*line(wall+.022,.005)*band;
  }
  if(air>0.) light+=ribbon(p,bands[0],reach.x)+ribbon(p,bands[1],reach.y);
  if(wave.z<1.){
    float v=length(p-wave.xy)-.08-1.32*wave.z;
    float strength=smoothstep(0.,.14,wave.z)*(1.-smoothstep(.34,.91,wave.z));
    light+=strength*(sqrt(radiance)+.21)*(.17*line(v,.033)+.31*line(v,.004)+.08*line(v+.04,.13));
  }
  if(burst.z<1.){
    float t=burst.z;
    vec2 d=p-burst.xy;
    float r=length(d);
    float v=r-t*1.71;
    float f=smoothstep(0.,.12,t)*(1.-smoothstep(.31,.94,t));
    vec3 pearl=.73+.27*cos(4.*d.x+3.*d.y+vec3(0.,1.6,3.3));
    light+=pearl*f*(.18*line(v,.017)+.24*line(v,.004)+.09*line(v+.045,.079));
    light+=honey*smoothstep(0.,.023,t)*(1.-smoothstep(.037,.083,t))*spot(d*7.)*.31;
    light+=honey*f*band*shell*(.4*line(wall,.036)+.45*line(rim,.032));
  }
  if(impact.y<.9){
    float lift=max(0.,impact.y-.16);
    float fall=lift*(1.65-1.3*lift);
    vec2 grid=vec2(p.x/(1.+.34*lift),p.y-fall)*vec2(31.,17.);
    vec2 h=vec2(grain(floor(grid)),grain(floor(grid).yx+7.));
    vec2 q=fract(grid)-.17-.66*h;
    float dust=spot(q*vec2(15.,22.))+.18*spot(q*6.);
    float plume=spot(vec2(p.x*1.7,(p.y-fall)*5.));
    light+=vec3(1.,.78,.52)*dust*plume*h.x*smoothstep(0.,.08,lift)*(1.-smoothstep(.23,.7,lift));
    light+=impact.z*vec3(1.,.74,.52)*gleam((p.y+.012)/.095)*gleam(p.x*1.94)*.34;
  }
  if(eclipse.z>0. && eclipse.z<1.){
    float t=eclipse.z, power=smoothstep(0.,.16,t)*(1.-smoothstep(.79,1.,t));
    vec2 q=(p-eclipse.xy)/max(.001,.106*power);
    float d=length(q);
    vec2 dir=q/max(.001,d);
    float angle=9.*log(.3+d)+t*16.;
    vec2 swirl=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*dir;
    vec3 arc=mix(vec3(.41,.61,1.),vec3(1.,.44,.12),.5+.5*swirl.x);
    float ring=length(vec2(q.x,q.y*2.+q.x*.42));
    shade=max(shade,power*(.46+.54*(1.-smoothstep(.97,1.,d))));
    light*=1.-power;
    light+=power*(arc*(gleam((d-1.15)*5.)+.41*gleam((d-1.35)*1.4))
      +vec3(1.,.89,.75)*line(d-1.,.037)
      +arc*(.67*gleam((ring-2.2)*4.)+.12*gleam((ring-2.2)*1.2))*(.7+.3*swirl.y));
  }
#else
  float rim=lip-(.033-lean.y*.31)*bow;
  float shade=0.;
  float vessel=band*shell;
  c+=vessel*(.018*sky+glow.rgb*.27);
  c+=vessel*mix(honey,warm,air)*.11*spot((p-vec2(-.05,.3))*vec2(2.9,2.7));
  c+=vessel*(.092*warm+.28*glow.rgb)*gleam((wall+.024)/.052);
  c*=1.-.63*gleam((wall+.011)/.008)*band;
  light+=(.54*warm+.46*glow.rgb)*line(wall+.019,.003)*band;
  light+=warm*(.53*line(wall,.003)+.26*line(wall+.009,.002))*band;
  light+=shell*(.19*warm+.53*glow.rgb)*line(p.y+.005,.004);
  light+=shell*(.13*warm+.66*glow.rgb)*line(p.y-.013*bow,.008);
  light+=shell*(.31*warm+glow.rgb)*line(p.y-foot,.016);
#endif
  if(abs(lip)<.17){
    float across=1.-smoothstep(.528,.535,x);
    float flare=.35+.71*gleam((x-.419)/.067)+.38*gleam((p.x+.22)/.095);
    light+=warm*across*flare*(.99*line(rim-.008,.0026)+.23*line(rim,.009)+.66*line(rim+.008,.002));
    light+=warm*flare*.59*spot(vec2((x-.522)/.012,lip/.018));
    shade+=across*.55*line(rim+.002,.006);
  }
#ifdef FRONT
  // Let the front lip pass over a face like tinted glass, even with a full meter.
  if(abs(rim)<.17){
    float behindRim=1.-.985*smoothstep(.71,.99,texture(neighbours,lightUV(p)).a)*gleam(rim/.06);
    shade*=behindRim;
    light*=behindRim;
  }
  if(aim.z>0. && abs(p.x-beam.x)<aim.z+.14 && p.y<max(beam.y,aim.y+aim.z)+.05){
    vec2 q=p-aim.xy;
    float axis=p.x-beam.x;
    float rise=sqrt(max(0.,sq(aim.z)-sq(aim.x-beam.x)));
    float height=q.y-rise;
    vec3 gold=vec3(1.,.82,.5)*handAlpha();
    float shaft=smoothstep(-.04,.04,height)*(1.-smoothstep(beam.y-.02,beam.y+.02,p.y));
    light+=gold*shaft*(.16*line(axis,.003)+.081*gleam(axis/.016));
    // The lower arc of the arriving drop runs down to the point of contact.
    float curve=length(vec2(axis,height))-aim.z;
    float arc=spot(q/(.016+.82*aim.z))*(1.-smoothstep(-.01,.02,height));
    light+=gold*arc*(.65*line(curve,.003)+.18*gleam(curve/.017));
    light+=vec3(1.,.94,.81)*handAlpha()*(.88*spot(q/.009)+.32*spot(q/.031));
  }
#endif
  outColor=vec4(c*(1.-shade)+light,
#ifdef FRONT
    shade
#else
    1.
#endif
  );
}
