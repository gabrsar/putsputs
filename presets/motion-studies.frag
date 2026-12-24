#version 300 es
precision highp float;
// @element-color 209 171 189 210 21 33 264 331 193 210 166 208 173 316 245 226 353 18 210 29 218 211 179 16 27 205 274
precision highp int;
uniform vec3 iResolution;
uniform float iTime;
uniform sampler2D iAudio;
uniform vec4 iLook;
uniform vec3 iBands;
uniform float iBandAdvance[18];
uniform vec4 iPulseTint; // dominant frequency RGB + attack envelope
uniform vec4 iStrikes[2]; // age, strength, position, dominant band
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

// ── 01 · Electric Tower ──
// Electric city. Rays cross a city block grid and ten open steel frames.
vec3 s01seed(vec2 id){
  vec3 a=fract(id.xyx*vec3(.1031,.1030,.0973));
  a+=dot(a,a.yxz+33.33);
  return fract((a.xxy+a.yzz)*a.zyx);
}

// Distance to the tube, camera diffusion, and a longer scattering tail.
float s01wire(float d,float w,float r){
  float core=w+.55*r;
  return 1.56*min(1.,1.65*w/core)*bell(sq(d/core))+
         .21*bell(d/(2.55*core))+.032*bell(d/(10.*core));
}

// Each junction carries independent finite beams along all three world axes.
// The closest point between the ray and each axis determines the distance.
float s01junction(vec3 q,vec3 rd,vec3 invLen,vec3 span,float depth,float power,float stop){
  vec3 dist=abs(cross(q,rd))*invLen;
  vec3 along=(dot(rd,q)*rd-q)*invLen*invLen;
  vec3 center=clamp(along,min(vec3(0.),span)-.04,max(vec3(0.),span)+.04);
  vec3 dz=(along-center)/invLen;
  vec3 z=depth+rd*center;
  dist=sqrt(dist*dist+dz*dz)+max(vec3(0.),z-stop)+max(vec3(0.),.08-z);
  float nearest=min(dist.x,min(dist.z,dist.y));
  float d=nearest==dist.y?z.y:(nearest==dist.z?z.z:z.x);
  float w=.0105*espessura+.00074*d;
  float radius=d*(.00081+px*.31);
  float spark=high*bell((length(center)-.25)/.075);
  return smoothstep(.45,2.6,d)*s01wire(nearest,w,radius)*(power+spark);
}

float s01frame(vec3 ro,vec3 rd,float stop,float id,float phase,float flare){
  float z=id*.60;
  if(abs(rd.z)<.04)return 0.;
  float d=(z-ro.z)/rd.z;
  if(d<.05||d>stop)return 0.;
  vec2 b=ro.xy+d*rd.xy;
  if(abs(b.x)>2.7||b.y<-.3||b.y>13.7)return 0.;
  float az=abs(rd.z);
  vec2 proj=az*inversesqrt(rd.xy*rd.xy+az*az);
  float w=.0093*espessura+.00063*d;
  float radius=d*(.0008+px*.33);
  float a=0.;
  // Long unevenly spliced rails, cantilevered at the crown.
  if(abs(b.x)<1.67){
    float u=floor(b.x/.398+.5);
    vec3 h=s01seed(vec2(u+18.,id+16.));
    float splice=.108*(hash(vec2(17.*id+u,floor(b.y/3.1+h.x)))-.5);
    float dh=abs(b.x-.398*u-.23*(h.y-.5)-splice)*proj.x;
    float level=b.y+h.x*3.1;
    float gap=(repeatDist(level/3.1)-.25-.26*h.z)*3.1;
    float end=max((.19+.91*h.x)-b.y,b.y-(8.2+4.4*h.z));
    float lit=.52+mid*.52*bell((fract(level/3.1-phase)-.5)*8.);
    a+=lit*s01wire(max(dh,max(gap,end)),w,radius);
  }
  // Cross pieces with dislocated endpoints and occasional overhang.
  float v=floor(b.y/.68+.5);
  vec3 h=s01seed(vec2(v+49.,id-7.));
  float dy=abs(b.y-.68*v-.44*(h.x-.5))*proj.y;
  float end=abs(b.x-1.86*(h.y-.5))-.18-1.36*h.z;
  float gate=max(end,max(.34-b.y,b.y-8.1-4.4*h.x));
  float arc=high*bell((b.x-1.9*sin(h.z*42.+phase*7.))/.07);
  return a+(.43+arc+.09*flare)*s01wire(max(dy,gate),w,radius);
}

vec3 scene01(vec2 p){
  float u=mod(t,8.);
  float aspect=iResolution.x/iResolution.y;
  float focal=1.7*min(1.,sqrt(aspect));
  float bank=0.;
  vec3 ro,target=vec3(0.,4.25,0.);
  float plunge=0.;
  // The avenue, a banked plunge, and a sideways dolly through foreground towers.
  if(u<1.45){
    float f=smoothstep(.05,1.5,u);
    ro=vec3(mix(-1.2,1.4,f),2.9-.83*f,12.9-2.2*f);
    target.y=4.42-.59*f;
    bank=.045*cos(u*3.5);
  }else if(u<3.15 || (u>=5.02 && u<6.37)){
    float side=u<4.?1.:-1.;
    float f=u<4.?(u-1.45)/1.7:(u-5.02)/1.35;
    float a=side*(1.33-1.98*f);
    ro=vec3(sin(a)*5.45,10.4-9.4*f,cos(a)*5.45);
    target.y=3.65+.35*cos(5.4*f);
    bank=side*(.68-.94*f);
    plunge=1.;
    focal*=1.26;
  }else{
    float f=u<5.02?(u-3.15)/1.87:(u-6.37)/1.63;
    float side=u<5.02?1.:-1.;
    ro=vec3((f-.5)*13.*side,2.3-1.5*sin(3.14159*f),10.25+2.45*f);
    target.y=3.83+1.17*sin(3.14159*f);
    bank=side*(.06-.13*f);
  }
  vec3 fw=normalize(target-ro);
  vec3 right=normalize(cross(fw,vec3(0.,1.,0.)));
  vec2 film=rot(bank)*p;
  vec3 rd=normalize(fw*focal+right*film.x+cross(right,fw)*film.y);
  vec3 inv=1./mix(min(rd,vec3(-.00001)),max(rd,vec3(.00001)),step(0.,rd));
  vec3 invLen=inversesqrt(max(vec3(.0001),1.-rd*rd));
  float flare=.1+.90*smoothstep(.03,.52,u)*(1.-smoothstep(7.62,8.,u));
  flare*=1.-.53*bell((u-4.16)/.32);
  float floorDist=rd.y<-.001?-ro.y*inv.y:100.;
  float depth=min(40.,floorDist);
  vec3 city=vec3(0.);
  float wall=0.;
  const float size=2.65;
  vec2 cell=floor(ro.xz/size+.5);
  vec2 stepDir=sign(rd.xz);
  vec2 next=((cell+.5*stepDir)*size-ro.xz)*inv.xz;
  vec2 delta=abs(inv.xz)*size;
  float entry=0.;
  for(int j=0;j<14;j++){
    if(entry>depth||entry>29. || ro.y+rd.y*entry>7.8&&rd.y>0.)break;
    vec3 h=s01seed(cell+16.2);
    vec3 k=s01seed(cell-24.1);
    vec2 base=cell*size+(k.xy-.5)*1.06;
    float ht=1.2+4.8*h.z;
    float radius=length(cell);
    if(min(abs(cell.x),abs(cell.y))>.5&&radius>2.45&&abs(cell.y-4.)>.5&&h.y>.19){
      vec2 extent=.21+.28*k.zy;
      vec3 q=vec3(base.x,.5*ht,base.y)-ro;
      vec3 box=vec3(extent.x,.5*ht,extent.y);
      vec3 nearFace=q*inv-box*abs(inv);
      vec3 farFace=q*inv+box*abs(inv);
      float first=max(max(nearFace.x,nearFace.y),nearFace.z);
      float last=min(min(farFace.x,farFace.y),farFace.z);
      if(first<last&&first>.01&&first<depth){
        depth=first;
        vec3 normal=step(vec3(first),nearFace)*-sign(rd);
        vec3 pos=ro+rd*first;
        float rim=max(0.,dot(normal,normalize(vec3(0.,5.,0.)-pos)));
        float edge=1.-smoothstep(.0,.048,last-first);
        vec3 inset=box-abs(pos-vec3(base.x,.5*ht,base.y));
        vec3 trim=inset+abs(normal)*5.;
        float spec=bell(min(trim.x,min(trim.y,trim.z))/.012);
        float glint=spec*rim*(.18+.47*h.x)*(.45+.55*pulse(pos.y*21.));
        wall=(.028+.067*rim+.034*edge+.017*h.y+glint)*min(1.,first*.19);
      }
    }
    if(radius>.65&&radius<5.7){
      vec2 block=cell*size;
      vec2 shift=(k.xy-.5)*2.04;
      vec3 anchor=vec3(block.x+shift.x,ht*(.68+.43*h.y),block.y+shift.y);
      vec3 q=anchor-ro;
      float d=dot(q,rd);
      float pulseEdge=mid*bell((radius-fract(t*.82)*7.)*2.2);
      if(d>.4&&d<depth+3.1){
        vec3 span=vec3(-shift.x-.91*sign(shift.x),-1.03-2.6*h.x,-shift.y-.91*sign(shift.y));
        span.xz*=vec2(.12+.88*h.x,.12+.88*k.z);
        city+=elementColor(cell.x+59.*cell.y,vec3(1.))*s01junction(q,rd,invLen,span,d,.92+pulseEdge,depth);
      }
      vec2 foot=vec2(sign(h.z-.5),sign(k.z-.5))*.96;
      q=vec3(block.x+foot.x,.19+1.1*k.x,block.y+foot.y)-ro;
      d=dot(q,rd);
      if(d>.4&&d<depth+2.5){
        vec3 span=vec3(-foot.x*(.14+1.94*h.y),.13+1.67*k.y,-foot.y*(1.03+1.16*h.z));
        city+=elementColor(cell.x+59.*cell.y,vec3(1.))*s01junction(q,rd,invLen,span,d,.86+pulseEdge,depth);
      }
      if(radius<3.1){
        q=vec3(block.x-shift.x,2.7+2.7*h.x,block.y-shift.y)-ro;
        d=dot(q,rd);
        if(d>.4&&d<depth+3.2){
          vec3 span=vec3(1.49*shift.x,-3.82*k.y,1.8*shift.y);
          city+=elementColor(cell.x+59.*cell.y,vec3(1.))*s01junction(q,rd,invLen,span,d,.88+pulseEdge,depth);
        }
      }
    }
    bvec2 advance=lessThanEqual(next.xy,next.yx);
    entry=min(next.x,next.y);
    cell+=mix(vec2(0.),stepDir,advance);
    next+=mix(vec2(0.),delta,advance);
  }
  vec3 tower=vec3(0.);
  float axis=-dot(ro.xz,rd.xz)/max(.001,dot(rd.xz,rd.xz));
  float miss=length(ro.xz+rd.xz*axis);
  if(miss<3.1&&axis<depth+4.){
    for(int i=-2;i<3;i++){
      tower+=elementColor(float(i),vec3(1.))*s01frame(ro,rd,depth,float(i),t*.83,flare);
      tower+=elementColor(float(i),vec3(1.))*s01frame(ro.zyx,rd.zyx,depth,float(i),t*.83,flare);
    }
  }
  // Light scattered inside the lattice stays occluded by the near skyline.
  float y=ro.y+rd.y*axis;
  float haze=bell(miss/1.57)*smoothstep(axis-1.,axis+.65,depth)*
      smoothstep(-1.4,1.7,y)*(1.-smoothstep(9.4,13.8,y));
  float core=bell(miss/.82)*bell((y-5.5)/3.8)*haze;
  vec3 e=city*(.11+.91*flare)+tower*(.42+flare*.53+.44*low);
  e+=haze*(.115+.16*plunge)+core*(.21+1.2*low+.33*plunge);
  float sky=.071+.019*pulse(4.*rd.y);
  if(depth==floorDist){
    vec2 g=ro.xz+rd.xz*depth;
    sky=.028+.11*bell(g.x/1.55)*bell(g.y/4.8);
    sky*=.68+.32*smoothstep(.004,.046,repeatDist(g.y*.82));
  }
  if(wall>0.)sky=wall;
  vec3 dark=vec3(.56,.65,1.04)*sky;
  vec3 rgb=dark+(vec3(.948,.958,1.)-dark)*(1.-exp(-e*vec3(1.48,1.63,2.59)));
  return rgb*(1.-.084*dot(p,p)/(1.+dot(p,p)))+.011*(hash(gl_FragCoord.xy)-.5);
}

// ── 02 · Striped Spheres ──
// The balls are fixed in camera space. Depth order runs from front to back.
// A finite focal length stretches silhouettes radially near the frame edge.
const vec3 s02balls[18]=vec3[](
  vec3(255,524,191), vec3(806,497,129), vec3(1214,540,163),
  vec3(535,384,148), vec3(764,203,153), vec3(815,798,172),
  vec3(1487,776,202),vec3(1496,150,170),vec3(1203,110,143),
  vec3(502,100,136), vec3(1434,454,159),vec3(981,358,135),
  vec3(588,630,148), vec3(1007,553,212),vec3(102,300,323),
  vec3(413,768,303), vec3(738,290,248), vec3(1180,54,334)
);
// Azimuth, tilt, polar phase. The cap and stripe width are independent.
const vec3 s02axes[18]=vec3[](
  vec3(-.28,.755,.563),vec3(.08,.15,-.02),vec3(-2.86,.922,.577),
  vec3(-.592,.858,.155),vec3(-.806,1.015,.078),vec3(2.23,.797,.51),
  vec3(.441,.513,-.04),vec3(.683,1.529,.232),vec3(1.29,.653,.144),
  vec3(1.56,.435,-.005),vec3(-.031,.49,-.028),vec3(.56,1.555,.925),
  vec3(2.141,.913,.019),vec3(1.74,.73,.032),vec3(.082,1.353,.432),
  vec3(2.262,1.478,.521),vec3(-.11,1.486,.174),vec3(-1.96,.994,.055)
);
float s02material(int i,vec2 q,vec2 lens,float scale,float shadow){
  float depth=float(i);
  vec3 setting=s02axes[i];
  float seed=2.39996*depth;
  float swell=sat(1.3*mid), kick=sat(1.52*low);
  float spin=setting.x+.025*sin(t*.23+seed)+.263*swell*cos(seed);
  float tilt=setting.y+.018*sin(t*.34-seed)+.4*swell*sin(seed+.7);
  vec3 axis=vec3(vec2(cos(spin),sin(spin))*sin(tilt),cos(tilt));
  float z=sqrt(max(0.,1.-dot(q,q)));
  float ca=clamp(dot(vec3(q,z),axis),-1.,1.);
  float theta=acos(ca);
  float pitch=(.62+.022*sin(1.37*depth))*mix(1.,.73,smoothstep(12.,15.,depth));
  float phase=theta/pitch+setting.z+.064*sin(t*.36+seed)
             +kick*(.336+.024*sin(seed))+.139*high*cos(theta*3.+seed);

  // Chain rule through orthographic depth, acos and the inverse lens map.
  // At the limb use the secant of the last half pixel. At the pole the
  // angular gradient has unit length in the local tangent plane.
  float dz=max(z,.53*sqrt(scale));
  vec2 grad=(axis.xy-axis.z*q/dz)*inversesqrt(max(1.-ca*ca,1.e-6));
  grad-=lens*dot(lens,grad);
  float slope=1./pitch-.417*high*sin(theta*3.+seed);
  float footprint=scale*clamp(length(grad),.93,1.2/dz)*slope;
  float width=clamp(.25+.134*(espessura-1.)+.057*kick,.15,.417);
  float paint=coverage(phase,width/espessura,1.21*footprint);

  // A pale overhead softbox and very faint interreflections in the enamel.
  vec3 ray=vec3(2.*q*z,2.*z*z-1.);
  float facing=.67*z-.78*q.y-.23*q.x;
  float white=.792+.235*smoothstep(-.22,.359,facing)-.077*(1.-z);
  vec3 b=ray.yzx+vec3(.24,.16,.18)*ray.zxy;
  float reflected=cos(13.*b.x+seed+4.*b.z+sin(7.*b.y))*cos(11.*b.y-4.*b.z);
  float dark=.003+.119*smoothstep(-.4,.66,reflected)*(.28+.72*(1.-z))
               +.053*smoothstep(.50,1.,-ray.y);
  float rim=sq(sq(1.-z));
  float value=mix(dark,white,paint);
  value=mix(value,.66,.54*rim);
  float light=1.-.144*smoothstep(6.,18.,depth);
  return value*light*(1.-.235*shadow);
}

vec3 scene02(vec2 p){
  const vec2 frame=vec2(1598,854);
  vec2 screen=p*vec2(427.,-427.)+.5*frame;
  float pixel=px*427.;
  vec3 value=vec3(0.);
  float remainder=1., shadow=0.;
  for(int i=0;i<18;i++){
    vec3 ball=s02balls[i];
    // Every object has its own wrap, beyond both its rim and its shadow.
    vec2 delta=mod(screen-ball.xy+.5*frame,frame)-.5*frame;
    vec2 a=(ball.xy-.5*frame)/1060.;
    float k=sqrt(1.+dot(a,a));
    vec2 lens=a*inversesqrt(k*(k+1.));
    vec2 q=(delta-lens*dot(lens,delta))/ball.z;
    float r2=dot(q,q);
    float dist=(r2-1.)*.5*ball.z;
    if(dist<.67*pixel){
      vec2 edge=q-lens*dot(q,lens);
      float alpha=sat(.5-dist/(1.14*pixel*max(.6,length(edge))));
      if(alpha>0.){
        // Shade the centroid of the covered part of a silhouette pixel.
        vec2 center=q*(1.-.52*(1.-alpha)*pixel/ball.z);
        float enamelLight=s02material(i,center,lens,pixel/ball.z,shadow);
        vec3 paint=vec3(enamelLight);
        if(dynamicColors())paint*=mix(elementColor(float(i),i%6==2),vec3(1.),.13+.63*smoothstep(.91,1.24,enamelLight));
        value+=remainder*alpha*paint;
        remainder*=1.-alpha;
        if(remainder<.0001)break;
      }
    }
    shadow=max(shadow,1.-smoothstep(0.,29.,dist));
  }
  return value+.053*remainder;
}

// ── 03 · Turquoise Nebula ──
// Pair of decorrelated, trilinear density fields in each parcel of gas.
uvec4 s03bits(uvec4 x) {
  x=(x^(x>>16u))*2246822519u;
  x=(x^(x>>13u))*3266489917u;
  return x^(x>>16u);
}
vec2 s03dust(vec3 p) {
  uvec3 i=uvec3(ivec3(floor(p)));
  vec3 f=fract(p);
  f=f*f*(3.-2.*f);
  uvec4 keys=uvec4(0u,1u,9173u,9174u)+(i.x+i.y*9173u+i.z*239017u);
  uvec4 a=s03bits(keys),b=s03bits(keys+239017u);
  vec4 k=vec4(1.-f.x,f.x,1.-f.x,f.x)*vec4(vec2(1.-f.y),f.yy);
  vec4 u=mix(vec4(a>>16u),vec4(b>>16u),f.z);
  vec4 v=mix(vec4(a&65535u),vec4(b&65535u),f.z);
  return vec2(dot(u,k),dot(v,k))*(2./65535.)-1.;
}

// Integrate the near and far walls of an expanding, hollow ellipsoid.
// Dust stretches along shear lines, while smaller eddies curl its edge.
void s03shell(inout vec3 gas,inout float trans,vec2 p,float age,float serial) {
  float radius=.77*exp2(.192*age);
  float life=smoothstep(.18,.35,radius)*(1.-smoothstep(1.35,2.75,radius));
  if(life<.001) return;
  float young=1.-smoothstep(.37,.81,radius);
  vec2 ctr=vec2(-.02-.06*young,.102+.205*young);
  vec2 uv=rot(-.16-.035*age)*(p-ctr)/radius;
  uv.y*=1.13;
  float dist=length(uv);
  if(dist>2.68) return;
  vec2 tide=s03dust(vec3(uv*1.58,serial*8.31+.027*age)+vec3(6.1,-3.9,1.72));
  vec2 filament=s03dust(vec3(uv*3.7+tide,.072*age-serial*3.21));
  uv+=.23*tide+.085*filament;
  uv.x+=.12*sin(4.5*uv.y-1.2);
  uv.y+=.22*cos(4.1*uv.x+1.35);
  float orbit=.21*sin(.18*age);
  float motion=age+.14*mid*sin(.85*t);
  vec3 drift=vec3(.033*motion,-.031*motion,serial*13.+.022*motion);
  float gain=life*(1.+.28*low);
  vec2 upper=uv-vec2(-.26,.57);
  float crescent=exp(-dot(upper,upper)*1.15);
  float torn=smoothstep(.82,1.49,radius);
  float flank=smoothstep(-.24,.82,uv.x);
  float light=mix(.38+.28*flank+1.02*crescent,.10+.48*flank,torn);
  light+=1.36*exp(-5.*dot(uv+vec2(.96,-.25),uv+vec2(.96,-.25)))*(1.-torn);
  light=mix(light,.05+1.30*crescent+.21*flank,young);
  gain*=light*(.33+1.17*smoothstep(-.55,.58,tide.y+.53*filament.x))*(1.-smoothstep(1.75,2.68,dist));
  float optical=0.;
  for(int j=0;j<5;j++) {
    float z=float(j)*.42-.84;
    vec3 q=vec3(uv*(1.+z*.09)+vec2(z*orbit,.035*z),z);
    vec2 flatQ=q.xy;
    vec2 w=s03dust(q*vec3(1.84,1.84,1.23)+drift+vec3(13.8,5.3,4.9));
    q.xy+=.235*w;
    vec2 v=s03dust(vec3(mat2(3.,4.,-4.,3.)*q.xy,q.z*2.1)-drift.yzx+2.8);
    q.xy=mix(q.xy,flatQ,.14)+.113*v;
    vec2 r=s03dust(vec3(mat2(11.,-6.,6.,11.)*q.xy,q.z*4.2)+drift*2.4);
    q.xy=mix(q.xy,flatQ,.14)+.048*r;
    vec2 f=s03dust(vec3(mat2(-18.,28.,-28.,-18.)*q.xy,q.z*8.)-drift*3.);
    q.xy=mix(q.xy,flatQ,.13)+.022*f;
    vec2 h=s03dust(q*vec3(83.,83.,12.)+drift*4.);
    float d=length(q.xy)+(.26+.30*young)*z*z-1.01+.011*h.x+.076*cos(3.5*q.x-1.4*q.y);
    float vapor=bell((.56*w.y+.4*v.x+.3*r.y+.19*f.x+.12*h.y)*15.);
    float spread=.8+.2*espessura;
    float smoke=bell(d*2.45);
    float veil=bell(d*10.4/spread);
    float rim=bell(d*51./spread);
    float pockets=max(0.,.71+.92*w.y+.62*v.x+.46*r.y+.26*f.x+.16*h.y);
    float density=(.058*smoke+.172*veil+.32*rim)*pockets*pockets*(.68+1.46*vapor);
    density+=smoke*(.041+.169*bell((w.x+v.y*.47+r.x*.24+f.y*.105+h.y*.042)*28.));
    optical+=density*(1.-.41*z*z);
  }
  float depth=gain*optical;
  gas+=trans*vec3(.017,1.,.88)*depth;
  trans*=exp(-depth*.57);
}

// Random centers stay inside their own cells even when defocused.
vec3 s03stars(vec2 p,float index,float scale) {
  float z=fract(index/7.-t*.052);
  float depth=exp2(2.2*z);
  float grid=scale/depth;
  vec2 v=rot(index*2.41)*p*grid+vec2(index*13.+.065*t,index*29.);
  vec2 cell=floor(v);
  vec2 ctr=.12+.76*vec2(hash(cell),hash(cell+7.22));
  float seed=hash(cell-5.91);
  vec2 d=(fract(v)-ctr)/grid;
  float focus=(.00173+.0061*z*z)*(.78+.5*seed)*(.83+.17*espessura);
  float r2=dot(d,d)/(focus*focus+.28*px*px);
  float fade=smoothstep(0.,.18,z)*(1.-smoothstep(.81,1.,z));
  float twinkle=1.+(.09+.4*high)*sin(seed*71.+t*(1.+seed*3.));
  float luma=sq(focus)/(.28*px*px+sq(focus))*fade*twinkle;
  float shape=exp(-.86*r2)+.21*exp(-r2*.105)+.026*exp(-r2*.018);
  vec3 tint=mix(vec3(.19,.99,.89),vec3(.89,.96,1.),smoothstep(.6,.98,hash(cell+31.)));
  return elementColor(cell.x+257.*cell.y+4099.*index,tint)*(luma*shape*(.12+1.82*seed*seed));
}

// Edge-on equatorial belt and a small anamorphic diffraction streak.
vec3 s03belt(vec2 p) {
  float x=abs(p.x),y=abs(p.y);
  float halo=exp(-x*6.5-y*167.);
  float belt=0.;
  if(y<.22) {
    for(int j=0;j<4;j++) {
      float k=float(j);
      float scale=124.-20.*k;
      vec2 u=vec2(p.x,p.y+.022*k)*scale+vec2(t*(.24+.12*k),39.*k);
      vec2 i=floor(u);
      vec2 d=(fract(u)-.12-.76*vec2(hash(i),hash(i+17.6)))/scale;
      float a=hash(i-41.3);
      float size=(.00105+.00058*a+.00012*k)*espessura;
      float psf=size*size+.23*px*px;
      float gate=exp(-abs(p.y+.006*k*k)/( .007+.013*sq(k))-.67*k);
      belt+=gate*(.4+.95*a)*exp(-dot(d,d)/psf)*size*size/psf;
    }
  }
  vec3 dust=mix(vec3(.83,.76,.87),vec3(1.,.82,.39),exp(-7.*x));
  vec3 glow=vec3(1.,.76,.27)*(.32*halo+.38*exp(-x*23.-y*51.));
  glow+=vec3(1.,.87,.35)*exp(-sq(x/.032)-sq(y/.016))*.88;
  glow+=vec3(1.,1.,.8)*exp(-sq(x/.017)-sq(y/.009))*1.12;
  return glow+dust*(belt*2.45*exp(-.94*x*x));
}
vec3 scene03(vec2 p) {
  float aspect=iResolution.x/iResolution.y;
  vec2 centre=vec2(-.055*aspect,-.11);
  float framing=min(1.,.47+.57*aspect);
  p=(p-centre)/framing;
  vec3 gas=vec3(0.);
  float trans=1.;
  float serial=floor((t+2.)/10.);
  float age=t-serial*10.;
  for(int j=-1;j<=1;j++) {
    s03shell(gas,trans,p,age-10.*float(j),serial+float(j));
  }
  float d=gas.g*smoothstep(.0,.19,gas.g);
  vec3 nebula=vec3(.011,.015,.041);
  nebula+=vec3(.003,.124,.207)*(1.-exp(-d*5.));
  nebula+=vec3(.002,.92,.77)*(1.-exp(-d*1.59));
  nebula+=vec3(.42,.12,.11)*smoothstep(1.65,4.5,d);
  vec3 stars=vec3(0.);
  for(int j=0;j<7;j++) stars+=s03stars(p,float(j),10.4);
  float vignette=exp(-.47*dot(p,p));
  return (nebula+stars*(1.29+.47*d))*vignette+s03belt(p);
}

// ── 05 · Hourglass ──
// A pair of opposed long exposures. Invert the field to shade the nearest
// three tracks of either bank, including their defocused shoulders.
vec3 scene05(vec2 p) {
  float aspect=iResolution.x/iResolution.y;
  float lens=clamp(1.76/aspect,.63,3.5);
  // Twist the waist more than the edges, then send ripples along the trails.
  vec2 q=vec2(p.x*lens,p.y+.034);
  float drive=.82+.46*low+.24*mid;
  float twist=1.04*sin(.91*t+.7)+.36*sin(1.63*t);
  q=rot(drive*twist/(1.+2.65*dot(q,q)))*q;
  float wave=sin(3.65*q.x-2.2*t+.72*sin(t*.72));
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
  vec3 light=vec3(.002,.001,.003);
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

// ── 06 · Liquid Gold ──
// Rolled brass. The front fold turns over a second, more oblique fluted sheet.
vec3 scene06(vec2 p) {
  float x=p.x*.535, y=.5-.5*p.y;
  float a=TAU*(t-.96)/5.19;
  float k=.5-.5*cos(a);
  float swell=smoothstep(.02,.94,k);
  float sweep=.5-.5*cos(a+.076*mid);
  float b=sin(a);
  // Project the top and lower edge of a moving sheet. The logarithmic
  // spacing packs grooves into the foreshortened radius along the top.
  float xr=1.53*tanh(x*.78);
  float roll=mix(.294+.108*sq(xr+.35),.566-.10*xr-.135*xr*xr,swell)
            -.038*b+.025*b*xr-.067*low*(1.-.55*xr*xr);
  float bottom=mix(.87+.168*sq(min(0.,xr))+.028*sq(max(0.,xr)),
                   .887+.012*cos(5.*xr+2.9)+.099*sq(max(0.,xr)),swell)
               -.051*b;
  float z=.57*(y-roll)/max(.26,bottom-roll);
  float u=mix(6.*log(1.+6.5*max(-.09,z)),10.1*z+2.45*z*z,swell)+.64*b;
  float blur=clamp(fwidth(u)*.52,.008,.22);
  float v=fract(u+.50)-.5;
  // Rounded metal flutes, with a narrow white strip reflected in the
  // curved face and a dimmer secondary reflection on the return bevel.
  float focus=exp(-sq((xr-.15*b+.055-.22*mid)/.244));
  float thick=clamp(.244*sqrt(espessura),.15,.34);
  float face=1.-smoothstep(thick-blur-.025,thick+blur+.025,abs(v));
  float lip=exp(-sq((v-thick)/(.048+blur)));
  float crest=exp(-sq((v+.08)/(.07+blur)));
  float hair=exp(-sq((v+.36)/(.03+blur)));
  vec2 normal=normalize(vec2(v/thick,1.));
  float lobe=1.-smoothstep(max(0.,.164-3.2*blur),.24+3.2*blur,abs(normal.x+.245));
  float light=.5+.5*cos(3.97*xr+1.18*swell+.6*b+z*1.2);
  float cold=smoothstep(.03,.345,z);
  vec3 shade=vec3(.006,.024,.029)+vec3(.012,.052,.065)*(1.-cold);
  vec3 green=mix(vec3(.045,.16,.178),vec3(.365,.428,.212),light);
  green+=vec3(.03,.151,.026)*exp(-sq((xr+.38-.18*b)/.11));
  green=mix(green,vec3(.13,.39,.52),smoothstep(.63,.83,z));
  vec3 front=shade*(1.-.80*cold)+green*(.48*face+.47*crest+.10*lip)*(.39+.66*cold);
  front+=vec3(.15,.29,.35)*lip*sat(2.*z-.77);
  float d=z-.123-1.81*sweep-.043*xr*xr-.036*b*xr;
  float lightBox=smoothstep(-.09,.15,d);
  float spec=smoothstep(.003,.095,d+.023*focus);
  float glow=exp(-sq((d-.25)/.295));
  vec3 copper=vec3(.215,.048,.015)+vec3(.37,.114,.052)*glow+
              vec3(.311,.352,.031)*focus*(.79+.21*glow);
  copper+=vec3(.103,.052,.017)*cos(6.283*v)+vec3(.185,.131,.064)*hair;
  vec3 brass=mix(vec3(.81,.413,.105),vec3(1.,.801,.366),smoothstep(-.255,.134,v));
  brass+=vec3(.118,.114,.04)*focus;
  vec3 warm=mix(copper,brass,face)+lip*vec3(.17,.245,.364);
  warm+=vec3(.151,.088,.042)*exp(-sq((v+.18)/.142));
  front=mix(front,warm,lightBox);
  if(dynamicColors())front=elementColor(floor(u+.5))*max(front.r,max(front.g,front.b));
  front+=vec3(.61,.691,.76)*lobe*spec*(1.+.27*high);
  front+=vec3(.095,.038,.012)*exp(-sq((d-.014)/.20));
  front*=1.+low*.25*lightBox;
  front+=vec3(.18,.234,.296)*exp(-sq((z-.014)/.024))*(.8+.33*xr-.45*swell);
  // Flutes on the trailing wave carry a much broader reflection. Each
  // facet tilts the light box slightly, breaking its edge into segments.
  float rise=mix(.154-.145*sin(xr*2.19+.03)-.054*xr,
                 .272+.091*cos((xr-.1)*2.7),swell)+.054*b;
  float h=(y-rise)/(.059-.012*swell)+.50*b;
  float row=floor(h+.5);
  float hv=h-row;
  float center=.54-1.22*smoothstep(.42,.77,sweep)+.048*b;
  float offset=xr-center+.045*row-.009*hv;
  float dist=abs(offset);
  float facing=.5+.5*cos(TAU*hv);
  float envelope=exp(-sq((h-.8)/4.));
  vec3 back=vec3(.005,.037,.044)+vec3(.095,.175,.04)*envelope*(.15+.66*facing)*(.78+.22*sin(x*9.));
  back+=vec3(.014,.043,.08)*exp(-sq((h+3.)/1.35));
  float panel=(1.-smoothstep(.462,.553,dist))*(1.-smoothstep(2.07,2.16,abs(h-.37)));
  float spark=exp(-sq((offset+.04)/.104));
  float cut=.52-.098*smoothstep(-.06,.40,offset);
  float facet=1.-smoothstep(cut-.033,cut+.055,abs(hv));
  vec3 amber=vec3(.756,.311,.077)+vec3(.159,.224,.134)*(.58+hv*.45+.45*swell);
  amber+=vec3(.113,.282,.062)*spark+vec3(.146,.119,.043)*exp(-sq((hv-.406)/.085));
  amber*=.93+.058*envelope+.055*low;
  back=mix(back,amber,panel*facet);
  float echo=xr-.066+.17*(row+4.)+.084*b;
  float reflected=(1.-smoothstep(.44,.523,abs(echo)))*(1.-smoothstep(.38,.61,abs(h+3.)));
  back+=(vec3(.745,.332,.124)+vec3(.17,.34,.061)*exp(-sq(echo/.12)))*reflected*(.26+.65*swell);
  float topBeam=(1.-smoothstep(.395,.48,abs(xr-.22+.05*row+.3)))*smoothstep(4.8,5.08,-h);
  back+=vec3(.656,.31,.083)*topBeam*(.61+.38*facing);
  float rim=.90*smoothstep(.802,.95,xr)*(1.-smoothstep(.34,.50,abs(h-3.)));
  back+=vec3(1.,.66,.26)*rim;
  vec3 col=mix(back,front,smoothstep(-.009,.005,z));
  return col*(1.-.10*sq(xr))+.009*(hash(gl_FragCoord.xy)-.5);
}

// ── 07 · Violet Curtain ──
// Project a transverse ruling from two endpoints at different depths.
// The longitudinal coordinate is elevation (Y/Z) in the rig's local frame.
vec3 s07Ribbon(vec3 ray, float eye, float left, float right, float depth,
               float tilt, float count, float tint, float power, float fog) {
  float x=ray.x/max(.16,ray.z);
  float za=depth*(1.-tilt), zb=depth*(1.+tilt);
  float a=left-eye/za, b=right-eye/zb;
  float span=b-a;
  float u=(x-a)*sign(span)/max(.0005,abs(span));
  float f=clamp(u,-.14,1.14);
  float z=za*zb/max(.1,mix(zb,za,f));
  float n=count*u*z/zb;
  float footprint=max(.0001,length(vec2(dFdx(n),dFdy(n))));
  float outside=max(-n,n-count);
  float w=(.00245+.0012*inversesqrt(z))*footprint/px;
  float wire=coverage(n,w,footprint);
  float d=max(repeatDist(n),outside)/footprint*px;
  float exterior=max(0.,abs(x-.5*(a+b))-.5*abs(span));
  float edge=sat(.65+(w*espessura-outside)/footprint);
  edge*=1.-smoothstep(.003,.016,exterior);
  d=max(d,exterior);
  float bloom=.256*bell(d/.008)+.114*bell(d/.024)+.039*bell(d/.074);
  float field=bell(exterior/.15);
  vec3 tintRGB=mix(vec3(.136,.33,1.),vec3(.50,.042,1.),smoothstep(.05,.58,tint));
  tintRGB=mix(tintRGB,vec3(1.,.038,.69),smoothstep(.53,.96,tint));
  tintRGB=elementColor(floor(n+.5),tintRGB);
  float shine=sat((power-.27)*.88);
  vec3 core=mix(tintRGB,vec3(.87,.98,1.),shine);
  float haze=.12+.15*fog+.10*sat(.01*footprint/px);
  float atten=power*clamp(1.23-.148*z,.42,1.12);
  return atten*(core*wire*edge*1.08+tintRGB*(bloom*sqrt(espessura)+field*haze));
}
vec3 scene07(vec2 p) {
  // The camera slips under a folded canopy twice on its way around the loop.
  float time=mod(t,10.4);
  float phase=TAU*(time-1.73)/5.2;
  float intro=smoothstep(.93,1.5,time)*(1.-smoothstep(2.2,3.18,time));
  float reprise=smoothstep(5.14,6.18,time)*(1.-smoothstep(7.33,8.27,time));
  float pass=.5+.5*cos(phase-3.67);
  float crossOver=smoothstep(.43,.995,pass)*smoothstep(2.76,3.92,time)*(1.-smoothstep(9.52,10.4,time));
  float turn=intro+reprise;
  float magenta=smoothstep(3.25,4.46,time)*(1.-smoothstep(7.61,9.86,time));
  float quiet=smoothstep(6.57,7.66,time)*(1.-smoothstep(7.66,8.65,time));
  float twist=turn+.055*mid;
  float orbit=.092*sin(phase)+.08*mid;
  float dolly=.174*sin(phase)+.16*crossOver;
  vec3 ray=vec3(p,1.86);
  ray.xy=rot(-.038*sin(phase))*ray.xy;
  ray.xz=rot(orbit)*ray.xz;
  ray.yz=rot(.066*sin(phase+.1))*ray.yz;
  ray.xy*=1.86;
  ray.z=max(.25,ray.z);
  // The two rails sweep through the same line of sight at the waist.
  float h=ray.y/ray.z+.11-.058*sin(phase)-.058*turn;
  float bend=h*inversesqrt(h*h+.012);
  float corner=sqrt(.054+h*h)-.162;
  float side=-.95-.68*h-.54*h*h+.52*crossOver+1.38*crossOver*corner;
  side+=(1.-turn)*(1.-crossOver)*(.10-1.30*h+1.26*h*h);
  float openSpan=1.71+.84*h+1.39*h*h+crossOver*(.96*corner+.072*h);
  side-=.14*turn*h;
  float throat=1.62*bend+.48*h+1.11*h*abs(h);
  float span=mix(openSpan,throat,twist);
  float z=1.+1.96*bell(h*3.7);
  float light=.032+1.13*smoothstep(-.18,.64,h);
  light=mix(light,.30+.25*abs(h)+.065*bell(5.*h),crossOver);
  light=mix(light,.45+.82*bell((h-.19)*2.7),turn);
  light+=.65*low*bell(7.*h);
  float hue=.12+.45*bell(h*3.6)+magenta*.63+.18*high+(.12+.26*turn)*ray.x/ray.z;
  light*=1.-.64*quiet;
  vec3 col=s07Ribbon(ray,dolly,side,side+span,z,.21*sin(phase+.78)-.12,
                      35.,hue,light,.38);
  // The near sheet moves obliquely across the lens, keeping its own parallax.
  vec3 front=ray;
  front.xy=rot(-.89+.15*sin(phase))*front.xy;
  float y=front.y/front.z;
  float drift=.06*y+.022*y*y+.13*sin(phase);
  float nearPass=.96*crossOver+.72*turn;
  float coverageY=smoothstep(-2.32,.05,-y+1.18*crossOver);
  float blue=smoothstep(4.85,5.82,time)*(1.-smoothstep(7.66,9.76,time));
  float glow=(.14+1.10*crossOver+.79*turn)*nearPass*coverageY*(1.-.94*quiet);
  col+=s07Ribbon(front,dolly,drift-3.9,drift+3.9,1.13+.22*y*y,
                 -.06+.06*sin(phase),28.,.16+.77*blue+.11*high,glow,.18);
  col+=vec3(.011,.001,.019);
  col+=vec3(.09,.021,.20)*bell(3.*length(vec2(ray.x/ray.z-side, h)))*(.35+turn);
  return clamp(col*(1.-.06*dot(p,p))+.007*(hash(gl_FragCoord.xy)-.5),0.,1.);
}

// ── 08 · Calligraphy ──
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
vec3 s08Dye(float hue,float id){
  vec3 wheel=abs(fract(hue+vec3(0.,.66667,.33333))*6.-3.);
  vec3 tint=mix(vec3(.17),vec3(.998),smoothstep(.55,1.9,wheel));
  return -log(elementColor(id,tint,id>=7.));
}

vec3 scene08(vec2 p) {
  float aspect=iResolution.x/iResolution.y;
  if(aspect<1.) { p=vec2(-p.y,p.x)/aspect; aspect=1./aspect; }
  vec2 gate=p*vec2(160./aspect,-86.);
  vec2 paperUV=gate*4.;
  float tooth=hash(floor(gl_FragCoord.xy))-.5;
  float fiber=hash(floor(paperUV*vec2(.29,1.3)))-.5;
  float grain=tooth+.65*fiber;
  vec3 paper=vec3(.985,.968,.919)+.047*grain;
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
      float width=pow(espessura,.72)*(fine?.44+.44*high:.84+.52*low);
      float trail=(fine?.72+.67*high:1.+.85*mid);
      float hue=.021*clock+(fine?.47:0.);
      vec4 mark;
      vec3 nib;
      float h;
      #define s08Segment(t0,t1,ax,ay,bx,by,cx,cy,dx,dy) s08Sweep(mark,q,pixel,nib,vec2(t0,t1),vec2(ax,ay),vec2(bx,by),vec2(cx,cy),vec2(dx,dy),drag,grain)
      #define s08Deposit(id,offset) { \
        int index=layer*7+id; \
        if(!pickup){ \
          density+=mark.x*s08Dye(hue+offset,float(index)); \
          if(mark.x>strongest.x){ \
            strongest=vec4(mark.x,mark.yz*(fine?1.17:1.)/scale,mark.w/(fine?1.17:1.)); \
            penId=index; \
          } \
        }else if(index!=penId){ \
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

// ── 09 · Digital Rain ──
// Rain of light. The falling heads leave several dim, dispersed impressions.
vec3 s09seed(vec2 v){
    vec3 a=fract(v.xyx*vec3(.1031,.11369,.13787));
    a+=dot(a,a.yzx+19.19);
    return fract((a.xxy+a.yzz)*a.zyx);
}

float s09segment(vec2 q,vec2 a,vec2 b){
    vec2 e=b-a;
    return length(q-a-e*sat(dot(q-a,e)/dot(e,e)));
}

// Thin wire shapes with an occasional split or open end.
float s09glyph(vec2 q,float k){
    vec2 a=abs(q);
    if(k<.30){
        float d=abs(length(vec2(q.x,max(0.,a.y-.14)))-.275);
        if(k<.105) d=min(d,s09segment(q,vec2(.07,-.21),vec2(.33,-.48)));
        else if(k<.19) d=max(d,min(q.x,.16-a.y));
        return d;
    }
    if(k<.48){
        float d=abs(length(vec2(q.x*.81,a.y-.206))-.207);
        return k<.39 ? max(d,min(-q.x,q.y-.055)) : d;
    }
    if(k<.68){
        float d=s09segment(vec2(a.x,q.y),vec2(0.,.40),vec2(.30,-.40));
        return min(d,length(vec2(max(a.x-.195,0.),q.y+.123)));
    }
    if(k<.83){
        float d=s09segment(a,vec2(0.),vec2(.284,.39));
        if(k<.735) d=min(d,length(vec2(q.x,max(0.,a.y-.44))));
        return d;
    }
    float d=s09segment(q,vec2(-.226,-.40),vec2(-.226,.40));
    d=min(d,s09segment(q,vec2(-.226,.40),vec2(.245,.40)));
    d=min(d,s09segment(q,vec2(-.226,.03),vec2(.192,.03)));
    return k<.92 ? d : min(d,s09segment(q,vec2(-.226,-.4),vec2(.26,-.4)));
}

vec3 s09rain(vec2 p,float layer,float spacing,float speed,float softness,float front){
    float col=p.x/spacing+layer*7.13;
    float id=floor(col);
    vec3 key=s09seed(vec2(id,layer*13.7));
    vec3 opt=s09seed(vec2(id-8.5,layer*4.17));
    float h=spacing*(.44+.56*opt.x);
    float dx=(fract(col)-.5+.118*(key.z-.5))*spacing;
    float pitch=(.37+.18*key.y)*(1.+.085*layer);
    float group=hash(vec2(floor(id*.196),layer+6.));
    float onset=smoothstep(.025+.12*mid,.46+.12*mid,low);
    float hit=onset*smoothstep(.23,.82,key.x);
    float advance=t*speed*(.57+.84*key.x);
    advance+=mid*speed*(.022+.074*group)+hit*(.038+.082*front);
    float stream=(-p.y-advance)/pitch+key.z*9.;
    vec3 drop=s09seed(vec2(id+13.2*layer,floor(stream)));
    float back=(.875-fract(stream))*pitch;
    float len=pitch*(.28+.435*drop.x+.123*hit*(.48+.52*front));
    float size=px/h;
    float focus=softness+.42*opt.y;
    float x=dx/h;
    float spec=high*band(.44+.54*group)*smoothstep(.30,.75,opt.z);
    float crest=hit*(.24+.76*front);
    float strength=(.26+1.2*drop.y)*(.19+.92*opt.z)*(1.+.28*crest);
    float u=back/len;
    float fade=smoothstep(-.017,.073,back)*(1.-smoothstep(.02,1.,u));
    float radius=.14+.095*focus;
    float core=bell(x/(radius*sqrt(espessura)));
    float prism=(.135+.2*focus);
    vec3 tint=mix(vec3(.49,.115,.20),vec3(.258,.25,.605),smoothstep(.19,.47,drop.z));
    tint=mix(tint,vec3(.153,.526,.68),smoothstep(.48,.8,drop.z));
    tint=elementColor(id+101.*floor(stream)+991.*layer,tint);
    float split=sin(14.*u+key.x*TAU);
    vec3 halo=vec3(bell((x+split*.125)/prism),bell((x-.074)/prism),bell(x/prism));
    float grain=hash(floor(vec2(dx*670.,back*460.))+id);
    vec3 light=tint*(core*.58+halo*.72+.17*bell(x/.45));
    light*=fade*(.77+.36*grain);
    // Narrow reflective edges continue behind each head.
    float edge=bell((abs(x)-.236)/(.032*espessura+.22*size+.064*focus));
    light+=fade*edge*vec3(.09,.109,.136)*(.74+.5*split);
    light+=spec*fade*core*mix(vec3(.04,1.,.92),vec3(1.,.09,.53),step(.5,key.z))*2.7;
    if(back>-.59*h && back<min(len,.145) && softness<.92){
        float z=back/h;
        float n=max(0.,floor(z+.5));
        float k=hash(vec2(id+layer*23.16,floor(stream)+n*2.59));
        float d=s09glyph(vec2(x,z-n),k);
        float width=.04*espessura+.045*focus+.21*size;
        float trace=bell(d/width)*min(1.,.081*espessura/width);
        float echo=smoothstep(-.59,-.41,z)*exp2(-n*1.07)*(1.-smoothstep(.057,.145,back));
        vec3 wire=mix(vec3(.92,.62,.75),vec3(.69,.92,1.),key.z);
        if(n==1.)wire=mix(wire,vec3(.6,.94,.27),.74);
        light+=wire*echo*(.624*trace+.16*bell(d/.18))*(1.+crest*.3);
    }
    return light*strength;
}

vec3 scene09(vec2 p){
    float front=bell((p.y+.96-3.35*low)/.44);
    // Diffuse depth, fine middle strands, then two near focal planes.
    vec3 c=vec3(.008,.011,.017);
    c+=.68*s09rain(p,1.,.047,.205,1.31,front);
    c+=.65*s09rain(p,2.,.0182,.368,.74,front);
    c+=.66*s09rain(p,3.,.0231,.512,.29,front);
    c+=.77*s09rain(p,4.,.0337,.735,.19,front);
    c+=.72*s09rain(p,5.,.0528,.91,.52,front);
    return 1.-exp(-max(vec3(0.),c-.012)*vec3(2.855,2.57,2.16));
}

// ── 11 · Low Tide ──
// Elevation of a sheet of fibres, with its two world-space partials.
vec3 s11Wave(vec2 v, vec4 phase, float bow, float swell) {
  vec4 a = vec4(2.5,-3.1,5.2,-6.6);
  vec4 b = vec4(8.1,12.7,4.3,16.4);
  vec4 theta = a*v.x + b*v.y + phase;
  vec4 amp = vec4(.056,.037,.025,.013);
  vec4 slope = amp*cos(theta);
  float crown = bow*exp(-.86*v.x*v.x);
  vec2 axis=vec2(-3.45,10.7);
  vec2 r=v-vec2(-.70,1.);
  float phase2=dot(axis,r)+3.14+.65*sin(1.365*t-1.24);
  float wave=swell*exp(-dot(r*r,vec2(2.35,4.2)));
  float value=wave*sin(phase2);
  vec2 gradient=axis*wave*cos(phase2)-vec2(4.7,8.4)*r*value;
  return vec3(dot(amp,sin(theta))+crown,dot(slope,a)-1.72*v.x*crown,dot(slope,b))+vec3(value,gradient);
}
vec3 scene11(vec2 p) {
  float lateral = smoothstep(-1.9,1.9,p.x);
  vec3 sky = mix(vec3(.009,.100,.099),vec3(.078,.004,.037),lateral);
  float d = .585-p.y;
  if(d<.102)return sky;
  float u = t*1.365;
  vec4 phase=vec4(u-2.2,-u+3.0,u+1.1,-2.*u+1.);
  float bow=.035+.101*pulse(u-2.95);
  float swell=.093*sq(pulse(u-.87));
  float relief=1.+.12*low;
  float pitch=.069;
  float depth=1./d;
  float focus = smoothstep(.53,1.15,d);
  float blur=.00155+.015*focus+.013*(1.-smoothstep(.19,.460,d));
  float radius=sqrt(sq(.00185*espessura)+sq(.43*px)+sq(blur));
  vec3 light=vec3(0.);
  float aura=0.;
  // Perspective projection of short tangent segments. Window the segment
  // endpoints to integrate the lens footprint over each strand.
  float dz=.48*depth/25.;
  float start=.76-bow*exp(-.86*sq(p.x*depth));
  for(int i=0;i<25;i++) {
    float z=depth*start+(float(i)+.5)*dz;
    float x=p.x*z;
    vec3 h=s11Wave(vec2(x,z),phase,bow,swell)*relief;
    float f=d*z-1.+h.x;
    if(abs(f)>.110+2.*dz)continue;
    float dx=(fract(x/pitch)-.5)*pitch;
    vec2 delta=vec2(dx,f-h.y*dx);
    vec2 speed=vec2(p.x,d+h.z);
    float len=max(.045,length(speed));
    vec2 dir=speed/len;
    float dist=abs(dot(delta,vec2(dir.y,-dir.x)))/z;
    float along=dot(delta,dir)/z;
    float span=.5*dz*len/z;
    float edge = radius+.0008;
    float mask=smoothstep(-edge,edge,span-along)-smoothstep(-edge,edge,-span-along);
    mask*=1.-smoothstep(.055+2.*dz,.110+2.*dz,abs(f));
    float facing=abs(d+h.z+p.x*h.y);
    float crest=bell(facing/.22);
    float sparkle=.63+1.45*crest+.75*sat(.4+5.*h.x);
    float power=mask*sparkle*(.4+.6*clamp(1.2/len,.35,2.2));
    power*=1.+focus*(.23+.8*exp(-x*x));
    power*=.91+.22*pulse(29.3*(x-dx)+3.5*z-u);
    float beam = exp(-sq(dist/radius))*.00265*espessura/radius;
    float glow = bell(dist/(.008+1.24*radius))*(1.-smoothstep(.034,.076,dist));
    light+=elementColor(floor(x/pitch),vec3(.124,.61,.425))*(power*(beam+.10*glow)*(.64+mid*.4));
    aura+=power*glow*(1.+1.4*crest*focus);
    aura+=2.9*mask*glow*focus*crest*exp(-5.8*sq(x+.55))*swell/.093;
  }
  float fog=smoothstep(.146,.52,d)*exp(-.70*max(d-.73,0.));
  vec3 floorColor = mix(vec3(.033,.099,.159),vec3(.109,.049,.135),lateral);
  vec3 bg=mix(sky,floorColor,smoothstep(.108,.368,d));
  bg+=vec3(.016,.019,.022)*smoothstep(.40,.97,d);
  vec3 rgb=light*fog + vec3(.0,.045,.036)*aura*fog;
  return bg + 1.-exp(-rgb) + (hash(gl_FragCoord.xy)-.5)*.012;
}

// ── 12 · Color Falls ──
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
  float base=.772+.023*sin(clock*.83);
  float slope=1.+.048*low;
  float guess=(x-axis)/(1.+slope*s12flare(y,base,.14));
  float hinge=base+.038*sin(8.1*guess+.6*clock+2.6)+.019*sin(12.7*guess-.36*clock+1.);
  float radius=.115+.023*sin(5.6*guess-.5*clock+3.4);
  float flare=slope*s12flare(y,hinge,radius);
  float u=(x-axis-.011*y*sin(guess*9.+clock*.5))/(1.+flare);
  float fibre=66.*u+.33*sin(u*33.+.31*clock)+.19*sin(u*72.+.4);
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
  float shimmer=band(.37);
  for(int j=-3;j<=3;j++) {
    float id=floor(fibre+.5)+float(j);
    float r=hash(vec2(id,81.2)), a=hash(vec2(27.4,id)), b=hash(vec2(id,-4.2));
    float d=abs(fibre-id-.77*(r-.5));
    float width=(.059+.088*b*b)*espessura;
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
    power*=1.+.18*smoothstep(.5,.91,y)+(.28*mid+.31*shimmer)*r+.18*high*flash;
    float warm=.60*sin(id*.47-1.3)+.33*sin(id*.82+1.)+.43*sin(id*.178+2.7);
    float red=smoothstep(.13,.5,warm+1.68*(r-.54));
    vec3 tint=mix(vec3(.25,.51,1.),vec3(.045,1.14,1.),a);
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

// ── 13 · Serpents ──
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
  vec3 len=vec3(25.,28.,26.)+1.7*exp(-since*.25);
  ivec2 cell=clamp(ivec2(round(grid)),ivec2(0),ivec2(18,10));
  int k=s13Visit[cell.y*19+cell.x];
  vec3 nearD=vec3(20.),age=vec3(30.);
  if(k>=0){
    vec2 v=vec2(cell);
    vec2 prev=s13Point(k+197);
    s13Edge(grid,prev,v-prev,float(k-1),phase,len,nearD,age);
    s13Edge(grid,v,s13Point(k+1)-v,float(k),phase,len,nearD,age);
  }
  vec3 result=vec3(.001,.009,.014);
  float audio=.13*low+.09*mid+.085*band(.36);
  for(int i=0;i<3;i++){
    vec3 ink=elementColor(float(i),i==1?vec3(.119,.389,.97):vec3(.288,.99,.083),i==1);
    vec3 core=dynamicColors()?mix(ink,vec3(1.),.35):(i==1?vec3(.64,.94,1.):vec3(.8,1.,.49));
    float h=phase[i], f=age[i]/len[i], dist=sqrt(nearD[i]);
    float hot=pow(max(0.,1.-f),1.01);
    float w=espessura*(.012+.044*hot)*(1.+.12*low);
    float fiber=sat(.5+(w-dist)/aa)*min(1.,2.*w/aa);
    float beam=bell(dist/(w*1.95+.035));
    vec2 head=s13Pose(h);
    vec2 delta=grid-head;
    float dh=dot(delta,delta);
    float burst=exp(-since[i]*1.25);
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

// ── 14 · Satin ──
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
  float phase=1.17*t-1.12+2.*smoothstep(0.,1.72,t)+.65*smoothstep(3.66,5.89,t);
  float cy=1.4*p.y+phase;
  float sweep=p.x-.33*p.y-.55*sin(cy);
  float echo=s14Echo(iStrikes[0],sweep)+s14Echo(iStrikes[1],sweep);
  vec4 hit=iStrikes[0];
  float kick=audioAmount*hit.y*exp(-9.*hit.x)*(1.-step(.5,hit.w));
  float wash=pulse(2.1*sweep+.38*t);
  vec3 velvet=mix(vec3(.12,.034,.24),vec3(.018,.13,.24),wash);
  vec3 col=vec3(.006,.005,.018)+velvet*(.12+.19*mid+.22*low+.56*echo)*bell(.6*p.y);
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
    float halfW=.107*(1.+.14*sin(2.12*i)+.32*low+.24*kick)*espessura;
    if(abs(d)>halfW+.012) continue;
    float twist=1.57-.93*(cos(bend+.39)+.66)+(.91+.28*c)*sin(2.76*i+.73*bend+.53)+.11*sin(1.2*i+.4*t);
    twist+=(.11+.46*mid)*sin(1.72*bend+2.24*i-.58*t);
    float w=halfW*abs(cos(twist))+.006;
    float edge=abs(d)-w;
    if(edge>.009) continue;
    float v=clamp(d/w,-1.,1.);
    float azimuth=twist-.42*v;
    vec3 normal=vec3(vec2(-1.,slope)*invLen*sin(azimuth),cos(azimuth));
    float u=p.y+slope*invLen*v*halfW;
    vec3 dye=elementColor(i,s14Silk(normal,u,v,p,slope,twist,i));
    float sparkle=high*pulse(4.*u+2.7*i-2.*t);
    dye*=1.+.17*kick+.24*echo+.18*sparkle;
    float glint=(.56-.31*v+.88*sparkle+.48*echo)*bell(edge/.0045);
    float mask=1.-smoothstep(-.62*px,.62*px,edge);
    col=mix(col,dye+vec3(1.,.92,.97)*glint,mask);
  }
  return col;
}

// ── 15 · Light Arcs ──
// Two pens run round opposite sides of a standing wave on a tilted ring.
// Project the wave and its virtual image in the floor through the same lens.
vec3 s15point(float a,float height){
  float z=1./(1.-.602*cos(a));
  return vec3(.974*sin(a),height*(1.+cos(5.*a-.72))-.273,1.)*z;
}

vec3 s15dye(float age){
  vec3 c=mix(vec3(.07,.79,1.),vec3(.12,.25,1.),smoothstep(.035,.215,age));
  c=mix(c,vec3(.72,.014,1.),smoothstep(.165,.46,age));
  c=mix(c,vec3(1.,.055,.28),smoothstep(.40,.79,age));
  c=mix(c,vec3(1.,.275,.015),smoothstep(.715,.96,age));
  c=mix(c,vec3(1.,.19,.15),smoothstep(1.235,1.55,age));
  return mix(c,vec3(1.,.055,.27),smoothstep(1.50,2.20,age));
}

float s15fade(float age){
  return 1.-smoothstep(1.97,2.54,age);
}

vec3 scene15(vec2 p){
  float framing=max(1.,1.365*iResolution.y/iResolution.x);
  p=p*framing-vec2(.011,-.003);
  float aa=px*framing;
  float head=.175+mod(t,2.50)*TAU*.20+.028*sin(2.51327*t);
  float headCycle=mod(floor(t/2.50),2.);
  float height=.244*(1.+.035*low);
  float gloss=1.32+.18*mid;
  float pen=espessura;
  vec3 veil=vec3(0.),mirror=vec3(0.),wire=vec3(0.),fog=vec3(0.);
  float floorMask=smoothstep(.035,.30,-p.y);
  const float stepA=TAU*.05;
  vec3 a=s15point(.144,height);
  for(int j=0;j<20;j++){
    float base=.144+stepA*float(j);
    vec3 b=s15point(base+stepA,height);
    vec2 chord=b.xy-a.xy;
    float l2=dot(chord,chord);
    float u=sat(dot(p-a.xy,chord)/l2);
    float d=length(p-a.xy-u*chord);
    float age=mod(head-base-.5*stepA,TAU*.5);
    age-=age>2.82 ? TAU*.5:0.;
    float hueId=mod(headCycle-floor((head-base-.5*stepA+.60)/(TAU*.5)),2.);
    vec3 haze=elementColor(hueId,s15dye(age),hueId>.5)*s15fade(age)*smoothstep(-.18,.18,age);
    vec3 source=s15point(base+.5*stepA,height);
    vec2 v=p-source.xy;
    float r=.30+.086*source.z;
    veil+=haze*(.465*sqrt(l2)*source.z/sq(1.+dot(v,v)/(r*r)));

    if(d<.31){
      // The chord seeds an orthogonal projection onto the continuous curve.
      float angle=base+u*stepA;
      for(int k=0;k<3;k++){
        vec3 q=s15point(angle,height);
        vec2 tangent=(vec2(.974*cos(angle),-5.*height*sin(5.*angle-.72))
                    -.602*sin(angle)*q.xy)*q.z;
        angle=clamp(angle+dot(p-q.xy,tangent)/max(.002,dot(tangent,tangent)),base,base+stepA);
      }
      float lag=mod(head-angle,TAU*.5);
      float id=mod(headCycle-floor((head-angle)/(TAU*.5))-step(2.82,lag),2.);
      if(lag>2.82){angle+=lag-TAU*.5;lag=0.;}
      vec3 q=s15point(angle,height);
      float dist=length(p-q.xy);
      float power=s15fade(lag);
      float depth=.32+.32*q.z;
      float radius=pen*(.0010+.00160*q.z)*(.32+.68*power);
      vec3 tint=elementColor(id,s15dye(lag),id>.5);
      float core=sat(.5+(radius-dist)/aa)*min(1.,2.*radius/aa);
      float focus=bell(dist/(radius*1.78+.0009));
      float light=.59*bell(dist/(.008+.006*q.z))+.32*bell(dist/(.035+.013*q.z));
      vec3 emissive=tint*light*depth+vec3(.84,.91,.89)*(.60*focus+.69*core)
                     +tint*(.54*core+.60*focus);
      wire=max(wire,emissive*power*(1.-smoothstep(.18,.245,dist)));
    }
    // The virtual image gets wider with separation from the floor.
    if(p.y<-.04){
      vec2 spread=p-vec2(source.x,-.273*source.z-.34);
      fog+=haze*(.077*source.z/sq(1.+dot(spread,spread)/.46));
      vec2 ma=vec2(a.x,-.546*a.z-a.y);
      vec2 mb=vec2(b.x,-.546*b.z-b.y);
      vec2 diff=mb-ma;
      float f=sat(dot(p-ma,diff)/dot(diff,diff));
      float angle=base+stepA*f;
      float dist=length(p-ma-f*diff);
      if(dist<.44){
        for(int k=0;k<2;k++){
          vec3 q=s15point(angle,height);
          q.y=-.546*q.z-q.y;
          vec2 tangent=(vec2(.974*cos(angle),5.*height*sin(5.*angle-.72))
                      -.602*sin(angle)*q.xy)*q.z;
          angle=clamp(angle+dot(p-q.xy,tangent)/max(.002,dot(tangent,tangent)),base,base+stepA);
        }
        float n=mod(head-angle,TAU*.5);
        float id=mod(headCycle-floor((head-angle)/(TAU*.5))-step(2.54,n),2.);
        float fade=1.;
        if(n>2.54){
          fade=smoothstep(2.54,3.06,n);
          angle+=n-TAU*.5;
          n=0.;
        }
        vec3 q=s15point(angle,height);
        float gap=q.y+.273*q.z;
        q.y=-.546*q.z-q.y;
        vec3 tint=elementColor(id,s15dye(n),id>.5);
        float blur=.006+.43*gap+.32*abs(p.y-q.y);
        vec2 v=p-q.xy;
        float d=length(v*vec2(1.13,.86));
        float intensity=bell(d/blur)*(.106/(.057+blur))*(.28+.43*q.z);
        vec3 light=(tint+vec3(.28)*bell(gap/.034))*s15fade(n)*fade;
        mirror=max(mirror,light*intensity*(1.-smoothstep(.28,.42,dist)));
      }
      if(j%4==2){
        vec2 v=p-a.xy;
        float streak=bell(v.y/(.013+.12*abs(v.x)))*bell(v.x/.28);
        float n=mod(head-base,TAU*.5);
        float reflectedId=mod(headCycle-floor((head-base)/(TAU*.5)),2.);
        mirror+=elementColor(reflectedId,s15dye(n),reflectedId>.5)*s15fade(n)*smoothstep(0.,.1,n)
              *(.46+.33*a.z)*(.18*streak+.58*bell(length(v)/.015));
      }
    }
    a=b;
  }
  for(int i=0;i<2;i++){
    vec3 tip=s15point(head+float(i)*TAU*.5,height);
    float delta=length(p-tip.xy);
    float tipId=mod(headCycle+float(i),2.);
    vec3 blue=elementColor(tipId,vec3(.19,.78,1.),tipId>.5);
    wire+=blue*(.46+.12*high)*(bell(delta/.017)+.46*bell(delta/.060));
    vec2 v=p-vec2(tip.x,-.546*tip.z-tip.y);
    mirror+=blue*.25*bell(length(v*vec2(1.4,1.))/(.045+.28*abs(tip.y+.273*tip.z)));
  }
  float shine=smoothstep(.095,.363,-p.y);
  vec3 base=vec3(.053,.006,.019)+vec3(.089,.015,.026)*shine;
  base+=fog*shine*(1.+.12*mid);
  vec3 air=veil*(.62-.19*floorMask);
  vec3 radiance=base+air+mirror*(floorMask*gloss)+wire;
  return pow(1.-exp(-1.38*radiance),vec3(1.17,1.11,1.03));
}

// ── 16 · Blue Glass ──
// Each cue drives the same twelve lamps. Coordinates and tube heights in
// hundredths of the frame. Negative drive selects a violet discharge.
vec3 scene16(vec2 p) {
    float tm=mod(t,9.478);
    vec4 a[12];
    float v=1.;
    if (tm<1.17) {
        v=1.-smoothstep(.42,.51,tm);
        a=vec4[12](vec4(49,6,14,1),vec4(52,-2,7,-1.48),vec4(23,20,10,-1.04),vec4(12,0,8,0),
                   vec4(0,44,10,.45),vec4(25,43,10,-.65),vec4(49,66,14,-1.05),vec4(85,66,14,.98),
                   vec4(47,94,15,.74),vec4(51,99,14,-1.18),vec4(65,80,5,.18),vec4(89,24,1,.18));
    } else if (tm<2.33) {
        float b=smoothstep(1.29,1.52,tm), f=smoothstep(1.58,1.76,tm);
        v=smoothstep(1.17,1.24,tm)*(1.-.63*smoothstep(2.,2.24,tm));
        a=vec4[12](vec4(18,21,11,1.+b),vec4(29,20,12,.97),vec4(33,34,8,1.),vec4(36,41,32,1.85*f),
                   vec4(55,19,12,1.36),vec4(45,0,9,.59),vec4(12,34,8,-b),vec4(12,92,13,.53),
                   vec4(43,78,11,.94),vec4(43,95,12,1.12),vec4(58,94,13,-1.-f),vec4(64,80,12,.97));
    } else if (tm<3.12) {
        float b=smoothstep(2.47,2.62,tm),f=smoothstep(2.69,2.83,tm);
        a=vec4[12](vec4(23,19,10,.88),vec4(29,27,14,1.18),vec4(31,32,6,-1.33),vec4(15,31,9,-.7),
                   vec4(55,23,13,.81),vec4(62,30,5,1.71*f),vec4(79,30,7,-.86*b),vec4(21,3,9,.49*f),
                   vec4(4,94,13,.64),vec4(41,83,14,-1.49),vec4(51,92,14,1.11),vec4(58,79,8,1.14));
    } else if (tm<3.84) {
        float b=smoothstep(3.2,3.37,tm), f=1.-smoothstep(3.48,3.72,tm);
        a=vec4[12](vec4(23,20,10,.98),vec4(30,21,10,1.04),vec4(17,34,8,1.88*f),vec4(30,34,7,-2.31*f),
                   vec4(44,-3,8,2.*b),vec4(58,20,10,-2.04*b),vec4(57,28,5,-1.22),vec4(53,30,1,.59),
                   vec4(2,92,14,-1.53*b),vec4(41,80,10,-2.38*f),vec4(45,93,14,1.2),vec4(59,80,10,2.15*f));
    } else if (tm<4.97) {
        float b=smoothstep(4.,4.19,tm)*(1.-smoothstep(4.33,4.42,tm));
        a=vec4[12](vec4(48,7,13,-1.83),vec4(54,7,14,1.27),vec4(34,27,5,-1.25*b),vec4(44,34,8,1.02),
                   vec4(23,38,2,-1.66),vec4(85,41,35,-1.08*b),vec4(0,61,23,.46*b),vec4(23,79,10,1.),
                   vec4(34,88,7,-1.33*b),vec4(51,89,13,.62),vec4(51,74,2,-1.91*b),vec4(37,74,2,1.69*b));
    } else if (tm<5.79) {
        float b=1.-smoothstep(5.13,5.36,tm);
        a=vec4[12](vec4(50,6,15,1.28),vec4(23,33,8,-1.62),vec4(18,44,10,-1.19*b),vec4(34,20,12,-1.89*b),
                   vec4(44,34,8,-1.39),vec4(51,34,8,1.11),vec4(85,41,35,2.16*b),vec4(0,61,23,1.45*b),
                   vec4(15,79,12,1.03),vec4(22,79,12,-1.23),vec4(58,66,14,-1.42),vec4(51,80,10,-1.99));
    } else if (tm<6.81) {
        float b=smoothstep(6.,6.22,tm),f=smoothstep(6.3,6.49,tm);
        v=1.-.76*smoothstep(6.03,6.24,tm)+.65*f;
        a=vec4[12](vec4(21,34,8,-1.32),vec4(44,34,8,1.-b),vec4(23,22,12,.98*b),vec4(53,6,14,.74),
                   vec4(23,45,12,-2.04*f),vec4(62,28,8,.91),vec4(89,16,6,.96),vec4(23,80,12,1.-b),
                   vec4(52,79,10,-1.52-b),vec4(43,97,10,.89),vec4(55,3,3,.98),vec4(92,75,15,.86));
    } else if (tm<7.52) {
        float b=smoothstep(7.18,7.47,tm);
        a=vec4[12](vec4(23,20,10,-1.12),vec4(23,43,10,1.-b),vec4(48,6,12,1.02),vec4(51,41,35,-1.36+b),
                   vec4(23,63,24,-1.16+b),vec4(42,80,11,1.02*b),vec4(56,90,10,-1.49*b),vec4(58,66,14,1.-b),
                   vec4(85,66,14,1.02*b),vec4(0,43,9,.64*b),vec4(96,19,7,.41),vec4(48,99,8,-1.26));
        v=1.-.72*smoothstep(6.84,6.99,tm)+.66*b;
    } else if (tm<8.27) {
        float b=smoothstep(7.74,7.98,tm);
        v=1.-smoothstep(8.04,8.26,tm);
        a=vec4[12](vec4(23,20,10,.88),vec4(23,61,25,.84),vec4(49,0,10,1.12),vec4(49,41,35,1.05),
                   vec4(85,66,14,-1.94+b),vec4(90,66,14,.96),vec4(48,74,2,1.16),vec4(23,38,1,.81),
                   vec4(0,44,11,-1.44),vec4(51,96,10,1.1),vec4(92,24,1,1.36),vec4(43,78,10,.91*b));
    } else {
        float b=smoothstep(8.79,8.88,tm)*(1.-smoothstep(8.96,9.13,tm));
        float f=smoothstep(8.99,9.21,tm);
        a=vec4[12](vec4(23,19,3,.22),vec4(23,34,8,.54*f),vec4(51,0,9,.24),vec4(51,41,35,2.02*b),
                   vec4(23,61,24,-1.97*b),vec4(41,102,7,.65),vec4(51,88,10,.78*f),vec4(42,79,10,b),
                   vec4(0,67,14,.63*b),vec4(85,23,9,-1.03*b),vec4(23,0,9,.82*b),vec4(10,0,9,.68*f));
    }
    if (v<.002) return vec3(0.);
    float aspect=iResolution.x/iResolution.y;
    vec2 uv=vec2(.5)+p*vec2(.5/clamp(aspect,1.,1.78),-.5);
    float flute=p.x*12.8;
    float n=2.*(fract(flute+.5)-.5), n2=n*n;
    float aa=12.8*px;
    float lens=1.-smoothstep(.21,.52,aa);
    float seam=coverage(flute+.5,.063,aa);
    float jitter=hash(vec2(floor(flute+.5),16.));
    float rim= n2*n2*n;
    float rib=mix(.73,1.-.38*seam-.40*n2,lens)*(.91+.15*jitter);
    float bend=lens*(.009*n+.067*rim+.086*rim*n2*n2*n2);
    float gleam=lens*n2;
    float fft=band(.48),air=band(.86);
    vec3 light=vec3(0.);
    for (int i=0;i<12;i++) {
        vec4 s=a[i];
        if(abs(s.w)<.01) continue;
        vec2 d=uv-s.xy*.01;
        if(abs(d.x)>.26 || abs(d.y)>.33) continue;
        float id=float(i);
        d.x+=.004*sin(tm*3.+id*2.2);
        float h=s.z*.005;
        float bar=1.-smoothstep(.011,.033,h);
        float dx=d.x+bend;
        float dy=abs(d.y)-h;
        float w=mix(.040,.021,bar);
        float u=dx/w;
        float c=exp2(-1.18*u*u);
        float halo=exp2(-.62*u*u-1.85*sq(max(dy,0.)/.073));
        float core=c*(1.-smoothstep(-.008,.012,dy));
        float tube=core*.62+halo*(.45-.23*bar);
        float tail=exp2(-1.72*sq(dx/.084)-2.4*sq(max(dy,0.)/.081));
        tube+=.32*gleam*tail;
        tube+=.098*exp2(-sq(d.x/.073)-sq(max(dy,0.)/.083));
        float ghost=exp2(-sq((d.x+.37*bend)/.082)-sq(dy/.007));
        tube+=.17*ghost*step(.47,hash(vec2(id,floor(tm*6.))));
        float tick=fract(tm*5.8+id*.381);
        float power=abs(s.w)*v*(.90+.12*exp2(-4.*tick))*(1.+.12*low+.13*mid+.09*high+.13*mix(fft,air,fract(id*.38)));
        vec3 hue=s.w<0.?vec3(.37,.036,1.):vec3(.014,.235,1.);
        if (h>.09 && s.w<0.) hue=mix(vec3(.046,.13,1.),hue,smoothstep(-.65,1.,d.y/h));
        float white=smoothstep(1.27,2.02,power);
        hue=mix(hue,s.w<0.?vec3(.76,.67,1.):vec3(.67,.79,1.),white);
        float lum=tube*power;
        vec3 tint=mix(vec3(.018,.026,1.),hue,smoothstep(.03,.93,lum));
        light+=elementColor(id,tint)*lum;
    }
    light=max(vec3(0.),light-.021);
    return (rib+.12*seam*smoothstep(.65,2.,light.b))*(1.-exp2(-2.24*light));
}

// ── 17 · Ink Burst ──
// A five-colour relief print. Each pull of the ink travels from the
// rounded nose to the broad heel. Distances use a 448 x 252 paper grid.
float s17Noise(vec2 p){
    vec2 a=floor(p), b=fract(p);
    b=b*b*(3.-2.*b);
    return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),
               mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
}
vec3 scene17(vec2 p){
    float aspect=iResolution.x/iResolution.y;
    vec2 q=aspect>=1.?p*vec2(224./aspect,126.):vec2(-p.y,p.x)*vec2(224.,126./aspect);
    q-=vec2(1.45,-.45);
    float r=length(q), aa=px*(aspect>=1.?max(126.,224./aspect):max(224.,126./aspect));
    vec3 paper=vec3(.996);
    if(r<55.) return paper;

    float theta=atan(q.y,q.x)*16./TAU;
    float sector=floor(theta*2.+.5);
    float k=mod(sector,16.);
    float family=mod(k,4.);
    float cycle=fract(max(0.,t-1.568)*1.875);
    // Mint marks are a separate pass between the colour separations.
    bool top=q.y>0.;
    bool right=q.x>0.;
    float deg=atan(abs(q.y),abs(q.x))*360./TAU;
    float dotAngle=top?(right?27.2:(deg>38.?53.75:24.8)):(right?29.75:19.65);
    float dotStart=top?(right?159.:(deg>38.?123.:173.)):(right?139.:161.);
    float dotEnd=top?(right?190.:(deg>38.?154.:246.)):(right?162.:184.);
    float dTheta=(deg-dotAngle)*TAU/360.;
    float across=r*sin(dTheta);
    if(abs(across)<3.8){
        float slide=fract(cycle+.34);
        float travel=100.*(slide-.34)+3.*high;
        float stepSize=9.25;
        float index=floor((r-dotStart-travel)/stepSize+.5);
        float station=dotStart+travel+index*stepSize;
        float size=(2.25+.42*(hash(vec2(index,dotAngle))-.5))*sqrt(espessura);
        size*=smoothstep(dotStart-35.,dotStart-14.,station);
        size*=1.-smoothstep(dotEnd-1.,dotEnd+10.,station);
        if(size>.03 && index>=0. && abs(across)<size+aa*.6){
            float dist=length(vec2(r-station,across+.26*sin(station)))-size;
            dist+=.58*(s17Noise(q*1.3)-.5);
            return mix(paper,vec3(.68,.862,.824),sat(.5-dist/aa));
        }
    }

    float a=sector*TAU/32.;
    float onset=0., extent=0., radius=0., accent=0.;
    vec3 ink;
    // Stagger the new impressions so each earlier colour exits over
    // the edge of the paper before the next one reaches full width.
    if(family==0.){
        float phase=fract(cycle+.802);
        float base=k==0.?112.:(k==8.?87.:101.);
        onset=base+13.*smoothstep(.0,.53,phase)+25.*smoothstep(.46,.74,phase)
                  +89.*smoothstep(.78,1.,phase);
        extent=3.+85.*smoothstep(0.,.62,phase)+50.*smoothstep(.62,1.,phase);
        radius=1.25+7.65*smoothstep(.0,.64,phase);
        accent=low;
        ink=vec3(.701,.016,.141);
    }else if(family==1.){
        float phase=fract(cycle+.438);
        float base=k==1.?(right?166.:121.):(k==5.?111.:(k==9.?79.:124.));
        onset=base+30.*smoothstep(.0,.48,phase)+90.*smoothstep(.49,1.,phase);
        extent=2.+84.*smoothstep(0.,.49,phase)+28.*smoothstep(.5,1.,phase);
        radius=1.1+7.6*smoothstep(.0,.46,phase);
        accent=mid;
        ink=vec3(.033,.166,.228);
    }else if(family==2.){
        float phase=fract(cycle+.137);
        bool vertical=k==6.||k==10.;
        float base=vertical?(k==6.?76.:80.):130.;
        float offset=top?(k==2.?-2.:(k==6.?-2.:(k==10.?.25:1.55))):
                         (k==2.?.74:(k==6.?-3.8:(k==10.?3.7:-.7)));
        a+=offset*TAU/360.;
        onset=base+(vertical?36.:47.)*smoothstep(.0,.74,phase)
                  +75.*smoothstep(.67,1.,phase);
        extent=(vertical?2.:8.)+(vertical?84.:92.)*smoothstep(.0,.595,phase);
        radius=1.+7.89*smoothstep(.0,.52,phase);
        accent=high;
        ink=vec3(.972,.744,.282);
    }else{
        float phase=fract(cycle+.305);
        float base=k==3.?122.:(k==7.?60.:(k==11.?103.:118.));
        if(!top) base+=k==7.?18.:k==3.?10.:4.;
        if(top && k==11.) return paper;
        a+=(top?(k==3.?.45:k==7.?1.26:1.89):(k==3.?1.84:-.58))*TAU/360.;
        onset=base+47.*smoothstep(.0,.75,phase)+82.*smoothstep(.62,1.,phase);
        extent=1.+103.*smoothstep(.0,.648,phase);
        radius=.85+7.85*smoothstep(.0,.642,phase);
        accent=mid;
        ink=vec3(.928,.477,.032);
    }
    float seed=hash(vec2(sector,7.81));
    onset+=3.*(seed-.5);
    float reach=min(9.*accent+3.*band(seed),onset*.085);
    onset-=reach;
    extent+=reach;
    radius*=sqrt(espessura)*(1.+.12*accent);
    if(r<onset-3.||r>onset+extent+4.)return paper;
    vec2 uv=rot(-a)*q;
    float nose=min(.22*extent,max(.64,.157*radius));
    float heel=min(.42*extent,radius);
    float span=max(.01,extent-nose-heel);
    float u=sat((uv.x-onset-nose)/span);
    float w=mix(nose,heel,u);
    uv.y+=w*(.095*sin(5.*u+19.*seed)+.046*sin(13.*u+8.*seed));
    float d=length(vec2(uv.x-onset-nose-span*u,uv.y))-w;
    if(d>aa+1.1)return paper;
    // Fibres deform the ink edge. Tiny missing flecks run with the
    // direction of printing and stay attached to the impression.
    vec2 fibre=vec2(uv.x-onset,uv.y)+seed*100.;
    d+=.83*(s17Noise(fibre*.38)-.5)+.47*(s17Noise(fibre*1.43)-.5);
    float coat=sat(.5-d/aa);
    vec2 tooth=rot(.52)*fibre*vec2(.81,1.56);
    float pores=s17Noise(tooth);
    float falloff=sat(1.6-aa);
    float holes=smoothstep(.807,.988,pores)*falloff;
    ink=elementColor(mod(sector,32.),ink,mod(sector,8.)==0.);
    ink+=.049*(s17Noise(fibre*.57)-.5)+.042*(pores-.5);
    return mix(paper,ink,coat*(1.-holes));
}

// ── 18 · Ring Runway ──
// Suspended hoops. Work in projected units on a 480 x 270 gate, with
// the optical axis 99 units below centre. Each fitting has a fixed depth.
float s18Gate(float time,float start,float end,float fade){
    return smoothstep(start-fade,start+fade,time)*(1.-smoothstep(end-fade,end+fade,time));
}
float s18Ellipse(vec2 q,vec2 r){
    vec2 uv=q/r;
    return (dot(uv,uv)-1.)*.5*inversesqrt(max(.0001,dot(uv/r,uv/r)));
}
vec3 s18Hoop(vec2 q,vec4 lens,float phase,float aa,float row,float id){
    vec2 d=q-lens.xy;
    if(abs(d.x)>lens.z*1.28+aa || abs(d.y)>lens.w*2.6+aa) return vec3(0.);
    float age=mod(phase+.32,1.201)-.32;
    float lit=s18Gate(age,-.237,.488,.056);
    if(lit<.002) return vec3(0.);
    float cue=mod(floor((phase+.32)/1.201),3.);
    vec3 white=cue<.5?vec3(1.,1.,.87):(cue<1.5?vec3(.99,.99,1.):vec3(1.,.875,.87));
    vec3 tint=cue<.5?vec3(1.,.90,.215):(cue<1.5?vec3(.94,.96,1.):vec3(1.,.22,.235));
    float collapse=smoothstep(.31,.565,age);
    float approach=1.-smoothstep(-.26,-.13,age);
    float size=(1.-.94*collapse)*(1.+.075*approach);
    d.y-=.32*lens.w*(collapse-approach);
    d.y-=d.x*(.087*sq(lens.z/33.)+.007*row);
    float thick=lens.z*.057*(1.-.13*collapse)*espessura;
    vec2 r=lens.zw*size;
    // Front and back rims of a short, open cylindrical lamp. The visible
    // side wall is taller as the iris closes on the trailing edge.
    float wall=thick*.80;
    float outside=s18Ellipse(vec2(d.x,max(abs(d.y)-wall,0.)),r);
    vec2 aperture=max(vec2(.073),r-vec2(thick*1.81,thick*.39));
    float inside=s18Ellipse(vec2(d.x,abs(d.y)+wall),aperture);
    float dist=max(max(outside,-inside),max(abs(d.x)-r.x,abs(d.y)-r.y-wall));
    float blur=.44*aa+.0025*lens.z+thick*(approach+.58*collapse);
    float edge=(1.-smoothstep(-blur,blur,dist))*min(1.,2.32*thick/aa);
    float halo=(.055+.14*mid+.18*approach)*bell(dist/(thick*1.45+.26*aa));
    tint=elementColor(id,tint);
    if(dynamicColors())white=mix(tint,vec3(1.),.3);
    vec3 emitter=mix(white,tint,sat((.62-d.y/(lens.w*1.25))*(collapse*2.1+approach)));
    return lit*(1.-.56*smoothstep(.44,.53,age))*(edge*emitter+halo*tint);
}
float s18Bar(vec2 q,vec2 centre,vec2 scale,vec2 axis,float aa){
    vec2 d=q-centre;
    if(max(abs(d.x),abs(d.y))>scale.x+5.*scale.y+aa) return 0.;
    vec2 rect=abs(vec2(dot(axis,d),dot(vec2(-axis.y,axis.x),d)))-scale*vec2(1.,espessura);
    float dist=max(rect.x,rect.y);
    return (sat(.5-dist/aa)+.15*bell(dist/(scale.y+.3*aa)))*min(1.,2.*scale.y*espessura/aa);
}
vec3 scene18(vec2 p){
    float gate=135.*max(1.,1.54*iResolution.y/iResolution.x);
    float aa=px*gate;
    vec2 q=vec2(abs(p.x)*gate,(p.y+.733333)*gate);
    float phase=mod(t-.64,2.402)+.64;
    vec3 col=vec3(0.);
    // Two staggered combs share the same optical stop. Only six adjacent
    // pairs of mirrors can catch the light at a time.
    float radius=length(q);
    if(phase>.72 && phase<2.59 && q.x>4.){
        float run=(phase-.785)/.084;
        float base=floor(run)-6.;
        float intensity=0.;
        vec3 rays=vec3(0.);
        float width=(.275+.37*(1.-smoothstep(9.,99.,radius)))*espessura;
        float spread=.52*aa+.085;
        for(int k=0;k<8;k++){
            float j=base+float(k);
            if(j<0. || j>15.) continue;
            float on=s18Gate(run-j,.0,5.42,.61);
            vec2 slope=vec2(.982+.069*j,.831-.069*j);
            vec2 dist=abs(q.y-q.x*slope)*inversesqrt(1.+slope*slope);
            vec2 core=1.-smoothstep(vec2(width-spread),vec2(width+spread),dist);
            vec2 glow=dist/(2.25*width);
            vec2 pair=.88*core*min(1.,width/spread)+.16/(1.+glow*glow);
            intensity+=on*(pair.x+pair.y);
            if(dynamicColors())rays+=on*(pair.x*elementColor(2.*j)+pair.y*elementColor(2.*j+1.));
        }
        vec3 colour=mix(vec3(.45,.022,.013),vec3(.97,.535,.46),smoothstep(26.,235.,radius));
        col=(dynamicColors()?rays/max(1.,intensity/1.07):colour*min(1.07,intensity))*smoothstep(6.,23.,radius)*(1.+.35*low);
    }
    if(q.y>35. && q.y<150.){
        const vec4 outer[5]=vec4[5](vec4(163.7,127.6,33.35,7.84),vec4(114.8,88.8,22.8,3.88),
           vec4(88.2,67.9,17.5,2.39),vec4(71.65,54.7,14.28,1.58),vec4(60.1,45.75,11.91,1.15));
        const vec4 inner[5]=vec4[5](vec4(45.0,91.8,8.75,1.75),vec4(40.2,82.,7.83,1.38),
           vec4(36.2,74.,7.12,1.1),vec4(33.3,67.5,6.4,.90),vec4(30.5,61.9,5.9,.78));
        for(int i=0;i<5;i++){
            float arrival=t+float(i)*.102;
            if(q.x>47.5) col+=s18Hoop(q,outer[i],arrival,aa,0.,32.+float(i));
            if(q.x<57.) col+=s18Hoop(q,inner[i],arrival,aa,1.,37.+float(i));
        }
    }
    if(q.y>19. && q.x>11. && (phase<1.56 || phase>2.17)){
        for(int i=0;i<7;i++){
            float j=float(i);
            float z=1./(1.+.416*j);
            float beam=s18Gate(phase+.096*j,.721,1.046,.062);
            if(beam>.003) col+=elementColor(42.+j,vec3(1.,.70,.71))*beam*s18Bar(q,vec2(102.8,207.4)*z,vec2(12.65,1.95)*z,vec2(.438,.899),aa);
            z=1./(1.+.219*j);
            float tail=s18Gate(mod(t+.062*j+.40,2.402),.66,1.103,.061);
            if(tail>.003) col+=elementColor(49.+j,vec3(1.,.515,.52))*tail*s18Bar(q,vec2(38.1,76.25)*z,vec2(2.17,.68)*z,vec2(.438,.899),aa);
            if(i<4){
                z=1./(1.+.095*j);
                float thread=s18Gate(phase+.064*j,1.058,1.41,.068);
                if(thread>.003) col+=elementColor(56.+j,vec3(1.,.95,.96))*thread*s18Bar(q,vec2(74.1*z,85.5*z+7.0),vec2(1.52,.38)*z,vec2(.57,.822),aa);
                z=1./(1.+.135*j);
                float echo=s18Gate(mod(t+.069*j+.40,2.402),.48,.984,.075);
                if(echo>.003) col+=elementColor(63.+j,vec3(.90,.45,.42))*echo*s18Bar(q,vec2(18.2,58.2)*z,vec2(.91,.43)*z,vec2(.31,.95),aa);
            }
            if(i<5){
                z=1./(1.+.23*j);
                float chase=s18Gate(phase+.083*j,1.121,1.47,.055);
                if(chase>.003) col+=elementColor(70.+j,vec3(.98,.98,1.))*chase*s18Bar(q,vec2(199.7*z,44.6*z+1.6),vec2(6.22,1.11)*z,vec2(.978,.209),aa);
            }
        }
    }
    return clamp(col,0.,1.);
}

// ── 20 · Lost Signal ──
// Tape tracking. Interpolate head position, white level, dropout and colour
// independently from the stepped clock driving the short RF streaks.
float s20noise(vec2 q){
  vec2 i=floor(q), f=fract(q);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y)-.5;
}
float s20zone(float y,float a,float b,float edge){
  return smoothstep(a-edge,a+edge,y)*(1.-smoothstep(b-edge,b+edge,y));
}
vec3 scene20(vec2 p){
  float halfWidth=min(.583,.89*iResolution.x/iResolution.y);
  if(abs(p.x)>halfWidth)return vec3(0.);
  float y=.5-.5*p.y;
  float u=mod(t,2.08);
  // Envelope knots: leading edge, signal, central dropout, warm/cool bias.
  vec4 k=vec4(.46,.65,.33,0.);
  k=mix(k,vec4(.405,.67,.6,0.),smoothstep(.0,.08,u));
  k=mix(k,vec4(.276,.8,.12,-.42),smoothstep(.08,.24,u));
  k=mix(k,vec4(.34,.64,.39,.39),smoothstep(.24,.32,u));
  k=mix(k,vec4(.24,.78,.05,-.58),smoothstep(.32,.47,u));
  k=mix(k,vec4(.372,.48,.66,.98),smoothstep(.47,.62,u));
  k=mix(k,vec4(.245,.79,.12,-.68),smoothstep(.62,.78,u));
  k=mix(k,vec4(.25,.72,.32,.04),smoothstep(.78,.95,u));
  k=mix(k,vec4(.365,.53,.53,-.15),smoothstep(.95,1.07,u));
  k=mix(k,vec4(.294,.79,.04,.09),smoothstep(1.07,1.25,u));
  k=mix(k,vec4(.382,.59,.44,.53),smoothstep(1.25,1.46,u));
  k=mix(k,vec4(.271,.77,.06,-.89),smoothstep(1.46,1.71,u));
  k=mix(k,vec4(.336,.73,.14,.08),smoothstep(1.71,1.83,u));
  k=mix(k,vec4(.46,.65,.33,0.),smoothstep(1.83,2.08,u));

  float field=floor(t*20.)+floor(fract(t*20.)*2.)*step(.21,high)*.5;
  float frame=mod(field,179.)*13.;
  float scan=min(1302.,iResolution.y)/sqrt(espessura);
  float row=floor(y*scan);
  float x=p.x*379.55/halfWidth;
  float col=hash(vec2(floor(x*.21),frame+floor(y*5.)))-.5;
  float grain=hash(gl_FragCoord.xy+frame)-.5;
  float jitter=s20noise(vec2(x*.011+frame,y*38.));
  float v=y+.008*jitter+.002*col;
  float head=k.x+.006*sin(12.*t)+.004*mid;
  float filled=smoothstep(head-.006,head+.004,v);
  float wrap=max(1.-smoothstep(.08,.18,u),smoothstep(1.96,2.08,u));
  float remnant=wrap*(1.-smoothstep(.036,.081,v));
  float lock=max(filled,remnant);
  float gap=mix(.76,.586,smoothstep(.08,.44,u))-.043*bell((u-.95)*11.);
  float dropout=s20zone(v,gap-.056,gap+.05,.022+.033*(1.-k.z));
  float end=bell((u-1.25)*13.)*smoothstep(.82,1.03,v);
  float gain=k.y+.064*bell((u-1.25)*12.)+.047*bell((u-1.83)*14.)*smoothstep(.5,.72,y)-.061*cos((v-head)*13.+t*3.)-.37*k.z*dropout-.42*end;
  gain-=.055+.095*bell((u-.62)*11.)*smoothstep(.65,.99,y);
  gain+=.055*low+.05*band(y)+.05*s20noise(vec2(y*17.,t*4.));
  gain=mix(gain,.31,remnant);
  float rust=k.w*s20zone(v,head-.009,head+.204,.054)*exp(-5.*max(0.,y-head));
  float darkRed=smoothstep(1.60,1.8,u)*(1.-smoothstep(1.85,2.08,u));
  float haze=smoothstep(.0,.33,y)*(1.-filled);
  float fringe=s20zone(u,1.73,1.97,.105)*bell((v-head+.013)*52.);
  float blank=.018*haze+.042*darkRed*haze+.245*fringe;
  float tint=rust+.55*end+.38*darkRed*haze;
  // Broken pulses have long solid cores, smaller fragments and a fine
  // vertical carrier that survives even when a head loses tracking.
  float r=y*151./sqrt(espessura)+.16*jitter;
  float strip=floor(r);
  float seed=hash(vec2(strip,frame));
  float rf=s20noise(vec2(x/(23.+85.*seed)+frame,r+frame));
  float bits=s20noise(vec2(x*.084+31.,r*1.51+frame));
  float dust=s20noise(vec2(x*.35+frame,r*3.17));
  float lineGain=hash(vec2(row,frame))-.5;
  float pulseShape=rf*1.04+bits*.63+dust*.44+.33*(seed-.5)+.119*lineGain;
  float snow=smoothstep(-.44,.44,pulseShape+(gain-.50)*.94);
  float leading=smoothstep(head-.19,head,v);
  float fleck=smoothstep(.615,.76,pulseShape+.16*leading);
  float base=mix(blank+(1.-blank)*fleck*.93,.078+.815*snow,lock);
  float cut=smoothstep(.32,.65,k.z)*dropout;
  base=mix(base,.241+.23*dust+.09*lineGain,cut*.91);
  float carrier=.05*cos(1.03*x)*smoothstep(350.,1120.,iResolution.y)+.06*col;
  base+=(carrier+.135*grain+.074*lineGain+.078*dust)*(lock+fringe*.5);
  vec3 rgb=vec3(base)+vec3(.13,-.034,-.06)*tint+vec3(.002,.002,.014)*lock;
  if(dynamicColors())rgb=mix(rgb,base*elementColor(floor(strip/14.)),.64);
  rgb+=vec3(grain,col,dust)*(.068*lock+.032*haze);
  return clamp(rgb,0.,1.);
}

// ── 21 · Blue Fans ──
// The two openings share a ruled surface. As each successive wire changes
// slope, its tangent slips a little farther down the foreground fold.
vec3 scene21(vec2 p){
  float aspect=iResolution.x/iResolution.y;
  // Rotate in equal units on both axes so the fans can cross every edge.
  float scale=378./min(1.,aspect);
  float pixel=2.*scale/iResolution.y;
  vec2 pivot=vec2(.24*sin(.52*t-.57)+.08*sin(1.24*t),
                  .21*sin(.79*t)+.09*sin(1.57*t+.8));
  float angle=.51*t+.68*sin(.78*t)+.29*sin(1.49*t+.5)
             +.14*low*sin(1.85*t);
  vec2 q=rot(-angle)*(p*vec2(1.,-1.)-pivot*vec2(aspect,1.))*scale;
  float swell=pulse(.63*t+.68*sin(.29*t));
  float twist=sin(1.17*t+.84*sin(.48*t));
  float x=q.x;
  float r=x/760.;
  // The two arms lead and trail independently, blending across the hinge.
  float arm=tanh(3.8*r);
  float bend=sin(4.7*r-1.63*t)+.43*sin(7.9*r+1.07*t);
  float swing=arm*(126.+62.*mid)*sin(1.32*t+.8*twist);
  float y=q.y-r*(105.*twist+swing+(52.+88.*mid)*bend);
  float lobe=exp2(-sq(y/260.));
  float violet=pulse(.47*t+2.6*r+1.);
  vec3 bg=vec3(.002,.008,.042)+mix(vec3(.004,.068,.14),vec3(.062,.019,.15),violet)
          *lobe*(.22+abs(r)*(.64+.49*low));
  float phase=.274*t+.115*sin(1.57*t)+.082;
  float gate=sin(8.7*r+1.52*t);
  float spread=.67+.49*swell+.14*sin(1.91*t+.4)+.36*low;
  spread+=.32*sq(sin(angle))+.16*arm*sin(1.67*t);
  float curl=.34+1.08*pulse(.81*t+1.9)+.35*low;
  float sweep=sin(2.21*t+.72*sin(.73*t));
  float focus=exp2(-sq(x/109.));
  vec3 energy=vec3(0.);
  float opacity=0.;
  for(int i=0;i<36;i++){
    float u=float(i)/35., v=u*u, w=v*v;
    float slope=(-.7184+u*(1.4106+.0496*u))*spread;
    slope+=(.037+.055*mid)*sin(5.6*u+1.32*t);
    float fold=-75.19*u+50.81*v+66.85*w+66.34*w*w+14.75*w*w*w*v;
    fold=fold*curl+(19.+21.*mid)*sin(6.28*u-1.64*t+2.6*r)
         +41.*twist*(2.*u-1.);
    float d=abs(y-fold-slope*x);
    if(d>70.) continue;

    // Travelling troughs open gaps along the wires as well as across them.
    float wave=u-phase+.138*r+.041*gate+.035*sin(5.*u-3.6*r+1.2*t);
    float glint=.56+.41*cos(10.8*wave-2.05)+.23*cos(17.3*wave+4.2*r+1.1*t)
                 +.12*sin(28.*wave-5.*r-.62*t);
    float nearEdge=smoothstep(.65,1.,u);
    float strength=smoothstep(.03,.87,glint+.09*nearEdge);
    float rim=pulse(3.3*t+2.8*r-12.*(1.-u));
    strength=max(strength,nearEdge*(.68+.32*rim));
    strength*=1.-.68*smoothstep(.36,.92,r)*smoothstep(.2,.93,cos(20.*u-2.6*r-1.5*t));
    // A narrow crest moves along the fan, lighting adjacent strands in sequence.
    float crest=bell((r-1.1*sweep+.46*(u-.5))/(.077+.075*high));
    strength=mix(strength,1.,crest*(.54+.44*high));
    float depth=.19+.81*strength;
    float width=(1.32+1.36*v+4.2*w*w+.60*w)*espessura;
    width*=mix(.18,1.,strength)*(.94+.26*low+.37*crest);
    float blur=.96+1.47*w+.31*focus;
    float sigma=sqrt(sq(blur)+sq(pixel)*.08333*(1.+sq(slope)));
    float aa=sigma*1.88;
    float core=smoothstep(-aa,aa,width-d)-smoothstep(-aa,aa,-width-d);
    float halo=bell(d/(2.1+width*1.38))*.073+bell(d/(11.+width))*.013;
    float lum=(core+halo*(1.-smoothstep(49.,70.,d)))*depth*(.95+.08*focus+.11*mid);
    vec3 hue=mix(vec3(.37,.79,1.),vec3(.57,.695,1.),smoothstep(-.34,.3,r));
    hue+=vec3(.072,.089,0.)*v+vec3(.096,.085,0.)*focus;
    hue-=vec3(.21,.10,0.)*smoothstep(.58,1.05,r)*(1.-v);
    float tint=pulse(4.1*u+2.4*r-.87*t);
    hue=mix(hue,vec3(.12,.96,1.),.74*tint*(1.-violet));
    hue=mix(hue,vec3(.76,.36,1.),violet*(.23+.54*tint));
    hue=mix(hue,vec3(.89,1.,1.),crest*(.45+.46*high));
    hue=elementColor(float(i),hue);
    energy+=lum*hue*(1.+crest*(.28+.61*high));
    opacity+=lum;
  }
  float transmittance=1./sqrt(1.+.82*opacity*opacity);
  return bg+energy*transmittance*(1.19+.27*smoothstep(1.,6.,opacity));
}

// ── 22 · Polyhedra ──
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
  return power*(1.-smoothstep(.105+4.*w,.27+4.*w,d))*(hue*radiance+vec3(.40*hot+.16*rim)*gate+
         flare*(.25*hue*haze*tip+(.57*hot+.13*body)*gate));
}
vec3 s22Blue(vec2 p,float o){
  vec3 sum=vec3(0),blue=vec3(.006,.421,1.);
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
  vec3 sum=vec3(0),pink=elementColor(17.,vec3(1.,.004,.27),true);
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
  vec3 gold=elementColor(18.,vec3(1.,.74,.002),true),sum=vec3(0);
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
vec3 scene22(vec2 p){
  p*=min(1.,.49+.51*iResolution.x/iResolution.y/1.775);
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
  return clamp(sum,0.,1.);
}

// ── 23 · Gravity Knot ──
// Small luminous trails advect along the funnel. Wrap the cell ID as well
// as its position so a particle crosses the angular seam without respawning.
float s23Trails(float theta,float depth,float clock,float pixel){
  float dust=0.;
  for(int j=0;j<3;j++){
    float layer=float(j),count=37.+37.*layer;
    float travel=clock*(.57+.22*layer);
    float across=depth+.24*travel;
    vec2 grid=vec2((theta-travel+.32*sin(3.4*across+layer))/TAU*count,across*(6.+5.*layer));
    vec2 cell=floor(grid);
    cell.x=mod(cell.x,count);
    float h=hash(cell+layer*17.),v=hash(cell+39.);
    vec2 local=fract(grid)-.5;
    vec2 d=local+vec2(.27*(h-.5),.62*(v-.5));
    d.y+=.22*d.x;
    float width=.006+.016*v,blur=pixel*(3.1+2.6*layer);
    float w=sqrt(width*width+blur*blur);
    float streak=exp2(-sq(d.x/(.036+.15*v*v))-sq(d.y/w));
    streak*=1.-smoothstep(.4,.5,max(abs(local.x),abs(local.y)));
    dust+=streak*width/w*(.016+1.95*sq(h*h*h));
  }
  return dust;
}

vec3 scene23(vec2 p){
  float aspect=iResolution.x/iResolution.y;
  float fit=min(1.,aspect);
  vec2 q=rot(-.21)*p/fit;
  q*=mix(vec2(1.04,.81),vec2(.79,1.08),smoothstep(.73,1.37,aspect));
  float r=max(length(q),.001),depth=log(r),theta=atan(q.y,q.x+1e-7);
  float pixel=px/(fit*sceneZoom*r);

  // Band advance is integrated by the host, including audioAmount.
  // Sound changes angular velocity, never the origin or the camera scale.
  float bass=(iBandAdvance[0]+iBandAdvance[1]+iBandAdvance[2]+
              iBandAdvance[3]+iBandAdvance[4]+iBandAdvance[5])/6.;
  float body=(iBandAdvance[6]+iBandAdvance[7]+iBandAdvance[8]+iBandAdvance[9]+
              iBandAdvance[10]+iBandAdvance[11]+iBandAdvance[12]+iBandAdvance[13])/8.;
  float air=(iBandAdvance[14]+iBandAdvance[15]+iBandAdvance[16]+iBandAdvance[17])/4.;
  float spin=.22*t+.138*bass;
  float flow=.49*t+.18*body;
  vec3 bands=iBands*audioAmount;
  float swell=bassScale*bands.x;
  float swing=midSwing*bands.y;
  float arms=3.,pitch=3.8;
  if(Arranjo>.5 && Arranjo<1.5){arms=2.;pitch=5.4;}
  if(Arranjo>1.5){arms=6.;pitch=2.55;}

  float z=depth+.095*spin;
  float wave=sin(3.1*z+.53*flow+sin(theta-.19*t));
  float bend=.29*sin(theta+1.83*z-.26*t)+.13*sin(2.*theta-2.2*z+.31*flow);
  float offset=-pitch*depth+.85*r-spin+bend+(.15+.08*swing)*wave;
  if(Arranjo>1.5)offset+=.21*sin(6.*theta-1.2*spin);
  float unit=arms/TAU;
  float bundle=(theta+offset)*unit;
  // The direction vector has continuous derivatives across the atan seam.
  vec2 tangent=vec2(-q.y,q.x)/(r*r);
  vec2 gradient=vec2(dot(tangent,dFdx(q)),dot(tangent,dFdy(q)));
  float envelope=.5+.5*cos(TAU*bundle);
  float lightSide=.5+.5*cos(theta-1.45*depth-.74*spin);
  float openEye=smoothstep(.069,.205,r);
  float rim=exp2(-sq((depth+1.54)*1.87));
  vec3 light=vec3(0.);
  float braid=3.42*z+.71*flow+.49*wave;
  float pitchAtRadius=max(1.35,pitch-.85*r);
  float flare=.75+.25*cos(2.*theta-3.2*z+flow);
  for(int j=0;j<20;j++){
    float i=float(j),h=hash(vec2(i,8.1)),k=hash(vec2(5.8,i)),v=hash(vec2(i,.77));
    float phase=TAU*h;
    float spread=(.105+.67*k*k)*(1.+.34*swell)*flare;
    float drift=sin(braid*(.61+.63*v)+phase+.24*flow*k);
    float winding=spread*(drift+.27*sin(phase+5.7*z+.74*flow));
    float lane=bundle+(winding+.16*(h-.5))*unit;
    float distanceToFibre=abs(fract(lane+.5)-.5)/unit;
    float shift=offset+winding;
    float footprint=.57*length(gradient+vec2(dFdx(shift),dFdy(shift)));
    float width=(.0016+.0028*v*v)*espessura*pitchAtRadius*(.79+.27/r);
    float halo=width*5.+footprint;
    if(distanceToFibre>4.*halo)continue;
    float w=sqrt(width*width+footprint*footprint);
    float ray=exp2(-sq(distanceToFibre/w))*width/w;
    ray+=.058*exp2(-sq(distanceToFibre/halo));
    float sheen=.5+.5*cos(phase+3.2*z+flow+.63*drift+theta);
    float bright=(.19+2.04*sq(sheen))*(.23+.77*v)*(.43+.57*lightSide);
    vec3 dye=mix(vec3(.11,.48,.99),vec3(.17,.96,.78),h);
    dye=mix(dye,vec3(.89,.98,1.),smoothstep(.60,.97,v));
    dye=elementColor(i,dye);
    light+=dye*dye*ray*bright;
  }
  float veil=.5+.5*cos(2.*theta+5.8*z+.53*flow+2.*wave);
  float haze=.012+.45*sq(envelope)*(.27+.73*veil)+.48*rim;
  float trails=s23Trails(theta,depth,.35*t+.14*bass+.24*air,pixel);
  light+=vec3(.002,.097,.13)*haze*(.32+.68*lightSide);
  light+=vec3(.43,.88,.94)*trails*(.39+1.25*bands.z);
  light*=openEye*(.90+.65*rim);
  return vec3(.002,.009,.015)+sqrt(1.-exp(-light));
}

// ── 24 · Optical Fiber ──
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

// ── 25 · Golden Falls ──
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

// ── 26 · Silver Streaks ──
// Paired polished wires and frosted tracks. Each pair crosses the frame
// together once every five source seconds, with a slight depth parallax.
// Top intercept, packet midpoint, axial pitch, diffusion of the emulsion.
const vec4 s26Tracks[24] = vec4[24](
  vec4(102, 626,2470,1.), vec4(152, 557,2580,0.),
  vec4(126,-140,2470,.91),vec4(175,-242,2580,0.),
  vec4(212,-453,2460,.78),vec4(257,-547,2560,0.),
  vec4(228, 643,2470,.88),vec4(290, 563,2570,0.),
  vec4(323, 844,2470,.94),vec4(373, 795,2560,0.),
  vec4(339, 167,2460,.85),vec4(396,  75,2580,0.),
  vec4(384,-1018,2460,1.),vec4(431,-1075,2570,0.),
  vec4(410, 870,2480,.87),vec4(449, 848,2580,0.),
  vec4(418, 189,2460,1.), vec4(459, 128,2570,0.),
  vec4(431,-526,2460,.84),vec4(481,-611,2580,0.),
  vec4(472, 470,2460,.95),vec4(518, 379,2580,0.),
  vec4(504,-596,2470,.93),vec4(552,-691,2580,0.)
);
vec3 scene26(vec2 p){
  float aspect=iResolution.x/iResolution.y;
  float h=651./max(.8,min(1.,aspect)), pixel=px*h;
  float y=651.-p.y*h;
  float x=(p.x-min(.79,aspect*.44*smoothstep(.47,1.2,aspect)))*h+628.-.57025*y;
  float clock26=(t*.82-.05)/5.;
  float grit=hash(floor(gl_FragCoord.xy));
  vec3 film=vec3(.027,.018,.028)+.006*(grit-.5);
  if(x<33.||x>650.)return film;
  float intensity=0.;
  vec3 coloured=vec3(0.);
  for(int j=0;j<24;j++){
    vec4 track=s26Tracks[j];
    float d=.868*(x-track.x-(track.x-257.)*.000057*y);
    if(abs(d)>55.)continue;
    float phase=track.y+track.z*(clock26+0.0016*sin(3.2*clock26+float(j)));
    float s=(fract((y+.43*d-phase)/track.z+.5)-.5)*track.z;
    float rough=track.w;
    float span=track.z*(.131+.012*low);
    float endBlur=.48*pixel+1.+8.*rough;
    if(abs(s)>span+2.*endBlur)continue;
    float head=1.-smoothstep(span-endBlur,span+endBlur,abs(s));
    float cloud=0.;
    float frost=0.;
    if(rough>.1){
      vec2 uv=vec2(d,s);
      float fleck=hash(floor(uv*.38));
      float grain=hash(floor(uv*.16));
      float dust=hash(floor(uv*.064));
      frost=.58*rough*(.43*fleck+.34*grain+.23*dust-.5);
      cloud=rough*(.57+.43*pulse(.021*s+float(j))+.5*frost);
      d+=frost*1.9;
      head*=1.-.86*smoothstep(.963,1.,fleck)*smoothstep(.5,.86,grain);
    }
    float w=(1.31+1.17*cloud)*espessura;
    float sigma=sqrt(w*w+.105*pixel*pixel);
    float core=exp2(-.72*sq(d/sigma))*w/sigma;
    float halo=bell(d/(4.2+5.*cloud));
    float mist=bell(d/17.)*(1.-smoothstep(26.,52.,abs(d)));
    float shine=(.766-.32*rough+.42*frost)*core+
      (.089+.19*cloud+.31*frost)*halo+(.023+.08*cloud+.105*frost)*mist;
    float spectral=audioAmount*textureLod(iAudio,vec2(.01+.03*float(j),.5),0.).r;
    float lit=max(0.,shine)*head*(1.+.29*high+.46*spectral+.1*mid);
    if(dynamicColors())coloured+=elementColor(float(j))*lit;
    else intensity+=lit;
  }
  return film+(dynamicColors()?coloured:vec3(.998,.99,1.)*intensity);
}

// ── 27 · Arch Tunnel ──
// A procession of standing arcs. All radii and ground contacts are projected
// from one eye height. The clock travels one bay in just under a second.
vec3 scene27(vec2 p){
  float travel=t*1.005-.395;
  float first=fract(-travel);
  float warm=smoothstep(.0,.35,low-.87*high);
  vec3 white=mix(vec3(.42,.14,.025),vec3(.04,.16,.44),warm);
  vec3 tube=mix(vec3(.20,.47,.235),vec3(.26,.37,.16),warm);
  vec3 haze=mix(vec3(.078,.28,.54),vec3(.52,.232,.054),warm);
  vec3 air=mix(vec3(.017,.132,.268),vec3(.28,.097,.02),warm);
  float thickness=sqrt(espessura);
  float framing=min(1.,iResolution.x/(1.56*iResolution.y));
  p/=framing;
  float blur=.5*px/framing;
  p.x=abs(p.x);
  // Backproject the matte floor to measure distance to the two feet.
  float floorZ=.449/max(.0001,-p.y);
  float floorX=p.x*floorZ/2.05-1.;
  vec3 sum=vec3(0.);
  for(int i=0;i<5;i++){
    float z=first+float(i);
    if(z<.38) continue;
    float r=2.05/z;
    float foot=p.y+.219*r;
    vec2 q=vec2(p.x,(max(0.,foot)+.046*r)/.978);
    // End the luminous core at the mounting plane, retaining optical
    // scattering below the cap. No displaced duplicate of the arch.
    float d=length(vec2(length(q)-r,min(0.,foot)));
    float nearFade=smoothstep(.38,.78,z);
    float farFade=1.-smoothstep(4.24,4.99,z);
    float id=floor(-travel)-float(i);
    float local=band(.07+.86*fract(id*.618));
    float gain=nearFade*farFade*(1.+.22*mid*smoothstep(1.,4.,z)+.27*local);
    float rad=.01*r*thickness+.00039;
    float u=d/rad;
    float w=.0035*r*espessura;
    float width=sqrt(w*w+blur*blur);
    float filament=w/width*bell(d/width);
    float narrow=bell(u/1.03);
    float glow=bell(u/3.85);
    float veil=bell(u/10.8)*(1.-smoothstep(9.,32.,u));
    vec3 col=white*filament+tube*narrow+(haze*glow+air*veil)*(1.+.31*low);
    if(foot<0.) col*=.48+.52*bell(foot/(.06*r));
    // Broad grazing spill on dry ground, in world space.
    float dz=floorZ-z;
    float falloff=bell(5.5*floorX)*bell(4.1*dz);
    col+=air*(1.25+.5*low)*falloff;
    if(dynamicColors())col=elementColor(id)*max(col.r,max(col.g,col.b));
    sum+=col*col*gain*gain;
  }
  vec3 result=sqrt(sum);
  if(p.y<0.){
    float grain=hash(floor(gl_FragCoord.xy))-.5;
    float ground=smoothstep(0.,.23,-p.y);
    result+=mix(vec3(.003,.007,.014),vec3(.015,.008,.003),warm)*ground;
    result*=1.+grain*.07*ground;
  }
  return result;
}

// The study number in links and the panel starts at 01. Internally PutsPuts
// stores a zero-based model. Each branch is uniform across the frame.
vec3 study(int model,vec2 p){
  if(model==1)return scene02(p);
  if(model==2)return scene03(p);
  if(model==4)return scene05(p);
  if(model==5)return scene06(p);
  if(model==6)return scene07(p);
  if(model==7)return scene08(p);
  if(model==8)return scene09(p);
  if(model==10)return scene11(p);
  if(model==11)return scene12(p);
  if(model==12)return scene13(p);
  if(model==13)return scene14(p);
  if(model==14)return scene15(p);
  if(model==15)return scene16(p);
  if(model==16)return scene17(p);
  if(model==17)return scene18(p);
  if(model==19)return scene20(p);
  if(model==20)return scene21(p);
  if(model==21)return scene22(p);
  if(model==23)return scene24(p);
  if(model==24)return scene25(p);
  if(model==25)return scene26(p);
  if(model==26)return scene27(p);
  return scene01(p);
}

void main(){
  px=2./iResolution.y;
  t=iTime;
  low=iLook.y*audioAmount;
  mid=iLook.z*audioAmount;
  high=iLook.w*audioAmount;
  vec2 p=(gl_FragCoord.xy-.5*iResolution.xy)*px;
  p /= sceneZoom;
  // The whirlpool has its own arrangements and a fixed eye and palette.
  int model=int(iLook.x+.5);
  if(model==22){
    color=vec4(scene23(p),1.);
    return;
  }
  vec3 sound=iLook.yzw*audioAmount;
  float radius=length(p);
  p*=1.-.078*bassScale*sound.x;
  float turn=.055*midSwing*sound.y;
  if(Arranjo>.5 && Arranjo<1.5)turn+=.84*sin(2.6*radius-.75*iTime);
  else if(Arranjo>1.5){
    float sector=abs(mod(atan(p.y,p.x+1e-6)+.12*iTime,1.047198)-.523599);
    p=radius*(1.-.078*bassScale*sound.x)*vec2(cos(sector),sin(sector));
    turn+=.6*sin(.34*iTime);
  }
  p=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*p;
  color=vec4(clamp(study(model,p),0.,1.),1.);
  vec3 lit=max(color.rgb,vec3(0.));
  float gleam=max(lit.r,max(lit.g,lit.b));
  if(!dynamicColors() && Arranjo>.5 && Arranjo<1.5)lit=.23*lit+.77*gleam*mix(vec3(.08,.49,.72),vec3(.95,1.,1.),gleam);
  else if(!dynamicColors() && Arranjo>1.5)lit=.32*lit+.68*gleam*mix(vec3(.72,.08,.43),vec3(1.,.76,.42),gleam);
  color.rgb=lit+sound.z*gleam*(1.-lit)*.36;
  float pulseLight=gleam;
  float tintWeight=pulseColor*audioAmount*iPulseTint.a*smoothstep(.025,.52,pulseLight);
  if(!dynamicColors())color.rgb=mix(color.rgb,iPulseTint.rgb*pulseLight,tintWeight);
}
