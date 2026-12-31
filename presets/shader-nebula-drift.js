// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// @putsputs-prepare-program
// Stellar Drift: gas emission, dust extinction, stellar winds and light echoes.
// Twelve bands drive paired local stars. Bass eases the camera into flight,
// mids light the cloud fronts, treble picks out embedded clusters and diffraction.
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
    passSide: x < 0 ? 1 : -1, boostAt: -Infinity, boostGain: 0, pulseAt: -Infinity, pulse: 0, pressure: 0, cavity: 0};
}

function addStarHeat(parcels, star, deposit, hardness, variance) {
  // A pulse adds pressure at the source. Hot gas can drift away without
  // moving or erasing the hole it left behind.
  star.pressure += (1 - star.pressure) * (1 - Math.exp(-1.18 * deposit));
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
  parcels.push({starId: star.id, x, y, z, energy: deposit, radiance: 0, hardness, variance});
}

const fragment = `#version 300 es
precision highp float;
uniform int iQuality;
uniform vec4 iLook;
bool hasOption(int id){return (int(iLook.x)&(1<<(id-1)))!=0;}
uniform vec3 iResolution,iBands;
uniform int iVolumePass;
uniform sampler2D iVolume;
uniform float iTime,iSkyTime;
uniform vec4 iJourney,iShapeSpectrum[3],iAccent[3];
uniform vec2 iCloudTravel;
uniform vec4 iLocalStars[24],iCamera;
uniform vec4 iStarLight[24]; // flash, size, temperature, cumulative cavity
uniform float iFlight;
uniform vec3 iShutter;
uniform vec4 iPassage; // Local camera xyz in small-cloud units, route seed.
uniform vec2 iLens; // Bank angle and vertical field of view tangent.
uniform vec4 iScene; // Star light, depth of dust, gas emission and echo gain.
uniform vec2 iPulse[24]; // Wave radius and energy for each local star.
uniform int iPalette;
uniform vec4 iHeat[16];
uniform vec2 iHeatShape[16];
uniform int iHeatCount;
out vec4 outputColor;
const float sheetSpacing=.27;
const float firstSheet=.72;

float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 id=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(id),hash(id+vec2(1.,0.)),f.x),mix(hash(id+vec2(0.,1.)),hash(id+1.),f.x),f.y);}
float gas(vec2 p){return noise(p)*.58+noise(p*2.13+7.7)*.29+noise(p*4.67+19.3)*.13;}
// An irregular cloud edge seen in projection. Vary the octave directions
// to keep the smaller knots from lining up with the underlying noise grid.
float lace(vec2 p){
 mat2 turn=mat2(1.67,1.23,-1.23,1.67);
 float f=noise(p);
 p=turn*p+9.4;
 f+=.52*noise(p);
 p=turn*p+3.7;
 f+=.27*noise(p);
 p=turn*p+11.7;
 f+=.14*noise(p);
 if(iQuality>0)f+=.072*noise(turn*p);
 return f*.5;
}
// Light and gas share the same slow local spectrum. The fast RGB
// envelopes in iLook would change the exposure of every sheet at once.
float band(int n){return iShapeSpectrum[n/4][n%4];}
float accent(int n){return iAccent[n/4][n%4];}
// Assign neighboring notes to fixed knots of gas. A melody lights up
// different stretches of a ridge without changing its shape.
vec2 gasNote(float sheet,vec2 point,float flow){
 float index=mod(sheet*1.73+dot(point,vec2(1.13,.46))+flow*1.65,12.);
 int i=int(index),j=(i+1)%12;
 return mix(vec2(band(i),accent(i)),vec2(band(j),accent(j)),smoothstep(.18,.82,fract(index)));
}
// Seed light sources in world space. Convolve their small cores with a
// pixel footprint, so distant clusters keep their energy while panning.
vec3 stars(vec2 p,float scale,float occupancy,float seed,float pixelWidth){
 vec2 grid=p*scale;
 vec2 id=floor(grid);
 vec3 h=fract((id.xyx+seed)*vec3(.1031,.1030,.0973));
 h+=dot(h,h.yzx+33.33);
 vec3 rnd=fract((h.xxy+h.yzz)*h.zyx);
 if(rnd.z>=occupancy)return vec3(0.);
 vec2 d=(fract(grid)-(.25+.50*rnd.xy))/scale;
 float r2=dot(d,d);
 float rank=fract(dot(rnd,vec3(13.7,21.5,39.3)));
 float bright=rank*rank;
 bright*=bright;
 float size=.00052+.00153*bright;
 // In the sparser layers, a few resolved blue and amber stars stand
 // between the fine background and the 24 sources with stellar winds.
 float giant=scale<70.?smoothstep(.935,1.,rank):0.;
 size+=.00165*giant;
 float variance=size*size+.31*pixelWidth*pixelWidth;
 float core=exp(-r2/variance)*size*size/variance;
 float glow=(.064*bright+.12*giant)*exp(-r2/(variance*6.));
 float flux=.24+1.44*bright;
 vec3 tint=mix(vec3(.51,.73,1.),vec3(1.,.93,.83),smoothstep(.13,.64,rnd.y));
 tint=mix(tint,vec3(1.,.48,.22),smoothstep(.68,.98,rnd.y));
 // Fade the outer halo before crossing the nearest cell boundary.
 vec2 cell=abs(fract(grid)-.5);
 float mask=1.-smoothstep(.34,.50,max(cell.x,cell.y));
 return tint*(core+glow)*flux*mask;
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
 // Bound differential winding so the arms survive long sessions.
 float shear=.58*(1.-smoothstep(.09,1.35,radius))*sin(.78*epoch);
 float angle=atan(disk.y,disk.x+.000001)-epoch*.38-shear+signature;
 vec2 material=vec2(cos(angle),sin(angle))*radius;
 float mottling=noise(material*7.8+vec2(signature,9.3));
 float knots=noise(material*19.3+vec2(13.0,signature));
 float phase=2.*angle+3.9*log(radius+.08)+(mottling-.5)*.92;

 float arms=smoothstep(.21,.96,.5+.5*cos(phase));
 float winding=smoothstep(.09,.36,radius)*exp(-radius*1.14);
 float uneven=.50+.5*smoothstep(-.63,.77,sin(angle-.32)+mottling*.32);
 float lanes=smoothstep(.58,.94,.5+.5*cos(phase-.83))*smoothstep(.19,.81,mottling);
 float wisps=arms*winding*uneven*(.25+knots*.9)*(1.-lanes*.78);
 float haze=.016*exp(-radius*2.6);
 float bulge=.192*exp(-radius*7.3)+.056*exp(-radius*3.4);
 vec3 young=vec3(.32,.60,1.)*(.93*wisps+haze);
 vec3 old=vec3(1.,.71,.43)*(bulge*2.45+.41*exp(-radius*24.))*(1.-.52*lanes);
 return envelope*(young+old);
}
// A sparse population at infinity. Each source has a fixed band and
// temperature, with a soft halo that blooms on its own notes.
vec3 singingStars(vec2 sky,float pixelWidth){
 vec2 grid=sky*6.7;
 vec2 id=floor(grid);
 float rank=hash(id+17.4);
 if(rank<.43)return vec3(0.);
 vec2 center=.24+.52*vec2(hash(id+91.7),hash(id+8.9));
 vec2 delta=(fract(grid)-center)/6.7;
 float r2=dot(delta,delta);
 if(r2>.001225)return vec3(0.);
 int region=int(hash(id+53.1)*12.);
 float pulse=accent(region);
 float power=.22+.22*band(region)+.76*pulse;
 float radius=(.00073+.00142*rank)*(1.+.32*pulse);
 float variance=radius*radius+.32*pixelWidth*pixelWidth;
 float core=exp(-r2/variance)*radius*radius/variance;
 float d=sqrt(r2);
 float glow=exp(-d/(.004+.0026*pulse))*(1.-smoothstep(.018,.035,d));
 vec3 tint=mix(vec3(.43,.71,1.),vec3(1.,.68,.36),hash(id+29.9));
 return mix(tint,vec3(1.),.32)*core*power+tint*glow*(.032+.16*pulse);
}
vec3 distantSky(vec2 sky,float pixelWidth){
 float epoch=iSkyTime*.018;
 vec3 light=vec3(0.);
 if(hasOption(2)){
  // One faint, inclined disk per selected patch of deep sky. Even the
  // largest outer envelope fits within its cell, including at the corners.
  vec2 skyGrid=sky*2.35;
  vec2 id=floor(skyGrid);
  float seed=hash(id+38.);
  if(seed>.62){
   vec2 center=.32+.36*vec2(hash(id+17.),hash(id+41.));
   vec2 p=(fract(skyGrid)-center)/2.35;
   float size=mix(.032,.072,hash(id+7.));
   light+=galacticDisk(p,size,.28+.41*seed,seed*6.28,epoch,seed*12.)*.34;
  }
 }
 // The star fields retain their sky coordinates as the camera pans.
 vec3 field=singingStars(sky,pixelWidth);
 field+=stars(sky,57.,.23,83.,pixelWidth);
 field+=stars(sky,119.,.39,27.,pixelWidth)*.61;
 if(iQuality>0){
  float stream=sky.y-.31*sky.x-.33*(gas(sky*2.6)-.5);
  float rich=exp(-stream*stream*2.7);
  field+=stars(sky,181.,.56,45.,pixelWidth)*(.13+.30*rich);
 }
 light+=field*iScene.x;
 return light;
}
struct SliceImpact {
 vec2 push;
 vec3 wind;
 vec2 ion;
 vec3 stars;
 vec3 solarMatter;
 float cavity;
};
void accumulateWind(inout SliceImpact slice,vec2 push,vec3 wind){
 slice.push+=push;
 slice.wind+=(1.-slice.wind)*wind;
}
// The pressure wave and the light echo share a single radius.
float waveAt(int j,float distanceToStar){
 vec2 pulse=iPulse[j];
 float width=.044+.105*pulse.x;
 float crest=max(0.,1.-abs(distanceToStar-pulse.x)/width);
 return pulse.y*crest*crest*iScene.w;
}
vec3 diffraction(vec2 delta,float core,float pixelWidth,vec3 tint){
 // Three pairs of diffraction spikes on the brighter point sources.
 vec2 p=skyRotate(delta,.18);
 float crossDistance=min(abs(p.x),abs(.5*abs(p.x)-.8660254*abs(p.y)));
 float width=.066*core+.47*pixelWidth;
 float spike=exp(-crossDistance/width-length(p)/(4.5*core));
 return mix(tint,vec3(1.),.44)*spike;
}
void sceneImpacts(vec2 ray,vec3 camera,float nextSheet,out SliceImpact slices[12],out vec3 foregroundStars){
 foregroundStars=vec3(0.);
 float rayExtent=1.24+1.70*length(ray);
 for(int j=0;j<12;j++)slices[j]=SliceImpact(vec2(0.),vec3(0.),vec2(0.),vec3(0.),vec3(0.),0.);

 for(int j=0;j<24;j++){
  vec4 star=iLocalStars[j];
  if(star.w<0.)continue;
  vec2 delta=ray-star.xy;
  float d2=dot(delta,delta);
  float depth=firstSheet+star.z*sheetSpacing-camera.z;
  int layer=int(star.z-nextSheet);
  bool hosted=layer>=0&&layer<12;
  float region=floor(star.w);
  float alpha=fract(star.w)*2.;
  vec4 properties=iStarLight[j];
  // Intersect the expanding cavity with nearby sheets. A ray hitting the
  // back wall need not pass through the star on its own plane.
  float growth=properties.w;
  vec2 offset=delta*depth;
  float radius=.06+.65*sqrt(growth);
  float radius2=radius*radius;
  float extent=radius*rayExtent;
  if(growth>.001&&dot(offset,offset)<extent*extent){
   float strength=smoothstep(0.,.43,growth)*alpha*smoothstep(.08,.42,depth);
   for(int k=-4;k<=4;k++){
    int index=layer+k;
    float dz=float(k)*sheetSpacing;
    if(index<0||index>=12||abs(dz)>1.7*radius)continue;
    vec2 local=offset+ray*dz;
    float r2=(dot(local,local)+.48*dz*dz)/radius2;
    float swept=strength*(1.-smoothstep(.24,1.36,r2));
    slices[index].cavity=max(slices[index].cavity,swept);
   }
  }
  if(iQuality<=1&&d2>.16&&d2*depth*depth>.66)continue;
  float boost=properties.x;
  float apparent=mix(1.32,.91,smoothstep(.22,2.4,depth));
  float baseCore=.0045*properties.y*apparent;
  float maxHalo=baseCore*(1.15+.48*boost)*18.;
  if(d2>=maxHalo*maxHalo&&d2*depth*depth>1.6)continue;
  float level=min(1.,smoothstep(.027,.69,band(int(region)))+boost*.83);
  float core=baseCore*(1.+.15*level+.48*boost);
  float haloLimit=core*18.;
  if(d2>=haloLimit*haloLimit&&d2*depth*depth>1.6)continue;
  float temperature=properties.z;
  vec3 amber=mix(vec3(1.,.34,.18),vec3(1.,.93,.83),smoothstep(2700.,6900.,temperature));
  vec3 tint=mix(amber,vec3(.55,.73,1.),smoothstep(7000.,25000.,temperature));
  if(d2<haloLimit*haloLimit){
   float d=sqrt(d2);
   float light=1.65*exp(-d*d/(.32*core*core+1./(iResolution.y*iResolution.y)));
   float halo=exp(-d/(core*2.45))*(1.-smoothstep(core*10.,haloLimit,d));
   light+=(.24+.09*level)*halo;
   vec3 flare=diffraction(delta,core,1./iResolution.y,tint)*smoothstep(.72,1.68,properties.y);
   float twinkle=iPulse[j].y;
   vec3 starlight=(tint*light+flare*(.68+.09*level))*(.94+.24*level+.24*twinkle+boost);
   starlight*=alpha*smoothstep(.075,.20,depth);
   float front=hosted?1.-smoothstep(.74,1.04,depth):1.;
   foregroundStars+=starlight*front;
   if(hosted)slices[layer].stars+=starlight*(1.-front);
  }

  if(iPulse[j].y>0.&&d2*depth*depth<1.){
   vec2 front=delta*depth;
   float drag=.82+.36*noise(front*5.8+star.xy*depth+camera.xy);
   float wave=waveAt(j,length(front)*drag)*alpha*smoothstep(.075,.20,depth);
   // A flash transports light. Only the slow wind moves the gas.
   if(hosted)slices[layer].wind.z+=wave;
   // Keep a faint shell visible when the source has left its cloud.
   foregroundStars+=tint*wave*.13*(1.-smoothstep(.75,1.05,depth));
  }
  // The star injects emitting wind along the same path that displaces the gas.
  if(iQuality>0&&hosted&&level>.002&&d2*depth*depth<1.6){
   float angle=.64+1.35*(hash(vec2(float(j)+17.8,star.z))-.5);
   vec2 axis=vec2(cos(angle),sin(angle)),side=vec2(-axis.y,axis.x);
   vec2 fromStar=delta*depth;
   float along=dot(fromStar,axis);
   float reach=mix(.20,.79,level)*mix(1.,.68,region/11.)*(1.+boost*.18);
   float width=mix(.09,.27,level)*mix(1.,.68,region/11.);
   float crosswind=dot(fromStar,side)-.26*along*along;
   vec2 plume=vec2((along-reach*.39)/reach,crosswind/width);
   float circularRadius=mix(.105,.19,level);
   float pulseRadius=dot(fromStar,fromStar)/(circularRadius*circularRadius);
   if(pulseRadius<1.3){
    float circularPulse=exp(-pulseRadius*2.6)*(1.-smoothstep(.65,1.3,pulseRadius));
    slices[layer].solarMatter+=tint*circularPulse*level*alpha*(.055+boost*.16);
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
  vec2 shape=iHeatShape[j]; // variance and spectral hardness
  float distanceSquared=dot(delta,delta);
  float distanceInParcel=distanceSquared/max(.008,shape.x*.62);
  if(distanceInParcel>=7.5)continue;
  float turbulence=.78+.34*noise(delta*9.+parcel.xy*6.);
  float spread=exp(-distanceInParcel*turbulence)*(1.-smoothstep(3.8,7.5,distanceInParcel));
  vec2 emission=vec2(spread,spread*spread*(.36+.64*shape.y));
  float thermalPressure=spread*(1.-exp(-parcel.w));
  slices[layer].push+=vec2(.032,.043)*thermalPressure;
  slices[layer].ion+=emission*parcel.w;
 }
}

// The ridges live on fixed world sheets. Different depths pass the camera
// at different apparent speeds. Never seed a fold from its current slot.
vec4 ionFront(vec2 point,float sheet,float depth){
 float id=(sheet-3.)/3.;
 vec2 p=vec2(.91*point.x+.38*point.y,.91*point.y-.38*point.x);
 p+=vec2(3.81*mod(id,193.),.48*sin(2.1*id));
 float wave=sin(.87*p.x+.64*id);
 float height=p.y+.24-.35*wave;
 vec2 q=p*vec2(1.1,1.72);
 vec2 flow=vec2(gas(q*.75),gas(q*.86+13.4))-.5;
 vec2 fold=q+1.54*flow;
 float coarse=lace(fold*1.62);
 float fine=lace(fold*5.2+coarse*2.1);
 float detail=(1.-smoothstep(1.6,3.1,depth))*smoothstep(0.,700.,iResolution.y);
 float fibers=fine;
 if(detail>.01&&iQuality>0){
  vec2 threads=fold*vec2(8.,19.)+3.7*fine;
  fibers=mix(fine,lace(threads),detail);
  if(iQuality>=2)fibers+=.17*detail*(noise(threads*4.8+fibers)-.5);
 }
 float field=height+1.33*flow.y+1.13*(coarse-.5)+.41*(fine-.5)+.14*(fibers-.5);
 float distanceToEdge=abs(field);
 float crest=exp(-distanceToEdge*14.);
 float shell=exp(-distanceToEdge*3.9);
 float plume=smoothstep(.24,.78,fine*.57+fibers*.43);
 float hot=clamp(.52+.44*sin(1.93*p.x+.42*id)+.58*(coarse-.5),0.,1.);
 vec3 cool=vec3(.045,.47,.75),warm=vec3(1.,.38,.12);
 if(iPalette==1){cool=vec3(.04,.79,.64);warm=vec3(.93,.075,.14);}
 if(iPalette==2){cool=vec3(.15,.19,.89);warm=vec3(.74,.057,.29);}
 vec3 skin=mix(cool,warm,hot);
 float edgeLight=(.085+.33*plume+.55*crest)*shell*(.52+.76*fine);
 vec3 light=skin*edgeLight;
 light+=vec3(.98,.81,.59)*crest*plume*plume*.32;
 // Dark rifts braid into a brighter cloud wall.
 float vein=abs(field-.26+.31*(fine-.5)+.41*(fibers-.5));
 float rift=exp(-vein*19.)*smoothstep(.18,.67,coarse);
 float shadow=smoothstep(-.09,.16,field)*(1.-smoothstep(.17,.74,field));
 float knots=smoothstep(.33,.73,coarse*.46+fibers*.54);
 float pores=smoothstep(.33,.71,.43*fine+.57*fibers);
 float opacity=shadow*(.22+1.34*plume+1.17*knots)*(.32+.68*pores)*smoothstep(.16,.61,coarse);
 // A thinner reflected veil on the shaded side catches the blue stars.
 light+=cool*.19*plume*exp(-abs(field+.37)*2.95);
 light+=mix(cool,warm,1.-hot)*.105*exp(-abs(field-.66)*5.2)*plume;
 // Store optical depth, not alpha, until the swept-out fraction is known.
 light+=vec3(.73,.42,.16)*plume*exp(-abs(vein-.084)*42.)*.24;
 return vec4(light*exp(-rift*.85*iScene.y),(opacity*.74+rift*2.25)*iScene.y+shell*.28);
}
// A short exposure on the closest dust grains keeps the fastest crossings
// readable. Project the shutter displacement along this ray in world units.
vec3 grains(vec2 ray,float pixelWidth){
 vec2 sweep=iShutter.xy-ray*iShutter.z;
 float cursor=iPassage.z/.16;
 vec3 light=vec3(0.);
 for(int i=1;i<=2;i++){
  float z=float(i)-fract(cursor);
  float depth=z*.16;
  float sheet=mod(floor(cursor)+float(i)+iPassage.w,257.);
  vec2 grid=(iPassage.xy+ray*depth)*10.;
  vec2 id=floor(grid)+vec2(7.,13.)*sheet;
  float rank=hash(id);
  if(rank>.48)continue;
  vec2 delta=(fract(grid)-.25-.5*vec2(hash(id+4.),hash(id+16.)))*.1;
  if(dot(delta,delta)>.00036)continue;
  float radius=.00028+.00124*rank;
  float width2=radius*radius+.32*pixelWidth*pixelWidth*depth*depth;
  float spread=width2+.14*dot(sweep,sweep);
  float blur=dot(delta,sweep);
  float distance2=max(0.,dot(delta,delta)-.14*blur*blur/spread);
  float opacity=smoothstep(.23,.65,z)*(1.-smoothstep(1.,2.,z));
  float sparkle=exp(-distance2/width2)*radius*radius/sqrt(width2*spread);
  vec3 tint=mix(vec3(.51,.72,1.),vec3(1.,.67,.38),rank*2.);
  light+=tint*opacity*(sparkle+.035*exp(-distance2/(width2*9.)));
 }
 return light*iScene.y*(.70+.06*iBands.z);
}

// Two nested ranges of cells between the observer and the main complex.
// A cell keeps its world coordinates until it passes behind the camera.
// Integrate from front to back, including extinction of more distant stars.
vec4 crossing(vec2 ray,float pixelWidth){
 vec3 light=grains(ray,pixelWidth);
 float through=1.;
 for(int i=0;i<7;i++){
  bool close=i<4;
  float spacing=close?1.07:5.3;
  float start=close?.32:4.60;
  float cursor=((close?iCloudTravel.x:iCloudTravel.y)+start)/spacing;
  float slot=close?float(i+1):float(i-3);
  float depth=start+(slot-fract(cursor))*spacing;
  float span=close?4.:3.;
  float opacity=smoothstep(0.,close?.32:1.25,depth-start)*
                (1.-smoothstep(span-1.25,span,slot-fract(cursor)));
  if(opacity<=.001)continue;
  float id=mod(floor(cursor)+slot+iPassage.w+(close?0.:137.),509.);
  vec2 point=(iPassage.xy+ray*depth)/spacing;
  float footprint=pixelWidth*depth/spacing;
  int region=int(mod(id,12.));
  float note=band(region);
  // A sparse run of nearby suns. Their angular size grows on approach.
  float glow=0.;
  vec3 sun=vec3(0.);
  float seed=hash(vec2(id,31.3));
  vec3 cool=vec3(.23,.55,1.),warm=vec3(1.,.48,.18);
  if(iPalette==1){cool=vec3(.11,.79,.64);warm=vec3(1.,.15,.18);}
  if(iPalette==2){cool=vec3(.44,.35,1.);warm=vec3(1.,.13,.48);}
  vec3 tint=mix(cool,warm,seed);
  if(close&&mod(id,3.)==1.){
   vec2 center=skyRotate(vec2(.40+seed*.72,0.),id*2.4);
   vec2 d=point-center;
   float radius=.009+.009*seed;
   float r=length(d)/radius;
   glow=exp(-r*.055)*iScene.x;
   if(r<28.){
    float flux=2.8*exp(-r*r*1.6)+.32*exp(-r*.41)+.046*glow;
    sun=(mix(tint,vec3(1.),.47)*flux+diffraction(d,radius,footprint,tint)*.52)
         *(1.-smoothstep(16.,28.,r))*(1.+.24*note);
   }
  }
  // Small, low-density knots stream past faster than the nurseries beyond.
  vec3 flecks=stars(point,close?3.6:11.,close?.32:.22,id,footprint);
  float extinction=0.;
  vec3 scatter=vec3(0.);
  if(mod(id,2.)<1.){
   vec2 p=skyRotate(point,seed*3.14-.8)+vec2(7.7*seed,seed*3.-1.5);
   float fold=noise(p*1.6+seed*19.);
   float y=p.y+.55*sin(p.x*1.45)+.86*(fold-.5);
   if(abs(y)<1.24){
    // A diffuse cross-section with soft shoulders. On approach the
    // finest folds dissolve into the veil while stars stay in focus.
    float focus=smoothstep(.55,3.85,depth);
    vec2 q=vec2(p.x+.38*fold,y*1.83);
    float cloud=gas(q*1.18);
    float swirl=noise(q*vec2(2.9,4.3)+1.63*cloud);
    float fringe=y+.47*(cloud-.5)+.23*(swirl-.5)*focus;
    float width=mix(.49,.28,focus);
    float haze=exp(-fringe*fringe/(width*width));
    float foldY=fringe-.31+.16*(swirl-.5);
    float veil=exp(-foldY*foldY*6.);
    float knots=smoothstep(.16,.80,.51*cloud+.24*swirl+.25*fold);
    float vapor=(.69*haze+.38*veil)*knots*(1.-smoothstep(.82,1.24,abs(y)));
    extinction=vapor*.235*iScene.y;
    scatter=tint*vapor*(.088+.048*swirl)*(.84+.22*note+1.72*glow)*iScene.z;
   }
  }
  float filterLight=exp(-opacity*extinction);
  vec3 stellar=sun+flecks*(close?.38:.52)*(.84+.28*note);
  light+=through*opacity*(scatter+stellar*sqrt(filterLight)*iScene.x);
  through*=filterLight;
 }
 return vec4(light,through);
}

// The remnant shares the survey camera. Its inner wall and the equatorial
// dust belt follow the same source, even during a turn.
vec2 remnantFrame(vec2 ray){
 return skyRotate(ray-.48*iCamera.zw+vec2(.09,.105),-.09);
}
vec3 stellarBelt(vec2 p,float pixelWidth){
 vec2 d=abs(p);
 float r=length(p);
 float width=.006+.026*d.x;
 float grains=gas(vec2(p.x*18.,p.y*185.));
 float belt=exp(-d.y/width-2.9*d.x)*(.16+.95*grains*grains);
 float flare=exp(-d.y*220.-d.x*6.)+.36*exp(-d.x*320.-d.y*24.);
 float core=exp(-r/max(.009,pixelWidth));
 vec3 light=vec3(1.,.41,.09)*(belt+.54*exp(-10.*r));
 light+=vec3(1.,.78,.39)*(flare+2.*exp(-54.*r));
 return (light+vec3(4.6,4.2,3.8)*core)*(1.+.32*iLook.y);
}

vec4 integrateVolume(vec2 ray,vec3 camera,float nextSheet,float flight){
 float pixelWidth=2.*iLens.y/iResolution.y;
 // Gather projected impulses in their world sheets before compositing depth.
 SliceImpact impacts[12];
 vec3 foregroundStars;
 sceneImpacts(ray,camera,nextSheet,impacts,foregroundStars);
 vec3 nebula=vec3(0.),embeddedStars=vec3(0.);
 float transmission=1.;
 int layers=iQuality==0?7:(iQuality==1?9:12);
 bool turquoise=hasOption(3);
 // Compute the common turbulent surface just once per ray.
 float wallEdge=0.;
 if(turquoise){
  vec2 wallUV=remnantFrame(ray)*vec2(.87,1.13);
  float age=iCloudTravel.y;
  wallUV.y-=.18+.13*sin(4.3*wallUV.x+.21*age);
  float tide=noise(wallUV*2.15+vec2(.043*age,8.3));
  float fold=noise(wallUV*5.2+vec2(2.1*tide,1.4*tide));
  float curl=gas(wallUV*13.+vec2(2.6,-3.)*fold);
  wallEdge=length(wallUV)-.64+.37*(tide-.5)+.18*(fold-.5)+.11*(curl-.5);
  wallEdge-=.092*sin(.72*age);
 }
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
  vec2 warped=flowSpace+vec2(.55,-.77)*(flow-.5)-impact.push*smoothstep(1.,2.35,depth)*.54;
  float billow=noise(warped*1.3);
  vec2 rotated=vec2(.80*warped.x-.60*warped.y,.60*warped.x+.80*warped.y);
  float middle=noise(rotated*2.74+vec2(8.1,13.6));
  float grain=middle;
  float fine=smoothstep(.025,.32,nearLayer);
  if(iQuality>0&&fine>0.)grain=mix(grain,noise(rotated*6.37+vec2(19.3,7.1)),fine);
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
  // Offset the walls in depth. Correlated folds define the silhouette,
  // while each sheet contributes independent wisps and dust.
  float skin=0.,edgeDistance=0.;
  if(turquoise){
   edgeDistance=wallEdge+.24*(flow-.5)+.11*(middle-.5)+.14*(depth-1.86);
   skin=exp(-abs(edgeDistance)*10.);
   envelope=visibility*(.13*exp(-height*height)+.88*exp(-edgeDistance*edgeDistance*9.)+1.46*skin);
  }
  // The gust removes both emissive gas and opaque dust along its path.
  float wisps=smoothstep(.49,.72,middle)*smoothstep(.46,.68,grain);
  float cavity=impact.cavity;
  // Clumps resist the advancing wall. In the evacuated interior both
  // emission and absorption vanish, revealing the next layer behind it.
  float roughness=.42*middle+.30*grain+.28*curl-.5;
  if(cavity>.01&&cavity<.99)roughness+=.60*(noise(rotated*20.+grain)-.5);
  float swept=clamp(cavity+roughness*1.8*cavity*(1.-cavity),0.,1.);
  float shell=4.*swept*(1.-swept)*smoothstep(.075,.38,cavity);
  shell*=shell;
  float opening=max(swept,clamp(impact.wind.x*mix(.98,1.17,flow),0.,1.));
  opening*=1.-wisps*.46*4.*opening*(1.-opening);
  // A coherent molecular bank stacks across sheets. Compact globules are
  // denser than its wispy edges, so they survive longer in the cavity.
  vec2 bank=vec2(point.x+.48*point.y,point.y);
  float wall=noise(bank*vec2(1.12,.56)+vec2(sheet*.114,sheet*.073));
  float lobes=noise(bank*vec2(2.5,1.21)+vec2(sheet*.23+17.7,-8.3));
  // A finer dust lane peels away from the broad bank as it approaches.
  float strands=grain;
  if(detail>0.&&mod(sheet,3.)==1.){
   vec2 lane=vec2(bank.x,bank.y-.28*point.x+.23*flow);
   strands=mix(grain,gas(lane*vec2(6.,26.)+.93*curl),detail);
  }
  // Correlate the broad outline across depth, but perforate each sheet
  // independently. Otherwise aligned banks accumulate into solid slabs.
  float structure=.47*wall+.23*lobes+.18*strands+.12*middle;
  float channels=smoothstep(.32,.70,.46*strands+.34*grain+.20*curl);
  float dense=smoothstep(.56,.75,structure)*(.18+.82*channels);
  float globule=smoothstep(.69,.91,lobes)*smoothstep(.58,.79,wall)*channels;
  float cutResistance=mix(.98,.68,smoothstep(.26,.82,dense+globule));
  float molecular=(dense*.82+globule*.93)*visibility*(1.-opening*cutResistance)*iScene.y;
  molecular*=.26+.74*exp(-height*height*.57);
  float uncutDensity=smoothstep(.30,.73,body)*envelope;
  float density=uncutDensity*(1.-opening*.985);
  float core=density*smoothstep(.47,.78,body);

  // Compression and the traveling front light existing gas across each sheet.
  vec2 responseAtPoint=gasNote(k,point,flow);
  float note=responseAtPoint.x;
  float pulse=responseAtPoint.y;
  float rimTexture=.31*flow+.46*middle+.23*grain;
  float compression=impact.wind.y*smoothstep(.29,.65,rimTexture);
  float shock=impact.wind.z;
  vec3 hydrogen=vec3(.67,.054,.19),oxygen=vec3(.022,.42,.32);
  vec3 reflection=vec3(.095,.20,.69),warmCore=vec3(.76,.29,.12);
  float chemistry=flow*.67+middle*.33;
  vec3 tint=mix(reflection*.89,hydrogen*.77,smoothstep(.31,.73,chemistry));
  if(iPalette==0){
   // Copper reflection, ice-blue light and a thin red fringe.
   hydrogen=vec3(.62,.32,.109);
   reflection=vec3(.098,.34,.79);
   oxygen=vec3(.30,.43,.32);
   tint=mix(reflection,hydrogen,smoothstep(.33,.79,chemistry));
   tint+=vec3(.18,.045,.055)*smoothstep(.6,.81,middle);
  }
  if(iPalette==1)tint=mix(oxygen,hydrogen,smoothstep(.29,.66,chemistry));
  if(iPalette==2)oxygen=vec3(.30,.085,.58);
  // Each viewing band reveals its own density field, instead of tinting the whole sky.
  float redGas=smoothstep(.34,.71,flow*.61+billow*.39);
  float coldGas=smoothstep(.44,.69,(1.-flow)*.47+middle*.53);
  float reflectedDust=smoothstep(.41,.68,grain*.48+curl*.52);
  vec3 materials=hydrogen*redGas*winds.x*.91+
                 oxygen*coldGas*winds.y*1.28+
                 mix(reflection,warmCore,.25)*reflectedDust*winds.z*1.02;
  tint+=materials*(iPalette==1?.21:.57);
  if(turquoise){
   vec3 deep=vec3(.026,.11,.48);
   vec3 oxygenLine=vec3(.009,.73,.61);
   if(iPalette!=0)oxygenLine=mix(oxygenLine,tint,.53);
   tint=mix(deep,oxygenLine,smoothstep(.22,.75,chemistry+.24*skin));
   tint+=vec3(.32,.53,.51)*skin*smoothstep(.46,.72,grain);
  }
  float rim=uncutDensity*(.27+.47*smoothstep(.42,.73,body))*compression*(1.-opening);
  float sweptRim=shell*(.06+.94*rimTexture)*(.17*uncutDensity+.055*visibility*globule);
  vec3 rimLight=mix(vec3(.25,.55,.93),vec3(1.,.53,.26),chemistry)*sweptRim;
  // Diffuse gas keeps a steady floor. Only dense knots and exposed
  // edges catch the music, leaving the dust lanes dark on loud passages.
  float charge=pulse*smoothstep(.29,.72,rimTexture);
  float emission=density*.015+core*(.16+.048*note+.025*charge)+rim;
  rimLight*=1.+.26*charge;
  tint*=.65+.40*middle+.39*strands;
  vec3 front=mix(vec3(1.,.45,.16),vec3(.19,.84,1.),flow)*shock*density*(.26+.57*grain);
  // Excitation follows the gas that remains in this sheet.
  float ionAmount=density*(.42+.53*middle);
  vec2 ionization=1.-exp(-impact.ion);
  vec3 ionLight=ionization.x*vec3(.54,.075,.041);
  ionLight+=ionization.y*vec3(.057,.70,.59);
  float litSkin=smoothstep(.54,.68,structure)*(1.-smoothstep(.69,.77,structure));
  float exposure=dot(impact.solarMatter,vec3(.5))+.20*ionization.x;
  // The front charges the fringe first. The densest globules still absorb light.
  float edge=litSkin*visibility*(1.-opening)*(1.-globule);
  vec3 evaporation=vec3(.52,.31,.19)*litSkin*exposure*visibility*(.31+.69*curl);
  evaporation+=vec3(.18,.34,.40)*edge*(.055*excitation*note+.085*compression);
  vec3 scattered=vec3(0.);
  float frontDepth=0.;
  if(mod(sheet,3.)==0.){
   vec4 ridge=ionFront(point,sheet,depth);
   float weight=visibility*(1.-.57*smoothstep(1.55,3.55,depth));
   float remaining=1.-.99*opening;
   float illumination=1.+.14*note+.16*charge;
   scattered=ridge.rgb*weight*(.54*remaining+.30*shell)*illumination;
   frontDepth=ridge.a*weight*(remaining+.36*shell);
  }
  if(turquoise){
   scattered*=vec3(.24,.64,.81);
   float thread=exp(-abs(body-.55)*54.)*skin*visibility*(1.-opening);
   float filament=abs(edgeDistance+.048*(grain-.5));
   float crest=exp(-filament*105.)*visibility*(1.-opening);
   emission+=(thread+.86*crest)*(.19+.12*note+.23*charge);
  }
  nebula+=transmission*(scattered+rimLight+(tint*emission+front)*exp(-molecular*.62)
          +ionLight*ionAmount+(impact.solarMatter*visibility*.74+evaporation)*(1.-.92*opening));

  // Separate patchy dust from the luminous cloud so it can hide farther layers.
  float dustTexture=billow;
  if(detail>0.)dustTexture=mix(dustTexture,noise(warped*1.7+vec2(42.1,26.3)),detail);
  float dust=smoothstep(.35,.75,dustTexture*.57+middle*.21+.22*strands)*envelope;
  float opticalDepth=frontDepth+density*.059+dust*(1.-opening*.99)*mix(.08,.24,nearLayer)*iScene.y
                    +dot(impact.solarMatter,vec3(.06))*visibility+molecular;
  embeddedStars+=impact.stars*transmission*sqrt(visibility)*exp(-opticalDepth*.5);
  transmission*=exp(-opticalDepth);
  // Young stars are concentrated around the cloud rims. Integrate them
  // at their own depth so opaque banks also hide the far populations.
  if(mod(sheet,3.)==1.){
   float population=smoothstep(.19,.77,.52*middle+.24*grain+.24*billow);
   float key=mod(sheet,128.)*17.;
   vec3 cluster=stars(point,42.,.19+.45*population,key+61.,pixelWidth*depth);
   if(iQuality>0)cluster+=stars(point,86.,.34,key+23.,pixelWidth*depth)*.53;
   // The shared twelve-band envelope lets short riffs move from knot to knot.
   float glint=.83+.24*note+.32*pulse;
   embeddedStars+=cluster*(turquoise?.58:1.)*transmission*visibility*(.28+1.36*population)*glint;
  }
 }
 vec3 complexLight=nebula*1.90*iScene.z+(embeddedStars+foregroundStars)*iScene.x;
 vec4 passage=crossing(ray,pixelWidth);
 return vec4(passage.rgb+passage.a*complexLight,passage.a*transmission);
}
void mainImage(out vec4 color,in vec2 pixel){
 vec2 uv=(2.*pixel-iResolution.xy)/iResolution.y;
 // Look ahead along the curved route and project each depth along the same ray.
 float flight=iFlight;
 vec3 camera=vec3(iCamera.xy,flight);
 vec2 view=skyRotate(uv,iLens.x)*iLens.y;
 vec2 ray=view+iCamera.zw;
 vec2 sky=view+iCamera.zw+vec2(.008,.055);
 float nextSheet=floor(flight/sheetSpacing)+1.;
 vec4 gasLight;
 if(iVolumePass==2)gasLight=texture(iVolume,pixel/iResolution.xy);
 else gasLight=integrateVolume(ray,camera,nextSheet,flight);
 if(iVolumePass==1){color=gasLight;return;}
 vec3 volume=gasLight.rgb;
 vec3 background=vec3(.0017,.0026,.008);
 float pixelWidth=2.*iLens.y/iResolution.y;
 float arm=sky.y-sky.x*.27-.16*sin(sky.x*.72);
 float skyHeight=arm/.55;
 float galactic=exp(-skyHeight*skyHeight);
 background+=vec3(.012,.017,.033)*galactic*(.35+gas(sky*2.2));
 background+=distantSky(sky,pixelWidth);
 // The same accumulated transmission attenuates gas, stars and galaxies.
 vec3 light=volume+background*clamp(gasLight.a,0.,1.);
 if(hasOption(3))light+=stellarBelt(remnantFrame(ray),pixelWidth)*iScene.x*mix(.38,1.,gasLight.a);
 light+=volume.bgr*galactic*.04;
 light*=1.-.16*smoothstep(.85,2.4,length(uv));
 // Roll off by peak channel to keep bright gas from bleaching. Let only
 // the hottest star cores move toward white.
 float peak=max(light.r,max(light.g,light.b));
 float mapped=1.-exp(-peak*1.72);
 vec3 graded=light*(mapped/max(peak,.0001));
 graded=mix(graded,vec3(mapped),.23*smoothstep(.72,1.65,peak));
 color=vec4(pow(graded,vec3(.94)),1.);
}
void main(){mainImage(outputColor,gl_FragCoord.xy);}
`;
if (!s.surface) {
  const canvas = s.linked?.canvas ?? document.createElement('canvas');
  const gl = canvas.getContext('webgl2',{antialias:false,depth:false});
  if (!gl) throw new Error('WebGL 2 indisponível.');
  const program = s.linked?.program ?? gl.createProgram();
  const compile = (kind, code) => {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!s.preparing && !gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const error = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(error);
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  };
  try {
    if (!s.linked) {
      const parallel=s.preparing && gl.getExtension('KHR_parallel_shader_compile');
      compile(gl.VERTEX_SHADER, `#version 300 es
void main(){
  vec2 corner=vec2(float((gl_VertexID << 1) & 2),float(gl_VertexID & 2));
  gl_Position=vec4(corner*2.0-1.0,0.0,1.0);
}`);
      compile(gl.FRAGMENT_SHADER, fragment);
      gl.linkProgram(program);
      if (s.preparing) {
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
  const resolution = gl.getUniformLocation(program, 'iResolution');
  const time = gl.getUniformLocation(program, 'iTime');
  const bands = gl.getUniformLocation(program, 'iBands');
  const localStars = gl.getUniformLocation(program, 'iLocalStars[0]');
  const camera = gl.getUniformLocation(program, 'iCamera');
  const lens = gl.getUniformLocation(program, 'iLens');
  const scene = gl.getUniformLocation(program, 'iScene');
  const pulse = gl.getUniformLocation(program, 'iPulse[0]');
  const palette = gl.getUniformLocation(program, 'iPalette');
  const shapeSpectrum = gl.getUniformLocation(program, 'iShapeSpectrum[0]');
  const accent = gl.getUniformLocation(program, 'iAccent[0]');
  const cloudTravel = gl.getUniformLocation(program, 'iCloudTravel');
  const starLight = gl.getUniformLocation(program, 'iStarLight[0]');
  const flight = gl.getUniformLocation(program, 'iFlight');
  const shutter = gl.getUniformLocation(program,'iShutter');
  const passage = gl.getUniformLocation(program,'iPassage');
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
    starLight, flight, shutter, passage, skyTime, heat, heatShape, heatCount, shapeSpectrum, accent, cloudTravel, volume, lens, scene, pulse, palette};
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
const options = a.presetParams ?? {};
// Track distance in the foreground. A unit in the molecular complex spans
// 72 of these units, so crossing a small cloud barely changes the horizon.
const cruise = .27;
const complexScale = 72;
const clock = a.analysisTime ?? timeNow;
const inputDt = Math.max(0, Math.min(.1, a.analysisDt ?? a.dt ?? 1 / 60));
// Ease manual changes in parallax. Reduced motion must cancel the lens
// immediately, and a new route must never inherit the previous camera.
const cameraTarget = a.reducedMotion ? 0 : options.camera ?? 1;
if (a.reducedMotion || s.starAudio !== audio || timeNow < s.heatTime) s.cameraGain = cameraTarget;
s.cameraGain += (cameraTarget - s.cameraGain) * -Math.expm1(-inputDt / .48);
const motion = s.cameraGain;
gl.uniform4f(s.surface.scene, options.stars ?? 1, options.dust ?? 1,
  options.emission ?? 1, a.reducedMotion ? 0 : options.echo ?? 1);
gl.uniform1i(s.surface.palette, options.gasPalette ?? 0);
const viewportAspect = p.width / Math.max(1, p.height);
const aspect = Math.min(1.45, viewportAspect);
const frequencyEdges = [0, 4, 9, 12];
if (s.starAudio !== audio || timeNow < s.heatTime) {
  s.starAudio = audio;
  s.nextStarId = 0;
  s.localStars = [];
  s.shipSteering = [0, 0];
  s.starUniforms = new Float32Array(96);
  s.starLights = new Float32Array(96);
  s.shapeSpectrum = new Float32Array(12);
  s.accents = new Float32Array(12);
  s.strikes = new Float32Array(12);
  s.flybyOffset = [0, 0];
  s.heatParcels = [];
  s.heatTime = timeNow;
  s.heatUniforms = new Float32Array(64);
  s.heatShapes = new Float32Array(32);
  s.processedPulses = 0;
  s.pulses = new Float32Array(48);
  s.travel = timeNow * cruise * (options.flight ?? 1) * (a.reducedMotion ? .08 : 1);
  s.nextFlare = clock + 12;
  s.drive = 0;
}
// The shared clock already includes tempo. Integrate changes of speed so
// adjusting the slider or ending a loud passage never moves a star backwards.
const heatDt = Math.min(.25, Math.max(0, timeNow - s.heatTime));
s.drive += (audio.body[0] - s.drive) * (1 - Math.exp(-inputDt / 1.35));
const speed = cruise * (options.flight ?? 1) * (a.reducedMotion ? .08 : 1 + (a.presetParams?.bassSurge??0.19)*s.drive);
s.travel += heatDt * speed;
const flight = s.travel / complexScale;
const sight = flight + 1.30;
// A slow survey pan with a gentle pullback. Tying the lens to distance
// keeps it still when flight is paused, even if a bass note is sustained.
const bank = motion * (.10*Math.sin(1.38*flight+.21) + .032*Math.sin(.21*s.travel));
const lens = 1 + motion * (a.presetParams?.lensBreath??0.035)*Math.sin(2.54*flight);
gl.uniform1f(s.surface.flight, flight);
// Faster local veils and slower intermediate nurseries enter from behind
// one another. Referencing integrated distance keeps both steady on pause.
gl.uniform2f(s.surface.cloudTravel, s.travel * 1.24, s.travel * .72);
gl.uniform2f(s.surface.lens, bank, lens);
if (!s.localStars.length) {
  for (let region = 0; region < 12; region++) {
    s.localStars.push(makeStar(region, timeNow - 1, flight, aspect, false, s.nextStarId++, a.seed));
    s.localStars.push(makeStar(region, timeNow - 1, flight, aspect, true, s.nextStarId++, a.seed));
  }
}
for (let i = 0; i < s.localStars.length; i++) {
  const star = s.localStars[i];
  // The swept shell builds over seconds, then refills slowly in silence.
  // Integrate before this frame's deposits so an onset never cuts instantly.
  star.cavity += (star.pressure - star.cavity) * (1 - Math.exp(-heatDt / 1.65));
  star.pressure *= Math.exp(-heatDt / 34);
  if (star.position[2] <= flight) {
    s.localStars[i] = makeStar(star.region, timeNow, flight, aspect, true, s.nextStarId++, a.seed);
  }
}

// Integrate a sparse, world-fixed heat field separately from the live event ring.
s.heatTime = timeNow;
for (let i = s.heatParcels.length - 1; i >= 0; i--) {
  const parcel = s.heatParcels[i];
  if (heatDt > 0) {
    const angle = 2.2 * Math.sin(parcel.y * 2.4 + parcel.z) + .48 * parcel.x;
    parcel.x += heatDt * (.042 + .027 * Math.cos(angle));
    parcel.y += heatDt * (.018 + .031 * Math.sin(angle));
    parcel.variance += .013 * heatDt;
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
// Use the shared analyzer's individual hits. Broad attack envelopes alone
// stay high through dense riffs and would leave the entire sky lit.
const strikeDecay = Math.exp(-inputDt / .18);
for (let i = 0; i < 12; i++) s.strikes[i] *= strikeDecay;
const groups = Object.values(a.groups ?? {});
const leadingHits = [null, null, null];
for (const g of groups) {
  if (!g.enabled || !g.hit || g.high < 25 || g.low >= 20000) continue;
  const group = g.low < 250 ? 0 : g.low < 4000 ? 1 : 2;
  const previous = leadingHits[group];
  if (!previous || (g.attack ?? g.level) > (previous.attack ?? previous.level)) leadingHits[group] = g;
}
for (const g of leadingHits) {
  if (!g) continue;
  const center = Math.sqrt(Math.max(25, g.low) * g.high);
  const index = Math.min(11, Math.floor(12 * Math.log(center / 25) / Math.log(800)));
  const strength = Math.min(1, (g.attack ?? g.level) * 1.26);
  if (s.strikes[index] < .16) s.strikes[index] = strength;
}
const shapeEase = 1 - Math.exp(-inputDt / .60);
for (let i = 0; i < s.shapeSpectrum.length; i++) {
  const level = audio.spectrum[i];
  const rise = level - s.shapeSpectrum[i];
  const group = i < 4 ? 0 : i < 9 ? 1 : 2;
  const hit = groups.length ? s.strikes[i] : audio.attack[group] * Math.min(1, level * 3.2);
  const target = Math.min(1, Math.max(0, rise)*2.15 + hit);
  // Let a hit bloom over several frames and outlast the transient.
  const tau = target > s.accents[i] ? .22 : .68 - group*.08;
  s.accents[i] = a.reducedMotion ? 0 :
    s.accents[i] + (target - s.accents[i]) * (1 - Math.exp(-inputDt / tau));
  s.shapeSpectrum[i] += rise * shapeEase;
}
gl.uniform4fv(s.surface.accent, s.accents);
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
const flybyEase = 1 - Math.exp(-heatDt * (options.flight ?? 1) / 1.02);
const flybyGain = .055 * motion / Math.max(.67, flybyWeight);
s.flybyOffset[0] += (flybyX * flybyGain - s.flybyOffset[0]) * flybyEase;
s.flybyOffset[1] += (flybyY * flybyGain - s.flybyOffset[1]) * flybyEase;
const offsetX = s.shipSteering[0] * .22 + s.flybyOffset[0];
const offsetY = s.shipSteering[1] * .15 + s.flybyOffset[1];
const yawX = s.shipSteering[0] * .25 - s.flybyOffset[0] * .14 + motion*.085*Math.sin(2.73*flight);
const yawY = s.shipSteering[1] * .20 - s.flybyOffset[1] * .14;
const here = [route[0] + offsetX, route[1] + offsetY];
const look = [(ahead[0] - route[0]) * .42 + yawX, (ahead[1] - route[1]) * .42 + yawY];
gl.uniform4f(s.surface.camera, here[0], here[1], look[0], look[1]);
// A bend in the route translates the foreground without swinging the sky.
// All depth ranges share the same ray, roll and integrated flight distance.
const localX = motion * (.69*Math.sin(.61*s.travel) + .29*Math.sin(1.17*s.travel));
const localY = motion * (.43*Math.sin(.79*s.travel+.4) - .14*Math.sin(1.27*s.travel));
// Evaluate the tangent analytically, independent of frame rate.
const shutter = Math.min(.004, speed * heatDt / Math.max(inputDt, .001) / 120);
gl.uniform3f(s.surface.shutter,
  shutter * motion * (.69*.61*Math.cos(.61*s.travel) + .29*1.17*Math.cos(1.17*s.travel)),
  shutter * motion * (.43*.79*Math.cos(.79*s.travel+.4) - .14*1.27*Math.cos(1.27*s.travel)),
  shutter);
gl.uniform4f(s.surface.passage, localX + offsetX, localY + offsetY,
  s.travel, ((Number(a.seed) || 0) >>> 0) % 997);

// Inverse of the GLSL camera ray for both pointer picking and stereo aim.
const cosBank = Math.cos(bank) / lens, sinBank = Math.sin(bank) / lens;
function project(star, depth) {
  const dx = (star.position[0] - here[0]) / depth - look[0];
  const dy = (star.position[1] - here[1]) / depth - look[1];
  return [dx*cosBank + dy*sinBank, dy*cosBank - dx*sinBank];
}
if (pointing && mouse.clicked) {
  let nearest = null;
  let distance = Infinity;
  for (const star of s.localStars) {
    const depth = star.position[2] - flight;
    if (depth <= .075 || depth > 3.65) continue;
    const [x, y] = project(star, depth);
    if (Math.abs(x) > viewportAspect || Math.abs(y) > 1) continue;
    const score = Math.hypot(x - targetX * viewportAspect, y - targetY);
    if (score < distance) {
      distance = score;
      nearest = star;
    }
  }
  if (nearest) {
    nearest.boostAt = timeNow;
    nearest.boostGain = .48;
    nearest.pulseAt = timeNow;
    nearest.pulse = .56;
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
    const [x, y] = project(star, depth);
    if (depth < 1 || depth > 3.65 || Math.abs(x) > aspect * .92 || Math.abs(y) > .75) continue;
    const score = Math.abs(x - aim) + Math.abs(y) * .3;
    if (score < best) {
      selected = i;
      best = score;
    }
  }
  if (selected < 0) continue;
  const star = s.localStars[selected];
  // Riffs can flicker from note to note. Only an emphatic onset after
  // the shared cooldown can launch a large flare across this whole field.
  if (timeNow - star.pulseAt > .36) {
    const flare = !a.reducedMotion && strength >= .84 && clock >= s.nextFlare;
    star.pulseAt = timeNow;
    star.pulse = strength * (flare ? .88 : .31);
    if (flare) {
      star.boostAt = timeNow;
      star.boostGain = .55;
      s.nextFlare = clock + 30;
    }
  }
  addStarHeat(s.heatParcels, star, strength * .19, group * .5, .075);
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
    ? (1 - Math.exp(-age / (a.presetParams?.nebulaStarAttack??.32))) * Math.exp(-age / (a.presetParams?.nebulaStarDecay??1.65)) * tail * tail * (3 - 2 * tail)
    : 0;
  const waveAge = Math.min(1, (timeNow - star.pulseAt) / (.82 + star.pulse));
  s.pulses[2*i] = .035 + (.12 + .43*star.pulse)*waveAge;
  s.pulses[2*i+1] = star.pulse * (1-waveAge)**2 * Math.min(1, waveAge*5);
  const peak = a.reducedMotion ? 0 : star.boostGain;
  s.starLights.set([boost * peak, star.radius, star.temperature, star.cavity], i * 4);
  s.starUniforms[i * 4] = (star.position[0] - here[0]) / depth;
  s.starUniforms[i * 4 + 1] = (star.position[1] - here[1]) / depth;
  s.starUniforms[i * 4 + 2] = sheet;
  s.starUniforms[i * 4 + 3] = star.region + appear * .5;
}
gl.uniform4fv(s.surface.localStars, s.starUniforms);
gl.uniform4fv(s.surface.starLight, s.starLights);
gl.uniform2fv(s.surface.pulse, s.pulses);
for (let i = 0; i < s.heatParcels.length; i++) {
  const parcel = s.heatParcels[i];
  // Diffusion enlarges the glowing region and lowers its peak brightness.
  s.heatUniforms.set([parcel.x, parcel.y, parcel.z,
    parcel.radiance * Math.min(1, .11 / parcel.variance)], i * 4);
  s.heatShapes.set([parcel.variance, parcel.hardness], i * 2);
}
gl.uniform1i(s.surface.heatCount, s.heatParcels.length);
gl.uniform4fv(s.surface.heat, s.heatUniforms);
gl.uniform2fv(s.surface.heatShape, s.heatShapes);
// Only the layered volume needs the long integration. Composite the sky
// and final grade at the full output resolution.
const volume=s.surface.volume;
if(volume){
  const maxPixels = [0, 1250000, 1700000, 3200000][a.shaderTier ?? 3];
  const ratio=Math.sqrt(maxPixels/(width*height));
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
