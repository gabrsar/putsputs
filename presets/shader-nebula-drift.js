// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Original cosmic landscape: emission gas, occulting dust, layered stars and spectral ionization.
function nebulaPath(z) {
  return [
    .56 * Math.sin(z * .63) + .19 * Math.sin(z * 1.29),
    .36 * Math.sin(z * .85 + .4) + .12 * Math.sin(z * 1.38)
  ];
}

function makeStar(region, birth, flight, aspect, far, id, seed) {
  // Fresh world positions are deterministic for a preset seed.
  let state = ((Number(seed) || 0) + Math.imul(id + 1, 0x9e3779b9)) >>> 0;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const desiredDepth = far ? 2.76 + random() * .57 : 1.35 + random() * .94;
  const sheet = Math.round((flight + desiredDepth - .72) / .27);
  const z = .72 + sheet * .27;
  const depth = z - flight;
  const here = nebulaPath(flight);
  const ahead = nebulaPath(flight + 1.42);
  const x = (random() - .5) * 1.46 * aspect;
  const y = x * .29 + (random() - .5) * .69;
  const position = [
    here[0] + (x + (ahead[0] - here[0]) * .42) * depth,
    here[1] + (y + (ahead[1] - here[1]) * .42) * depth,
    z
  ];
  const radius = .55 + 1.67 * Math.pow(random(), 2.45);
  const temperature = 2900 + 31100 * Math.pow(random(), 2.55);
  return {region, id, position, birth, radius, temperature,
    passSide: x < 0 ? 1 : -1, boostAt: -Infinity};
}

function addStarHeat(parcels, star, deposit, hardness, variance) {
  const [x, y, z] = star.position;
  const parcel = parcels.find(p => p.starId === star.id && Math.hypot(p.x - x, p.y - y) < .24);
  if (parcel) {
    parcel.hardness = (parcel.hardness * parcel.energy + hardness * deposit) /
      (parcel.energy + deposit);
    parcel.energy = Math.min(3.25, parcel.energy + deposit);
    return;
  }
  if (parcels.length >= 16) {
    let coolest = 0;
    for (let i = 1; i < parcels.length; i++) {
      if (parcels[i].energy < parcels[coolest].energy) coolest = i;
    }
    parcels.splice(coolest, 1);
  }
  parcels.push({starId: star.id, x, y, z, energy: deposit, radiance: 0, excavated: 0, hardness, variance});
}

const fragment = `#version 300 es
precision highp float;
uniform int iQuality;
uniform vec4 iLook;
bool hasOption(int id){return (int(iLook.x)&(1<<(id-1)))!=0;}
uniform vec3 iResolution,iBands,iAttack;
uniform int iVolumePass;
uniform sampler2D iVolume;
uniform float iTime,iMotion,iSkyTime;
uniform vec4 iPhrase,iJourney,iEvents[8],iSpectrum[3],iShapeSpectrum[3];
uniform vec4 iLocalStars[24],iCamera;
uniform vec3 iStarLight[24];
uniform float iFlight;
uniform vec4 iHeat[16];
uniform vec3 iHeatShape[16];
uniform int iHeatCount;
out vec4 outputColor;
const float sheetSpacing=.27;
const float firstSheet=.72;
const float firstStar=.76;
const float starSpacing=3.12;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 id=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(id),hash(id+vec2(1.,0.)),f.x),mix(hash(id+vec2(0.,1.)),hash(id+1.),f.x),f.y);}
float gas(vec2 p){return noise(p)*.58+noise(p*2.13+7.7)*.29+noise(p*4.67+19.3)*.13;}
float band(int n){return iSpectrum[n/4][n%4];}
float shapeBand(int n){return iShapeSpectrum[n/4][n%4];}
vec3 stellarTint(float h){return mix(mix(vec3(.40,.62,1.),vec3(.91,.94,1.),smoothstep(.0,.75,h)),vec3(1.,.64,.31),smoothstep(.88,1.,h));}
vec3 stars(vec2 p,float scale,float threshold,float seed,float pixelWidth){
 vec2 grid=p*scale,id=floor(grid),cell=fract(grid);
 float h=hash(id+seed);
 if(h<threshold)return vec3(0.);
 float h2=hash(id+seed+49.);
 vec2 center=vec2(hash(id+seed+11.),hash(id+seed+21.))*.64+.18;
 vec2 offset=(cell-center)/scale;
 float distanceSquared=dot(offset,offset);
 float size=mix(.00048,.0016,pow(h2,8.));
 float aa=.8*pixelWidth;
 float haloRadius=size*3.7+aa;
 float cutoff=haloRadius*8.;
 if(distanceSquared>=cutoff*cutoff)return vec3(0.);
 float coreRadius=size+aa;
 float core=exp(-distanceSquared/(coreRadius*coreRadius));
 float halo=exp(-sqrt(distanceSquared)/haloRadius)*.075;
 float shimmer=.95+.05*sin(iSkyTime*(.19+h*.11)+h2*21.);
 return stellarTint(h2)*(core+halo)*shimmer;
}
vec2 skyRotate(vec2 p,float angle){
 float c=cos(angle),s=sin(angle);
 return vec2(c*p.x-s*p.y,s*p.x+c*p.y);
}
vec3 galacticDisk(vec2 p,float size,float inclination,float tilt,float epoch,float signature){
 vec2 disk=skyRotate(p,-tilt)/vec2(size,size*inclination);
 float radius=length(disk);
 if(radius>=1.84)return vec3(0.);
 float envelope=1.-smoothstep(.89,1.84,radius);
 float speed=mix(.87,.38,smoothstep(.09,1.35,radius));
 float angle=atan(disk.y,disk.x+.000001)-epoch*speed+signature;
 vec2 material=vec2(cos(angle),sin(angle))*radius;
 float mottling=noise(material*7.8+vec2(signature,9.3));
 float knots=noise(material*19.3+vec2(13.0,signature));
 float phase=2.*angle+2.53*log(radius+.08)+(mottling-.5)*.90;
 float arms=smoothstep(.21,.96,.5+.5*cos(phase));
 float winding=smoothstep(.09,.36,radius)*exp(-radius*1.14);
 float uneven=.50+.5*smoothstep(-.63,.77,sin(angle-.32)+mottling*.32);
 float lanes=smoothstep(.58,.94,.5+.5*cos(phase-.83))*smoothstep(.19,.81,mottling);
 float wisps=arms*winding*uneven*(.56+knots*.44)*(1.-lanes*.48);
 float haze=.016*exp(-radius*2.6);
 float bulge=.192*exp(-radius*7.3)+.056*exp(-radius*3.4);
 vec3 young=vec3(.49,.64,.88)*(.249*wisps+haze);
 vec3 old=vec3(1.,.78,.58)*bulge;
 vec3 clusters=vec3(.68,.79,1.)*pow(knots,8.)*arms*winding*.19;
 return envelope*(young+old+clusters);
}
vec3 distantSky(vec2 sky,float pixelWidth){
 float epoch=iSkyTime*.018;
 vec2 cells=sky*6.;
 // A disk spans at most 1.84 * .028 * 6 = .31 cells from its center.
 // Only the nearest two cells on each axis can contribute.
 vec2 id=floor(cells-.5);
 vec3 light=vec3(0.);
 for(int x=0;x<=1;x++)for(int y=0;y<=1;y++){
  vec2 cell=id+vec2(float(x),float(y));
  float seed=hash(cell+38.);
  if(seed<.84)continue;
  vec2 position=(cell+vec2(hash(cell+17.),hash(cell+41.)))/6.;
  light+=galacticDisk(sky-position,mix(.010,.028,seed),.78,seed*6.28,epoch,seed*12.)*.16;
 }
 // The star fields retain their sky coordinates as the camera pans.
 light+=stars(sky,119.,.992,27.,pixelWidth)*.62;
 light+=stars(sky+vec2(.031,-.013),73.,.985,83.,pixelWidth)*.85;
 if(hasOption(2)){
  float aspect=iResolution.x/iResolution.y;
  light+=galacticDisk(sky-vec2(-min(.52,aspect*.42),.22),.23,.49,.44,epoch,41.)*1.46;
  light+=galacticDisk(sky-vec2(min(.57,aspect*.50),-.29),.16,.65,-.83,epoch,73.)*1.30;
 }
 return light;
}
vec3 ringedPlanet(vec3 background,vec2 sky,float pixelWidth){
 float aspect=iResolution.x/iResolution.y;
 vec2 center=vec2(min(.55,aspect*.42)+.11*sin(iSkyTime*.042),.26);
 vec2 p=(sky-center)/.245;
 float radius=length(p);
 if(radius>2.7)return background;

 vec2 plane=vec2(.95*p.x+.31*p.y, -.31*p.x+.95*p.y);
 float orbit=length(plane*vec2(1.,3.8));
 float aa=pixelWidth/.245;
 float rings=smoothstep(1.3-aa,1.34+aa,orbit)*(1.-smoothstep(2.18-aa,2.23+aa,orbit));
 float gap=1.-.86*exp(-pow((orbit-1.78)*40.,2.));
 float strata=.72+.28*sin(orbit*52.+noise(plane*6.)*.7);
 vec3 ringLight=vec3(.83,.61,.39)*.84*strata;
 float ringAlpha=rings*gap*.74;
 vec3 scene=mix(background,ringLight,ringAlpha);

 float disk=1.-smoothstep(1.-aa,1.+aa,radius);
 if(disk>0.){
  vec3 normal=vec3(p,sqrt(max(0.,1.-dot(p,p))));
  float daylight=smoothstep(-.13,.45,dot(normal,normalize(vec3(-.77,.4,.35))));
  float latitude=dot(normal,vec3(-.29,.92,.18));
  float clouds=.5+.5*sin(latitude*31.+1.5*noise(normal.xy*5.+vec2(iSkyTime*.05,0.)));
  vec3 gas=mix(vec3(.16,.42,.50),vec3(.69,.45,.24),clouds);
  float limb=pow(1.-normal.z,3.)*daylight;
  vec3 planet=vec3(.008,.012,.032)+gas*(.10+.64*daylight)+vec3(.23,.48,.65)*limb;
  scene=mix(scene,planet,disk);
  if(plane.y<0.)scene=mix(scene,ringLight,ringAlpha*disk);
 }
 return scene;
}
struct SliceImpact {
 vec2 push;
 vec3 wind;
 vec2 ion;
 vec3 stars;
 vec3 solarMatter;
};
void accumulateWind(inout SliceImpact slice,vec2 push,vec3 wind){
 slice.push+=push;
 slice.wind+=(1.-slice.wind)*wind;
}
void sceneImpacts(vec2 ray,vec3 camera,float nextSheet,out SliceImpact slices[12],out vec3 foregroundStars){
 foregroundStars=vec3(0.);
 for(int j=0;j<12;j++)slices[j]=SliceImpact(vec2(0.),vec3(0.),vec2(0.),vec3(0.),vec3(0.));

 for(int j=0;j<24;j++){
  vec4 star=iLocalStars[j];
  if(star.w<0.)continue;
  vec2 delta=ray-star.xy;
  float d2=dot(delta,delta);
  if(iQuality<=1&&d2>.055)continue;
  float depth=firstSheet+star.z*sheetSpacing-camera.z;

  int layer=int(star.z-nextSheet);
  bool hosted=layer>=0&&layer<12;
  float region=floor(star.w);
  float alpha=fract(star.w)*2.;
  vec3 properties=iStarLight[j];
  float boost=properties.x;
  float apparent=mix(1.61,.88,smoothstep(.22,2.4,depth));
  float baseCore=.0064*properties.y*apparent;
  float maxHalo=baseCore*(1.44+.5*boost)*18.;
  if(d2>=maxHalo*maxHalo&&d2*depth*depth>1.6)continue;
  float level=min(1.,smoothstep(.027,.69,shapeBand(int(region)))+boost*.83);
  float core=baseCore*(1.+.44*level+.5*boost);
  float haloLimit=core*18.;
  if(d2>=haloLimit*haloLimit&&d2*depth*depth>1.6)continue;
  float temperature=properties.z;
  vec3 amber=mix(vec3(1.,.34,.18),vec3(1.,.93,.83),smoothstep(2700.,6900.,temperature));
  vec3 tint=mix(amber,vec3(.55,.73,1.),smoothstep(7000.,25000.,temperature));
  if(d2<haloLimit*haloLimit){
   float d=sqrt(d2);
   float light=1.-smoothstep(core*.24,core+1./iResolution.y,d);
   float halo=exp(-d/(core*2.45))*(1.-smoothstep(core*10.,haloLimit,d));
   light+=(.21+.20*level)*halo;
   light*=smoothstep(.075,.20,depth);
   float audioLevel=smoothstep(.027,.69,band(int(region)));
   vec3 starlight=tint*light*alpha*(.48+.64*audioLevel+1.24*boost);
   float front=hosted?1.-smoothstep(.74,1.04,depth):1.;
   foregroundStars+=starlight*front;
   if(hosted)slices[layer].stars+=starlight*(1.-front);
  }

  // The star injects emitting wind along the same path that displaces the gas.
  if(hosted&&level>.002){
   float angle=.64+1.35*(hash(vec2(float(j)+17.8,star.z))-.5);
   vec2 axis=vec2(cos(angle),sin(angle)),side=vec2(-axis.y,axis.x);
   vec2 fromStar=delta*depth;
   float along=dot(fromStar,axis);
   float reach=mix(.20,.79,level)*mix(1.,.68,region/11.)*(1.+boost*.18);
   float width=mix(.09,.27,level)*mix(1.,.68,region/11.);
   float crosswind=dot(fromStar,side)-.26*along*along;
   vec2 plume=vec2((along-reach*.39)/reach,crosswind/width);
   float circularRadius=mix(.14,.32,level);
   float pulseRadius=dot(fromStar,fromStar)/(circularRadius*circularRadius);
   if(pulseRadius<1.3){
    float circularPulse=exp(-pulseRadius*2.6)*(1.-smoothstep(.65,1.3,pulseRadius));
    slices[layer].solarMatter+=tint*circularPulse*level*alpha*(.12+boost*.38);
   }
   float envelope=(1.-smoothstep(.065,1.,dot(plume,plume)))*.24;
   float gust=level*envelope*alpha*.47;
   if(gust>.001){
    float filament=noise(vec2(along*11.-iTime*(.70+.47*region/11.),crosswind*24.+float(j)));
    float strand=exp(-plume.y*plume.y*2.8)*mix(.34,1.,filament);
    vec3 plasmaTint=mix(tint,vec3(.42,.76,.95),.32);
    slices[layer].solarMatter+=plasmaTint*gust*(.15+.43*strand);
    accumulateWind(slices[layer],axis*gust*.35,vec3(gust,gust*.28,0.));
   }
  }
 }

 // Advected heat parcels belong to a single cloud sheet, beyond the visible flash.
 for(int j=0;j<16;j++){
  if(j>=iHeatCount||j>=8+4*iQuality)break;
  vec4 parcel=iHeat[j];
  int layer=int(round((parcel.z-firstSheet)/sheetSpacing-nextSheet));
  if(layer<0||layer>=12)continue;
  float depth=parcel.z-camera.z;
  vec2 delta=camera.xy+ray*depth-parcel.xy;
  vec3 shape=iHeatShape[j]; // variance, spectral hardness and accumulated erosion
  float distanceSquared=dot(delta,delta);
  float distanceInParcel=distanceSquared/max(.008,shape.x*.62);
  if(distanceInParcel>=7.5)continue;
  float turbulence=.78+.34*noise(delta*9.+parcel.xy*6.);
  float spread=exp(-distanceInParcel*turbulence)*(1.-smoothstep(3.8,7.5,distanceInParcel));
  vec2 emission=vec2(spread,spread*spread*(.36+.64*shape.y));
  float thermalPressure=spread*(1.-exp(-parcel.w));
  slices[layer].push+=vec2(.032,.043)*thermalPressure;
  slices[layer].ion+=emission*parcel.w;
  float erosion=shape.z*spread*.46;
  slices[layer].wind.x+=(1.-slices[layer].wind.x)*erosion;
 }


}
vec3 compactNebula(vec2 ray,vec2 sky,vec3 camera,float nextSheet,float flight){
 float pixelWidth=1./iResolution.y;
 vec3 light=vec3(.002,.004,.012);
 float transmission=1.;
 float chapter=iTime*.036;
 float season=iTime/24.;
 season=floor(season)+smoothstep(.74,1.,fract(season));
 vec3 winds=.5+.5*cos(season*2.094395+vec3(0.,2.094395,4.188790));
 vec3 red=vec3(.65,.055,.18),blue=vec3(.075,.21,.68),green=vec3(.042,.48,.34);
 for(int i=0;i<3;i++){
  float sheet=nextSheet+float(i),depth=firstSheet+sheet*sheetSpacing-flight;
  vec2 p=camera.xy+ray*depth, q=p+vec2(11.71,7.39)*mod(sheet,512.);
  float flow=noise(q*vec2(.84,1.18));
  float billow=noise(q*1.9+vec2(flow,-flow)*.81);
  float bank=noise(vec2(p.x+.48*p.y,p.y)*vec2(1.12,.56)+sheet*.11);
  float center=.34*sin(p.x*.78+sheet*.47+chapter)+(flow-.5)*.86;
  float h=(p.y-p.x*.27-center)/(.88*sqrt(depth));
  float weight=smoothstep(firstSheet,firstSheet+.28,depth);
  if(i==2)weight*=1.-smoothstep(0.,sheetSpacing,depth-firstSheet-2.*sheetSpacing);
  float body=smoothstep(.35,.74,flow*.33+billow*.67)*exp(-h*h)*weight;
  float core=smoothstep(.44,.79,billow);
  float chemistry=.5+.5*sin(chapter+flow*3.3);
  vec3 gas=mix(blue*(.7+.5*winds.z),red*(.7+.5*winds.x),chemistry);
  gas=mix(gas,green,smoothstep(.35,.85,flow)*winds.y*.76);
  float note=band(int(mod(sheet*1.73+floor(q.x*.4+12.),12.)));
  float dust=smoothstep(.57,.78,bank)*body;
  light+=transmission*gas*body*(.15+core*.28+note*.14)*(1.-.48*dust);
  transmission*=1.-min(.62,body*.25+dust*.39);
 }
 vec3 deepSky=distantSky(sky,pixelWidth);
 if(hasOption(1))deepSky=ringedPlanet(deepSky,sky,pixelWidth);
 light+=deepSky*.71;
 for(int j=0;j<24;j++){
  vec4 star=iLocalStars[j];
  vec2 delta=ray-star.xy;
  float distanceSquared=dot(delta,delta);
  if(star.w<0.||distanceSquared>.012)continue;
  vec3 properties=iStarLight[j];
  int region=int(floor(star.w));
  float note=band(region);
  float radius=.008*properties.y*(1.+1.15*shapeBand(region)+.72*iLook.w+.45*properties.x);
  float d=sqrt(distanceSquared);
  float core=1.-smoothstep(radius*.24,radius+pixelWidth,d);
  vec3 tint=mix(vec3(1.,.44,.25),vec3(.58,.76,1.),smoothstep(3500.,17000.,properties.z));
  light+=tint*(core+.22*exp(-d/max(.001,radius*2.5)))*fract(star.w)*2.*(.7+note+properties.x);
 }
 return light;
}
vec3 integrateVolume(vec2 ray,vec3 camera,float nextSheet,float flight){
 float pixelWidth=1./iResolution.y;
 vec3 response=vec3(.78+.82*iLook.y,.83+.76*iLook.z,.83+.89*iLook.w);
 // Gather projected impulses in their world sheets before compositing depth.
 SliceImpact impacts[12];
 vec3 foregroundStars;
 sceneImpacts(ray,camera,nextSheet,impacts,foregroundStars);
 vec3 nebula=vec3(0.),embeddedStars=vec3(0.);
 float transmission=1.;
 int layers=6+2*iQuality;
 float lastSheet=firstSheet+float(layers)*sheetSpacing;
 // Brief transitions separate long stretches with different visible materials.
 float chapter=iTime/24.;
 float palette=floor(chapter)+smoothstep(.74,1.,fract(chapter));
 float excitation=.22+.36*iJourney.w;
 vec3 winds=smoothstep(vec3(.28),vec3(.96),.5+.5*cos(palette*2.094395+vec3(0.,2.094395,4.188790)));
 for(int layer=0;layer<12;layer++){
  if(layer>=layers)break;
  float sheet=nextSheet+float(layer);
  float depth=firstSheet+sheet*sheetSpacing-flight;
  // Ease both ends of the volume so replenishing its slices stays continuous.
  float visibility=smoothstep(firstSheet,firstSheet+.28,depth)*
                   (1.-smoothstep(lastSheet-.48,lastSheet,depth));
  if(visibility<=0.)continue;
  float nearLayer=1.-clamp((depth-firstSheet)/(lastSheet-firstSheet),0.,1.);
  float k=mod(sheet-1.,512.);
  vec2 point=camera.xy+ray*depth;
  vec2 q=point+vec2(k*11.71,k*7.39);
  vec2 flowSpace=vec2(q.x*.91,q.y*1.42-q.x*.38);
  float flow=noise(flowSpace*.84+vec2(13.7,-9.2));
  SliceImpact impact=impacts[layer];
  vec2 warped=flowSpace+vec2(.55,-.77)*(flow-.5)-impact.push*mix(.7,1.18,nearLayer);
  float billow=noise(warped*1.3);
  vec2 rotated=vec2(.80*warped.x-.60*warped.y,.60*warped.x+.80*warped.y);
  float middle=noise(rotated*2.74+vec2(8.1,13.6));
  float grain=.5;
  float fine=smoothstep(.025,.32,nearLayer);
  if(fine>0.)grain=mix(grain,noise(rotated*6.37+vec2(19.3,7.1)),fine);
  float body=.59*billow+.27*middle+.14*grain;
  // Curled small-scale wisps ride on the larger flow and stay fixed in world space.
  // Fade fine detail into the haze before the last sheets disappear.
  float detail=iQuality>=2?smoothstep(.04,.28,nearLayer):0.;
  float curl=.5;
  if(detail>0.)curl=mix(curl,noise(rotated*11.2+vec2(grain*.64,flow*.51)),detail);
  body+=.070*(curl-.5)*smoothstep(.32,.68,middle);
  float center=.34*sin(point.x*.78+k*.47+iJourney.x*.035)+(flow-.5)*.86;
  float height=(point.y-point.x*.27-center)/(mix(.97,.76,nearLayer)*sqrt(depth));
  float envelope=exp(-height*height)*visibility;
  // The gust removes both emissive gas and opaque dust along its path.
  float wisps=smoothstep(.49,.72,middle)*smoothstep(.46,.68,grain);
  float opening=clamp(impact.wind.x*mix(.98,1.17,flow),0.,1.);
  opening*=1.-wisps*.46*4.*opening*(1.-opening);
  // A coherent molecular bank stacks across sheets. Compact globules are
  // denser than its wispy edges, so they survive longer in the cavity.
  vec2 bank=vec2(point.x+.48*point.y,point.y);
  float wall=noise(bank*vec2(1.12,.56)+vec2(sheet*.114,sheet*.073));
  float lobes=noise(bank*vec2(2.5,1.21)+vec2(sheet*.23+17.7,-8.3));
  float structure=.72*wall+.24*lobes+.04*grain;
  float dense=smoothstep(.60,.76,structure);
  float globule=smoothstep(.67,.86,lobes)*smoothstep(.57,.75,wall);
  float cutResistance=mix(.94,.28,smoothstep(.26,.82,dense+globule));
  float molecular=(dense*1.37+globule*.87)*visibility*(1.-opening*cutResistance);
  float uncutDensity=smoothstep(.30,.73,body)*envelope;
  float density=uncutDensity*(1.-opening*.985);
  float core=density*smoothstep(.47,.78,body);

  // Compression and the traveling front light existing gas across each sheet.
  int region=int(mod(k*1.73+floor(q.x*.4+12.),12.));
  float note=band(region);
  float rimTexture=.31*flow+.46*middle+.23*grain;
  float compression=impact.wind.y*smoothstep(.29,.65,rimTexture);
  float shock=impact.wind.z;
  vec3 hydrogen=vec3(.67,.054,.19),oxygen=vec3(.022,.42,.32);
  vec3 reflection=vec3(.095,.20,.69),warmCore=vec3(.76,.29,.12);
  float chemistry=flow*.67+middle*.33;
  vec3 tint=mix(reflection*.89,hydrogen*.77,smoothstep(.31,.73,chemistry));
  // Each viewing band reveals its own density field, instead of tinting the whole sky.
  float redGas=smoothstep(.34,.71,flow*.61+billow*.39);
  float coldGas=smoothstep(.44,.69,(1.-flow)*.47+middle*.53);
  float reflectedDust=smoothstep(.41,.68,grain*.48+curl*.52);
  vec3 materials=hydrogen*redGas*winds.x*.91+
                 oxygen*coldGas*winds.y*1.28+
                 mix(reflection,warmCore,.25)*reflectedDust*winds.z*1.02;
  tint+=materials*.57;
  float rim=uncutDensity*(.27+.47*smoothstep(.42,.73,body))*compression*(1.-opening);
  float emission=density*(.031+note*.054)+core*(.16+shock*.22)+rim;
  // Excitation follows the gas that remains in this sheet.
  float ionAmount=density*(.50+.65*middle);
  vec2 ionization=1.-exp(-impact.ion);
  vec3 ionLight=ionization.x*vec3(.64,.075,.041);
  ionLight+=ionization.y*vec3(.057,.70,.59);
  float litSkin=smoothstep(.54,.68,structure)*(1.-smoothstep(.69,.77,structure));
  float exposure=dot(impact.solarMatter,vec3(.5))+.20*ionization.x;
  // The front charges the fringe first. The densest globules still absorb light.
  float edge=litSkin*visibility*(1.-opening)*(1.-globule);
  vec3 evaporation=vec3(.52,.31,.19)*litSkin*exposure*visibility*(.31+.69*curl);
  evaporation+=vec3(.18,.34,.40)*edge*(.055*excitation*note+.085*compression);
  nebula+=transmission*(tint*emission*exp(-molecular*.62)+ionLight*ionAmount+
                       impact.solarMatter*visibility*.74+evaporation);

  // Separate patchy dust from the luminous cloud so it can hide farther layers.
  float dustTexture=billow;
  if(detail>0.)dustTexture=mix(dustTexture,noise(warped*1.7+vec2(42.1,26.3)),detail);
  float dust=smoothstep(.35,.75,dustTexture*.78+middle*.22)*envelope;
  float opticalDepth=density*.075+dust*(1.-opening*.99)*mix(.13,.32,nearLayer)
                    +dot(impact.solarMatter,vec3(.06))*visibility+molecular;
  embeddedStars+=impact.stars*transmission*sqrt(visibility)*exp(-opticalDepth*.5);
  transmission*=exp(-opticalDepth);
  if(iQuality>=2&&mod(sheet,4.)==2.){
   vec3 cluster=stars(point,26.,.988,61.+mod(sheet,128.)*17.,pixelWidth*depth);
   embeddedStars+=cluster*transmission*visibility*.37;
  }
 }
 return nebula*response*2.02+(embeddedStars+foregroundStars)*(1.+1.3*iLook.w);
}
void mainImage(out vec4 color,in vec2 pixel){
 vec2 uv=(2.*pixel-iResolution.xy)/iResolution.y;
 // Look ahead along the curved route and project each depth along the same ray.
 float flight=iFlight;
 vec3 camera=vec3(iCamera.xy,flight);
 vec2 ray=uv/(1.+.115*iLook.y)+iCamera.zw;
 vec2 sky=uv+vec2(.08*sin(iSkyTime*.037),.055*cos(iSkyTime*.042));
 float nextSheet=floor(flight/sheetSpacing)+1.;
 if(iQuality==0){
  vec3 light=compactNebula(ray,sky,camera,nextSheet,flight);
  color=vec4(1.-exp(-light*1.5),1.);
  return;
 }
 vec3 volume;
 if(iVolumePass==2)volume=texture(iVolume,pixel/iResolution.xy).rgb;
 else volume=integrateVolume(ray,camera,nextSheet,flight);
 if(iVolumePass==1){color=vec4(volume,1.);return;}
 vec3 background=vec3(.0017,.0026,.008);
 float pixelWidth=1./iResolution.y;
 float arm=sky.y-sky.x*.27-.16*sin(sky.x*.72+iSkyTime*.019);
 float skyHeight=arm/.55;
 float galactic=exp(-skyHeight*skyHeight);
 background+=vec3(.012,.017,.033)*galactic*(.35+gas(sky*2.2));
 vec3 deepSky=distantSky(sky,pixelWidth);
 if(hasOption(1)) deepSky=ringedPlanet(deepSky,sky,pixelWidth);
 // The distant sky has a constant exposure, independent of the musical clouds.
 const float skyTransmission=.75;
 // Selective extinction in dense regions, preserving the planet silhouette.
 vec3 extinction=vec3(.32,.22,.09)*smoothstep(.025,.55,dot(volume,vec3(.33)));
 vec3 light=volume+background+deepSky*skyTransmission*(1.-extinction);
 light+=volume.bgr*galactic*.055;
 light*=1.-.16*smoothstep(.85,2.4,length(uv));
 // Roll off by peak channel to keep bright gas from bleaching. Let only
 // the hottest star cores move toward white.
 float peak=max(light.r,max(light.g,light.b));
 float mapped=1.-exp(-peak*1.85);
 vec3 graded=light*(mapped/max(peak,.0001));
 graded=mix(graded,vec3(mapped),.36*smoothstep(.45,1.1,peak));
 color=vec4(pow(graded,vec3(.94)),1.);
}
void main(){mainImage(outputColor,gl_FragCoord.xy);}
`;
if (!s.surface) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2',{antialias:false,depth:false});
  if (!gl) throw new Error('WebGL 2 indisponível.');
  const program = gl.createProgram();
  const compile = (kind, code) => {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const error = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(error);
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  };
  try {
    compile(gl.VERTEX_SHADER, `#version 300 es
void main(){
  vec2 corner=vec2(float((gl_VertexID << 1) & 2),float(gl_VertexID & 2));
  gl_Position=vec4(corner*2.0-1.0,0.0,1.0);
}`);
    compile(gl.FRAGMENT_SHADER, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  } catch (error) {
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    throw error;
  }
  const resolution = gl.getUniformLocation(program, 'iResolution');
  const time = gl.getUniformLocation(program, 'iTime');
  const bands = gl.getUniformLocation(program, 'iBands');
  const localStars = gl.getUniformLocation(program, 'iLocalStars[0]');
  const camera = gl.getUniformLocation(program, 'iCamera');
  const shapeSpectrum = gl.getUniformLocation(program, 'iShapeSpectrum[0]');
  const starLight = gl.getUniformLocation(program, 'iStarLight[0]');
  const flight = gl.getUniformLocation(program, 'iFlight');
  const skyTime = gl.getUniformLocation(program,'iSkyTime');
  const heat = gl.getUniformLocation(program, 'iHeat[0]');
  const heatShape = gl.getUniformLocation(program, 'iHeatShape[0]');
  const heatCount = gl.getUniformLocation(program, 'iHeatCount');
  const volume=gl.getExtension('EXT_color_buffer_float') && {
    texture:gl.createTexture(), framebuffer:gl.createFramebuffer(),
    pass:gl.getUniformLocation(program,'iVolumePass')
  };
  if(volume){
    gl.useProgram(program);
    gl.uniform1i(gl.getUniformLocation(program,'iVolume'),5);
    gl.bindTexture(gl.TEXTURE_2D,volume.texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.bindTexture(gl.TEXTURE_2D,null);
  }
  s.surface = {canvas, gl, program, resolution, time, bands, localStars, camera,
    starLight, flight, skyTime, heat, heatShape, heatCount, shapeSpectrum,volume};
  s.dispose = () => {
    canvas.remove();
    if(volume){
      gl.deleteTexture(volume.texture);
      gl.deleteFramebuffer(volume.framebuffer);
    }
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
const {canvas, gl, program, resolution, time, bands} = s.surface;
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
gl.uniform1f(time, a.time || 0);
gl.uniform1f(s.surface.skyTime,a.analysisTime??a.time??0);
const audio = window.avsShaderUniforms(a, s, s.surface);
const timeNow = Math.max(0, a.time || 0);
// The shared clock already incorporates live tempo.
const flight = timeNow * .043;
const sight = flight + 1.30;
gl.uniform1f(s.surface.flight, flight);
const viewportAspect = p.width / Math.max(1, p.height);
const aspect = Math.min(1.45, viewportAspect);
const frequencyEdges = [0, 4, 9, 12];
if (s.starAudio !== audio) {
  s.starAudio = audio;
  s.nextStarId = 0;
  s.localStars = [];
  s.shipSteering = [0, 0];
  s.starUniforms = new Float32Array(96);
  s.starLights = new Float32Array(72);
  s.shapeSpectrum = new Float32Array(12);
  s.flybyOffset = [0, 0];
  s.heatParcels = [];
  s.heatTime = timeNow;
  s.heatUniforms = new Float32Array(64);
  s.heatShapes = new Float32Array(48);
  s.processedPulses = 0;
}
if (!s.localStars.length) {
  for (let region = 0; region < 12; region++) {
    s.localStars.push(makeStar(region, timeNow - 1, flight, aspect, false, s.nextStarId++, a.seed));
    s.localStars.push(makeStar(region, timeNow - 1, flight, aspect, true, s.nextStarId++, a.seed));
  }
}
for (let i = 0; i < s.localStars.length; i++) {
  const star = s.localStars[i];
  if (star.position[2] <= flight) {
    s.localStars[i] = makeStar(star.region, timeNow, flight, aspect, true, s.nextStarId++, a.seed);
  }
}

// Integrate a sparse, world-fixed heat field separately from the live event ring.
const heatDt = Math.min(.25, Math.max(0, timeNow - s.heatTime));
s.heatTime = timeNow;
for (let i = s.heatParcels.length - 1; i >= 0; i--) {
  const parcel = s.heatParcels[i];
  if (heatDt > 0) {
    const angle = 2.2 * Math.sin(parcel.y * 2.4 + parcel.z) + .48 * parcel.x;
    parcel.x += heatDt * (.042 + .027 * Math.cos(angle));
    parcel.y += heatDt * (.018 + .031 * Math.sin(angle));
    parcel.variance += .013 * heatDt;
    parcel.excavated += (1 - parcel.excavated) * (1 - Math.exp(-heatDt * parcel.energy * .16));
    parcel.energy *= Math.exp(-heatDt / 19);
    parcel.radiance += (parcel.energy - parcel.radiance) * (1 - Math.exp(-heatDt / .63));
  }
  if (parcel.z - flight < .72 || parcel.energy < .032) s.heatParcels.splice(i, 1);
}

const route = nebulaPath(flight);
const ahead = nebulaPath(sight);
const mouse = a.mouse;
const pointing = (mouse?.inside || mouse?.clicked) &&
  Number.isFinite(mouse.nx) && Number.isFinite(mouse.ny);
const targetX = pointing ? Math.max(-1, Math.min(1, mouse.nx * 2 - 1)) : 0;
const targetY = pointing ? Math.max(-1, Math.min(1, 1 - mouse.ny * 2)) : 0;
const inputDt = Math.max(0, Math.min(.1, a.analysisDt ?? a.dt ?? 1 / 60));
// Let color and brightness respond first. Gas displacement and the size of
// the stellar halos follow a slower envelope so they don't pulse in and out.
const shapeEase = 1 - Math.exp(-inputDt / .60);
for (let i = 0; i < s.shapeSpectrum.length; i++) {
  s.shapeSpectrum[i] += (audio.spectrum[i] - s.shapeSpectrum[i]) * shapeEase;
}
gl.uniform4fv(s.surface.shapeSpectrum, s.shapeSpectrum);
const ease = 1 - Math.exp(-inputDt / (pointing ? .48 : .86));
s.shipSteering[0] += (targetX - s.shipSteering[0]) * ease;
s.shipSteering[1] += (targetY - s.shipSteering[1]) * ease;
// Give nearby stars a stable passing side. The offset opens on approach
// and eases out once the camera has gone by.
let flybyX = 0;
let flybyY = 0;
let flybyWeight = 0;
for (const star of s.localStars) {
  const [x, y, z] = star.position;
  const depth = z - flight;
  if (depth > 2.05 || depth <= 0) continue;
  const dx = x - route[0] - s.shipSteering[0] * .22;
  const dy = y - route[1] - s.shipSteering[1] * .15;
  const proximity = Math.max(0, 1 - Math.hypot(dx, dy) / .66);
  const approach = Math.max(0, Math.min(1, (2.05 - depth) / 1.25));
  const weight = proximity * proximity * approach * approach * Math.min(1, depth / .26);
  const directionY = -.38 * Math.tanh(dy * 6);
  flybyX += star.passSide * weight;
  flybyY += directionY * weight;
  flybyWeight += weight;
}
const flybyEase = 1 - Math.exp(-inputDt / 1.02);
const flybyGain = .57 / Math.max(.67, flybyWeight);
s.flybyOffset[0] += (flybyX * flybyGain - s.flybyOffset[0]) * flybyEase;
s.flybyOffset[1] += (flybyY * flybyGain - s.flybyOffset[1]) * flybyEase;
const offsetX = s.shipSteering[0] * .22 + s.flybyOffset[0];
const offsetY = s.shipSteering[1] * .15 + s.flybyOffset[1];
const yawX = s.shipSteering[0] * .25 - s.flybyOffset[0] * .14;
const yawY = s.shipSteering[1] * .20 - s.flybyOffset[1] * .14;
const here = [route[0] + offsetX, route[1] + offsetY];
const look = [(ahead[0] - route[0]) * .42 + yawX, (ahead[1] - route[1]) * .42 + yawY];
gl.uniform4f(s.surface.camera, here[0], here[1], look[0], look[1]);

if (pointing && mouse.clicked) {
  let nearest = null;
  let distance = Infinity;
  for (const star of s.localStars) {
    const depth = star.position[2] - flight;
    if (depth <= .075 || depth > 3.65) continue;
    const x = (star.position[0] - here[0]) / depth - look[0];
    const y = (star.position[1] - here[1]) / depth - look[1];
    if (Math.abs(x) > viewportAspect || Math.abs(y) > 1) continue;
    const score = Math.hypot(x - targetX * viewportAspect, y - targetY);
    if (score < distance) {
      distance = score;
      nearest = star;
    }
  }
  if (nearest) {
    nearest.boostAt = timeNow;
    addStarHeat(s.heatParcels, nearest, .78, .60, .14);
  }
}

for (let count = Math.max(s.processedPulses, audio.eventCount - 8);
     count < audio.eventCount; count++) {
  const slot = count % 8;
  const event = slot * 4;
  const group = audio.events[event + 2];
  const strength = audio.events[event + 1];
  const end = frequencyEdges[group + 1];
  let region = frequencyEdges[group];
  for (let i = region + 1; i < end; i++) {
    if (audio.spectrum[i] > audio.spectrum[region]) region = i;
  }
  const aim = audio.events[event + 3] * aspect;
  let selected = -1;
  let best = Infinity;
  for (let i = region * 2; i < region * 2 + 2; i++) {
    const star = s.localStars[i];
    const depth = star.position[2] - flight;
    const x = (star.position[0] - here[0]) / depth - look[0];
    const y = (star.position[1] - here[1]) / depth - look[1];
    if (depth < 1 || depth > 3.65 || Math.abs(x) > aspect * .92 || Math.abs(y) > .75) continue;
    const score = Math.abs(x - aim) + Math.abs(y) * .3;
    if (score < best) {
      selected = i;
      best = score;
    }
  }
  if (selected < 0) continue;
  addStarHeat(s.heatParcels, s.localStars[selected], strength * .34, group * .5, .09);
}
s.processedPulses = audio.eventCount;

const nextSheet = Math.floor(flight / .27) + 1;
for (let i = 0; i < s.localStars.length; i++) {
  const star = s.localStars[i];
  const depth = star.position[2] - flight;
  const sheet = Math.round((star.position[2] - .72) / .27);
  const layer = sheet - nextSheet;
  const visible = layer < 12 && depth > .075;
  if (!visible) {
    s.starUniforms[i * 4 + 3] = -1;
    continue;
  }
  const appear = Math.min(1, Math.max(0, (timeNow - star.birth) / .95));
  const age = timeNow - star.boostAt;
  const tail = Math.max(0, Math.min(1, (8 - age) / 2));
  const boost = age < 8
    ? (1 - Math.exp(-age / .10)) * Math.exp(-age / 1.65) * tail * tail * (3 - 2 * tail)
    : 0;
  s.starLights.set([boost, star.radius, star.temperature], i * 3);
  s.starUniforms[i * 4] = (star.position[0] - here[0]) / depth;
  s.starUniforms[i * 4 + 1] = (star.position[1] - here[1]) / depth;
  s.starUniforms[i * 4 + 2] = sheet;
  s.starUniforms[i * 4 + 3] = star.region + appear * .5;
}
gl.uniform4fv(s.surface.localStars, s.starUniforms);
gl.uniform3fv(s.surface.starLight, s.starLights);
for (let i = 0; i < s.heatParcels.length; i++) {
  const parcel = s.heatParcels[i];
  // Diffusion enlarges the glowing region and lowers its peak brightness.
  s.heatUniforms.set([parcel.x, parcel.y, parcel.z,
    parcel.radiance * Math.min(1, .11 / parcel.variance)], i * 4);
  s.heatShapes.set([parcel.variance, parcel.hardness, parcel.excavated], i * 3);
}
gl.uniform1i(s.surface.heatCount, s.heatParcels.length);
gl.uniform4fv(s.surface.heat, s.heatUniforms);
gl.uniform3fv(s.surface.heatShape, s.heatShapes);
// Only the layered volume needs the long integration. Composite the sky,
// planet and final grade at the full output resolution.
const volume=s.surface.volume;
if(volume){
  const ratio=Math.sqrt(3600000/(width*height));
  const split=ratio<.94 && (a.shaderTier??3)>0;
  if(split){
    const w=Math.max(1,Math.round(width*ratio)),h=Math.max(1,Math.round(height*ratio));
    gl.activeTexture(gl.TEXTURE5);
    gl.bindFramebuffer(gl.FRAMEBUFFER,volume.framebuffer);
    if(volume.w!==w||volume.h!==h){
      volume.w=w;volume.h=h;
      gl.bindTexture(gl.TEXTURE_2D,volume.texture);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,volume.texture,0);
      volume.ready=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
    }
    gl.bindTexture(gl.TEXTURE_2D,null);
    if(volume.ready){
      gl.uniform1i(volume.pass,1);
      gl.viewport(0,0,w,h);
      gl.uniform3f(resolution,w,h,1);
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.viewport(0,0,width,height);
      gl.uniform3f(resolution,width,height,1);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    if(volume.ready)gl.bindTexture(gl.TEXTURE_2D,volume.texture);
    gl.activeTexture(gl.TEXTURE0);
  }
  gl.uniform1i(volume.pass,split&&volume.ready?2:0);
}
if (a.drawFinishedShader) a.drawFinishedShader(s.surface,width,height,a,'shader-nebula-drift');
else gl.drawArrays(gl.TRIANGLES, 0, 3);
if (a.directWebGL && a.presentWebGL) a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas, 0, 0, p.width, p.height);
