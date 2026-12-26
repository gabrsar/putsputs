#version 300 es
precision highp float;
uniform float greenTubeTravel; // @slider -10 10 0.1 1.005
uniform float greenTubeOffset; // @slider -6.75 7.25 0.1 0.395
uniform float greenTubeMid; // @slider -1.2 2 0.01 0.22
uniform float greenTubeLocal; // @slider -1.5 2.5 0.01 0.27
uniform float greenTubeCoolR; // @slider -1.5 2.5 0.01 0.2
uniform float greenTubeCoolG; // @slider -1.5 2.5 0.01 0.47
uniform float greenTubeCoolB; // @slider -1.5 2.5 0.01 0.235
uniform float greenTubeWarmR; // @slider -1.5 2.5 0.01 0.26
uniform float greenTubeWarmG; // @slider -1.5 2.5 0.01 0.37
uniform float greenTubeWarmB; // @slider -1.5 2.5 0.01 0.16
uniform float motionVortexAmp; // @slider -6 6 0.01 0.84
uniform float motionVortexFreq; // @slider -12 20 0.1 2.6
uniform float motionVortexRate; // @slider -8 8 0.1 0.75
uniform float motionRosetteRate; // @slider -2 2 0.01 0.12
uniform float motionRosetteSway; // @slider -2.25 3.75 0.01 0.6
uniform float motionRosetteSwayRate; // @slider -4 4 0.01 0.34
precision highp int;
// @element-color 274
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
uniform float floorSpill; // @slider 0 1.5 0.05 1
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
// A procession of standing arcs. All radii and ground contacts are projected
// from one eye height. The clock travels one bay in just under a second.
vec3 scene27(vec2 p){
  float travel=t*greenTubeTravel-greenTubeOffset;
  float first=fract(-travel);
  float warm=smoothstep(.0,.35,low-.87*high);
  vec3 white=mix(vec3(.42,.14,.025),vec3(.04,.16,.44),warm);
  vec3 tube=mix(vec3(greenTubeCoolR,greenTubeCoolG,greenTubeCoolB),vec3(greenTubeWarmR,greenTubeWarmG,greenTubeWarmB),warm);
  vec3 haze=mix(vec3(.078,.28,.54),vec3(.52,.232,.054),warm);
  vec3 air=mix(vec3(.017,.132,.268),vec3(.28,.097,.02),warm);
  float thickness=sqrt(espessura);
  float framing=min(1.,iResolution.x/(1.56*iResolution.y));
  p/=framing;
  float blur=.5*px/framing;
  p.x=abs(p.x);
  // Backproject the matte floor to measure distance to the two feet.
  float floorZ=.449/max(.0001,-p.y);
  float floorX=p.x*floorZ/2.05-1.;
  vec3 sum=vec3(0.);
  for(int i=0;i<5;i++){
    float z=first+float(i);
    if(z<.38) continue;
    float r=2.05/z;
    float foot=p.y+.219*r;
    vec2 q=vec2(p.x,(max(0.,foot)+.046*r)/.978);
    // End the luminous core at the mounting plane, retaining optical
    // scattering below the cap. No displaced duplicate of the arch.
    float d=length(vec2(length(q)-r,min(0.,foot)));
    float nearFade=smoothstep(.38,.78,z);
    float farFade=1.-smoothstep(4.24,4.99,z);
    float id=floor(-travel)-float(i);
    float local=band(.07+.86*fract(id*.618));
    float gain=nearFade*farFade*(1.+greenTubeMid*mid*smoothstep(1.,4.,z)+greenTubeLocal*local);
    float rad=.01*r*thickness+.00039;
    float u=d/rad;
    float w=.0035*r*espessura;
    float width=sqrt(w*w+blur*blur);
    float filament=w/width*bell(d/width);
    float narrow=bell(u/1.03);
    float glow=bell(u/3.85);
    float veil=bell(u/10.8)*(1.-smoothstep(9.,32.,u));
    vec3 col=white*filament+tube*narrow+(haze*glow+air*veil)*(1.+.31*low);
    if(foot<0.) col*=.48+.52*bell(foot/(.06*r));
    // Broad grazing spill on dry ground, in world space.
    float dz=floorZ-z;
    float falloff=bell(5.5*floorX)*bell(4.1*dz);
    col+=air*(1.25+.5*low)*falloff*floorSpill;
    if(dynamicColors())col=elementColor(id)*max(col.r,max(col.g,col.b));
    sum+=col*col*gain*gain;
  }
  vec3 result=sqrt(sum);
  if(p.y<0.){
    float grain=hash(floor(gl_FragCoord.xy))-.5;
    float ground=smoothstep(0.,.23,-p.y);
    result+=mix(vec3(.003,.007,.014),vec3(.015,.008,.003),warm)*ground;
    result*=1.+grain*.07*ground;
  }
  return result;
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
 color=vec4(clamp(scene27(p),0.,1.),1.);
  vec3 lit=max(color.rgb,vec3(0.));
  float gleam=max(lit.r,max(lit.g,lit.b));
  if(!dynamicColors() && Arranjo>.5 && Arranjo<1.5)lit=.23*lit+.77*gleam*mix(vec3(.08,.49,.72),vec3(.95,1.,1.),gleam);
  else if(!dynamicColors() && Arranjo>1.5)lit=.32*lit+.68*gleam*mix(vec3(.72,.08,.43),vec3(1.,.76,.42),gleam);
  color.rgb=lit+sound.z*gleam*(1.-lit)*.36;
  float pulseLight=gleam;
  float tintWeight=pulseColor*audioAmount*iPulseTint.a*smoothstep(.025,.52,pulseLight);
  if(!dynamicColors())color.rgb=mix(color.rgb,iPulseTint.rgb*pulseLight,tintWeight);
}
