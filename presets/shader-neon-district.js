// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// @putsputs-prepare-program
// Variante independente de Ruínas em trânsito, com neon e asfalto molhado.
const carCount=322, tileColumns=40, tileRows=16;
const cameraGLSL = `
vec3 cameraEye(float z){
 return vec3(.011+.033*sin(z*.54),.167+.005*sin(z*5.),z);
}
vec2 cameraShift(float z){return vec2(.064*cos(z*.43),.075);}
`;
const fragment = `#version 300 es
precision highp float;
uniform int iQuality;
uniform vec2 iCityTuning;
const bool TRAFFIC_SIGNALS=true;
const int CAR_COUNT=${carCount};
const ivec2 TILES=ivec2(${tileColumns},${tileRows});
uniform vec3 iResolution;
uniform vec4 iTraffic,iSpectrum[3];
uniform vec3 iAttack;
uniform float iMotion;
uniform sampler2D iCars;
uniform highp usampler2D iCarTiles;
layout(location=0) out vec4 outputColor;
layout(location=1) out vec4 outputLights;

const float BLOCK = 2.4;
const float ROAD = .31;
const float FAR = 24.;
// The tallest facade tier reaches (.31 + 1.64) * 1.29.
const float CITY_TOP = 2.52;
const vec3 WARM = vec3(1.,.64,.32);
const vec3 COOL = vec3(.49,.73,1.);
const vec3 CYAN = vec3(.055,.71,1.);
const vec3 MAGENTA = vec3(1.,.045,.44);
const vec3 VIOLET = vec3(.39,.095,1.);

float hash(vec2 p){
 vec3 q=fract(p.xyx*.1031);
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
            mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float box(vec3 p,vec3 b){
 vec3 q=abs(p)-b;
 return length(max(q,0.))+min(0.,max(q.x,max(q.y,q.z)));
}
float solid(vec2 p,float y,vec2 width,float bottom,float top){
 return box(vec3(p.x,y-(bottom+top)*.5,p.y),vec3(width.x,(top-bottom)*.5,width.y));
}
vec2 nearer(vec2 a,vec2 b){return a.x<b.x?a:b;}

struct Building {
 vec2 width;
 float height;
 float style;
};

struct Tier {
 vec2 offset;
 vec2 width;
 float bottom;
 float top;
};

Building building(vec2 seed){
 float style=hash(seed+1.);
 vec2 width=vec2(.205,.215)+.145*vec2(hash(seed+3.),hash(seed+4.));
 float height=.31+pow(hash(seed+9.),1.48)*1.64;
 return Building(width,height,style);
}

Tier facadeTier(Building b,int tier){
 if(tier==0){
  float bottom=b.style>=.68?.20:.044;
  float top=b.style>=.34&&b.style<.68?b.height-.025:b.height;
  return Tier(vec2(0.),b.width,bottom,top);
 }
 if(b.style<.34){
  return Tier(vec2(.024,-.018),b.width*vec2(.62,.70),b.height,b.height*1.29);
 }
 if(b.style<.68){
  if(tier==1)return Tier(vec2(0.),b.width*1.05,b.height-.025,b.height+.019);
  return Tier(vec2(-.035,.027),b.width*.42,b.height+.019,b.height+.127);
 }
 return Tier(vec2(-.01),b.width*1.08,.044,.20);
}

bool bridgeRow(float row){return mod(row,5.)==2.;}
bool railCorridor(vec2 block){return block.x>=-3.&&block.x<=2.&&bridgeRow(block.y);}
bool bridgeBlock(vec2 block){return (block.x==-1.||block.x==0.)&&railCorridor(block);}
vec2 lotOffset(vec2 block,vec2 lot){
 return (lot-.5)*vec2(.85,railCorridor(block)?1.09:.85);
}
bool bridgeAnchor(vec2 block,vec2 lot){
 return bridgeBlock(block)&&lot.y==0.&&lot.x==(block.x<0.?1.:0.);
}
bool darkBlock(vec2 block){return hash(block+179.)<.34;}
bool warehouseBlock(vec2 block){
 if(railCorridor(block))return false;
 bool avenueWarehouse=(block.x==0.&&mod(block.y,7.)==2.)||(block.x==-1.&&mod(block.y,7.)==5.);
 return avenueWarehouse||hash(block+41.)<.25;
}
bool hasBuilding(vec2 block,vec2 lot){
 float slot=lot.x+2.*lot.y;
 float first=bridgeBlock(block)?(block.x<0.?1.:0.):floor(hash(block+64.)*4.);
 float rotation=mod(slot-first+4.,4.);
 return rotation<1.||rotation==2.||(rotation==3.&&hash(block+62.)<.29);
}
Building buildingAt(vec2 block,vec2 lot){
 Building b=building(block*2.+lot);
 if(railCorridor(block))b.width.y=min(b.width.y,.324);
 if(bridgeAnchor(block,lot))b.height=max(.57,b.height);
 return b;
}

float trainDirection(float row){return mod(floor(row/5.),2.)==0.?1.:-1.;}
float trainCarCenter(float row,int car){
 float phase=mod(iTraffic.z*(.89/6.8)+row*.24,9.8)-4.9;
 return trainDirection(row)*(phase+(1.-float(car))*.53);
}

vec2 railBridge(vec3 p,float row,float lateral){
 vec2 position=vec2(p.x,lateral);
 float deck=solid(position,p.y,vec2(6.04,.107),.315,.349);
 float rails=solid(vec2(p.x,abs(lateral)-.037),p.y,vec2(6.04,.007),.350,.361);
 float fascia=solid(vec2(p.x,abs(lateral)-.104),p.y,vec2(6.04,.007),.325,.342);
 float pier=abs(abs(p.x)-.52);
 float outerPiers=abs(mod(abs(p.x)-.52+.89,1.78)-.89);
 if(abs(p.x)<5.98)pier=min(pier,outerPiers);
 float columns=solid(vec2(pier,lateral),p.y,vec2(.027,.045),.0,.323);
 vec2 hit=nearer(vec2(min(deck,columns),32.),vec2(min(rails,fascia),33.));
 for(int i=0;i<3;i++){
  float center=trainCarCenter(row,i);
  vec2 local=vec2(p.x-center,lateral);
  float body=solid(local,p.y,vec2(.240,.055),.371,.496)-.008;
  float roof=solid(local,p.y,vec2(.229,.049),.494,.511);
  float undercarriage=solid(local,p.y,vec2(.185,.043),.353,.377);
  hit=nearer(hit,vec2(min(body,min(roof,undercarriage)),35.+float(i)));
 }
 return hit;
}

float warehouseHeight(vec2 block){return .24+hash(block+124.)*.14;}
float warehouseShape(vec3 p,vec2 block){
 float height=warehouseHeight(block);
 float base=solid(p.xz,p.y,vec2(.765,.714),.038,height-.005);
 float profile=height+.134-abs(p.x)*.151;
 float sides=max(abs(p.x)-.79,abs(p.z)-.749);
 float roof=max(sides,max((p.y-profile)*.98,height-.027-p.y));
 return min(base,roof);
}

vec2 scene(vec3 p){
 vec2 block=floor(p.xz/BLOCK),q=p.xz-(block+.5)*BLOCK;
 bool warehouse=warehouseBlock(block);
 vec2 hit=vec2(solid(q,p.y,vec2(.888),-.04,.012),2.);
 hit=nearer(hit,vec2(solid(q,p.y,vec2(.817),.009,.045),4.));
 if(warehouse){
  hit=nearer(hit,vec2(warehouseShape(vec3(q.x,p.y,q.y),block),38.));
 }else{
  for(int k=0;k<4;k++){
   vec2 lot=vec2(float(k%2),float(k/2));
   vec2 site=lotOffset(block,lot);
   // All facade tiers are within .40 of their lot center in XZ.
   vec2 lotBound=abs(q-site)-.40;
   if(max(lotBound.x,lotBound.y)>hit.x||!hasBuilding(block,lot))continue;
   Building b=buildingAt(block,lot);
   float top=b.style<.34?b.height*1.29:b.style<.68?b.height+.127:b.height;
   if(p.y-top>hit.x)continue;
   int count=b.style>=.34&&b.style<.68?3:2;
   for(int tier=0;tier<count;tier++){
    Tier section=facadeTier(b,tier);
    float depth=solid(q-site-section.offset,p.y,section.width,section.bottom,section.top);
    hit=nearer(hit,vec2(depth,10.+float(k*3+tier)));
   }
  }
 }
 if(bridgeRow(block.y)&&abs(p.x)<6.65&&abs(q.y)<.66&&p.y<1.){
  hit=nearer(hit,railBridge(p,block.y,q.y));
 }
 // Street lamps sit at the middle of the block, outside the travel lanes.
 if(abs(q.y)<.34&&abs(q.x)>.60&&p.y<.63){
  vec2 pole=vec2(abs(q.x)-.858,q.y);
  float shaft=max(length(pole)-.007,abs(p.y-.127)-.127);
  float arm=solid(pole-vec2(.043,0.),p.y,vec2(.050,.009),.235,.250);
  vec2 fixture=pole-vec2(.091,0.);
  float hood=solid(fixture,p.y,vec2(.033,.023),.238,.254);
  float bulb=solid(fixture,p.y,vec2(.026,.018),.229,.238);
  hit=nearer(hit,vec2(min(shaft,min(arm,hood)),30.));
  hit=nearer(hit,vec2(bulb,31.));
 }
 if(!TRAFFIC_SIGNALS)return hit;
 vec2 intersection=floor(p.xz/BLOCK+.5);
 vec2 at=p.xz-intersection*BLOCK;
 // All signal arms and lenses fit in this envelope around the post.
 vec2 signalBound=abs(abs(at)-vec2(.354,.355))-.119;
 float heightBound=max(-p.y,p.y-.351);
 if(max(max(signalBound.x,signalBound.y),heightBound)>hit.x)return hit;
 vec2 corner=sign(at),post=(abs(at)-vec2(.354,.355))*corner;
 float pole=solid(post,p.y,vec2(.007),.0,.345);
 float armX=solid(post+vec2(corner.x*.046,0.),p.y,vec2(.053,.007),.334,.348);
 float armZ=solid(post+vec2(0.,corner.y*.046),p.y,vec2(.007,.053),.334,.348);
 hit=nearer(hit,vec2(min(pole,min(armX,armZ)),7.));
 vec2 headZ=post+vec2(corner.x*.093,0.),headX=post+vec2(0.,corner.y*.093);
 hit=nearer(hit,vec2(solid(headZ,p.y,vec2(.023,.016),.239,.351),8.));
 return nearer(hit,vec2(solid(headX,p.y,vec2(.016,.023),.239,.351),9.));
}

float signalPhase(vec2 intersection){
 float variation=mod(dot(intersection,vec2(13.,19.)),11.)-5.;
 float offset=dot(intersection,vec2(.61,.83))+variation*.16;
 return mod(iTraffic.x+offset,12.+variation*.085)*12./(12.+variation*.085);
}
float signalState(float phase,bool zAxis){
 float start=zAxis?0.:6.;
 return phase>=start&&phase<start+4.8?2.:phase>=start+4.8&&phase<start+5.7?1.:0.;
}
vec3 lensColor(float lens){
 return lens<.5?vec3(1.,.045,.018):lens<1.5?vec3(1.,.52,.034):vec3(.044,1.,.40);
}
float dotLight(vec2 p,vec2 size){
 vec2 q=p/size;
 return exp(-dot(q,q));
}
vec2 vehicleSize(int style){
 return style==0?vec2(.038,.090):style==1?vec2(.045,.107):
        style==2?vec2(.035,.069):vec2(.043,.111);
}
int vehicleTile(){
 ivec2 tile=clamp(ivec2(gl_FragCoord.xy/iResolution.xy*vec2(TILES)),ivec2(0),TILES-1);
 return tile.y*TILES.x+tile.x;
}
vec3 lampTint(bool front,float speed){
 float brake=1.-smoothstep(.04,.30,speed);
 return front?vec3(1.,.94,.82):vec3(1.,.030,.009)*(1.+brake*.55);
}

vec3 headlightSweep(vec3 eye,vec3 ray,float limit){
 if(ray.y>=-.003)return vec3(0.);
 float distance=(.042-eye.y)/ray.y;
 if(distance>=limit)return vec3(0.);
 vec2 p=eye.xz+ray.xz*distance;
 float pixelWidth=distance/max(iResolution.y,1.);
 float width=.009+min(.017,pixelWidth*.65);
 int row=vehicleTile(),count=int(texelFetch(iCarTiles,ivec2(0,row),0).r);
 vec3 peak=vec3(0.);
 for(int slot=1;slot<=count;slot++){
  int i=int(texelFetch(iCarTiles,ivec2(slot,row),0).r);
  vec4 current=texelFetch(iCars,ivec2(i,0),0);
  vec4 previous=texelFetch(iCars,ivec2(i,1),0);
  if(previous.w<.5)continue;
  vec2 relative=p-current.xy;
  vec2 span=previous.xy-current.xy;
  if(any(greaterThan(abs(relative-span*.5),abs(span)*.5+.16)))continue;
  vec2 frontNow=vec2(sin(current.z),cos(current.z));
  vec2 frontBefore=vec2(sin(previous.z),cos(previous.z));
  vec2 rightNow=vec2(frontNow.y,-frontNow.x);
  vec2 rightBefore=vec2(frontBefore.y,-frontBefore.x);
  vec2 size=vehicleSize(i%4);
  for(int lamp=0;lamp<4;lamp++){
   float side=(lamp%2==0?-1.:1.)*size.x*.69;
   bool front=lamp<2;
   float bumper=(front?1.:-1.)*size.y;
   vec2 start=previous.xy+frontBefore*bumper+rightBefore*side;
   vec2 end=current.xy+frontNow*bumper+rightNow*side;
   vec2 segment=end-start;
   float progress=clamp(dot(p-start,segment)/max(dot(segment,segment),.000001),0.,1.);
   vec2 offset=(p-mix(start,end,progress))/width;
   float line=exp(-dot(offset,offset))*(.74+.26*progress);
   peak=max(peak,lampTint(front,current.w)*line*.92);
  }
 }
 return peak*exp(-distance*.047);
}

float vehicleBox(vec3 eye,vec3 invRay,vec3 center,vec3 extent,vec3 distance){
 vec3 mid=(center-eye)*invRay,span=extent*distance;
 vec3 entry=mid-span,exit=mid+span;
 float near=max(max(entry.x,entry.z),entry.y);
 float far=min(min(exit.x,exit.z),exit.y);
 return far>=max(near,0.)?max(near,0.):FAR;
}

float wheelHit(vec3 eye,vec3 ray,vec3 center,float radius,float width){
 vec3 local=eye-center;
 float a=dot(ray.yz,ray.yz),b=dot(local.yz,ray.yz);
 float c=dot(local.yz,local.yz)-radius*radius;
 float discriminant=b*b-a*c;
 if(discriminant<0.||a<.00001)return FAR;
 float root=sqrt(discriminant);
 float enter=(-b-root)/a,leave=(-b+root)/a;
 float sideA=(-width-local.x)/ray.x,sideB=(width-local.x)/ray.x;
 float near=max(max(enter,min(sideA,sideB)),0.);
 return near<=min(leave,max(sideA,sideB))?near:FAR;
}

vec4 vehicles(vec3 eye,vec3 ray,float limit,out vec3 emission){
 emission=vec3(0.);
 vec4 hit=vec4(0.,0.,0.,limit);
 if(ray.y>=-.003)return hit;
 float first=(.116-eye.y)/ray.y;
 if(first>limit)return hit;
 int row=vehicleTile();
 int count=int(texelFetch(iCarTiles,ivec2(0,row),0).r);
 for(int slot=1;slot<=count;slot++){
  int i=int(texelFetch(iCarTiles,ivec2(slot,row),0).r);
  vec4 car=texelFetch(iCars,ivec2(i,0),0);
  vec2 delta=eye.xz-car.xy;
  if(abs(delta.x*ray.z-delta.y*ray.x)>.15||dot(delta,ray.xz)>.16)continue;
  vec2 axis=vec2(sin(car.z),cos(car.z)),right=vec2(axis.y,-axis.x);
  vec3 localEye=vec3(dot(delta,right),eye.y,dot(delta,axis));
  vec3 localRay=vec3(dot(ray.xz,right),ray.y,dot(ray.xz,axis));
  vec3 invRay=mix(vec3(-1.),vec3(1.),step(vec3(0.),localRay))/max(abs(localRay),vec3(.00001));
  localRay.x=1./invRay.x;
  vec3 distance=abs(invRay);
  int style=i%4;
  vec2 size=vehicleSize(style);
  float halfWidth=size.x,halfLength=size.y;
  float roof=style==0?.077:style==1?.101:style==2?.070:.096;
  float radius=style==1||style==3?.024:.019;
  float bottom=radius*.89,deck=style==1?.067:.051;
  float lower=vehicleBox(localEye,invRay,vec3(0.,(bottom+deck)*.5,0.),
                         vec3(halfWidth,(deck-bottom)*.5,halfLength),distance);
  float cabinOffset=style==3?.041:style==1?-.012:.004;
  float upper=vehicleBox(localEye,invRay,vec3(0.,(deck+roof)*.5,cabinOffset),
                         vec3(halfWidth*.80,(roof-deck)*.5,halfLength*(style==1?.65:.43)),distance);
  float bed=style==3?vehicleBox(localEye,invRay,vec3(0.,.051,-.050),
                               vec3(halfWidth,.009,.057),distance):FAR;
  float wheel=FAR;vec3 wheelCenter=vec3(0.);
  for(int k=0;k<4&&iQuality>=1;k++){
   vec3 center=vec3((k%2==0?-1.:1.)*(halfWidth-.001),radius,
                    (k<2?-1.:1.)*halfLength*.65);
   float t=wheelHit(localEye,localRay,center,radius,.009);
   if(t<wheel){wheel=t;wheelCenter=center;}
  }
  float t=min(min(lower,upper),min(bed,wheel));
  if(t>=hit.w)continue;
  vec3 local=localEye+localRay*t;
  float along=local.z,side=abs(local.x);
  float tone=hash(vec2(float(i),13.));
  vec3 paint=tone<.18?vec3(.20,.34,.52):tone<.33?vec3(.47,.13,.094):
             tone<.50?vec3(.22,.35,.24):tone<.62?vec3(.49,.36,.17):
             mix(vec3(.23,.24,.26),vec3(.54,.53,.49),tone);
  vec3 glass=vec3(.090,.149,.205);
  if(t==upper&&local.y<=roof-.003&&hash(vec2(float(i),61.))<.20){
   int band=(i*7+i/4)%12;
   float response=smoothstep(.065,.39,iSpectrum[band/4][band%4]);
   float cabinLength=halfLength*(style==1?.65:.43);
   float panel=1.-smoothstep(.55,.91,abs(local.z-cabinOffset)/cabinLength);
   float pillar=1.-smoothstep(.026,.10,abs(local.z-cabinOffset)/cabinLength);
   float sideWindow=step(halfWidth*.77,side);
   float aperture=mix(.82,panel*(1.-pillar*.65),sideWindow);
   vec3 tint=mix(vec3(.34,.66,1.),vec3(1.,.68,.33),step(6.,float(band)));
   glass+=mix(tint,vec3(1.,.97,.90),.59)*response*(1.05+4.4*aperture);
  }
  vec3 darkPaint=paint*.27+vec3(.020,.023,.032);
  vec3 color=t==upper?(local.y>roof-.003?darkPaint*.77:glass*.72):darkPaint*(.48+local.y*8.);
  if(t==wheel){
   float hub=1.-smoothstep(radius*.41,radius*.58,length(local.yz-wheelCenter.yz));
   color=mix(vec3(.022,.025,.029),vec3(.29,.31,.33),hub);
  }
  emission=vec3(0.);
  if(t==lower){
   bool front=along>0.;
   float besideEnd=1.-smoothstep(.002,.015,halfLength-abs(along));
   float lamp=dotLight(vec2(side-halfWidth*.69,local.y-mix(bottom,deck,.62)),vec2(.013,.008));
   emission=besideEnd*lamp*lampTint(front,car.w)*(front?2.2:2.);
  }
  hit=vec4(color,t);
 }
 return hit;
}

vec3 skyColor(vec3 ray,float time){
 vec2 skyUV=ray.xz/max(.19,ray.y+.22);
 float cloud=noise(skyUV*1.3+vec2(time*.019,0.))*.66+noise(skyUV*3.1-time*.008)*.34;
 cloud=smoothstep(.35,.71,cloud)*smoothstep(-.08,.24,ray.y);
 vec3 sky=mix(vec3(.107,.025,.133),vec3(.004,.007,.026),smoothstep(-.06,.5,ray.y));
 vec2 starUV=vec2(atan(ray.x,ray.z),ray.y)*95.;
 float star=hash(floor(starUV)+91.);
 float stars=step(.971,star)*(1.-smoothstep(.035,.19,length(fract(starUV)-.5)))*(.45+.55*star);
 sky+=COOL*stars*smoothstep(.01,.23,ray.y);
 sky=mix(sky,vec3(.046,.023,.092),cloud*.90);
 float moon=length(ray.xy-vec2(-.24,.23));
 sky+=MAGENTA*(.12*(1.-smoothstep(.028,.032,moon))+.046*exp(-moon*15.))*(1.-cloud*.8);
 return sky;
}

vec3 skyCannons(vec3 eye,vec3 ray,float depth){
 if(ray.y<.07||depth<1.)return vec3(0.);
 vec3 light=vec3(0.);
 float firstRow=floor(eye.z/(BLOCK*2.))*2.;
 for(int i=0;i<10;i++){
  float side=i%2==0?-1.:1.;
  vec2 block=vec2(side<0.?-1.:0.,firstRow+float(i/2)*2.+(side<0.?0.:1.));
  if(warehouseBlock(block)||darkBlock(block))continue;
  vec2 lot=vec2(side<0.?1.:0.,0.);
  if(!hasBuilding(block,lot))lot.y=1.;
  if(!hasBuilding(block,lot))continue;
  vec2 seed=block*2.+lot;
  Building b=buildingAt(block,lot);
  int top=b.style<.34?1:b.style<.68?2:0;
  Tier roof=facadeTier(b,top);
  vec2 site=(block+.5)*BLOCK+lotOffset(block,lot)+roof.offset;
  float reach=site.y-eye.z;
  if(reach<1.9||reach>20.)continue;
  vec3 origin=vec3(site.x,roof.top+.025,site.y);
  float variation=hash(seed+91.);
  int bin=int(mod(block.y*3.+float(i%2)*5.,12.));
  float music=smoothstep(.025,.64,iSpectrum[bin/4][bin%4]);
  float accent=clamp(iAttack[bin%3],0.,1.);
  float spin=variation*6.283+iTraffic.z*(.066+variation*.072)+iMotion*.25;
  float lean=.30+.32*(.5+.5*sin(spin*.72+variation*7.))+music*.20;
  vec3 direction=normalize(vec3(cos(spin)*lean,.83,sin(spin)*lean));
  vec3 eyeOffset=eye-origin;
  float alignment=dot(ray,direction);
  float nearest=(alignment*dot(eyeOffset,direction)-dot(eyeOffset,ray))/
                max(.025,1.-alignment*alignment);
  float distance=clamp(nearest,0.,depth);
  vec3 offset=eyeOffset+ray*distance;
  float height=dot(offset,direction);
  if(height<-.03||height>10.5)continue;
  float radius=.026+max(0.,height)*(.039+music*.018);
  float radial=length(offset-direction*height)/radius;
  if(radial>3.2)continue;
  float taper=smoothstep(-.03,.08,height)*(1.-smoothstep(3.5,10.5,height));
  float visibility=smoothstep(1.9,3.3,reach)*(1.-smoothstep(15.,20.,reach));
  float shaft=(exp(-1.7*radial*radial)*.77+exp(-.26*radial*radial)*.24);
  vec3 tint=variation<.39?CYAN:variation<.72?VIOLET:MAGENTA;
  light+=tint*shaft*taper*visibility*(.12+music*.76+accent*.34);
 }
 return light;
}

float streetLightPool(vec3 p){
 float curb=abs(mod(p.x+BLOCK*.5,BLOCK)-BLOCK*.5);
 float middle=mod(p.z,BLOCK)-BLOCK*.5;
 vec2 delta=vec2((curb-.23)/.29,middle/.42);
 return exp(-dot(delta,delta)*1.35)*max(0.,1.-p.y*3.5);
}

vec3 windows(vec3 stone,vec3 p,vec3 n,vec2 seed,vec2 lotCenter,
             Tier section,float style,int tier,float time,float travel){
 bool xFace=abs(n.x)>.5;
 vec2 face=xFace?vec2(sign(n.x),0.):vec2(0.,sign(n.z));
 vec2 local=p.xz-lotCenter-section.offset;
 float horizontal=xFace?local.y:local.x;
 float halfWidth=xFace?section.width.y:section.width.x;
 float clearWidth=2.*(halfWidth-.02);
 float clearHeight=section.top-section.bottom-.038;
 if(clearHeight<.068)return stone;

 vec2 faceSeed=seed+face*13.+float(tier)*53.;
 float pitch=mix(.086,.179,hash(faceSeed+63.));
 float storey=mix(.11,.208,hash(seed+18.));
 float columns=max(1.,floor(clearWidth/pitch));
 float floors=max(1.,floor(clearHeight/storey));
 vec2 area=vec2((horizontal+halfWidth-.02)/clearWidth,
                (p.y-section.bottom-.019)/clearHeight);
 if(any(lessThanEqual(area,vec2(0.)))||any(greaterThanEqual(area,vec2(1.))))return stone;
 vec2 coords=area*vec2(columns,floors);
 vec2 pane=floor(coords),q=abs(fract(coords)-.5);
 vec2 key=pane+faceSeed*vec2(21.,33.);
 float softness=.027+.065*smoothstep(5.,14.,travel);
 vec2 opening=style<.34?vec2(.26,.36):style<.68?vec2(.39,.24):vec2(.32,.30);
 opening.x*=mix(.84,1.,hash(faceSeed+8.));
 float glassX=1.-smoothstep(opening.x-softness,opening.x+softness,q.x);
 float glassY=1.-smoothstep(opening.y-softness,opening.y+softness,q.y);
 float paneMask=glassX*glassY;
 vec2 surround=opening+.050;
 float frame=(1.-smoothstep(surround.x,surround.x+.022,q.x))*
             (1.-smoothstep(surround.y,surround.y+.022,q.y));
 float joint=1.-smoothstep(.016,.036,min(fract(coords.y),1.-fract(coords.y)));
 stone*=1.-joint*.15;
 if(style>=.34&&style<.68)paneMask*=mix(.37,1.,smoothstep(.014,.045,q.x));
 float resident=hash(key),cycle=hash(key+16.);
 float occupied=smoothstep(.32,.46,resident+.14*sin(time*.065+cycle*23.));
 float television=0.;
 vec3 bloom=vec3(0.),hotCore=vec3(0.);
 // Pick one apartment on each of two facades on the main tier.
 if(tier==0&&occupied>0.){
  float activeFace=hash(seed+(xFace?54.:76.))>=.5?1.:-1.;
  if((xFace?face.x:face.y)==activeFace){
   vec2 chosen=floor(vec2(hash(faceSeed+51.),hash(faceSeed+92.))*vec2(columns,floors));
   if(all(equal(pane,chosen))){
    float group=floor(hash(key+31.)*12.);
    int bin=int(group);
    float audio=iSpectrum[bin/4][bin%4];
    float flicker=noise(vec2(time*(.27+group*.073),resident*31.));
    television=smoothstep(.28,.82,flicker+audio*.24);
    float experiment=smoothstep(.065,.49,audio)*(.87+.13*flicker)*occupied;
    vec3 spill=mix(CYAN,MAGENTA,step(.56,cycle));
    vec2 edge=max(q-opening,vec2(0.));
    float halo=exp(-dot(edge,edge)*38.)*experiment;
    bloom=spill*halo*(.51+.44*paneMask);
    hotCore=mix(spill,vec3(.75,.89,1.),.39)*experiment*paneMask*5.0;
   }
  }
 }
 vec3 lamp=mix(WARM,vec3(.83,.72,.87),smoothstep(.53,.88,cycle));
 lamp=mix(lamp,COOL,television*.79);
 float curtain=mix(.61,1.,smoothstep(.02,.19,q.x));
 vec3 light=lamp*(.065+resident*.125+television*.22)*occupied*curtain;
 return stone*(1.-frame*.64)+paneMask*(vec3(.014,.020,.030)+light)+light*frame*.13+bloom+hotCore;
}

vec3 districtNeon(vec2 block){
 if(darkBlock(block))return vec3(0.);
 float district=hash(block+38.);
 return district<.41?CYAN:district<.83?MAGENTA:VIOLET;
}

vec3 facadeNeon(vec3 p,vec3 normal,vec2 seed,vec2 block,vec2 lotCenter,Tier tier,int part){
 vec2 local=p.xz-lotCenter-tier.offset;
 bool side=abs(normal.x)>.65;
 float horizontal=side?local.y:local.x;
 float width=side?tier.width.y:tier.width.x;
 float inset=1.-smoothstep(width-.029,width-.009,abs(horizontal));
 int band=int(floor(hash(seed+51.)*12.));
 float music=smoothstep(.03,.58,iSpectrum[band/4][band%4]);
 vec3 neon=districtNeon(block);
 vec3 color=vec3(0.);
 if(abs(normal.y)<.2&&hash(seed+18.)>.27){
  float height=p.y-(tier.top-.027);
  color+=neon*inset*(exp(-pow(height/.009,2.))*.94+exp(-abs(height)*26.)*.22)
                 *(.56+music*.76);
 }
 if(part==0&&side&&hash(seed+11.)>.35){
  // A recessed vertical sign, with a housing, luminous border and simple glyphs.
  float center=(hash(seed+27.)-.5)*width*.48;
  float signHeight=min(.49,(tier.top-tier.bottom)*.73);
  vec2 panel=vec2(horizontal-center,p.y-tier.bottom-.040);
  vec2 signUV=vec2(panel.x/.063,panel.y/signHeight*2.-1.);
  float border=max(abs(signUV.x),abs(signUV.y));
  float housing=1.-smoothstep(.96,1.04,border);
  float frame=(1.-smoothstep(.025,.078,abs(border-.87)))*housing;
  vec2 grid=signUV*vec2(2.,5.);
  vec2 glyph=abs(fract(grid)-.5);
  float segment=step(.29,hash(floor(grid)+seed*7.));
  float stroke=1.-smoothstep(.08,.22,min(glyph.x,glyph.y));
  float interior=1.-smoothstep(.70,.80,border);
  color+=neon*(frame*.75+stroke*segment*interior*.90)*(.73+1.02*music);
  color+=neon*exp(-abs(border-1.)*10.)*.15;
 }
 return color;
}

vec3 avenueColor(float z){
 float tint=noise(vec2(z*.27,3.2));
 return mix(vec3(.26,.38,1.),vec3(.65,.23,.85),smoothstep(.18,.83,tint));
}

vec3 wetAsphalt(vec3 p,vec3 ray,float travel,float time){
 // Reflect individual fixtures into broken patches of wet pavement.
 vec3 reflected=reflect(ray,vec3(0.,1.,0.));
 float road=floor(p.x/BLOCK+.5)*BLOCK;
 float first=(floor(p.z/BLOCK)+.5)*BLOCK;
 float wetness=smoothstep(.20,.70,noise(p.xz*vec2(33.,12.)));
 float ripple=(noise(p.xz*vec2(54.,32.)+time*.49)-.5)*.035;
 vec3 reflection=vec3(0.);
 for(int row=0;row<2;row++){
  float z=first+float(row)*BLOCK;
  for(int side=-1;side<=1;side+=2){
   vec3 delta=vec3(road+float(side)*.251,.233,z)-p;
   float distance=length(delta);
   vec3 aim=delta/max(.01,distance);
   vec3 miss=reflected-aim;
   miss.x+=ripple;
   miss*=vec3(11.5,4.8,5.5);
   float falloff=dot(miss,miss);
   if(falloff>12.)continue;
   float lobe=exp(-falloff)+.16*exp(-falloff*.36);
   vec2 block=floor(vec2(road+float(side)*.36,z)/BLOCK);
   vec3 tint=darkBlock(block)?vec3(.50,.55,.64)*.33:avenueColor(z);
   reflection+=tint*lobe/(1.1+distance*distance*.45);
  }
 }
 // Saturated storefront light collects in narrow wet tracks at grazing angles.
 float track=abs(p.x-road)+ripple*.26;
 float streak=exp(-abs(track-.176)*42.);
 vec3 signLight=mix(MAGENTA,COOL,smoothstep(-.02,.02,p.x-road));
 float fresnel=pow(1.-clamp(-ray.y,0.,1.),3.);
 reflection+=signLight*streak*(.08+.32*fresnel);
 return reflection*(.10+.90*wetness)*.31*exp(-travel*.085);
}




// Walk the same city grid, intersecting visible solids once per block.
void gridBox(vec3 eye,vec3 invRay,vec3 center,vec3 halfSize,float material,
             float minDepth,inout vec2 hit,inout vec3 normal){
 vec3 a=(center-halfSize-eye)*invRay,b=(center+halfSize-eye)*invRay;
 vec3 lo=min(a,b),hi=max(a,b);
 float near=max(lo.x,max(lo.y,lo.z));
 if(near<minDepth-.002||near>=hit.x||near>min(hi.x,min(hi.y,hi.z)))return;
 hit=vec2(near,material);
 normal=-sign(invRay)*vec3(lo.x>=max(lo.y,lo.z),lo.y>lo.x&&lo.y>=lo.z,lo.z>max(lo.x,lo.y));
}
vec2 traceBlocks(vec3 eye,vec3 ray,float limit,out vec3 normal){
 vec3 invRay=mix(vec3(-1.),vec3(1.),greaterThanEqual(ray,vec3(0.)))/max(abs(ray),vec3(.00001));
 float travel=0.;
 vec2 hit=vec2(limit,0.);
 normal=vec3(0.,1.,0.);
 for(int i=0;i<16;i++){
  vec2 block=floor((eye.xz+ray.xz*(travel+.001))/BLOCK);
  vec2 origin=(block+.5)*BLOCK;
  vec2 edge=(origin+sign(invRay.xz)*BLOCK*.5-eye.xz)*invRay.xz;
  float exitDepth=min(edge.x,edge.y);
  float range=min(limit,exitDepth+.002);
  hit=vec2(range,0.);
  gridBox(eye,invRay,vec3(origin.x,.027,origin.y),vec3(.817,.018,.817),4.,travel,hit,normal);

  if(warehouseBlock(block)){
   float top=warehouseHeight(block)+.07;
   gridBox(eye,invRay,vec3(origin.x,top*.5,origin.y),vec3(.765,top*.5,.714),38.,travel,hit,normal);
  }else{
   for(int k=0;k<4;k++){
    vec2 lot=vec2(float(k%2),float(k/2));
    if(!hasBuilding(block,lot))continue;
    Building b=buildingAt(block,lot);
    vec2 site=origin+lotOffset(block,lot);
    for(int tier=0;tier<2;tier++){
     if(tier>0&&iQuality==0&&travel>8.)break;
     Tier part=facadeTier(b,tier);
     vec2 center=site+part.offset;
     gridBox(eye,invRay,vec3(center.x,(part.top+part.bottom)*.5,center.y),
       vec3(part.width.x,(part.top-part.bottom)*.5,part.width.y),10.+float(k*3+tier),travel,hit,normal);
    }
   }
  }
  if(railCorridor(block)){
   gridBox(eye,invRay,vec3(origin.x,.337,origin.y),vec3(1.2,.022,.107),32.,travel,hit,normal);
   for(int car=0;car<3;car++){
    float x=trainCarCenter(block.y,car);
    gridBox(eye,invRay,vec3(x,.437,origin.y),vec3(.24,.070,.055),35.+float(car),travel,hit,normal);
   }
  }
  // The simplified traversal retains the nearby signal hardware.
  if(TRAFFIC_SIGNALS&&travel<10.){
   for(int k=0;k<4;k++){
    vec2 corner=vec2(float(k%2),float(k/2))*2.-1.;
    vec2 post=origin+corner*(BLOCK*.5-vec2(.354,.355));
    gridBox(eye,invRay,vec3(post.x,.1725,post.y),vec3(.008,.1725,.008),7.,travel,hit,normal);
    gridBox(eye,invRay,vec3(post.x+corner.x*.093,.295,post.y),vec3(.023,.056,.016),8.,travel,hit,normal);
    gridBox(eye,invRay,vec3(post.x,.295,post.y+corner.y*.093),vec3(.016,.056,.023),9.,travel,hit,normal);
   }
  }
  if(hit.y>0.)return hit;
  if(exitDepth>=limit)break;
  travel=exitDepth;
 }
 return vec2(limit,0.);
}
vec3 renderCity(vec3 eye,vec3 ray,out vec3 lights,out float depth){
 float ground=ray.y<-.0001?-eye.y/ray.y:FAR;
 float limit=min(ground,FAR),travel=.0;
 vec2 hit=vec2(1.,0.);
 bool found=false;
 vec3 blockNormal;
 if(iQuality<=1){
  hit=traceBlocks(eye,ray,limit,blockNormal);
  travel=hit.x;
  found=hit.y>0.;
 }else for(int i=0;i<184;i++){
  if(i>=76+36*iQuality)break;
  if(travel>=limit)break;
  vec3 point=eye+ray*travel;
  if(point.y>CITY_TOP)break;
  hit=scene(point);
  if(hit.x<.0017){found=true;break;}
  // The field uses the local block. Keep steps shorter than the gaps at its seams.
  travel+=clamp(hit.x*.90,.001,.48);
 }
 travel=found?travel:min(ground,FAR);
 vec3 lamps;
 vec4 car=vehicles(eye,ray,travel,lamps);
 depth=min(travel,car.w);
 lights=lamps*exp(-car.w*.047);
 if(iQuality>=1)lights=max(lights,headlightSweep(eye,ray,depth));
 vec3 beams=iQuality>=1?skyCannons(eye,ray,depth):vec3(0.);
 if(car.w<travel){
  float streetGlow=(iQuality==0?.12:streetLightPool(eye+ray*car.w))*.65;
  return mix(vec3(.052,.018,.092),car.rgb*(.69+streetGlow*.43)+CYAN*streetGlow*.037,exp(-car.w*.047));
 }
 if(!found&&ground>=FAR)return skyColor(ray,iTraffic.z)+beams;
 vec3 p=eye+ray*travel;
 vec2 e=vec2(.003,0.);
 vec3 n=found?(iQuality<=1?blockNormal:normalize(vec3(scene(p+e.xyy).x-scene(p-e.xyy).x,
                            scene(p+e.yxy).x-scene(p-e.yxy).x,
                            scene(p+e.yyx).x-scene(p-e.yyx).x))):vec3(0.,1.,0.);
 vec2 intersection=floor(p.xz/BLOCK+.5),at=p.xz-intersection*BLOCK;
 float moonlight=max(0.,dot(n,normalize(vec3(-.48,.77,-.41))));
 vec3 stone;
 if(!found){
  stone=vec3(.012,.014,.026)*(.69+.31*noise(p.xz*69.));
  float zebraZ=(1.-smoothstep(.075,.093,abs(abs(at.y)-.347)))*step(abs(at.x),ROAD)*step(.40,fract(at.x*14.));
  float zebraX=(1.-smoothstep(.075,.093,abs(abs(at.x)-.347)))*step(abs(at.y),ROAD)*step(.40,fract(at.y*14.));
  float center=(1.-smoothstep(.004,.012,min(abs(at.x),abs(at.y))))*step(.45,max(abs(at.x),abs(at.y)));
  float dash=step(.47,fract(max(abs(at.x),abs(at.y))*4.));
  stone+=vec3(.25,.27,.35)*(max(zebraX,zebraZ)*.22+center*dash*.29);
  stone+=wetAsphalt(p,ray,travel,iTraffic.z);
 }else if(hit.y==38.){
  vec2 block=floor(p.xz/BLOCK),local=p.xz-(block+.5)*BLOCK;
  float height=warehouseHeight(block);
  float horizontal=abs(n.x)>.5?local.y:local.x;
  float corrugation=.78+.22*smoothstep(.22,.50,abs(fract(horizontal*36.)-.5));
  vec3 steel=vec3(.043,.061,.087);
  stone=steel*corrugation*(.69+moonlight*.48);
  if(abs(n.y)<.4){
   float slot=abs(mod(horizontal+.19,.38)-.19);
   float loadingBay=(1.-smoothstep(.132,.147,slot))*step(.067,p.y)*(1.-step(height-.069,p.y));
   float seams=.66+.34*smoothstep(.17,.56,fract(p.y*61.));
   stone=mix(stone,vec3(.026,.034,.052)*seams,loadingBay);
   float utilityLamp=(1.-smoothstep(.037,.054,slot))*exp(-abs(p.y-(height-.035))*235.);
   stone+=vec3(.69,.83,1.)*utilityLamp*.65;
   float gutter=exp(-abs(p.y-height)*125.);
   stone+=districtNeon(block)*gutter*.26;
  }
 }else if(hit.y>=35.){
  float row=floor(p.z/BLOCK);
  int car=int(hit.y)-35;
  float localX=p.x-trainCarCenter(row,car);
  float direction=trainDirection(row);
  vec3 trim=mod(floor(row/5.),2.)==0.?CYAN:MAGENTA;
  stone=vec3(.044,.062,.092)*(.76+moonlight*.67);
  if(abs(n.z)>.55){
   float yBand=(1.-smoothstep(.012,.019,abs(p.y-.456)));
   float horizontal=abs(fract((localX+.24)/.092)-.5);
   float panes=(1.-smoothstep(.34,.43,horizontal))*step(abs(localX),.214);
   float door=(1.-smoothstep(.013,.023,abs(localX)))*step(.387,p.y)*step(p.y,.478);
   stone+=vec3(.48,.64,.79)*panes*yBand*.72;
   stone=mix(stone,stone*.64,door*.56);
   stone+=trim*exp(-abs(p.y-.418)*175.)*.78;
  }
  if(abs(n.x)>.65){
   float lateral=abs(p.z-(row+.5)*BLOCK);
   float front=step(0.,localX*direction);
   float outerEnd=front>.5?step(float(car),.01):step(1.99,float(car));
   float lens=dotLight(vec2(lateral-.037,p.y-.411),vec2(.008,.009));
   stone+=mix(vec3(1.,.055,.11),vec3(.78,.90,1.),front)*lens*outerEnd*1.60;
  }
 }else if(hit.y>=32.){
  vec3 bridgeGlow=avenueColor(p.z);
  float accent=.53+.60*smoothstep(.05,.51,iSpectrum[1].x);
  if(hit.y==33.)stone=bridgeGlow*accent*.92;
  else{
   float fascia=1.-smoothstep(.004,.009,abs(p.y-.332));
   stone=vec3(.041,.045,.065)+bridgeGlow*fascia*accent*.65;
  }
 }else if(hit.y>=30.){
  bool dark=darkBlock(floor(p.xz/BLOCK));
  vec3 lamp=dark?vec3(.39,.43,.49):avenueColor(p.z)*1.65;
  stone=hit.y>30.5?lamp:vec3(.054,.064,.088)*(.65+moonlight*.42);
 }else if(hit.y>=10.){
  vec2 block=floor(p.xz/BLOCK);
  int part=int(hit.y)-10;
  int lot=part/3,tier=part%3;
  vec2 slot=vec2(float(lot%2),float(lot/2));
  vec2 seed=block*2.+slot;
  vec2 lotCenter=(block+.5)*BLOCK+lotOffset(block,slot);
  Building b=buildingAt(block,slot);
  Tier section=facadeTier(b,tier);
  vec3 wall=mix(vec3(.039,.051,.089),vec3(.073,.035,.082),b.style);
  wall*=.47+.53*moonlight;
  stone=wall*(.89+.11*noise(p.xz*89.+p.y*41.));
  if(abs(n.y)<.15){
   if(iQuality==0&&travel>3.6){
    float horizontal=abs(n.x)>.5?p.z-lotCenter.y:p.x-lotCenter.x;
    vec2 uv=vec2(horizontal*8.,(p.y-section.bottom)*17.);
    vec2 pane=abs(fract(uv)-.5);
    float mask=1.-smoothstep(.22,.37,max(pane.x,pane.y));
    float occupancy=hash(floor(uv)+seed*13.);
    float note=iSpectrum[1].x;
    stone+=WARM*mask*smoothstep(.30,.78,occupancy)*(.18+.16*note);
   }else stone=windows(stone,p,n,seed,lotCenter,section,b.style,tier,iTraffic.z,travel);
   stone+=facadeNeon(p,n,seed,block,lotCenter,section,tier);
  }
  if(darkBlock(block)){
   float gray=dot(stone,vec3(.2126,.7152,.0722));
   stone=vec3(gray)*.41;
  }
 }else if(hit.y>=8.){
  bool zAxis=hit.y<8.5;
  vec2 corner=sign(at);
  float face=zAxis?n.z*corner.y:n.x*corner.x;
  float across=zAxis?abs(at.x)-.261:abs(at.y)-.262;
  float state=signalState(signalPhase(intersection),zAxis);
  stone=vec3(.025,.031,.038)*(.48+moonlight);
  if(face<-.65){
   for(int i=0;i<3;i++){
    float lens=float(i);
    vec2 delta=vec2(across,p.y-(.329-lens*.034));
    float d=length(delta);
    stone+=lensColor(lens)*(1.-smoothstep(.008,.013,d))*(lens==state?1.65:.095);
    if(lens==state)stone+=lensColor(lens)*exp(-d*88.)*.29;
   }
  }
 }else{
  if(hit.y==2.||hit.y==4.)stone=vec3(.039,.039,.058);
  else if(hit.y==3.){
   float path=1.-smoothstep(.044,.060,abs(mod(p.x+.6,2.4)-1.8));
   stone=mix(vec3(.018,.045,.042),vec3(.062,.038,.074),path);
  }else if(hit.y==5.)stone=vec3(.133,.085,.052);
  else if(hit.y==6.)stone=vec3(.024,.072,.073)*(.75+.25*noise(p.xz*31.+p.y*37.));
  else stone=vec3(.076,.087,.101);
  stone*=.55+moonlight*.65;
 }
 // Volumetric color is independent of the sky behind the opaque surfaces.
 vec3 streetHaze=mix(vec3(.024,.026,.075),vec3(.095,.019,.097),
                      .5+.5*sin(p.z*.31+p.x*.86));
 bool darkStreet=darkBlock(floor(p.xz/BLOCK));
 stone+=mix(avenueColor(p.z),vec3(.40),darkStreet?1.:0.)*streetLightPool(p)*.025;
 return mix(streetHaze,stone,exp(-travel*.067))+beams;
}

// Sidewalk silhouettes live in world space and are occluded by the nearest solid.
vec3 pedestrians(vec3 eye,vec3 ray,float depth,float time,vec3 city){
 if(abs(ray.x)<.001)return city;
 float nearest=depth;
 float street=round(eye.x/BLOCK)*BLOCK;
 float nextStreet=street+sign(ray.x)*BLOCK;
 for(int i=0;i<4;i++){
  float road=i<2?street:nextStreet;
  float sidewalk=road+(i%2==0?-.405:.405);
  float distance=(sidewalk-eye.x)/ray.x;
  if(distance<.21||distance>=nearest||distance>13.)continue;
  vec3 point=eye+ray*distance;
  float row=floor(point.z/BLOCK);
  for(int j=0;j<2;j++){
   vec2 id=vec2(row*2.+float(j),float(i)+road);
   float seed=hash(id+57.);
   float walk=fract(time*(.064+seed*.025)+seed);
   if(j==1)walk=1.-walk;
   float z=(row+.5)*BLOCK+(walk-.5)*1.48+(float(j)-.5)*.25;
   float side=point.z-z;
   float aa=min(.013,distance*1.4/iResolution.y);
   float gait=sin(time*8.5+seed*50.)*.032;
   float head=length(vec2(side,point.y-.158))-.021;
   float body=max(abs(side)-.029,max(.075-point.y,point.y-.139));
   float legs=max(min(abs(side-.014-gait),abs(side+.014+gait))-.009,max(.04-point.y,point.y-.078));
   float arms=max(min(abs(side-.032+gait*.42),abs(side+.032-gait*.42))-.007,max(.079-point.y,point.y-.128));
   float figure=min(min(head,body),min(legs,arms));
   float alpha=1.-smoothstep(-aa,aa,figure);
   alpha*=smoothstep(0.,.09,walk)*(1.-smoothstep(.91,1.,walk));
   if(alpha<=.001)continue;
   vec3 coat=mix(vec3(.12,.18,.28),vec3(.42,.20,.14),seed);
   vec3 pigment=point.y>.137?vec3(.37,.26,.20):point.y<.075?vec3(.043,.05,.065):coat;
   city=mix(city,pigment*(.55+.24*seed),alpha*exp(-distance*.05));
   nearest=distance;
  }
 }
 return city;
}
// Intersect fixed world-depth curtains. Drop positions remain anchored to each curtain.
float worldRain(vec3 eye,vec3 ray,float depth,float time){
 if(ray.z<=.01)return 0.;
 float rain=0.;
 for(int layer=0;layer<6;layer++){
  float sheet=floor(eye.z*1.6)+float(layer+1);
  float distance=(sheet/1.6-eye.z)/ray.z;
  if(distance<.30||distance>=depth)continue;
  vec3 world=eye+ray*distance;
  if(world.y<.035||world.y>3.4)continue;
  float lane=world.x*19.-world.y*1.05;
  float column=floor(lane);
  float seed=hash(vec2(column,sheet));
  if(seed<.67)continue;
  float falling=world.y*5.3+time*(8.2+seed*4.7)+hash(vec2(column+41.,sheet))*19.;
  float span=fract(falling);
  float aa=min(.18,fwidth(lane)*.62);
  float core=1.-smoothstep(.021,.029+aa,abs(fract(lane)-.5));
  float streak=smoothstep(.06,.25,span)*(1.-smoothstep(.44,.66,span));
  rain+=core*streak*smoothstep(.30,.68,distance)*exp(-distance*.41)*.11;
 }
 return rain;
}

${cameraGLSL}
void main(){
 vec2 uv=(2.*gl_FragCoord.xy-iResolution.xy)/iResolution.y;
 float z=iTraffic.y;
 vec3 ray=normalize(vec3(uv+cameraShift(z),1.46));
 vec3 lights;
 float depth;
 vec3 eye=cameraEye(z);
 vec3 city=renderCity(eye,ray,lights,depth);
 city=pedestrians(eye,ray,depth,iTraffic.x,city);
 city+=vec3(.47,.62,.78)*worldRain(eye,ray,depth,iTraffic.x);
 outputLights=vec4(1.-exp(-lights*1.4*iCityTuning.y),1.);
 float encodedDepth=log2(1.+16.*depth)/log2(1.+16.*FAR);
 outputColor=vec4(pow(1.-exp(-city*1.30*iCityTuning.x),vec3(.83)),encodedDepth);
}
`;
if (!s.surface) {
  const canvas = s.linked?.canvas ?? document.createElement('canvas');
  const gl = canvas.getContext('webgl2',{antialias:false,depth:false});
  if (!gl) throw new Error('WebGL 2 indisponível.');
  const program = s.linked?.program ?? gl.createProgram();
  const compile = (kind, code, target=program) => {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (target!==program && !gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const error = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(error);
    }
    gl.attachShader(target, shader);
    gl.deleteShader(shader);
  };
  const vertex=`#version 300 es
void main(){
  vec2 corner=vec2(float((gl_VertexID << 1) & 2),float(gl_VertexID & 2));
  gl_Position=vec4(corner*2.0-1.0,0.0,1.0);
}`;
  try {
    if(!s.linked){
      const parallel=s.preparing && gl.getExtension('KHR_parallel_shader_compile');
      compile(gl.VERTEX_SHADER,vertex);
      compile(gl.FRAGMENT_SHADER, fragment);
      gl.linkProgram(program);
      if(s.preparing){
        s.linked={canvas,program,gl,parallel};
        s.dispose=()=>gl.getExtension('WEBGL_lose_context')?.loseContext();
        return;
      }
    }
    delete s.linked;
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  } catch (error) {
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    throw error;
  }
  const screenPass=(source)=>{
    const pass=gl.createProgram();
    compile(gl.VERTEX_SHADER,vertex,pass);
    compile(gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;
uniform sampler2D first,second;
uniform float persistence,cameraZ,shutterTravel;
uniform int quality;
out vec4 color;
${source}`,pass);
    gl.linkProgram(pass);
    if(!gl.getProgramParameter(pass,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pass));
    return {program:pass,first:gl.getUniformLocation(pass,'first'),
      second:gl.getUniformLocation(pass,'second'),
      persistence:gl.getUniformLocation(pass,'persistence'),
      cameraZ:gl.getUniformLocation(pass,'cameraZ'),
      shutterTravel:gl.getUniformLocation(pass,'shutterTravel'),quality:gl.getUniformLocation(pass,'quality')};
  };
  const exposure=screenPass(`
void main(){
 ivec2 pixel=ivec2(gl_FragCoord.xy);
 vec3 light=texelFetch(first,pixel,0).rgb;
 vec3 history=texelFetch(second,pixel,0).rgb;
 color=vec4(max(light,history*persistence-.002),1.);
}`);
  const composite=screenPass(`
${cameraGLSL}
vec3 hotWindow(vec2 uv){
 vec3 rgb=texture(first,uv).rgb;
 float level=max(rgb.r,max(rgb.g,rgb.b));
 return rgb*smoothstep(.79,.995,level);
}
void main(){
 vec2 size=vec2(textureSize(first,0));
 vec2 uv=gl_FragCoord.xy/size;
 vec4 center=texture(first,uv);
 if(quality<=1){
  vec3 lamps=texture(second,uv).rgb;
  color=vec4(1.-(1.-center.rgb)*(1.-lamps),1.);
  return;
 }
 float depth=(exp2(center.a*log2(385.))-1.)/16.;
 vec2 screen=(2.*gl_FragCoord.xy-size)/size.y;
 vec3 ray=normalize(vec3(screen+cameraShift(cameraZ),1.46));
 float earlier=cameraZ-shutterTravel;
 vec3 previous=ray*depth+cameraEye(cameraZ)-cameraEye(earlier);
 vec2 previousScreen=previous.xy*(1.46/max(previous.z,.045))-cameraShift(earlier);
 vec2 velocity=(previousScreen-screen)*.5*size.y;
 float pixelTravel=length(velocity);
 vec3 scene=center.rgb;
 // Subpixel motion contributes no visible shutter trail.
 if(pixelTravel>1.){
  vec2 smear=velocity/size*min(1.,size.y*.034/pixelTravel);
  vec2 margin=vec2(.5)/size;
  scene*=1.7;
  float total=1.7;
  int taps=quality>=3?8:4;
  for(int tap=0;tap<taps;tap++){
   float t=(float(tap)+.5)/float(taps)-.5;
   vec4 sampleColor=texture(first,clamp(uv+smear*t,margin,1.-margin));
   float depthWeight=mix(.24,1.,exp(-abs(center.a-sampleColor.a)*15.));
   float weight=depthWeight*(1.-abs(t)*.85);
   scene+=sampleColor.rgb*weight;
   total+=weight;
  }
  scene/=total;
 }
 vec3 glare=vec3(0.);
 for(int tap=0;tap<8&&quality>=3;tap++){
  float angle=float(tap)*.785398;
  vec2 direction=vec2(cos(angle),sin(angle))*size.y/size*vec2(1.65,.77);
  glare+=hotWindow(uv+direction*.010)*.24;
  glare+=hotWindow(uv+direction*.026)*.10;
 }
 vec3 lamps=texture(second,uv).rgb;
 // Reuse the eight bright-window pairs as an elliptical aperture.
 float distanceHaze=smoothstep(3.,22.,depth);
 scene=mix(scene,vec3(.15,.095,.24),distanceHaze*.16);
 glare*=mix(vec3(.94,.94,1.),vec3(1.12,.89,1.22),distanceHaze);
 vec3 base=1.-(1.-scene)*exp(-glare*.92);
 color=vec4(1.-(1.-base)*(1.-lamps),1.);
}`);
  const makeTarget=(count)=>({
    framebuffer:gl.createFramebuffer(),
    textures:Array.from({length:count},()=>gl.createTexture()),
  });
  const scene=makeTarget(2),history=[makeTarget(1),makeTarget(1)];
  const targets=[scene,...history];
  const resize=(width,height)=>{
    for(const target of targets){
      gl.bindFramebuffer(gl.FRAMEBUFFER,target.framebuffer);
      const attachments=target.textures.map((texture,index)=>{
        gl.bindTexture(gl.TEXTURE_2D,texture);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
        const attachment=gl.COLOR_ATTACHMENT0+index;
        gl.framebufferTexture2D(gl.FRAMEBUFFER,attachment,gl.TEXTURE_2D,texture,0);
        return attachment;
      });
      gl.drawBuffers(attachments);
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){
        throw new Error('Não foi possível preparar a camada dos faróis.');
      }
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
  };
  const drawPass=(pass,first,second)=>{
    gl.useProgram(pass.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D,first);
    gl.uniform1i(pass.first,0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D,second);
    gl.uniform1i(pass.second,1);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.activeTexture(gl.TEXTURE0);
  };
  let front=0,lastWidth=0,lastHeight=0;
  const updateExposure=(width,height,dt,quality)=>{
    if(lastWidth!==width||lastHeight!==height){
      resize(width,height);
      lastWidth=width;
      lastHeight=height;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,scene.framebuffer);
    gl.useProgram(program);
    gl.drawArrays(gl.TRIANGLES,0,3);
    if(quality===0){gl.bindFramebuffer(gl.FRAMEBUFFER,null);return;}
    const next=1-front;
    gl.bindFramebuffer(gl.FRAMEBUFFER,history[next].framebuffer);
    gl.useProgram(exposure.program);
    gl.uniform1f(exposure.persistence,Math.exp(-dt/.052));
    drawPass(exposure,scene.textures[1],history[front].textures[0]);
    front=next;
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  };
  const renderScene=(cameraZ,shutterTravel,quality)=>{
    gl.useProgram(composite.program);
    gl.uniform1f(composite.cameraZ,cameraZ);
    gl.uniform1f(composite.shutterTravel,shutterTravel);
    gl.uniform1i(composite.quality,quality);
    drawPass(composite,scene.textures[0],quality===0?scene.textures[1]:history[front].textures[0]);
  };
  const resolution = gl.getUniformLocation(program, 'iResolution');
  const traffic=gl.getUniformLocation(program,'iTraffic');
  const cars=gl.getUniformLocation(program,'iCars');
  const carTiles=gl.getUniformLocation(program,'iCarTiles');
  const dataTexture=(unit,format,width,height)=>{
    const texture=gl.createTexture();
    gl.activeTexture(unit);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texStorage2D(gl.TEXTURE_2D,1,format,width,height);
    return texture;
  };
  const carData=dataTexture(gl.TEXTURE2,gl.RGBA32F,carCount,2);
  const tileData=dataTexture(gl.TEXTURE3,gl.R16UI,carCount+1,tileColumns*tileRows);
  gl.activeTexture(gl.TEXTURE0);
  const uploadCars=(data,tiles)=>{
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D,carData);
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,carCount,2,gl.RGBA,gl.FLOAT,data);
    gl.uniform1i(cars,2);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D,tileData);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT,2);
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,carCount+1,tileColumns*tileRows,
                     gl.RED_INTEGER,gl.UNSIGNED_SHORT,tiles);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
    gl.uniform1i(carTiles,3);
    gl.activeTexture(gl.TEXTURE0);
  };
  s.surface = {canvas, gl, program, resolution, traffic, uploadCars, updateExposure, drawComposite:renderScene};
  s.dispose = () => {
    canvas.remove();
    gl.deleteTexture(carData);
    gl.deleteTexture(tileData);
    for(const pass of [program,exposure.program,composite.program])gl.deleteProgram(pass);
    for(const target of targets){
      gl.deleteFramebuffer(target.framebuffer);
      for(const texture of target.textures)gl.deleteTexture(texture);
    }
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
const {canvas, gl, program, resolution, drawComposite} = s.surface;
const scale=a.shaderScale??1;
const effectProgram=s.surface.program;
gl.useProgram(effectProgram);
s.effectQuality??=gl.getUniformLocation(effectProgram,'iQuality');
gl.uniform1i(s.effectQuality,a.shaderTier??3);
const width = Math.max(1, Math.round(p.width * scale));
const height = Math.max(1, Math.round(p.height * scale));
if (canvas.width !== width) canvas.width = width;
if (canvas.height !== height) canvas.height = height;
gl.viewport(0, 0, width, height);
gl.useProgram(program);
gl.uniform3f(resolution, width, height, 1);
s.cityTuningUniform??=gl.getUniformLocation(program,'iCityTuning');
gl.uniform2f(s.cityTuningUniform,(a.presetParams?.cityExposure??1),(a.presetParams?.neonLight??1));
const audio=window.avsShaderUniforms(a,s,s.surface);
const dt=Math.max(.001,Math.min(.1,a.dt||1/60));
const audioDt=Math.max(0,Math.min(.1,a.analysisDt??dt));
const beamAccent=s.beamAccent??=new Float32Array(3);
for(let band=0;band<beamAccent.length;band++){
 const target=audio.attack[band];
 const duration=target>beamAccent[band]?.065:.24;
 beamAccent[band]+=(target-beamAccent[band])*(1-Math.exp(-audioDt/duration));
}
gl.uniform3fv(s.surface.audioUniforms.iAttack,beamAccent);
const tileStride=carCount+1;
if(!s.city)s.city={
 ambient:0,cameraZ:0,flow:.76,cars:[],lanes:new Map(),turning:new Set(),
 data:new Float32Array(carCount*8),tiles:new Uint16Array(tileStride*tileColumns*tileRows),
};
const city=s.city;
const laneKey=(axis,dir,road)=>road*4+axis*2+(dir===1?1:0);
const moveToLane=(car,axis,dir,road)=>{
 if(car.lane){
  car.lane.delete(car);
  if(!car.lane.size)city.lanes.delete(laneKey(car.axis,car.dir,car.road));
 }
 car.axis=axis;car.dir=dir;car.road=road;
 const key=laneKey(axis,dir,road);
 let lane=city.lanes.get(key);
 if(!lane){lane=new Set();city.lanes.set(key,lane);}
 car.lane=lane;
 lane.add(car);
};
if(!city.cars.length){
 for(let i=0;i<carCount;i++){
  const longitudinal=i<168,dir=i%2===0?1:-1;
  const row=longitudinal?Math.floor(i/24):Math.floor((i-168)/14);
  const road=longitudinal?row-3:row-2;
  const slot=longitudinal?i%24:(i-168)%14;
  const car={id:i,
   x:longitudinal?road*2.4-dir*.105:-12+slot*1.85+(row%3)*.38,
   z:longitudinal?-4+slot*1.12+(row%3)*.37:road*2.4+dir*.105,
   speed:0,turn:null,turns:0};
  moveToLane(car,longitudinal?0:1,dir,road);
  city.cars.push(car);
 }
}
const carHeading=(car)=>car.turn?car.heading:car.axis===0?(car.dir===1?0:Math.PI):car.dir*Math.PI/2;
for(const car of city.cars){
 car.previousX=car.x;
 car.previousZ=car.z;
 car.previousHeading=carHeading(car);
}
const targetFlow=.66;
city.flow+=(targetFlow-city.flow)*(1-Math.exp(-dt/2.5));
const cameraSpeed=.29;
const ambientRate=6.8;
const cityDt=dt;
const steps=Math.ceil(cityDt/.085),step=cityDt/steps;
const inertia=1-Math.exp(-step*4.);
city.cameraZ+=dt*cameraSpeed;
city.ambient+=dt*ambientRate;
const curveLength=.32;
const laneOffset=.105;
const turnDuration=.30;
const turnStep=dt/(steps*turnDuration);
for(let sub=0;sub<steps;sub++){
 for(const car of city.cars){
  if(car.turn)continue;
  if(car.axis===0&&(car.z<city.cameraZ-5||car.z>city.cameraZ+25)){
   const boundary=city.cameraZ+(car.dir<0?23:-4);
   let entry=boundary;
   for(const other of car.lane){
    if(other!==car&&Math.abs(other.z-boundary)<1.25){
     entry=car.dir>0?Math.min(entry,other.z-.27):Math.max(entry,other.z+.27);
    }
   }
   car.z=entry;car.speed=0;
  }else if(car.axis===1){
   if(car.z<city.cameraZ-5){
    const road=Math.ceil((city.cameraZ+10)/2.4)+car.id%7;
    moveToLane(car,car.axis,car.dir,road);
    car.z=road*2.4+car.dir*.105;
    car.speed=0;
   }
   if(car.x>15||car.x<-15){
    const boundary=-car.dir*14;
    let entry=boundary;
    for(const other of car.lane){
     if(other!==car&&Math.abs(other.x-boundary)<1.25){
      entry=car.dir>0?Math.min(entry,other.x-.27):Math.max(entry,other.x+.27);
     }
    }
    car.x=entry;car.speed=0;
   }
  }
 }
 for(const car of city.cars){
  if(car.turn){
   const turn=car.turn;
   turn.progress=Math.min(1,turn.progress+turnStep);
   const t=turn.progress,u=1-t;
   car.x=u*u*turn.x0+2*u*t*turn.cx+t*t*turn.x1;
   car.z=u*u*turn.z0+2*u*t*turn.cz+t*t*turn.z1;
   car.heading=Math.atan2(u*(turn.cx-turn.x0)+t*(turn.x1-turn.cx),
                          u*(turn.cz-turn.z0)+t*(turn.z1-turn.cz));
   if(t===1){
    moveToLane(car,turn.axis,turn.dir,turn.road);
    city.turning.delete(turn.intersection);
    car.turn=null;car.turns++;
   }
   continue;
  }
  const position=car.axis===0?car.z:car.x;
  const cross=car.dir>0?Math.floor((position+.00001)/2.4)+1:Math.ceil((position-.00001)/2.4)-1;
  let target=city.flow*(.85+(car.id%5)*.065),limit=Infinity;
  for(const other of car.lane){
   if(other===car)continue;
   const gap=((car.axis===0?other.z:other.x)-position)*car.dir;
   if(gap>0){limit=Math.min(limit,Math.max(0,gap-.24));target=Math.min(target,Math.max(0,(gap-.24)*3.));}
  }
  const ix=car.axis===0?car.road:cross,iz=car.axis===0?cross:car.road;
  const variation=((ix*13+iz*19)%11+11)%11-5;
  const period=12+variation*.085;
  const offset=ix*.61+iz*.83+variation*.16;
  const phase=(((city.ambient/ambientRate+offset)%period+period)%period)*12/period;
  const greenStart=car.axis===0?0:6;
  const approach=(cross*2.4-position)*car.dir;
  if(approach>=curveLength&&!(phase>=greenStart&&phase<greenStart+4.8)){
   const stop=Math.max(0,approach-curveLength-.012);
   limit=Math.min(limit,stop);
   target=Math.min(target,stop*3);
  }
  car.speed+=(target-car.speed)*inertia;
  const distance=Math.min(car.speed*step,limit);
  if(distance<car.speed*step*.5)car.speed=0;
  const entry=(cross*2.4-position)*car.dir-curveLength;
  const turnChoice=((car.id*7+cross*3+car.road*5+car.turns*9)%19+19)%19;
  if(entry>=0&&distance>=entry&&turnChoice<5){
   const axis=1-car.axis,dir=turnChoice<3?car.dir:-car.dir;
   const dx=car.axis===1?car.dir:0,dz=car.axis===0?car.dir:0;
   const nextX=axis===1?dir:0,nextZ=axis===0?dir:0;
   const x=(car.axis===0?car.road:cross)*2.4;
   const z=(car.axis===0?cross:car.road)*2.4;
   const intersection=(x/2.4)+'/'+(z/2.4);
   const outgoing=city.lanes.get(laneKey(axis,dir,cross));
   let occupied=city.turning.has(intersection);
   if(outgoing)for(const other of outgoing){
    if(Math.abs((axis===0?other.z-z:other.x-x)-dir*curveLength)<.26){occupied=true;break;}
   }
   if(!occupied){
    city.turning.add(intersection);
    // Retain the incoming lane until the turn is complete so following cars queue.
    car.turn={progress:0,axis,dir,road:cross,intersection,
     x0:x-dx*curveLength-dz*laneOffset,z0:z-dz*curveLength+dx*laneOffset,
     cx:x-(dz+nextZ)*laneOffset,cz:z+(dx+nextX)*laneOffset,
     x1:x+nextX*curveLength-nextZ*laneOffset,z1:z+nextZ*curveLength+nextX*laneOffset};
    car.x=car.turn.x0;car.z=car.turn.z0;
    car.heading=Math.atan2(dx,dz);
    continue;
   }
  }
  if(car.axis===0)car.z+=car.dir*distance;else car.x+=car.dir*distance;
 }
}
const eyeX=.011+(a.presetParams?.cityLateralSway??.033)*Math.sin(city.cameraZ*.54);
const eyeY=.167+(a.presetParams?.cityVerticalSway??.005)*Math.sin(city.cameraZ*5);
const yaw=(a.presetParams?.cityHeadingSway??.064)*Math.cos(city.cameraZ*.43);
const aspect=width/height;
const tiles=city.tiles;
for(let row=0;row<tileColumns*tileRows;row++)tiles[row*tileStride]=0;
for(let i=0;i<carCount;i++){
 const car=city.cars[i];
 const heading=carHeading(car);
 const dx=car.x-eyeX,dz=car.z-city.cameraZ;
 const moveX=car.previousX-car.x,moveZ=car.previousZ-car.z;
 const distanceSquared=moveX*moveX+moveZ*moveZ;
 // Recycled vehicles have no path connecting their exit and re-entry.
 const swept=distanceSquared>.000002&&distanceSquared<.30;
 const oldX=swept?dx+moveX:dx,oldZ=swept?dz+moveZ:dz;
 const previous=(carCount+i)*4,current=i*4;
 city.data[current]=car.x;
 city.data[current+1]=car.z;
 city.data[current+2]=heading;
 city.data[current+3]=car.speed;
 city.data[previous]=car.previousX;
 city.data[previous+1]=car.previousZ;
 city.data[previous+2]=car.previousHeading;
 city.data[previous+3]=swept?1:0;
 const nearest=Math.min(dz,oldZ)-.16,farthest=Math.max(dz,oldZ)+.16;
 if(farthest<=.015||nearest>=24)continue;
 const near=Math.max(.015,nearest),far=farthest;
 const left=Math.min(dx,oldX)-.16,right=Math.max(dx,oldX)+.16;
 const u0=(1.46*left/(left<0?near:far)-yaw)/aspect;
 const u1=(1.46*right/(right>0?near:far)-yaw)/aspect;
 const v0=-1.46*eyeY/near-.075,v1=1.46*(.116-eyeY)/far-.075;
 if(u1<-1||u0>1||v1<-1||v0>1)continue;
 const x0=Math.max(0,Math.floor((u0*.5+.5)*tileColumns));
 const x1=Math.min(tileColumns-1,Math.floor((u1*.5+.5)*tileColumns));
 const y0=Math.max(0,Math.floor((v0*.5+.5)*tileRows));
 const y1=Math.min(tileRows-1,Math.floor((v1*.5+.5)*tileRows));
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
  const start=(y*tileColumns+x)*tileStride;
  const index=++tiles[start];
  tiles[start+index]=i;
 }
}
gl.uniform4f(s.surface.traffic,city.ambient/ambientRate,city.cameraZ,city.ambient,0);
s.surface.uploadCars(city.data,tiles);

const quality=a.shaderTier??3;
s.surface.updateExposure(width,height,dt,quality);
const shutterTravel=cameraSpeed*.014;
s.surface.renderScene=()=>drawComposite(city.cameraZ,shutterTravel,quality);
if (a.drawFinishedShader) a.drawFinishedShader(s.surface,width,height,a,'shader-neon-district');
else s.surface.renderScene();
if (a.directWebGL && a.presentWebGL) a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas, 0, 0, p.width, p.height);
