#version 300 es
precision highp float;
uniform float atlasTowerBackdropR; // @slider -1.5 2.5 0.01 0.003
uniform float atlasTowerBackdropG; // @slider -1.5 2.5 0.01 0.009
uniform float atlasTowerBackdropB; // @slider -1.5 2.5 0.01 0.025
uniform float atlasSolarSatinR; // @slider -1.5 2.5 0.01 1
uniform float atlasSolarSatinG; // @slider -1.5 2.5 0.01 0.81
uniform float atlasSolarSatinB; // @slider -1.5 2.5 0.01 0.58
uniform float atlasWarmSatinR; // @slider -1.5 2.5 0.01 1
uniform float atlasWarmSatinG; // @slider -1.5 2.5 0.01 0.52
uniform float atlasWarmSatinB; // @slider -1.5 2.5 0.01 0.29
uniform float atlasNebulaInkR; // @slider -1.5 2.5 0.01 0.008
uniform float atlasNebulaInkG; // @slider -1.5 2.5 0.01 0.087
uniform float atlasNebulaInkB; // @slider -1.5 2.5 0.01 0.21
uniform float atlasOceanBackdropR; // @slider -1.5 2.5 0.01 0.002
uniform float atlasOceanBackdropG; // @slider -1.5 2.5 0.01 0.031
uniform float atlasOceanBackdropB; // @slider -1.5 2.5 0.01 0.049
uniform float atlasDuetBackdropR; // @slider -1.5 2.5 0.01 0.1
uniform float atlasDuetBackdropG; // @slider -1.5 2.5 0.01 0.008
uniform float atlasDuetBackdropB; // @slider -1.5 2.5 0.01 0.031
uniform float atlasBladeBackdropR; // @slider -1.5 2.5 0.01 0.003
uniform float atlasBladeBackdropG; // @slider -1.5 2.5 0.01 0.002
uniform float atlasBladeBackdropB; // @slider -1.5 2.5 0.01 0.009
uniform float atlasCurrentBackdropR; // @slider -1.5 2.5 0.01 0.002
uniform float atlasCurrentBackdropG; // @slider -1.5 2.5 0.01 0.014
uniform float atlasCurrentBackdropB; // @slider -1.5 2.5 0.01 0.067
precision highp int;
// @element-color 23 211 185 193 210 256 36 202 334 175 210 169 216 265 324 210 225 210 210 210 210 218 32 172 278 26 18 196 210 204
uniform vec3 iResolution;
uniform float iTime;
uniform sampler2D iAudio;
uniform vec4 iLook;
uniform float espessura; // @slider 0.45 2 0.01 1
uniform float audioAmount; // @slider 0 1 0.01 0.72
uniform float colorDrift; // @slider 0 1 0.01 0.55
uniform float sceneZoom; // @slider 0.65 1.8 0.01 1
out vec4 color;

// One field per drawing. The host integrates tempo and smooths the three bands.
const float TAU=6.2831853;
const vec3 sea=vec3(.12,.91,.77), ice=vec3(.58,.84,1.), coral=vec3(1.,.24,.17);
const vec3 iris=vec3(.61,.37,1.), honey=vec3(1.,.69,.27), rose=vec3(1.,.24,.55);
float t,px,low,mid,high;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
vec3 materialColor(float id,vec3 original){
  return dynamicColors()?elementColor(id)*max(original.r,max(original.g,original.b)):original;
}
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
float comb(float x,float width){return coverage(x,width,fwidth(x));}
// Screen-space stroke for disconnected paths where adjacent fragments may
// belong to different primitives. Do not take derivatives across those seams.
float stroke(float d,float halfWidth){
  float w=halfWidth*espessura;
  return sat((w-abs(d))/px+.5)*min(1.,2.*w/px);
}
float lightWire(float d,float w){
  return stroke(d,w)+.47*bell(d/(3.1*w))+.14*bell(d/(13.*w));
}
float line(float d,float width){
  float aa=max(.55*px,.58*fwidth(d));
  float w=width*espessura;
  return (1.-smoothstep(max(0.,w-aa),w+aa,abs(d)))*min(1.,2.*w/aa);
}
float lamp(float d,float w){
  return line(d,w)+.42*bell(d/(w*3.))+.13*bell(d/(w*13.));
}

// A moving specular lobe crosses ribs whose spacing changes with the fold.
vec3 satin(vec2 p,bool solar){
  p=rot(-.21+.13*sin(.32*t))*p;
  float x=p.x,y=p.y;
  float f=y+.21*sin(x*2.+t*.57+y*1.3)+(.13+.045*mid)*sin(3.1*x-1.65*y-t*.45);
  // An oblique traveling pinch gathers the folds and lets them open again.
  // Fade to rest before moving the pinch back to the edge of the cloth.
  float phrase=floor(t/29.),u0=fract(t/29.);
  float act=smoothstep(.20,.35,u0)*(1.-smoothstep(.54,.77,u0));
  if(act>0.){
    float direction=mod(phrase,2.)==0.?1.:-1.;
    float across=x+direction*.57*f-direction*mix(-2.25,2.25,smoothstep(.20,.77,u0));
    float crease=f-.26*sin(.9*phrase+.3);
    f+=act*(.53+.47*low)*(.50*crease)*bell(across*2.4)*bell(crease*3.4);
  }
  float n=(solar?6.:13.)*f+.25*sin(f*6.-t);
  float id=floor(n),u=fract(n),v=x+.078*id;
  float gleam=pulse(v*2.3-f*1.2-t*1.14+.44*sin(3.*f+t*.6));
  float rib=pow(sin(3.141593*u),.65/espessura);
  float glint=pow(gleam,5.)*(.83+.45*low+.55*band(id*.061));
  vec3 cloth=solar?mix(iris,coral,pulse(.29*id+.37*t)):mix(vec3(.025,.18,.26),sea,.45*pulse(.32*id-.4*t));
  vec3 light=solar?vec3(atlasSolarSatinR,atlasSolarSatinG,atlasSolarSatinB):vec3(atlasWarmSatinR,atlasWarmSatinG,atlasWarmSatinB);
  float edge=bell((u-.24)*27.)*(.24+gleam+high*.35);
  vec3 ribDye=materialColor(id,cloth);
  return (ribDye*(.24+.44*gleam)+light*glint*1.46)*rib*(1.18-.51*u)
        +light*edge*rib+.032*cloth+light*.12*pow(gleam,9.);
}

// Project successive blocks toward a low vanishing point. Each nearer
// facade obscures the previous street, except for its luminous mullions.
vec3 towers(vec2 p){
  float x=p.x+.065*sin(.32*t),y=p.y+.33;
  vec3 c=vec3(atlasTowerBackdropR,atlasTowerBackdropG,atlasTowerBackdropB);
  for(int i=0;i<7;i++){
    float f=float(i)/7.;
    float travel=f+.036*t;
    float depth=fract(travel);
    float z=.12*exp(2.57*depth);
    float side=abs(x)/z;
    float id=floor(side);
    float seed=hash(vec2(id+15.*sign(x),floor(travel)-float(i)));
    float lift=.65+1.26*seed+low*.23;
    float u=fract(side);
    float base=-.46-.28*u;
    float top=base+lift+.34*u;
    float v=y/z;
    float cover=smoothstep(1.15,1.22,side)*smoothstep(0.,.24,depth)*(1.-smoothstep(.84,1.,depth));
    float mask=step(base,v)*step(v,top)*step(.08,u)*step(u,.93);
    float d=min(min(abs(u-.08),abs(.93-u)),min(abs(v-top),abs(v-base)))*z;
    float lines=lightWire(d,.003)*(.17+.83*pulse(7.*seed+1.05*t));
    float lit=step(.69,hash(vec2(floor(v*22.),id+seed)));
    float facadeId=sign(x)*id+257.*float(i)+2053.*floor(travel);
    vec3 facade=elementColor(facadeId,ice);
    c=mix(c,facade*(lines+lit*.115*comb(22.*v,.12)),cover*mask);
    c+=facade*.14*cover*bell((v-base)*z*125.);
  }
  // Central pagoda of cantilevered glass decks.
  float yy=y+.13;
  float level=floor(yy*19.);
  float w=.268-.082*yy+.051*cos(1.78*level)+.036*low;
  float x0=abs(x);
  float edge=abs(x0-w);
  float on=smoothstep(-.21,-.14,yy)*(1.-smoothstep(1.35,1.48,yy));
  float beam=bell(6.*(yy-.58-.61*sin(.87*t)));
  float bars=comb(x*23.,.048)*(.51+.48*cos(x*47.+2.*yy));
  float ledge=comb(19.*yy,.034);
  vec3 glow=vec3(.52,.69,1.);
  c+=elementColor(floor(level/4.),glow,true)*on*((1.-smoothstep(w,w+.006,x0))*(bars+ledge+.067+beam*.42)+lightWire(edge,.002));
  c+=glow*.39*bell(4.*x)*bell(1.7*(yy-.54))*(1.+mid);
  float floorRay=abs(x)/(abs(y)+.071);
  c+=elementColor(3203.+floor(floorRay*3.+.5),glow)*comb(floorRay*3.,.028)*smoothstep(.1,.68,-y)*.53;
  for(int i=0;i<16;i++){
    float r=hash(vec2(float(i),7.));
    float x1=(r-.5)*1.46;
    float phase=fract(.19*t+hash(vec2(float(i),22.)));
    float z0=phase*1.95-.32;
    float dist=length(vec2(x-x1,max(abs(yy-z0)-(.03+.25*r),0.)));
    c+=elementColor(3407.+float(i),glow)*lightWire(dist,.0027)*sin(3.14159*phase)*(.41+.64*r);
  }
  return c;
}

// Stable painter order lets adjacent spheres cover each other without moving.
vec3 spheres(vec2 p){
  vec2 q=p*1.62;
  vec3 c=vec3(0.);
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    vec2 id=floor(q)+vec2(i,j);
    float r=hash(id);
    vec2 v=(q-id-.5-.32*(vec2(r,hash(id+31.))-.5))/(.66+.15*r);
    float d=length(v),z=sqrt(max(0.,1.-d*d));
    float a=TAU*r+.37*t+.44*mid*sin(TAU*r);
    float n=dot(v,vec2(cos(a),sin(a)))*.78+.626*z;
    // Differentiate the sphere normal in its own coordinate system.
    vec2 slope=.78*vec2(cos(a),sin(a))-.626*v/max(z,.035);
    float footprint=3.05*1.62*px*length(slope)/(.66+.15*r);
    float stripe=coverage(3.05*n+.34*low*sin(r*TAU)+.14*band(r),.24+.071*low,footprint);
    float shade=(.63+.37*z)*(.86+.14*dot(v,vec2(-.6,.8)));
    vec3 sphere=elementColor(id.x+257.*id.y,vec3(1.));
    c=mix(c,.014+sphere*(stripe*shade),1.-smoothstep(.99,1.,d));
  }
  return c;
}

float atlasNoise(vec2 p){
  vec2 id=floor(p),q=fract(p);
  q=q*q*(3.-2.*q);
  return mix(mix(hash(id),hash(id+vec2(1,0)),q.x),
             mix(hash(id+vec2(0,1)),hash(id+1.),q.x),q.y);
}
float cloud(vec2 p){
  float v=0.,w=.54;
  for(int i=0;i<5;i++){
    v+=w*atlasNoise(p);
    p=mat2(1.68,1.23,-1.23,1.68)*p+3.1;
    w*=.51;
  }
  return v;
}
vec3 nebula(vec2 p){
  float r=length(p);
  vec2 q=rot(.039*t+.64*r)*p;
  vec2 flow=vec2(cloud(2.17*q+.039*t),cloud(2.42*q-.052*t+12.2))-.5;
  float n=cloud(3.06*q+flow*1.93+vec2(.057*t,0.));
  float shell=bell((r-.84+.48*flow.x)*2.91);
  float ridge=pow(sat(1.-abs(n-.67)*2.9),3.);
  vec3 cyan=vec3(.04,.92,.87);
  vec3 c=mix(vec3(atlasNebulaInkR,atlasNebulaInkG,atlasNebulaInkB),cyan,ridge)*shell*(.17+1.27*ridge+.29*mid);
  for(int j=0;j<3;j++){
    float k=float(j);
    vec2 g=(p+.085*flow*(1.-k*.35))*(31.+23.*k)+vec2(.18*t*(k+1.),0.);
    vec2 id=floor(g);
    float h=hash(id);
    float d=length(fract(g)-.5);
    float nearPlane=bell(34.*p.y);
    float point=smoothstep(.965-.43*nearPlane,1.,h)*bell(16.*d);
    vec3 star=elementColor(id.x+4099.*id.y+526337.*k,mix(cyan,honey,nearPlane));
    c+=star*point*(.48+pulse(64.*h+t)+high);
  }
  float flare=bell(106.*p.y)*bell(4.8*p.x);
  return c+elementColor(53.,vec3(1.,.75,.32),true)*flare*(.68+low)+ice*bell(r*46.);
}

vec3 meridians(vec2 p){
  float x=p.x+.47*sin(t*.42),y=p.y-.12*sin(1.9*x+.52*t);
  float span=.23+.44*x*x+.095*low;
  float v=y*sign(span)/max(.009,abs(span));
  float n=v*10.;
  float live=pow(pulse(.43*n-1.86*t+1.8*x),5.);
  float ink=comb(n,.067+.035*mid);
  float shine=bell(13.*repeatDist(n))*(.13+.55*live);
  vec3 pigment=elementColor(floor(n+.5),mix(honey,sea,pulse(2.1*v+.8*x+t*.5)));
  float fade=smoothstep(.085,.19,abs(v));
  return pigment*fade*(ink*(.72+live)+shine)+.15*ice*bell(20.*length(vec2(span,y)));
}

// A ruled canopy, seen from below. Invert the perspective of a curved
// throat, then lay threads on the two leaves with different winding.
vec3 bridge(vec2 p){
  p=rot(.31*sin(.41*t)+.22)*p;
  vec3 c=vec3(0.);
  for(int j=0;j<2;j++){
    float side=j==0?1.:-1.;
    vec2 q=vec2(side*p.x,p.y);
    float rise=.21*sin(.6*t+side);
    float a=q.y+rise+.19*sin(1.54*q.x+.39*t);
    float r=sqrt(a*a+.056);
    float lip=.37+.78*r+.17*side*sin(t*.49)+.09*low;
    float span=.32+.81*r-.21*a;
    float u=(q.x-lip)/span;
    float travel=atan(3.8*a);
    float n=17.*u+2.13*travel+.41*sin(t*.55+3.*u);
    float mask=smoothstep(-1.6,-1.23,u)*(1.-smoothstep(-.03,0.,u));
    float shimmer=pow(pulse(.31*n+travel-1.2*t),4.);
    vec3 dye=mix(vec3(.21,.33,1.),vec3(1.,.086,.58),pulse(.12*n+side*.63*t+travel));
    float thread=comb(n,.046+.021*mid);
    vec3 threadDye=elementColor(float(j),dye,j==1);
    c+=mix(threadDye,ice,.36*shimmer)*mask*(thread*(.83+.93*shimmer)+.13*bell(6.*repeatDist(n))+.029);
    c+=elementColor(float(j),dye,j==1)*.19*bell(16.*(q.x-lip));
  }
  return c;
}

// Polar arcs with a soft brush shoulder, a split nib and a hairline exit.
// The signed angle is wrapped on the empty side of each stroke.
vec3 brush(vec2 p){
  vec3 c=vec3(0.);
  for(int j=0;j<3;j++){
    float k=float(j),s=j==1?-1.:1.;
    float a=.48*t+2.094*k;
    vec2 q=rot(s*(.49*sin(a)+.44))* (p-vec2(.69*cos(a),.29*sin(1.34*a+k)));
    q.y*=1.61+.44*cos(a);
    float phi=atan(q.y,q.x);
    float theta=phi+s*.78*t+2.094*k;
    float u=atan(sin(theta),cos(theta))/TAU+.5;
    float w=smoothstep(.12,.19,u)*(1.-smoothstep(.26,.86,u));
    float d=length(q)-(.73+.13*k+.16*sin(2.*phi+.68*t+k)+.048*cos(3.*phi-a));
    float radius=(.074+.057*low)*w*(.68+.32*sin(12.*u+k));
    float mark=line(d,radius)*smoothstep(.03,.17,w);
    float split=line(d+.73*radius+.019,.0022)*w;
    vec3 ink=mix(vec3(.37,.67,.84),vec3(1.,.94,.79),.5+.5*sin(k+phi));
    ink=materialColor(k,ink);
    c+=ink*(mark+.79*split)+ink*.067*bell(32.*d)*w;
  }
  return c;
}

// The floor turns vertical travel into lateral spread. Only the center
// projection changes between the two falls, so streaks never jump the bend.
vec3 fall(vec2 p,bool gold){
  vec3 c=vec3(0.);
  // Three depths, each with its own shoulder and radius. A packet runs
  // along the same strand from the top through the bend onto the floor.
  for(int j=0;j<3;j++){
    float k=float(j);
    float y=p.y+.23+.146*k;
    float f=.5*(sqrt(y*y+.06)-y);
    float expand=1.+(3.+.7*k)*f*f;
    float u=(p.x+(gold?0.:.019*sin(t*.41+p.y*2.+k)))/expand;
    float pitch=(gold?19.:14.)+k*2.;
    float n=u*pitch+3.7*k;
    float id=floor(n+.5),r=hash(vec2(id,k+4.));
    float off=fract(n+.5)-.5+.48*(r-.5);
    float d=off*expand/pitch;
    float arc=p.y-f*(1.26+abs(u));
    float period=2.45+r*2.6;
    float speed=gold?.41+.39*r:1.15+1.38*r;
    float travel=mod(arc+speed*t+7.*r,period);
    float tip=min(travel,period-travel);
    float tail=exp(-travel*(gold?2.8:1.85))*smoothstep(0.,.034,travel);
    float ray=tail+bell(tip*46.);
    float w=(.0013+.003*r*r)*(1.+.5*f);
    vec3 dye=gold?mix(vec3(1.,.28,.028),vec3(1.,.76,.29),r):mix(vec3(.08,.24,1.),mix(rose,ice,r),r);
    vec3 strand=elementColor(id+257.*k,dye);
    float base=gold?.045+.055*r:.21+.16*r;
    float gap=gold?smoothstep(.11,.54,abs(u)):1.;
    float strength=base+ray*(1.08+.38*band(r));
    c+=gap*strand*(lightWire(d,w)*strength+.097*bell(60.*d)*tail);
    c+=dye*gap*.032*bell(7.*y)*(.45+tail);
  }
  return c;
}

vec3 rain(vec2 p,bool seam){
  if(seam)p=rot(.79+.19*sin(t*.32))*p;
  float u=p.x+.32*sin(t*.41);
  float n=u*(seam?44.:94.),id=floor(n);
  float seed=hash(vec2(id,13.));
  float v=p.y*(seam?.84:2.7)+t*(.32+.79*seed);
  vec2 cell=vec2(id,floor(v+8.*seed));
  float r=hash(cell);
  float streak=fract(v+8.*seed);
  float sound=seam?0.:sat(.76*band(abs(id)/163.)+.46*low+.26*high)*(.21+.79*seed);
  float glow=pow(streak,(2.+3.*seed)/(1.+sound*4.))*(1.+high+.61*sound);
  float x=(fract(n)-.5)/espessura;
  float body=bell(x*(seam?9.:5.-2.8*sound))*(.14+glow);
  vec3 dye=seam?mix(ice,honey,r):mix(vec3(.09,.38,.53),mix(coral,sea,seed),r);
  float gate=seam?bell(6.*u)*step(.49,seed):1.;
  dye=mix(dye,ice,.35*sound*seed);
  if(dynamicColors()){
    float visibility=gate*smoothstep(.04,.63,r);
    float core=bell(x*(seam?9.:5.-2.8*sound));
    vec3 lane=elementColor(id);
    vec3 drop=elementColor(id+cell.y,seed>.89);
    float fade=1.-smoothstep(.96,1.,streak);
    return visibility*(lane*(core*.14)+drop*glow*fade*(core+.39*bell(x*1.7)));
  }
  return dye*gate*(body+.39*bell(x*1.7)*glow)*smoothstep(.04,.63,r);
}

// Receding threads in perspective. Iterate the displaced ray twice to
// keep the nearest crests in front while the horizon stays stationary.
vec3 ocean(vec2 p){
  float y=.29-p.y;
  vec3 c=vec3(atlasOceanBackdropR,atlasOceanBackdropG,atlasOceanBackdropB)*bell(1.41*(y-.1));
  if(y<-.14)return c;
  float z=1./max(y+.28,.24);
  float h=0.,x=0.,signal=0.;
  for(int j=0;j<3;j++){
    x=p.x*z;
    float a=2.46*x-1.23*z+.68*t;
    signal=.5*sin(a)+.29*sin(3.9*x+2.8*z-.92*t)+.2*sin(7.3*x+.76*z+t);
    h=signal*(.061+.043*low)*smoothstep(.06,.67,y);
    z=1./max(.23,y+.28+h);
  }
  float n=x*22.+.48*sin(5.*z-.65*t)+.29*sin(3.4*x+8.*z-.74*t);
  float crest=smoothstep(-.05,.8,signal+.19*sin(14.*z+1.3*x-1.6*t));
  float fog=smoothstep(-.082,.28,y)*(1.-.52*smoothstep(.84,1.6,y));
  float sweep=bell(8.*(z-1.76-.64*sin(t*.53)))+.62*pow(pulse(19.*z+1.32*x-1.47*t),9.);
  float light=.42+.88*crest+.66*sweep+.18*mid;
  float filament=comb(n,.089);
  vec3 dye=mix(vec3(.018,.26,.46),vec3(.07,.96,.84),crest+.19);
  float thread=filament+.28*bell(6.*repeatDist(n));
  if(dynamicColors()){
    return c+fog*light*(materialColor(floor(n+.5),dye)*thread+dye*.087)+sea*.043*bell(11.*(y-.23));
  }
  return c+dye*fog*light*(thread+.087)+sea*.043*bell(11.*(y-.23));
}

// Each edge stores its accumulated length in grid units. Moving the head
// in arc length keeps speed constant before, during and after a turn.
vec3 circuits(vec2 p){
  const vec2 route[25]=vec2[25](
    vec2(-7,3),vec2(-4,3),vec2(-4,1),vec2(-2,1),vec2(-2,4),
    vec2(1,4),vec2(1,2),vec2(4,2),vec2(4,4),vec2(7,4),
    vec2(7,1),vec2(5,1),vec2(5,-1),vec2(7,-1),vec2(7,-4),
    vec2(2,-4),vec2(2,-1),vec2(0,-1),vec2(0,-3),vec2(-3,-3),
    vec2(-3,-1),vec2(-5,-1),vec2(-5,-3),vec2(-7,-3),vec2(-7,3));
  float scale=min(.202,.061*iResolution.x*px);
  vec2 q=p/scale;
  float total=0.;
  for(int i=0;i<24;i++)total+=length(route[i+1]-route[i]);
  vec3 c=vec3(0.);
  for(int j=0;j<2;j++){
    float head=mod(3.86*t+float(j)*total*.5+6.,total);
    float target=(floor(head/6.)+1.)*6.;
    target=min(total,target);
    float start=0.,body=0.;
    vec2 tip=vec2(0.),food=vec2(0.);
    for(int i=0;i<24;i++){
      vec2 a=route[i],v=route[i+1]-a;
      float len=length(v);
      vec2 dir=v/len;
      if(head>=start&&head<start+len)tip=a+dir*(head-start);
      if(target>start&&target<=start+len)food=a+dir*(target-start);
      float end=head-start;
      if(end<0.)end+=total;
      if(end<=len+17.){
        float along=clamp(dot(q-a,dir),max(0.,end-17.),min(len,end));
        float d=length(q-a-dir*along)*scale;
        float fade=1.-smoothstep(0.,17.,end-along);
        body=max(body,lightWire(d,.007)*(.36+.64*fade)*fade);
      }
      start+=len;
    }
    vec3 hue=j==0?vec3(.34,1.,.036):vec3(.06,.37,1.);
    hue=elementColor(float(j),hue);
    float spot=length(q-tip),bite=length(q-food);
    float hit=low+.57*high;
    c+=hue*(body*(.83+.72*hit)+(.44+.84*hit)*bell(1.48*spot)+.21*bell(spot*.46)+.32*bell(6.*bite));
    c+=hue*hit*.77*bell(17.*(bite-.19-.31*hit));
    c+=ice*(bell(spot*8.)+stroke(bite*scale,(.088+.033*low)*scale));
  }
  return c;
}

// The two selvages follow the same spline. The tangent controls projected
// width, while the turning cross-section carries a moving satin highlight.
vec3 blades(vec2 p){
  vec3 c=vec3(atlasBladeBackdropR,atlasBladeBackdropG,atlasBladeBackdropB);
  for(int i=-4;i<=4;i++){
    float k=float(i);
    float a=p.y*2.01+.52*t+.31*k;
    float axis=.57*k+.42*sin(a)+.108*cos(1.58*p.y-.44*t+k*.28);
    float slope=.844*cos(a)-.171*sin(1.58*p.y-.44*t+k*.28);
    float lean=1.42*p.y+.51*k+.54*t+.23*mid;
    float facing=cos(lean);
    float width=.019+.223*abs(facing)*sqrt(1.+slope*slope)+.023*low;
    float offset=p.x-axis;
    float u=clamp(offset/width,-1.,1.);
    float h=.093*k+.096*u+.14*sin(lean)+.15*colorDrift*sin(.28*t);
    vec3 dye=elementColor(k,.51+.49*cos(TAU*(h+vec3(.18,.51,.83))));
    float ridge=bell((u-.65*sin(lean))*6.);
    float silk=.72+.19*cos(2.*u+lean)+.12*abs(facing);
    vec3 face=dye*silk+vec3(.59,.58,.65)*ridge+.074*pow(abs(u),4.);
    float d=abs(offset)-width;
    face+=ice*.46*line(d,.0019);
    c=mix(c,face,1.-smoothstep(-px,px,d));
  }
  return c;
}

vec3 duet(vec2 p){
  // Three light pens. The floor's luminous footprint widens with the
  // pen's height, and contracts to a hot contact when it grazes the plane.
  float y=p.y+.43;
  vec3 c=vec3(atlasDuetBackdropR,atlasDuetBackdropG,atlasDuetBackdropB)*bell(1.4*y);
  for(int i=0;i<3;i++){
    float k=float(i),a=t*1.15+2.094*k;
    float span=1.01+.26*cos(a);
    float x=(p.x+.25*sin(a))/span;
    float u=clamp(x,-1.,1.);
    float wave=4.14*u+a+.42*sin(2.6*u-.64*t);
    float lift=.333+.153*cos(a)+.055*low;
    float h=lift*(1.+sin(wave))+.168*cos(a-2.2*u);
    float slope=(lift*cos(wave)*(4.14+1.092*cos(2.6*u-.64*t))+.3696*sin(a-2.2*u))/span;
    float d=abs(y-h)*inversesqrt(1.+slope*slope);
    float fade=1.-smoothstep(.79,1.,abs(x));
    float hot=pow(pulse(2.4*u-a),4.)*smoothstep(.27,.95,abs(x));
    vec3 dye=mix(vec3(1.,.28,.008),vec3(1.,.036,.48),pulse(3.2*u+1.31*a));
    dye=materialColor(k,mix(dye,vec3(.045,.38,1.),hot));
    float spot=bell(8.*h);
    float floorY=y+.69*max(h,0.);
    float rough=.078+.21*abs(y)+.16*abs(h);
    float reflected=bell(floorY/rough)*smoothstep(-.13,.11,-y);
    float pen=lightWire(d,.0036)+.26*bell(d*12.)+.12*bell(4.*d);
    c+=dye*fade*(pen+(.18+.58*spot)*reflected+.12*spot*bell(6.*y));
    c+=vec3(1.,.76,.56)*stroke(d,.00175)*fade;
  }
  return c;
}

// Vertical flutes split a moving source into narrow caustics. The floor
// image stays locked to each source, with lower contrast and a short falloff.
vec3 stained(vec2 p){
  float n=23.*p.x;
  float id=floor(n+.5);
  float f=fract(n+.5)-.5;
  float seed=hash(vec2(id,16.));
  float spectrum=band(.05+.84*seed);
  float glass=.67*bell(f*5.3)+.33*bell((f-.21)*17.);
  float scratch=stroke((f+.32)/23.,.00086);
  vec3 c=vec3(0.);
  for(int i=0;i<7;i++){
    float k=float(i);
    float a=t*(.73+.042*k)+k*2.47;
    vec2 center=vec2(1.49*sin(a*.74+k),.78*sin(a*.83+.58*k));
    float x=id/23.-center.x;
    float y=p.y-center.y+.026*sin(3.*id+t)-.031*seed;
    float height=.095+.08*pulse(a*1.18)+.08*spectrum;
    float u=x/(.19+.12*pulse(a)+.08*low);
    float rise=pulse(1.71*a+k);
    float light=exp(-1.39*u*u)*(.38+.98*rise+1.04*spectrum);
    float v=y/height;
    float pool=exp(-v*v*1.43);
    float ghost=.22*exp(-sq((v+2.32)*1.08));
    float vertical=bell(6.*y)*.21;
    float edge=bell(21.*(y+.02))*pow(pulse(4.2*id+a*3.),4.);
    vec3 hue=mix(vec3(.014,.098,1.),vec3(.39,.017,1.),pulse(a+2.*k));
    hue=elementColor(k,hue);
    c+=hue*light*(pool+ghost+vertical)*(.054+glass*(.84+seed)+.45*scratch);
    c+=elementColor(k,mix(iris,ice,rise))*light*glass*edge*.94;
  }
  return c;
}

// Fly through skew triangular trusses. Distance to the finite edge keeps
// the bright joins at their vertices, even as the camera passes a truss.
vec3 prisms(vec2 p){
  vec3 c=vec3(0.);
  float spin=t*.34+.22*sin(.68*t);
  for(int i=0;i<8;i++){
    float k=float(i);
    float travel=(k+.86*t)/8.;
    float f=fract(travel);
    float radius=.132*exp(3.32*f);
    float a=spin+2.55*f+.55*sin(k*4.12+t*.57);
    vec2 center=vec2(.39*sin(3.*f+.41*t),.29*cos(4.1*f+.6*t));
    vec2 q=rot(a)*(p-center);
    q.y+=q.x*.28*sin(k*1.43+.54*t);
    float theta=atan(q.y,q.x);
    float sector=floor((theta+TAU/6.)*3./TAU);
    vec2 local=rot(-sector*TAU/3.)*q;
    float d=length(vec2(local.x-.5*radius,max(0.,abs(local.y)-.866*radius)));
    float v=local.y/radius;
    float spark=pow(pulse(6.*v-t*2.61+k*1.8),7.);
    float strips=.4+.6*smoothstep(.03,.16,repeatDist(4.*v-k*.3+.19*t));
    vec3 hue=mix(vec3(1.,.012,.184),vec3(1.,.68,.028),smoothstep(-.45,.66,sin(.69*t+1.59*k)));
    hue=elementColor(k+8.*floor(travel),hue);
    float w=.0019+.0022*f+.0013*low;
    float fade=smoothstep(.0,.19,f)*(1.-smoothstep(.8,1.,f));
    c+=fade*hue*(lightWire(d,w)*strips*(.78+spark+.39*mid)+.079*bell(12.*d));
    c+=fade*ice*.49*stroke(d,w*.46)*spark;
  }
  return c;
}

vec3 helix(vec2 p){
  vec3 c=vec3(0.);
  float x=p.x;
  float spread=.14+.49*smoothstep(-1.6,1.05,x);
  float center=.21*x+.16*sin(2.3*x-.37*t);
  // Outside the envelope there is only the vanishing outer halo. Fade
  // it before culling entire empty regions on large displays.
  float margin=abs(p.y-center)-spread*(1.03+.1*low);
  if(margin>.17)return c;
  float spin=1.58*t+.18*mid;
  float phase=4.1*x+.39*sin(2.*x+t*.45);
  for(int j=0;j<36;j++){
    float k=float(j),u=mod(k,12.)/11.,group=floor(k/12.);
    // Spin the cross-section as a unit. The secondary winding is
    // attached to the strand, not multiplied by the spin angle.
    float twist=phase+group*TAU/3.+.8*u;
    float depth=cos(twist+spin);
    float orbit=twist*2.8+u*3.6+spin;
    float h=center+spread*((.64+.21*u+.1*low)*sin(twist+spin)+.18*sin(orbit));
    float d=p.y-h;
    vec3 dye=elementColor(k,mix(sea,mix(ice,honey,group*.5),u));
    c+=dye*(.61+.48*depth)*(line(d,.0023+.0008*depth)+.074*bell(d*72.));
  }
  return c*(1.-smoothstep(.06,.155,margin));
}

// Independent planes of optical fibres cross and defocus. Evaluate adjacent
// lanes as well, so a wide strand never clips its neighbours' halos.
vec3 currents(vec2 p){
  vec3 c=vec3(atlasCurrentBackdropR,atlasCurrentBackdropG,atlasCurrentBackdropB);
  for(int i=0;i<3;i++){
    float k=float(i);
    float x=p.x+.047*k;
    float a=3.42*x-.71*t+.14*k;
    float b=6.25*x+.47*t-.07*k;
    float y=p.y+.29*x+.24*sin(a)+.065*sin(b)+.082*sin(2.*p.y+x+t*.34);
    float slope=.29+.82*cos(a)+.406*cos(b);
    float n=(y+.73-.71*k)*(9.+2.23*k);
    float blur=i==0?.018:i==1?.001:.012;
    for(int j=-1;j<=1;j++){
      float id=floor(n+.5)+float(j);
      float r=hash(vec2(id,k));
      float density=exp(-sq((id+.8)*.191));
      float width=(.006+.02*r*r)*(1.+.21*low)*espessura;
      float d=abs(n-id)/(9.+2.23*k)*inversesqrt(1.+slope*slope);
      float run=x*(.35+.21*r)-(t*(.18+.32*r))+r*13.;
      float head=repeatDist(run);
      float packet=exp(-sq(repeatDist(run+.11)*9.));
      vec3 hue=mix(vec3(.032,.14,1.),vec3(.03,.96,1.),r);
      if(r>.78)hue=vec3(1.,.028,.36);
      hue=elementColor(id+257.*k,hue);
      float aa=px+blur;
      float tube=1.-smoothstep(width-aa,width+aa,d);
      float glow=bell(d/(.014+width));
      float core=bell(d/(width*.63+blur));
      c+=hue*density*(.28+.63*packet+.21*high)*(.68*tube+.36*glow+.3*core);
      c+=mix(hue,ice,.63)*density*bell(head*109.)*core*1.18;
    }
  }
  return c;
}

// A rigid aisle of light arches. The feet recede toward a dry, dark floor.
vec3 tunnel(vec2 p){
  float temp=sat(.105+colorDrift*(2.31*low-1.83*high+.22*mid));
  vec3 dye=mix(vec3(.027,.39,1.),vec3(1.,.46,.086),temp);
  vec3 c=.022*dye;
  float r=length(vec2(p.x,p.y-.055));
  for(int i=0;i<6;i++){
    float travel=float(i)/6.+t*.039;
    float f=fract(travel);
    float radius=.27*exp(2.18*f);
    float y=p.y-.055+.29*radius;
    float d=abs(length(vec2(p.x,y))-radius);
    float alpha=smoothstep(.0,.18,f)*(1.-smoothstep(.87,1.,f));
    float foot=length(vec2(abs(p.x)-radius,2.8*y));
    float lampWidth=.0023+.005*f;
    float arc=lightWire(d,lampWidth)+.23*bell(d/(.036+.052*f));
    vec3 arch=elementColor(float(i)+6.*floor(travel),dye);
    c+=arch*alpha*(arc*smoothstep(-.007,.005,y)+.42*bell(foot*11./radius));
    c+=ice*alpha*.66*stroke(d,lampWidth*.57)*smoothstep(.0,.02,y);
  }
  return c*(.57+.43*smoothstep(.05,.64,r));
}

// Hanging filaments, placed in depth. The open ends rise unevenly over
// a black proscenium. Small individual lenses catch light as it descends.
vec3 suspended(vec2 p){
  vec2 q=p/(.5*px*iResolution.xy);
  vec3 c=vec3(0.);
  for(int j=0;j<4;j++){
    float k=float(j);
    float pitch=31.-4.2*k;
    float n=q.x*pitch+.7*k;
    float id=floor(n+.5);
    float seed=hash(vec2(id,12.+k));
    float x=(n-id+.58*(seed-.5))/pitch;
    float bottom=-.71+.33*k+.23*cos(id*.44+k)-.29*seed-.068*low;
    float top=1.34-.58*hash(vec2(id,36.+k));
    float height=top-bottom;
    float v=(q.y-bottom)/height;
    float width=.0013+.0013*seed+.00058*k;
    float phase=fract(.91*v+t*(.1+.1*seed)+5.*seed);
    float travel=pow(1.-phase,5.)*smoothstep(.0,.014,phase);
    float shade=smoothstep(0.,.085,v)*(1.-smoothstep(.68,1.,v));
    float tip=length(vec2(x,q.y-bottom));
    float center=abs(x)/width;
    vec3 hue=mix(vec3(.16,.48,1.),vec3(.39,1.,.88),seed);
    hue=elementColor(id+257.*k,mix(hue,honey,smoothstep(.79,.84,seed)),seed>.84);
    float core=stroke(x*px*.5*iResolution.x,width*px*.5*iResolution.x);
    c+=hue*shade*(core+.32*bell(.42*center))*(.19+.96*travel+.12*band(seed));
    c+=hue*(.36+high)*bell(103.*tip)*(.48+.52*pulse(t+seed*14.));
  }
  return c*(1.-smoothstep(.78,.91,abs(q.x)));
}

vec3 fan(vec2 p){
  vec3 c=vec3(0.);
  for(int j=-14;j<=14;j++){
    float k=float(j)/14.;
    float h=.54*k*(p.x+.43*sin(.42*t+k))+.31*k*k*cos(.39*t)+.13*p.x;
    float d=p.y-h;
    float shade=.42+.49*pulse(4.*k+t*.65)+.29*mid;
    vec3 filament=elementColor(float(j),mix(vec3(.12,.36,.91),ice,pulse(2.4*k+.4*t)));
    c+=filament*shade*lamp(d,.0026+.001*k);
  }
  return c;
}

vec3 drawStudy(int m,vec2 p){
  if(m==0||m==6)return satin(p,m==6);
  if(m==1)return towers(p);
  if(m==2)return spheres(p);
  if(m==3)return nebula(p);
  if(m==5)return meridians(p);
  if(m==21)return fan(p);
  if(m==7)return bridge(p);
  if(m==8)return brush(p);
  if(m==9||m==26)return rain(p,m==26);
  if(m==11)return ocean(p);
  if(m==12||m==25)return fall(p,m==25);
  if(m==13)return circuits(p);
  if(m==14)return blades(p);
  if(m==15)return duet(p);
  if(m==16)return stained(p);
  if(m==22)return prisms(p);
  if(m==23)return helix(p);
  if(m==24)return currents(p);
  if(m==27)return tunnel(p);
  if(m==29)return suspended(p);
  return satin(p,false);
}

void main(){
  int m=int(iLook.x+.5);
  t=iTime*(m==12?.36:m==26?.3:1.);
  low=iLook.y*audioAmount;
  mid=iLook.z*audioAmount;
  high=iLook.w*audioAmount;
  vec2 res=iResolution.xy;
  // Widen the framing on upright screens without turning gravity sideways.
  px=2./min(res.y,res.x*1.16);
  vec2 p=(gl_FragCoord.xy-.5*res)*px;
  p /= sceneZoom;
  if(res.y>res.x && (m==7||m==8||m==21||m==23||m==24))p=vec2(p.y,-p.x);
  vec3 c=drawStudy(m,p);
  if(m==2){color=vec4(c,1.);return;}
  if(m==8||m==14||m==16||m==27||m==29){
    float shift=m==27||dynamicColors()?0.:.16*colorDrift*sin(.29*t);
    color=vec4(clamp(c+cross(vec3(.57735),c)*shift,0.,1.),1.);
    return;
  }
  if(m==1||m==3||m==7||m==11||m==13||m==15||m==22||m==24||m==25){
    c*=1.24;
    c/=1.+.56*max(vec3(0.),c-.55);
    float hue=dynamicColors()?0.:.18*colorDrift*sin(.33*t);
    c+=cross(vec3(.57735),c)*hue;
    color=vec4(clamp(c,0.,1.),1.);
    return;
  }
  float grain=hash(floor(gl_FragCoord.xy))-.5;
  vec2 uv=gl_FragCoord.xy/res-.5;
  {
    c+=vec3(.011,.017,.046)+vec3(.037,.023,.047)*bell(1.5*length(p));
    // Soft shoulder retains hue in crossings. Keep the darks clear.
    c*=1.17;
    c/=1.+.42*max(vec3(0.),c-.54);
    c*=1.-.78*dot(uv,uv);
  }
  vec3 axis=vec3(.57735027);
  if(!dynamicColors()){
    float a=colorDrift*(.39*sin(.22*t)+.16*mid);
    c=c*cos(a)+cross(axis,c)*sin(a)+axis*dot(axis,c)*(1.-cos(a));
  }
  color=vec4(clamp(c+grain*.014,0.,1.),1.);
}
