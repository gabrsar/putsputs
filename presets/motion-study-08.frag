#version 300 es
precision highp float;
uniform float paperGrainGain; // @slider -0.225 0.375 0.001 0.047
uniform float paperGrainScale; // @slider -16.75 29.25 0.1 4
uniform float paperFineWidth; // @slider -1.675 2.925 0.01 0.44
uniform float paperFineTreble; // @slider -1.8 3 0.01 0.44
uniform float paperBoldWidth; // @slider -1.9 3.7 0.01 0.84
uniform float paperBaseR; // @slider -1.5 2.5 0.01 0.985
uniform float paperBaseG; // @slider -1.5 2.5 0.01 0.968
uniform float paperBaseB; // @slider -1.5 2.5 0.01 0.919
precision highp int;
// @element-color 331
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
// Pen positions in a 320 x 172 camera gate. Each span carries the
// arrival times of the nib at its two ends, in seconds.
void s08Sweep(inout vec4 ink, vec2 p, float pixel, vec3 pen, vec2 span,
              vec2 a, vec2 b, vec2 c, vec2 d, vec2 drag, float grain) {
  vec2 range = clamp((pen.xy-span.x)/(span.y-span.x),0.,1.);
  if(range.y<=range.x) return;
  vec2 lo=min(min(a,b),min(c,d)), hi=max(max(a,b),max(c,d));
  bool pickup=dot(drag,drag)>.5;
  float pad=pen.z+2.+pixel+(pickup?34.:0.);
  if(any(greaterThan(max(lo-p,p-hi),vec2(pad)))) return;

  // Search a narrow strip behind the moving nib for wet pigment.
  // Compress the tangent axis so the same nearest-point solver can
  // measure an elongated footprint on the pickup pass.
  if(pickup){
    p-=drag*10.;
    a-=drag*(.81*dot(a-p,drag));
    b-=drag*(.81*dot(b-p,drag));
    c-=drag*(.81*dot(c-p,drag));
    d-=drag*(.81*dot(d-p,drag));
  }

  // Clip the cubic before subdivision so that the tip travels continuously.
  vec2 v=3.*(b-a), w=3.*(c-2.*b+a), z=d-a-v-w;
  float u=range.x;
  vec2 last=a+u*(v+u*(w+u*z));
  float life=max(.001,pen.y-pen.x);
  // Bracket the nearest point without faceting the silhouette. Then
  // refine against the actual polynomial including the varying radius.
  float closest=1e6, best=u;
  for(int i=1;i<=7;i++){
    float end=mix(range.x,range.y,float(i)/7.);
    vec2 pt=a+end*(v+end*(w+end*z));
    vec2 axis=pt-last;
    float s=sat(dot(axis,p-last)/max(.00001,dot(axis,axis)));
    vec2 delta=p-last-axis*s;
    float test=dot(delta,delta);
    if(test<closest){closest=test;best=mix(u,end,s);}
    last=pt;
    u=end;
  }
  if(closest>sq(pad+5.)) return;
  float slope=(span.y-span.x)/life;
  u=best;
  for(int i=0;i<2;i++){
    vec2 d0=a+u*(v+u*(w+u*z))-p;
    vec2 d1=v+u*(2.*w+u*3.*z);
    vec2 d2=2.*w+6.*u*z;
    float k=sat((mix(span.x,span.y,u)-pen.x)/life);
    float tip=max(0.,1.-2.35*k);
    float dr=pen.z*slope*(4.7*tip*(.83+.17*k)+.17*(1.-tip*tip));
    float stepSize=(dot(d0,d1)-length(d0)*dr)/max(.01,dot(d1,d1)+dot(d0,d2));
    u=clamp(u-clamp(stepSize,-.094,.094),range.x,range.y);
  }
  float k=sat((mix(span.x,span.y,u)-pen.x)/life);
  float r=pen.z*(1.-sq(1.-sat(k*2.35)))*(.83+.17*k);
  vec2 delta=a+u*(v+u*(w+u*z))-p;
  vec2 velocity=(v+u*(2.*w+u*3.*z))/(span.y-span.x);
  float age=pen.y-mix(span.x,span.y,u);
  float density;
  if(pickup){
    float back=10.-dot(delta,drag)/.19;
    float side=abs(dot(delta,vec2(-drag.y,drag.x)));
    density=(1.-smoothstep(.2*r,r+2.3,side))*smoothstep(-2.,4.,back)
            *(1.-smoothstep(2.,33.,back))*smoothstep(0.,.42,k);
  }else{
    float dist=length(delta);
    float edge=dist-r+.31*grain;
    float aa=max(.17,pixel*.72);
    float body=1.-smoothstep(-aa,aa,edge);
    float bleed=1.-smoothstep(-.3,1.1+aa,edge);
    // Keep the profile monotonic so joins do not leave circular seams.
    float core=1.-smoothstep(0.,r+aa,dist);
    density=(.85*body+.15*bleed)*(.84+.13*core+.11*grain+.05*high)
            *smoothstep(0.,.11,k);
  }
  if(density>ink.x)ink=vec4(density,velocity,age);
}

// Optical density adds as translucent layers accumulate on the sheet.
vec3 s08Dye(float hue, float id){
  vec3 wheel=abs(fract(hue+vec3(0.,.66667,.33333))*6.-3.);
  vec3 tint=mix(vec3(.17),vec3(.998),smoothstep(.55,1.9,wheel));
  return -log(elementColor(id,tint,id>=7.));
}

vec3 scene08(vec2 p) {
  float aspect=iResolution.x/iResolution.y;
  if(aspect<1.) { p=vec2(-p.y,p.x)/aspect; aspect=1./aspect; }
  vec2 gate=p*vec2(160./aspect,-86.);
  vec2 paperUV=gate*paperGrainScale;
  float tooth=hash(floor(gl_FragCoord.xy))-.5;
  float fiber=hash(floor(paperUV*vec2(.29,1.3)))-.5;
  float grain=tooth+.65*fiber;
  vec3 paper=vec3(paperBaseR,paperBaseG,paperBaseB)+paperGrainGain*grain;
  vec3 density=vec3(0.),carried=vec3(0.);
  vec4 strongest=vec4(0.);
  int penId=-1;
  // Only shaded pixels need the second search. Use the local tangent
  // and deposition time of the stroke under this pixel.
  for(int pass=0;pass<2;pass++){
    bool pickup=pass==1;
    if(pickup&&strongest.x<.01)break;
    vec2 dir=strongest.yz/max(.001,length(strongest.yz));
    float clock=t-(pickup?strongest.w+min(.15,10./max(1.,length(strongest.yz))):0.);
    float amount=0.;
    for(int layer=0;layer<2;layer++){
      bool fine=layer==1;
      float scale=fine?-1.28:1.;
      vec2 drag=pickup?dir*sign(scale):vec2(0.);
      float pixel=320./max(iResolution.x,iResolution.y)*abs(scale);
      vec2 q=vec2(160.,86.)+scale*gate;
      float time=fine?clock*1.17+.83:clock;
      float width=pow(espessura,.72)*(fine?paperFineWidth+paperFineTreble*high:paperBoldWidth+.52*low);
      float trail=(fine?.72+.67*high:1.+.85*mid);
      float hue=.021*clock+(fine?.47:0.);
      vec4 mark;
      vec3 nib;
      float h;
      #define s08Segment(t0,t1,ax,ay,bx,by,cx,cy,dx,dy) s08Sweep(mark,q,pixel,nib,vec2(t0,t1),vec2(ax,ay),vec2(bx,by),vec2(cx,cy),vec2(dx,dy),drag,grain)
      #define s08Deposit(id,offset) { \
        int index=layer*7+id; \
        if(!pickup && mark.x>0.){ \
          density+=mark.x*s08Dye(hue+offset,float(index)); \
          if(mark.x>strongest.x){ \
            strongest=vec4(mark.x,mark.yz*(fine?1.17:1.)/scale,mark.w/(fine?1.17:1.)); \
            penId=index; \
          } \
        }else if(pickup && index!=penId && mark.x>0.){ \
          carried+=mark.x*s08Dye(hue+offset,float(index)); \
          amount+=mark.x; \
        } \
      }
      // Leave enough time after each curve for its longest tail to clear.

      // Left hook
      h=-.18+mod(time+.49+.045*low,1.96);
      mark=vec4(0.);
      nib=vec3(h-.31*trail,h,(3.75)*width);
      s08Segment(-.18,.08, 34,63, 43,78, 57,135, 97,120);
      s08Segment(.08,.28, 97,120, 111,115, 117,98, 117,81);
      s08Segment(.28,.50, 117,81, 117,21, 59,5, 28,58);
      s08Segment(.50,.76, 28,58, 5,97, 21,143, 43,150);
      s08Segment(.76,1.08, 43,150, 63,156, 109,196, 206,201);
      s08Deposit(0,.49)

      // Central S
      h=.46+mod(time+.74+.045*mid,2.21);
      mark=vec4(0.);
      nib=vec3(h-.18*trail,h,(2.8)*width);
      s08Segment(.46,.95, 350,158, 314,70, 326,39, 268,19);
      s08Segment(.95,1.09, 268,19, 216,2, 207,88, 212,113);
      s08Segment(1.09,1.25, 212,113, 228,217, 333,127, 288,77);
      s08Segment(1.25,1.34, 288,77, 245,29, 213,10, 181,16);
      s08Segment(1.34,1.45, 181,16, 126,26, 102,143, 50,122);
      s08Segment(1.45,1.57, 50,122, 20,110, 2,33, 42,-5);
      s08Segment(1.57,1.74, 42,-5, 59,-21, 82,-42, 114,-47);
      s08Deposit(1,.94)

      // Dive
      h=1.43+mod(time+.10+.045*high,1.37);
      mark=vec4(0.);
      nib=vec3(h-.13*trail,h,(4.6)*width);
      s08Segment(1.43,1.77, 316,39, 302,15, 259,-14, 211,33);
      s08Segment(1.77,2.12, 211,33, 161,82, 113,20, 86,-20);
      s08Deposit(2,.09)

      // Underline
      h=2.12+mod(time+.62+.045*low,1.93);
      mark=vec4(0.);
      nib=vec3(h-.37*trail,h,(4.04)*width);
      s08Segment(2.12,2.66, -12,244, -7,175, 22,113, 102,141);
      s08Segment(2.66,2.88, 102,141, 174,166, 181,204, 290,149);
      s08Segment(2.88,3.26, 290,149, 357,115, 349,21, 409,1);
      s08Deposit(3,.61)

      // Crown
      h=3.28+mod(time+.92+.045*mid,2.38);
      mark=vec4(0.);
      nib=vec3(h-.42*trail,h,(3.+4.*smoothstep(3.44,3.97,h)*(1.-smoothstep(4.05,4.41,h)))*width);
      s08Segment(3.28,3.63, 72,96, 74,74, 86,39, 129,26);
      s08Segment(3.63,3.95, 129,26, 186,9, 293,34, 287,78);
      s08Segment(3.95,4.10, 287,78, 284,107, 238,103, 237,74);
      s08Segment(4.10,4.38, 237,74, 236,48, 254,25, 289,23);
      s08Segment(4.38,4.66, 289,23, 302,21, 330,5, 347,2);
      s08Deposit(4,.79)

      // Left descent
      h=4.30+mod(time+.17+.045*high,1.66);
      mark=vec4(0.);
      nib=vec3(h-.22*trail,h,(2.53)*width);
      s08Segment(4.30,4.75, 155,-1, 91,7, 33,36, 67,88);
      s08Segment(4.75,5.17, 67,88, 103,143, 121,153, 33,181);
      s08Segment(5.17,5.38, 33,181, 23,184, 7,199, 6,222);
      s08Deposit(5,.38)

      // Pickup
      h=5.08+mod(time+.28+.045*high,.97);
      mark=vec4(0.);
      nib=vec3(h-.16*trail,h,(4.2)*width);
      s08Segment(5.08,5.37, 134,-25, 179,-56, 221,-37, 202,7);
      s08Segment(5.37,5.56, 202,7, 189,37, 242,-23, 248,-50);
      s08Deposit(6,.015)
      #undef s08Segment
      #undef s08Deposit
    }
    if(pickup){
      float transfer=.76*strongest.x*(1.+.38*grain)/max(1.,amount);
      density=density*(1.-.22*min(amount,1.))+transfer*carried;
    }
  }
  return paper*exp(-density);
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
 color=vec4(clamp(scene08(p),0.,1.),1.);
  vec3 lit=max(color.rgb,vec3(0.));
  float gleam=max(lit.r,max(lit.g,lit.b));
  if(!dynamicColors() && Arranjo>.5 && Arranjo<1.5)lit=.23*lit+.77*gleam*mix(vec3(.08,.49,.72),vec3(.95,1.,1.),gleam);
  else if(!dynamicColors() && Arranjo>1.5)lit=.32*lit+.68*gleam*mix(vec3(.72,.08,.43),vec3(1.,.76,.42),gleam);
  color.rgb=lit+sound.z*gleam*(1.-lit)*.36;
  float pulseLight=gleam;
  float tintWeight=pulseColor*audioAmount*iPulseTint.a*smoothstep(.025,.52,pulseLight);
  if(!dynamicColors())color.rgb=mix(color.rgb,iPulseTint.rgb*pulseLight,tintWeight);
}
