#version 300 es
precision highp float;
precision highp int;
// @element-color 16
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
// Oblique projection of the control ribs of a rolling optical-fibre sheet.
// Defocus and perspective vary with both the station and the transverse rib.
const vec4 s24back[11]=vec4[11](
 vec4(-.59,-.36,-.065,.160),vec4(-.36,-.049,.104,.308),
 vec4(-.25,.139,.204,.392),vec4(-.115,.185,.227,.390),
 vec4(-.061,.147,.192,.478),vec4(.016,.268,.345,.502),
 vec4(.086,.245,.408,.512),vec4(.164,.186,.452,.578),
 vec4(.094,.151,.549,.711),vec4(.069,.184,.636,.801),
 vec4(.113,.255,.705,.858));
const vec4 s24front[11]=vec4[11](
 vec4(.311,.454,.716,.984),vec4(.390,.569,.878,1.16),
 vec4(.463,.707,.966,1.27),vec4(.533,.796,1.04,1.38),
 vec4(.550,.864,1.17,1.58),vec4(.587,1.04,1.39,1.84),
 vec4(.713,1.25,1.6,2.03),vec4(.852,1.41,1.75,2.13),
 vec4(.970,1.53,1.84,2.26),vec4(1.06,1.60,1.96,2.33),
 vec4(1.13,1.69,2.0,2.42));
vec4 s24spline(vec4 a,vec4 b,vec4 c,vec4 d,float u){
 return b+.5*u*(c-a+u*(2.*a-5.*b+4.*c-d+u*(3.*(b-c)+d-a)));
}
vec3 scene24(vec2 p){
 vec2 uv=vec2(.5)+vec2(.28125,-.5)*p;
 float x=uv.x;
 float phase=.77*t;
 float swell=.5-.5*cos(phase*1.51);
 float u=clamp(10.*x-.10*sin(phase),0.,9.999);
 int i=int(u);
 int l=max(0,i-1),r=min(i+2,10);
 vec4 farR=s24spline(s24back[l],s24back[i],s24back[i+1],s24back[r],fract(u));
 vec4 nearR=s24spline(s24front[l],s24front[i],s24front[i+1],s24front[r],fract(u));
 float endX=10.*x-.10*sin(phase)-u;
 if(i==0||i==9){
   vec4 slopeB=i==0?s24back[1]-s24back[0]:s24back[10]-s24back[9];
   vec4 slopeF=i==0?s24front[1]-s24front[0]:s24front[10]-s24front[9];
   float k=(i==0?.5*fract(u)*sq(1.-fract(u)):-.5*sq(fract(u))*(1.-fract(u)))+endX;
   farR+=slopeB*k;
   nearR+=slopeF*k;
 }
 float wave=sin(14.*x+phase);
 float peak=exp(-sq((x-.386)/.12));
 farR-=swell*vec4(.025,.036,.046,.032)*(.52+peak);
 farR.xy+=.017*wave+.019*sin(22.*x-phase)*mid;
 farR.zw+=.014*vec2(sin(22.*x-phase),sin(14.*x-phase))+mid*.024*wave;
 nearR+=vec4(.019,.044,.033,.025)*sin(16.*x+phase*1.35);
 farR.y=max(farR.x+.012,farR.y);
 farR.z=max(farR.y+.014,farR.z);
 farR.w=max(farR.z+.016,farR.w);
 nearR.x=max(farR.w+.018,nearR.x);
 float h[8]=float[8](farR.x,farR.y,farR.z,farR.w,nearR.x,nearR.y,nearR.z,nearR.w);
 vec4 df=dFdx(farR)*3.55556/px,dn=dFdx(nearR)*3.55556/px;
 float dh[8]=float[8](df.x,df.y,df.z,df.w,dn.x,dn.y,dn.z,dn.w);
 int k=0;
 for(int j=1;j<7;j++){if(uv.y>h[j]) k=j;}
 float z=float(k)+clamp((uv.y-h[k])/(h[k+1]-h[k]),0.,1.);
 float center=floor(z*7.+.5);
 vec3 outC=vec3(.002,.003,.016)+vec3(.011,.019,.090)*bell((uv.y-.37)/.38);
 float focus=4.62-3.16*x+.15*sin(phase);
 for(int n=-5;n<=5;n++){
   float id=center+float(n);
   if(id<0.||id>=49.)continue;
   float rnd=hash(vec2(id,18.1));
   float a=(id+.5*rnd)/7.;
   int j=int(a);
   float v=fract(a);
   float y=mix(h[j],h[j+1],v);
   float slope=mix(dh[j],dh[j+1],v)*.5625;
   float norm=inversesqrt(1.+sq(slope));
   float dist=(uv.y-y)*norm;
   float blur=smoothstep(.085,1.60,abs(a-focus));
   float radius=(.00152+.00145*rnd+.0116*blur)*espessura;
   float aa=.00045+px*.34+.0099*blur;
   float halo=.015+.014*blur;
   if(abs(dist)>halo*3.2+radius)continue;
   float seed=hash(vec2(7.1,id));
   float travel=x+dist*slope*norm*.5625-t*(.095+.07*seed+.012*a)+seed*8.;
   float period=.55+.44*rnd;
   float cell=floor(travel/period);
   float along=fract(travel/period);
   float hue=hash(vec2(id+51.,cell));
   float lengthP=.59+.36*hash(vec2(id+31.,cell+37.));
   float head=(along-lengthP)*period*1.7778/norm;
   float tail=along*period*1.7778/norm;
   float d=length(vec2(dist,max(0.,head)));
   float beam=1.-smoothstep(max(0.,radius-aa),radius+aa,d);
   float glow=exp(-sq(d/halo))+.29*exp(-sq(d/(2.36*halo)));
   float hot=exp(-sq(head/(.012+.008*blur)));
   float fade=smoothstep(0.,.184,tail)*(.37+.63*sat(along/lengthP));
   float caustic=bell((a-2.)/.63)*bell((x-.429)/.121)+bell((a-3.8)/.53)*bell((x-.41)/.11);
   float weight=(1.-smoothstep(4.41,5.47,abs(z*7.-id)))*(1.-smoothstep(2.61,3.2,abs(dist)/halo));
   float light=(.80+.19*seed+.26*low)*fade*weight;
   light*=.96+.28*(1.-blur)+.18*caustic;
   vec3 pigment=hue<.214?vec3(1.38,.007,.593):hue<.30?vec3(1.21,.42,.56):
      hue<.51?vec3(.019,.112,.694):mix(vec3(.009,.39,1.),vec3(.018,1.31,.97),smoothstep(.51,.81,hue));
   pigment=elementColor(cell,pigment,hue<.16);
   float sharp=1.-blur;
   vec3 core=vec3(.59,.8,1.)*(.25*sharp*sharp+.59*hot)*smoothstep(.54,.81,hue+high*.13);
   core+=vec3(.34,.42,.57)*caustic;
   float lens=1.-.27*blur;
   vec3 body=(pigment*(.79+.21*sqrt(sat(1.-sq(d/radius))))+core)*lens;
   outC+=light*(body*beam+glow*(pigment*.085+vec3(.003,.020,.098))*(.8+.54*sharp+.87*hot));
 }
 // Defocused motes suspended slightly above the mantle.
 vec2 field=vec2(uv.x*11.-.21*t,uv.y*6.+.18*t);
 vec2 tile=floor(field);
 vec2 centerP=.15+.7*vec2(hash(tile),hash(tile+3.83));
 float size=.007+.018*smoothstep(.3,1.,abs(uv.y-.34));
 float d=length((fract(field)-centerP)*vec2(.162,.1667));
 float strength=hash(tile+7.9);
 vec3 glint=mix(vec3(.03,.28,1.),vec3(.01,1.,.71),hash(tile+2.04));
 outC+=glint*(1.-smoothstep(.56,1.14,d/size)+.28*exp(-sq(d/(size*1.95))))*
     smoothstep(.25,.95,strength)*(.69+.18*sin(3.*t+13.*strength)+.32*high);
 // Soft shoulder preserves the colour inside overlapping bright cores.
 vec3 shoulder=max(outC-.83,vec3(0.));
 return min(outC,vec3(.83))+.175*(1.-exp(-5.8*shoulder));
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
 color=vec4(clamp(scene24(p),0.,1.),1.);
  vec3 lit=max(color.rgb,vec3(0.));
  float gleam=max(lit.r,max(lit.g,lit.b));
  if(!dynamicColors() && Arranjo>.5 && Arranjo<1.5)lit=.23*lit+.77*gleam*mix(vec3(.08,.49,.72),vec3(.95,1.,1.),gleam);
  else if(!dynamicColors() && Arranjo>1.5)lit=.32*lit+.68*gleam*mix(vec3(.72,.08,.43),vec3(1.,.76,.42),gleam);
  color.rgb=lit+sound.z*gleam*(1.-lit)*.36;
  float pulseLight=gleam;
  float tintWeight=pulseColor*audioAmount*iPulseTint.a*smoothstep(.025,.52,pulseLight);
  if(!dynamicColors())color.rgb=mix(color.rgb,iPulseTint.rgb*pulseLight,tintWeight);
}
