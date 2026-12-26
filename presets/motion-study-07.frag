#version 300 es
precision highp float;
uniform float ribbonOrbit; // @slider -0.875 0.925 0.01 0.092
uniform float ribbonDolly; // @slider -1.55 1.65 0.01 0.174
uniform float ribbonDollyCross; // @slider -0.75 1.25 0.01 0.16
uniform float ribbonAmbientBase; // @slider -0.45 0.75 0.001 0.032
uniform float ribbonAmbientRange; // @slider -3 5 0.01 1.13
uniform float ribbonBlueR; // @slider -1.5 2.5 0.01 0.136
uniform float ribbonBlueG; // @slider -1.5 2.5 0.01 0.33
uniform float ribbonBlueB; // @slider -1.5 2.5 0.01 1
uniform float ribbonMagentaR; // @slider -1.5 2.5 0.01 0.5
uniform float ribbonMagentaG; // @slider -1.5 2.5 0.01 0.042
uniform float ribbonMagentaB; // @slider -1.5 2.5 0.01 1
// @element-color 264
precision highp int;
uniform vec3 iResolution;
uniform float iTime;
uniform sampler2D iAudio;
uniform vec4 iLook;
uniform vec4 iPulseTint; // dominant frequency RGB + attack envelope
uniform float espessura; // @slider 0.45 2 0.01 1
uniform float audioAmount; // @slider 0 1 0.01 0.72
// @choices Arranjo Original | Contracorrente | Tear de luz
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
// Project a transverse ruling from two endpoints at different depths.
// The longitudinal coordinate is elevation (Y/Z) in the rig's local frame.
vec3 s07Ribbon(vec3 ray, float eye, float left, float right, float depth,
               float tilt, float count, float tint, float power, float fog) {
  float x=ray.x/max(.16,ray.z);
  float za=depth*(1.-tilt), zb=depth*(1.+tilt);
  float a=left-eye/za, b=right-eye/zb;
  float span=b-a;
  float u=(x-a)*sign(span)/max(.0005,abs(span));
  float f=clamp(u,-.14,1.14);
  float z=za*zb/max(.1,mix(zb,za,f));
  float n=count*u*z/zb;
  float footprint=max(.0001,length(vec2(dFdx(n),dFdy(n))));
  float outside=max(-n,n-count);
  float w=(.00245+.0012*inversesqrt(z))*footprint/px;
  float wire=coverage(n,w,footprint);
  float d=max(repeatDist(n),outside)/footprint*px;
  float exterior=max(0.,abs(x-.5*(a+b))-.5*abs(span));
  float edge=sat(.65+(w*espessura-outside)/footprint);
  edge*=1.-smoothstep(.003,.016,exterior);
  d=max(d,exterior);
  float bloom=.256*bell(d/.008)+.114*bell(d/.024)+.039*bell(d/.074);
  float field=bell(exterior/.15);
  vec3 tintRGB=mix(vec3(ribbonBlueR,ribbonBlueG,ribbonBlueB),vec3(ribbonMagentaR,ribbonMagentaG,ribbonMagentaB),smoothstep(.05,.58,tint));
  tintRGB=mix(tintRGB,vec3(1.,.038,.69),smoothstep(.53,.96,tint));
  tintRGB=elementColor(floor(n+.5),tintRGB);
  float shine=sat((power-.27)*.88);
  vec3 core=mix(tintRGB,vec3(.87,.98,1.),shine);
  float haze=.12+.15*fog+.10*sat(.01*footprint/px);
  float atten=power*clamp(1.23-.148*z,.42,1.12);
  return atten*(core*wire*edge*1.08+tintRGB*(bloom*sqrt(espessura)+field*haze));
}
vec3 scene07(vec2 p) {
  // The camera slips under a folded canopy twice on its way around the loop.
  float time=mod(t,10.4);
  float phase=TAU*(time-1.73)/5.2;
  float intro=smoothstep(.93,1.5,time)*(1.-smoothstep(2.2,3.18,time));
  float reprise=smoothstep(5.14,6.18,time)*(1.-smoothstep(7.33,8.27,time));
  float pass=.5+.5*cos(phase-3.67);
  float crossOver=smoothstep(.43,.995,pass)*smoothstep(2.76,3.92,time)*(1.-smoothstep(9.52,10.4,time));
  float turn=intro+reprise;
  float magenta=smoothstep(3.25,4.46,time)*(1.-smoothstep(7.61,9.86,time));
  float quiet=smoothstep(6.57,7.66,time)*(1.-smoothstep(7.66,8.65,time));
  float twist=turn+.055*mid;
  float orbit=ribbonOrbit*sin(phase)+.08*mid;
  float dolly=ribbonDolly*sin(phase)+ribbonDollyCross*crossOver;
  vec3 ray=vec3(p,1.86);
  ray.xy=rot(-.038*sin(phase))*ray.xy;
  ray.xz=rot(orbit)*ray.xz;
  ray.yz=rot(.066*sin(phase+.1))*ray.yz;
  ray.xy*=1.86;
  ray.z=max(.25,ray.z);
  // The two rails sweep through the same line of sight at the waist.
  float h=ray.y/ray.z+.11-.058*sin(phase)-.058*turn;
  float bend=h*inversesqrt(h*h+.012);
  float corner=sqrt(.054+h*h)-.162;
  float side=-.95-.68*h-.54*h*h+.52*crossOver+1.38*crossOver*corner;
  side+=(1.-turn)*(1.-crossOver)*(.10-1.30*h+1.26*h*h);
  float openSpan=1.71+.84*h+1.39*h*h+crossOver*(.96*corner+.072*h);
  side-=.14*turn*h;
  float throat=1.62*bend+.48*h+1.11*h*abs(h);
  float span=mix(openSpan,throat,twist);
  float z=1.+1.96*bell(h*3.7);
  float light=ribbonAmbientBase+ribbonAmbientRange*smoothstep(-.18,.64,h);
  light=mix(light,.30+.25*abs(h)+.065*bell(5.*h),crossOver);
  light=mix(light,.45+.82*bell((h-.19)*2.7),turn);
  light+=.65*low*bell(7.*h);
  float hue=.12+.45*bell(h*3.6)+magenta*.63+.18*high+(.12+.26*turn)*ray.x/ray.z;
  light*=1.-.64*quiet;
  vec3 col=s07Ribbon(ray,dolly,side,side+span,z,.21*sin(phase+.78)-.12,
                      35.,hue,light,.38);
  // The near sheet moves obliquely across the lens, keeping its own parallax.
  vec3 front=ray;
  front.xy=rot(-.89+.15*sin(phase))*front.xy;
  float y=front.y/front.z;
  float drift=.06*y+.022*y*y+.13*sin(phase);
  float nearPass=.96*crossOver+.72*turn;
  float coverageY=smoothstep(-2.32,.05,-y+1.18*crossOver);
  float blue=smoothstep(4.85,5.82,time)*(1.-smoothstep(7.66,9.76,time));
  float glow=(.14+1.10*crossOver+.79*turn)*nearPass*coverageY*(1.-.94*quiet);
  col+=s07Ribbon(front,dolly,drift-3.9,drift+3.9,1.13+.22*y*y,
                 -.06+.06*sin(phase),28.,.16+.77*blue+.11*high,glow,.18);
  col+=vec3(.011,.001,.019);
  col+=vec3(.09,.021,.20)*bell(3.*length(vec2(ray.x/ray.z-side, h)))*(.35+turn);
  return clamp(col*(1.-.06*dot(p,p))+.007*(hash(gl_FragCoord.xy)-.5),0.,1.);
}
void main(){
 px=2./iResolution.y;t=iTime;
 low=iLook.y*audioAmount;mid=iLook.z*audioAmount;high=iLook.w*audioAmount;
 vec2 p=(gl_FragCoord.xy-.5*iResolution.xy)*px;
  p /= sceneZoom;
  vec3 sound=iLook.yzw*audioAmount;
  p.x*=1.-.065*bassScale*sound.x;
  p.x+=.044*midSwing*sound.y*sin(3.*p.y+iTime);
  if(Arranjo>.5 && Arranjo<1.5){
    p.y*=sign(p.x);
    p.x+=.115*sin(3.2*p.y-.85*iTime);
  }else if(Arranjo>1.5){
    p.x=abs(p.x)*1.24-.74;
    p.y+=.21*sin(4.*p.x+iTime);
  }
 color=vec4(clamp(scene07(p),0.,1.),1.);
  vec3 lit=max(color.rgb,vec3(0.));
  float gleam=max(lit.r,max(lit.g,lit.b));
  if(!dynamicColors() && Arranjo>.5 && Arranjo<1.5)lit=.23*lit+.77*gleam*mix(vec3(.08,.49,.72),vec3(.95,1.,1.),gleam);
  else if(!dynamicColors() && Arranjo>1.5)lit=.32*lit+.68*gleam*mix(vec3(.72,.08,.43),vec3(1.,.76,.42),gleam);
  color.rgb=lit+sound.z*gleam*(1.-lit)*.36;
  float pulseLight=gleam;
  float tintWeight=pulseColor*audioAmount*iPulseTint.a*smoothstep(.025,.52,pulseLight);
  if(!dynamicColors())color.rgb=mix(color.rgb,iPulseTint.rgb*pulseLight,tintWeight);
}
