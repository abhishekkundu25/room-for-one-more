in vec2 contour;
flat in vec4 motion;
in vec3 normal;
in vec3 local;
in vec2 world;
flat in vec4 dye, bits, mould, eyes, face, join, nextDye, nextBits, nextShape, lips;
flat in vec3 body;

float spot(vec2 p){ return exp(-dot(p,p)); }

uniform float gaze;
vec2 expression(vec2 p, vec3 n) {
  // Follow the bulge, but stay upright as the mould rolls.
  p+=.09*(n.xy-p)*(1.-motion.z);
  if(join.z==0.) p+=.32*motion.z*join.xy;
  p-=face.xy*gaze*(1.-.78*motion.z)+vec2(0.,eyes.z);
  return p;
}

vec3 features(vec3 color, vec2 p, vec2 upright) {
  if(abs(p.x)>.72 || abs(p.y)>.5) return color;
  float unit=pixel/body.z;
  float side=p.x<0. ? -1. : 1.;
  vec3 ink=vec3(.048,.027,.048)+.044*color;
  if(lips.x>0. && abs(p.x)<.27){
    // Curve the chin inward where pressure has carried it close to a contact.
    float inset=smoothstep(.31,.69,dot(local.xy,local.xy));
    vec2 chinPoint=mix(p,upright,.54*inset);
    float smile=lips.y, open=lips.z;
    float small=smoothstep(.009,.023,unit);
    float span=.095+.054*abs(smile)-.016*open+.018*small;
    float t=min(1.,abs(chinPoint.x)/span);
    float bend=smile*(.084-.026*open)*(t*t-.54);
    float width=max(.022+.011*small,.68*unit);
    float chin=open*(1.-abs(smile));
    float thick=width+open*(.084-.01*abs(smile))*(1.-t*t*(1.-chin));
    vec2 q=vec2(max(0.,abs(chinPoint.x)-span*(1.-chin)),chinPoint.y+.22+.067*chin-bend);
    float d=length(q)-thick;
    float aa=max(.006,.65*unit);
    vec3 lip=ink+open*vec3(.43,.086,.079)*spot((q+vec2(0.,.094))*vec2(11.,25.));
    color=mix(color,lip,lips.x*(1.-smoothstep(-aa,aa,d)));
  }
  p.x-=side*eyes.x*(1.-.09*abs(face.x)-.17*motion.z);
  p.x/=1.-.18*max(side*face.x,0.);
  p.y+=side*face.x*face.y*.033-.031*max(lips.y,0.)*lips.x;
  float size=max(eyes.y,1.48*unit);
  float lid=face.z*(1.-max(0.,side*face.w));
  p/=size;
  float aa=max(.04,unit/size*.64);
  float h=mix(max(.16,aa*.82),1.23,lid);
  float slope=eyes.w*side*p.x;
  p.y-=.52*slope;
  p.y+=(1.-lid)*(.32-.76*max(lips.y,0.)*lips.x)*(1.-p.x*p.x);
  // Keep a closed eye intact as the upper lid descends.
  float cut=smoothstep(.12,.53,lid)*(.74*abs(eyes.w)-.28*slope);
  float d=max(length(p/vec2(.87,h))-1.,p.y-h+cut);
  ink+=.86*smoothstep(.34,.8,lid)*(1.-smoothstep(.23-aa,.23+aa,length(p-vec2(-.21,.4)+face.xy*.16)));
  return mix(color,ink,1.-smoothstep(-aa,aa,d));
}

// Bubbles rise in separate currents behind the iridescent band.
vec3 ripen(vec3 c, vec2 p, float clock, float ripe, float z){
  float r=length(p);
  vec3 gold=vec3(1.,.57,.15);
  vec3 fire=.5+.5*cos(4.*p.x+2.*p.y+.24*clock+vec3(0.,2.1,4.2));
  float band=exp(-62.*(r-.68)*(r-.68));
  c+=ripe*(.27*fire*band+.28*gold*spot(p*1.8)+.21*gold*exp(-50.*(z-.38)*(z-.38)));
  if(ripe>=.75){
    vec2 grid=p*2.52;
    grid.y-=clock*(.135+.12*fract(floor(grid.x)*.618));
    vec3 seed=ijHash(floor(grid));
    float size=(.135+.118*seed.z)*(.8+.34*p.y);
    vec2 q=(fract(grid)-.5-.34*(seed.xy-.5))/size;
    float d=length(q);
    float wet=smoothstep(.32,.56,r)*smoothstep(.37,.78,z);
    c+=gold*(.14+.08*sin(clock*.69))*band;
    c=mix(c,c*.53+.24*fire,wet*(1.-smoothstep(.81,1.2,d)));
    c+=wet*(vec3(1.,.85,.64)*exp(-14.*(d-.74)*(d-.74))*(.19-.32*q.y)
      +spot((q-vec2(-.28,.39))*3.9)*.65);
  }
  return c;
}

void main() {
  vec3 n=normalize(normal);
  float z=max(n.z,0.);
  vec2 q=(world-body.xy)/body.z;
  if(join.w==3.) q.y+=.052*(1.-smoothstep(.28,1.,body.y))/body.z;
  vec3 bounce=texture(lightMap,lightUV(world+.38*body.z*n.xy)).rgb;
  float melt=join.z;
  vec3 syrup=dye.rgb;
  float neck=0., fuse=smoothstep(.53,.97,melt);
  vec3 joint=local;
  vec2 center=body.xy;
  vec2 lightUVs=q;
  if(melt>0.){
    vec2 axis=normalize(join.xy+vec2(1e-7));
    float along=dot(q-.5*join.xy/body.z,axis);
    float ripple=.08*sin(9.*q.y+5.*q.x+7.*melt);
    float spread=smoothstep(-.28,.21,along+1.85*melt-.43+ripple);
    syrup=mix(syrup,nextDye.rgb,mix(spread,1.,fuse));
    neck=smoothstep(-.92*melt,.12,along)*smoothstep(0.,.54,melt);
    n=normalize(mix(n,vec3(q-axis*dot(axis,q),local.z+.1),neck));
    // Both halves see one continuous interior before the solver changes the slot.
    vec2 offset=.5*join.xy/body.z;
    vec2 arm=q-offset;
    float h=dot(arm,offset)/max(.0001,length(arm));
    h=sqrt(h*h+.038*dot(offset,offset));
    float radius=h+sqrt(max(.1,1.-dot(offset,offset)+h*h));
    joint.xy=arm/radius;
    joint.z=sqrt(max(0.,1.-dot(joint.xy,joint.xy)));
    center+=.5*join.xy*fuse;
    lightUVs=mix(q,arm*nextShape.x,fuse);
    vec2 slope=joint.xy-.27*axis*dot(axis,joint.xy);
    n=normalize(mix(n,vec3(slope,joint.z*radius*nextShape.x),fuse));
    z=max(n.z,0.);
  }
  float path=mix(local.z,joint.z,fuse)*(1.15+.34*n.y);
  float squeeze=smoothstep(.09,.64,motion.x);
  path*=1.-.21*squeeze;
  vec3 trans=pow(max(syrup,vec3(.002)),vec3(.45+path));
  // One lamp behind the jar. A deep pile filters it on the way down.
  vec2 source=vec2(-.17,.68)-center;
  float lamp=spot(source*vec2(2.95,2.45));
  float side=smoothstep(.26,.52,abs(world.x));
  float above=texture(lightMap,lightUV(center+body.z*vec2(-.42,1.36))).a;
  float cover=smoothstep(.12,.62,above)*smoothstep(.06,.27,rimY-center.y);
  float floorLight=exp(-max(0.,world.y)*13.);
  float light=1.-.115*cover+.09*lamp+.09*side+.055*floorLight;
  vec2 focus=vec2(.07-.27*source.x,-.52-.10*source.y);
  vec2 sway=clamp(motion.yx,vec2(-.64),vec2(.64));
  focus+=vec2(-.38,.29)*sway*(1.-fuse);
  float through=spot((lightUVs-focus)*vec2(1.23,2.15));
  float edge=pow(max(0.,1.-z),4.);
  float cloud=mix(dye.w,nextShape.y,fuse);
  vec3 c=trans*(.46-.18*n.y+.46*through)+syrup*(.15+.17*cloud);
  c+=through*through*sqrt(syrup)*.29;
  c+=vec3(.36,.27,.25)*cloud*(.6+.4*n.y);
  c+=bounce*(.09+edge*.34);
  // Read across the real contact face, then spread the transmitted colour under the skin.
  vec2 rim=body.xy+contour;
  vec2 across=lightUV(rim+.21*body.z*n.xy);
  vec2 tangent=vec2(-n.y,n.x)*body.z*.10;
  vec4 wet=.5*texture(neighbours,across);
  wet+=.25*(texture(neighbours,across+tangent)+texture(neighbours,across-tangent));
  float rail=abs(rim.x)-.504;
  float glass=exp(-rail*rail*780.)*(1.-smoothstep(rimY,rimY+.02,rim.y));
  float thin=(1.-smoothstep(.18,.76,z))*(1.-cloud);
  vec3 reflection=wet.rgb*(.46+.34*sqrt(syrup))+vec3(.88,.78,.65)*glass;
  c+=reflection*thin*.43;
  float s=sin(mould.w), co=cos(mould.w);
  vec3 inner=n;
  inner.xy=mat2(co,-s,s,co)*n.xy;
  vec2 upright=mat2(co,s,-s,co)*local.xy;
  vec2 pose=expression(mix(q,upright,.58*(1.-motion.z)),n);
  vec2 eyeDistance=vec2(abs(pose.x)-eyes.x,pose.y);
  float veil=spot(eyeDistance*vec2(5.9,5.5));
  float clock=nextBits.w<0.?time*(1.+nextBits.x)+nextBits.y:time;
  vec3 old=mix(insideJelly(c,local,inner,bits.w,bits.rgb,mould.z,clock),c,.62*veil);
  if(lips.w>0.){
    vec2 cheek=eyeDistance-vec2(.077,-.172);
    float heat=spot(cheek*vec2(4.2,6.5))+.34*spot(cheek*vec2(2.3,3.4));
    vec3 warmth=.16*sqrt(syrup)+vec3(.46,.05,.015)-old*vec3(0.,.22,.12);
    old+=lips.w*heat*z*warmth*(.62+.55*through+.37*syrup.b);
  }
  if(melt>.53){
    vec3 fresh=insideJelly(c,joint,n,nextBits.w,nextBits.rgb,nextShape.z,time);
    c=mix(old,fresh,fuse);
  }else c=old;

  // A large softbox, its two panes, a strip on the right and a warm kicker below.
  float tilt=mix(.29*sin(mould.w)+.42*(mould.z-.5),.42*(nextShape.z-.5),fuse);
  vec2 lightDir=vec2(-.38+.22*tilt,.625+.17*tilt)-.18*center+lean*1.7;
  vec2 delta=n.xy-lightDir;
  float angle=.41+tilt;
  vec2 windowUV=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*delta;
  windowUV.y-=.86*windowUV.x*windowUV.x;
  windowUV.x*=1.-.75*windowUV.y;
  float blur=.018+mix(mould.y,nextShape.w,fuse)*.41+pixel/body.z*.55;
  blur*=1.-.32*squeeze;
  if(join.w==5.) blur+=.046;
  float cut=mix(mould.z,nextShape.z,fuse);
  vec2 box=abs(windowUV)-vec2(.135+.084*cut,.081+.026*(1.-cut));
  float pane=1.-smoothstep(-blur,blur,max(box.x,box.y));
  pane*=1.-.86*smoothstep(.19,.64,cut)*(1.-smoothstep(.004,.01+blur,abs(windowUV.x+.05)));
  float large=smoothstep(.09,.157,body.z/mix(1.,nextShape.x,fuse));
  float pearl=spot(windowUV*vec2(8.,13.));
  vec3 spec=vec3(.84,.89,1.)*(mix(1.04*pearl,.63*pane,large)+.15*spot(windowUV*vec2(3.,5.)));
  spec+=large*(.18+.6*cut)*spot((n.xy-(lightDir+vec2(.22,.135)))*37.);
  spec+=vec3(.98,.87,.69)*(.54*spot((n.xy-vec2(.79,.32))*vec2(19.,4.5))+
      .68*spot((n.xy-vec2(.42,-.83))*vec2(8.,30.)));
  c*=1.-.38*smoothstep(.34,.73,lightUVs.y);
  c+=.23*sqrt(syrup)*spot((lightUVs-focus+vec2(.04,.19))*vec2(1.6,6.));
  c*=light*(1.-.145*cover*(1.-syrup));
  c+=through*through*(.14*sqrt(syrup)+.07*syrup);
  c+=syrup*(side*.055+floorLight*.12);
  c+=syrup*(.17*squeeze+.16*motion.w+.11*motion.z)*through;
  spec*=1.-.86*veil;
  c+=spec*(1.-.51*c)*(1.+.21*squeeze);
  c=mix(c,.34*syrup+.18*bounce,(1.-smoothstep(.12,.44,z))*.79);
  // A thinner path near the exit gives a band of more concentrated light.
  float facing=dot(n.xy,normalize(source+vec2(.0001)));
  float band=exp(-42.*(z-.44)*(z-.44))*smoothstep(.12,.94,-n.y+.26*facing);
  float skim=exp(-56.*(z-.20)*(z-.20))*smoothstep(.0,.91,facing);
  c+=mix(sqrt(syrup),syrup,.42)*(.32*band*(.61+.41*light)+.46*skim);
  c+=edge*(vec3(.39,.35,.37)+.66*syrup)*(.25+.72*abs(n.y));
  c+=reflection*thin*.32;
  vec3 starlight=mix(vec3(.65,.5,1.),vec3(.39,.89,1.),.5+.5*n.x);
  c+=air*(starlight*(.35*edge+.27*skim+.12*band)+.12*through*sqrt(syrup)+.17*spec);
  c*=1.-.73*(1.-fuse)*smoothstep(.32,.8,wet.a)*(1.-smoothstep(.03,.245,z));
  c=mix(c,syrup*(.88-.3*n.y)+.16,neck*(1.-fuse));
  if(join.w>3.){
    float halo=exp(-46.*(z-.22)*(z-.22));
    c+=vec3(.78,.93,1.)*(.38*halo+.27*edge)*(join.w-3.);
  }
  if(wave.z<1.){
    float front=length(world-wave.xy)-.08-1.32*wave.z;
    float hit=exp(-front*front*86.)*(1.-wave.z);
    c+=hit*(sqrt(syrup)*.34+(.64*edge+.31*skim)*radiance);
  }
  c+=impact.z*(.18+.48*edge)*sqrt(syrup)*exp(-world.y*1.5);
  float pulse=(nextDye.w+.88*fuse)*spot(lightUVs*1.75)+neck*melt*.67*(1.-fuse);
  c+=syrup*pulse*.55;
  c/=1.+.14*max(0.,max(c.r,max(c.g,c.b))-1.);
  if(join.w<0.){
    // Carry the contact light around the shoulder of just the first jelly.
    float width=min(body.z,.045+.52*aim.z);
    float arc=spot((rim-aim.xy)/width);
    float pool=spot((world-aim.xy)/(width*1.38));
    c+=vec3(1.,.86,.59)*handAlpha()*(.94*arc*exp(-6.*z*z)+.23*pool);
  }
  if(nextBits.w<0.) c=ripen(c,upright,clock,-nextBits.w,z);
  float fade=smoothstep(.67,.99,melt);
  float aa=clamp((1.-length(local.xy))*body.z/pixel+.45,0.,1.);
  if(join.w==0.) aa*=handAlpha();
  if(nextBits.w<0. && nextBits.z>0.){
    float t=burst.z;
    vec2 p=upright;
    float r=length(p);
    float a=atan(p.y,p.x+.0001);
    float seam=sin(5.*a+3.*r)+.48*sin(8.*a-1.7*r);
    float lip=r-.27*r*seam-.046*sin(19.*p.y-3.*p.x)-max(0.,t-.012)*8.8;
    float pull=smoothstep(-.21,.05,t);
    vec3 strand=.5+.5*cos(a*2.+r*3.+vec3(0.,2.1,4.2));
    c=mix(c,strand*1.18+.12,pull*smoothstep(.3,.57,r)*.67);
    // Let the smile dissolve as a whole before a single petal opens.
    fade=smoothstep(-.058,-.008,t);
    c+=vec3(1.,.58,.16)*fade*spot(p*2.6)*.49;
    if(nextBits.z>1.){
      c+=exp(-220.*lip*lip)*vec3(1.,.85,.58);
      aa*=smoothstep(-.048,.037,lip)*(1.-smoothstep(.065,.166,t));
    }
  }else if(burst.z<.95 && burst.z>=0.){
    float v=length(world-burst.xy)-burst.z*1.71;
    c+=vec3(1.,.63,.29)*(.11+.58*edge)*exp(-v*v*33.)*(1.-burst.z);
  }
  c=mix(features(c,pose,upright),c,fade);
  outColor=vec4(c,aa);
}
