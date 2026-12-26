#version 300 es
precision highp float;
uniform float motionVortexAmp; // @slider -6 6 0.01 0.84
uniform float motionVortexFreq; // @slider -12 20 0.1 2.6
uniform float motionVortexRate; // @slider -8 8 0.1 0.75
uniform float motionRosetteRate; // @slider -2 2 0.01 0.12
uniform float motionRosetteSway; // @slider -2.25 3.75 0.01 0.6
uniform float motionRosetteSwayRate; // @slider -4 4 0.01 0.34
uniform float comicPaperSpeed; // @slider -1.6 1.6 0.01 0.105
uniform float comicSparkSize; // @slider -0.3325 0.6795 0.001 0.112
uniform float comicSparkAmp; // @slider -0.12 0.2 0.001 0.047
uniform float comicSparkRate; // @slider -32 32 0.1 3
uniform float comicFloatAmp; // @slider -0.43 0.45 0.001 0.028
uniform float comicFloatRate; // @slider -20 20 0.1 1.83
uniform float comicSizeBase; // @slider -1.15 2.45 0.01 0.912
uniform float comicPulseSize; // @slider -0.3 0.5 0.001 0.056
uniform float comicGrain; // @slider -0.225 0.375 0.001 0.052
uniform float comicPaperLemonR; // @slider -1.5 2.5 0.01 0.977
uniform float comicPaperLemonG; // @slider -1.5 2.5 0.01 0.976
uniform float comicPaperLemonB; // @slider -1.5 2.5 0.01 0.394
uniform float comicPaperPeachR; // @slider -1.5 2.5 0.01 1
uniform float comicPaperPeachG; // @slider -1.5 2.5 0.01 0.789
uniform float comicPaperPeachB; // @slider -1.5 2.5 0.01 0.55
uniform float comicPaperPinkR; // @slider -1.5 2.5 0.01 1
uniform float comicPaperPinkG; // @slider -1.5 2.5 0.01 0.644
uniform float comicPaperPinkB; // @slider -1.5 2.5 0.01 0.733
uniform float comicPaperGoldR; // @slider -1.5 2.5 0.01 1
uniform float comicPaperGoldG; // @slider -1.5 2.5 0.01 0.879
uniform float comicPaperGoldB; // @slider -1.5 2.5 0.01 0.465
// @element-color 344
precision highp int;
uniform vec3 iResolution;
uniform float iTime;
uniform vec4 iLook;
uniform vec4 iPulseTint; // dominant frequency RGB + attack envelope
uniform float zoom; // @slider 0.55 2 0.01 1
uniform float giro; // @slider 0 2 0.01 1
uniform float figura; // @slider 0 5 1 0
uniform float audioAmount; // @slider 0 1 0.01 0.72
// @choices Arranjo Original | Vórtice | Rosácea
uniform float Arranjo; // @slider 0 2 1 0
uniform float pulseColor; // @slider 0 1 0.01 1
uniform float bassScale; // @slider 0 3 0.05 1
uniform float midSwing; // @slider -3 3 0.05 1
out vec4 color;

const float TAU=6.2831853;
// Lemon ink, raspberry shadows and warm unprinted highlights.
const vec3 ink=vec3(.52,.038,.275), cream=vec3(1.,.994,.69);
const vec3 pink=vec3(.975,.255,.485), lime=vec3(.986,.966,.045);
const vec3 gold=vec3(1.,.795,.045), blue=vec3(.825,.105,.43), mint=vec3(1.,.901,.09);
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
 q+=dot(q,q.yzx+19.19);
 return fract((q.x+q.y)*q.z);
}
vec3 paper(float i){
 i=mod(i,4.);
 if(i<1.)return vec3(comicPaperLemonR,comicPaperLemonG,comicPaperLemonB);
 if(i<2.)return vec3(comicPaperPeachR,comicPaperPeachG,comicPaperPeachB);
 if(i<3.)return vec3(comicPaperPinkR,comicPaperPinkG,comicPaperPinkB);
 return vec3(comicPaperGoldR,comicPaperGoldG,comicPaperGoldB);
}
// Orthographic rays in toy space. Keep just the front intersection and
// its gradient, so even the small parts occlude one another as they turn.
vec3 origin,axis,normal,paint;
float depth=-5.,edge=10.,pixel;
void oval(vec3 center,vec3 radii,vec3 pigment,mat2 turn){
 vec3 p=origin-center,d=axis;
 p.xy=turn*p.xy; d.xy=turn*d.xy;
 p/=radii; d/=radii;
 float inv=1./dot(d,d), z=-dot(p,d)*inv;
 vec3 foot=p+z*d;
 float h=1.-dot(foot,foot);
 float dist=-.5*h/max(.01,length(foot/radii));
 edge=min(edge,dist);
 if(h<0.)return;
 z+=sqrt(h*inv);
 if(z<=depth)return;
 depth=z;
 normal=(p+z*d)/radii;
 normal.xy=normal.xy*turn;
 paint=mix(pigment,ink,1.-smoothstep(.008,.008+pixel,-dist));
}
void oval(vec3 c,vec3 r,vec3 dye){oval(c,r,dye,mat2(1.));}
void ball(vec3 c,float r,vec3 dye){oval(c,vec3(r),dye);}
// Print the face on the visible surface in object coordinates. The
// markings follow the curved head and disappear at the far silhouette.
void face(vec2 eye,vec2 size,float angle,float mouth,float width){
 vec3 hit=origin+depth*axis;
 if(depth< -4. || hit.z<=0.)return;
 vec2 uv=vec2(abs(hit.x),hit.y);
 vec2 e=rot(-angle)*(uv-eye);
 float eyeDist=(length(e/size)-1.)*min(size.x,size.y);
 float aa=max(pixel,.003);
 float x=uv.x/width;
 float y=uv.y-mouth-.048*x*x;
 float lip=max(abs(y)-.046*(1.-x*x)-.009,uv.x-width);
 float tongue=length(vec2(uv.x,(y+.056)*1.7))-.057;
 vec3 smile=mix(ink,pink,1.-smoothstep(-aa,aa,tongue));
 paint=mix(paint,smile,1.-smoothstep(-aa*.5,aa*.5,lip));
 vec2 eyeUV=e/size;
 float glint=length(eyeUV-vec2(-.19,.34));
 vec3 iris=mix(ink,blue,smoothstep(-.1,.95,-eyeUV.y));
 iris=mix(iris,cream,1.-smoothstep(.22,.22+aa/size.y,glint));
 paint=mix(paint,iris,1.-smoothstep(-aa*.5,aa*.5,eyeDist));
 vec2 cheek=uv-vec2(eye.x+size.x*.79,eye.y-size.y-.048);
 float blush=length(cheek*vec2(.65,1.))-.032;
 paint=mix(paint,pink,.85*(1.-smoothstep(-aa,aa,blush)));
}
void flower(vec3 accent){
 for(int i=0;i<9;i++){
  float a=TAU*float(i)/9.;
  oval(vec3(rot(a)*vec2(.535,0.),.045*cos(3.*a)),vec3(.34,.209,.155),accent,rot(-a));
 }
 oval(vec3(0.),vec3(.402,.402,.277),gold);
 for(int i=0;i<5;i++){
  float a=TAU*float(i)/5.;
  oval(vec3(rot(a)*vec2(.21,0.),-.212),vec3(.237,.111,.075),lime,rot(-a));
 }
 ball(vec3(0.,0.,-.247),.132,mint);
 face(vec2(.124,.068),vec2(.06,.098),0.,-.139,.145);
}
void saucer(vec3 accent,float flash){
 oval(vec3(0.,.114,0.),vec3(.488,.455,.488),pink);
 oval(vec3(0.,-.112,0.),vec3(.89,.202,.89),accent);
 oval(vec3(0.,-.155,0.),vec3(.91,.1,.91),blue);
 oval(vec3(0.,-.27,0.),vec3(.48,.14,.48),gold);
 for(int i=0;i<12;i++){
  float a=TAU*float(i)/12.;
  ball(vec3(.86*cos(a),-.126,.86*sin(a)),.061,mix(gold,cream,.5+.5*sin(a*3.+flash)));
 }
}
void alien(float blink){
 oval(vec3(0.,.022,0.),vec3(.675,.565,.508),lime);
 oval(vec3(0.,-.25,0.),vec3(.434,.401,.399),lime);
 for(int i=-1;i<=1;i+=2){
  float k=float(i);
  oval(vec3(k*.376,.51,0.),vec3(.038,.246,.038),ink,rot(k*.45));
  ball(vec3(k*.47,.708,0.),.107,pink);
  ball(vec3(.241*k,.21,-.421),.075,mint);
 }
 face(vec2(.294,-.059),vec2(.213,.131*blink),.63,-.371,.122);
}
void mushroom(vec3 accent){
 oval(vec3(0.,-.313,0.),vec3(.408,.494,.377),cream);
 oval(vec3(0.,.216,0.),vec3(.787,.561,.757),mix(accent,pink,.32));
 oval(vec3(0.,.036,0.),vec3(.79,.163,.763),gold);
 for(int i=0;i<7;i++){
  float a=TAU*float(i)/7.;
  ball(vec3(.606*cos(a),.435,.584*sin(a)),.158,cream);
 }
 ball(vec3(0.,.684,0.),.168,cream);
 face(vec2(.151,-.364),vec2(.059,.083),0.,-.51,.113);
}
void planet(float a){
 ball(vec3(0.),.55,lime);
 oval(vec3(0.),vec3(.94,.045,.94),gold);
 oval(vec3(0.),vec3(.772,.063,.772),pink);
 oval(vec3(0.,.19,0.),vec3(.532,.104,.532),pink);
 oval(vec3(0.,-.265,0.),vec3(.501,.082,.501),gold);
 ball(vec3(.724*cos(a),.475,.724*sin(a)),.124,cream);
}
void main(){
 float t=iTime;
 vec3 audio=clamp(iLook.yzw,0.,1.)*audioAmount;
 // Staggered lattice in drawing units, with local y pointing up.
 const float unit=52.;
 pixel=540./(zoom*iResolution.y*unit);
 vec2 p=(gl_FragCoord.xy-.5*iResolution.xy)*pixel*unit;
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
 float row=floor((-p.y+42.)/109.);
 p.x+=mix(-8.,60.,mod(row,2.));
 vec2 id=vec2(floor(p.x/141.+.5),row);
 vec2 q=(p-vec2(id.x*141.,-row*109.-12.))/unit;
 float beat=t*comicPaperSpeed;
 vec3 bg=mix(paper(floor(beat)),paper(floor(beat)+1.),smoothstep(.62,1.,fract(beat)));
 float phase=TAU*hash(id+17.);
 float kind=figura>.5?round(figura)-1.:mod(id.x+2.*id.y,5.);
 vec2 star=abs(q-vec2(.87,.82));
 float sparkle=comicSparkSize+comicSparkAmp*sin(t*comicSparkRate+phase)+.075*audio.z;
 float crossShape=sqrt(star.x)+sqrt(star.y);
 vec3 col=mix(bg,cream,1.-smoothstep(sqrt(max(0.,sparkle)),sqrt(max(0.,sparkle))+pixel*2.,crossShape));
 q.y+=comicFloatAmp*sin(comicFloatRate*t+phase);
 // Scale about the toy's center, keeping grid spacing and paper fixed.
 float drive=mix(audio.x,audio.y,.35*hash(id+9.));
 float size=comicSizeBase+.036*sin(3.2*t+phase)+comicPulseSize*drive*(2.-drive);
 q/=max(.001,size);
 pixel/=max(.001,size);
 if(dot(q,q)<1.01){
  // Ease into the rotation independently, then maintain a steady speed.
  float grit=hash(floor(q*58.));
  q+=.005*sin(q.yx*17.+q*4.)+.003*sin(q*31.+q.yx*13.)+.006*(grit-.5);
  float elapsed=max(0.,t-1.6*hash(id+31.));
  float spin=giro*(elapsed-.8*(1.-exp(-elapsed/.8)));
  float turn=spin*(.68+.36*hash(id+8.))+.93*sin(phase)+.12*audio.x;
  float yaw=turn;
  float tilt=.21*sin(phase+.93*spin);
  float roll=.16*cos(spin+phase);
  float wave=.5-.5*cos(.92*t+id.x*.63+id.y*.91);
  vec3 candy=mix(lime,gold,.18+.71*wave);
  vec3 accent=mix(lime,mint,wave);
  // Spin round objects about a transverse axis so their rotation
  // reveals the underside, even when their silhouette is symmetric.
  if(kind<.5)roll+=.32*spin;
  else if(kind<1.5){tilt=turn; yaw=.86*spin+phase; roll+=.32; accent=candy;}
  else if(kind>3.5){tilt=turn; yaw=.63*spin; roll-=.49;}
  else if(kind>2.5)accent=candy;
  origin=vec3(rot(roll)*q,0.);axis=vec3(0.,0.,1.);
  origin.yz=rot(tilt)*origin.yz;axis.yz=rot(tilt)*axis.yz;
  origin.xz=rot(yaw)*origin.xz;axis.xz=rot(yaw)*axis.xz;
  if(kind<.5)flower(accent);
  else if(kind<1.5)saucer(accent,t*5.);
  else if(kind<2.5)alien(.18+.82*smoothstep(.001,.027,1.-cos(2.*t+phase)));
  else if(kind<3.5)mushroom(accent);
  else planet(spin*1.75+phase);
  if(depth>-4.){
   vec3 n=normalize(normal);
   n.xz=n.xz*rot(yaw);n.yz=n.yz*rot(tilt);n.xy=n.xy*rot(roll);
   float light=dot(n,vec3(-.48,.64,.60));
   // Broken pen hatching in the shade, with a narrow rim of dry ink.
   float shade=1.-smoothstep(.03,.31,light);
   float hatch=sin(dot(q,vec2(95.,71.))+1.3*sin(21.*q.y));
   float flecks=smoothstep(.59,.91,.65*grit+.35*hatch+.16);
   float rim=1.-smoothstep(.12,.37,n.z);
   vec3 dye=mix(vec3(.68,.31,.115),ink,.38+.59*grit);
   // Re-ink the enamel only. Keep faces, pen outlines and paper legible.
   if(dynamicColors()){
    float enamel=smoothstep(.62,.96,paint.r)*(1.-smoothstep(.57,.7,paint.b));
    paint=mix(paint,elementColor(id.x+41.*id.y,mod(id.x+3.*id.y,6.)==0.),.88*enamel);
   }
   col=mix(paint,dye,shade*(.095+.48*flecks)+rim*.24);
   float shine=dot(n,normalize(vec3(-.37,.45,1.)));
   col=mix(col,cream,(.62+.25*audio.y)*smoothstep(.96,.981,shine)*smoothstep(.62,.85,paint.r));
  }
  if(edge>=0.)col=mix(col,ink,1.-smoothstep(.006,.006+pixel,edge));
 }
 color=vec4(col+comicGrain*(hash(gl_FragCoord.xy)-.5),1.);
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
