#version 300 es
precision highp float;
uniform float goldSweepRate; // @slider -6 6 0.01 0.49
uniform float goldSweepCenter; // @slider -6.75 11.25 0.1 2.19
uniform float goldSweepWobble; // @slider -0.8 0.8 0.01 0.057
uniform float goldSweepWobbleRate; // @slider -12 12 0.1 0.94
uniform float goldMainReflect; // @slider -1.2 2 0.01 0.32
uniform float goldSideReflect; // @slider -1.05 1.75 0.01 0.19
uniform float goldBackdropR; // @slider -1.5 2.5 0.01 0.045
uniform float goldBackdropG; // @slider -1.5 2.5 0.01 0.008
uniform float goldBackdropB; // @slider -1.5 2.5 0.01 0.009
uniform float goldBeamR; // @slider -1.5 2.5 0.01 0.89
uniform float goldBeamG; // @slider -1.5 2.5 0.01 0.55
uniform float goldBeamB; // @slider -1.5 2.5 0.01 0.205
uniform float goldHazeR; // @slider -2.19 3.65 0.01 1.46
uniform float goldHazeG; // @slider -1.5 2.5 0.01 0.49
uniform float goldHazeB; // @slider -1.5 2.5 0.01 0.083
precision highp int;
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
// A pinhole camera looks down a gallery of bent optical fibres.
// Intersect each ray with the wall, quarter cylinder or floor. A longitudinal
// coordinate measured on the actual sheet carries the light around both joins.
vec3 s25Surface(float y, float radius, float eye) {
  float v=y+.465;
  float zc=1.-radius;
  float start=1.465+eye-radius;
  if (v>=radius-eye) return vec3(1.,1.-y,0.);
  if (v<=-eye/zc) {
    float z=-eye/v;
    return vec3(z,start+radius*1.57079633+zc-z,z*z/eye);
  }
  float b=zc*v+eye-radius;
  float root=sqrt(max(.000001,radius*radius*(1.+v*v)-b*b));
  float co=(root-v*b)/(1.+v*v);
  float z=zc+co, si=radius-eye-z*v;
  return vec3(z,start+radius*atan(si,co),z*si/root);
}

vec3 scene25(vec2 p) {
  // Truck past the nearer groups in the same direction as the reference.
  float aspect=iResolution.x/iResolution.y;
  float framing=min(1.,.62+.22*aspect);
  p.x/=framing;
  float drift=t*goldSweepRate-goldSweepCenter+goldSweepWobble*cos(t*goldSweepWobbleRate)-.39*sq(pulse((t-2.1)*.937));
  float gold=0., haze=0., glint=0.;
  float floorMask=smoothstep(.48,.60,-p.y);
  for(int k=0;k<8;k++) {
    float j=float(k);
    float r=.311+.246*hash(vec2(j,4.));
    float eye=.046+.014*hash(vec2(j,1.));
    vec3 s=s25Surface(p.y,r,eye);
    float x=p.x*s.x-drift;
    float spacing=k<5?.084:.020;
    float idx=floor(x/spacing);
    vec2 key=vec2(idx,j+9.);
    float centre=(idx+.14+.72*hash(key))*spacing;
    float group=mod(x+1.65,3.27)-1.65;
    float mainBeam=exp(-sq(group/.164));
    float sideBeam=exp(-sq((group-.72)/.137));
    float sideWave=.03+.56*sq(pulse(t*.937-.19*s.y));
    float gather=mainBeam+sideWave*sideBeam;
    if(k>=5&&gather<.003) continue;
    // Convert path distance to normal distance in screen space.
    float grad=length(vec2(s.x/framing,p.x*s.z));
    float d=abs(centre-x)/grad;
    float variation=hash(key+17.);
    float rad=(.0011+.00158*variation*variation)/max(.45,s.x);
    float sharp=stroke(d,rad);
    float warm=bell(d/(rad*2.35));
    float mist=bell(d/(rad*10.));
    // Every pulse owns a fixed speed, phase and tail length. No envelope
    // alters its position or the distance separating the tip from the tail.
    float phase=hash(key+33.);
    float period=2.45+1.3*hash(key+7.);
    float speed=.55+.18*hash(key+12.);
    // Compensate for foreshortening at the bend. Evaluate the packet
    // at the closest point on the projected wire, even inside its glow.
    float tangent=length(vec2(s.x+(p.y+.465)*s.z,s.z));
    float path=s.y+(x-centre)*p.x*s.z*tangent/(grad*grad);
    float behind=mod(t*speed+phase*period-path+.14,period)-.14;
    float tail=.68+1.17*hash(key+42.);
    float train=smoothstep(-.006,.006,behind)*(1.-smoothstep(.0,tail,behind));
    float head=bell(behind/.013);
    float glow=bell(behind/.079);
    float base=.011+.081*variation*variation;
    float flash=(.4+1.67*variation)*(train+head*(.72+high*1.3));
    float energy=(base+flash)*(1.+gather*(2.7+mid*1.6))+.38*gather;
    if(k>=5) energy*=gather;
    float dense=smoothstep(.16,.88,(.0015/max(.5,s.x)+.43*px)*grad/spacing);
    float clip=mix(1.-smoothstep(.15,.48,abs(centre-x)/spacing),.0,dense);
    gold+=energy*(sharp+.29*warm+.053*mist)*clip;
    gold+=dense*((k<5?.25:.0)+gather*1.14);
    glint+=energy*(.22*sharp+.24*warm)*head*clip;
    haze+=energy*mist*.067*clip+.135*gather*(.46+mix(train+glow,.39,dense));
  }
  // A brushed floor scatters the light over a wider, flattened footprint.
  float ray=p.x*.051/max(.051,-p.y-.465);
  float projected=mod(ray-drift+1.65,3.27)-1.65;
  float reflection=goldMainReflect*exp(-sq(projected/.22))+goldSideReflect*exp(-sq((projected-.72)/.19));
  float slit=smoothstep(.009,.20,abs(ray));
  float mirror=mod(p.x*.88-drift+1.65,3.27)-1.65;
  float sheen=exp(-sq(mirror/.27))+.34*exp(-sq((mirror-.72)/.21));
  haze+=floorMask*slit*(.136+reflection+.09*gold)*(1.+.65*low);
  haze+=floorMask*(.66*sheen+gold*.16)*(1.+.44*low);
  vec3 exposure=vec3(goldBackdropR,goldBackdropG,goldBackdropB)+gold*vec3(goldBeamR,goldBeamG,goldBeamB)
                +haze*vec3(goldHazeR,goldHazeG,goldHazeB)+glint*vec3(.8,.78,.26);
  return 1.-exp(-exposure);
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
 color=vec4(clamp(scene25(p),0.,1.),1.);
  vec3 lit=max(color.rgb,vec3(0.));
  float gleam=max(lit.r,max(lit.g,lit.b));
  if(Arranjo>.5 && Arranjo<1.5)lit=.23*lit+.77*gleam*mix(vec3(.08,.49,.72),vec3(.95,1.,1.),gleam);
  else if(Arranjo>1.5)lit=.32*lit+.68*gleam*mix(vec3(.72,.08,.43),vec3(1.,.76,.42),gleam);
  color.rgb=lit+sound.z*gleam*(1.-lit)*.36;
  float pulseLight=gleam;
  float tintWeight=pulseColor*audioAmount*iPulseTint.a*smoothstep(.025,.52,pulseLight);
  color.rgb=mix(color.rgb,iPulseTint.rgb*pulseLight,tintWeight);
}
