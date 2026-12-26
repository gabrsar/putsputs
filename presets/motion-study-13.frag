#version 300 es
precision highp float;
uniform float beamBurstFade; // @slider -6 10 0.1 1.25
uniform float beamLengthDecay; // @slider -1.5 2.5 0.01 0.25
uniform float beamLengthBoost; // @slider -7.5 12.5 0.1 1.7
uniform float beamCoolR; // @slider -1.5 2.5 0.01 0.119
uniform float beamCoolG; // @slider -1.5 2.5 0.01 0.389
uniform float beamCoolB; // @slider -1.5 2.5 0.01 0.97
uniform float beamWarmR; // @slider -1.5 2.5 0.01 0.288
uniform float beamWarmG; // @slider -1.5 2.5 0.01 0.99
uniform float beamWarmB; // @slider -1.5 2.5 0.01 0.083
uniform float beamBackdropR; // @slider -1.5 2.5 0.01 0.001
uniform float beamBackdropG; // @slider -1.5 2.5 0.01 0.009
uniform float beamBackdropB; // @slider -1.5 2.5 0.01 0.014
precision highp int;
// @element-color 173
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
uniform float bassScale; // @slider 0 3 0.05 0
uniform float midSwing; // @slider -3 3 0.05 0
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
// A collision-free ring on the 19 by 11 grid. Each agent keeps a moving
// interval on the ring. Inverse indices locate the nearby edges in O(1).
const int s13Visit[209] = int[](
  190,191,194,195,  2,  3,  4,  5,  6,  7,  8, 37, 38, 41, 42, 53, 54, 55, 56,
  189,192,193,196,  1, 14, 13, 12, 11, 10,  9, 36, 39, 40, 43, 52, 59, 58, 57,
  188,187,186,197,  0, 15, 20, 21, 30, 31,-300, 35, 46, 45, 44, 51, 60, 61, 62,
  159,160,185,184,183, 16, 19, 22, 29, 32, 33, 34, 47, 48, 49, 50,-300, 64, 63,
  158,161,166,167,182, 17, 18, 23, 28, 99, 98, 97, 96, 95, 94, 93,-300, 65, 66,
  157,162,165,168,181,180,179, 24, 27,100,101,102,103,104,105, 92, 91, 90, 67,
  156,163,164,169,174,175,178, 25, 26,-300,122,121,112,111,106,107, 88, 89, 68,
  155,154,153,170,173,176,177,-300,127,126,123,120,113,110,109,108, 87, 86, 69,
  148,149,152,171,172,-300,138,137,128,125,124,119,114, 81, 82, 83, 84, 85, 70,
  147,150,151,-300,-300,140,139,136,129,130,131,118,115, 80,-300,-300, 75, 74, 71,
  146,145,144,143,142,141,-300,135,134,133,132,117,116, 79, 78, 77, 76, 73, 72);
const int s13Cell[198] = int[](
   42, 23,  4,  5,  6,  7,  8,  9, 10, 29, 28, 27, 26, 25, 24, 43, 62, 81,
   82, 63, 44, 45, 64, 83,102,121,122,103, 84, 65, 46, 47, 66, 67, 68, 49,
   30, 11, 12, 31, 32, 13, 14, 33, 52, 51, 50, 69, 70, 71, 72, 53, 34, 15,
   16, 17, 18, 37, 36, 35, 54, 55, 56, 75, 74, 93, 94,113,132,151,170,189,
  208,207,188,187,206,205,204,203,184,165,166,167,168,169,150,149,130,131,
  112,111,110, 91, 90, 89, 88, 87, 86, 85,104,105,106,107,108,109,128,129,
  148,147,146,127,126,145,164,183,202,201,182,163,144,125,124,143,162,161,
  142,141,160,179,180,181,200,199,198,197,178,159,158,177,176,195,194,193,
  192,191,190,171,152,153,172,173,154,135,134,133,114, 95, 76, 57, 58, 77,
   96,115,116, 97, 78, 79, 98,117,136,155,156,137,118,119,138,139,120,101,
  100, 99, 80, 61, 60, 59, 40, 39, 38, 19,  0,  1, 20, 21,  2,  3, 22, 41);
vec2 s13Point(int k){
  int index=s13Cell[k%198];
  return vec2(index%19,index/19);
}
vec2 s13Pose(float phase){
  int n=int(floor(phase));
  return mix(s13Point(n),s13Point(n+1),fract(phase));
}

// The signed distance in cells behind the head is the trail's local clock.
// The two incident edges at the closest vertex retain the outer corner, too.
void s13Edge(vec2 grid, vec2 start, vec2 axis, float base, vec3 phase, vec3 len, inout vec3 nearD, inout vec3 age){
  vec2 q=grid-start;
  float u=dot(axis,q);
  float lateral=dot(vec2(-axis.y,axis.x),q);
  vec3 head=mod(phase-base+1.,198.)-1.;
  vec3 along=clamp(vec3(u),clamp(head-len,0.,1.),clamp(head,0.,1.));
  vec3 d=vec3(u)-along;
  d=d*d+lateral*lateral+10.*(step(len+1.,head)+1.-step(vec3(0.),head));
  age=mix(age,head-along,lessThan(d,nearD));
  nearD=min(nearD,d);
}
vec3 scene13(vec2 p){
  float aspect=iResolution.x/iResolution.y;
  vec2 grid=vec2(9.,5.)+p*vec2(5.11,-5.11);
  if(aspect<1.1) grid=vec2(9.,5.)+p.yx*vec2(9.15,9.15);
  float aa=px*(aspect<1.1?9.15:5.11);
  // Preserve the opening and the cut to the second take in the source.
  float clock=(t<1.18?(t-.33)*7.8:(t-5.405)*16.48);
  vec3 phase=mod(vec3(0.,42.7,129.24)+clock,198.)+198.;
  vec3 since=mod(phase+vec3(4.,8.,2.),18.);
  vec3 len=vec3(25.,28.,26.)+beamLengthBoost*exp(-since*beamLengthDecay);
  ivec2 cell=clamp(ivec2(round(grid)),ivec2(0),ivec2(18,10));
  int k=s13Visit[cell.y*19+cell.x];
  vec3 nearD=vec3(20.),age=vec3(30.);
  if(k>=0){
    vec2 v=vec2(cell);
    vec2 prev=s13Point(k+197);
    s13Edge(grid,prev,v-prev,float(k-1),phase,len,nearD,age);
    s13Edge(grid,v,s13Point(k+1)-v,float(k),phase,len,nearD,age);
  }
  vec3 result=vec3(beamBackdropR,beamBackdropG,beamBackdropB);
  float audio=.13*low+.09*mid+.085*band(.36);
  for(int i=0;i<3;i++){
    vec3 ink=elementColor(float(i),i==1?vec3(beamCoolR,beamCoolG,beamCoolB):vec3(beamWarmR,beamWarmG,beamWarmB),i==1);
    vec3 core=dynamicColors()?mix(ink,vec3(1.),.35):(i==1?vec3(.64,.94,1.):vec3(.8,1.,.49));
    float h=phase[i], f=age[i]/len[i], dist=sqrt(nearD[i]);
    float hot=pow(max(0.,1.-f),1.01);
    float w=espessura*(.012+.044*hot)*(1.+.12*low);
    float fiber=sat(.5+(w-dist)/aa)*min(1.,2.*w/aa);
    float beam=bell(dist/(w*1.95+.035));
    vec2 head=s13Pose(h);
    vec2 delta=grid-head;
    float dh=dot(delta,delta);
    float burst=exp(-since[i]*beamBurstFade);
    float hazy=0.,soft=0.;
    for(int j=0;j<8;j++){
      vec2 v=grid-s13Pose(h-(float(j)+.5)*2.75);
      float r2=dot(v,v);
      float power=1.-float(j)*.105;
      hazy+=power*exp2(-r2*.097);
      soft+=power*exp2(-r2*1.22);
    }
    result+=ink*(.104*hazy+.29*soft)*(1.+audio);
    result+=ink*((beam*.45*hot+.23*hot*exp2(-dist*3.9))*(1.-smoothstep(.28,.50,dist)))*(1.+audio);
    result+=mix(ink*.39,core,hot)*fiber*(.76+audio);
    result+=(dynamicColors()?ink*.51:vec3(.04,.32,.51))*exp2(-dh*1.06);
    result+=(dynamicColors()?core*1.45:vec3(.64,.98,1.45))*(1.+burst*.42+high*.3)*
        (.48*exp2(-dh*27.)+.22*exp2(-dh*5.7)+.3*exp2(-dh*129.));
    vec2 food=s13Pose(h-since[i]+18.)-grid;
    float r=length(food);
    result+=elementColor(float(i)+3.,vec3(.36,.88,1.))*(.76*sat(.5+(.049-r)/aa)+.2*bell(r/.135));
  }
  // Soft shoulder from the lens, keeping coloured highlights below white.
  return min(result,vec3(.72))+.32*(1.-exp(-max(vec3(0.),result-.72)*3.));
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
 color=vec4(clamp(scene13(p),0.,1.),1.);
  vec3 lit=max(color.rgb,vec3(0.));
  float gleam=max(lit.r,max(lit.g,lit.b));
  if(!dynamicColors() && Arranjo>.5 && Arranjo<1.5)lit=.23*lit+.77*gleam*mix(vec3(.08,.49,.72),vec3(.95,1.,1.),gleam);
  else if(!dynamicColors() && Arranjo>1.5)lit=.32*lit+.68*gleam*mix(vec3(.72,.08,.43),vec3(1.,.76,.42),gleam);
  color.rgb=lit+sound.z*gleam*(1.-lit)*.36;
  float pulseLight=gleam;
  float tintWeight=pulseColor*audioAmount*iPulseTint.a*smoothstep(.025,.52,pulseLight);
  if(!dynamicColors())color.rgb=mix(color.rgb,iPulseTint.rgb*pulseLight,tintWeight);
}
