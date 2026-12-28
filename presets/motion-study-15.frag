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
uniform vec4 iTraceLR[33];
uniform float trackFloor; // @slider 0 1 0.01 1
uniform float trackCeiling; // @slider 0 1 0.01 0
uniform float trackShake; // @slider 0 1 0.01 0
uniform float trackParticles; // @slider 0 1 0.01 0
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

// Two light trails on opposite sides of the same ring. The head reads
// the newest sample. xy = signed waveform, zw = absolute L/R peaks.
const float TAU=6.2831853;
const float stepA=2.54/32.;
float t,px,low,mid,high;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float bell(float d){return 1./(1.+d*d);}
float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
  q+=dot(q,q.yzx+19.19);
  return fract((q.x+q.y)*q.z);
}

vec3 pointOnRing(vec2 dir,int channel,int j){
  float z=1./(1.-.602*dir.x);
  float v=iTraceLR[j][channel];
  float peak=iTraceLR[j][channel+2];
  float y=iLook.x<.5 ? tanh(5.6*v) : 2.*(1.-exp(-2.6*peak))-1.;
  y*=.26*min(1.,audioAmount/.8);
  return vec3(.974*dir.y*z,.075+(y-.075)*z,z);
}

vec3 dye(float age){
  vec3 c=mix(vec3(.07,.79,1.),vec3(.12,.25,1.),smoothstep(.035,.215,age));
  c=mix(c,vec3(.72,.014,1.),smoothstep(.165,.46,age));
  c=mix(c,vec3(1.,.055,.28),smoothstep(.40,.79,age));
  c=mix(c,vec3(1.,.275,.015),smoothstep(.715,.96,age));
  c=mix(c,vec3(1.,.19,.15),smoothstep(1.235,1.55,age));
  return mix(c,vec3(1.,.055,.27),smoothstep(1.50,2.20,age));
}

float segment(vec2 p,vec2 a,vec2 b){
  vec2 v=b-a;
  return sat(dot(p-a,v)/max(1e-10,dot(v,v)));
}

// In the upper half, flip the geometry as well as the viewer. Both
// surfaces use the same projection, contact glow and depth-dependent blur.
vec3 reflection(vec2 p,vec3 a,vec3 b,float side,float age,float id){
  vec2 plane=(.075*(1.-vec2(a.z,b.z))) * side+.273*vec2(a.z,b.z);
  vec2 gap=plane-side*vec2(a.y,b.y);
  vec2 ma=vec2(a.x,plane.x+gap.x),mb=vec2(b.x,plane.y+gap.y);
  float u=segment(p,ma,mb);
  vec2 d=p-mix(ma,mb,u);
  float height=mix(gap.x,gap.y,u);
  float blur=.012+.42*height+.28*abs(d.y);
  float z=mix(a.z,b.z,u);
  float light=bell(length(d*vec2(1.13,.86))/blur)*(.11/(.065+blur))*(.30+.44*z);
  float streak=bell(d.y/(.012+.12*abs(d.x)))*bell(d.x/.22)*bell(height/.045);
  float lag=max(0.,age+(u-.5)*stepA);
  vec3 tint=elementColor(id,dye(lag),id>.5);
  return ((tint+vec3(.25)*bell(height/.04))*light+tint*.42*streak)
        *(1.-smoothstep(1.90,2.54,lag));
}

vec3 scene15(vec2 p){
  float framing=max(1.,1.365*iResolution.y/iResolution.x);
  p*=framing;
  float aa=px*framing/sceneZoom;
  float head=trackHeadOffset+mod(t,5.)*TAU*.20+trackHeadWobble*sin(trackHeadRate*t);
  vec3 veil=vec3(0.),mirror=vec3(0.),wire=vec3(0.),sparks=vec3(0.);
  float side=p.y>0.?1.:-1.;
  float surface=side>0.?trackCeiling:trackFloor;
  float mask=surface*smoothstep(.035,.26,abs(p.y));
  mat2 advance=mat2(cos(stepA),-sin(stepA),sin(stepA),cos(stepA));
  for(int ch=0;ch<2;ch++){
    float id=float(ch);
    vec2 dir=vec2(cos(head),sin(head))*(1.-2.*id);
    vec3 q=pointOnRing(dir,ch,0),a=q;
    vec3 blue=elementColor(id,vec3(.19,.78,1.),ch==1);
    float delta=length(p-q.xy);
    wire+=blue*(.60+.25*high)*(bell(delta/.017)+.46*bell(delta/.060));
    for(int j=0;j<=32;j++){
      dir=advance*dir;
      vec3 next=pointOnRing(dir,ch,min(32,j+1));
      if(j==32)next=q;
      vec3 b=.5*(q+next);
      vec2 offset=p-q.xy;
      // The soft veil needs fewer samples than the thin luminous wire.
      bool nearTrail=abs(offset.x)<.52;
      if(!nearTrail && j%3!=1){a=b;q=next;continue;}
      float age=float(j)*stepA;
      float fade=1.-smoothstep(1.90,2.54,age);
      vec3 tint=elementColor(id,dye(age),ch==1)*fade;
      if(j%3==1){
        float r=.26+.08*q.z;
        veil+=tint*(.201*q.z/sq(1.+dot(offset,offset)/(r*r)));
      }
      if(nearTrail){
        if(mask>0.){
          vec3 image=reflection(vec2(p.x,abs(p.y)),a,b,side,age,id);
          mirror=max(mirror,image*(1.-smoothstep(.32,.52,abs(offset.x))));
        }
        // Quadratic B-splines share endpoints and tangents, even where
        // the projected ring turns back on itself at the sides.
        vec2 extent=max(abs(a.xy-q.xy),abs(b.xy-q.xy));
        if(all(lessThan(abs(offset),extent+vec2(.17)))){
          float best=1.,along=0.;
          vec2 from=a.xy;
          for(int k=1;k<=5;k++){
            float u=float(k)*.2;
            vec2 to=mix(mix(a.xy,q.xy,u),mix(q.xy,b.xy,u),u);
            float f=segment(p,from,to);
            vec2 d=p-mix(from,to,f);
            if(dot(d,d)<best){
              best=dot(d,d);
              along=u+.2*(f-1.);
            }
            from=to;
          }
          float dist=sqrt(best);
          float lag=max(0.,age+(along-.5)*stepA);
          float strength=1.-smoothstep(1.90,2.54,lag);
          vec3 hue=elementColor(id,dye(lag),ch==1)*strength;
          float radius=espessura*(.0011+.00165*q.z)*(.32+.68*strength);
          float core=sat(.5+(radius-dist)/aa)*min(1.,2.*radius/aa);
          float focus=bell(dist/(radius*1.78+.0009));
          float halo=.59*bell(dist/(.008+.006*q.z))+.32*bell(dist/(.035+.013*q.z));
          vec3 lit=hue*(halo*(.32+.32*q.z)+.54*core+.60*focus)
                   +vec3(.84,.91,.89)*(.60*focus+.69*core)*strength;
          wire=max(wire,lit*(1.-smoothstep(.10,.17,dist)));
        }
        if(trackParticles>0.){
          vec2 seed=vec2(float(j),id);
          float h=hash(seed+.17),life=fract(t*(.52+.48*h)+hash(seed+.81));
          vec2 drift=vec2(.28*(h-.5),.13+.23*hash(seed+.43));
          drift.y*=hash(seed+.29)<.5?-1.:1.;
          // Let older sparks drift free of rapid oscillations.
          vec2 origin=q.xy;
          origin.y=mix(origin.y,.075*(1.-q.z),smoothstep(.15,1.,life));
          float d=length(p-origin-drift*life);
          float radius=max(.6*aa,(.0018+.003*h)*q.z);
          float energy=.32+1.7*high+low+.7*iTraceLR[j][ch+2];
          sparks+=(tint+.4*fade)*energy*sin(3.14159*life)*(bell(d/radius)+.14*bell(d/(4.*radius)));
        }
      }
      a=b;q=next;
    }
  }
  vec3 base=vec3(trackBackdropR,trackBackdropG,trackBackdropB);
  base+=vec3(trackFloorInkR,trackFloorInkG,trackFloorInkB)*mask;
  vec3 radiance=base+veil*(.62-.16*mask)+mirror*mask*(1.32+.18*mid)+wire+sparks*trackParticles;
  return pow(1.-exp(-1.38*max(radiance,vec3(0.))),vec3(1.17,1.11,1.03));
}
void main(){
 px=2./iResolution.y;t=iTime;
 low=iLook.y*audioAmount;mid=iLook.z*audioAmount;high=iLook.w*audioAmount;
 vec2 p=(gl_FragCoord.xy-.5*iResolution.xy)*px;
  float kick=trackShake*(.026*low*low+.035*audioAmount*iPulseTint.a);
  p+=kick*vec2(sin(71.*t)+.43*sin(117.*t),cos(57.*t)+.38*sin(93.*t));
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
  float tintWeight=.52*pulseColor*audioAmount*iPulseTint.a*smoothstep(.025,.52,pulseLight);
  if(!dynamicColors())color.rgb=mix(color.rgb,iPulseTint.rgb*pulseLight,tintWeight);
}
