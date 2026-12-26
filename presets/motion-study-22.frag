#version 300 es
precision highp float;
uniform float opticStripeFreq; // @slider -375 705 0.1 155
uniform float opticStripeRate; // @slider -32 32 0.1 3
uniform float opticStripeAlong; // @slider -48 48 0.1 5
uniform float opticGlintRate; // @slider -24 24 0.1 2
uniform float opticBlueR; // @slider -1.5 2.5 0.01 0.006
uniform float opticBlueG; // @slider -1.5 2.5 0.01 0.421
uniform float opticBlueB; // @slider -1.5 2.5 0.01 1
uniform float opticRoseR; // @slider -1.5 2.5 0.01 1
uniform float opticRoseG; // @slider -1.5 2.5 0.01 0.004
uniform float opticRoseB; // @slider -1.5 2.5 0.01 0.27
uniform float opticGoldR; // @slider -1.5 2.5 0.01 1
uniform float opticGoldG; // @slider -1.5 2.5 0.01 0.74
uniform float opticGoldB; // @slider -1.5 2.5 0.01 0.002
uniform float motionVortexAmp; // @slider -6 6 0.01 0.84
uniform float motionVortexFreq; // @slider -12 20 0.1 2.6
uniform float motionVortexRate; // @slider -8 8 0.1 0.75
uniform float motionRosetteRate; // @slider -2 2 0.01 0.12
uniform float motionRosetteSway; // @slider -2.25 3.75 0.01 0.6
uniform float motionRosetteSwayRate; // @slider -4 4 0.01 0.34
// @element-color 211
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
// @choices Geometria Automática | Original | Bipirâmide | Hélice | Coroa
uniform float Geometria; // @slider 0 4 1 0
// @choices Optica Automática | Original | Dispersão | Lente | Interferência
uniform float Optica; // @slider 0 4 1 0
uniform float sceneZoom; // @slider 0.65 1.8 0.01 1
uniform float pulseColor; // @slider 0 1 0.01 1
uniform float bassScale; // @slider 0 3 0.05 1
uniform float midSwing; // @slider -3 3 0.05 1
out vec4 color;
float dispersion,fringes;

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
// Three shutters on the same spinning light sculpture.
vec2 s22Project(vec3 v){return v.xy/max(.16,1.-v.z);}
float s22Exposure(float phase,float start,float stop){
  return smoothstep(start,start+.045,phase)*(1.-smoothstep(stop-.045,stop,phase));
}
// Beam profile: prism edges over a coloured glass body, with two falloff radii.
vec3 s22Edge(vec2 p,vec2 a,vec2 b,vec3 hue,float power,float flare,float gaps){
  vec2 v=b-a;
  float along=dot(p-a,v)/max(.00001,dot(v,v));
  float u=sat(along);
  float d=length(p-a-u*v);
  float w=(.0043+.014*flare+.063*flare*flare*u)*espessura;
  if(d>.27+4.*w)return vec3(0);
  float stripe=u*6.7+dot(a+b,vec2(.13,.28));
  float gate=1.-gaps*(1.-smoothstep(.025,.081,repeatDist(stripe)));
  gate*=1.-gaps*.87*(1.-smoothstep(.004,.014,repeatDist(stripe*2.17)));
  float tip=1.-smoothstep(.82,1.01,flare)*smoothstep(.86,1.,u);
  gate*=tip;
  float body=stroke(d,w/espessura);
  float rim=stroke(d-w*.74,.00085+.00096*flare);
  float h=bell(d/(w*2.6));
  float haze=bell(d/(.036+2.1*w+.05*flare));
  float hot=bell(d/(.0019*espessura+.15*w));
  float radiance=(body*.63+rim*.52+.49*h)*gate+.136*haze*tip;
  if(dispersion>.001){
    float side=dot(p-a,vec2(-v.y,v.x))*inversesqrt(max(.00001,dot(v,v)));
    float split=w*1.55+.003;
    hue+=dispersion*vec3(bell((side-split)/w),.12,bell((side+split)/w))*1.45;
  }
  if(fringes>.001){
    float waves=cos(opticStripeFreq*d-opticStripeRate*t+opticStripeAlong*u);
    radiance+=fringes*haze*(.26+.24*waves)*tip;
  }
  return power*(1.-smoothstep(.105+4.*w,.27+4.*w,d))*(hue*radiance+vec3(.40*hot+.16*rim)*gate+
         flare*(.25*hue*haze*tip+(.57*hot+.13*body)*gate));
}
vec3 s22Blue(vec2 p,float o){
  vec3 sum=vec3(0),blue=elementColor(0.,vec3(opticBlueR,opticBlueG,opticBlueB));
  for(int i=0;i<16;i++){
    if(dynamicColors())blue=elementColor(float(i));
    float a=float(i)*TAU/16.+o;
    vec3 v=vec3(.558*sin(a),1.005,.225*cos(a));
    vec3 n=vec3(.558*sin(a+TAU/16.),1.005,.225*cos(a+TAU/16.));
    vec2 b=s22Project(v),c=s22Project(n);
    float l=1.05+.32*cos(a)+mid*float(i%3==0);
    sum+=s22Edge(p,b,b*vec2(1,-1),blue,1.16*l,.038,.17);
    sum+=s22Edge(vec2(p.x,abs(p.y)),b,c,blue,l,.0,.13);
    if(i%2==0){
      vec2 farPoint=s22Project(vec3(2.24*sin(a+.26),0.,.47*cos(a+.26)));
      sum+=s22Edge(vec2(p.x,abs(p.y)),b,farPoint,blue,l,.033,.47);
    }
  }
  sum+=s22Edge(p,vec2(-2.,0),vec2(2.,0),blue,.32,.0,.74);
  return sum;
}
vec3 s22Pink(vec2 p,float o,float fft){
  vec3 sum=vec3(0),pink=elementColor(17.,vec3(opticRoseR,opticRoseG,opticRoseB),true);
  float sn=sin(o),cs=cos(o),boost=pow(max(0.,cs),11.);
  vec2 a=s22Project(vec3(1.385*sn,0.,.57*cs));
  vec2 b=s22Project(vec3(.27*sin(o+1.18),.412+.082*cos(2.*o),-.079*cs));
  vec2 c=s22Project(vec3(.285*sin(o+1.33),-.41-.051*sin(o),.13*cs));
  vec2 d=s22Project(vec3(-.68*sn,.122*cos(o*2.0),-.38*cs));
  vec2 f=s22Project(vec3(-1.28*sn,-.172,.25*cos(o+.67)));
  // As the frame turns broadside its outer rails pass behind the centre post.
  float broad=smoothstep(.4,.97,-cs);
  a=mix(a,vec2(-1.21+.66*sn,0.),broad);
  b=mix(b,vec2(.24*sn,.52),broad);
  c=mix(c,vec2(.19*sn,-.465),broad);
  d=mix(d,vec2(1.10+.45*sn,0.),broad);
  f=mix(f,vec2(.47*sn,-.18),broad);
  float beam=(1.+.15*low)*(.78+boost*.78);
  for(int i=0;i<2;i++){
    vec2 e=i==0?b:c;
    vec2 ray=a+(a-e)*3.39;
    sum+=s22Edge(p,a,ray,pink,beam,.13+.78*boost,.05);
    sum+=s22Edge(p,a,e,pink,1.27,.035,.62);
    sum+=s22Edge(p,e,d,pink,.75+.51*broad+.21*fft,.0,.92);
    sum+=s22Edge(p,d,d+(d-e)*4.6,pink,.55,.0,1.);
    sum+=s22Edge(p,e,f,pink,.48,.0,1.);
    vec2 q=vec2(-1.39*cos(o+.05),i==0?1.34:-1.34);
    sum+=s22Edge(p,q,f,pink,.48+mid,.0,.96);
    sum+=s22Edge(p,q,d,pink,.35,.0,.94);
  }
  sum+=s22Edge(p,b,c,pink,.61+.55*broad,.0,.93);
  sum+=s22Edge(p,f,d,pink,.54,.0,.8);
  sum+=s22Edge(p,a,d,pink,.86,.046,.6);
  sum+=s22Edge(p,vec2(-1.41*cs,-1.42),vec2(-1.29*cs,1.44),pink,boost,.02,.25);
  float side=1.-2.*smoothstep(-.03,.03,sn);
  vec2 tail=a+vec2(side*(1.63+.7*abs(sn)),-.12*cs);
  sum+=s22Edge(p,a,tail,pink,1.42*boost,1.,.0);
  sum+=s22Edge(p,a,tail-vec2(0,.32),pink,1.55*boost,1.,.0);
  return sum;
}
// Keyed points of the smaller gimbal, in camera space.
vec3 s22Point(vec3 a,vec3 b,vec3 c,vec3 d,float s){
  return s<1.?mix(a,b,s):s<2.?mix(b,c,s-1.):s<3.?mix(c,d,s-2.):mix(d,a,s-3.);
}
vec3 s22Gold(vec2 p,float s,float fft){
  vec3 gold=elementColor(18.,vec3(opticGoldR,opticGoldG,opticGoldB),true),sum=vec3(0);
  vec2 a=s22Project(s22Point(vec3(0,.49,.125),vec3(-.12,.31,.18),vec3(.23,.43,-.03),vec3(.35,.32,.2),s));
  vec2 b=s22Project(s22Point(vec3(-.38,-.29,.09),vec3(-.47,-.41,-.06),vec3(-.42,.046,.14),vec3(-.353,-.399,.14),s));
  vec2 c=s22Project(s22Point(vec3(.53,-.29,-.23),vec3(.42,-.33,-.13),vec3(.236,-.35,-.05),vec3(.547,-.55,.07),s));
  vec2 d=s22Project(s22Point(vec3(.47,-.25,.45),vec3(.37,.26,.5),vec3(.32,.24,.25),vec3(-.46,.49,.29),s));
  vec2 f=s22Project(s22Point(vec3(-1.49,.71,-.13),vec3(-.86,-.48,.3),vec3(.06,.86,-.05),vec3(-1.02,.57,.31),s));
  vec2 g=s22Project(s22Point(vec3(.91,.54,.25),vec3(.69,.84,.16),vec3(1.27,.74,.22),vec3(.92,-.52,.16),s));
  float early=1.-smoothstep(.08,1.01,s),late=smoothstep(2.02,2.94,s);
  float lift=1.+.15*low;
  for(int i=0;i<3;i++){
    vec2 u=i==0?a:i==1?b:c;
    vec2 v=i==0?b:i==1?c:a;
    float hot=i==0?late:i==1?.32*late:.3*late;
    float lead=i==2?.06:early;
    sum+=s22Edge(p,u,v,gold,.85+.78*hot,.32*hot,.82-.61*hot);
    sum+=s22Edge(p,u,d,gold,.78+.83*lead,.19*lead,.71);
    sum+=s22Edge(p,d,d+2.75*(d-u),gold,lift*(.37+1.46*lead),.61*lead,.92-.84*lead);
    sum+=s22Edge(p,u,i==0?g:f,gold,.55+fft*.28,.0,.96);
    sum+=s22Edge(p,u,u+2.4*(u-(i==0?g:f)),gold,.44+.32*mid,.0,.97);
  }
  sum+=s22Edge(p,f,d,gold,.68,.0,.93);
  sum+=s22Edge(p,g,c,gold,.68,.0,.82);
  sum+=s22Edge(p,g,d,gold,.53,.0,.93);
  sum+=s22Edge(p,g,g+3.*(g-c),gold,.63,.0,.85);
  sum+=s22Edge(p,f,f+3.*(f-d),gold,.49,.0,.92);
  return sum;
}
// Project shared vertices once per strip. The two rails meet at the poles
// of the bipyramid, wind around the helix or form a folded annulus.
vec2 crystalPoint(float k,float rail,float kind,float count){
  float u=k/count,a=TAU*u+.51*t;
  vec3 v;
  if(kind<2.5){
    v=rail==0.?vec3(.83*cos(a),.83*sin(a),.09*sin(3.*a)):
      vec3(0.,0.,rail*(1.13+.15*low));
  }else if(kind<3.5){
    a=TAU*1.65*u+.85*t+rail*TAU*.5;
    v=vec3(.54*cos(a),.54*sin(a),2.95*(u-.5));
  }else{
    float r=mix(1.06+.09*low,.48+.12*mid,rail);
    a+=rail*TAU*.5/count;
    v=vec3(r*cos(a),r*sin(a),(.19+.08*mid)*cos(3.14159265*k)*(1.-2.*rail));
  }
  v.yz=rot(kind<3.5?1.19+.31*sin(.62*t):.53*sin(.81*t))*v.yz;
  v.xy=rot(kind<2.5?.46*t:kind<3.5?1.08+.31*cos(.48*t):.16*t)*v.xy;
  v.z*=.29;
  return s22Project(v);
}
vec3 crystal(vec2 p,float kind){
  int n=kind<2.5?7:kind<3.5?18:12;
  vec2 a=crystalPoint(0.,0.,kind,float(n));
  vec2 b=crystalPoint(0.,1.,kind,float(n));
  vec2 pole=crystalPoint(0.,-1.,kind,float(n));
  vec3 sum=vec3(.006,.002,.012);
  for(int i=0;i<18;i++){
    if(i>=n)break;
    float k=float(i+1);
    vec2 c=crystalPoint(k,0.,kind,float(n));
    vec2 d=crystalPoint(k,1.,kind,float(n));
    float glint=pow(pulse(TAU*k/float(n)-opticGlintRate*t),8.);
    vec3 ice=mix(vec3(.02,.83,1.),vec3(.45,.06,1.),pulse(k*.8+t));
    vec3 fire=mix(vec3(1.,.05,.38),vec3(1.,.7,.04),glint);
    ice=elementColor(k,ice);
    fire=elementColor(k,fire,true);
    sum+=s22Edge(p,a,c,ice,1.2,.04+.23*glint,.15);
    sum+=s22Edge(p,a,b,fire,.78+mid,.06,.66);
    if(kind<2.5)sum+=s22Edge(p,a,pole,ice,.91,.11,.34);
    else{
      sum+=s22Edge(p,b,d,fire,1.05,.07+.19*glint,.18);
      if(kind>3.5)sum+=s22Edge(p,b,c,ice,.54,.01,.81);
    }
    a=c;b=d;
  }
  return sum;
}
vec3 scene22(vec2 p){
  p*=min(1.,.49+.51*iResolution.x/iResolution.y/1.775);
  float cycle=t/4.585;
  float kind=Geometria;
  float blend=kind>1.5?1.:0.;
  if(kind<.5){
    kind=1.+mod(floor(cycle),4.);
    if(kind>1.5)blend=smoothstep(0.,.14,min(fract(cycle),1.-fract(cycle)));
  }
  if(blend>=1.)return crystal(p,kind);
  float clock=mod(t,4.585),phase=fract((clock-.022)/.3527);
  float blue=s22Exposure(phase,.0,.508);
  float pink=1.-s22Exposure(phase,.032,.415);
  float gold=1.-s22Exposure(phase,.685,.98);
  gold*=1.-s22Exposure(clock,.145,.329);
  float amber=s22Exposure(clock,2.03,2.215);
  gold=max(gold,amber);pink*=1.-amber;blue*=1.-amber;
  float s=clock<2.68?clock/1.34:clock<3.94?2.+(clock-2.68)/1.26:3.+(clock-3.94)/.645;
  float fft=band(.28+.15*p.x+.082*p.y);
  vec3 sum=vec3(.007,.002,.006);
  if(blue>.0)sum+=blue*s22Blue(p,.21+.428*clock);
  if(pink>.0)sum+=pink*s22Pink(p,(clock-2.78)*1.145+1.033*smoothstep(3.75,4.585,clock),fft);
  if(gold>.0)sum+=gold*s22Gold(p,s,fft);
  if(blend>0.)sum=mix(sum,crystal(p,kind),blend);
  return clamp(sum,0.,1.);
}
void main(){
 px=2./iResolution.y;t=iTime;
 low=iLook.y*audioAmount;mid=iLook.z*audioAmount;high=iLook.w*audioAmount;
 vec2 p=(gl_FragCoord.xy-.5*iResolution.xy)*px;
  p /= sceneZoom;
  vec3 sound=iLook.yzw*audioAmount;
  float radius=length(p);
  p*=1.-.078*bassScale*sound.x;
  float epoch=t/5.73;
  float mode=Optica<.5?1.+mod(floor(epoch),4.):Optica;
  float strength=Optica<.5?smoothstep(0.,.2,min(fract(epoch),1.-fract(epoch))):1.;
  dispersion=mode==2.?strength*(.8+.4*high):0.;
  fringes=mode==4.?strength:0.;
  if(mode==3.)p*=1.+strength*(.23+.07*sin(t))*(radius*radius-1.)/(1.+radius*radius);
  float turn=.055*midSwing*sound.y;
  if(Arranjo>.5 && Arranjo<1.5)turn+=motionVortexAmp*sin(motionVortexFreq*radius-motionVortexRate*iTime);
  else if(Arranjo>1.5){
    float sector=abs(mod(atan(p.y,p.x+1e-6)+motionRosetteRate*iTime,1.047198)-.523599);
    p=length(p)*vec2(cos(sector),sin(sector));
    turn+=motionRosetteSway*sin(motionRosetteSwayRate*iTime);
  }
  p=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*p;
 color=vec4(clamp(scene22(p),0.,1.),1.);
  if(dynamicColors())return;
  vec3 lit=max(color.rgb,vec3(0.));
  float gleam=max(lit.r,max(lit.g,lit.b));
  if(Arranjo>.5 && Arranjo<1.5)lit=.23*lit+.77*gleam*mix(vec3(.08,.49,.72),vec3(.95,1.,1.),gleam);
  else if(Arranjo>1.5)lit=.32*lit+.68*gleam*mix(vec3(.72,.08,.43),vec3(1.,.76,.42),gleam);
  color.rgb=lit+sound.z*gleam*(1.-lit)*.36;
  float pulseLight=gleam;
  float tintWeight=pulseColor*audioAmount*iPulseTint.a*smoothstep(.025,.52,pulseLight);
  color.rgb=mix(color.rgb,iPulseTint.rgb*pulseLight,tintWeight);
}
