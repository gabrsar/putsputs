#version 300 es
precision highp float;
uniform float gasStartRadius; // @slider -2 3.6 0.01 0.77
uniform float gasExpansion; // @slider -1.5 1.7 0.01 0.192
uniform float gasOrbitAmp; // @slider -0.825 1.375 0.01 0.21
uniform float gasOrbitSpeed; // @slider -4 4 0.01 0.18
uniform float gasVignette; // @slider -2.25 3.75 0.01 0.47
uniform float gasStarCoolR; // @slider -1.5 2.5 0.01 0.19
uniform float gasStarCoolG; // @slider -1.5 2.5 0.01 0.99
uniform float gasStarCoolB; // @slider -1.5 2.5 0.01 0.89
uniform float gasStarWhiteR; // @slider -1.5 2.5 0.01 0.89
uniform float gasStarWhiteG; // @slider -1.5 2.5 0.01 0.96
uniform float gasStarWhiteB; // @slider -1.5 2.5 0.01 1
uniform float gasHaloR; // @slider -1.5 2.5 0.01 1
uniform float gasHaloG; // @slider -1.5 2.5 0.01 0.76
uniform float gasHaloB; // @slider -1.5 2.5 0.01 0.27
uniform float motionVortexAmp; // @slider -6 6 0.01 0.84
uniform float motionVortexFreq; // @slider -12 20 0.1 2.6
uniform float motionVortexRate; // @slider -8 8 0.1 0.75
uniform float motionRosetteRate; // @slider -2 2 0.01 0.12
uniform float motionRosetteSway; // @slider -2.25 3.75 0.01 0.6
uniform float motionRosetteSwayRate; // @slider -4 4 0.01 0.34
precision highp int;
uniform vec3 iResolution;
uniform float iTime;
uniform sampler2D iAudio;
uniform vec4 iLook;
uniform vec4 iPulseTint; // dominant frequency RGB + attack envelope
uniform float espessura; // @slider 0.45 2 0.01 1
uniform float audioAmount; // @slider 0 1 0.01 0.72
// @choices Arranjo Original | Vórtice | Rosácea
uniform float Arranjo; // @slider 0 2 1 0
uniform float sceneZoom; // @slider 0.65 1.8 0.01 1
uniform float pulseColor; // @slider 0 1 0.01 1
uniform float bassScale; // @slider 0 3 0.05 1
uniform float midSwing; // @slider -3 3 0.05 1
out vec4 color;

// Motion Studies. Each numbered section defines a complete scene. The host integrates tempo and smooths the three bands.
const float TAU=6.2831853;
float t,px,low,mid,high;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
  q+=dot(q,q.yzx+19.19);
  return fract((q.x+q.y)*q.z);
}
float band(float u){return audioAmount*texture(iAudio,vec2(.004+.54*sq(fract(u)),.5)).r;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float pulse(float a){return .5+.5*cos(a);}
float bell(float d){return 1./(1.+d*d);}
float repeatDist(float x){return abs(fract(x+.5)-.5);}
// Integrate a narrow periodic stroke over the pixel, including partial periods.
float coverage(float x,float width,float footprint){
  float w=min(.48,width*espessura);
  float dx=max(.0001,footprint);
  vec2 q=x+w+vec2(-.5,.5)*dx;
  vec2 area=floor(q)*2.*w+min(fract(q),vec2(2.*w));
  return sat((area.y-area.x)/dx);
}
// Screen-space stroke for disconnected paths where adjacent fragments may
// belong to different primitives. Do not take derivatives across those seams.
float stroke(float d,float halfWidth){
  float w=halfWidth*espessura;
  return sat((w-abs(d))/px+.5)*min(1.,2.*w/px);
}
// Pair of decorrelated, trilinear density fields in each parcel of gas.
uvec4 s03bits(uvec4 x) {
  x=(x^(x>>16u))*2246822519u;
  x=(x^(x>>13u))*3266489917u;
  return x^(x>>16u);
}
vec2 s03dust(vec3 p) {
  uvec3 i=uvec3(ivec3(floor(p)));
  vec3 f=fract(p);
  f=f*f*(3.-2.*f);
  uvec4 keys=uvec4(0u,1u,9173u,9174u)+(i.x+i.y*9173u+i.z*239017u);
  uvec4 a=s03bits(keys),b=s03bits(keys+239017u);
  vec4 k=vec4(1.-f.x,f.x,1.-f.x,f.x)*vec4(vec2(1.-f.y),f.yy);
  vec4 u=mix(vec4(a>>16u),vec4(b>>16u),f.z);
  vec4 v=mix(vec4(a&65535u),vec4(b&65535u),f.z);
  return vec2(dot(u,k),dot(v,k))*(2./65535.)-1.;
}

// Integrate the near and far walls of an expanding, hollow ellipsoid.
// Dust stretches along shear lines, while smaller eddies curl its edge.
void s03shell(inout vec3 gas,inout float trans,vec2 p,float age,float serial) {
  float radius=gasStartRadius*exp2(gasExpansion*age);
  float life=smoothstep(.18,.35,radius)*(1.-smoothstep(1.35,2.75,radius));
  if(life<.001) return;
  float young=1.-smoothstep(.37,.81,radius);
  vec2 ctr=vec2(-.02-.06*young,.102+.205*young);
  vec2 uv=rot(-.16-.035*age)*(p-ctr)/radius;
  uv.y*=1.13;
  float dist=length(uv);
  if(dist>2.68) return;
  vec2 tide=s03dust(vec3(uv*1.58,serial*8.31+.027*age)+vec3(6.1,-3.9,1.72));
  vec2 filament=s03dust(vec3(uv*3.7+tide,.072*age-serial*3.21));
  uv+=.23*tide+.085*filament;
  uv.x+=.12*sin(4.5*uv.y-1.2);
  uv.y+=.22*cos(4.1*uv.x+1.35);
  float orbit=gasOrbitAmp*sin(gasOrbitSpeed*age);
  float motion=age+.14*mid*sin(.85*t);
  vec3 drift=vec3(.033*motion,-.031*motion,serial*13.+.022*motion);
  float gain=life*(1.+.28*low);
  vec2 upper=uv-vec2(-.26,.57);
  float crescent=exp(-dot(upper,upper)*1.15);
  float torn=smoothstep(.82,1.49,radius);
  float flank=smoothstep(-.24,.82,uv.x);
  float light=mix(.38+.28*flank+1.02*crescent,.10+.48*flank,torn);
  light+=1.36*exp(-5.*dot(uv+vec2(.96,-.25),uv+vec2(.96,-.25)))*(1.-torn);
  light=mix(light,.05+1.30*crescent+.21*flank,young);
  gain*=light*(.33+1.17*smoothstep(-.55,.58,tide.y+.53*filament.x))*(1.-smoothstep(1.75,2.68,dist));
  float optical=0.;
  for(int j=0;j<5;j++) {
    float z=float(j)*.42-.84;
    vec3 q=vec3(uv*(1.+z*.09)+vec2(z*orbit,.035*z),z);
    vec2 flatQ=q.xy;
    vec2 w=s03dust(q*vec3(1.84,1.84,1.23)+drift+vec3(13.8,5.3,4.9));
    q.xy+=.235*w;
    vec2 v=s03dust(vec3(mat2(3.,4.,-4.,3.)*q.xy,q.z*2.1)-drift.yzx+2.8);
    q.xy=mix(q.xy,flatQ,.14)+.113*v;
    vec2 r=s03dust(vec3(mat2(11.,-6.,6.,11.)*q.xy,q.z*4.2)+drift*2.4);
    q.xy=mix(q.xy,flatQ,.14)+.048*r;
    vec2 f=s03dust(vec3(mat2(-18.,28.,-28.,-18.)*q.xy,q.z*8.)-drift*3.);
    q.xy=mix(q.xy,flatQ,.13)+.022*f;
    vec2 h=s03dust(q*vec3(83.,83.,12.)+drift*4.);
    float d=length(q.xy)+(.26+.30*young)*z*z-1.01+.011*h.x+.076*cos(3.5*q.x-1.4*q.y);
    float vapor=bell((.56*w.y+.4*v.x+.3*r.y+.19*f.x+.12*h.y)*15.);
    float spread=.8+.2*espessura;
    float smoke=bell(d*2.45);
    float veil=bell(d*10.4/spread);
    float rim=bell(d*51./spread);
    float pockets=max(0.,.71+.92*w.y+.62*v.x+.46*r.y+.26*f.x+.16*h.y);
    float density=(.058*smoke+.172*veil+.32*rim)*pockets*pockets*(.68+1.46*vapor);
    density+=smoke*(.041+.169*bell((w.x+v.y*.47+r.x*.24+f.y*.105+h.y*.042)*28.));
    optical+=density*(1.-.41*z*z);
  }
  float depth=gain*optical;
  gas+=trans*vec3(.017,1.,.88)*depth;
  trans*=exp(-depth*.57);
}

// Random centers stay inside their own cells even when defocused.
vec3 s03stars(vec2 p,float index,float scale) {
  float z=fract(index/7.-t*.052);
  float depth=exp2(2.2*z);
  float grid=scale/depth;
  vec2 v=rot(index*2.41)*p*grid+vec2(index*13.+.065*t,index*29.);
  vec2 cell=floor(v);
  vec2 ctr=.12+.76*vec2(hash(cell),hash(cell+7.22));
  float seed=hash(cell-5.91);
  vec2 d=(fract(v)-ctr)/grid;
  float focus=(.00173+.0061*z*z)*(.78+.5*seed)*(.83+.17*espessura);
  float r2=dot(d,d)/(focus*focus+.28*px*px);
  float fade=smoothstep(0.,.18,z)*(1.-smoothstep(.81,1.,z));
  float twinkle=1.+(.09+.4*high)*sin(seed*71.+t*(1.+seed*3.));
  float luma=sq(focus)/(.28*px*px+sq(focus))*fade*twinkle;
  float shape=exp(-.86*r2)+.21*exp(-r2*.105)+.026*exp(-r2*.018);
  vec3 tint=mix(vec3(gasStarCoolR,gasStarCoolG,gasStarCoolB),vec3(gasStarWhiteR,gasStarWhiteG,gasStarWhiteB),smoothstep(.6,.98,hash(cell+31.)));
  return tint*(luma*shape*(.12+1.82*seed*seed));
}

// Edge-on equatorial belt and a small anamorphic diffraction streak.
vec3 s03belt(vec2 p) {
  float x=abs(p.x),y=abs(p.y);
  float halo=exp(-x*6.5-y*167.);
  float belt=0.;
  if(y<.22) {
    for(int j=0;j<4;j++) {
      float k=float(j);
      float scale=124.-20.*k;
      vec2 u=vec2(p.x,p.y+.022*k)*scale+vec2(t*(.24+.12*k),39.*k);
      vec2 i=floor(u);
      vec2 d=(fract(u)-.12-.76*vec2(hash(i),hash(i+17.6)))/scale;
      float a=hash(i-41.3);
      float size=(.00105+.00058*a+.00012*k)*espessura;
      float psf=size*size+.23*px*px;
      float gate=exp(-abs(p.y+.006*k*k)/( .007+.013*sq(k))-.67*k);
      belt+=gate*(.4+.95*a)*exp(-dot(d,d)/psf)*size*size/psf;
    }
  }
  vec3 dust=mix(vec3(.83,.76,.87),vec3(1.,.82,.39),exp(-7.*x));
  vec3 glow=vec3(gasHaloR,gasHaloG,gasHaloB)*(.32*halo+.38*exp(-x*23.-y*51.));
  glow+=vec3(1.,.87,.35)*exp(-sq(x/.032)-sq(y/.016))*.88;
  glow+=vec3(1.,1.,.8)*exp(-sq(x/.017)-sq(y/.009))*1.12;
  return glow+dust*(belt*2.45*exp(-.94*x*x));
}
vec3 scene03(vec2 p) {
  float aspect=iResolution.x/iResolution.y;
  vec2 centre=vec2(-.055*aspect,-.11);
  float framing=min(1.,.47+.57*aspect);
  p=(p-centre)/framing;
  vec3 gas=vec3(0.);
  float trans=1.;
  float serial=floor((t+2.)/10.);
  float age=t-serial*10.;
  for(int j=-1;j<=1;j++) {
    s03shell(gas,trans,p,age-10.*float(j),serial+float(j));
  }
  float d=gas.g*smoothstep(.0,.19,gas.g);
  vec3 nebula=vec3(.011,.015,.041);
  nebula+=vec3(.003,.124,.207)*(1.-exp(-d*5.));
  nebula+=vec3(.002,.92,.77)*(1.-exp(-d*1.59));
  nebula+=vec3(.42,.12,.11)*smoothstep(1.65,4.5,d);
  vec3 stars=vec3(0.);
  for(int j=0;j<7;j++) stars+=s03stars(p,float(j),10.4);
  float vignette=exp(-gasVignette*dot(p,p));
  return (nebula+stars*(1.29+.47*d))*vignette+s03belt(p);
}
void main(){
 px=2./iResolution.y;t=iTime;
 low=iLook.y*audioAmount;mid=iLook.z*audioAmount;high=iLook.w*audioAmount;
 vec2 p=(gl_FragCoord.xy-.5*iResolution.xy)*px;
  p /= sceneZoom;
  vec3 sound=iLook.yzw*audioAmount;
  float radius=length(p);
  p*=1.-.078*bassScale*sound.x;
  float turn=.055*midSwing*sound.y;
  if(Arranjo>.5 && Arranjo<1.5)turn+=motionVortexAmp*sin(motionVortexFreq*radius-motionVortexRate*iTime);
  else if(Arranjo>1.5){
    float sector=abs(mod(atan(p.y,p.x+1e-6)+motionRosetteRate*iTime,1.047198)-.523599);
    p=radius*(1.-.078*bassScale*sound.x)*vec2(cos(sector),sin(sector));
    turn+=motionRosetteSway*sin(motionRosetteSwayRate*iTime);
  }
  p=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*p;
 color=vec4(clamp(scene03(p),0.,1.),1.);
  vec3 lit=max(color.rgb,vec3(0.));
  float gleam=max(lit.r,max(lit.g,lit.b));
  if(Arranjo>.5 && Arranjo<1.5)lit=.23*lit+.77*gleam*mix(vec3(.08,.49,.72),vec3(.95,1.,1.),gleam);
  else if(Arranjo>1.5)lit=.32*lit+.68*gleam*mix(vec3(.72,.08,.43),vec3(1.,.76,.42),gleam);
  color.rgb=lit+sound.z*gleam*(1.-lit)*.36;
  float pulseLight=gleam;
  float tintWeight=pulseColor*audioAmount*iPulseTint.a*smoothstep(.025,.52,pulseLight);
  color.rgb=mix(color.rgb,iPulseTint.rgb*pulseLight,tintWeight);
}
