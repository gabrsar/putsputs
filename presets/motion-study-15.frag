#version 300 es
precision highp float;
uniform float trackHeadOffset; // @slider -3.2 3.2 0.01 0.175
uniform float trackHeadWobble; // @slider -0.48 0.48 0.001 0.028
uniform float trackHeadRate; // @slider -20 20 0.1 2.51327
uniform float trackBackdropR; // @slider -1.5 2.5 0.01 0.053
uniform float trackBackdropG; // @slider -1.5 2.5 0.01 0.006
uniform float trackBackdropB; // @slider -1.5 2.5 0.01 0.019
uniform float trackFloorInkR; // @slider -1.5 2.5 0.01 0.089
uniform float trackFloorInkG; // @slider -1.5 2.5 0.01 0.015
uniform float trackFloorInkB; // @slider -1.5 2.5 0.01 0.026
uniform float motionVortexAmp; // @slider -6 6 0.01 0.84
uniform float motionVortexFreq; // @slider -12 20 0.1 2.6
uniform float motionVortexRate; // @slider -8 8 0.1 0.75
uniform float motionRosetteRate; // @slider -2 2 0.01 0.12
uniform float motionRosetteSway; // @slider -2.25 3.75 0.01 0.6
uniform float motionRosetteSwayRate; // @slider -4 4 0.01 0.34
precision highp int;
// @element-color 245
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
// Two pens run round opposite sides of a standing wave on a tilted ring.
// Project the wave and its virtual image in the floor through the same lens.
vec3 s15point(float a,float height){
  float z=1./(1.-.602*cos(a));
  return vec3(.974*sin(a),height*(1.+cos(5.*a-.72))-.273,1.)*z;
}

vec3 s15dye(float age){
  vec3 c=mix(vec3(.07,.79,1.),vec3(.12,.25,1.),smoothstep(.035,.215,age));
  c=mix(c,vec3(.72,.014,1.),smoothstep(.165,.46,age));
  c=mix(c,vec3(1.,.055,.28),smoothstep(.40,.79,age));
  c=mix(c,vec3(1.,.275,.015),smoothstep(.715,.96,age));
  c=mix(c,vec3(1.,.19,.15),smoothstep(1.235,1.55,age));
  return mix(c,vec3(1.,.055,.27),smoothstep(1.50,2.20,age));
}

float s15fade(float age){
  return 1.-smoothstep(1.97,2.54,age);
}

vec3 scene15(vec2 p){
  float framing=max(1.,1.365*iResolution.y/iResolution.x);
  p=p*framing-vec2(.011,-.003);
  float aa=px*framing;
  float head=trackHeadOffset+mod(t,2.50)*TAU*.20+trackHeadWobble*sin(trackHeadRate*t);
  float headCycle=mod(floor(t/2.50),2.);
  float height=.244*(1.+.035*low);
  float gloss=1.32+.18*mid;
  float pen=espessura;
  vec3 veil=vec3(0.),mirror=vec3(0.),wire=vec3(0.),fog=vec3(0.);
  float floorMask=smoothstep(.035,.30,-p.y);
  const float stepA=TAU*.05;
  vec3 a=s15point(.144,height);
  for(int j=0;j<20;j++){
    float base=.144+stepA*float(j);
    vec3 b=s15point(base+stepA,height);
    vec2 chord=b.xy-a.xy;
    float l2=dot(chord,chord);
    float u=sat(dot(p-a.xy,chord)/l2);
    float d=length(p-a.xy-u*chord);
    float age=mod(head-base-.5*stepA,TAU*.5);
    age-=age>2.82 ? TAU*.5:0.;
    float hueId=mod(headCycle-floor((head-base-.5*stepA+.60)/(TAU*.5)),2.);
    vec3 haze=elementColor(hueId,s15dye(age),hueId>.5)*s15fade(age)*smoothstep(-.18,.18,age);
    vec3 source=s15point(base+.5*stepA,height);
    vec2 v=p-source.xy;
    float r=.30+.086*source.z;
    veil+=haze*(.465*sqrt(l2)*source.z/sq(1.+dot(v,v)/(r*r)));

    if(d<.31){
      // The chord seeds an orthogonal projection onto the continuous curve.
      float angle=base+u*stepA;
      for(int k=0;k<3;k++){
        vec3 q=s15point(angle,height);
        vec2 tangent=(vec2(.974*cos(angle),-5.*height*sin(5.*angle-.72))
                    -.602*sin(angle)*q.xy)*q.z;
        angle=clamp(angle+dot(p-q.xy,tangent)/max(.002,dot(tangent,tangent)),base,base+stepA);
      }
      float lag=mod(head-angle,TAU*.5);
      float id=mod(headCycle-floor((head-angle)/(TAU*.5))-step(2.82,lag),2.);
      if(lag>2.82){angle+=lag-TAU*.5;lag=0.;}
      vec3 q=s15point(angle,height);
      float dist=length(p-q.xy);
      float power=s15fade(lag);
      float depth=.32+.32*q.z;
      float radius=pen*(.0010+.00160*q.z)*(.32+.68*power);
      vec3 tint=elementColor(id,s15dye(lag),id>.5);
      float core=sat(.5+(radius-dist)/aa)*min(1.,2.*radius/aa);
      float focus=bell(dist/(radius*1.78+.0009));
      float light=.59*bell(dist/(.008+.006*q.z))+.32*bell(dist/(.035+.013*q.z));
      vec3 emissive=tint*light*depth+vec3(.84,.91,.89)*(.60*focus+.69*core)
                     +tint*(.54*core+.60*focus);
      wire=max(wire,emissive*power*(1.-smoothstep(.18,.245,dist)));
    }
    // The virtual image gets wider with separation from the floor.
    if(p.y<-.04){
      vec2 spread=p-vec2(source.x,-.273*source.z-.34);
      fog+=haze*(.077*source.z/sq(1.+dot(spread,spread)/.46));
      vec2 ma=vec2(a.x,-.546*a.z-a.y);
      vec2 mb=vec2(b.x,-.546*b.z-b.y);
      vec2 diff=mb-ma;
      float f=sat(dot(p-ma,diff)/dot(diff,diff));
      float angle=base+stepA*f;
      float dist=length(p-ma-f*diff);
      if(dist<.44){
        for(int k=0;k<2;k++){
          vec3 q=s15point(angle,height);
          q.y=-.546*q.z-q.y;
          vec2 tangent=(vec2(.974*cos(angle),5.*height*sin(5.*angle-.72))
                      -.602*sin(angle)*q.xy)*q.z;
          angle=clamp(angle+dot(p-q.xy,tangent)/max(.002,dot(tangent,tangent)),base,base+stepA);
        }
        float n=mod(head-angle,TAU*.5);
        float id=mod(headCycle-floor((head-angle)/(TAU*.5))-step(2.54,n),2.);
        float fade=1.;
        if(n>2.54){
          fade=smoothstep(2.54,3.06,n);
          angle+=n-TAU*.5;
          n=0.;
        }
        vec3 q=s15point(angle,height);
        float gap=q.y+.273*q.z;
        q.y=-.546*q.z-q.y;
        vec3 tint=elementColor(id,s15dye(n),id>.5);
        float blur=.006+.43*gap+.32*abs(p.y-q.y);
        vec2 v=p-q.xy;
        float d=length(v*vec2(1.13,.86));
        float intensity=bell(d/blur)*(.106/(.057+blur))*(.28+.43*q.z);
        vec3 light=(tint+vec3(.28)*bell(gap/.034))*s15fade(n)*fade;
        mirror=max(mirror,light*intensity*(1.-smoothstep(.28,.42,dist)));
      }
      if(j%4==2){
        vec2 v=p-a.xy;
        float streak=bell(v.y/(.013+.12*abs(v.x)))*bell(v.x/.28);
        float n=mod(head-base,TAU*.5);
        float reflectedId=mod(headCycle-floor((head-base)/(TAU*.5)),2.);
        mirror+=elementColor(reflectedId,s15dye(n),reflectedId>.5)*s15fade(n)*smoothstep(0.,.1,n)
              *(.46+.33*a.z)*(.18*streak+.58*bell(length(v)/.015));
      }
    }
    a=b;
  }
  for(int i=0;i<2;i++){
    vec3 tip=s15point(head+float(i)*TAU*.5,height);
    float delta=length(p-tip.xy);
    float tipId=mod(headCycle+float(i),2.);
    vec3 blue=elementColor(tipId,vec3(.19,.78,1.),tipId>.5);
    wire+=blue*(.46+.12*high)*(bell(delta/.017)+.46*bell(delta/.060));
    vec2 v=p-vec2(tip.x,-.546*tip.z-tip.y);
    mirror+=blue*.25*bell(length(v*vec2(1.4,1.))/(.045+.28*abs(tip.y+.273*tip.z)));
  }
  float shine=smoothstep(.095,.363,-p.y);
  vec3 base=vec3(trackBackdropR,trackBackdropG,trackBackdropB)+vec3(trackFloorInkR,trackFloorInkG,trackFloorInkB)*shine;
  base+=fog*shine*(1.+.12*mid);
  vec3 air=veil*(.62-.19*floorMask);
  vec3 radiance=base+air+mirror*(floorMask*gloss)+wire;
  return pow(1.-exp(-1.38*radiance),vec3(1.17,1.11,1.03));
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
 color=vec4(clamp(scene15(p),0.,1.),1.);
  vec3 lit=max(color.rgb,vec3(0.));
  float gleam=max(lit.r,max(lit.g,lit.b));
  if(!dynamicColors() && Arranjo>.5 && Arranjo<1.5)lit=.23*lit+.77*gleam*mix(vec3(.08,.49,.72),vec3(.95,1.,1.),gleam);
  else if(!dynamicColors() && Arranjo>1.5)lit=.32*lit+.68*gleam*mix(vec3(.72,.08,.43),vec3(1.,.76,.42),gleam);
  color.rgb=lit+sound.z*gleam*(1.-lit)*.36;
  float pulseLight=gleam;
  float tintWeight=pulseColor*audioAmount*iPulseTint.a*smoothstep(.025,.52,pulseLight);
  if(!dynamicColors())color.rgb=mix(color.rgb,iPulseTint.rgb*pulseLight,tintWeight);
}
