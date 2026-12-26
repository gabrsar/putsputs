#version 300 es
precision highp float;
uniform float enamelTiltAmp; // @slider -1.5 2.5 0.01 0.38
uniform float enamelTiltSpeed; // @slider -8 8 0.1 0.51
uniform float enamelSpinBase; // @slider -4 4 0.01 0.34
uniform float enamelSpinSpread; // @slider -2 2 0.01 0.17
uniform float enamelPhaseSpeed; // @slider -4 4 0.01 0.18
uniform float motionVortexAmp; // @slider -6 6 0.01 0.84
uniform float motionVortexFreq; // @slider -12 20 0.1 2.6
uniform float motionVortexRate; // @slider -8 8 0.1 0.75
uniform float motionRosetteRate; // @slider -2 2 0.01 0.12
uniform float motionRosetteSway; // @slider -2.25 3.75 0.01 0.6
uniform float motionRosetteSwayRate; // @slider -4 4 0.01 0.34
// @element-color 171
precision highp int;
uniform vec3 iResolution;
uniform float iTime;
uniform vec4 iSceneSeed;
uniform float iBandAdvance[18];
uniform float espessura; // @slider 0.45 2 0.01 1
uniform float audioAmount; // @slider 0 1 0.01 0.72
// @choices Arranjo Original | Vórtice | Rosácea
uniform float Arranjo; // @slider 0 2 1 0
uniform float sceneZoom; // @slider 0.65 1.8 0.01 1
uniform float tableTilt; // @slider -180 180 1 0
out vec4 color;

// Striped Spheres
float px;
float sat(float x){return clamp(x,0.,1.);}
float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
  q+=dot(q,q.yzx+19.19);
  return fract((q.x+q.y)*q.z);
}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
// Integrate a narrow periodic stroke over the pixel, including partial periods.
float coverage(float x,float width,float footprint){
  float w=min(.48,width*espessura);
  float dx=max(.0001,footprint);
  vec2 q=x+w+vec2(-.5,.5)*dx;
  vec2 area=floor(q)*2.*w+min(fract(q),vec2(2.*w));
  return sat((area.y-area.x)/dx);
}
// Original framing, with clearance between the 13 foreground silhouettes.
// The last five occupy a recessed layer behind them.
const vec3 s02balls[18]=vec3[](
  vec3(226,540,181), vec3(796,485,123), vec3(1142,591,155),
  vec3(511,374,141), vec3(756,212,145), vec3(867,770,163),
  vec3(1460,750,192), vec3(52,203,162), vec3(1201,111,136),
  vec3(500,94,129), vec3(1400,404,151), vec3(1014,329,128),
  vec3(557,660,141), vec3(1007,553,212), vec3(102,300,323),
  vec3(413,768,303), vec3(738,290,248), vec3(1180,54,334)
);
const vec3 s02axes[18]=vec3[](
  vec3(-.28,.755,.563),vec3(.08,.15,-.02),vec3(-2.86,.922,.577),
  vec3(-.592,.858,.155),vec3(-.806,1.015,.078),vec3(2.23,.797,.51),
  vec3(.441,.513,-.04),vec3(.683,1.529,.232),vec3(1.29,.653,.144),
  vec3(1.56,.435,-.005),vec3(-.031,.49,-.028),vec3(.56,1.555,.925),
  vec3(2.141,.913,.019),vec3(1.74,.73,.032),vec3(.082,1.353,.432),
  vec3(2.262,1.478,.521),vec3(-.11,1.486,.174),vec3(-1.96,.994,.055)
);

// Evaluate patterns on the rotating unit normal, with no longitude seam.
float enamel(vec3 n,float kind,float seed,float t,float aa){
  float cycles=1.55+.16*fract(seed*3.7);
  vec3 v=n*cycles+vec3(seed,.08*t,.11*t);
  float width=.247;
  if(kind<2.){
    float wave=.23*sin(5.*n.x+seed+t*.31)+.18*sin(6.*n.y-seed);
    return coverage(v.z+wave,width,aa*(cycles+1.));
  }
  vec3 a=v*3.141593;
  float field;
  if(kind<3.){
    // Interlocking ribbons on a gyroid.
    field=dot(sin(a),cos(a.yzx));
  }else if(kind<4.){
    vec3 tile=sin(a);
    vec3 d=abs(tile);
    field=sign(tile.x*tile.y*tile.z)*min(d.x,min(d.y,d.z));
  }else{
    // Rounded islands on the rotating surface.
    field=cos(a.x*1.5)+cos(a.y*1.5)+cos(a.z*1.5)-.55;
  }
  float edge=aa*cycles*3.14*(kind<4.? .65:1.35);
  return smoothstep(-edge,edge,field+.54*(espessura-1.));
}

float s02material(int i,vec2 q,float scale,float shadow){
  float depth=float(i);
  vec3 setting=s02axes[i];
  float seed=2.39996*depth+.45*(hash(vec2(depth+7.,iSceneSeed.z*53.))-.5);
  // Each FFT band advances its sphere along a continuous rotation.
  float t=iTime+iBandAdvance[(7*i+3)%18];
  float speed=enamelSpinBase+enamelSpinSpread*fract(seed*.73);
  float z=sqrt(max(0.,1.-dot(q,q)));
  vec3 n=vec3(q,z);
  float spin=setting.x+speed*t*(i%2==0?1.:-1.);
  float tilt=setting.y+enamelTiltAmp*sin(enamelTiltSpeed*t-seed);
  n.xy=rot(-spin)*n.xy;
  n.xz=rot(tilt)*n.xz;
  n.xy=rot(seed+.23*t)*n.xy;
  float aa=scale*(.68+.49/max(z,.53*sqrt(scale)));
  float kind=mod(depth+floor(6.*iSceneSeed.w),6.);
  float paint;
  if(kind<4. || i>=13){
    float cycles=(1.61+.06*sin(depth))*mix(1.,1.35,smoothstep(12.,15.,depth));
    float phase=acos(clamp(n.z,-1.,1.))*cycles+setting.z+enamelPhaseSpeed*t;
    paint=coverage(phase,.25,aa*cycles);
  }else{
    float pattern=1.+floor(4.*hash(vec2(depth+3.,iSceneSeed.y*37.)));
    paint=enamel(n,pattern,seed,t,aa);
  }

  // A pale overhead softbox and very faint interreflections in the enamel.
  vec3 ray=vec3(2.*q*z,2.*z*z-1.);
  float facing=.67*z-.78*q.y-.23*q.x;
  float white=.665+.35*smoothstep(-.22,.359,facing)-.077*(1.-z);
  vec3 b=ray.yzx+vec3(.24,.16,.18)*ray.zxy;
  float reflected=cos(13.*b.x+seed+4.*b.z+sin(7.*b.y))*cos(11.*b.y-4.*b.z);
  float dark=.003+.119*smoothstep(-.4,.66,reflected)*(.28+.72*(1.-z))
               +.053*smoothstep(.50,1.,-ray.y);
  float rim=(1.-z)*(1.-z);
  rim*=rim;
  float value=mix(dark,white,paint)+.24*smoothstep(.89,.99,dot(ray,vec3(-.4,-.64,.655)));
  value=mix(value,.66,.54*rim);
  float light=i<13?1.:.72;
  return value*light*(1.-.39*shadow);
}

vec3 scene02(vec2 p){
  const vec2 frame=vec2(1598,854);
  vec2 screen=p*vec2(427.,-427.)+.5*frame+36.*(iSceneSeed.xy-.5);
  float pixel=px*427.;
  vec3 value=vec3(0.);
  float remainder=1., shadow=0.;
  for(int i=0;i<18;i++){
    vec3 ball=s02balls[i];
    vec2 key=vec2(float(i),41.*iSceneSeed.w);
    vec2 offset=vec2(hash(key),hash(key+17.))-.5;
    ball.xy+=8.*offset;
    ball.z-=8.*length(offset)+3.*hash(key+29.);
    vec2 delta=mod(screen-ball.xy+.5*frame,frame)-.5*frame;
    vec2 q=delta/ball.z;
    float r2=dot(q,q);
    float dist=(r2-1.)*.5*ball.z;
    if(dist<.67*pixel){
      float alpha=sat(.5-dist/(1.14*pixel));
      if(alpha>0.){
        // Shade the centroid of the covered part of a silhouette pixel.
        vec2 center=q*(1.-.52*(1.-alpha)*pixel/ball.z);
        float enamelLight=s02material(i,center,pixel/ball.z,shadow);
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
void main(){
 px=2./iResolution.y;
 vec2 p=(gl_FragCoord.xy-.5*iResolution.xy)*px;
  p /= sceneZoom;
  float radius=length(p);
  float turn=radians(tableTilt);
  if(Arranjo>.5 && Arranjo<1.5)turn+=motionVortexAmp*sin(motionVortexFreq*radius-motionVortexRate*iTime);
  else if(Arranjo>1.5){
    float sector=abs(mod(atan(p.y,p.x+1e-6)+motionRosetteRate*iTime,1.047198)-.523599);
    p=radius*vec2(cos(sector),sin(sector));
    turn+=motionRosetteSway*sin(motionRosetteSwayRate*iTime);
  }
  p=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*p;
 color=vec4(clamp(scene02(p),0.,1.),1.);
  if(dynamicColors())return;
  vec3 lit=max(color.rgb,vec3(0.));
  float gleam=max(lit.r,max(lit.g,lit.b));
  if(Arranjo>.5 && Arranjo<1.5)lit=.23*lit+.77*gleam*mix(vec3(.08,.49,.72),vec3(.95,1.,1.),gleam);
  else if(Arranjo>1.5)lit=.32*lit+.68*gleam*mix(vec3(.72,.08,.43),vec3(1.,.76,.42),gleam);
  color.rgb=lit;
}
