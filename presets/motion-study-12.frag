#version 300 es
precision highp float;
uniform float electricFallHeight; // @slider -1.05 2.55 0.01 0.772
uniform float electricFallBass; // @slider -0.6 0.6 0.001 0.046
uniform float electricFallSway; // @slider -0.48 0.48 0.001 0.023
uniform float electricFallRate; // @slider -12 12 0.1 0.83
uniform float electricFiberCount; // @slider -172.5 327.5 0.1 66
uniform float electricCasBlueR; // @slider -1.5 2.5 0.01 0.25
uniform float electricCasBlueG; // @slider -1.5 2.5 0.01 0.51
uniform float electricCasBlueB; // @slider -1.5 2.5 0.01 1
uniform float electricCasCyanR; // @slider -1.5 2.5 0.01 0.045
uniform float electricCasCyanG; // @slider -1.71 2.85 0.01 1.14
uniform float electricCasCyanB; // @slider -1.5 2.5 0.01 1
precision highp int;
// @element-color 208 247 27
uniform vec3 iResolution;
uniform float iFallTime;
uniform vec4 iStrikes[2];
uniform sampler2D iAudio;
uniform vec4 iLook;
uniform vec4 iPulseTint; // dominant frequency RGB + attack envelope
uniform float espessura; // @slider 0.45 2 0.01 1
uniform float audioAmount; // @slider 0 1 0.01 1
uniform float iTime;
// @choices Arranjo Original | Contracorrente | Tear de luz
uniform float Arranjo; // @slider 0 2 1 0
uniform float sceneZoom; // @slider 0.65 1.8 0.01 1
uniform float pulseColor; // @slider 0 1 0.01 1
uniform float bassScale; // @slider 0 3 0.05 1
uniform float midSwing; // @slider -3 3 0.05 1
out vec4 color;

float t,px,low,mid,high;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
  q+=dot(q,q.yzx+19.19);
  return fract((q.x+q.y)*q.z);
}
float band(float u){return audioAmount*texture(iAudio,vec2(.004+.54*sq(fract(u)),.5)).r;}
float pulse(float a){return .5+.5*cos(a);}
float bell(float d){return 1./(1.+d*d);}
// Screen-space stroke for disconnected paths where adjacent fragments may
// belong to different primitives. Do not take derivatives across those seams.
float stroke(float d,float halfWidth){
  float w=halfWidth*espessura;
  return sat((w-abs(d))/px+.5)*min(1.,2.*w/px);
}
// Carry the two most recent onsets down the same curved path as the light.
float wave(vec4 hit,float path){
  float age=hit.x;
  return hit.y*bell((path-age*2.55)*9.)*(1.-smoothstep(.48,1.,age));
}
float ripple(float path){
  return audioAmount*(wave(iStrikes[0],path)+wave(iStrikes[1],path));
}
// Silk drawn over a rounded edge. A ray through the curtain maps back to a
// single ordered fibre coordinate, including the foreshortened part on the floor.
float s12flare(float y, float hinge, float radius) {
  float d=y-hinge;
  return .029*y+2.98*(d+sqrt(d*d+radius*radius));
}

vec3 scene12(vec2 p) {
  float y=.5-.5*p.y;
  float x=.5*p.x;
  float clock=.64*t;
  float axis=.011*sin(clock*.56)+.009*sin(clock*.91+1.8);
  float base=electricFallHeight-electricFallBass*low+electricFallSway*sin(clock*electricFallRate);
  float slope=1.+.44*low;
  float guess=(x-axis)/(1.+slope*s12flare(y,base,.14));
  float hinge=base+.038*sin(8.1*guess+.6*clock+2.6)+.019*sin(12.7*guess-.36*clock+1.);
  float radius=.115+.023*sin(5.6*guess-.5*clock+3.4);
  float flare=slope*s12flare(y,hinge,radius);
  float u=(x-axis-.011*y*sin(guess*9.+clock*.5))/(1.+flare);
  float fibre=electricFiberCount*u+.33*sin(u*33.+.31*clock)+.19*sin(u*72.+.4);
  float footprint=max(.0001,length(vec2(dFdx(fibre),dFdy(fibre))));

  // Integrate distance along the fall and bend rather than restarting the
  // phase at the floor. Place most chord samples around the changing tangent.
  float bend=clamp(hinge-.21,0.,y), arc=bend;
  vec2 last=vec2(s12flare(bend,hinge,radius)*u*slope,bend);
  for(int j=1;j<=5;j++) {
    float h=mix(bend,y,float(j)*.2);
    vec2 k=vec2(s12flare(h,hinge,radius)*u*slope,h);
    arc+=length(k-last);
    last=k;
  }

  vec3 rgb=vec3(.026,.009,.092);
  float beat=ripple(arc);
  for(int j=-3;j<=3;j++) {
    float id=floor(fibre+.5)+float(j);
    float r=hash(vec2(id,81.2)), a=hash(vec2(27.4,id)), b=hash(vec2(id,-4.2));
    float d=abs(fibre-id-.77*(r-.5));
    float note=band(.015+.96*abs(fract(id/112.+.5)*2.-1.));
    float width=(.059+.088*b*b)*espessura*(1.+.62*note+.28*beat);
    float aa=.029+.53*footprint;
    float core=(1.-smoothstep(max(0.,width-aa),width+aa,d))*min(1.,1.52*width/aa);
    float glow=bell(d/(width*2.35)), air=bell(d/(width*8.3));
    float phase=arc*(.66+.53*r)-clock*(.59+.26*a)+6.7*b;
    float glint=bell((fract(phase*.64+.3*a)-.51)*8.);
    float tip=fract(phase);
    float body=smoothstep(.0,.21,tip)*(1.-smoothstep(.94,1.,tip));
    float flash=bell((tip-.87)*8.);
    float power=(.22+.65*a+.21*b*b)*(.09+body*(.74+.66*flash)+.20*glint);
    power*=1.-smoothstep(2.55,3.46,abs(fibre-id));
    power*=1.+.18*smoothstep(.5,.91,y)+.54*mid*r+.88*note+1.25*high*flash;
    power+=beat*(.18+.54*a)*(.5+note);
    float warm=.60*sin(id*.47-1.3)+.33*sin(id*.82+1.)+.43*sin(id*.178+2.7);
    float red=smoothstep(.13,.5,warm+1.68*(r-.54));
    vec3 tint=mix(vec3(electricCasBlueR,electricCasBlueG,electricCasBlueB),vec3(electricCasCyanR,electricCasCyanG,electricCasCyanB),a);
    tint=mix(tint,vec3(.77,.29,1.),smoothstep(.64,1.,b));
    tint=mix(tint,mix(vec3(1.,.23,.12),vec3(1.,.89,.4),b),red);
    vec3 halo=mix(vec3(.122,.116,.556),vec3(.735,.059,.096),red);
    float bright=sq(sq(a))*(.74+flash);
    tint=elementColor(id,tint);
    halo=elementColor(id,halo)*(dynamicColors()?.56:1.);
    vec3 glass=mix(tint,vec3(1.,.9,1.),.26*b*b);
    rgb+=power*(core*(glass+.19*bright)+halo*(.40*glow+.166*air)*(1.+bright));
    rgb+=.118*glow*tint*power;
    rgb+=vec3(.225,.032,.196)*air*power*smoothstep(.1,.52,abs(u))*smoothstep(.45,.94,y);
  }
  return clamp(rgb,0.,1.);
}
float lightWire(float d,float w){
  return stroke(d,w)+.47*bell(d/(3.1*w))+.14*bell(d/(13.*w));
}
vec3 electric(vec2 p){
  const vec3 rose=vec3(1.,.24,.55),ice=vec3(.58,.84,1.);
  vec3 c=vec3(0.);
  // Three depths, each with its own shoulder and radius. A packet runs
  // along the same strand from the top through the bend onto the floor.
  for(int j=0;j<3;j++){
    float k=float(j);
    float y=p.y+.23+.146*k;
    float f=.5*(sqrt(y*y+.06)-y);
    float expand=1.+(3.+.7*k+2.*low)*f*f;
    float u=(p.x+(.019*sin(t*.41+p.y*2.+k)))/expand;
    float pitch=14.+k*2.;
    float n=u*pitch+3.7*k;
    float id=floor(n+.5),r=hash(vec2(id,k+4.));
    float off=fract(n+.5)-.5+.48*(r-.5);
    float d=off*expand/pitch;
    float arc=p.y-f*(1.26+abs(u));
    float period=2.45+r*2.6;
    float speed=1.15+1.38*r;
    float travel=mod(arc+speed*.36*t+7.*r,period);
    float tip=min(travel,period-travel);
    float tail=exp(-travel*1.85)*smoothstep(0.,.034,travel);
    float ray=tail+bell(tip*46.);
    float w=(.0013+.003*r*r)*(1.+.5*f);
    vec3 dye=elementColor(3.*id+k,mix(vec3(.08,.24,1.),mix(rose,ice,r),r));
    float base=.21+.16*r;
    float note=band(r);
    float strength=base+.48*note+ray*(1.08+mid+note)+1.8*high*bell(tip*46.)+ripple(.5-.5*arc);
    c+=dye*(lightWire(d,w)*strength+.097*bell(60.*d)*tail);
    c+=dye*.032*bell(7.*y)*(.45+tail+low);
  }
  return vec3(.012,.016,.046)+c/(1.+.42*max(vec3(0.),c-.54));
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
  float drift=t*.49-2.19+.057*cos(t*.94)-.39*sq(pulse((t-2.1)*.937));
  float gold=0., haze=0., glint=0.;
  vec3 wireLight=vec3(0.);
  float floorMask=smoothstep(.48,.60,-p.y);
  for(int k=0;k<8;k++) {
    float j=float(k);
    float r=.311+.246*hash(vec2(j,4.));
    float eye=.046+.024*low+.014*hash(vec2(j,1.));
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
    energy*=1.+.85*band(variation)+.55*mid;
    energy+=ripple(.5*s.y)*(.4+variation);
    if(k>=5) energy*=gather;
    float dense=smoothstep(.16,.88,(.0015/max(.5,s.x)+.43*px)*grad/spacing);
    float clip=mix(1.-smoothstep(.15,.48,abs(centre-x)/spacing),.0,dense);
    float wire=energy*(sharp+.29*warm+.053*mist)*clip;
    float sparkle=energy*(.22*sharp+.24*warm)*head*clip;
    float halo=energy*mist*.067*clip;
    if(dynamicColors()){
      wireLight+=elementColor(3.*j+floor(idx/8.),j==2.)*(.89*wire+.8*sparkle+1.46*halo);
      halo=0.;
    }else{
      gold+=wire;
      glint+=sparkle;
    }
    gold+=dense*((k<5?.25:.0)+gather*1.14);
    haze+=halo+.135*gather*(.46+mix(train+glow,.39,dense));
  }
  // A brushed floor scatters the light over a wider, flattened footprint.
  float ray=p.x*.051/max(.051,-p.y-.465);
  float projected=mod(ray-drift+1.65,3.27)-1.65;
  float reflection=.32*exp(-sq(projected/.22))+.19*exp(-sq((projected-.72)/.19));
  float slit=smoothstep(.009,.20,abs(ray));
  float mirror=mod(p.x*.88-drift+1.65,3.27)-1.65;
  float sheen=exp(-sq(mirror/.27))+.34*exp(-sq((mirror-.72)/.21));
  haze+=floorMask*slit*(.136+reflection+.09*gold)*(1.+.65*low);
  haze+=floorMask*(.66*sheen+gold*.16)*(1.+.44*low);
  vec3 exposure=vec3(.045,.008,.009)+gold*vec3(.89,.55,.205)
                +haze*vec3(1.46,.49,.083)+glint*vec3(.8,.78,.26);
  return 1.-exp(-exposure-wireLight);
}
void main(){
  px=2./iResolution.y;
  t=iFallTime;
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
  vec3 rgb;
  if(iLook.x<.5)rgb=scene12(p);
  else if(iLook.x<1.5)rgb=electric(p);
  else rgb=scene25(p);
  float light=sat(1.12*low+1.24*mid+.94*high);
  color=vec4(clamp(rgb*(1.-audioAmount*(.70-.56*light)),0.,1.),1.);
  vec3 lit=max(color.rgb,vec3(0.));
  float gleam=max(lit.r,max(lit.g,lit.b));
  if(!dynamicColors() && Arranjo>.5 && Arranjo<1.5)lit=.23*lit+.77*gleam*mix(vec3(.08,.49,.72),vec3(.95,1.,1.),gleam);
  else if(!dynamicColors() && Arranjo>1.5)lit=.32*lit+.68*gleam*mix(vec3(.72,.08,.43),vec3(1.,.76,.42),gleam);
  color.rgb=lit+sound.z*gleam*(1.-lit)*.36;
  float pulseLight=gleam;
  float tintWeight=pulseColor*audioAmount*iPulseTint.a*smoothstep(.025,.52,pulseLight);
  if(!dynamicColors())color.rgb=mix(color.rgb,iPulseTint.rgb*pulseLight,tintWeight);
}
