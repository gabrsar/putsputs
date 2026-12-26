#version 300 es
precision highp float;
uniform float cityOrbitRate; // @slider -2 2 0.01 0.139
uniform float cityDistance; // @slider -27.5 72.5 0.1 19
uniform float cityDistanceAmp; // @slider -6 10 0.1 1.2
uniform float cityDistanceRate; // @slider -4 4 0.01 0.24
uniform float cityTowerBass; // @slider -3.75 4.65 0.01 0.59
uniform float cityPavementBaseR; // @slider -1.5 2.5 0.01 0.015
uniform float cityPavementBaseG; // @slider -1.5 2.5 0.01 0.023
uniform float cityPavementBaseB; // @slider -1.5 2.5 0.01 0.035
// @element-color 209
precision highp int;
uniform vec3 iResolution;
uniform float iTime;
uniform sampler2D iSpectrumHistory;
uniform float iHistoryHead;
uniform vec4 iLook;
uniform vec4 iPulseTint; // dominant frequency RGB + attack envelope
uniform vec4 iStrikes[2];
uniform float espessura; // @slider 0.45 2 0.01 1
uniform float audioAmount; // @slider 0 1 0.01 0.72
// @choices Arranjo Original | Contracorrente | Tear de luz
uniform float Arranjo; // @slider 0 2 1 0
uniform float sceneZoom; // @slider 0.65 1.8 0.01 1
uniform float pulseColor; // @slider 0 1 0.01 1
uniform float towerOrbit; // @slider 0 1 0.01 0.26
uniform float towerHeight; // @slider 8 23 0.1 14.6
out vec4 color;

// Electric Tower. All distances, including the routes below the city, are
// measured in the same coordinates. The audio clock drives the travelling waves.
const vec3 blue=vec3(.17,.35,.68);
const vec3 ice=vec3(.66,.87,1.);
const vec3 steel=vec3(.29,.38,.5);
const vec3 gold=vec3(1.,.43,.13);
// Streets lie halfway between cell centres. One plaza replaces the middle 3x3 lots.
const float block=2.25;
const float halfBlock=.5*block;
const float curb=halfBlock-.18;
const float footprint=curb-.12;
const float plaza=1.5*block;
const float deckStep=.465;
const int lastDeck=20;
const float reach=4.32;
float square(vec2 p){return max(abs(p.x),abs(p.y));}
vec2 lot(vec2 p){return floor(p/block+.5);}
float t,pixel,bass,body,air;
vec2 age,power,source,speed,weight,glints;
vec3 eye,ray;
float sat(float a){return clamp(a,0.,1.);}
float sq(float x){return x*x;}
float bell(float x){return 1./(1.+x*x);}
float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
  q+=dot(q,q.yzx+19.19);
  return fract((q.x+q.y)*q.z);
}
float grid(float x){return abs(fract(x+.5)-.5);}

// A narrow emitter with pixel coverage and a two-scale optical halo.
float tube(float d,float radius,float footprint){
  float w=radius*espessura;
  float a=max(w,.52*footprint);
  float r=d/a;
  return (w/a)*(1.42*bell(r*r)+.32*bell(r*.41)+.055*bell(r*.098));
}
vec2 pressure(float y,float width){
  vec2 d=(abs(source-y)-age*speed)/width;
  vec2 f=1./(1.+d*d);
  return power*f*f;
}
// Each street is fed at the foot of the tower. A pulse takes the same time
// to reach a facade as it does to travel along the corresponding pavement.
float streetWave(float distance){
  vec2 d=(distance-age*31.)*.77;
  vec2 f=1./(1.+d*d);
  return dot(power,f*f);
}

vec3 pavement(vec2 p,float d){
  float fw=pixel*d*1.3;
  vec2 local=p-block*lot(p);
  float boundary=max(halfBlock-square(local),plaza-square(p));
  float wave=streetWave(abs(p.x)+abs(p.y));
  float sidewalk=smoothstep(halfBlock-curb-fw,halfBlock-curb+fw,boundary);
  float joint=tube(boundary-(halfBlock-curb),.009,fw);
  float rail=tube(boundary,.014,fw);
  vec3 col=vec3(cityPavementBaseR,cityPavementBaseG,cityPavementBaseB)+steel*.095*sidewalk;
  col+=steel*joint*.34+mix(steel,ice,wave)*rail*(.23+3.1*wave);
  col+=blue*bell(boundary/.29)*(.07+.52*wave);
  // A single square foundation follows the same axes as the streets.
  float foot=square(p);
  col+=blue*bell(foot*.53)*(.22+.34*bass);
  col+=ice*tube(foot-block,.018,fw)*(.35+wave);
  col+=ice*bell(foot/.72)*(.56+1.3*bass);
  return col;
}

// Oblique city blocks. The walk stops at the first solid face, leaving
// the centre of the plaza clear for the resonating floors.
vec3 city(out float depth){
  vec3 inv=mix(vec3(-1.),vec3(1.),step(0.,ray))/max(abs(ray),vec3(.00001));
  depth=ray.y<0.?min(58.,-eye.y*inv.y):58.;
  vec2 cell=lot(eye.xz),stepDir=sign(inv.xz);
  vec2 next=((cell+.5*stepDir)*block-eye.xz)*inv.xz;
  vec2 delta=abs(inv.xz)*block;
  float enter=0.;
  vec3 col=vec3(0.);
  bool solid=false;
  for(int j=0;j<28;j++){
    if(enter>=depth)break;
    float radius=length(cell);
    if(square(cell)>1. && eye.y+ray.y*min(next.x,next.y)<9.){
      float h=hash(cell+51.),k=hash(cell-8.);
      float height=.38+(1.6+6.*smoothstep(2.,6.,radius))*h;
      if(cell.y>0.)height*=.44;
      if(cell.y<=0.&&radius<3.1)height+=2.;
      height=.28*max(1.,floor(height/.28+.5));
      vec3 box=vec3(footprint,height*.5,footprint);
      vec3 center=vec3(cell.x*block,box.y,cell.y*block);
      vec3 plane=(center-eye)*inv;
      vec3 slab=box*abs(inv);
      vec3 nearFace=plane-slab,farFace=plane+slab;
      float a=max(nearFace.x,max(nearFace.y,nearFace.z));
      float b=min(farFace.x,min(farFace.y,farFace.z));
      if(a<b && a>0. && a<depth){
        depth=a;
        solid=true;
        vec3 pos=eye+a*ray;
        vec3 local=pos-center;
        vec3 face=step(vec3(a),nearFace);
        vec3 inset=box-abs(local)+face*5.;
        float edge=min(inset.x,min(inset.y,inset.z));
        float fw=pixel*a;
        float side=face.x>.5?local.z:local.x;
        vec2 uv=vec2((side+footprint)*3./footprint,pos.y/.28);
        float window=hash(floor(uv)+cell*41.);
        float panes=(1.-smoothstep(.2,.34,grid(uv.x-.5)))*
                    (1.-smoothstep(.07,.16,grid(uv.y-.5)))*(1.-face.y);
        float rim=tube(edge,.009,fw);
        float route=dot(max(abs(center.xz)-footprint,vec2(0.)),vec2(1.));
        float wave=streetWave(route+pos.y*1.32);
        // Cast concrete, horizontal joints and a few occupied windows.
        float grain=hash(floor((local.xz+vec2(0.,local.y))*18.)+cell);
        float seam=1.-smoothstep(.02,.09,grid(uv.y));
        float light=.084+.057*k+.17*face.y+.08*face.x+.04*grain;
        col=steel*(light-.04*seam*(1.-face.y))+.095*steel*rim;
        col+=mix(ice,gold,step(.93,window))*panes*smoothstep(.80,.98,window)*
             (.23+.52*h)*(1.-smoothstep(.05,.17,fw));
        col+=elementColor(cell.x+59.*cell.y,mix(blue,ice,k))*wave*(.83+1.42*rim+1.5*panes);
        col+=ice*wave*wave*tube(height-pos.y-.12,.025,fw);
        break;
      }
    }
    enter=min(next.x,next.y);
    bvec2 go=lessThanEqual(next.xy,next.yx);
    cell+=mix(vec2(0.),stepDir,go);
    next+=mix(vec2(0.),delta,go);
  }
  if(!solid && depth<58.)col=pavement(eye.xz+depth*ray.xz,depth);
  float mist=smoothstep(21.,53.,depth);
  return mix(col,vec3(.04,.065,.1),mist*.94);
}

// The luminous core is a bundle of vertical filaments inside the decks.
vec3 heart(float axis,float miss,float y){
  float fw=pixel*axis;
  float pulse=dot(pressure(y,.68),vec2(1.));
  float end=smoothstep(-.2,.4,y)*(1.-smoothstep(9.45,10.85,y));
  vec3 light=mix(blue,ice,.37+body*.45);
  vec3 col=light*bell(miss/.81)*(.19+.50*bass+1.2*pulse)*end;
  col+=ice*tube(miss,.05+.055*bass,fw)*(1.78+3.*pulse)*end;
  float u=miss/.178;
  float lane=floor(u+.5);
  float h=hash(vec2(lane,4.));
  float top=10.57-.28*abs(lane)-h*1.32+body*.76+air*h*.95;
  float gate=step(0.,y)*(1.-smoothstep(top-.08,top,y))*step(abs(lane),4.);
  float point=fract(y*.26-t*(.31+.27*h)+h*12.);
  float lights=.12+.61*h+(1.1+2.*air)*smoothstep(.65,.99,point);
  col+=gold*bell((y-top)*17.)*tube(grid(u)*.178,.02,fw)*step(abs(lane),4.)*(.36+2.*air);
  col+=mix(steel,ice,h)*gate*lights*tube(grid(u)*.178,.012+h*.011,fw);
  return col;
}

// Intersect only the horizontal decks crossed by this pixel. Each is a
// square frame that expands along the same axes as the blocks below.
vec3 tower(float axis,float miss,float y,float stop){
  vec3 col=heart(axis,miss,y)*step(axis,stop);
  float slope=-ray.y/length(ray.xz);
  float span=slope*reach;
  int first=max(0,int(floor((y-span-.36)/deckStep)));
  int last=min(lastDeck,int(ceil((y+span-.36)/deckStep)));
  for(int i=first;i<=last;i++){
    float id=float(i),f=id/float(lastDeck);
    float level=.36+deckStep*id;
    float d=(level-eye.y)/ray.y;
    if(d>stop)continue;
    vec2 pos=eye.xz+ray.xz*d;
    if(square(pos)>3.05)continue;
    vec2 broad=pressure(level,1.16);
    vec2 narrowPulse=pressure(level,.42);
    float wave=dot(broad,weight);
    float peak=dot(narrowPulse,vec2(1.));
    float fleck=dot(narrowPulse,glints);
    // A short delay along the height makes the spectral detail travel.
    float bin=.016+.81*f*f;
    vec2 note=vec2(bin,iHistoryHead-.049*f);
    float spec=audioAmount*(.57*textureLod(iSpectrumHistory,note,0.).r+
                           .43*textureLod(iSpectrumHistory,note-vec2(0.,1.5/128.),0.).r);
    float phase=level*1.16-t*.87;
    float breath=.14*sin(phase)+.11*cos(level*.72+t*.46);
    float taper=1.-.44*smoothstep(.74,1.,f);
    float radius=1.34+breath+cityTowerBass*bass+.32*spec+.26*body*cos(phase)+1.18*wave;
    radius=min(radius,2.98)*taper;
    vec2 a=abs(pos);
    float edge=square(pos)-radius;
    if(edge>.28||edge<-.48)continue;
    float along=a.x>a.y?pos.y:pos.x;
    float slopeAcross=a.x>a.y?ray.x:ray.z;
    float fw=d*pixel*sqrt(1.+sq(slopeAcross/ray.y));
    float front=.31+.69*smoothstep(-.25,.19,dot(pos,eye.xz)/length(eye.xz));
    float rim=tube(edge,.022+.012*peak,fw);
    float beam=smoothstep(-.21,-.16,edge)*(1.-smoothstep(-.04,.0,edge));
    float scale=hash(vec2(id,floor(along*3.)));
    float hot=smoothstep(.71,.98,scale)*(.23+2.9*air+2.3*fleck);
    vec3 hue=elementColor(id,mix(blue,ice,sat(.26+spec*.6+wave*.91)));
    float gain=.56+.27*cos(id*1.57)+.57*spec+.52*body+1.1*wave+1.52*peak;
    col*=1.-.81*beam*front;
    col+=front*(hue*gain*rim+steel*beam*(.22+.2*scale+peak));
    col+=gold*front*(beam+.52*rim)*hot;
  }
  return col;
}

void main(){
  t=iTime;
  bass=iLook.y*audioAmount;
  body=iLook.z*audioAmount;
  air=iLook.w*audioAmount;
  for(int i=0;i<2;i++){
    vec4 hit=iStrikes[i];
    age[i]=min(hit.x,1.);
    power[i]=audioAmount*hit.y*(1.-smoothstep(.16,.73,age[i]));
    source[i]=1.1+7.45*hit.z;
    speed[i]=11.8+hit.w*2.8;
    // Kicks push whole floors out. Treble mainly lights up the fine trim.
    weight[i]=(1.-.34*hit.w)*(.29+.71*smoothstep(0.,.052,age[i]));
    glints[i]=.5*hit.w;
  }
  // Fade the older crest before the two-event buffer rotates.
  power.y*=1.-smoothstep(.065,.19,age.x);
  vec2 p=(gl_FragCoord.xy*2.-iResolution.xy)/iResolution.y;
  p /= sceneZoom;
  vec3 sound=iLook.yzw*audioAmount;
  if(Arranjo>.5 && Arranjo<1.5){
    p.y*=sign(p.x);
    p.x+=.115*sin(3.2*p.y-.85*iTime);
  }else if(Arranjo>1.5){
    p.x=abs(p.x)*1.24-.74;
    p.y+=.21*sin(4.*p.x+iTime);
  }
  float aspect=iResolution.x/iResolution.y;
  float lens=3.28*min(1.,max(.58,aspect*1.54));
  pixel=2./(lens*iResolution.y);
  float az=.56+towerOrbit*sin(cityOrbitRate*t);
  float range=cityDistance+cityDistanceAmp*sin(t*cityDistanceRate);
  eye=vec3(sin(az)*range,towerHeight+1.9*sin(t*.19),cos(az)*range);
  vec3 forward=normalize(vec3(0.,5.25,0.)-eye);
  vec3 right=normalize(cross(forward,vec3(0.,1.,0.)));
  ray=normalize(forward*lens+right*p.x+cross(right,forward)*p.y);
  float depth;
  vec3 col=city(depth);
  float axis=-dot(eye.xz,ray.xz)/dot(ray.xz,ray.xz);
  float miss=dot(eye.xz,normalize(vec2(-ray.z,ray.x)));
  float y=eye.y+axis*ray.y;
  if(abs(miss)<reach && axis<depth+6.)col+=tower(axis,miss,y,depth);
  col+=blue*.078*bell(miss/2.6)*bell((y-5.)/6.);
  col=1.-exp(-col);
  col*=1.-.26*smoothstep(.5,2.1,length(p));
  color=vec4(col+.008*(hash(gl_FragCoord.xy)-.5),1.);
  vec3 lit=max(color.rgb,vec3(0.));
  float gleam=max(lit.r,max(lit.g,lit.b));
  if(!dynamicColors() && Arranjo>.5 && Arranjo<1.5)lit=.23*lit+.77*gleam*mix(vec3(.08,.49,.72),vec3(.95,1.,1.),gleam);
  else if(!dynamicColors() && Arranjo>1.5)lit=.32*lit+.68*gleam*mix(vec3(.72,.08,.43),vec3(1.,.76,.42),gleam);
  color.rgb=lit+sound.z*gleam*(1.-lit)*.36;
  float pulseLight=gleam;
  float tintWeight=pulseColor*audioAmount*iPulseTint.a*smoothstep(.025,.52,pulseLight);
  if(!dynamicColors())color.rgb=mix(color.rgb,iPulseTint.rgb*pulseLight,tintWeight);
}
