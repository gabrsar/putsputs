#version 300 es
precision highp float;
uniform float steelTwistAmp; // @slider -8 8 0.1 1.04
uniform float steelTwistSpeed; // @slider -12 12 0.1 0.91
uniform float steelTwistPhase; // @slider -12.56 12.56 0.1 0.7
uniform float steelFineTwistAmp; // @slider -4 4 0.01 0.36
uniform float steelWaveFreq; // @slider -12 20 0.1 3.65
uniform float steelWaveSpeed; // @slider -24 24 0.1 2.2
uniform float steelBackdropR; // @slider -1.5 2.5 0.01 0.002
uniform float steelBackdropG; // @slider -1.5 2.5 0.01 0.001
uniform float steelBackdropB; // @slider -1.5 2.5 0.01 0.003
uniform float motionVortexAmp; // @slider -6 6 0.01 0.84
uniform float motionVortexFreq; // @slider -12 20 0.1 2.6
uniform float motionVortexRate; // @slider -8 8 0.1 0.75
uniform float motionRosetteRate; // @slider -2 2 0.01 0.12
uniform float motionRosetteSway; // @slider -2.25 3.75 0.01 0.6
uniform float motionRosetteSwayRate; // @slider -4 4 0.01 0.34
precision highp int;
// @element-color 21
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
// A pair of opposed long exposures. Invert the field to shade the nearest
// three tracks of either bank, including their defocused shoulders.
vec3 scene05(vec2 p) {
  float aspect=iResolution.x/iResolution.y;
  float lens=clamp(1.76/aspect,.63,3.5);
  // Twist the waist more than the edges, then send ripples along the trails.
  vec2 q=vec2(p.x*lens,p.y+.034);
  float drive=.82+.46*low+.24*mid;
  float twist=steelTwistAmp*sin(steelTwistSpeed*t+steelTwistPhase)+steelFineTwistAmp*sin(1.63*t);
  q=rot(drive*twist/(1.+2.65*dot(q,q)))*q;
  float wave=sin(steelWaveFreq*q.x-steelWaveSpeed*t+.72*sin(t*.72));
  q.y-=drive*(.102*wave+.048*sin(6.2*q.x+2.7*t)*pulse(t*1.4));
  q.x-=.19*sin(2.5*q.y+1.24*t)*drive;
  float y=q.y, side=y<0.?-1.:1.;
  float x=q.x-.018*side-.01*sin(t*.31+side);
  float k=.223-.008*side, f=1./(1.+k*x*x);
  float bend=.965+.052*side+.024*sin(t*.48+side);
  float field=1.+bend*x*x*f;
  // Signed distance keeps stroke widths stable across the warped waist.
  float lane=y/field;
  float depth=px/max(.15*px,length(vec2(dFdx(lane),dFdy(lane))));
  float radius=abs(lane);
  float track=(sqrt(.049*.049+.0052*max(0.,radius-.026))-.049)/.0026;
  float center=floor(track+.5);
  vec3 light=vec3(steelBackdropR,steelBackdropG,steelBackdropB);
  float warmDrift=.5+.5*cos((t-4.)*1.1+(1.-side)*1.5-x*1.3);
  float grain=hash(floor(p/px)+floor(t*19.))-.5;
  for(int j=-1;j<=1;j++) {
    float i=center+float(j);
    if(i<0.||i>13.) continue;
    float a=hash(vec2(i+7.,side+2.)), b=hash(vec2(side,i+13.));
    float gap=.049+.0026*i;
    float r=.026+i*(.049+.0013*i)
           +gap*(.235*(1.-2.*mod(i,2.))+.23*(a-.5)+.047*sin(.67*t+i+side));
    if(i==0.) r=.010+.002*side;
    if(i==1.) r=.042+.004*side;
    float sd=(radius-r)*depth;
    float d=abs(sd);
    float span=gap*depth;
    // Direction alternates across exposures. The shutter cuts one end
    // sharply, leaving a long, cooling wake and a narrow reflective edge.
    float dir=side*(b>.5?1.:-1.);
    float arc=x*(1.+.39*r*x*x);
    float phase=arc*dir*(.67+.23*b)-t*(.43+.49*a)-mid*.13
               +a*4.3+.16*sin(t*.85+i);
    float shutter=fract(phase*.46);
    float wake=smoothstep(.0,.009,shutter)*(1.-smoothstep(.12,.76,shutter));
    float flash=bell((shutter-.063)*13.)*wake;
    float scatter=bell(repeatDist(shutter-.065)*4.4);
    float glint=pulse(phase*4.3+.6*sin(t*1.5+b*6.));
    float copper=i==0.?0.:step(.598,fract(i*.617+.13*side+.19*b));
    vec3 steel=mix(vec3(.2,.63,1.),vec3(.83,.87,1.),a);
    vec3 ember=mix(vec3(1.,.26,.12),vec3(1.,.65,.31),b);
    vec3 tint=elementColor(i,mix(steel,ember,copper),copper>.5);
    float energy=mix(1.32+.64*high-.64*warmDrift,.55+.79*low+1.08*warmDrift,copper);
    energy*= (.68+.56*b)*(.28+.59*wake+.39*glint+1.08*flash);
    float w=(.00116+.00162*b*b+.00084*wake)*espessura;
    float spill=(.68+.56*b)*(.4+1.1*scatter+.23*glint);
    float grit=hash(vec2(floor(arc*140.),i))-.5;
    float core=sat((w-d)/px+.5)*min(1.,2.*w/px);
    core*=1.+.26*grain+.19*grit;
    vec3 fringe=vec3(bell((sd+.0016)/w),bell(sd/w),bell((sd-.0016)/w));
    float shoulder=bell(d/(w*1.95+.00075));
    float glow=bell(d/(w*4.+.0036));
    float fog=bell(d/(.24*span+.004))*(1.-smoothstep(.82,1.49,abs(i-track)));
    light+=energy*(tint*(core+.28*shoulder+.48*fringe)
                 +vec3(.64,.78,1.)*(.33*wake+.38*flash)*core);
    light+=spill*(tint*(.145+.095*high)*glow+(dynamicColors()?tint*.68:mix(tint,vec3(.48,.20,.54),.66))*.156*fog);
  }
  return 1.-exp(-light*1.65*(1.+.082*grain));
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
 color=vec4(clamp(scene05(p),0.,1.),1.);
  vec3 lit=max(color.rgb,vec3(0.));
  float gleam=max(lit.r,max(lit.g,lit.b));
  if(!dynamicColors() && Arranjo>.5 && Arranjo<1.5)lit=.23*lit+.77*gleam*mix(vec3(.08,.49,.72),vec3(.95,1.,1.),gleam);
  else if(!dynamicColors() && Arranjo>1.5)lit=.32*lit+.68*gleam*mix(vec3(.72,.08,.43),vec3(1.,.76,.42),gleam);
  color.rgb=lit+sound.z*gleam*(1.-lit)*.36;
  float pulseLight=gleam;
  float tintWeight=pulseColor*audioAmount*iPulseTint.a*smoothstep(.025,.52,pulseLight);
  if(!dynamicColors())color.rgb=mix(color.rgb,iPulseTint.rgb*pulseLight,tintWeight);
}
