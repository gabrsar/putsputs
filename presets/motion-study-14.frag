#version 300 es
precision highp float;
uniform float velvetBaseSpin; // @slider -12 12 0.1 1.17
uniform float velvetTwistRate; // @slider -8 8 0.1 0.4
uniform float velvetBandWidth; // @slider -0.425 0.735 0.001 0.107
uniform float velvetKneeKick; // @slider -33 55 0.1 9
uniform float velvetBackdropR; // @slider -1.5 2.5 0.01 0.006
uniform float velvetBackdropG; // @slider -1.5 2.5 0.01 0.005
uniform float velvetBackdropB; // @slider -1.5 2.5 0.01 0.018
precision highp int;
// @element-color 316
uniform vec3 iResolution;
uniform float iTime;
uniform sampler2D iAudio;
uniform vec4 iLook;
uniform vec4 iPulseTint; // dominant frequency RGB + attack envelope
uniform vec4 iStrikes[2]; // age, strength, position, dominant band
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
// Orthographic sweep of a family of twisting satin strips. At each height
// evaluate the wave and its tangent, then project the material width.
vec3 s14Silk(vec3 normal, float u, float v, vec2 p, float slope, float twist, float i) {
  float view=abs(normal.z);
  float rim=1.-view;
  float m=.71*p.x+1.32*u+.52*normal.x+.31*sin(twist+v*1.43)+.13*slope;
  m+=.77*sin(2.78*i+.21*t)+.28*sin(2.7*u+1.15*i);
  float f=1.66+m+.38*mid*sin(1.71*i+.8*u+.45*t);
  f-=.78*max(0.,f-4.);
  f+=.37*sin(2.6*twist+.73*v)*view;
  // The cold and hot lobes of the reflected strip light.
  vec3 dye=mix(vec3(.87,1.,.37),vec3(.015,.98,.59),smoothstep(-.69,.27,f));
  dye=mix(dye,vec3(.07,.94,1.),smoothstep(.55,1.37,f));
  dye=mix(dye,vec3(.13,.31,1.),smoothstep(1.31,2.18,f));
  dye=mix(dye,vec3(.5,.013,.95),smoothstep(2.04,2.63,f));
  dye=mix(dye,vec3(1.,.024,.008),smoothstep(2.6,3.25,f));
  dye=mix(dye,vec3(1.,.37,.04),smoothstep(3.26,4.7,f));
  float pearl=bell(2.2*(v+.96+.42*sin(twist*2.+p.x)))+.25*rim*rim;
  float shine=bell(3.2*(normal.x+.42*normal.y+.44));
  dye=elementColor(i,dye);
  vec3 body=dye*(.52+.34*view+.13*v+.10*shine)+vec3(.06,.09,.11)*shine;
  float flash=bell(5.4*(normal.x+.8*normal.y+.37*sin(2.2*u+i)));
  return mix(body,vec3(1.,.94,1.),.41*pearl)+vec3(.065,.08,.13)*flash;
}
// Each onset sends a soft reflection across the backdrop and the silk.
float s14Echo(vec4 hit, float x){
  float center=3.2*(hit.z-.5);
  float front=abs(x-center)-3.8*hit.x;
  return audioAmount*hit.y*exp(-4.6*hit.x)*bell(3.2*front);
}
vec3 scene14(vec2 p){
  float phase=velvetBaseSpin*t-1.12+2.*smoothstep(0.,1.72,t)+.65*smoothstep(3.66,5.89,t);
  float cy=1.4*p.y+phase;
  float sweep=p.x-.33*p.y-.55*sin(cy);
  float echo=s14Echo(iStrikes[0],sweep)+s14Echo(iStrikes[1],sweep);
  vec4 hit=iStrikes[0];
  float kick=audioAmount*hit.y*exp(-velvetKneeKick*hit.x)*(1.-step(.5,hit.w));
  float wash=pulse(2.1*sweep+.38*t);
  vec3 velvet=mix(vec3(.12,.034,.24),vec3(.018,.13,.24),wash);
  vec3 col=vec3(velvetBackdropR,velvetBackdropG,velvetBackdropB)+velvet*(.12+.19*mid+.22*low+.56*echo)*bell(.6*p.y);
  for(int k=0;k<11;k++){
    float i=float(k)-5.;
    float bend=cy-.049*i+.123*sin(2.87*i+.48*t+.83);
    float s=sin(bend),c=cos(bend);
    float accent=pulse(2.37*i+.63*t);
    float a=.912+.054*cos(i*2.77)+(.048+.065*accent)*low+.038*kick;
    float x=.528*i+.29+.074*sin(2.71*i-.34*t)+.33*p.y+s*(a+.16*c);
    float slope=.33+1.4*(a*c+.16*(c*c-s*s));
    float invLen=inversesqrt(1.+slope*slope);
    float d=(p.x-x)*invLen;
    float halfW=velvetBandWidth*(1.+.14*sin(2.12*i)+.32*low+.24*kick)*espessura;
    if(abs(d)>halfW+.012) continue;
    float twist=1.57-.93*(cos(bend+.39)+.66)+(.91+.28*c)*sin(2.76*i+.73*bend+.53)+.11*sin(1.2*i+velvetTwistRate*t);
    twist+=(.11+.46*mid)*sin(1.72*bend+2.24*i-.58*t);
    float w=halfW*abs(cos(twist))+.006;
    float edge=abs(d)-w;
    if(edge>.009) continue;
    float v=clamp(d/w,-1.,1.);
    float azimuth=twist-.42*v;
    vec3 normal=vec3(vec2(-1.,slope)*invLen*sin(azimuth),cos(azimuth));
    float u=p.y+slope*invLen*v*halfW;
    vec3 dye=s14Silk(normal,u,v,p,slope,twist,i);
    float sparkle=high*pulse(4.*u+2.7*i-2.*t);
    dye*=1.+.17*kick+.24*echo+.18*sparkle;
    float glint=(.56-.31*v+.88*sparkle+.48*echo)*bell(edge/.0045);
    float mask=1.-smoothstep(-.62*px,.62*px,edge);
    col=mix(col,dye+vec3(1.,.92,.97)*glint,mask);
  }
  return col;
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
 color=vec4(clamp(scene14(p),0.,1.),1.);
  vec3 lit=max(color.rgb,vec3(0.));
  float gleam=max(lit.r,max(lit.g,lit.b));
  if(!dynamicColors() && Arranjo>.5 && Arranjo<1.5)lit=.23*lit+.77*gleam*mix(vec3(.08,.49,.72),vec3(.95,1.,1.),gleam);
  else if(!dynamicColors() && Arranjo>1.5)lit=.32*lit+.68*gleam*mix(vec3(.72,.08,.43),vec3(1.,.76,.42),gleam);
  color.rgb=lit+sound.z*gleam*(1.-lit)*.36;
  float pulseLight=gleam;
  float tintWeight=pulseColor*audioAmount*iPulseTint.a*smoothstep(.025,.52,pulseLight);
  if(!dynamicColors())color.rgb=mix(color.rgb,iPulseTint.rgb*pulseLight,tintWeight);
}
