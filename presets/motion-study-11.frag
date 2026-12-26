#version 300 es
precision highp float;
uniform float laserBowFalloff; // @slider -3 5 0.01 0.86
uniform float laserFarBlur; // @slider -0.09 0.15 0.001 0.015
uniform float laserNearBlur; // @slider -0.09 0.15 0.001 0.013
uniform float laserFogFade; // @slider -4.5 7.5 0.01 0.7
uniform float laserBeamGain; // @slider -0.015 0.025 0.0001 0.00265
uniform float laserSkyLeftR; // @slider -1.5 2.5 0.01 0.009
uniform float laserSkyLeftG; // @slider -1.5 2.5 0.01 0.1
uniform float laserSkyLeftB; // @slider -1.5 2.5 0.01 0.099
uniform float laserSkyRightR; // @slider -1.5 2.5 0.01 0.078
uniform float laserSkyRightG; // @slider -1.5 2.5 0.01 0.004
uniform float laserSkyRightB; // @slider -1.5 2.5 0.01 0.037
// @element-color 166
precision highp int;
uniform vec3 iResolution;
uniform float iTime;
uniform sampler2D iAudio;
uniform vec4 iLook;
uniform vec4 iPulseTint; // dominant frequency RGB + attack envelope
uniform float espessura; // @slider 0.45 2 0.01 1
uniform float audioAmount; // @slider 0 1 0.01 0.72
// @choices Arranjo Original | Mercúrio | Dobra de coral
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
// Elevation of a sheet of fibres, with its two world-space partials.
vec3 s11Wave(vec2 v, vec4 phase, float bow, float swell) {
  vec4 a = vec4(2.5,-3.1,5.2,-6.6);
  vec4 b = vec4(8.1,12.7,4.3,16.4);
  vec4 theta = a*v.x + b*v.y + phase;
  vec4 amp = vec4(.056,.037,.025,.013);
  vec4 slope = amp*cos(theta);
  float crown = bow*exp(-laserBowFalloff*v.x*v.x);
  vec2 axis=vec2(-3.45,10.7);
  vec2 r=v-vec2(-.70,1.);
  float phase2=dot(axis,r)+3.14+.65*sin(1.365*t-1.24);
  float wave=swell*exp(-dot(r*r,vec2(2.35,4.2)));
  float value=wave*sin(phase2);
  vec2 gradient=axis*wave*cos(phase2)-vec2(4.7,8.4)*r*value;
  return vec3(dot(amp,sin(theta))+crown,dot(slope,a)-1.72*v.x*crown,dot(slope,b))+vec3(value,gradient);
}
vec3 scene11(vec2 p) {
  float lateral = smoothstep(-1.9,1.9,p.x);
  vec3 sky = mix(vec3(laserSkyLeftR,laserSkyLeftG,laserSkyLeftB),vec3(laserSkyRightR,laserSkyRightG,laserSkyRightB),lateral);
  float d = .585-p.y;
  if(d<.102)return sky;
  float u = t*1.365;
  vec4 phase=vec4(u-2.2,-u+3.0,u+1.1,-2.*u+1.);
  float bow=.035+.101*pulse(u-2.95);
  float swell=.093*sq(pulse(u-.87));
  float relief=1.+.12*low;
  float pitch=.069;
  float depth=1./d;
  float focus = smoothstep(.53,1.15,d);
  float blur=.00155+laserFarBlur*focus+laserNearBlur*(1.-smoothstep(.19,.460,d));
  float radius=sqrt(sq(.00185*espessura)+sq(.43*px)+sq(blur));
  vec3 light=vec3(0.);
  float aura=0.;
  // Perspective projection of short tangent segments. Window the segment
  // endpoints to integrate the lens footprint over each strand.
  float dz=.48*depth/25.;
  float start=.76-bow*exp(-laserBowFalloff*sq(p.x*depth));
  for(int i=0;i<25;i++) {
    float z=depth*start+(float(i)+.5)*dz;
    float x=p.x*z;
    vec3 h=s11Wave(vec2(x,z),phase,bow,swell)*relief;
    float f=d*z-1.+h.x;
    if(abs(f)>.110+2.*dz)continue;
    float dx=(fract(x/pitch)-.5)*pitch;
    vec2 delta=vec2(dx,f-h.y*dx);
    vec2 speed=vec2(p.x,d+h.z);
    float len=max(.045,length(speed));
    vec2 dir=speed/len;
    float dist=abs(dot(delta,vec2(dir.y,-dir.x)))/z;
    float along=dot(delta,dir)/z;
    float span=.5*dz*len/z;
    float edge = radius+.0008;
    float mask=smoothstep(-edge,edge,span-along)-smoothstep(-edge,edge,-span-along);
    mask*=1.-smoothstep(.055+2.*dz,.110+2.*dz,abs(f));
    float facing=abs(d+h.z+p.x*h.y);
    float crest=bell(facing/.22);
    float sparkle=.63+1.45*crest+.75*sat(.4+5.*h.x);
    float power=mask*sparkle*(.4+.6*clamp(1.2/len,.35,2.2));
    power*=1.+focus*(.23+.8*exp(-x*x));
    power*=.91+.22*pulse(29.3*(x-dx)+3.5*z-u);
    float beam = exp(-sq(dist/radius))*laserBeamGain*espessura/radius;
    float glow = bell(dist/(.008+1.24*radius))*(1.-smoothstep(.034,.076,dist));
    light+=elementColor(floor(x/pitch),vec3(.124,.61,.425))*(power*(beam+.10*glow)*(.64+mid*.4));
    aura+=power*glow*(1.+1.4*crest*focus);
    aura+=2.9*mask*glow*focus*crest*exp(-5.8*sq(x+.55))*swell/.093;
  }
  float fog=smoothstep(.146,.52,d)*exp(-laserFogFade*max(d-.73,0.));
  vec3 floorColor = mix(vec3(.033,.099,.159),vec3(.109,.049,.135),lateral);
  vec3 bg=mix(sky,floorColor,smoothstep(.108,.368,d));
  bg+=vec3(.016,.019,.022)*smoothstep(.40,.97,d);
  vec3 rgb=light*fog + vec3(.0,.045,.036)*aura*fog;
  return bg + 1.-exp(-rgb) + (hash(gl_FragCoord.xy)-.5)*.012;
}
void main(){
 px=2./iResolution.y;t=iTime;
 low=iLook.y*audioAmount;mid=iLook.z*audioAmount;high=iLook.w*audioAmount;
 vec2 p=(gl_FragCoord.xy-.5*iResolution.xy)*px;
  p /= sceneZoom;
  vec3 sound=iLook.yzw*audioAmount;
  p.y*=1.-.054*bassScale*sound.x;
  p.y+=.039*midSwing*sound.y*sin(3.2*p.x-.8*iTime);
  if(Arranjo>.5 && Arranjo<1.5){
    p.y+=.16*sin(3.7*p.x-iTime+.65*sin(p.y*3.+iTime));
    p.x+=.11*cos(4.*p.y+.7*iTime);
  }else if(Arranjo>1.5){
    p.y=1.48*abs(p.y)-.62;
    p.y+=.18*cos(3.*p.x+.85*iTime);
  }
 color=vec4(clamp(scene11(p),0.,1.),1.);
  vec3 lit=max(color.rgb,vec3(0.));
  float gleam=max(lit.r,max(lit.g,lit.b));
  if(!dynamicColors() && Arranjo>.5 && Arranjo<1.5)lit=.23*lit+.77*gleam*mix(vec3(.08,.49,.72),vec3(.95,1.,1.),gleam);
  else if(!dynamicColors() && Arranjo>1.5)lit=.32*lit+.68*gleam*mix(vec3(.72,.08,.43),vec3(1.,.76,.42),gleam);
  color.rgb=lit+sound.z*gleam*(1.-lit)*.36;
  float pulseLight=gleam;
  float tintWeight=pulseColor*audioAmount*iPulseTint.a*smoothstep(.025,.52,pulseLight);
  if(!dynamicColors())color.rgb=mix(color.rgb,iPulseTint.rgb*pulseLight,tintWeight);
}
