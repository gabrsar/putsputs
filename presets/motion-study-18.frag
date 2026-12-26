#version 300 es
precision highp float;
uniform float lightCueCollapse; // @slider 0.310001 1.975 0.01 0.565
uniform float lightCueApproach; // @slider -1.275 -0.130001 0.01 -0.26
uniform float lightCueWidth; // @slider -0.925 1.675 0.01 0.275
uniform float lightCueGrowth; // @slider -1.35 2.25 0.01 0.37
uniform float lightCueGoldR; // @slider -1.5 2.5 0.01 1
uniform float lightCueGoldG; // @slider -1.5 2.5 0.01 0.9
uniform float lightCueGoldB; // @slider -1.5 2.5 0.01 0.215
uniform float lightCueWhiteR; // @slider -1.5 2.5 0.01 0.94
uniform float lightCueWhiteG; // @slider -1.5 2.5 0.01 0.96
uniform float lightCueWhiteB; // @slider -1.5 2.5 0.01 1
uniform float lightCueRedR; // @slider -1.5 2.5 0.01 1
uniform float lightCueRedG; // @slider -1.5 2.5 0.01 0.22
uniform float lightCueRedB; // @slider -1.5 2.5 0.01 0.235
uniform float motionVortexAmp; // @slider -6 6 0.01 0.84
uniform float motionVortexFreq; // @slider -12 20 0.1 2.6
uniform float motionVortexRate; // @slider -8 8 0.1 0.75
uniform float motionRosetteRate; // @slider -2 2 0.01 0.12
uniform float motionRosetteSwayRate; // @slider -4 4 0.01 0.34
precision highp int;
// @element-color 18
uniform vec3 iResolution;
uniform float iTime;
uniform sampler2D iAudio;
uniform vec4 iLook;
uniform vec4 iPulseTint; // dominant frequency RGB + attack envelope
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
    vec3 tint=cue<.5?vec3(lightCueGoldR,lightCueGoldG,lightCueGoldB):(cue<1.5?vec3(lightCueWhiteR,lightCueWhiteG,lightCueWhiteB):vec3(lightCueRedR,lightCueRedG,lightCueRedB));
    float collapse=smoothstep(.31,lightCueCollapse,age);
    float approach=1.-smoothstep(lightCueApproach,-.13,age);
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
        float width=(lightCueWidth+lightCueGrowth*(1.-smoothstep(9.,99.,radius)))*espessura;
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
void main(){
 px=2./iResolution.y;t=iTime;
 low=iLook.y*audioAmount;mid=iLook.z*audioAmount;high=iLook.w*audioAmount;
 vec2 p=(gl_FragCoord.xy-.5*iResolution.xy)*px;
  p /= sceneZoom;
  vec3 sound=iLook.yzw*audioAmount;
  float radius=length(p);
  p*=1.-.078*bassScale*sound.x;
  float turn=.055*midSwing*sound.y;
  if(Arranjo>.5 && Arranjo<1.5)turn+=motionVortexAmp*sin(motionVortexFreq*radius-motionVortexRate*iTime);
  else if(Arranjo>1.5){
    float sector=abs(mod(atan(p.y,p.x+1e-6)+motionRosetteRate*iTime,1.047198)-.523599);
    p=radius*(1.-.078*bassScale*sound.x)*vec2(cos(sector),sin(sector));
    turn+=.38+.16*sin(motionRosetteSwayRate*iTime);
  }
  p=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*p;
  if(Arranjo>1.5)p.y-=.733333;
 color=vec4(clamp(scene18(p),0.,1.),1.);
  vec3 lit=max(color.rgb,vec3(0.));
  float gleam=max(lit.r,max(lit.g,lit.b));
  if(!dynamicColors() && Arranjo>.5 && Arranjo<1.5)lit=.23*lit+.77*gleam*mix(vec3(.08,.49,.72),vec3(.95,1.,1.),gleam);
  else if(!dynamicColors() && Arranjo>1.5)lit=.32*lit+.68*gleam*mix(vec3(.72,.08,.43),vec3(1.,.76,.42),gleam);
  color.rgb=lit+sound.z*gleam*(1.-lit)*.36;
  float pulseLight=gleam;
  float tintWeight=pulseColor*audioAmount*iPulseTint.a*smoothstep(.025,.52,pulseLight);
  if(!dynamicColors())color.rgb=mix(color.rgb,iPulseTint.rgb*pulseLight,tintWeight);
}
