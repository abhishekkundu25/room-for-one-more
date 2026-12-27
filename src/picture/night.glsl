vec2 space(vec2 p) {
  return (p-vec2(0.,.7))*(still?1.:1.+.26*(1.-air)+.31*impact.x);
}

#ifdef CLOUDS
uniform sampler2D mist;
float cloud(vec2 p) {
  vec2 f=fract(p);
  return texture(mist,(floor(p)+f*f*(3.-2.*f)+.5)/256.).r;
}

in vec2 world;
void main() {
  vec2 p=space(world);
  vec2 q=p+vec2(.016,-.023)*time;
  mat2 turn=mat2(1.76,1.23,-1.23,1.76);
  vec2 uv=q*2.4+vec2(36.,17.);
  float a=cloud(uv), b=cloud(turn*uv);
  uv=turn*turn*uv+vec2(a,b)*1.8;
  float noise=.26*a+.25*b+.21*cloud(uv)+.14*cloud(turn*uv);
  uv=turn*turn*uv;
  noise+=.09*cloud(uv)+.05*cloud(turn*uv);
  float ridge=p.y-.34*p.x+.18*sin(3.9*p.x-.2*time)+.8*(noise-.5);
  float misty=exp(-ridge*ridge*4.2);
  float dust=pow(max(0.,noise+.08),2.);
  vec3 violet=vec3(.43,.19,.81), blue=vec3(.08,.60,.97);
  vec3 sky=vec3(.017,.022,.083)+vec3(.08,.14,.31)*dust;
  vec3 hue=mix(violet,blue,smoothstep(-.44,.57,p.x+.56*p.y+noise-.47));
  sky+=hue*(.07+misty)*dust*.97;
  sky+=vec3(.26,.21,.43)*exp(-ridge*ridge*18.)*dust*dust;
  outColor=vec4(sky,1.);
}
#else
uniform sampler2D clouds;
vec3 skySeed(vec2 cell) {
  vec3 s=fract(cell.xyx*vec3(.1031,.103,.0973));
  s+=dot(s,s.yzx+33.33);
  return fract((s.xxy+s.yzz)*s.zyx);
}

vec3 stars(vec2 grid,float size) {
  vec3 h=skySeed(floor(grid));
  vec2 q=fract(grid)-.18-.64*h.xy;
  float bright=pow(h.z,8.);
  float r2=dot(q,q);
  float blink=.8+.2*sin(time*(1.+h.y)+h.x*31.);
  float rad=max(.006+bright*.014,.55*pixel*size);
  float star=exp(-r2/(rad*rad));
  star+=bright*(.16*exp(-r2*310.)+.042*exp(-r2*73.));
  float crossLight=exp(-1.2e5*q.x*q.x-325.*q.y*q.y)+exp(-1.2e5*q.y*q.y-325.*q.x*q.x);
  star+=.46*bright*bright*crossLight;
  return mix(vec3(.61,.82,1.),vec3(1.,.84,.76),h.x)*star*h.z*blink;
}

vec3 night(vec2 world) {
  vec2 p=space(world);
  vec2 q=p+vec2(.016,-.023)*time;
  vec3 sky=texture(clouds,.5+.5*(world-frame.xy)*frame.zw).rgb;
  sky+=stars(q*13.1,13.1)*.78;
  sky+=stars((p+time*vec2(.033,-.026))*6.4,6.4)*1.24;
  return sky*(1.-.62*impact.x);
}
#endif
