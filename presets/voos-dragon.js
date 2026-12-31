// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Vertigem composites the ice tunnel and the original 2D dragon.
if(a.presetParams?.model===8){
 if(!s.vertigo){
  const canvas=document.createElement('canvas'),resume=s.dispose;
  s.flight?.canvas.remove();
  s.vertigo={canvas,resume,scene:{}};
  s.dispose=()=>{s.vertigo.scene.dispose?.();canvas.remove();resume?.()};
 }
 const {canvas,scene}=s.vertigo;
 if(s.flight)s.flight.previous=a.steadyTime??a.time;
 if(canvas.width!==p.width)canvas.width=p.width;
 if(canvas.height!==p.height)canvas.height=p.height;
 vertigem({width:p.width,height:p.height,drawingContext:canvas.getContext('2d')},a,scene);
 if(a.directWebGL&&a.presentWebGL)a.presentWebGL(canvas);
 else p.drawingContext.drawImage(canvas,0,0);
 return;
}
if(s.vertigo){
 const {scene,canvas,resume}=s.vertigo;
 scene.dispose?.();canvas.remove();s.vertigo=null;s.dispose=resume;
}
s.ryuAudio=window.PutsPista.listen(a,s.ryuAudio);
window.PutsVoos.draw(p,a,s,frame=>{
const {add,sub,mul,dot,len,norm,mix,cross,rand,tri,quad,shade=(p)=>p,softQuad=quad,box,ball,gem,rod,stationary,glow,camera,sky,atmosphere,dt,bass,mid,hi,hit,energy,wide,phase,reduced,variant,mem}=frame;
// IDs 2–6 used to be palettes. Keep the two flights on independent
// clocks so a visit to the original never skips a stretch of the chase.
const versions=mem.versions??={previous:frame.T,elapsed:0,distance:0,original:{}};
const delta=Math.max(0,frame.T-versions.previous);
versions.previous=frame.T;
if(variant===7){
 versions.elapsed+=dt;
 versions.distance+=delta;
 return originalRyu({...frame,variant:0,t:versions.elapsed,T:versions.distance,mem:versions.original});
}
const t=frame.t-versions.elapsed,T=frame.T-versions.distance;
// Ryū | The flying sanctuary. Distances in metres, with the observer at local z=0.
const {sin,cos,sqrt,PI,abs,min,max,floor,pow,exp}=Math;
const tau=2*PI, up=[0,1,0],clamp=x=>min(1,max(0,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
const palettes=[
 // Zenith, haze, abyss, sun, cliff, stone, foliage, temple, scales, belly, crest, whiskers, energy, eyes
 ['#50669c','#ffcc9a','#ac656c','#fff1be','#322744','#915653','#294340','#af342a','#ef8c25','#ffe9ae','#b32e13','#ffdd76','#ffb52c','#3cfdf6'],
 ['#577eab','#ffe9de','#6187ae','#fff8f1','#16324f','#72939c','#d2e8ec','#7b3435','#cedeeb','#ffefdb','#4263a4','#fffddd','#a9fcff','#ff7a29'],
 ['#184d73','#ffe293','#3f7973','#fff4bd','#102944','#4b6562','#1c6a42','#bd3325','#00a67e','#ffdf98','#0c4c55','#ffcb77','#50ffbc','#ffb42c'],
 ['#050925','#596499','#191d4a','#9dbbee','#081127','#23395e','#0a2140','#704271','#342b56','#6991a8','#0689e6','#7ee9ff','#1569ff','#64fffc'],
 ['#0b0628','#8b5e98','#181750','#ffdccc','#161135','#564269','#492983','#613663','#7a4ad2','#ffcef0','#3441ce','#fc9eff','#56caff','#fff46a'],
 ['#020724','#224369','#091539','#91b5dd','#06132b','#255164','#15454e','#993751','#26b999','#ccfff6','#255788','#89ffef','#5effce','#ff9bf7'],
 ['#0d041e','#883045','#260c26','#f9793e','#170e22','#67344b','#41182b','#962332','#b62738','#ffc273','#52152e','#ffb451','#ff5019','#fff9a3']
];
// The relationship is independent of the landscape and its light.
const worldSeed=s.ryuAudio.seed||547;
const seed=(i,j)=>rand(239*i+13*j+930+worldSeed*17);
const mood=[5,4,0,3,6,2,1][Math.abs(Math.trunc(worldSeed+6))%7],[zen,haze,abyss,sun,rock,stone,foliage,lacquer,baseScale,belly,baseCrest,ivory,fire,iris]=palettes[mood];
const night=mood>=3;
// Ordinary passages share a pitch. Longer valleys, caverns and powered
// climbs have separate world and arc lengths, stored on the same route.
const pitch=124,lap=106,legs=[0,1,4,2,3];
function terrainKind(round,n){
 if(n<2&&round!==0&&seed(round,301)>.45)return 1-n;
 // Swap equal-length straights as a pair. The first return to the
 // sanctuary remains available for the ambush learned on lap one.
 if(round>=2&&(n===2||n===4)&&seed(round,302)<.54)return legs[6-n];
 return legs[n];
}
const guarding=variant===1;
// Changing motion preferences must not teleport the camera.
const travel=mem.travel??={time:T,position:T*(reduced?10:19)+18};
// A sustained phrase opens a fast run. Ease off before an orbit
// and keep the audio clock independent of the speed of the landscape.
const audio=s.ryuAudio;
const advance=max(0,T-travel.time);
const runTime=advance>0?audio.dt:0;
const jet=travel.jet??={age:20,wait:4.7,heat:0};
jet.age+=runTime;
jet.wait=max(0,jet.wait-runTime);
jet.heat=clamp(jet.heat+runTime*(audio.energy>.34?1:-.75));
const ceiling=326;
const ease=v=>{const u=clamp(v);return u*u*u*(10+u*(6*u-15))};
// Build once, in seconds. In the unpowered interval the two velocities
// are exactly (horizontal drift, -g*t). The drive tapers out before it.
function buildJump(){
 const g=14,drift=13,peak=14.4,power=peak-3,dt=1/120;
 const samples=[];
 let s=0;
 function append(time,y,z){
  const last=samples[samples.length-1];
  if(last)s+=Math.hypot(y-last.y,z-last.z);
  samples.push({s,time,y,z});
 }
 // Integral of a smooth launch and a long powered chase. Solve the
 // initial thrust so the last second of power hands off to gravity.
 const topSpeed=2.5*g,sustain=power-2;
 const rise=ceiling-2*g-topSpeed+g/6;
 const startSpeed=(rise-.5*sustain*topSpeed)/(1+.5*sustain);
 const ramp=u=>u**3*(1-.5*u);
 for(let j=0;j<=Math.round(peak/dt);j++){
  const time=j*dt,v=clamp(time/3),w=time-power;
  const z=drift*time+18*(v-ramp(v));
  let y;
  if(time<=2)y=2*startSpeed*ramp(time/2);
  else if(w<0)y=startSpeed*(time-1)+(topSpeed-startSpeed)*sustain*ramp((time-2)/sustain);
  else if(w<1)y=rise+topSpeed*w-g*w**3/6;
  else y=ceiling-g*.5*(peak-time)**2;
  append(time,y,z);
 }
 const summit=s;
 // Shoot for a level tangent above the actual runway. Solve the start
 // of the turn backwards from the height it consumes at entry speed.
 // Angular speed ramps at both ends and normal load is bounded by v²/r.
 function descent(duration,save){
  let drop=0,v=0,z=samples[Math.round(peak/dt)].z;
  const steps=Math.ceil(duration/dt),h=duration/steps;
  for(let i=1;i<=steps;i++){
   const t=(i-.5)*h;
   const a=(g+7*smooth((t-2)/1.7)) * smooth((duration-t)/.54);
   drop+=h*(v+.5*a*h);v+=a*h;z+=h*drift;
   if(save)append(peak+i*h,ceiling-drop,z);
  }
  const speed=Math.hypot(v,drift),angle=Math.atan2(v,drift);
  const turn=max(1.75,1.5*angle*speed/98),count=Math.ceil(turn/dt);
  const arc=speed*turn/count;
  for(let i=1;i<=count;i++){
   const theta=angle*(1-smooth((i-.5)/count));
   z+=arc*cos(theta);drop+=arc*sin(theta);
   if(save)append(peak+duration+i*turn/count,ceiling-drop,z);
  }
  return {drop,speed,z,turn};
 }
 let lo=3,hi=7;
 for(let i=0;i<22;i++){
  const test=.5*(lo+hi);
  if(descent(test,false).drop>ceiling)hi=test;else lo=test;
 }
 const pull=peak+hi,{speed,z,turn}=descent(hi,true);
 const level=pull+turn,glide=5;
 // Integral of smooth braking. Both speed and acceleration match the arc.
 for(let i=1;i<=glide/dt;i++){
  const u=i*dt/glide;
  append(level+i*dt,0,z+glide*(speed*u+(19-speed)*u**3*(1-.5*u)));
 }
 const end=samples[samples.length-1];
 return {samples,peak,pull,level,summit,touch:z,end};
}
const jump=mem.jump??=buildJump();
function flightAt(s){
 if(s<=0)return {y:0,z:s,time:s/19,speed:19};
 if(s>=jump.end.s)return {y:0,z:jump.end.z+s-jump.end.s,time:jump.end.time+(s-jump.end.s)/19,speed:19};
 const list=jump.samples;
 let i=0,j=list.length-1;
 while(j-i>1){
  const mid=(i+j)>>1;
  if(list[mid].s<=s)i=mid;else j=mid;
 }
 const a=list[i],b=list[j],f=(s-a.s)/(b.s-a.s);
 return {y:a.y+f*(b.y-a.y),z:a.z+f*(b.z-a.z),time:a.time+f*(b.time-a.time),speed:(b.s-a.s)/(b.time-a.time)};
}
// Regional features are anchored to the valley grid. The 12 regions
// and 5 flight patterns interleave, so a landmark gets a new context.
const provinces=['blossom','bridges','capital','jade','lake','forest','falls','ruins','snow','storm','caldera','isles'];
// Each group contains a full underground traverse and a rolling valley.
// Keep the first lake ice-free and transpose its climate with a later
// province, so even the short introductory circuit has a valid habitat.
const region=site=>{
 const i=floor(site/5),block=floor(i/12),stride=[1,5,7,11][floor(seed(block,599)*4)];
 const offset=floor(seed(block,602)*12);
 const id=((i*stride+offset)%12+12)%12;
 if(block===0&&[8,10].includes(offset))return provinces[id===offset?5:id===5?offset:id];
 return provinces[id];
};
const atlas=mem.atlas??={sites:[],first:-6};
const sites=atlas.sites;
function site(i){return sites[i-atlas.first]}
function extend(i){
 const kind=terrainKind(floor(i/5),((i%5)+5)%5),air=figure(i)===1;
 const type=passType(i),width=air?jump.end.z+132:type===5?552:type===2?372:pitch;
 const extra=air?jump.end.s-jump.end.z:kind<3?lap:0;
 const prev=sites[sites.length-1];
 const z=prev?prev.z+prev.width:0;
 const q=prev?prev.q+prev.extra+prev.width:0;
 const cut=air?width-62:width/2;
 sites.push({index:i,kind,z,q,air,extra,width,cut,type,biome:region(i),center:q+(air?jump.summit:extra/2)});
}
if(!sites.length){
 for(let i=atlas.first;i<=16;i++)extend(i);
 const z=site(0).z,q=site(0).q-62;
 for(const v of sites){v.z-=z;v.q-=q;v.center-=q}
}
while(sites[sites.length-1].q<travel.position+1600)extend(sites.length+atlas.first);
function locate(value,arc){
 let lo=0,hi=sites.length-1;
 while(hi-lo>1){
  const k=(hi+lo)>>1,v=sites[k];
  if(value<(arc?v.q:v.z))hi=k;else lo=k;
 }
 return sites[lo];
}
function siteZ(i){return site(i).z}
function nearest(w){
 const v=locate(w,false);
 return w-v.z<v.cut?v:site(v.index+1);
}
function station(q){
 let v=locate(q,true);
 if(q>=v.q+v.extra+v.cut)v=site(v.index+1);
 const {index,kind,extra,air}=v,along=q-v.q;
 const flight=air?flightAt(along):null;
 const run=air?flight.z:along<0?along:max(0,along-extra);
 return {kind,index,d:q-v.center,run,side:kind===2?-1:1,flight,along};
}
const previousLeg=station(travel.position);
const climbing=!!previousLeg.flight;
if(!reduced&&!climbing&&runTime>0&&!audio.quiet&&!jet.wait&&jet.heat>.54&&
   (audio.attack||audio.energy>.49)&&previousLeg.run>4&&previousLeg.run<42&&
   (mem.ryu?.phrase?.age??30)>9){
 jet.age=0;jet.wait=16+seed(previousLeg.index,318)*7;
}
const powerRun=smooth(jet.age/.9)*smooth((9.6-jet.age)/2.1);
const straight=smooth((abs(previousLeg.run)-5)/28);
const fast=reduced||climbing?0:powerRun*(.42+.58*straight)*smooth(((mem.ryu?.phrase?.age??30)-.6)/3.4);
const cruise=reduced?10:19*(1+.32*(travel.boost||0)+1.22*fast+.48*(travel.mana||0));
function speedAt(q){
 const leg=station(q),i=leg.index-(leg.run<0?1:0);
 const span=site(i),d=siteZ(leg.index)+leg.run-span.z-span.width/2;
 if(leg.flight&&leg.along>=-26){
  const pace=leg.flight.speed*(reduced?.63:1);
  return pace+(cruise-pace)*smooth((leg.along-jump.end.s)/54);
 }
 const edge=span.width/2-abs(d),blend=smooth((edge-7)/24);
 if(span.type===5)return cruise+(18.4-cruise)*blend;
 if(span.type===2){
  const slope=slopeAt(i,d);
  const speed=23.5-3.1*Math.tanh(slope*2)+1.5*(travel.mana||0);
  return cruise+(speed-cruise)*blend;
 }
 return cruise;
}
// Midpoint integration also covers a frame straddling two phases.
let travelStep=0;
for(let left=advance;left>0;){
 const h=min(left,1/90),q=travel.position+travelStep;
 travelStep+=h*speedAt(q+.5*h*speedAt(q));
 left-=h;
}
travel.position+=travelStep;
travel.time=T;
const progress=travel.position,here=station(progress);
const z0=siteZ(here.index)+here.run;
const path=z=>{
 const q=z0+z;
 return [13*sin(q*.016)+5.4*sin(q*.028),9*sin(q*.021)+2.9*sin(q*.043+.45),z];
};
function climateAt(w){
 const v=locate(w,false),d=w-v.z-v.width/2;
 const a=region(v.index),b=region(v.index+1);
 return {a,b,k:a===b?0:smooth((d+89)/178)};
}
const airZone=climateAt(z0),local=region(here.index);
const climate=name=>(airZone.a===name?1-airZone.k:0)+(airZone.b===name?airZone.k:0);
const skyRun=!!here.flight,flightTime=here.flight?.time??-10;
const altitude=skyRun?here.flight.y/ceiling:0;
const thinAir=smooth((altitude-.34)/.57);
const beyond=skyRun?ease((here.along+42)/34)*ease((jump.end.s+46-here.along)/46):0;
const tumbling=beyond*smooth((flightTime-jump.peak)/2)*smooth((jump.level-flightTime)/1.8);
const spentAir=skyRun?smooth((flightTime-jump.peak+3)/2)*smooth((jump.peak+3-flightTime)/2):0;
const ignition=skyRun?smooth((flightTime+1.6)/1.4)*smooth((2-flightTime)/1.5):0;
const bore=passAt(0);
const underground=bore.kind===5?smooth((187-abs(bore.d))/48):0;
const weather=climate(local)*(1-underground)*(1-thinAir)*(1-.65*beyond);

// One pass between adjacent landmarks, keyed by its left station.
// Both halves of a station boundary sample the same world coordinates.
function passType(index){
 if(index<0)return 1;
 if(figure(index)===1)return 6;
 if(index<5)return [0,4,5,3,2][index];
 const block=floor(index/5),n=index-5*block;
 if(n===4)return 2;
 const wet=2+floor(2*seed(block,912));
 if(n===wet)return region(index)==='caldera'?1:4;
 if(n===5-wet)return 5;
 return [0,1,3][(n+floor(seed(block,909)*3))%3];
}
// A loop has room for one of three aerial figures without changing
// distance, timing or the physical location of subsequent landmarks.
function figure(index){
 if(index<5||index%5>1)return 0;
 const round=floor(index/5);
 const slot=round<=3?(round-1)%2:floor(2*seed(round,926));
 if(index%5!==slot)return 0;
 const choice=(round-1)%3;
 if(choice===2)return 3;
 const mirror=round>3&&seed(floor((round-1)/3),927)<.5;
 return (choice===0)!==mirror?1:2;
}
// The same field feeds water geometry, the dives and both cameras.
// Short cycles of four contain a coast, a bare lake, a river and koi.
function waterType(i){
 const round=floor(i/5),group=floor(round/4);
 const phase=seed(group,753);
 return (round+floor(4*phase)*(group>0?1:phase<.49?1:0))%4;
}
function swellAt(i,d){
 const phase=seed(i,620)*1.7;
 const roll=.113*d+phase+.69*sin(.042*d+phase)+.31*sin(.083*d);
 const rise=4.6+1.6*sin(.036*d+phase)+seed(i,928);
 return -8.6-rise*cos(roll)+2.1*sin(.054*d+.4)+.58*cos(.192*d+phase);
}
function slopeAt(i,d){
 return .5*(swellAt(i,d+1)-swellAt(i,d-1));
}
function lakeLevel(center){return path(center)[1]-9}
function passAt(z){
 const span=locate(z0+z,false),index=span.index,center=span.z+span.width/2-z0;
 const d=z-center,kind=passType(index);
 const weight=kind===6?0:kind===5?smooth((261-abs(d))/35):kind===2?smooth((172-abs(d))/26):smooth((39-abs(d))/26);
 return {index,center,d,kind,weight};
}
// This is also the centre line of the riverbed. A trough bends across
// the line of flight, while a divided pass reserves a lane on each side.
function stream(index,d){
 const bend=seed(index,907)>.5?1:-1;
 return bend*(5.8*sin(d*.081)+2.6*sin(.14*d+index*.83));
}
// A sunken river winds between two sinkholes. In the gallery the
// centreline, floor, roof, banks and shadow casters share one datum.
const piers=[-104,0,104];
function cavern(index,d,lane=0){
 const z=siteZ(index)+site(index).width/2+d-z0;
 const open=path(z),deep=ease((249-abs(d))/96);
 const hand=seed(index,932)<.5?-1:1;
 const x=8*sin(.035*d+index)+4*sin(.061*d+index*.7);
 const y=-47-16*ease((146-abs(d))/112)+2.6*sin(.05*d+index);
 const base=mix(add(open,[0,-5,0]),[x,y,z],deep);
 if(!lane)return base;
 const first=ease((44-abs(d+104))/29),last=ease((44-abs(d-104))/29);
 const turn=ease((56-abs(d))/39);
 const side=lane===2&&!guarding?-1:1;
 // The pearl spirals down the central pillar. The dragon cuts across
 // the other side and rejoins it before the second fork.
 if(side===-1&&abs(d)<56){
  const u=smooth((d+43)/86),a=PI*(3*u-0.5);
  const orbit=add(cavern(index,0),[hand*14*cos(a),8-7*u,17*sin(a)]);
  return mix(base,orbit,ease((56-abs(d))/24));
 }
 const bend=13*first-13*turn+side*13*last;
 return add(base,[hand*bend,2.3*sin(.092*d)*deep+(lane===2?2.5:0),0]);
}
function gorgeRoute(point,shortcut){
 const {index,d,kind,weight}=passAt(point[2]);
 if(!weight)return point;
 if(kind===5)return mix(point,cavern(index,d,1),weight);
 if(kind===2){
  const trough=path(point[2]);
  // Leave the crest on the downhill tangent, then settle onto
  // the next slope. Match both ends of each small ballistic hop.
  const phase=seed(index,620)*1.7;
  const cycle=(.113*d+phase)/tau;
  const u=clamp((cycle-floor(cycle)-.46)/.43);
  const hop=16*u*u*(1-u)*(1-u)*(shortcut?4.5:3.3);
  const height=swellAt(index,d)+(shortcut?5.9:3.86)+hop;
  return mix(point,add(trough,[stream(index,d)*.52,height,0]),weight);
 }
 const bank=stream(index,d);
 const side=seed(index,912)>.5?1:-1;
 const turn=kind===0?(shortcut?-9.3:10.8)*side*cos(d*.078):
  kind===3?5.7*side*sin(.138*d+(shortcut?.85:0)):0;
 if(kind===4){
  const form=waterType(index);
  const heading=seed(index,917)-.5;
  const bend=form===2?bank:bank*.39+heading*d*.76;
  const mid=point[2]-d;
  const axis=form===2?path(point[2])[0]:path(mid)[0];
  const altitude=shortcut?1.16+1.7*abs(heading):2.81+.36*(1+sin(.21*d));
  return mix(point,[axis+bend+side*(shortcut?-2:1.8),lakeLevel(mid)+altitude,point[2]],weight);
 }
 const dive=kind===1?-9+3.4*sin(.13*d):kind===3?-5.8+4.5*sin(.16*d):shortcut?1.4:-6;
 const bed=path(point[2]);
 return mix(point,add(bed,[bank+turn,dive,0]),weight);
}
const channels=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255);
const twilight=.5+.5*sin(.0041*progress+.73*worldSeed);
// Pista's adaptive energy captures changes in playing style. Gate it
// with actual loudness so a quiet sustained note doesn't cause rain.
const front=mem.front??={cloud:0,last:-10,serial:0};
// The player's volume is RMS, usually far below the normalized
// per-band levels. Keep quiet passages clear even after peak adaptation.
const load=smooth((audio.energy-.19)/.29)*smooth((audio.volume-.035)/.081);
const airMass=.51+.49*cos(progress*.0062+worldSeed);
const saturation=audio.quiet?0:load*(.46+.54*airMass);
front.cloud+=(saturation-front.cloud)*(1-exp(-runTime/(saturation>front.cloud?3.6:2.45)));
const storm=max(.72*climate('storm'),front.cloud)*(reduced?.35:1)*(1-.92*thinAir)*(1-underground);
if(!reduced&&runTime>0&&storm>.48&&!audio.quiet&&audio.strikes[0]&&
   t-front.last>4.6+seed(front.serial,954)*3.2){
 front.last=t;
 front.z=z0+51+33*seed(++front.serial,955);
}
const flashSky=reduced?0:storm*(1-smooth((t-front.last)/.48));
const stormLight=max(.87*storm,.68*climate('caldera'));
const skyTone=(base,dusk,shadow)=>mix(mix(channels(base),channels(dusk),twilight*.51),mix(channels(shadow),[.61,.67,.91],flashSky*.37),stormLight);
// A slow change in illumination, independent of the audio gain and
// geometry cache. Night palettes stay nocturnal through the whole arc.
const skyPhase=(progress-1120)*tau/1840;
const nightfall=night?1:max(thinAir,smooth((.54+cos(skyPhase))/1.3));
const blueHour=4*nightfall*(1-nightfall);
const azimuth=-.46-.64*cos(skyPhase)+.24*sin(.0013*progress+worldSeed);
// Keep the sun fixed in the world above the cloud deck. As the
// atmosphere thins the halo contracts and the white core emerges.
const orbitalLight=smooth((altitude-.045)/.56);
const moon=mix([sin(azimuth),.09+.21*nightfall+.13*twilight,cos(azimuth)],[-.365,.478,.811],orbitalLight);
const deepSky=night?zen:'#091638',distant=night?haze:'#40548a';
const horizon=mix(skyTone(haze,night?'#366b9b':'#ffd49f','#495574'),channels('#a8413a'),.68*climate('caldera')*stormLight);
const summitSky=skyTone(zen,night?'#352462':'#276eb7','#100f30');
const ambient=night?channels(abyss):mix(channels(abyss),channels('#121d4a'),nightfall);
const starLight=night?channels(sun):mix(channels(sun),channels('#94c2ff'),nightfall);
const horizonRay=mix(horizon,channels('#dc797c'),blueHour*.48*(1-storm));
sky(mix(mix(summitSky,channels(deepSky),night?.08:.91*nightfall),[.008,.014,.052],thinAir),
 mix(mix(horizonRay,channels(distant),night?.08:nightfall*(.94-.47*storm)),[.058,.072,.14],thinAir),
 mix(ambient,[.18,.28,.45],thinAir),moon,mix(starLight,[1.06,1.045,.99],orbitalLight),
 220-28*nightfall+altitude*103,nightfall*1.15+4.8*thinAir,
 (mood===5?.052:mood===6?.123:.107-.028*nightfall)*(1-orbitalLight)+.063*orbitalLight,
 mood===5?1:mood===6?2:0,reduced?0:t,beyond,thinAir);
// Keep terrain in its own coordinate system while the lighting changes.
// Rods deliberately have no end caps. A planted detail needs a
// load-bearing surface, including when seen from high above.
function terrace(O,r,c,n=16){
 const point=k=>add(O,[r*cos(tau*k/n),0,r*sin(tau*k/n)]);
 for(let k=0;k<n;k++)tri(O,point(k),point(k+1),c,.16,.37);
}
// Reconstructing (siteZ - cameraZ) + cameraZ can drift by a few
// doubles. Use the same precision as the stored mesh for cache keys.
const columnKey=x=>Math.fround(x);
function pagoda(x,y,z,size,floors,broken=false){
 const P=(a,b,c)=>[x+a*size,y+b*size,z+c*size];
 const address=Math.round(z+z0),style=seed(address,308),tower=size>=2;
 const eaves=tower?3.26+.58*style:3.1+.59*style,swirl=.71+.45*seed(address,94);
 stationary('roof:'+worldSeed+':'+address+':'+columnKey(x)+':'+size+':'+floors+':'+broken,z0,()=>{
 for(let l=0;l<floors;l++){
  const k=1-l*(.079+.037*style),h=l*3;
  const collapsed=broken>.76&&l===0;
  if(collapsed){
   // Two surviving wings expose the lacquered interior at the torn corner.
   box(P(.72,h+1.2,0),[2.56*size,2.6*size,4*size],lacquer);
   box(P(-1.28,h+1.2,-.73),[1.44*size,2.6*size,2.54*size],rock);
   rod(P(-1.92,h,.54),P(-1.08,h+1.66,1.7),.19*size,.056*size,ivory,.26,.4,5);
  }else box(P(0,h+1.2,0),[4*k*size,2.6*size,4*k*size],lacquer);
  for(const dir of [-1,1])for(let i=-1;i<=1;i++){
   if(collapsed&&dir*i===-1)continue;
   const frame=1.32*k*i;
   box(P(frame,h+1,dir*2.01*k),[.67*k*size,1.46*size,.06*size],night?'#ffbd78':ivory,.63);
   box(P(dir*2.01*k,h+1,frame),[.06*size,1.46*size,.67*k*size],night?'#ffbd78':ivory,.63);
  }
  if(tower)for(const d of [-1,1]){
   for(const m of [-1,1]){
    if(collapsed&&m===-1&&d===1)continue;
    const corner=P(1.97*m*k,h,1.97*d*k);
    rod(corner,add(corner,[0,size*2.54,0]),size*.136,size*.11,rock,.21,.46,9);
    for(let q=0;q<3;q++){
     const arm=.27+.155*q;
     box(P(1.97*m*k,h+1.72+.19*q,1.97*d*k),[size*arm*2,.17*size,size*arm*2],q===1?ivory:lacquer,.27,.32);
    }
   }
   if(!collapsed)for(const hh of [.56,1.39]){
    box(P(0,h+hh,d*2.045*k),[3.6*k*size,.054*size,.07*size],lacquer,.15);
    box(P(d*2.045*k,h+hh,0),[.07*size,.054*size,3.6*k*size],lacquer,.15);
   }
  }
  if(tower)for(const d of [-1,1])for(const j of [-1,0,1]){
   if(collapsed&&d*j===-1)continue;
   const u=1.32*k*j;
   box(P(u,h+1,d*2.04*k),[.075*size,1.5*size,.068*size],rock,.13);
   box(P(d*2.04*k,h+1,u),[.068*size,1.5*size,.075*size],rock,.13);
  }
  box(P(0,h+1.92,0),[4.6*k*size,.17*size,4.6*k*size],ivory,.29,.41);
  for(let side=0;side<4;side++){
   const roof=(v,f)=>{
    const u=side*PI/2,w=k*(eaves-(eaves-1.36)*f);
    const y=h+2.11+1.57*f*f+swirl*v*v*(.96-.9*f)**2;
    return P((cos(u)-v*sin(u))*w,y,(sin(u)+v*cos(u))*w);
   };
   for(let j=-2;j<2;j++){
    let a=roof(j*.5,0),b=roof((j+1)*.5,0);
    if(collapsed&&((side===1&&j===1)||(side===2&&j===-2)))continue;
    if(broken>.55&&l===0&&((side===1&&j===0)||(side===2&&j===-1)))continue;
    if(broken&&l===0&&((side===1&&j===1)||(side===2&&j===-2))){
     // Leave a jagged triangle and a strip of the gilded trim.
     const A=side===1?a:b,B=side===1?b:a;
     const inner=roof(side===1?.5:-.5,1),edge=mix(A,B,.8-.61*broken);
     quad(A,edge,mix(edge,roof(side===1?1:-1,1),.42),inner,rock,.04,.33);
     tri(inner,roof(side===1?1:-1,1),mix(edge,inner,.36),rock,.05,.3);
     rod(A,edge,size*.085,size*.044,ivory,.36,.4,4);
     continue;
    }
    const strips=tower?5:2,rows=tower?5:2;
    for(let n=0;n<strips;n++){
     const u=(j+n/strips)*.5,v=u+.5/strips;
     const A=roof(u,0),B=roof(v,0);
     rod(A,B,size*.072,size*.072,ivory,.29,.44,5);
     for(let m=0;m<rows;m++){
      const c=roof(u,m/rows),d=roof(u,(m+1)/rows);
      quad(c,roof(v,m/rows),roof(v,(m+1)/rows),d,rock,.075+.025*(n%2),.52);
      if(tower&&(n%2===0||j===-2))rod(c,d,size*.028,size*.023,n===0&&j===-2?ivory:stone,.21,.6,4);
     }
    }
    if(j===-2&&tower){
     const tassel=add(a,[0,-.48*size,0]);
     rod(a,tassel,.047,.032,ivory,.25,.32,4);
     ball(tassel,[.14*size,.21*size,.14*size],'#ff7738',1.1,.24,undefined,8);
     glow(tassel,size*.74,'#ff7945',.61);
    }
   }
  }
 }
 const crown=floors*3;
 terrace(P(0,crown+.64,0),size*1.38*(1-(floors-1)*(.079+.037*style)),rock,12);
 rod(P(0,crown,0),P(0,crown+3,0),size*.36,.012,ivory,.36);
 for(let l=0;l<5;l++)rod(P(0,crown+1+l*.32,0),P(0,crown+1.09+l*.32,0),size*(.5-.08*l),size*(.33-.052*l),ivory,.48,.5,9);
 });
 if(tower)for(let l=0;l<floors;l++)for(const side of [-1,1]){
  const w=2*(1-l*(.079+.037*style));
  glow(P(side*w,l*3+1,0),size*1.73,'#ffad55',.13+.15*mid);
 }
}
// A tapered spine of stone swept through four control points. Keep a
// continuous transverse frame even when the rock bends over a pass.
function crag(A,B,C,D,base,tip,key,cap,steps=12){
 const sides=17,lichen=channels(cap);
 let prev,axis=null;
 const point=u=>mix(mix(mix(A,B,u),mix(B,C,u),u),mix(mix(B,C,u),mix(C,D,u),u),u);
 const flute=3+floor(seed(key,43)*4),turn=seed(key,63)*tau;
 for(let k=0;k<=steps;k++){
  const u=k/steps,O=point(u);
  const F=norm(sub(point(u+.003),point(u-.003)));
  axis=axis?norm(sub(axis,mul(F,dot(axis,F)))):norm(cross(F,abs(F[2])<.9?[0,0,1]:up));
  const V=cross(F,axis);
  const width=tip+(base-tip)*(1-u)**.81;
  const ring=[];
  for(let j=0;j<sides;j++){
   const a=tau*j/sides;
   const ribs=.13*sin(flute*a+turn+u)+.065*cos(3*a-7*u+turn);
   const rad=width*(1+ribs+.12*noise2(cos(a)*1.6+4*u+turn,sin(a)*1.6-3*u));
   const face=add(mul(axis,cos(a)),mul(V,sin(a)/.81));
   const Q=add(O,add(mul(axis,rad*cos(a)),mul(V,.81*rad*sin(a))));
   ring.push(bedrock(Q,add(face,mul(F,.23)),lichen,smooth((u-.84+.27*ribs)/.17)));
   if(!k)continue;
   const l=(j+sides-1)%sides;
   if(j)softQuad(prev[l],prev[j],ring[j],ring[l],rock,z0);
  }
  if(k)softQuad(prev[sides-1],prev[0],ring[0],ring[sides-1],rock,z0,-1);
  if(!k||k===steps)for(let j=0;j<sides;j++)tri(O,ring[j],ring[(j+1)%sides],k?cap:rock,.13,.32);
  prev=ring;
 }
}
function karst(i,x,z,r,top,detail){
 const biome=region(nearest(z+z0).index);
 const cold=biome==='snow',hot=biome==='caldera';
 const cap=cold?'#cedce9':hot?'#742e27':biome==='jade'?'#559c91':foliage;
 stationary('peak:'+worldSeed+':'+i+':'+columnKey(x)+':'+detail,z0,()=>{
 const near=Math.abs(x)<45,tiers=near?27:detail?15:6,lichen=channels(cap);
 const sides=near?52:detail?26:12;
 const phase=seed(i,97)*tau,flutes=3+floor(seed(i,82)*6);
 const tilt=(seed(i,412)-.5)*r*(near?.35:1.06),waist=seed(i,61);
 const land=seed(floor((z+z0)/212),615);
 const mesa=land<.29||seed(i,566)<.18;
 const dome=!near&&!mesa&&land>.64;
 const shrine=!near&&detail&&!hot&&!dome&&seed(i,704)<.24;
 const summitR=mesa?.85:dome?.23:near||shrine?.51+.16*seed(i,218):.12+.34*seed(i,218);
 const style=floor(seed(i,187)*4),direction=seed(i,391)<.5?-1:1;
 const sweep=seed(i,207)*tau;
 const grooved=seed(i,523);
 let prev;
 for(let l=0;l<=tiers;l++){
  const u=l/tiers,facade=.5+.5*cos(8*u+phase);
  const erosion=.85+.1*facade+.09*sin(u*17+phase);
  // A twisted neck, a blade, a weathered saddle or a flared base.
  const cut=sin(PI*u);
  const profile=style===0?.68+.63*(1-u):style===1?.48+.42*cos(u*5.3)**2+.49*(1-u):
   style===2?.49+.78*(1-u)**.7:.62+.61*(1-u)+.28*sin(3*PI*u)**2;
  const shoulder=shrine||near?.84:1-smooth((u-.68)/.32)*(1-summitR);
  const R=r*(l===tiers?summitR:mesa?.86+.21*(1-u)+.05*cos(26*u):dome?.22+1.14*sqrt(1-u**3):max(.12,erosion*profile*shoulder+.49*(1-u)**3+.08*waist*sin(5*u)));
  const wave=sin(u*PI*(style%2?3:2))*(.44+.56*cut)*direction;
  const dx=tilt*(1-u)+r*wave*(near?.48:.82);
  const dz=r*cut*cos(u*PI*2+sweep)*(near?.33:.68);
  const h=top+1-(top+141)*(1-u)**1.88;
  const row=[];
  for(let j=0;j<sides;j++){
   const a=tau*j/sides;
   const rib=.14*cos(a*flutes+phase+.39*u)+.073*sin(a*13+phase+3*u);
   const chipped=(seed(i,j*31+l)-.5)*.126;
   const rad=R*(1+(rib+chipped)*(.49+.51*grooved)*(l===tiers?.43:1));
   const ridge=min((top+1-h)*.31,3)*(sin(3*a+phase)*.6+.55*chipped);
   const normal=[cos(a),.07+(dome?.88:mesa?.23:.45)*u**6,sin(a)*(style===2?1.39:1)];
   const Q=[x+dx+cos(a)*rad,h+ridge,z+dz+sin(a)*rad*(style===2?.72:1)];
   row.push(bedrock(Q,normal,lichen,smooth((u-.87+.045*sin(5*a+phase))/.13)));
  }
  if(prev)for(let j=0;j<sides;j++){
   const k=(j+1)%sides;
   const moss=.45+.4*sin(tau*j*3/sides+phase)+.21*sin(l*1.77);
   softQuad(row[j],row[k],prev[k],prev[j],rock,z0);
   if(detail&&u>.48&&moss>.67&&seed(i,47*l+j)>.58){
    const root=mix(row[j],row[k],.28);
    const w=near?.19:.38;
    rod(row[j],row[k],w,.07,cap,.12,.24,5);
    const tip=add(root,[0,-1-seed(i,l*394+j)*4,0]);
    rod(root,tip,.105,.012,cap,.16,.1,4);
    if(near)for(let n=1;n<5;n++){
     const B=mix(root,tip,n/5);
     tri(B,add(B,[.25*cos(n),-.25,.25*sin(n)]),add(B,[0,-.56,.09]),foliage,.14);
    }
   }
  }
  prev=row;
 }
 for(let j=0;j<sides;j++)tri([x,top+1,z],prev[j],prev[(j+1)%sides],cap,.06);
 if(near&&mesa){
  for(let j=0;j<7;j++){
   const a=j*tau/7,Q=[x+r*.58*cos(a),top+1,z+r*.48*sin(a)];
   if(j%2)cedar(Q,2+seed(i,j)*3,i*41+j,cold);
   else ball(Q,[1.4,.69,1.45],cap,.18,.18,undefined,7);
  }
  return;
 }
 if(near){
  // Fork the crown above the orbit. The central table remains intact
  // for the tree or geode. Root the branches beneath the stone cap.
  const P=(a,b,c)=>[x+direction*a,top+b,z+c];
  const tine=10+seed(i,449)*13;
  crag(P(0,-7,0),P(9,-3,-2),P(10,tine*.62,-1),P(6,tine,-4),4.2,.34,i,cap,18);
  crag(P(0,-5,1),P(-4,-1,3),P(-10,5,2),P(-8,7+8*waist,3),3.7,.65,i+14,cap,14);
  if(style%2)crag(P(0,-3,-1),P(1,1,-8),P(-3,tine*.4,-7),P(-1,tine*.8,-9),3.2,.17,i+7,cap);
  return;
 }
 if(!detail)return;
 if(!shrine&&!dome&&!mesa&&style!==0){
  const P=(a,b,c)=>[x+r*a*direction,top+r*b,z+r*c];
  crag(P(0,-.19,0),P(.11,.37,.15),P(.5,.61,.06),P(.32,.94+.6*waist,.02),r*.34,.22,i+41,cap,9);
  if(style===3)crag(P(0,-.26,0),P(-.41,.13,0),P(-.33,.53,.1),P(-.42,.96,.14),r*.31,.12,i+89,cap,9);
 }
 if(hot){
  for(let k=0;k<7;k++){
   const a=k*tau/7,b=[x+r*.63*cos(a),top,z+r*.63*sin(a)];
   rod(b,[x+r*.91*cos(a+.09),top-11,z+r*.91*sin(a+.09)],.48,.06,'#ff5523',1.4,.1,3);
   glow(b,8,'#ff5326',.54);
  }
  return;
 }
 for(let j=0;j<8;j++){
  const a=tau*j/8,q=r*summitR*(.27+.38*seed(i,j+400)),p=[x+cos(a)*q,top+.89,z+sin(a)*q],h=2+seed(i,j)*5;
  if(volcanic(z+z0)>.32)continue;
  if(j%3===0){cedar(p,h,i*13+j,cold);continue}
  rod(p,add(p,[.05,h,.12]),h*.085,.09,rock,0,0,4);
  for(let k=0;k<2;k++)rod(add(p,[0,h*(.19+.3*k),0]),add(p,[0,h*(.95+.4*k),0]),h*(.42-.09*k),.05,cap,.05,0,5);
 }
 });
 if(!detail||hot)return;
 if(abs(x)>45&&seed(i,704)<.24)pagoda(x,top+1,z,r*.085,2+floor(seed(i,83)*3));
 if(abs(x)>45&&((i+1)%4===0||biome==="falls")){
  const X=x-Math.sign(x)*r*1.14;
  // The water follows a spillway cantilevered from the cliff.
  rod([x,top-3,z+1.6],[X,top-3,z+1.6],3.1,2.25,stone,z0,-1,8);
  for(let j=0;j<4;j++){
   const iz=z+j*.8,dy=top-2;
   quad([X,dy,iz],[X,dy,iz+.76],[X-5*Math.sign(x),-80,iz+1.3],[X-5*Math.sign(x),-80,iz-.3],'#a3dadd',.48);
   for(let k=0;k<3;k++){
    const u=(seed(i,j+k*7)+t*.29)%1,xx=X-5*Math.sign(x)*u;
    rod([xx,dy-(dy+80)*u,iz],[xx,dy-(dy+80)*u-5,iz],.06,.04,belly,.81,0,3);
   }
  }
 }
}
// A single world-space elevation field. Only the moving origin changes.
// Cache permutation tables, never samples taken in camera coordinates.
function makeRelief(key){
 const perm=new Uint16Array(512);
 for(let i=0;i<256;i++)perm[i]=i;
 let h=(key|0)^0x5ba31cf;
 for(let i=255;i>0;i--){
  h=(Math.imul(1664525,h)+1013904223)|0;
  const j=(h>>>0)%(i+1),v=perm[i];perm[i]=perm[j];perm[j]=v;
 }
 perm.set(perm.subarray(0,256),256);
 const gx=new Float64Array(16),gz=new Float64Array(16);
 for(let i=0;i<16;i++){gx[i]=cos(i*PI/8);gz[i]=sin(i*PI/8)}
 const fade=u=>u*u*u*(u*(u*6-15)+10);
 function perlin(x,z){
  const a=floor(x),b=floor(z),u=x-a,v=z-b;
  const j=perm[a&255]+(b&255),k=perm[(a+1)&255]+(b&255);
  const A=perm[j]&15,B=perm[k]&15,C=perm[j+1]&15,D=perm[k+1]&15;
  const p=gx[A]*u+gz[A]*v,q=gx[B]*(u-1)+gz[B]*v;
  const r=gx[C]*u+gz[C]*(v-1),s=gx[D]*(u-1)+gz[D]*(v-1);
  const f=fade(u),t=fade(v);
  return (p+(q-p)*f)*(1-t)+(r+(s-r)*f)*t;
 }
 return {key,perlin,foothills:new Map()};
}
if(mem.relief?.key!==worldSeed)mem.relief=makeRelief(worldSeed);
const noise2=mem.relief.perlin;
const lerp=(a,b,u)=>a+(b-a)*u;
const shale=channels(rock),sandstone=channels(stone);
// Strata are continuous in space. A single seam can run around a
// pillar and on to an adjoining wall without outlining polygons.
function bedrock(p,normal,cap,moss=0){
 const x=p[0],y=p[1],w=p[2]+z0;
 const grain=noise2(.076*x+.061*w,.067*y);
 const stripe=noise2(.035*x-.057*w,.24*y+.9*grain);
 const vein=.22+.5*smooth((grain+.59*stripe+.24)*1.13);
 p.tint=mix(mix(shale,sandstone,vein),cap,clamp(moss*(.92+.44*grain)));
 return shade(p,normal,true);
}
function townAt(i,side){
 const zone=region(i);
 return zone==='capital'||zone==='snow'&&seed(11*i+side,892)>.53;
}
function meadowLevel(index,d,u,bridgeAhead){
 const key=seed(index,853),shoulder=smooth((abs(u)-6)/25);
 const bank=(u<0?12:3)*shoulder;
 const folds=shoulder*(1.24*sin(u*.36+d*.19)+.85*cos(d*.43-u*.18));
 const glen=bridgeAhead?27*smooth((u-11)/13)*smooth((d+4)/23):8*smooth((u-12)/15);
 return swellAt(index,d)+bank*(.91+.42*sin(d*.12+key*7+u*.056))+folds-glen;
}
// Compute the valley cross section once per latitude. Heights, masks
// and normals on both borders of a cached strip use identical world z.
function volcanic(w){
 const {a,b,k}=climateAt(w);
 return (a==='caldera'?1-k:0)+(b==='caldera'?k:0);
}
function latitude(w){
 const Z=w-z0,channel=path(Z);
 const span=locate(w,false),i=span.index,center=span.z+span.width/2-z0,d=Z-center;
 const at=passType(i),form=at===4?waterType(i):-1;
 const bend=stream(i,d),mid=path(center),axis=channel[0]+bend;
 const b=seed(i,909)*tau,river=form===2;
 const width=form===3?24+11*seed(i,301):35+9*seed(i,301);
 const radius=form===1?33:32+6*seed(i,787);
 const current=nearest(w).index,town=path(siteZ(current)-z0);
 const left=townAt(current,-1),right=townAt(current,1);
 const biome=region(current),localZ=w-siteZ(current);
 const ahead=obstacle(siteZ(i+1)-z0),bridgeAhead=ahead.kind===1&&!figure(ahead.index);
 const shoreX=river?axis:mid[0],waterY=mid[1]-9;
 const ash=volcanic(w);
 const basin=biome==='lake'||biome==='falls'||biome==='caldera';
 const hBasin=town[1]+(obstacle(siteZ(current)-z0).kind===3?-15:-46);
 const valley=channel[1],scatter=seed(i,853);
 const zone=climateAt(w);
 const cold=(zone.a==='snow'?1-zone.k:0)+(zone.b==='snow'?zone.k:0);
 const turf=scatter<.38?'#ab943b':scatter<.69?'#488365':'#62944b';
 const sward=key=>channels(({forest:'#608449',jade:'#3c936d',storm:'#426774',
  blossom:'#9f775e',lake:'#558e75',falls:'#40937a',snow:'#d6e2f7'})[key]||turf);
 const grass=mix(sward(zone.a),sward(zone.b),zone.k),alpine=channels('#b5c5ce');
 const vegetation=zone=>channels(({snow:'#b6c5d4',forest:'#244c3d',blossom:'#704854',
  falls:'#296668',jade:'#367267',storm:'#384357',lake:'#31605b',ruins:'#74614a',
  caldera:'#362937'})[zone]||foliage);
 const leaf=mix(vegetation(zone.a),vegetation(zone.b),zone.k),soil=channels(stone);
 const launch=at===6?path(span.z-z0):null;
 const cave=at===5?cavern(i,d):null;
 return x=>{
  // Warp first, then add folded ridges at successively smaller scales.
  const a=x+32*noise2(x*.007+13,w*.006),q=w+26*noise2(x*.008,w*.005+45);
  const massif=noise2(a*.006+.4,q*.005),ridge=noise2(a*.013+7,q*.011);
  const talus=noise2(a*.031,q*.026),grit=noise2(x*.078,w*.079);
  const broad=.7*massif+.31*ridge+.135*talus+.053*grit;
  const dist=abs(x-channel[0]),wall=smooth((dist-52+16*talus)/110);
  // The far grid cannot represent the same short wavelengths as
  // a meadow. Roll off the small octaves and round the ridge axis.
  const detail=1-smooth((abs(x)-76)/139);
  const spur=ridge+.13*talus*detail;
  const fold=1/(1+11*spur*spur);
  const peak=-11+120*massif+(.76+.24*detail)*77*fold+detail*(19*talus+5*grit);
  const deep=valley-46+24*broad+5*grit;
  const gorge=abs(x-axis),channelWidth=21+5*talus;
  const erosion=1-smooth((gorge-channelWidth)/39);
  let y=lerp(-25+valley*.53+63*broad,peak,wall);
  y=lerp(y,min(y,deep),erosion);
  // The low right bank carries the camera past the bridge deck.
  y=lerp(y,min(y,valley-22+9*talus),smooth((68-dist)/25)*smooth((x-channel[0]+8)/15));
  let green=0,beach=0;
  if(basin){
   const dx=(x-town[0])/107,dz=localZ/52;
   const R=Math.hypot(dx,dz)+.045*talus;
   y=lerp(y,min(y,hBasin-6-9*(1-R)),smooth((1.16-R)/.29)*smooth((62-abs(localZ))/10));
  }
  if(form>=0){
   const dx=x-shoreX,span=form===1?(dx<0?274:124):width;
   const theta=Math.atan2(d/radius,dx/span);
   const scallop=1+.047*sin(5*theta+b)+.064*sin(3*theta-b)+.022*cos(13*theta);
   const distance=river?max(abs(dx)-12.8-2.35*cos(.18*d+b),abs(d)-38):
    (Math.hypot(dx/span,d/radius)-scallop)*min(radius,span);
   const bank=distance+.85*grit+.83*talus;
   const blend=smooth((15-bank)/10)*smooth((60-abs(d))/16);
   const bed=-2.4-(form===1?15:6)*smooth(-bank/10);
   const shore=lerp(bed,1.1+2.7*abs(talus)+max(0,bank)*.28,smooth((bank+3.75)/5));
   // Keep a low, open spillway where the flight enters the basin.
   const spill=smooth((abs(d)-16)/10)*smooth((37-min(abs(x-axis),abs(dx)))/13);
   const contour=waterY+shore-spill*max(0,shore+2.6);
   y=lerp(y,contour,blend);
   beach=blend*smooth((7-abs(bank))/6);
  }
  if(at===2){
   const u=x-channel[0]-bend*.52;
   const shoulder=smooth((64-abs(u)+6*talus)/32);
   green=shoulder*smooth((180-abs(d)+2*grit)/25);
   const variation=smooth((abs(u)-7)/27)*(7*talus+1.5*grit);
   y=lerp(y,valley+meadowLevel(i,d,u,bridgeAhead)+variation,green);
  }
  // Soften a low urban terrace into the slope. Its ends recede into
  // the hillside before the next town or river, even at the tile seam.
  const dx=x-town[0],side=dx<0?-1:1;
  if(side<0?left:right){
   const off=abs(dx)-77-3.6*sin(localZ*.067+current);
   const edge=Math.hypot(off/38,localZ/70);
   const townMask=smooth((1.47-edge+talus*.15)/.39)*smooth((62-abs(localZ))/12)*smooth((abs(dx)-41)/14);
   y=lerp(y,town[1]-13+.88*talus+1.4*grit,townMask);
  }
  if(launch){
   const u=abs(x-launch[0]);
   const landing=smooth((w-span.z-34)/82)*smooth((span.z+jump.end.z+29-w)/29);
   const bank=smooth((u-5)/34)*(2.6+3.6*talus+1.2*grit);
   green=landing*smooth((74-u)/30);
   y=lerp(y,launch[1]-3.65+bank+.34*grit+.29*sin(w*.13),green);
  }
  const snow=smooth((y-65+29*massif+15*grit+38*cold)/44);
  const paint=mix(mix(leaf,soil,.14+clamp(.43+talus)*.38+.22*beach),grass,green);
  if(cave){
   // Excavate the floor and banks in the valley itself. A second
   // surface spans the trench only between the two open sinkholes.
   const dx=abs(x-cave[0]),depth=smooth((266-abs(d))/45);
   const bank=smooth((dx-19-2*talus)/22);
   const rim=valley-6+talus*6+2*grit;
   const bed=cave[1]-16+2.1*grit+2.5*talus;
   y=lerp(y,lerp(bed,rim,bank),depth*smooth((85-dx)/33));
  }
  const heat=clamp(ash+grit*.22*ash*(1-ash));
  const burnt=mix([.23,.17,.19],[.49,.254,.16],clamp(.42+talus+.29*grit));
  const basalt=mix([.106,.091,.137],burnt,.29+.35*grit);
  const mineral=cave?smooth((267-abs(d))/95):0;
  const shale=mix([.14,.14,.25],[.36,.29,.36],clamp(.5+grit+talus));
  const dust=mix(mix(mix(paint,alpine,snow),burnt,smooth(heat/.56)),shale,mineral);
  return {y,tint:mix(dust,basalt,smooth((heat-.47)/.48))};
 };
}
function landscape(tile){
 stationary('relief:'+worldSeed+':'+tile,z0,()=>{
  // Even spacing by the flight lane, wider samples beyond the foothills.
  const X=k=>k*2.75+Math.sign(k)*.111*max(0,abs(k)-30)**2;
  const rows=[];
  const column=68,step=pitch/40;
  for(let j=-1;j<=21;j++){
   const w=(tile*20+j)*step,S=latitude(w),row=[];
   row.rock=volcanic(w)>.54||locate(w,false).type===5;
   for(let k=-column-1;k<=column+1;k++){
    const x=X(k),v=S(x),p=[x,v.y,w-z0];
    p.tint=v.tint;row.push(p);
   }
   rows.push(row);
  }
  for(let j=1;j<=21;j++){
   const row=rows[j],prev=rows[j-1];
   for(let k=1;k<=2*column+1;k++){
    const N=cross(sub(rows[j+1][k],prev[k]),sub(row[k+1],row[k-1]));
    shade(row[k],N,row.rock?1:2);
    if(j>1&&k>1)softQuad(prev[k-1],prev[k],row[k],row[k-1],row[k].tint,z0);
   }
  }
 });
}
for(let tile=floor(z0/62)-5;tile<=floor(z0/62)+5;tile++)landscape(tile);
{
 const pitch=50;
 for(let j=-4;j<8;j++)for(const side of [-1,1]){
  const n=floor(z0/pitch)+j,i=n*11+side*463;
  const z=(n+seed(i,0)*.8)*pitch-z0, r=12+seed(i,1)*12;
  if(z< -205-r||z>380||seed(i,871)<.36)continue;
  // Reserve the district, including the outer row of eaves, before
  // extruding a cliff. The margin covers the largest rock overhang.
  const nSite=nearest(z+z0).index;
  let margin=102;
  for(let adj=-1;adj<=1;adj++){
   const site=nSite+adj;
   if(abs(siteZ(site)-z-z0)>83+r)continue;
   const zone=region(site);
   if(zone==='capital'||zone==='snow')margin=133;
  }
  const x=side*(margin+1.56*r+seed(i,8)*22);
  const low=smooth((.42-seed(floor((z+z0)/212),615))/.27);
  const shelf=mem.relief.foothills;
  let foot=shelf.get(i);
  if(foot==null){
   foot=latitude(z+z0)(x).y;
   for(let j=0;j<6;j++){
    const a=tau*j/6;
    foot=max(foot,latitude(z+z0+sin(a)*r*.72)(x+cos(a)*r*.72).y);
   }
   shelf.set(i,foot);
   if(shelf.size>42)shelf.delete(shelf.keys().next().value);
  }
  karst(i,x,z,r,foot+7+seed(i,6)*38*(1-.78*low),true);
 }
}
// Distant river and pointed ridge silhouettes through low mist.
quad([-700,-132,-750],[700,-132,-750],[700,-132,750],[-700,-132,750],ambient,.38,.34);
for(let j=-16;j<34;j++){
 const i=floor(z0/9)+j,z=i*9-z0;
 if(locate(z0+z,false).type===5)continue;
 const x=(seed(i,34)-.5)*93,y=-25-seed(i,63)*33;
 for(let j=0;j<4;j++){
  const h=seed(i,j+52);
  glow([x+(j-1.5)*12,y+sin(i*1.3+j)*3,z+3*j],15+h*18,haze,(night?.041:.016)*(1+.4*h));
 }
}
// Paper lanterns rise in loose clusters from the valley. Anchor each
// cluster in world space so the camera can fly between them.
for(let j=-10;j<24;j++){
 const i=floor(z0/10)+j,z=(i+seed(i,1))*10-z0;
 const side=seed(i,2)<.5?-1:1;
 for(let k=0;k<1+floor(seed(i,9)*3);k++){
  const n=3*i+k,q=z+seed(n,77)*9;
  if(q< -90||q>190)continue;
  const drift=t*(reduced?.12:.32)+n*17,r=.34+.42*seed(n,6);
  const low=seed(i,10)<.29;
  const x=side*((low?52:55)+seed(n,4)*6)+sin(drift);
  const y=(low?-23:-13)+seed(n,5)*(low?5:23)+3*sin(drift*.7)+k*1.6;
  const O=[x,y+path(q)[1],q];
  const P=y=>add(O,[0,y*r,0]);
  const c=seed(n,21)<.66?'#ff5831':fire;
  ball(O,[r,1.24*r,r],c,.52+.24*mid,.14,undefined,q<55?10:6);
  for(const d of [-1,1])rod(P(d*1.03),P(d*1.24),r*.58,r*.58,rock,.12,.1,8);
  if(q<65){
   for(const y of [-.64,0,.64])rod(P(y-.026),P(y+.026),r*(y?.87:1.01),r*(y?.87:1.01),ivory,.42,.1,10);
   rod(P(-1.2),add(P(-2.26),[.25*sin(drift*3),0,0]),r*.052,r*.12,lacquer,.3);
  }
  glow(O,r*2.65,'#ff972e',.48+.32*hi);
 }
}
for(let j=-70;j<100;j++){
 const n=floor(z0/1.25)+j,z=(n+seed(n,61))*1.25-z0;
 if(z>110)break;
 const p=add(path(z),[(seed(n,3)-.5)*46+sin(t+n),-8+seed(n,8)*24+cos(t*1.2+n*5),0]);
 const size=(.032+seed(n,11)*.07)*(1-.94*thinAir);
 tri(p,add(p,[size*cos(t*2+n),.6*size,size*sin(t*2+n)]),add(p,[-size,.65*size,0]),ivory,1+hi);
 if(n%3===0)glow(p,size*5,fire,.42+hi);
}
// The scenery and the flight spline share fixed stations in the valley.

function obstacle(z){
 const index=nearest(z0+z).index,center=siteZ(index)-z0;
 const kind=terrainKind(floor(index/legs.length),((index%legs.length)+legs.length)%legs.length);
 return {index,center,kind,side:kind===2?-1:1,d:z-center};
}
function island(i,O,r,h,temple){
 stationary('island:'+worldSeed+':'+i+':'+columnKey(O[0])+':'+r,z0,()=>{
 const P=(x,y,z)=>add(O,[x,y,z]);
 let last;
 const waist=.28+.39*seed(i,88),bias=seed(i,31)-.5;
 h*=.83+.52*seed(i,65);
 const ridges=3+floor(5*seed(i,50)),sides=32,lichen=channels(foliage);
 for(const [level,size] of [[-1,.005],[-.8,.21],[-.61,waist],[-.49,waist+.05],[-.3,.83],[-.22,.77],[-.1,1],[0,.86]]){
  const rim=[];
  for(let k=0;k<sides;k++){
   const a=k*tau/sides,R=size*r*(.97+.077*sin(ridges*a+2*bias)+.087*seed(i,k+13)+.05*seed(i,k+level*55));
   const Q=P(cos(a)*R+level*r*bias,level*h*(1+.11*seed(i,k)),sin(a)*R);
   rim.push(bedrock(Q,[cos(a),level===0?.58:-.46,sin(a)],lichen,smooth(1+level*7)));
  }
  if(last)for(let k=0;k<sides;k++){
   const l=(k+1)%sides;
   softQuad(last[k],last[l],rim[l],rim[k],rock,z0);
   if(level===-.3||level===-.1){
    const root=mix(rim[k],rim[l],.41);
    const drop=seed(i,73+k+level)*h*.42;
    const tip=add(root,[r*.08*cos(k),-drop-1,r*.08*sin(k)]);
    rod(root,tip,r*.056,.03,level===-.3?stone:rock,z0,-1,5);
    if(k%7===0){
     const seam=mix(root,tip,.75);
     rod(add(root,[0,-.43,0]),seam,.084,.023,fire,.87,.4,4);
     glow(seam,.82,fire,.51);
    }
   }
   if(level===0&&k%5===0){
    let end=rim[k];
    for(let m=0;m<5;m++){
     const point=add(end,[.34*sin(k+m),-1.25-.67*seed(i,k),.26*cos(k+m)]);
     rod(end,point,.156-m*.027,.13-m*.027,foliage,.22,.08,4);
     end=point;
    }
   }
  }
  last=rim;
 }
 for(let k=0;k<sides;k++){
  tri(O,last[k],last[(k+1)%sides],foliage,.15);
  if(k%3)continue;
  const base=mix(O,last[k],.91),size=1+seed(i,k+32)*2;
  rod(base,add(base,[0,size,0]),size*.37,.02,foliage,.15,.12,5);
  if(k%7===0)rod(add(base,[0,-1,0]),add(base,[.6,-size*2.6,0]),.84,.02,stone,.12,.13,5);
 }
 });
 if(temple)pagoda(...O,r*.14,2+abs(i%2));
}
function bridge(i,O,gate){
 const P=(x,y,z)=>add(O,[x,y+4*(1-(x/32)**2),z]);
 for(const side of [-1,1])island(i+side,P(32*side,-.5,0),9,23,false);
 // Keep contact live. A broken rail replaces only this span's mesh.
 const chipped=contact(i,'rail',P(gate?0:6,1.35,-2),1.28);
 stationary('bridge:'+worldSeed+':'+i+':'+gate+':'+chipped,z0,()=>{
  if(gate){
   for(const side of [-1,1]){
    const base=P(23*side,0,0),top=add(O,[21*side,24,0]);
    rod(base,top,1.16,.78,lacquer,.23,.45,10);
    rod(base,mix(base,top,.12),1.31,1.18,rock,.1,.3,10);
    for(const v of [.12,.76,.94])rod(mix(base,top,v),mix(base,top,v+.022),1.18,1.18,ivory,.42,.4,10);
    const lantern=add(O,[side*19,17,0]);
    rod(lantern,add(lantern,[0,3,0]),.09,.09,rock);
    ball(lantern,[.85,1.35,.85],fire,.97,.25);
    glow(lantern,3,fire,.85);
   }
   box(add(O,[0,20,0]),[51,1,1],lacquer,.24,.35);
   box(add(O,[0,22,0]),[3,4,1.25],ivory,.45,.5);
   for(let x=-28;x<28;x+=2){
    const beam=(u,y)=>add(O,[u,24+y+1.9*(u/28)**6,0]);
    rod(beam(x,0),beam(x+2,0),1.17,1.17,lacquer,.21,.3,4);
    rod(beam(x,1),beam(x+2,1),1.05,1.05,rock,.14,.3,5);
   }
  }
  const notch=gate?0:6;
  for(let x=-32;x<32;x+=2){
   const gap=chipped>.82?6:chipped>.57?4:0;
   if(abs(x+1-notch)<gap){
    // Keep the broken ends attached to the surviving abutments.
    if(abs(x+1-notch)===gap-1){
     const dir=x<notch?1:-1,end=notch-dir*gap;
     for(let n=0;n<7;n++){
      const z=n*.62-1.93;
      rod(P(end,-.42,z),P(end+dir*(.3+seed(n,i)),.31-1.9*seed(i,n),z+.12),
       .26,.045,n%3?lacquer:ivory,.28,.2,5);
     }
    }
    continue;
   }
   quad(P(x,0,-2),P(x,0,2),P(x+2,0,2),P(x+2,0,-2),stone,.13);
   const depth=u=>-1-4*(u/32)**4;
   quad(P(x,depth(x),-2),P(x,depth(x),2),P(x+2,depth(x+2),2),P(x+2,depth(x+2),-2),rock,.13);
   for(const d of [-2,2]){
    rod(P(x,depth(x),d),P(x+2,depth(x+2),d),.11,.11,ivory,.4,.2,4);
    quad(P(x,0,d),P(x,depth(x),d),P(x+2,depth(x+2),d),P(x+2,0,d),lacquer,.16);
    if(chipped&&d===-2&&abs(x+1-notch)<(chipped>.5?4:2)){
     const stub=x===notch?.26:1.4;
     rod(P(x,0,d),P(x,stub,d),.14,.095,lacquer,.2,.24,4);
     const start=x>=notch?x+2:x;
     rod(P(start,1.2,d),P(start+(notch-start)*.24,1.18,d),.104,.042,ivory,.42,.28,4);
     continue;
    }
    rod(P(x,1.2,d),P(x+2,1.2,d),.104,.104,ivory,.4,.28,4);
    rod(P(x,0,d),P(x,1.4,d),.14,.14,lacquer,.19,.24,4);
    if(x%8===0){
     rod(P(x,1.4,d),P(x,2.3,d),.38,.38,fire,.95,.2,8);
     rod(P(x,2.3,d),P(x,2.7,d),.58,.03,rock,.12);
     glow(P(x,1.85,d),1.3,fire,.8);
    }
   }
  }
 });
}
// A hollow lower hall. End doors and side windows allow a glimpse
// of the pearl behind the lacquer screens as it cuts through.
function sanctuary(i,O){
 const P=(x,y,z)=>add(O,[x,y,z]);
 island(i,P(0,-8,0),18,28,false);
 // A secondary column inside the colonnade breaks at its two tenons.
 const column=P(5,0,4);
 const snapped=contact(i,'pillar',column,1.25);
 // Counterweighted bronze bells and a loose bamboo shade yield
 // independently of the stone socket. He can take out just the shade.
 if(hunt.plans.get(i)?.route==='breach'){
  // A gatehouse stands on the forecourt, not on the flight line of
  // the hiding route. Its roof and the inner brick screen fail separately.
  const hut=contact(i,'house',P(0,-.5,-14),2.45,3);
  const wall=contact(i,'wall',P(1,-.16,10.8),2.34,4);
  box(P(0,-7.5,-14),[10,1.42,7],stone,.13);
  for(const x of [-3,3])rod(P(x,-13,-10),P(x,-7.6,-16),.86,.61,rock,.15,.4,6);
  if(!hut)pavilion(P(0,-6.8,-14),3.7,6.16,rock);
  else for(const sign of [-1,1]){
   box(P(2*sign,-6.12,-14),[1.86,1.35,4.7],lacquer,.16);
   for(const z of [-16,-12])rod(P(2.4*sign,-6.6,z),P(2.2*sign,-3-2*hut*seed(i,z+sign),z),.26,.12,ivory,.24,.26,6);
  }
  for(let row=0;row<9;row++)for(let k=-3;k<=3;k++){
   const x=1.93*k+.41*(row%2);
   if(wall&&abs(x-.6)<(2.6+wall*2.4+seed(i+row,k))&&row>1-2*wall)continue;
   box(P(x,-6.27+1.14*row,10.8),[1.89,1.11,.91],row%3?stone:rock,.17,.21);
  }
  const bell=P(2,1,-6);
  const torn=contact(i,'bronze',bell,1.85,1);
  rod(P(2,7,-6),P(2,torn?5.9:2.6,-6),.13,.12,ivory,.33,.8,5);
  if(!torn){
   rod(P(2,2.6,-6),P(2,.5,-6),.71,1.31,'#bc8841',.26,.91,12);
   rod(P(2,.5,-6),P(2,.24,-6),1.44,1.42,ivory,.4,.93,12);
   glow(bell,3,fire,.28);
  }
  const tornShade=contact(i,'bamboo',P(1,0,8),2.8,2);
  for(let j=-5;j<=5;j++){
   const end=tornShade&&abs(j)<4?5.2-.4*abs(j):-4.3;
   rod(P(j,5.9,8),P(j,end,8),.13,.1,'#d49443',.27,.38,5);
  }
 }
 for(const side of [-1,1]){
  rod(P(5,7*side,4),P(5,6.2*side,4),.98,.8,rock,.23,.35,8);
  rod(P(5,6.2*side,4),P(5,5.85*side,4),.85,.82,ivory,.46,.4,8);
  if(snapped&&snapped<.89)rod(P(5,5.85*side,4),P(5,(3.1+2.4*snapped)*side,4),.64,.34,stone,.25,.2,6);
 }
 if(!snapped)rod(P(5,-5.85,4),P(5,5.85,4),.66,.63,lacquer,.22,.43,9);
 for(const y of [-7.6,7.6])box(P(0,y,0),[25,1,23],rock,.11,.35);
 for(const side of [-1,1]){
  // One wide central opening on each side frames the fly-through.
  for(const z of [-10,-6,6,10]){
   const x=side*10;
   // Leave the near gallery open between two corner posts. The
   // short braces still carry the beams above the flight line.
   if(side>0&&abs(z)===6){
    const corner=10*Math.sign(z);
    for(const d of [-1,1]){
     rod(P(x,d*6,z),P(x,d*4,corner),.37,.46,lacquer,.25,.4,8);
     box(P(x,d*5.95,(corner+z)/2),[.95,1.14,4],lacquer,.2,.4);
     box(P(x,d*5.36,(corner+z)/2),[1.04,.17,4],ivory,.46,.36);
    }
    continue;
   }
   rod(P(x,-7,z),P(x,7,z),.76,.62,lacquer,.28,.4,10);
   for(const y of [-6,5.8])rod(P(x,y,z),P(x,y+.5,z),.84,.84,ivory,.6,.5,10);
   if(abs(z)===6){
    for(const d of [-1,1]){
     box(P(x,d*5.1,1.33*z),[.45,3.4,4],lacquer,.14,.25);
     box(P(x,d*3.4,1.33*z),[.62,.18,4],ivory,.34,.39);
    }
    for(const k of [-1,1])rod(P(x,-3.4,1.33*z+k),P(x,3.4,1.33*z+k),.082,.082,ivory,.26,.15,4);
   }
   glow(P(side*9,3,z),2,fire,.75);
  }
  for(const y of [-6,6]){
   box(P(side*10,y,0),[.94,1.1,12],lacquer,.21,.42);
   box(P(side*10,y*.9,0),[1.04,.17,12],ivory,.46,.36);
  }
  for(const y of [-6,6])box(P(0,y,side*10),[24,.4,.6],ivory,.5,.36);
  for(const x of [-7,7]){
   rod(P(x,3,side*10),P(x,5.9,side*10),.09,.09,rock);
   ball(P(x,3,side*10),[.68,1.1,.68],fire,1.2,.4);
   glow(P(x,3,side*10),2.3,fire,.7);
  }
 }
 // Distinct skylines share the same load-bearing hall. The camera
 // sees the flying roofs and twin bell towers long before the doors.
 const style=i===2?0:1+floor(seed(i,623)*3);
 if(!style)pagoda(...P(0,8,0),4,4);
 else if(style===1){
  for(const d of [-1,1])pagoda(...P(0,8,5.9*d),1.61,3+floor(seed(i,719)*2));
  stationary('spire:'+worldSeed+':'+i,z0,()=>{
   for(const d of [-1,1]){
    for(let k=-3;k<3;k++){
     const Q=z=>P(2.4*d,14+.055*z*z,z);
     rod(Q(k),Q(k+1),.32,.31,ivory,.26,.35,5);
    }
   }
   box(P(0,14,0),[5,.42,8],lacquer,.26);
   rod(P(0,13.8,0),P(0,10,0),.13,.13,ivory,.25,.49,6);
   ball(P(0,10.1,0),[1.12,1.55,1.12],fire,.98,.4,undefined,8);
   glow(P(0,10,0),5,'#ffa556',.58);
  });
 }else if(style===2){
  stationary('lanternHouse:'+worldSeed+':'+i,z0,()=>{
   pavilion(P(0,8,0),10,5.7,rock);
   for(const d of [-1,1])for(let j=-3;j<=3;j++){
    const top=P(8*d,13.7,2.3*j),light=P(8*d,11.5+.85*cos(j*1.47),2.3*j);
    rod(top,light,.052,.052,ivory,.27,.27,4);
    ball(light,[.64,.84,.64],'#ff9f45',1.11,.4,undefined,8);
    glow(light,2.3,'#ff8c34',.68);
   }
  });
 }else{
  pagoda(...P(0,8,0),3.14,2);
  stationary('belfry:'+worldSeed+':'+i,z0,()=>{
   for(const d of [-1,1]){
    const B=P(d*10.2,8,0),H=P(d*10.2,23,0);
    rod(B,H,.96,.38,lacquer,.2,.32,9);
    rod(H,add(H,[0,4,0]),.62,.022,ivory,.64,.5,8);
    for(let j=0;j<3;j++){
     const lamp=add(H,[0,-3.1*j,0]);
     rod(add(lamp,[0,-1,0]),lamp,1.6,.55,rock,.37,.52,9);
     rod(add(lamp,[0,-2.5,0]),add(lamp,[0,-1,0]),.78,.85,fire,.9,.45,9);
     glow(lamp,3.6,fire,.56);
    }
   }
  });
 }
}
// Lightweight roof modules for the outer districts. Their profile,
// lifted corners and exposed beams remain visible against the sky.
function pavilion(B,r,h,roof){
 const P=(x,y,z)=>add(B,[r*x,y,r*z]);
 box(P(0,h*.5,0),[1.46*r,h,1.3*r],lacquer,.16,.31);
 for(const d of [-1,1]){
  box(P(0,h*.6,d*.656),[1.3*r,h*.39,.11],night?'#ffb866':ivory,.78);
  box(P(d*.734,h*.59,0),[.11,h*.42,1.16*r],night?'#ffb866':fire,.61);
  for(const k of [-.46,-.23,0,.23,.46]){
   box(P(k,h*.6,d*.67),[.13,h*.42,.17],rock,.16);
   box(P(d*.75,h*.59,k),[.17,h*.45,.13],rock,.16);
  }
  for(const k of [.31,.8]){
   box(P(0,h*k,d*.68),[1.63*r,.21,.22],ivory,.23);
   box(P(d*.76,h*k,0),[.22,.21,1.42*r],ivory,.23);
  }
  for(const k of [-.6,0,.6])rod(P(k,0,d*.7),P(k,h,d*.7),.15,.17,rock,.12,.14,4);
  for(let k=-2;k<2;k++){
   const E=j=>P(j*.57,h+r*(.055*j*j-.14),d);
   quad(E(k),E(k+1),P(.57*(k+1),h+.61*r,0),P(.57*k,h+.61*r,0),roof,.19,.5);
   rod(E(k),E(k+1),.11,.11,ivory,.27,0,3);
  }
 }
 rod(P(-1.3,h+.64*r,0),P(1.3,h+.64*r,0),.29,.25,roof,.25,.38,5);
}
function tree(B,r,key,flower){
 const P=(x,y,z)=>add(B,[r*x,r*y,r*z]);
 const trunk='#492737',bud=flower?'#ffb1bc':'#d69739';
 rod(B,P(.16,1,.07),.19*r,.105*r,trunk,.18,.15,7);
 for(let k=0;k<9;k++){
  const a=2.4*k+key,h=.73+.074*k;
  const tip=P(.17+.74*cos(a),h+.24,.69*sin(a));
  const fork=P(.16+.44*cos(a),h-.09,.4*sin(a));
  rod(P(.16,.7+.032*k,.07),fork,.098*r,.05*r,trunk,.19,.17,5);
  rod(fork,tip,.053*r,.015*r,trunk,.16,.2,4);
  const c=k%3===0?bud:flower?'#d57097':'#a2472a';
  ball(tip,[r*.55,r*(.16+.09*seed(key,k)),r*.49],c,night?.35:.16,.27,undefined,6);
  if(k%2===0){
   const fruit=add(tip,[0,-.51*r,0]);
   rod(tip,fruit,.035,.03,ivory,.22,.12,3);
   rod(fruit,add(fruit,[0,-1.05,0]),.38,.27,fire,1.08,.26,6);
   glow(fruit,2,fire,.64);
  }
 }
}
// Only a bare summit, island or stone socket may request a cluster.
// The roots lie inside the guaranteed inscribed circle of that surface.
function geode(B,support,key){
 const n=4+floor(8*seed(key,119)),phase=tau*seed(key,122);
 const hue=seed(key,114)<.5?['#12565c','#9ffff4','#4dbfce','#296f7e','#43b7a5','#256778']:
  ['#43368d','#c4e7ff','#98a2fb','#535594','#9a6ecc','#5242a3'];
 for(let j=0;j<n;j++){
  const a=phase+j*2.4,h=support*(.62+1.24*seed(key,j+5)),w=support*(.068+.112*seed(key,j+14));
  const spread=support*.32*sqrt(j/n);
  const root=add(B,[spread*cos(a),-.18,spread*sin(a)]);
  const top=add(root,[h*.22*cos(a),h,h*.22*sin(a)]);
  const point=add(top,[.7*w*cos(a),2*w,w*sin(a)]);
  const side=(Q,k)=>add(Q,[w*cos(k*tau/6+a),0,w*sin(k*tau/6+a)]);
  for(let k=0;k<6;k++){
   const c=hue[k],A=side(root,k),T=side(top,k);
   quad(A,side(root,k+1),side(top,k+1),T,c,.31,.95);
   tri(T,side(top,k+1),point,c,.62,.94);
   if(k%2===1)rod(T,point,.044,.008,ivory,.84,.6,3);
  }
  glow(point,w*2,hue[1],.41);
 }
}
// A series of closed cross-sections carries the water over the lip.
// The narrow, torn strands have different centres and hit the pool
// downstream of the overhang, including when viewed from the side.
function cascade(A,B,r,key){
 const side=norm(cross(up,sub(B,A)));
 const sea='#60b8c5';
 const direction=norm([B[0]-A[0],0,B[2]-A[2]]);
 const reach=Math.hypot(B[0]-A[0],B[2]-A[2]);
 const flow=u=>add(A,add(mul(direction,reach*u),[0,(B[1]-A[1])*u*u,0]));
 for(let l=-1;l<=1;l++){
  const w=l===0?1:.27,tilt=l*(1.08+.12*seed(key,l));
  let prev;
  for(let j=0;j<=13;j++){
   const u=j/13,Q=add(flow(u),mul(side,r*tilt*(.81+.29*u)));
   const tangent=norm(sub(flow(u+.01),flow(u-.01)));
   const N=cross(side,tangent);
   const ring=[];
   for(let k=0;k<12;k++){
    const a=tau*k/12,width=r*w*(1-.22*sin(PI*u)+.13*seed(key+j,k));
    const q=add(Q,add(mul(side,width*cos(a)),mul(N,width*.38*sin(a)+l*.62*u)));
    ring.push(q);
   }
   for(let k=0;k<12;k++){
    const v=(k+1)%12;
    if(prev)quad(prev[k],prev[v],ring[v],ring[k],l?sea:'#8cd3dd',z0,-7);
    if(j===0||j===13)tri(Q,ring[k],ring[v],sea,z0,-7);
   }
   prev=ring;
  }
 }
 for(let j=0;j<14;j++){
  const a=2.4*j,Q=add(B,[cos(a)*r*.87,0,sin(a)*r*.87]);
  ball(Q,[.98,.65+seed(key,j),1.27],'#b8f4ff',.69,.24,undefined,6);
  if(j%3===0)glow(Q,3.4,'#bfeaff',.4);
 }
}
function district(index,O,biome){
 const nearSite=abs(O[2])<208;
 if(!nearSite)return;
 const lava=biome==='caldera',water=biome==='lake'||biome==='falls';
 const P=(x,y,z)=>add(O,[x,y,z]);
 if(water||lava){
  stationary('basin:'+worldSeed+':'+index,z0,()=>{
   const h=obstacle(O[2]).kind===3?-15:-46;
   // Raised mirror pools spill over a scalloped stone lip.
   for(let k=0;k<32;k++){
    const rim=j=>{
     const a=tau*j/32,bank=.94+.069*sin(a*6+index)+.077*cos(a*3);
     return P(107*bank*cos(a),h,52*bank*sin(a));
    };
    const A=rim(k),B=rim(k+1);
    tri(P(0,h,0),A,B,lava?'#eb4b1c':'#34609b',z0,lava?-6:-5);
    quad(A,B,add(B,[0,-22,0]),add(A,[0,-22,0]),rock,z0,-1);
    const rimHeight=1+seed(index,k+645)*(lava?8:3);
    const tip=add(A,[0,rimHeight,0]);
    rod(add(A,[0,-4,0]),tip,7.8,2.2,stone,z0,-1,9);
    if(lava)glow(A,6,'#fb651d',.56);
   }
  });
 }
 for(const d of [-1,1]){
  const key=11*index+d;
  const base=P((68+13*seed(key,70))*d,-24+26*seed(key,71),-16*d+18*(seed(key,72)-.5));
  const ledge=(x,y,z)=>add(base,[x,y,z]);
  // Buttresses meet the terrace below the parapet. The strata
  // continue down through the cloud deck instead of ending in midair.
  function footing(B,r,height,c,salt){
   const foot=add(B,[0,-height,0]);
   rod(foot,B,r*.64,r,c,z0,-1,13);
   for(let k=0;k<8;k++){
    const a=tau*(k+.37*seed(key,k+salt))/8;
    const out=[cos(a)*r,0,sin(a)*r];
    const shoulder=add(add(B,mul(out,.76)),[0,-2-12*seed(key,k+salt+39),0]);
    rod(add(foot,mul(out,.46)),shoulder,r*.22,r*(.19+.22*seed(key,k+salt+74)),c,z0,-1,6);
    rod(shoulder,add(B,mul(out,.67)),r*(.19+.22*seed(key,k+salt+74)),.18,c,z0,-1,6);
   }
   terrace(B,r,c,13);
  }
  if(biome==='capital'||biome==='snow'){
   stationary('town:'+worldSeed+':'+key,z0,()=>{
    const roof=biome==='snow'?'#b8d5ef':rock;
    if(biome==='capital'||seed(key,892)>.53){
     // Low villages follow the contours, with individual stone plinths.
     const ground=(x,h,z)=>{
      const X=O[0]+(58+x+3.6*sin(z*.067+index))*d;
      const Y=latitude(siteZ(index)+z)(X).y;
      return [X,Y+h,O[2]+z];
     };
     for(let j=-4;j<=4;j++){
      for(let row=0;row<3;row++){
       const street=ground(5+row*16,0,j*12.7+2*sin(j*3.9+row));
       const h=3.75+seed(key+j,271+row*4)*(3+row*5);
       const r=3.2+.79*seed(key-j,647+row);
       street[1]+=1.35;
       rod(add(street,[0,-9,0]),street,1.39*r,1.24*r,stone,z0,-1,11);
       terrace(street,1.24*r,stone,11);
       pavilion(street,r,h,roof);
       if(row<2&&seed(key+j*31,463+row)>.42){
        const root=ground(13+row*16,-.6,j*12.7+2);
        cedar(root,4+4*seed(j,23+key+row),key+j*5+row,biome==='snow');
       }
      }
      const lamp=ground(-2,3,j*13);
      rod(ground(-2,-2,j*13),lamp,.13,.11,lacquer,.24);
      ball(lamp,[.62,.96,.62],fire,1.15,.56,undefined,7);
      glow(lamp,3.4,'#ffc56b',.71);
     }
     return;
    }
    for(let j=-2;j<=2;j++){
     const B=ledge(3*d*abs(j),4*sin(j+index),j*19);
     footing(B,9.35,78,stone,j+127);
     pavilion(B,6+seed(key,j+40),6+seed(key,j)*9,roof);
     const C=add(B,[16*d,9+8*seed(key,j+7),2]);
     footing(C,9.45,93,rock,j+187);
     pavilion(C,6.7+seed(key,j+88),8+8*seed(key,j+105),roof);
    }
   });
  }else if(biome==='bridges'||biome==='ruins'){
   stationary('viaduct:'+worldSeed+':'+key,z0,()=>{
    for(let j=0;j<1+floor(3*seed(key,45));j++){
     const H=(x,y)=>ledge(d*(j*5+x),y+j*11,0);
     for(let k=-6;k<=6;k++){
      const at=(k,y)=>add(H(0,y+7*cos(k*.24)),[0,0,k*8]);
      if(biome==='ruins'&&k===2-j)continue;
      if(abs(k)===6)footing(at(k,0),5.2,94,stone,k+100+j*31);
      else if(k%3===0)rod(at(k,-84),at(k,0),2.7,1.5,stone,z0,-1,9);
      if(k<6){
       rod(at(k,0),at(k+1,0),1.7,1.7,lacquer,.24,.31,4);
       rod(at(k,2),at(k+1,2),.16,.16,ivory,.46,.4,4);
       rod(at(k,0),at(k,2),.21,.19,lacquer,.24,.4,4);
       glow(at(k,2),1.65,fire,.74);
      }
     }
    }
   });
  }else{
   const r=biome==='isles'?12:14+4*seed(key,77);
   island(key,base,r,29,false);
   if(biome==='blossom'||biome==='forest')tree(base,biome==='forest'?17:11,key,biome==='blossom');
   else if(biome==='jade')geode(base,r,key);
   else if(biome==='falls'){
    const lip=ledge(-.74*r*d,.08,0),bed=P(base[0]-O[0]-(r+9)*d,-46,base[2]-O[2]+1.5);
    stationary('cascade:'+worldSeed+':'+key,z0,()=>{
     ball(ledge(-.51*r*d,.08,0),[r*.44,.32,4.45],'#459aa7',z0,-5,undefined,12);
     cascade(lip,bed,3.87,key);
     ball(bed,[9,.49,8],'#327490',z0,-5,undefined,14);
    });
    for(let j=0;j<18;j++){
     const u=(t*.82+seed(key,j+19))%1;
     const q=add(bed,[u*5*cos(2.4*j),u*(1-u)*10,u*5*sin(2.4*j)]);
     glow(q,1.6*sin(PI*u),'#daffff',.62);
    }
   }else if(biome==='isles'){
    for(let j=0;j<3;j++){
     const Q=ledge(6*d,j*11-7,24*(j-1));
     rod(Q,add(Q,[0,-13,0]),7,.21,stone,z0,-1,7);
     terrace(Q,7,stone,7);pavilion(Q,4,3.5,rock);
    }
   }else if(seed(key,872)<.46)pagoda(...base,1.25+seed(key,39),2+floor(4*seed(key,55)));
   else pavilion(base,7,5+8*seed(key,899),rock);
  }
 }
}
// The open side of the gorge stays low for the travelling camera.
// The opposite wall folds over the channel, with separate spurs and
// ledges underneath the skyline. All of it is fixed to the world grid.
// A cedar's tiers sit on one continuous trunk. Cheaper than nine
// flowering branches per tree, which lets a ledge carry a small wood.
function cedar(B,h,key,snow){
 const ash=volcanic(B[2]+z0);
 if(ash>.38||ash>0&&seed(key,601)<ash*2.5)return;
 const variety=seed(key,171);
 if(!snow&&variety<.56){
  const willow=variety<.23,lean=h*(seed(key,17)-.5)*.44;
  const fork=add(B,[lean,.53*h,0]);
  rod(add(B,[0,-.11*h,0]),fork,.069*h,.038*h,'#493138',.12,.2,6);
  for(let j=0;j<5;j++){
   const a=2.4*j+key,r=h*(.29-.046*j);
   const crown=add(fork,[r*cos(a),h*(.13+.075*j),r*sin(a)]);
   rod(fork,crown,h*.038,h*.014,'#533542',.13,.2,5);
   const tint=willow?'#529571':j%2?'#b96537':'#d69c43';
   ball(crown,mul([.23,willow?.12:.193,.221],h),tint,.15,.21,undefined,5);
   if(willow)for(let k=-1;k<=1;k++){
    const tip=add(crown,[h*.16*cos(a+k),0,h*.16*sin(a+k)]);
    rod(tip,add(tip,[.04*h,-h*(.23+.31*seed(key+j,k)),0]),h*.048,.01,'#398363',.16,.14,4);
   }
  }
  return;
 }
 h*=.84+.42*seed(key,107);
 const lean=seed(key,108)-.5;
 const at=u=>add(B,[lean*u*h*.36,h*u,.12*h*u]);
 rod(at(-.12),at(.97),h*.048,h*.014,'#402b32',.14,.26,6);
 for(let k=0;k<5;k++){
  const u=.23+.13*k,r=h*(.26-.034*k);
  const tint=k%2?'#194550':'#20605a';
  rod(at(u),at(u+.24),r,.02,tint,.18,.21,8);
  rod(at(u-.044),at(u),.36*r,r,'#153442',.11,.24,8);
  if(snow||k===4)rod(at(u+.07),at(u+.27),r*.79,.014,snow?'#ecfaff':'#58a184',.28,.19,8);
 }
}
// A shallow, closed bowl, with an overhanging rim and a tapered root.
// Its water plane is also sampled by the two flight lines and their wakes.
function lagoon(index,center,snow){
 const h=lakeLevel(center),O=[path(center)[0],h,center],b=seed(index,909)*tau;
 // Alternating enclosed lakes and inlets opening onto the cloud sea.
 const form=waterType(index),coast=form===1;
 if(form===2){
  // Build the two banks from the exact same meander as the flight.
  let prev;
  for(let j=0;j<=42;j++){
   const d=-42+j*2,O=path(center+d),x=O[0]+stream(index,d);
   const r=(12.8+2.35*cos(.18*d+b))*smooth((43-abs(d))/12);
   const row=[];
   for(const side of [-1,1]){
    const root=[x+side*r,h,center+d];
    const bank=x+side*(r+3.7);
    row.push(add(root,[side*2.1,0,0]));
    if(j%4===1&&abs(d)<30){
     const foot=latitude(center+d+z0)(bank);
     cedar([bank,foot.y-.24,center+d],side<0?6:2.4,index+j,snow);
    }
   }
   if(prev)quad(prev[0],row[0],row[1],prev[1],'#358b97',z0,-5.25);
   prev=row;
  }
  return;
 }
 const iris=seed(index,110)>.48?'#52c6c3':'#367fa2';
 const rim=(j,rise,r)=>{
  const a=tau*j/64,s=1+.047*sin(5*a+b)+.064*sin(3*a-b)+.022*cos(13*a);
  const width=coast?(cos(a)<0?274:124):form===3?24+11*seed(index,301):35+9*seed(index,301);
  return add(O,[r*width*s*cos(a),rise,r*(coast?33:32+6*seed(index,787))*s*sin(a)]);
 };
 for(let j=0;j<64;j++){
  const shore=k=>1.4*abs(cos(tau*k/64))**3*(1+seed(index,558+k%64));
  const edge=k=>[rim(k,0,1),rim(k,shore(k)-.2,1.08),rim(k,-3.2-2*seed(index,863+k%64),1.14),
   rim(k,-13-5*seed(index,395+k%64),.96),rim(k,-24,.74),rim(k,-45,.38),rim(k,-60,0)];
  const A=edge(j),B=edge(j+1);
  tri(O,rim(j,0,1.065),rim(j+1,0,1.065),iris,z0,-5.25);
  if(coast){
   // Break the straight exposed slab into eroded shelves. A few
   // small cascades run down the cut, never across the flight lane.
   const x=abs(A[0][0]-O[0]);
   const ledge=k=>add(A[k],[0,.23,0]);
   const fall=seed(index,283+j);
   if(x>67&&x<134){
    for(let i=0;i<3;i++){
     const q=mix(A[1],B[1],i/3),v=.77+1.1*seed(index+j,i);
     const root=add(q,[0,-8,0]),tip=add(q,[0,1.7*v,0]);
     rod(root,tip,2.2*v,1.22*v,stone,z0,-1,7);
     terrace(tip,1.23*v,foliage,7);
     if(i===0&&fall>.62)cedar(tip,3.15*v,index*17+j,snow);
    }
   }else if(x>34&&x<=67&&fall>.19){
    const foot=(a,k)=>{
     const p=add(a[3],[0,-15-9*seed(index,k+31),0]);
     p[2]+=12*Math.sign(a[0][2]-center);
     return p;
    };
    const C=add(B[1],[0,.23,0]);
    quad(ledge(0),ledge(1),C,add(B[0],[0,.23,0]),iris,z0,-5);
    const start=mix(ledge(1),C,.5),end=mix(foot(A,j),foot(B,(j+1)%64),.5);
    cascade(start,end,min(5.7,.48*len(sub(C,ledge(1)))),index*64+j);
    rod(add(end,[0,-38,0]),end,1.6,6.2,rock,z0,-1,10);
    ball(end,[6.3,.56,6.3],iris,z0,-5,undefined,10);
   }
  }
  if(!coast&&shore(j)>1.3&&j%2===0){
   const foot=mix(A[0],A[1],.61);
   foot[1]=latitude(foot[2]+z0)(foot[0]).y+.23;
   const h=1+1.52*seed(index,100+j);
   rod(add(foot,[0,-4,0]),foot,h*1.43,h,stone,z0,-1,7);
   terrace(foot,h,foliage,7);
   if(cos(tau*j/64)<0)cedar(foot,h*3.4,index*73+j,snow);
  }
 }
}
// Continuous sections with an open grassy centre. The actual height
// along the flight lane is also used for alignment and mana pickup.
function meadow(index,center){
 const point=(u,d)=>{
  const O=path(center+d),x=O[0]+u+stream(index,d)*.52;
  return [x,latitude(center+d+z0)(x).y-.17,center+d];
 };
 for(let j=0;j<49;j++){
  const side=j%2===0?-1:1;
  const x=side*(13+(side>0?11:21)*seed(index,332+j)),d=306*seed(index,j+551)-153;
  const ledge=point(x,d);
  const w=1.21+2.1*seed(index,j+558);
  ball(ledge,[w,w*.68,w*.94],j%2?rock:stone,z0,-1,undefined,8);
  if(j%3===0&&x<0)cedar(add(ledge,[0,.56*w,0]),w*1.64,index+j,region(index+(d>0?1:0))==='snow');
 }
 for(let j=0;j<870;j++){
  const x=(j%2===1?1:-1)*(7+32*seed(index,640+j)),d=seed(index,j+943)*304-152;
  const ash=volcanic(center+d+z0);
  if(ash>.48||seed(index,j+581)<ash*2)continue;
  const Q=point(x,d),size=.42+.72*seed(index,j+187);
  if(j%11===0&&x< -16){cedar(Q,size*(x<0?11:4.3),index*42+j,region(index+(d>0?1:0))==='snow');continue}
  const t=add(Q,[0,size,0]),u=add(Q,[.24,-.31,.13]);
  tri(Q,u,t,foliage,.3,.32);
  if(j%3===0)ball(t,[.22,.16,.2],j%2?ivory:fire,.66,.27,undefined,4);
 }
}
function tunnel(index){
 // Cover the excavated channel with a low shelf. Its outer edges
 // continue under the banks. Only the two mouths and skylights open.
 const rockFace=(a,b,c,d,tint)=>quad(a,b,c,d,tint,z0,-1);
 const roof=(d,k)=>{
  const u=k/14-1,v=cavern(index,d),f=seed(index*197+k,d);
  const arch=1-u**4,span=30+1.7*sin(.079*d+index)+1.7*sin(.133*d);
  const x=span*u+(f-.5)*1.6;
  const h=23+4.1*cos(.066*d+index)+3.7*f;
  const inner=add(v,[x,arch*h-14*u**6,0]);
  const top=add(v,[u*53,path(v[2])[1]-v[1]-9+3.3*f-12*u**6,0]);
  return {inner,top};
 };
 let prior;
 for(let d=-164;d<=164;d+=4){
  const row=Array.from({length:29},(_,k)=>roof(d,k));
  for(let k=0;k<28;k++){
   const A=row[k],B=row[k+1];
   if(abs(d)===164)rockFace(A.inner,B.inner,B.top,A.top,stone);
   if(!prior)continue;
   const C=prior[k+1],D=prior[k];
   const well=(u,z)=>abs(u-14)<2&&abs(abs(z)-62)<8;
   if(well(k+.5,d-2))continue;
   rockFace(A.inner,B.inner,C.inner,D.inner,k%3?'#55495e':'#706072');
   rockFace(A.top,B.top,C.top,D.top,rock);
   for(const h of [0,1]){
    if(well(k+.5,d-2+4*(1-2*h))){
     const a=h?D:A,b=h?C:B;
     rockFace(a.inner,b.inner,b.top,a.top,stone);
    }
    if(well(k+.5+(2*h-1),d-2)){
     const a=h?B:A,b=h?C:D;
     rockFace(a.inner,b.inner,b.top,a.top,stone);
    }
   }
   if(k===0||k===27){
    const inner=k===0?A.inner:B.inner,back=k===0?D.inner:C.inner;
    rockFace(inner,back,add(back,[0,-14,0]),add(inner,[0,-14,0]),rock);
   }
  }
  if(d%8===0)for(const side of [-1,1]){
   const n=index*227+d+side,root=row[side<0?4:24].inner;
   const spike=1.4+3.7*seed(n,18);
   rod(add(root,[0,2,0]),add(root,[.53,-spike,0]),1.8,.09,stone,z0,-1,7);
   const foot=add(cavern(index,d),[side*18,-16,0]);
   const hue=seed(n,9)<.52?'#23b4ad':'#9665cf';
   for(let j=0;j<4;j++){
    const tip=add(foot,[side*(j-2),3.7+4*seed(n,j),j*.63]);
    rod(add(foot,[0,-1,0]),tip,.81,.05,hue,.58,.69,5);
    if(j===1)glow(tip,2.3,hue,.6);
   }
   if(seed(n,25)>.39)for(let j=0;j<5;j++){
    const a=add(foot,[j*.51,-.25,j*.8]),b=add(a,[.74,3+seed(n,j)*2,.5]);
    rod(a,b,.13,.035,'#2f987f',.46,.22,4);
    ball(b,[.34,.17,.34],'#91eecf',.98,.26,undefined,5);
   }
  }
  prior=row;
 }
 // A complete buttress guards the entrance. The two shorter mineral
 // spires let the elevated camera see both sides of a split.
 for(const d of piers){
  const c=cavern(index,d);
  if(d<0){
   ball(c,[6.5,31,10],stone,z0,-1,undefined,17);
   for(const side of [-1,1])rod(add(c,[0,side*6,0]),add(c,[0,side*27,0]),5.5,10,rock,z0,-1,11);
  }else{
   ball(add(c,[0,-10,0]),[7.5,12,10],stone,z0,-1,undefined,14);
   for(let i=0;i<7;i++){
    const a=i*tau/7,root=add(c,[5*cos(a),-15,6*sin(a)]);
    const tip=add(c,[3*cos(a),1+1.6*seed(index+d,i),4*sin(a)]);
    rod(root,tip,3,.18,i%3?stone:rock,z0,-1,7);
   }
  }
 }
 // Reflecting pool under the spiral and thin curtains of water.
 const c=cavern(index,0);
 const pool=(x,z)=>[c[0]+x,-72,c[2]+z];
 quad(pool(-51,-132),pool(51,-132),pool(51,132),pool(-51,132),'#164064',z0,-5);
 for(const d of [-31,29]){
  const a=cavern(index,d),lip=add(a,[-18,26,0]);
  const bed=[a[0]-17,-72,a[2]];
  for(let j=0;j<5;j++){
   const O=add(lip,[0,0,j*.83]),B=add(bed,[0,0,j*.83]);
   quad(O,add(O,[0,0,.84]),add(B,[0,0,.84]),B,'#348da4',z0,-7);
   glow(B,3.8,'#59b9cf',.32);
  }
 }
}
function caveObstacles(index){
 // Dynamic pieces stay outside the cached shell so a broken shaft
 // never reappears when its chunk is streamed back in.
 for(const [k,d] of [-143,-52,59,144].entries()){
  const fang=k===0||k===3,b=cavern(index,d,1);
  const side=seed(index,k+551)<.5?-1:1;
  const Q=add(b,[side*(fang?2.2:1.15),fang?1.5:0,0]);
  const high=add(Q,[0,30,0]),low=add(Q,[0,-21,0]);
  const force=contact(index,'limestone',Q,fang?1.1:1.65,21+k);
  if(force){
   rod(high,add(Q,[0,15,0]),3.4,.41,stone,z0,-1,8);
   if(!fang)rod(low,add(Q,[0,-5,0]),3.1,1.9,rock,z0,-1,9);
  }else if(fang)rod(high,Q,3.6,.29,stone,z0,-1,8);
  else{
   rod(low,Q,3.4,1.45,stone,z0,-1,9);
   rod(Q,high,1.45,3.7,stone,z0,-1,9);
  }
 }
}
function ravine(index,center){
 const kind=passType(index);
 if(abs(center)>237+(site(index).width-pitch)/2)return;
 if(kind===6){
  const landing=siteZ(index)-z0,O=path(landing);
  stationary('runway:'+worldSeed+':'+index,z0,()=>{
   for(let j=0;j<155;j++){
    const z=landing+jump.touch-130+seed(index,j+331)*420;
    const x=O[0]+(j%2?1:-1)*((j%2?37:10)+seed(index,j+445)*25);
    const y=latitude(z+z0)(x).y;
    if(j%4===0)ball([x,y-.3,z],[2.4,1.4,1.9],stone,z0,-1,undefined,6);
    else cedar([x,y-.5,z],3+seed(index,851+j)*7,index*256+j,region(index)==='snow');
   }
  });
  return;
 }
 if(kind===5)caveObstacles(index);
 const district=region(index);
 const snow=district==='snow',lava=district==='caldera';
 const cap=snow?'#dbeaf2':lava?'#a8442e':district==='jade'?'#56a78d':foliage;
 stationary('ravine:'+worldSeed+':'+index,z0,()=>{
  const P=(u,h,d)=>add(path(center+d),[stream(index,d)+u,h,0]);
  if(kind===5){tunnel(index);return}
  if(kind===2){meadow(index,center);return}
  if(kind===4){
   lagoon(index,center,snow);
   if(waterType(index)===1){
    for(let k=0;k<4;k++){
     const d=seed(index,k)*42-21;
     const x=-61-21*k;
     crag(P(x,-36,d),P(x-4,-18,d),P(x+4,3,d),P(x+5,4+13*seed(index,k+11),d+3),
      8,.65,index*37+k,cap,15);
    }
    return;
   }
   if(waterType(index)===2)return;
   if(waterType(index)===0){
    const lake=[path(center)[0],lakeLevel(center),center];
    const height=17+12*seed(index,341);
    const lip=add(lake,[-27,height,-9]);
    const root=add(lip,[-7,-height-28,0]);
    const shelf=add(lip,[-6,0,0]);
    crag(root,add(root,[0,16,0]),add(shelf,[2,-14,0]),shelf,12,8,index+88,cap,15);
    ball(shelf,[7.45,.47,5.18],'#4a8b94',z0,-5,undefined,12);
    cascade(lip,add(lake,[-17,.02,-10]),3.72,index+44);
   }
   for(let n=0;n<6;n++){
    const d=n*8-21;
    if(waterType(index)===0&&abs(d+9)<8)continue;
    crag(P(-37,-51,d),P(-29,-34,d+2),P(-34,6,d),P(-27,9+25*seed(index,n+736),d-3),
     9,.72,index*13+n,cap,15);
   }
   return;
  }
  const offset=seed(index,793)*tau;
  const bend=d=>3.4*cos(offset+.16*d)+1.6*sin(.34*d);
  const crest=d=>-48+smooth((30-abs(d))/15)*(64+9*sin(d*.26+offset)+7*cos(.48*d+offset)+(kind===1?13:0));
  const steps=36,lichen=channels(cap);
  for(const side of [-1,1]){
   let prev;
   for(let j=0;j<=steps;j++){
    const d=60*(j/steps-.5),w=smooth((30-abs(d))/17);
    const near=side>0;
    const high=near?-44+w*(25+2.1*cos(d*.43+offset)):crest(d);
    const wall=(near?21:26)+bend(d)+6*(1-w)+4*noise2(index+side*.75,d*.087);
    const row=[];
    for(let k=0;k<=14;k++){
     const u=k/14;
     const lip=1.6*sin(.87*k+offset)+.7*sin(2*k+.31*d);
     const x=wall-6*(1-u)**2+lip+seed(19*index+j,48+k)*1.65;
     const h=high-(high+78)*(1-u)**1.43;
     row.push(P(side*x,h,d));
    }
    const edge=row[14];
    const ridge=4*noise2(index*3+side,d*.069);
    row.push(add(edge,[side*(3+.41*ridge),.73+.56*ridge,0]),add(edge,[side*(8+.63*ridge),-3+ridge,0]),
     P(side*(wall+14+ridge),lerp(high,-56,.43),d),P(side*(wall+24+ridge),-71,d));
    for(let k=0;k<row.length;k++){
     const v=sub(row[min(k+1,row.length-1)],row[max(0,k-1)]);
     bedrock(row[k],[-side*v[1],side*v[0],.16*sin(d*.48)],lichen,smooth(1-abs(k-14.7)/2.25));
    }
    if(prev){
     for(let k=1;k<row.length;k++){
      softQuad(prev[k-1],prev[k],row[k],row[k-1],rock,z0);
     }
     if(w>.28&&j%3===0&&(district==='forest'||snow)){
      const root=mix(row[14],row[15],.63);
      cedar(root,(near?3.7:7)+4*seed(index,j+64),index*41+j,snow);
     }else if(w>.24&&j%3!==0){
      const base=row[14],h=1+4*seed(index,j+733);
      rod(base,add(base,[.45*side,h,.24]),h*.34,.035,cap,.18,.23,6);
      rod(base,add(base,[-.7*side,-h*1.4,.15]),.22,.018,foliage,.21,.16,5);
     }
    }
    prev=row;
   }
  }
  // Exposed ribs define the turns even in flat light.
  for(let n=0;n<4;n++){
   const d=-19+12*n+4*seed(index,n+814),height=crest(d)+6+13*seed(index,n+181);
   const reach=kind===1?8:5;
   crag(P(-31,-57,d-3),P(-25,-23,d-4),P(-21+reach,7,d+4),P(-26,height,d+1),
    6.1,1.55,index*17+n,cap);
  }
  if(kind===0){
   // A stone arch divides the flight line. The centre pier stays
   // narrow at flight height and widens into the arch above it.
   crag(P(1,-58,2),P(-3,-31,-2),P(1,2,0),P(0,16,0),5.3,2.55,index+230,cap,20);
   crag(P(-27,3,0),P(-24,25,3),P(-7,30,-1),P(0,14,0),6.8,2.94,index+71,cap,22);
   crag(P(-3,14,0),P(1,19,1),P(-1,23,2),P(2,28,1),4,.23,index+73,cap);
  }else if(kind===3){
   for(const sign of [-1,1]){
    const d=sign*11;
    crag(P(19,-52,d),P(24,-26,d+5),P(16,-19,d+2),P(19,-15+3*seed(index,475+sign),d),5.6,1.2,index+sign,cap);
   }
  }
 });
}
function moonGate(index,O){
 // Mass is carried by a small island. The halo is on the stone,
 // far from the pearl, with two separate faces for the return pass.
 const P=(x,r,a)=>add(O,[x,r*cos(a),r*sin(a)]);
 const base=add(O,[0,-13.1,0]);
 island(index,base,10,23,false);
 stationary('moon:'+worldSeed+':'+index,z0,()=>{
  const jade=['#13454c','#1a6264','#206a67','#25435c'],gold='#ffc778';
  const N=72;
  for(let j=0;j<N;j++){
   const a=j*tau/N,b=(j+1)*tau/N;
   const outer=u=>13.57+.22*cos(u*12)+.13*cos(u*6);
   const r=outer(a),end=outer(b);
   const c=jade[floor(seed(index,312+floor(j/3))*4)];
   for(const side of [-1,1]){
    const x=side*1.05;
    quad(P(x,11,a),P(x,r,a),P(x,end,b),P(x,11,b),c,.26,.4);
    for(const edge of [11.14,13.22])
     quad(P(x*1.018,edge-.096,a),P(x*1.018,edge+.096,a),P(x*1.018,edge+.096,b),P(x*1.018,edge-.096,b),gold,.78,.58);
    if(j%3===0){
     const k=(a+b)*.5;
     quad(P(x*1.028,11.45,k),P(x*1.028,12.2,a-.03),P(x*1.028,12.99,k),P(x*1.028,12.2,b+.03),gold,.62,.6);
     ball(P(x*1.07,12.2,k),[.18,.32,.32],'#54f7dd',.77,.48,undefined,5);
    }
   }
   quad(P(-1.05,11,a),P(1.05,11,a),P(1.05,11,b),P(-1.05,11,b),'#398281',.32,.42);
   quad(P(-1.05,r,a),P(1.05,r,a),P(1.05,end,b),P(-1.05,end,b),rock,.15,.44);
  }
  // Small bronze sunburst over the crown, with paired tapered horns.
  const crown=P(0,14,0);
  ball(crown,[1.36,1.83,1.64],gold,.57,.76,undefined,12);
  ball(add(crown,[1.07,0,0]),[.66,1.19,1.04],jade[1],.38,.69,undefined,10);
  rod(P(0,15,0),P(0,18,0),.6,.04,gold,.68,.61,8);
  for(const d of [-1,1]){
   const curl=u=>add(crown,[.28*cos(PI*u),2.9*u-1.4*sin(PI*u),d*(.66+5*u)]);
   for(let j=0;j<9;j++)rod(curl(j/9),curl((j+1)/9),.71-.076*j,.635-.076*j,gold,.4,.71,7);
   const foot=add(base,[0,.2,d*6.1]),tip=P(0,12.7,PI-.6*d);
   rod(foot,tip,2.55,1.39,stone,z0,-1,10);
   cedar(add(base,[-2.6,0,d*6.8]),4.8,index+d,false);
   for(let j=0;j<3;j++){
    const A=P(0,13.4,d*(PI*.54+.15*j));
    const B=add(A,[0,-3.4-2*seed(index,843+j),0]);
    rod(A,B,.07,.052,ivory,.48,.4,4);
    ball(B,[.46,.69,.46],lacquer,1.3,.32,undefined,8);
    glow(B,2.6,'#ff8c49',.81);
   }
  }
 });
 if(abs(O[2])>69)return;
 const passage=q=>smooth((9-abs(q[0]-O[0]))/8)*smooth((11-Math.hypot(q[1]-O[1],q[2]-O[2]))/4);
 const ember=passage(pearl),blaze=passage(neck);
 const reflection=mix([.12,.86,.72],[1,.41,.075],blaze);
 for(let j=0;j<24;j++){
  const a=(3*j+.5)*tau/72;
  glow(P(1.25,12.2,a),1.38+1.75*max(ember,blaze),reflection,
   .09+.34*ember+.31*blaze);
 }
}
function drawLandmarks(){
for(let j=-2;j<=2;j++){
 const index=here.index+j,center=siteZ(index)-z0,kind=site(index).kind,O=path(center);
 const biome=region(index);
 district(index,O,biome);
 ravine(index,center+site(index).width/2);
 if(abs(center)>302)continue;
 if(figure(index)){
  if(figure(index)===3)moonGate(index,O);
  continue;
 }
 if(kind===0){
  karst(900+index,O[0],center,8,O[1]+16+seed(index,3)*13,true);
  const summit=add(O,[0,17+seed(index,3)*13,0]);
  if(biome==='blossom'||biome==='forest')tree(summit,6.5,index,biome==='blossom');
  else if(biome==='jade')geode(summit,5,index);
  const spur=add(O,[11.15,-4.78,10.15]);
  const chipped=contact(index,'earth',spur,1.67);
  const root=add(O,[4,-6,4]);
  const edge=mix(root,spur,1-.53*chipped);
  rod(root,edge,3.3,chipped?2.42:1.68,stone,z0,-1,8);
  if(!chipped){
   rod(spur,add(spur,[0,.67,0]),1.73,1.42,foliage,.18,.2,7);
   rod(spur,add(spur,[0,2.65,0]),.87,.03,foliage,.13,.24,5);
  }else{
   // A broken spur has a split core behind its rim. Close the actual
   // exposed cross-section and plant smaller shards into that face.
   const A=norm(sub(edge,root)),B=norm(cross(A,up)),C=cross(A,B);
   const face=(u,v,h)=>add(edge,add(mul(A,h),add(mul(B,u),mul(C,v))));
   const lip=j=>face(2.53*cos(tau*j/8),2.53*sin(tau*j/8),.06);
   const tip=face(.18,.12,.49);
   ball(edge,[2.49,2.49,1.08],stone,.17,.26,[B,C,A],11);
   for(let j=0;j<8;j++){
    tri(lip(j),tip,lip(j+1),j%2?'#ac7854':'#d69b63',.23,.19);
    const a=2.4*j,r=.63+.39*seed(index,j);
    ball(face(1.6*sin(a),1.6*cos(a),.42),[r,.62*r,.82*r],j%2?rock:stone,.19,.28,[B,C,A],7);
   }
  }
  // Small hanging terraces on the flank of the main peak.
  for(let k=0;k<5;k++){
   const a=k*2.4+index,ledge=add(O,[7*cos(a),-13+k*6,7*sin(a)]);
   const width=2+seed(index,110+k)*1.4;
   rod(add(O,[0,-3.9+k*.44,0]),ledge,1.3,width,stone,z0,-1,11);
   rod(ledge,add(ledge,[0,.38,0]),width,width*.85,foliage,.17,.18,7);
   terrace(add(ledge,[0,.38,0]),width*.85,foliage,7);
   rod(ledge,add(ledge,[0,3.6,0]),1.23,.03,foliage,.19,.21,7);
   glow(add(ledge,[cos(a)*width,.45,sin(a)*width]),1.34,fire,.52);
  }
 }
 else if(kind===2){
  island(index,add(O,[0,-6,0]),10,24,false);
  const size=1.62+.81*seed(index,882);
  const broken=contact(index,'tile',add(O,[-3.55*size,3.05*size-6,3.55*size]),1.46);
  pagoda(...add(O,[0,-6,0]),size,2+floor(5*seed(index,88)),broken);
  // A separate outcrop grows outwards below the island, beyond
  // the widest roof. Its shards share the same physical support.
  if(biome==='jade'||seed(index,239)>.43){
   const shelf=add(O,[-11.8,-5.4,7.9]);
   rod(add(O,[-3,-10,2]),add(shelf,[0,-1,0]),3.5,2.65,stone,z0,-1,13);
   rod(add(shelf,[0,-1.2,0]),shelf,2.6,2.35,stone,z0,-1,16);
   terrace(shelf,2.35,stone);
   const struck=contact(index,'jade',add(shelf,[0,2.6,0]),1.93,1);
   geode(shelf,struck?.86:3.3,index);
  }
 }else if(kind===4)sanctuary(index,O);
 else bridge(index,add(O,[0,kind===1?-4:-6,0]),kind===3);
}
}
// Musical attacks drive the chase. Sustained energy shapes the whole dragon.
const step=Math.min(.067,dt),su=mem.ryu??={v:0,y:0,spirit:0,dash:0,thrust:0,race:0,anger:0,spark:0,drift:0,flight:0};
const music=s.ryuAudio;
// Decide once at the entrance to a landmark. A wing of the sanctuary,
// a tunnel under a bridge and an orbit have different escape routes.
// Keep past choices while the tail and the camera are still on that leg.
const hunt=mem.hunt??={plans:new Map(),seen:{},misses:0,rest:0,reserve:1};
const luck=(i,k)=>seed(i+(music.seed||547),k);
if(!hunt.plans.has(here.index)){
 const {kind,index}=here;
 const family=kind===0||kind===2?'peak':kind===4?'hall':'bridge';
 const repeat=hunt.seen[family]||0;
 const ambush=repeat>0&&(repeat===1||luck(index,76)<.29+.17*hunt.misses);
 const active=!repeat||ambush||luck(index,75)<.45+.33*music.energy;
 const figureId=figure(index);
 const bypass=kind===4&&index>7&&seed(index,696)<.36;
 const route=bypass?'outside':figureId===1?'climb':figureId===2?'knot':figureId===3?'moon':kind===4&&guarding?'pursue':kind===0&&repeat&&!ambush?'veil':!active?'pursue':kind===4?(ambush?'breach':'hide'):
  kind===3?'dive':kind===1&&repeat&&!ambush?'coil':'fork';
 const plan={route,ambush,sign:luck(index,9)<.5?-1:1,settled:false};
 hunt.plans.set(index,plan);
 for(const key of hunt.plans.keys())if(key<index-2)hunt.plans.delete(key);
 if(!figureId&&route!=='pursue')hunt.seen[family]=repeat+1;
}
const plan=hunt.plans.get(here.index);
const windowAt=(x,a,b,c,d)=>smooth((x-a)/(b-a))*smooth((d-x)/(d-c));
const splitAt=(leg,choice)=>{
 if(!choice)return 0;
 if(choice.route==='fork'||choice.route==='coil')return windowAt(leg.d,-90,-64,38,64);
 if(choice.route==='veil')return windowAt(leg.d,-69,-42,2,31);
 if(choice.route==='hide')return windowAt(leg.run,-56,-25,12,49);
 if(choice.route==='dive')return windowAt(leg.run,-52,-30,5,32);
 return 0;
};
hunt.protect??=guarding?1:0;
hunt.protect+=((guarding?1:0)-hunt.protect)*(1-exp(-step*3.7));
const guard=hunt.protect;
const split=splitAt(here,plan)*(1-guard);
const encounter=plan.ambush?split*windowAt(here.d,-37,-17,0,23):0;
const ambush=plan.route==='fork'&&plan.ambush?(1-guard)*windowAt(here.d,-31,-17,-7,8):0;
const veil=plan.route==='veil'?split:0;
if(!plan.settled&&here.d>18){
 plan.settled=true;
 if(!figure(here.index)&&plan.route!=='pursue')hunt.misses=clamp((hunt.misses+(plan.ambush?-2:1))/3)*3;
}
// Read phrase changes from Pista. A single kick, silence or a held
// note cannot arm a catch. Count audible seconds independently of
// tempo, and keep waiting for a strong phrase once the cooldown ends.
const phrase=su.phrase??={mean:music.energy,high:0,build:0,play:0,age:30,wait:40,catches:0};
const audioStep=step>0?music.dt:0;
if(audioStep>0){
 const power=music.energy;
 phrase.age+=audioStep;
 if(!music.quiet)phrase.wait=max(0,phrase.wait-audioStep);
 phrase.play=music.quiet?0:phrase.play+audioStep;
 phrase.mean+=(power-phrase.mean)*(1-exp(-audioStep*.52));
 phrase.high=max(power,phrase.high*exp(-audioStep*.34));
 phrase.build=max(0,phrase.build+audioStep*(power>.36?1:-.55));
 phrase.build=min(3,phrase.build);
 const relief=phrase.high>.48&&power<phrase.mean-.12&&power<phrase.high*.69;
 const victory=music.attack&&power>.55&&power>phrase.mean+.13&&music.hit>.56;
 // Wait for the face to clear the pagoda screens before the close-up.
 const hall=station(progress+24);
 if(phrase.wait===0&&phrase.play>4&&phrase.build>2&&(relief||victory))phrase.pending=3.4;
 phrase.pending=music.quiet?0:max(0,(phrase.pending||0)-audioStep);
 if(guarding)phrase.pending=0;
 if(phrase.pending>0&&!skyRun&&passAt(0).kind!==5&&!figure(hall.index)&&guard<.08&&fast<.1&&split<.12&&(hall.kind!==4||abs(hall.run)>31)){
  phrase.pending=0;
  phrase.age=0;
  phrase.wait=65+25*seed(++phrase.catches,91);
  phrase.build=0;
 }
}
// Hold the smile before the first sour contraction. Keep the real
// phrase clock running so the music and the catch cooldown never slip.
const elapsedCatch=phrase.age;
const age=elapsedCatch-min(1.62,max(0,elapsedCatch-.695));
const beat=(start,rise,end,fall)=>smooth((age-start)/rise)*smooth((end-age)/fall);
const act=beat(0,.58,8.45,1.25),swallow=beat(.39,.34,2.52,.19);
const relish=smooth((elapsedCatch-.46)/.36)*smooth((2.44-elapsedCatch)/.34);
const sour=beat(.72,.26,2.48,.32),spit=beat(2.12,.32,2.94,.39);
const shake=beat(2.8,.17,4.08,.55),flash=beat(.73,.18,1.18,.41);
// The pearl overwhelms him. A failed lift, a second breath, then
// the whole dragon awakens with the power he swallowed.
const impact=beat(2.41,.24,3.45,.75);
const spent=beat(2.72,.86,6.48,1.17);
const falter=beat(3.79,.38,4.82,.58);
const inhale=beat(4.95,1.12,6.72,.59);
const rally=beat(5.92,.53,7.55,.91);
const helpless=beat(2.65,.39,6.44,.77);
const boost=beat(5.38,1.18,15,2.8);
const surge=beat(6.18,.79,15,2.8);
travel.boost=surge-2.12*spent+.5*falter-2.82*relish;
// Add vertebrae rather than stretching the scales around a bend.
// Keep the forelegs at the same reach from the muzzle for cliff grabs.
const segments=194,spacing=.565*(1+.16*boost);
const bodyLength=segments*spacing;
// Let the new silhouette bloom over a phrase and settle between runs.
const swell=smooth((phrase.build-.52)/1.35)*smooth((music.energy-.31)/.29);
const summon=music.quiet?0:max(.76*swell,fast,boost,travel.mana||0);
su.spirit+=(summon-su.spirit)*(1-exp(-audioStep*(summon>su.spirit?2.6:1.35)));
const spirit=max(smooth(su.spirit)*(1-act),boost)*(reduced?.3:1);
const growth=1.33*(1+.28*boost+.115*spirit*(1-boost));
const acid=reduced?.27:1;
const shiver=acid*(sour*(.86+.39*cos(11*age))+.4*impact);
const lemon=[.82,1,.12];
// Use the audio clock for attacks, even when flight slows down.
// Pista already debounces each band independently.
su.thrust*=exp(-audioStep*9);
if(audioStep>0&&helpless<.2&&music.strikes[0])su.thrust=reduced?0:music.raw[0];
su.dash+=(su.thrust-su.dash)*(1-exp(-audioStep*(su.thrust>su.dash?32:10)));
const pressure=smooth((.036*hunt.misses+.58*music.low+.42*music.energy+.15*(music.rhythm.energyTrend||0)-.14)/.68);
su.anger+=(pressure-su.anger)*(1-exp(-audioStep*(pressure>su.anger?14:3)));
const fury=clamp(.85*su.anger+.48*su.dash+.39*rally)*(1-.93*helpless);
// Let the highlights lead the heavier turns and lunges.
su.drive??=0;
su.drive+=(fury-su.drive)*(1-exp(-step*8));
const bright=!reduced&&music.strikes[2]?music.raw[2]:music.high;
su.spark+=(bright-su.spark)*(1-exp(-audioStep*(bright>su.spark&&!reduced?48:8)));
su.drift+=(su.spark-su.drift)*(1-exp(-step*(su.spark>su.drift?8:4)));
su.flight+=step*(1.25+2.3*su.drift+.66*music.width)*(reduced?.42:1);
const shimmer=clamp(.65*su.spark+.13*su.drift+.22*music.width);
const floatPower=clamp(.78*su.drift+.22*music.width);
const rgb=channels;
const gold=[1,.74,.18];
const jewel=mix(rgb(iris),rgb(ivory),shimmer*(.29+.22*sin(su.flight)));
const highlight=max(beyond,bore.kind===2?bore.weight:0);

for(let i=0;i<4;i++){
 const h=step*.25;
 su.v+=((energy-su.y)*12-5.2*su.v)*h;su.y+=su.v*h;
}
// A slow approach, a snap of the jaws, then a quick escape.
// A motion preference changes the next stroke, never the body phase
// already travelled. Both route clocks stop while visiting Original.
const slow=reduced?.47:1,now=.69*t+.31*T;
const clock=su.strokeTime=(su.strokeTime??now*slow)+max(0,now-(su.lastStroke??now))*slow;
su.lastStroke=now;
su.race+=step*(.86+.21*fast+.52*fury+.45*su.dash+.32*surge)*slow*(1-.94*helpless);
const phaseAngle=su.race-1.9;
const motion=reduced?.3:1;
const phaseWrap=Math.atan2(sin(phaseAngle),cos(phaseAngle));
// Hold the strongest accent through the wind-up so the head doesn't
// shrink between kicks. Release the stored energy just before the bite.
if(phaseWrap< -1.62||phaseWrap>.85||act>.01)su.rage=0;
else if(phaseWrap<-.57)su.rage=max(su.rage||0,smooth((fury-.27)/.51));
su.heat??=0;
su.heat+=((su.rage||0)-su.heat)*(1-exp(-step*14));
const rage=su.heat*motion*(1-act);
const windup=smooth((phaseWrap+1.62)/.8);
const launchPower=smooth((phaseWrap+.61)/.44);
const charge=motion*su.drive*windup*smooth((-phaseWrap-.08)/.46);
// In the second hall he remembers where she hid. Put a shoulder
// through the screen on a heavy passage instead of making another detour.
const ram=plan.route==='breach'?windowAt(here.run,-32,-19,-4,16)*(1-act)*motion:0;
const lunge=max(rage*launchPower*smooth((.8-phaseWrap)/.94),ram*(.65+.35*su.drive));
const blaze=max(rage*windup*smooth((.55-phaseWrap)/.71),motion*ambush*(1-act)*(.67+.33*su.drive),ram);
const headSize=(1.13+.105*fury+.36*blaze)*growth;
const dash=motion*(su.drive+.31*surge)*smooth((phaseWrap+.56)/.5)*smooth((1.36-phaseWrap)/1.32);
const strike=pow(.5+.5*cos(phaseAngle),6);
const bite=(1-guard)*max(pow(.5+.5*cos(phaseAngle+.29),15),ambush*(1-act));
const rush=pow(.5+.5*cos(phaseAngle-1.05),4);
const breath=sin(clock*2.9+.43*sin(clock*1.7));
const snap=max(pow(.5+.5*cos(phaseAngle-.06),125),ambush*windowAt(here.d,-10,-7,-5,1));
const recoil=motion*pow(.5+.5*cos(phaseAngle-.42),28);
// Pay for magic in audible seconds. A spent pearl cannot cast again
// immediately and its trail stays dim until the core has recharged.
const magic=hunt.magic??={type:'',age:30,serial:0};
if(audioStep>0){
 magic.age+=audioStep;
 hunt.rest=max(0,hunt.rest-audioStep);
 hunt.reserve=min(1,hunt.reserve+audioStep*(music.quiet?.17:.094));
}
const volley=floor((phaseAngle+PI)/tau);
if(hunt.volley!==volley){
 hunt.volley=volley;
 // Save one of each evasion for the next five approaches. Draw at
 // the back of the turn, while the sideways impulse is exactly zero.
 if(!hunt.moves?.length)hunt.moves=[0,1,2,3,4];
 let choice=floor(luck(volley,134)*hunt.moves.length);
 if(hunt.moves[choice]===hunt.trick)choice=(choice+1)%hunt.moves.length;
 hunt.trick=hunt.moves.splice(choice,1)[0];
 const side=luck(volley,176)>.5?1:-1;
 const next=side===hunt.side&&side===hunt.lastSide?-side:side;
 hunt.lastSide=hunt.side;hunt.side=next;
}
const cornered=ambush>0&&here.d>=-22&&here.d< -16;
const signal=music.attack||music.high>.24||su.drive>.38;
const danger=(split<.13||(!magic.serial&&here.d< -76))&&phaseWrap>-1.19&&phaseWrap<-.44&&signal;
if(guarding!==hunt.guarding){
 hunt.guarding=guarding;
 hunt.rest=0;hunt.reserve=1;
}
// Keep the full cast and its recoil away from the hall screens,
// including a high-speed approach from the preceding bridge.
const clearCast=here.kind===4?here.run>13:station(progress+44+31*fast).kind!==4;
if(clearCast&&audioStep>0&&!music.quiet&&!reduced&&act<.01&&hunt.rest===0&&hunt.reserve>.68&&
  (guarding?signal&&guard>.86:guard<.14&&(cornered||danger))){
 // A cornered pearl slips past the jaw. Only the escort can block a hit.
 magic.type=guarding?'ward':cornered||magic.type!=='slip'?'slip':'echo';
 magic.counter=cornered;magic.age=0;magic.serial++;
 magic.decoy=luck(volley,492)<.5?1:-1;
 hunt.reserve-=.62;hunt.rest=guarding?5.9+luck(volley,12)*3:7+luck(volley,12)*5;
}
const spellTime=magic.age,cast=(1-act)*(1-guard)*(magic.counter?1:1-split);
const ward=magic.type==='ward'?guard*(1-act):0;
const cover=ward*windowAt(spellTime,.25,.62,1.35,1.76);
const intercept=ward*windowAt(spellTime,0,.76,1.03,1.85);
const repay=ward*windowAt(spellTime,1.26,1.65,2.22,2.89);
const echo=magic.type==='echo'?cast*windowAt(spellTime,0,.35,1.35,2.05):0;
// The first false trail works. After repeated casts he has a
// chance to turn back to the white core before the illusion fades.
const deception=echo*(magic.serial>3?.85*(1-smooth((spellTime-1.02)/.38)):1);
const wrongWay=deception*(magic.decoy||1);
const sidestep=magic.type==='slip'?cast*windowAt(spellTime,.06,.3,.4,.86):0;
const overshoot=magic.type==='slip'?cast*windowAt(spellTime,.27,.58,.71,1.31):0;
// Limit longitudinal lunges where one metre of route describes
// several vertical metres. The jaw still gets the full strike pose.
const incline=skyRun?beyond:figure(here.index)?windowAt(here.d,-85,-55,52,77):0;
const dashRoom=1-.79*incline-.64*(1-incline)*smooth((abs(here.run)-3)/24);
const chaseNear=1.1*sin(clock*1.6)-.7*recoil+dashRoom*(3*strike-6*charge+9*dash+4.2*lunge);
const stagger=7-3*swallow-4*spit-3*shake-4*impact-10*spent+1.5*falter-4*inhale+5*rally;
const chaseWeight=split*(1-act);
const grip=hunt.grip;
const braceAge=grip?t-grip.born:10;
const pullTurn=grip?grip.weight*(1-act):0;
const spring=grip?.released!=null?windowAt(t-grip.released,0,.28,.34,1.1)*(1-act):0;
const huntingNear=(chaseNear*(1-.86*chaseWeight)+2.2*overshoot+9*encounter+3.2*spring-1.3*pullTurn)*(1-act)+act*stagger;
const aimNear=huntingNear+(6+3*intercept+1.2*sin(clock*1.3)-huntingNear)*guard*(1-act);
// Absorb a change of plan at the shoulders. Even a perfect feint
// cannot displace the entire body by a jaw length in one frame.
const reachState=su.reach??={z:aimNear,v:0};
if(!mem.impactPose){reachState.z=aimNear;reachState.v=0}
for(let k=0;k<4;k++){
 const h=step*.25;
 reachState.v+=h*max(-86,min(108,112*(aimNear-reachState.z)-19*reachState.v));
 reachState.z+=h*max(-10,min(19,reachState.v));
}
const caveShot=bore.kind===5?ease((267-abs(bore.d))/43):0;
const near=reachState.z*(1-beyond)*(1-caveShot);
const closeup=beat(.04,.54,2.96,.67);
// A horizontal helix wraps the peak and the pagoda. The bridge uses
// a vertical loop with lateral separation between entry and exit.
function track(q){
 const {index,d,kind,run,side,flight,along}=station(q);
 const center=siteZ(index)-z0,O=path(center);
 if(flight&&along>=-38&&along<=jump.end.s+52){
  const point=add(O,[0,flight.y,flight.z]);
  const blend=ease((along+38)/30)*ease((jump.end.s+52-along)/52);
  if(blend===1)return point;
  const Z=center+run;
  const plain=add(path(Z),[3*sin((Z+z0)*.094),3*cos((Z+z0)*.081),0]);
  return mix(gorgeRoute(plain,false),point,blend);
 }
 const falloff=1-smooth((abs(run)-10)/51);
 const z=center+run,base=add(path(z),[3*sin((z+z0)*.094),3*cos((z+z0)*.081),0]);
 if(kind>=3){
  const gate=kind===3;
  const lane=add(O,[gate?6*sin(run*.107):1.1*sin(run*.13),gate?7+1.6*sin(run*.15):.4*cos(run*.2),run]);
  return gorgeRoute(mix(base,lane,falloff),false);
 }
 const shape=figure(index);
 if(shape===1)return gorgeRoute(base,false);
 if(shape){
  const u=clamp(.5+d/lap),a=tau*u,sign=seed(index,929)<.5?-1:1;
  // Store height in the path, so the tail leaves the mist much later.
  // Separate the two crossings of the eight along the viewing axis.
  // Enter the moon gate at its lower lip, climb behind it and
  // dive back through the other half of the opening, towards the lens.
  // The two passes cross the plane with opposite velocities.
  if(shape===3){
   const crown=smooth((u-.245)/.255)*smooth((.755-u)/.255);
   const orbit=[15*cos(a),-2.4+25*crown+1.8*sin(a),
    run+35*(u-.5)+5.15*sin(a)+6.15*sin(2*a)];
   return gorgeRoute(mix(base,add(O,orbit),falloff),false);
  }
  const curve=[sign*8*cos(a),10.4*sin(2*a),run+15.6*sin(a)+12*(u-.5)];
  return gorgeRoute(mix(base,add(O,curve),falloff),false);
 }
 const angle=PI*min(1,max(-1,d/(lap/2)))+PI;
 const lift=2*angle/tau-1;
 const r=lap/tau;
 const bend=run+r*sin(angle);
 const loop=kind===1?[lift*9,-r*cos(angle),bend]:
  [side*r*cos(angle),lift*9+2*sin(2*angle),bend];
 if(kind===0){
  // Rise along the first spur, then cut down around the waist.
  const bank=seed(index,811)>.5?1:-1;
  const arc=sin(angle*.5)**2;
  loop[0]+=arc*bank*3.4*sin(2*angle);
  loop[1]+=arc*(4.6*cos(2*angle)+1.9*bank*sin(3*angle));
  loop[2]+=arc*bank*2.7*sin(angle);
 }
 return gorgeRoute(mix(base,add(O,loop),falloff),false);
}
const route=z=>track(progress+z);
// Sell the wrong turn while the jaws open, cut across the snout,
// then either double back or break away. Leave some ordinary near misses.
const trick=hunt.trick,side=hunt.side;
const cut=(start,width)=>smooth((phaseWrap-start)/width);
// A furious strike catches up before the pearl can jink sideways.
const evade=cut(-.29+.19*rage,.17);
const bait=(cut(-1.04,.35)-evade)*(1-.85*lunge);
const dodge=evade-cut(trick===1?.18:.43,trick===1?.18:.38);
const reverse=trick===1?cut(.18,.18)-cut(.55,.41):0;
const play=(1-guard)*motion*(1-act)*(trick===3?.11:1)*(1-.91*split);
const burst=play*(cut(-.32+.19*rage,.1)-cut(-.18+.19*rage,.33)+reverse*.67);
const slip=play*side*(3.65*bait-(6.9-3*lunge)*dodge+5.45*reverse)*(trick===4?.32:1);
const swerve=play*(trick===2?-1:1)*((trick===4?7:2.6)*dodge+1.8*reverse);
function lane(q){
 const {kind,run,index}=station(q);
 if(figure(index)===3)return .21+.79*smooth((abs(run)-9)/22);
 const gap=passType(run<0?index-1:index);
 const room=gap===2?1:1-.79*smooth((abs(run)-25)/26);
 return kind>=3?min(room,.18+.82*smooth((abs(run)-16)/33)):room;
}
// The heavy neck can only accelerate and brake so fast. The shoulders
// and tail inherit its earlier positions, including the overshoot.
const steer=su.steer??={x:0,v:0,history:[]};
for(let i=0;i<4;i++){
 const h=step/4;
 const force=(slip*.71-steer.x)*29-5.4*steer.v;
 steer.v+=h*max(-64,min(64,force));
 steer.x+=h*steer.v;
}
const history=steer.history;
if(step>0||!history.length)history.unshift({t,x:steer.x});
while(history.length>2&&history[history.length-2].t<t-2.4)history.pop();
let cursor=0;
function lag(u){
 const at=t-max(0,u)*.032;
 while(cursor+1<history.length&&history[cursor+1].t>at)cursor++;
 const a=history[cursor],b=history[cursor+1];
 return b?a.x+(b.x-a.x)*clamp((a.t-at)/max(.0001,a.t-b.t)):a.x;
}
function lateral(q,x,y){
 const region=station(q);
 const bridge=region.kind===1&&!figure(region.index)?1-smooth((abs(region.run)-10)/48):0;
 const angle=bridge*PI*.5;
 const room=lane(q);
 return [room*(x*sin(angle)+y*cos(angle)),room*(x*cos(angle)-y*sin(angle)),0];
}
// Push a swimming stroke down the spine before resampling bone lengths.
// Keep the head on the flight line even when the tail lashes out.
function course(u){
 const stroke=clock*3.25-.255*u+.6*sin(clock*.92);
 const kick=pow(.5+.5*cos(phaseAngle-.047*u),8);
 const amp=smooth(u/14)*motion*(.58+.89*kick+.42*su.y)*(1-.84*spent);
 const twitch=shiver*smooth(u/6)*exp(-u*.047)*sin(32*age-u*.58);
 const heave=lag(u)*(1-smooth((u-15)/48))*(1-act);
 // The head sinks before the shoulders. Leave clearance inside the hall.
 const sag=beat(2.69+max(0,u)*.026,.95,6.34+max(0,u)*.023,1.1);
 const drape=motion*lane(progress+near-u)*exp(-abs(u)*.038);
 const drop=drape*(-6.7*sag+2.85*falter+2.1*rally+1.8*impact);
 // Cut inside a turn with the shoulder, leaving the pearl on its own line.
 const body=route(near-u);
 const sample=station(progress+near-u);
 if(sample.flight&&sample.along>=-42&&sample.along<=jump.end.s+46){
  // The spine follows metres travelled, including the end of the dive.
  body[0]+=amp*.45*sin(stroke)*(1-.72*spentAir);
  const line=ease((sample.along+42)/32)*ease((jump.end.s+46-sample.along)/46);
  if(line===1)return body;
  body[0]+=heave*(1-line);
  body[1]+=drop*(1-line);
  return body;
 }
 // The pearl changes lanes first. The neck banks into each delayed
 // correction and the tail carries the turn past its apex.
 const weave=fast*motion*lane(progress+near-u)*exp(-abs(u)*.029);
 body[0]+=3.7*weave*sin((progress+near-u)*.105);
 body[1]+=2.05*weave*cos((progress+near-u)*.124);
 if(wrongWay){
  const steerToGhost=wrongWay*exp(-abs(u)*.061)*lane(progress+near-u);
  body[1]+=2.8*steerToGhost;
 }
 if(pullTurn>0){
  // The ribs bow inwards under load. The tail still follows the old arc.
  const stretch=sub(sub(grip.at,[0,0,z0]),body);
  const load=.17*pullTurn*exp(-(((u-7)/6)**2));
  body[0]+=stretch[0]*load;body[1]+=stretch[1]*load;
 }
 const {kind,d,run,index}=station(progress+near-u);
 const decision=hunt.plans.get(index);
 if(kind===2){
  const lean=exp(-(((d+39.75)/12)**2));
  body[0]+=3.25*lean;body[1]+=5.15*lean;body[2]-=3.25*lean;
 }else if(kind===3){
  body[1]-=4.83*exp(-(((run+2)/11)**2));
 }else if(kind===4){
  // Go round the back of the hall while the pearl hides inside.
  if(decision?.route==='outside'){
   const arc=windowAt(run,-48,-18,15,49);
   body[0]+=arc*(17+2*seed(index,663));body[1]+=arc*(4+4*seed(index,661));
  }else if(decision?.route==='hide'){
   const round=windowAt(run,-46,-17,15,44);
   body[0]-=19*round;body[1]+=6*round;
  }else body[0]+=2.85*exp(-(((run-4)/10)**2));
 }else if(kind===0&&!figure(index)){
  if(decision?.route==='veil')body[1]-=25*windowAt(d,-56,-25,-7,21);
  const drift=exp(-(((d+40.5)/9)**2));
  body[0]-=1.1*drift;body[2]-=1.1*drift;
 }
 const result=add(add(body,lateral(progress+near-u,heave,0)),
  [amp*sin(stroke)+twitch+2.2*spent*drape,amp*.61*cos(stroke*.95)+.43*recoil*exp(-abs(u)*.15)+drop,0]);
 if(abs(run)>9){
  const pool=passAt(result[2]);
  if(pool.kind===5){
   const line=cavern(pool.index,pool.d,1);
   const collision=mem.rebound;
   if(collision){
    const age=t-collision.time-max(0,u)*.024;
    if(age>0)line[0]+=collision.side*collision.force*5*sin(min(PI,age*3))*exp(-age);
   }
   return mix(result,line,pool.weight*.93);
  }
  if(pool.kind===4){
   const h=lakeLevel(pool.center),type=waterType(pool.index);
   result[1]+=max(0,h+2.18*growth-result[1])*smooth((abs(run)-9)/13);
   // A deep inlet lets him cut below the quarry, then breach.
   if(type===1){
    const dive=windowAt(pool.d,-27,-8,-2,14);
    const emerge=windowAt(pool.d,3,14,16,32);
    result[1]+=(1-guard)*(-10.2*dive+5.8*emerge);
    result[0]+=6.2*dive;
   }
  }else if(pool.kind===2){
   const h=path(result[2])[1]+swellAt(pool.index,pool.d);
   result[1]+=max(0,h+3.15-result[1])*pool.weight;
   result[1]+=pool.weight*(1.1+sin(.23*pool.d+pool.index*.83))*(1-.89*music.energy);
  }
 }
 return result;
}
const neck=course(0);
const tangent=norm(sub(course(-.4),course(.4)));
// During charge the pearl keeps moving while the dragon draws back.
const sprint=pow(.5+.5*sin(su.flight*.78),3);
const escape=(1-strike)*(9+5*rush+floatPower*(6+13*sprint))+6*charge;
const launch=smooth((age-2.4)/.66);
// Brake before a blind corner. Preserve the long lead in the open
// valley but wait for him just beyond the far side of a building.
const pace=4.76+.36*su.drive+escape*(1-.18*surge)*(.63+.37*hunt.reserve)+4*overshoot;
const blind=here.kind===4?windowAt(here.run,-37,-16,22,48):
 here.kind===2?windowAt(here.d,-112,-81,78,109):figure(here.index)===3?windowAt(here.d,5,26,71,106):0;
const approachPeak=here.kind===0&&!figure(here.index)?windowAt(here.d,-115,-103,-84,-63):0;
const normalLead=pace-blind*max(0,pace-18)*.86-approachPeak*max(0,pace-12)*.91;
const brake=play*(cut(-.95,.58)-cut(.12,.35));
const passBy=play*dodge*lane(progress+near);
const approach=normalLead+(5.8-normalLead)*brake;
const lead=(approach+(3.11*headSize+.96-approach)*lunge-4.1*passBy+6*reverse)*(1-act)+act*(3.4+19*launch+9*spent-12*rally);
function chase(d){
 const z=near+d,ob=station(progress+z);
 const dart=smooth((d-4.9)/7);
 const point=mix(add(neck,mul(tangent,d)),route(z),max(dart,passBy));
 // The pearl clears the rail even during a feint across the dive.
 if(ob.kind===3){
  const deck=path(siteZ(ob.index)-z0)[1];
  point[1]+=max(0,deck+4.9-point[1])*smooth((22-abs(ob.run))/11);
 }
 const offset=lateral(progress+z,slip,swerve);
 if(ob.kind===4&&ob.index>7&&seed(ob.index,696)<.36){
  const arc=windowAt(ob.run,-48,-18,15,49);
  point[0]+=dart*arc*17;
  point[1]+=dart*arc*(6+3*sin(ob.run*.15));
 }
 const room=ob.kind===4?1-.85*smooth((54-abs(ob.run))/30):1;
 const feint=ob.side*5*sin((ob.run+32)*.135)*smooth((59-abs(ob.run))/15)*smooth((abs(ob.run)-9)/18);
 return add(add(point,offset),[dart*room*(1.7*sin(su.flight)+motion*feint),dart*room*1.55*cos(su.flight*1.3),0]);
}
// Keep a clear radius during a cross-over. Only the musical catch
// brings the pearl between the jaws.
// The pearl flies its own clock, including a reversal on the far
// side of the rock. The two paths only share entry and exit tangents.
function escapeRoute(){
 const {kind,d,index,run}=here;
 const O=path(siteZ(index)-z0);
 if(plan.route==='veil'){
  // High, leisurely orbit over a low dive. The pearl stalls as the
  // dragon's shadow moves under the cloud, then breaks for the exit.
  const pause=windowAt(d,-37,-7,0,21);
  return add(route(16-12*pause),[0,7+3*pause,0]);
 }
 if(plan.route==='hide'){
  const exit=smooth((run+7)/12);
  return add(O,[3*sin(run*.14),1.9*cos(run*.23),run+12-12*windowAt(run,-25,-10,-7,5)+10*exit]);
 }
 if(plan.route==='dive'){
  const plunge=windowAt(run,-31,-12,-6,10);
  return add(O,[7*plan.sign*sin(.13*(run+11)),7-19*plunge,run+12]);
 }
 const q=d+13+3.4*sin(.12*d)+(plan.ambush?-5:3)*windowAt(d,-28,-10,3,24);
 const a=PI+PI*max(-1,min(1,q/(lap/2))),r=lap/tau;
 const h=q/(lap/2),z=q-max(-lap/2,min(lap/2,q));
 if(plan.route==='coil'){
  const rail=route(10),spin=2*a,arc=windowAt(d,-62,-36,23,45);
  return add(rail,mul([7*sin(spin),5*cos(spin)*cos(a),-5*cos(spin)*sin(a)],arc));
 }
 const bend=z-r*sin(a);
 if(kind===1)return add(O,[10*h+3*sin(2*a),-r*cos(a),bend]);
 return add(O,[here.side*(r+1.6*cos(3*a))*cos(a),h*9+6*sin(2*a)+3,bend]);
}
const branch=chaseWeight>0?escapeRoute():neck;
const pursuit=chase(lead);
const evadeLane=lane(progress+near+lead);
if(echo>0)pursuit[1]-=4.8*echo*magic.decoy*evadeLane;
const flightLane=.68*fast*motion*lane(progress+near+lead);
pursuit[0]+=flightLane*4.9*sin((progress+near+lead)*.105);
pursuit[1]+=flightLane*2.5*cos((progress+near+lead)*.124);
// Commit the pearl to the other side before it reaches the central
// pier. Use its actual depth, including a lunge or a doubling back.
const quarry=gorgeRoute(mix(pursuit,branch,chaseWeight*(1-beyond)),true);
quarry[1]+=(magic.decoy||1)*(5.2*sidestep-2.1*overshoot)*evadeLane;
const lakePass=passAt(neck[2]);
if(lakePass.kind===4&&waterType(lakePass.index)===1){
 // Mist hides the dragon. The pearl doubles back to look for him.
 const check=windowAt(lakePass.d,-21,-4,14,35)*(1-guard)*(1-act);
 const Q=add(path(lakePass.center),[-10, .8+2.6*sin(lakePass.d*.12),-7+lakePass.d*.35]);
 const feint=mix(quarry,Q,check);
 for(let j=0;j<3;j++)quarry[j]=feint[j];
}
// Grade the actual flight against the downhill tangent. Store the
// crossing for a single frame so a dash cannot skip a narrow bottle.
const ridge=mem.ridge??={points:0,index:null,mask:0,age:5};
if(step>0){
 ridge.age+=step;
 travel.mana=reduced?0:(travel.mana||0)*exp(-step*.71);
}
function vialSite(i,center,j){
 const span=site(i);
 if(!span.vials){
  span.vials=[];
  for(let d=-139;d<=136;d+=1){
   if(slopeAt(i,d)<-.3&&slopeAt(i,d-1)>=-.3&&d-(span.vials.at(-1)??-200)>32)span.vials.push(d+3);
  }
 }
 const d=span.vials[j];
 if(d==null)return null;
 const h=path(center+d),lean=.52*stream(i,d);
 return add(h,[lean,swellAt(i,d)+4.24,0]);
}
if(lakePass.kind===2){
 const {index,center,d}=lakePass;
 if(ridge.index!==index){ridge.index=index;ridge.mask=0}
 const slope=slopeAt(index,d);
 const axis=norm([0,slope,1]);
 const gap=neck[1]-path(neck[2])[1]-swellAt(index,d);
 const aligned=dot(axis,tangent)>.78&&tangent[2]>.45&&gap>1.25&&gap<6.3;
 if(step>0&&!reduced&&aligned&&slope<-.19&&abs(d)<146)
  travel.mana=clamp(travel.mana+step*.83);
 for(let j=0;j<9;j++){
  if(ridge.mask&(1<<j))continue;
  const V=vialSite(index,center,j);
  if(!V)break;
  const distance=len(sub(V,neck));
  if(step>0&&!reduced&&distance<3.65&&aligned&&slope<-.08){
   ridge.mask|=1<<j;
   ridge.points++;ridge.age=0;ridge.at=add(V,[0,0,z0]);
   travel.mana=clamp(travel.mana+.72);
  }
 }
}
const flank=norm(cross(up,tangent));
const dorsal=cross(tangent,flank);
const sheltered=add(route(near-5.8-3*intercept),
 add(mul(dorsal,2.1+(3.26+1.3*sin(su.flight))*lane(progress+near)),mul(flank,4.35*cos(su.flight*.7)*lane(progress+near))));
const incoming=sub(mix(quarry,sheltered,guard*(1-act)*(1-beyond)),neck);
const safeGap=max(3.11*headSize+.93,5.48+1.08*boost-1.1*lunge);
const clearance=max(0,safeGap-len(incoming))*(1-act);
const pearl=add(neck,add(incoming,mul(norm(incoming),clearance)));
const surf=passAt(pearl[2]);
if(caveShot>0){
 const target=cavern(bore.index,bore.d+13+4*sin(.037*bore.d),2);
 for(let k=0;k<3;k++)pearl[k]+=caveShot*(target[k]-pearl[k]);
}
if(surf.kind===0&&guard>0){
 // In escort mode stay on the dragon's side of the fork. During
 // a steep bank the dorsal offset alone can carry the pearl into rock.
 const axis=path(pearl[2])[0]+stream(surf.index,surf.d);
 const hand=seed(surf.index,912)>.5?1:-1;
 const space=hand*(pearl[0]-axis);
 const correction=max(0,7.5-space)*smooth((13-abs(surf.d))/7);
 pearl[0]+=hand*correction*smooth((guard-.3)/.56)*(1-act);
}
if(surf.kind===4){
 const room=waterType(surf.index)===2?2.06:1.18;
 pearl[1]+=max(0,lakeLevel(surf.center)+room-pearl[1])*smooth((56-abs(surf.d))/13);
}
if(surf.kind===2)pearl[1]+=max(0,path(pearl[2])[1]+swellAt(surf.index,surf.d)+2.46-pearl[1])*surf.weight;
if(figure(here.index)===3){
 // The pearl can jink in front of the stone, then has to go through
 // the aperture. Keep the passage clear even during a late dash.
 const gate=path(siteZ(here.index)-z0),delta=sub(pearl,gate);
 const r=Math.hypot(delta[1],delta[2]);
 const aperture=smooth((10-abs(delta[0]))/6)*smooth((19-r)/4);
 const trim=aperture*max(0,r-8.8)/max(1,r);
 pearl[1]-=delta[1]*trim;pearl[2]-=delta[2]*trim;
}
if(beyond>0){
 // Lead by arc distance, including across the apex where +Y stops
 // meaning "ahead". The pearl breaks first and loses its lead slowly.
 const lead=9+25*ease((flightTime+1.25)/2.5)-26*ease((flightTime-1.25)/10.1)
  +12*ease((flightTime-jump.peak-1.2)/2.9)-7*ease((flightTime-jump.level)/4);
 // The powerless pearl is already further along the same parabola.
 // A fixed time advance keeps gravity identical for both travellers.
 const coast=windowAt(flightTime,jump.peak-3.4,jump.peak-1.7,jump.peak+1.4,jump.peak+2.8);
 let distance=lead;
 if(coast>0){
  const j=(flightTime+.59)*120,k=floor(j);
  const a=jump.samples[k],b=jump.samples[k+1];
  distance+=(a.s+(b.s-a.s)*(j-k)-here.along-lead)*coast;
 }
 const comet=route(distance);
 for(let k=0;k<3;k++)pearl[k]+=beyond*(comet[k]-pearl[k]);
}
const separation=len(sub(pearl,neck));
// Both gaze and rendering use the very same world point, even if the
// camera rolls. A copy stays in the abandoned lane for one more beat.
function decoy(d){
 const advance=near+min(lead+6,19);
 const ghost=route(advance);
 ghost[1]+=d*5*lane(progress+advance);
 return mix(pearl,ghost,echo);
}
// Plan the lens separately from the chase. Stay outside a swept
// cylinder on loops and use a cleared lane through the gate.
function lens(q){
 const {kind,index,run,d}=station(q);
 const O=path(siteZ(index)-z0);
 const shape=figure(index);
 const transition=kind===3?(run>0?smooth((run-25)/36):smooth((-run-16)/37)):smooth((abs(run)-12)/47);
 // Stay on the same side between landmarks. The dragon can reverse
 // without sending the camera through a second turn to catch up.
 const gap=passType(run<0?index-1:index);
 const descent=gap===2?0:smooth((abs(run)-21)/41);
 const water=gap===4?(run<0?index-1:index):null;
 const yaw=water==null?0:seed(water,917)-.5;
 const low=water!=null&&waterType(water)===1?1:0;
 const meadow=gap===2?smooth((abs(run)-14)/39):0;
 const neutral=add(path(siteZ(index)-z0+run),[39+5*descent-4*meadow,13-7*descent+(yaw*6+10*low)*descent-6*meadow,-16-4*descent+(yaw*19+10*low)*descent+6*meadow]);
 if(shape){
  const ascent=shape===1?windowAt(d,-87,-56,50,86):0;
  const sweep=shape===3?windowAt(d,-95,-55,47,91):0;
  const perch=add(O,[45+4*sweep,9+4*ascent,run-8+.11*d-11*ascent-15*sweep]);
  return mix(perch,neutral,transition);
 }
 // Ease into one long orbit at the peak. Track the bridge from an
 // oblique angle and let the actors make the full turn at the pagoda.
 const arc=min(1,max(-1,d/(kind===1?68:89)));
 const a=PI*(1+(kind===0?sin(arc*PI*.5):arc))+.06;
 let offset;
 if(kind===1){
  // Keep the low point of the orbit inside the bridge span. On the
  // way in we already share the gap with a bank or a lake behind us.
  // The return crosses the rail from behind. Lift before crossing
  // the deck, while there is still room to ease into the next valley.
  const entry=smooth((-d-30)/47),exit=smooth((d-28)/43);
  offset=[13.6+3.6*(1-cos(a))-3*smooth(d/54)+3.6*windowAt(d,-83,-58,-41,-26),
   1-32*cos(a)+34*entry+38*exit+10.5*windowAt(d,-97,-72,-42,-22),
   run-5+23*sin(a)-5*smooth(d/55)-17*smooth((d-41)/28)];
 }else if(kind===2){
  const pan=-.2-(.77+.24*seed(index,201))*sin(arc*PI);
  offset=[38*cos(pan),10,run+38*sin(pan)];
 }else if(kind===4){
  const shore=gap===4?(run<0?windowAt(run,-65,-43,-27,-9):.74*windowAt(run,4,19,33,60)):0;
  const angle=seed(index,803)-.5;
  const outside=index>7&&seed(index,696)<.36?windowAt(run,-57,-28,24,55):0;
  offset=[35+7*abs(angle)+21*outside,4+13*shore+4*angle+6*outside,run+2+16*angle-16*outside];
 }
 else if(kind===3){
  const entry=smooth((-run-6)/25);
  offset=[11.5+15*entry,11+5*entry,run-22+8*entry];
 }
 // The camera's outer orbit ends before the back wall of the
 // adjoining pass, including the widening for a split pursuit.
 else offset=[39*cos(a),7+5*arc,run+(28+3.8*smooth(-d/24))*sin(a)-1];
 // Widen on the approach, while both silhouettes are still together.
 const opening=kind>=3?windowAt(run,-53,-27,12,44):splitAt({d:d-7,run:run-7},hunt.plans.get(index));
 if(kind<3){
  const safety=windowAt(d,-82,-52,40,75);
  offset=mul(offset,1+.29*max(opening,.91*safety)+(kind===0?.14*opening:0));
  offset[1]+=opening*(kind===1?0:kind===2?3:6);
  // Match the low feint with a modest crane down. Looking nearly
  // straight down here causes the horizon to spin despite a gentle pan.
  if(kind===0&&hunt.plans.get(index)?.route==='veil'){
   offset=mul(offset,1+.18*windowAt(d,-80,-46,58,87));
   offset[1]-=4.2*windowAt(d,-76,-41,-14,25);
  }
 }else if(kind===3)offset[0]+=1.5*opening;
 else offset[1]-=2*opening;
 return mix(add(O,offset),neutral,transition);
}
const portrait=max(1,min(2.45,1.31*p.height/p.width));
// Let the feint run through the frame instead of whipping the lens.
// Let the fleeing pearl leave the frame briefly while he catches his breath.
const reaction=beat(2.85,.81,6.57,.93)*(reduced?.36:1);
const targetFrame=mix(neck,pearl,.45-.11*guard+.24*veil+.07*chaseWeight-.13*closeup-.41*reaction-.16*play*(bait+dodge+reverse));
// Follow the planned bend first, then ease towards the actors. A
// feint may briefly leave the frame without pulling the camera with it.
const foresight=fast*smooth((abs(here.run)-6)/25);
const guide=mix(route(5+6*foresight),route(12+6*foresight),.45);
const figureId=figure(here.index);
const showFigure=figureId===1?beyond:figureId?windowAt(here.d,-82,-45,46,81):0;
const subject=mix(targetFrame,guide,.39*(1-act)*(1-.75*split));
const vista=add(path(siteZ(here.index)-z0),[0,figureId===3?4:0,0]);
const tableau=skyRun?mix(neck,pearl,.43):vista;
const aimWorld=add(mix(subject,tableau,showFigure*(skyRun?1:.62)),[0,0,z0]);
const dtCam=step>0?min(.08,music.dt||step):0;
if(!su.aim){
 su.aim=aimWorld;
 su.follow=aimWorld;
}
su.follow=mix(su.follow,aimWorld,1-exp(-step*10));
su.aim=mix(su.aim,su.follow,1-exp(-step*13));
let focus=mix(sub(su.aim,[0,0,z0]),tableau,beyond);
const look=progress+6;
let eye=[0,0,0];
for(let k=-10;k<=10;k++)eye=add(eye,mul(lens(look+k*3.05),(11-abs(k))/121));
// Lanterns and the nearest distant cliffs start beyond the clear lane.
if(abs(eye[0])>46)eye[0]=Math.sign(eye[0])*(46+4*Math.tanh((abs(eye[0])-46)/4));
// Share vertical translation exactly with the flight, then damp only
// the direction. Lagging the climb would make the camera see empty sky.
if(beyond>0){
 // Rise alongside the launch, drift above the divers to reveal the
 // approaching ground, then flatten the lens behind the wake.
 const rising=windowAt(flightTime,-.6,2,jump.peak-3,jump.peak);
 const down=smooth((flightTime-jump.peak)/3)*smooth((jump.level+.35-flightTime)/2);
 const rush=smooth((flightTime-jump.pull)/2);
 const shoulder=add(neck,[27+7*rising-7*spentAir-12*down-10*rush,
  7-14*rising+31*down,-13+6*spentAir-10*rush]);
 eye=mix(eye,shoulder,beyond);
}
if(caveShot>0){
 const {index,d}=bore;
 const behind=cavern(index,d-17,1),axis=cavern(index,d-17);
 const offset=behind[0]-axis[0];
 const side=seed(index,932)<.5?-1:1;
 const drift=side*4*(1-2*ease((d+55)/36))*(1-2*ease((d-58)/36));
 const craneUp=max(windowAt(d,-66,-32,20,49),windowAt(d,60,87,124,155));
 const perch=add(behind,[drift*(1-.58*clamp(abs(offset)/10)),6.8+6.4*craneUp,0]);
 const fork=ease((44-abs(d-91))/22)*(guarding?0:1);
 perch[0]+=fork*(axis[0]-perch[0])*.85;
 // Look into the sinkhole from above, then duck under the lip.
 perch[1]+=18*windowAt(d,-265,-231,-211,-181);
 eye=mix(eye,perch,caveShot);
 focus=mix(focus,mix(neck,pearl,.34),caveShot);
}
const bank=reduced?0:.012*sin(progress*.029)+.025*fast*sin(progress*.033)+.088*tumbling;
const camUp=[bank,1,0];
// Filter angular motion independently of the path. Limit angular
// acceleration during sudden reversals without changing wall clearance.
const desired=norm(sub(focus,eye));
const rig=su.rig??={dir:desired,velocity:[0,0,0]};
for(let j=0;j<4;j++){
 const h=dtCam*.25;
 const change=sub(mul(sub(desired,rig.dir),115),mul(rig.velocity,21.5));
 rig.velocity=add(rig.velocity,mul(change,h*min(1,4.5/max(.001,len(change)))));
 rig.velocity=sub(rig.velocity,mul(rig.dir,dot(rig.dir,rig.velocity)));
 // A rapid exit below a bridge shouldn't snap the view up at the sky.
 const speed=len(rig.velocity);
 if(speed>1.35)rig.velocity=mul(rig.velocity,1.35/speed);
 rig.dir=norm(add(rig.dir,mul(rig.velocity,h)));
}
// Keep the actors framed as the lens clears each lip. The ordinary
// angular rate limit alone cannot follow the turn out of a narrow tube.
const lock=max(caveShot,beyond);
if(lock>0&&dtCam>0){
 rig.dir=norm(mix(rig.dir,desired,lock));
 rig.velocity=mul(rig.velocity,1-lock);
}
const view=norm(mix(rig.dir,desired,lock)),right=norm(cross(camUp,view)),vertical=cross(view,right);
// Reserve space before a sharp bend instead of zooming out at impact.
const preview=sub(route(23),eye);
const previewHeight=max(abs(dot(preview,vertical)),abs(dot(preview,right))*p.height/p.width);
const ahead=min(.78*portrait,(previewHeight+3)/max(1,dot(preview,view)));
// Hold the composition through individual beats, bites and feints.
const openLens=smooth((abs(station(progress+27).run)-9)/28);
const underpass=here.kind===1&&!figureId?max(windowAt(here.d,-109,-81,-49,-16),windowAt(here.d,12,50,77,108)):0;
const flyby=here.kind===2?windowAt(here.d,-106,-72,78,111):
 plan.route==='outside'?windowAt(here.d,-56,-28,33,58):0;
const deepDive=plan.route==='veil'?windowAt(here.d,-95,-63,55,83):0;
// Keep extra horizontal room for the crossing on tall displays.
const crossing=here.kind===0&&!figureId?windowAt(here.d,-66,-42,17,54)*smooth((p.height/p.width-.46)/.26):0;
const forkView=station(progress+39);
const splitApproach=forkView.kind===0&&!figure(forkView.index)?windowAt(forkView.d,-104,-81,-46,-21)*smooth((p.height/p.width-.55)/.21):0;
const bridgeExit=here.kind===1&&!figureId?windowAt(here.d,8,43,83,109):0;
// On a straight pursuit the pearl dives from the top of the loop
// first. Prepare the field of view while the bridge is still below.
const bridgeCrest=here.kind===1&&!figureId&&plan.route==='pursue'?windowAt(here.d,-51,-23,9,38):0;
const exitZ=siteZ(here.index)-z0;
const valleyDrop=plan.route==='fork'&&here.kind===0?
 smooth((path(exitZ)[1]-path(exitZ+44)[1]-2)/6)*windowAt(here.d,29,56,78,108):0;
let halfHeight=max(ahead*(1-act)*(1-beyond),Math.tan((63+10*max(openLens,1.38*underpass,1.79*bridgeExit,2.21*bridgeCrest,1.64*valleyDrop,deepDive,1.75*crossing,1.32*flyby,2.21*splitApproach)+showFigure*(figureId===1?-5:4)+8*fast+2*cover+4*chaseWeight-14*closeup-17*reaction)*PI/360)*portrait);
for(const point of [pearl,neck]){
 const v=sub(point,eye),depth=max(1,dot(v,view));
 const padding=point===neck?(4.8+1.35*blaze)*growth:3.6;
 const weight=point===neck?1:1-reaction;
 halfHeight=max(halfHeight,weight*(abs(dot(v,vertical))+padding)/depth,
  weight*(abs(dot(v,right))+padding)*p.height/(depth*p.width));
}
// A rate-limited, critically damped lens absorbs short projection
// spikes when the pearl darts towards the viewer.
const requested=2*Math.atan(min(halfHeight,.94*portrait));
const lensState=su.zoom??={angle:requested,velocity:0};
for(let k=0;k<4;k++){
 const h=dtCam*.25,rate=requested>lensState.angle?5.3:2.9;
 const accel=rate*rate*(requested-lensState.angle)-2*rate*lensState.velocity;
 lensState.velocity+=h*max(-1.05,min(1.05,accel));
 const limit=reduced?.17:.295;
 lensState.velocity=max(-limit,min(limit,lensState.velocity));
 lensState.angle+=h*lensState.velocity;
}
su.lens=Math.tan(lensState.angle*.5);
camera(eye,add(eye,view),camUp,lensState.angle*180/PI);
const quality=s.flight?.quality||1;
// Loose earth is left behind in world space, with two outward wakes.
if(skyRun&&!reduced&&flightTime>jump.level-.6&&flightTime<jump.end.time+.6){
 const O=path(siteZ(here.index)-z0);
 for(let j=0;j<88;j++){
  const age=(flightTime+seed(j,311))%1;
  const q=flightTime-age-jump.level;
  if(q<-.22||q>5)continue;
  const sample=jump.samples[min(jump.samples.length-1,Math.round((jump.level+q)*120))];
  const side=j%2?1:-1,r=seed(j,574),lift=1-smooth((q-1.5)/3.5);
  const A=add(O,[side*(1+age*(5+7*r)),-3.32+age*(5+4*r-5*age),sample.z+2*r]);
  const size=(.07+.22*r)*lift*(1-age);
  tri(A,add(A,[size,.4*size,0]),add(A,[0,size,1.8*size]),stone,.52,.23);
  if(j%3===0)glow(A,(.68+2*age)*lift,'#dbab78',.26*(1-age));
 }
}
// Small jade bottles mark the descending flank. The gold stopper
// and the foot share the bottle axis even when the camera rolls.
if(!reduced)for(let j=-1;j<=1;j++){
 const where=site(here.index+j),pass=passAt(where.z+where.width/2-z0);
 if(pass.kind!==2||abs(pass.center)>206)continue;
 for(let k=0;k<9;k++){
  if(ridge.index===pass.index&&(ridge.mask&(1<<k)))continue;
  const V=vialSite(pass.index,pass.center,k);
  if(!V)break;
  const base=add(V,[0,.12*cos(2.7*t+k),0]);
  const P=y=>add(base,[0,y,0]);
  ball(base,[.71,.83,.71],'#12efb6',.85,.97,undefined,11);
  ball(add(base,[.31,.27,.29]),[.22,.31,.2],'#ddfffd',1.21,.77,undefined,7);
  rod(P(.52),P(1.09),.37,.31,'#14c4bc',.52,.73,10);
  for(const y of [-.55,.76,1.03])rod(P(y),P(y+.14),y<0?.62:.42,y<0?.62:.42,gold,.68,.72,10);
  glow(V,2.9,'#27ffc8',.54+.25*sin(t*4+k));
 }
}
if(!reduced&&ridge.age<.83&&ridge.at){
 const u=ridge.age/.83,Q=sub(ridge.at,[0,0,z0]);
 for(let j=0;j<21;j++){
  const a=j*2.4,p=add(Q,[cos(a)*u*4,u*(6-4*u)+sin(a)*u*4,u*2]);
  glow(p,.77*(1-u),j%2?gold:[.21,1,.74],1.08);
 }
}
// Drifting blossoms, snow and embers live in world space. A flurry
// persists behind the subjects when the camera changes sides.
if(weather>0&&(local==='snow'||local==='blossom'||local==='forest'||local==='caldera')){
 const embers=local==='caldera',snow=local==='snow';
 const tint=embers?'#ff842f':snow?'#e2eeff':local==='forest'?'#ffb443':'#ffa9c4';
 for(let k=0;k<92;k++){
  const speed=reduced?.09:.24,v=(seed(k,9)+t*.11*speed)%1;
  const w=100*seed(k,1)-z0-50;
  const Q=add(path(w-100*floor((w+50)/100)),[84*seed(k,5)-42+3*cos(6*v+k), (embers?1:-1)*(v-.5)*46,0]);
  const size=weather*sin(v*PI)*(.09+.15*seed(k,4));
  const A=mul(right,size*cos(k+t*3)),B=mul(vertical,size*.56);
  quad(add(Q,A),add(Q,B),sub(Q,A),sub(Q,B),tint,.87,.13);
  if(embers||snow)glow(Q,3*size,tint,.38);
 }
}
// Advect the field in world space, wrapping only outside the lens.
// Rain crosses district boundaries without changing its direction.
if(storm>.09&&!reduced){
 const gust=5+3.5*sin(t*.74);
 for(let j=0;j<230*quality;j++){
  const cycle=seed(j,90)+t*.41,h=cycle-floor(cycle);
  const z=seed(j,91)*126-z0-5*t;
  const Q=[94*seed(j,92)-43+16*h,52-77*h,z-126*floor(z/126+.5)];
  const depth=dot(sub(Q,eye),view);
  if(depth<6)continue;
  const width=(1-thinAir)*storm*sin(PI*h)*(.012+.04*seed(j,93));
  const a=mul(right,width),b=add(Q,mul([gust,-32,-5],.025+.062*storm));
  tri(add(Q,a),sub(Q,a),b,'#c3e1fa',.74,.15);
 }
}
if(flashSky>.002&&thinAir<.42){
 const key=front.serial;
 let A=[-58,94,front.z-z0];
 for(let j=1;j<=22;j++){
  const B=[-62+12*seed(j,key),94-5*j,front.z-z0+17*(seed(j,key+17)-.5)];
  rod(A,B,.32*flashSky,.21*flashSky,'#e4f6ff',1.83,.32,4);
  glow(B,13,'#9ccfff',flashSky*.78);
  if(j%6===2){
   let C=A;
   for(let k=0;k<5;k++){
    const D=add(C,[4*seed(j,k)-2,-4,(j===8?-1:1)*(2+6*seed(key+j,k))]);
    rod(C,D,.16*flashSky,.057*flashSky,'#ccecff',1.48,.26,3);C=D;
   }
  }
  A=B;
 }
}
// The eye moves through a field of air. A lateral pan leaves lateral
// streaks, a retreat reverses them, and a stationary camera sees a breeze.
const worldEye=add(eye,[0,0,z0]);
const windField=su.windField??={eye:worldEye,vel:[0,0,0],specks:[],serial:1};
if(step>0){
 const speed=mul(sub(worldEye,windField.eye),1/step);
 windField.vel=mix(windField.vel,len(speed)<170?speed:[0,0,0],1-exp(-step*13));
 windField.eye=worldEye;
}
if(!reduced){
 const wind=[2.6*sin(.005*z0)+storm*4,-.5,-2.8-storm*5];
 const slipstream=sub(wind,windField.vel),flow=len(slipstream);
 const count=43+floor(28*fast);
 for(let j=0;j<count;j++){
  let v=windField.specks[j];
  if(!v||t-v.born>v.life||len(sub(v.p,worldEye))>33){
   const k=windField.serial++,depth=5+17*seed(k,781);
   const span=depth*su.lens;
   const spread=add(mul(right,(seed(k,780)*2-1)*span*p.width/p.height),mul(vertical,(seed(k,782)*2-1)*span));
   v=windField.specks[j]={p:add(worldEye,add(mul(view,depth),spread)),life:.41+.56*seed(k,784),born:t};
  }
  v.p=add(v.p,mul(wind,step));
  const ray=sub(v.p,worldEye),depth=dot(ray,view);
  if(depth<3)continue;
  const edge=Math.hypot(dot(ray,right)*p.height/p.width,dot(ray,vertical))/(depth*su.lens);
  const opacity=smooth((edge-.28)/.39)*sin(PI*(t-v.born)/v.life)**2*(1-.94*thinAir)*(1-.77*spent)*smooth(flow/17);
  if(opacity<.012)continue;
  const A=sub(v.p,[0,0,z0]),B=add(A,mul(slipstream,.036+.032*fast));
  const w=mul(norm(cross(ray,slipstream)),.027*opacity*su.lens);
  tri(add(A,w),sub(A,w),B,night?'#8bc5ed':'#fff7d5',.72);
 }
}
// Render after the head is posed, so the pearl meets the actual jaw.
function drawPearl(pearl){
const hidden=plan.route==='hide'?split*windowAt(here.run,-21,-12,-6,3):0;
const visible=(1-relish)*(1-beat(.57,.18,2.51,.17))*(1-.6*hidden);
// Keep the polished shell round at rest. Stretch it along the apparent
// direction of flight, leaving the inner light free to turn independently.
const radius=(1+.31*ignition-.06*spentAir+.15*highlight)*(.74+.19*shimmer+.08*sin(su.flight*2)*shimmer)*visible*(1-.35*swallow);
const face=norm(sub(eye,pearl)),across=norm(cross(camUp,mul(face,-1))),above=cross(across,face);
const world=add(pearl,[0,0,z0]);
const wake=su.wake??=[];
const velocity=wake.length?sub(world,wake[0].pos):[0,0,0];
if(step>0&&len(velocity)>.01)su.heading=norm(velocity);
const direction=su.heading||tangent;
const dx=dot(direction,across),dy=dot(direction,above);
const pull=motion*(.08+.36*shimmer)*sprint+.54*burst;
const axis=(basis,k)=>mul(add(basis,add(mul(across,pull*k*dx),mul(above,pull*k*dy))),radius);
if(visible>0)gem(pearl,axis(across,dx),mul(axis(above,dy),1-.34*spentAir),mul(face,radius),mix(jewel,[.48,.57,.77],spentAir),su.flight*.82);
if(ignition>0){
 for(let i=0;i<22;i++){
  const a=tau*i/22+clock*1.7,r=.7+5.2*(1-(t*1.73+seed(i,802))%1);
  glow(add(pearl,add(mul(across,r*cos(a)),mul(above,r*sin(a)))),.64,jewel,ignition*.74);
 }
 glow(pearl,8.5,jewel,2*ignition);
}
if(spentAir>0){
 // Two drooping arcs in the core, lit by the last pulse.
 for(const d of [-1,1])for(let j=-2;j<=2;j++){
  const q=add(pearl,add(mul(face,radius*1.04),add(mul(across,radius*(d*.41+j*.105)),mul(above,radius*(.018*j*j-.11)))));
  ball(q,mul([.059,.053,.056],spentAir),'#151541',.68,.32,undefined,5);
 }
}
glow(pearl,radius*(3.9+1.3*burst),jewel,(.68+.26*shimmer+.46*burst)*hunt.reserve*(1-.93*spentAir));
// A small diffraction star and gold dust flare at the change of direction.
if(radius>.01){
 const tip=add(pearl,mul(face,radius*.94));
 const glint=(.51+.32*shimmer+1.12*burst)*(1-.94*spentAir);
 glow(tip,radius*.73,'#fffde2',glint);
 for(let j=0;j<4;j++){
  const a=j*PI*.5+.29*sin(su.flight);
  const ray=add(mul(across,cos(a)),mul(above,sin(a)));
  const length=radius*(1.03+glint*(j%2?.79:1.34));
  for(let k=1;k<=8;k++){
   const f=k/9;
   glow(add(tip,mul(ray,length*f)),radius*(.32-.18*f),j%2?jewel:ivory,glint*(1-f));
  }
 }
}
// Mirages have no white core. Their wakes split away from the
// last true trajectory and fade with the decoy, not with the pearl.
if(echo>.01){
 for(const d of [-1,1]){
  const Q=decoy(d),r=radius*.78*echo;
  ball(Q,[r,r,r],jewel,.85,.64,undefined,8);
  glow(Q,r*3,jewel,.68);
  for(let k=0;k<25;k++){
   const u=k/25,A=add(mix(Q,pearl,u),mul(across,2*sin(PI*u)*d));
   glow(A,r*(1-.65*u),jewel,.24*echo*(1-u));
  }
 }
}
if(ward>.01){
 const v=(spellTime-1.18)/1.03;
 if(v>0&&v<1){
  const fade=ward*(1-smooth(v));
  const point=(a,r,z)=>add(shellCenter,add(mul(across,cos(a)*r),add(mul(above,sin(a)*r),mul(face,z))));
  for(let k=0;k<54;k++){
   const a=k*tau/54;
   const r=4.25+v*(3+10*seed(k,83));
   const Q=point(a,r,v*5*sin(k*8));
   const size=fade*(.14+.45*seed(k,72));
   tri(Q,add(Q,mul(above,size)),point(a+.07*fade,r+2*size,v*5*sin(k*8)),k%2?ivory:jewel,1.25);
   glow(Q,.86*fade,jewel,.68*fade);
  }
 }
}
// Sample the actual wake in world coordinates, so it keeps the curve
// after a feint. Resample by distance to avoid gaps on fast escapes.

if(visible<=0)wake.length=0;
else if(!wake.length||len(sub(world,wake[0].pos))>20){wake.length=0;wake.push({pos:world,time:t})}
else if(step>0)wake.unshift({pos:world,time:t});
const life=(1.04+.65*shimmer+.33*sprint)*(.45+.55*hunt.reserve);
while(wake.length>1&&wake[wake.length-1].time<t-life-.08)wake.pop();
const tint=mix(jewel,rgb(ivory),.28);
let arc=0,next=0;
for(let i=1;i<wake.length&&arc<36;i++){
 const start=wake[i-1],end=wake[i],length=len(sub(start.pos,end.pos));
 while(next<arc+length&&next<36){
  const u=(next-arc)/length;
  const age=(t-start.time+(start.time-end.time)*u)/life;
  const Q=sub(mix(start.pos,end.pos,u),[0,0,z0]);
  const clear=smooth((len(sub(Q,neck))-3.3)/3.4);
  const fade=(1-smooth(max(age,next/36)))*clear;
  glow(Q,radius*(.38+1.06*fade),jewel,.125*fade);
  glow(Q,.5*fade,tint,.24*fade);
  next+=.22;
 }
 arc+=length;
}
// Detached sparks keep the velocity and colour they had at emission.
const motes=su.motes??=[];
su.emit=(su.emit||0)+step*(32+36*shimmer+135*spit+138*burst)*visible;
while(su.emit>=1){
 su.emit--;
 const id=su.serial=(su.serial||0)+1,a=seed(id,4)*tau;
 const v=add(mul(across,cos(a)),mul(above,sin(a)));
 motes.push({pos:add(world,mul(v,.71)),velocity:mul(v,1.1+2*seed(id,8)+5*burst),born:t,
  life:1.15+seed(id,9)*1.25,color:id%3?jewel:ivory,r:.18+.32*seed(id,3)});
}
for(let k=motes.length-1;k>=0;k--){
 const m=motes[k],age=t-m.born;
 if(age>m.life){motes.splice(k,1);continue}
 const Q=add(m.pos,add(mul(m.velocity,age),[0,-age*age*.84,-z0]));
 const size=m.r*(1-age/m.life);
 glow(Q,size,m.color,1.7);
 if(k%3===0)glow(Q,2.6*size,m.color,.18);
}
}
// One palette and one envelope for every scale, from snout to tip.
// Keep the flanks saturated under a pale mane and a soft outer halo.
const flush=clamp(.81*su.drive+.19*su.thrust);
const warm=mood===0||mood===6;
const silk=mix(warm?[1,.78,.95]:[.69,1,1],[1,.94,.69],boost);
const deep=warm?[.59,.14,.58]:[.13,.28,.83];
const spiritScale=warm?[1,.36,.48]:mood===5||mood===2?[.46,.52,1]:[.07,.89,.93];
const usualScale=mix(rgb(baseScale),rgb(['#ff3815','#6ebaff','#10ffb5','#8548ff','#ed37aa','#21f0fe','#ff611c'][mood]),flush);
const living=mix(usualScale,spiritScale,spirit);
const scale=mix(mix(mul(living,1-.36*spent),gold,.68*boost),lemon,.53*sour+.25*flash);
const crest=mix(mix(mix(rgb(baseCrest),rgb(fire),.51*flush),deep,spirit),gold,.78*boost);
const radiance=mix(mix(mix(rgb(fire),silk,spirit),gold,boost),lemon,sour);
const underside=mix(rgb(belly),silk,.84*spirit);
const mane=mix(rgb(ivory),silk,spirit);
const light=clamp(.14*flush+.16*max(blaze,charge,dash)+.39*spirit+.20*repay+.24*sour+.18*inhale)*(1-.85*spent);
// A guard point at either end gives even the tip a centred tangent.
const pointCount=segments+26;
const points=[add(neck,mul(norm(sub(course(-.55),neck)),spacing)),neck];
let q0=points[1],carry=0;
for(let m=1;m<395&&points.length<pointCount;m++){
 const q=course(m*.51);let d=len(sub(q,q0));
 while(d+carry>spacing&&points.length<pointCount){
  q0=mix(q0,q,(spacing-carry)/d);points.push(q0);d=len(sub(q,q0));carry=0;
 }
 carry+=d;q0=q;
}
// Round the centreline in arc length rather than simulation time.
// Rebuild equal-length links, so filtering a U-turn cannot shorten him.
const curve=points.slice();
for(let i=2;i<points.length-7;i++){
 const a=points[i],b=points[Math.max(1,i-3)],c=points[i+3],d=points[Math.max(1,i-7)],f=points[i+7];
 curve[i]=[0,1,2].map(k=>.32*a[k]+.23*(b[k]+c[k])+.11*(d[k]+f[k]));
}
function steerToward(axis,goal,angle){
 const projection=max(-1,min(1,dot(axis,goal)));
 if(projection>=cos(angle))return goal;
 const normal=sub(goal,mul(axis,projection));
 if(len(normal)<1e-6)return axis;
 return add(mul(axis,cos(angle)),mul(norm(normal),sin(angle)));
}
const resetPose=!mem.impactPose||!su.frames||abs(progress-(su.lastQ??progress))>12;
let direction=norm(sub(curve[6],neck));
if(!resetPose)direction=steerToward(su.back,direction,step*3.6);
su.back=direction;
su.lastQ=progress;
points[0]=sub(neck,mul(direction,spacing));
// Bound both the change in bend along the spine and the rate of
// change from frame to frame. A correction reaches the tail gradually.
const links=su.links??=[],banks=su.banks??=[];
// Form a reference pose independently of the rate limiter. Otherwise
// a late segment becomes the next segment's target and an entire tail
// can wind up on the wrong side of a narrow opening.
let targetIndex=2;
const goals=[];
for(let i=2;i<=segments+2;i++){
 const joint=points[i-1];
 while(targetIndex<curve.length-4&&len(sub(curve[targetIndex],joint))<spacing*1.12)targetIndex++;
 const forward=norm(sub(curve[min(curve.length-1,targetIndex+3)],joint));
 if(i>2)direction=steerToward(direction,forward,.105+.028*smooth(i/24));
 goals[i]=direction;
 points[i]=add(joint,mul(direction,spacing));
 targetIndex=max(i,targetIndex);
}
const maxTurn=step*6;
for(let i=2;i<=segments+2;i++){
 const old=resetPose?null:links[i],next=goals[i];
 const aim=old?steerToward(old,next,maxTurn):next;
 const parent=links[i-1];
 const link=i===2?aim:steerToward(parent,aim,.14);
 links[i]=i>2&&old&&dot(old,link)<cos(maxTurn)-1e-7?steerToward(old,parent,maxTurn):link;
 points[i]=add(points[i-1],mul(links[i],spacing));
}
points.length=segments+3;
// Bank at the shoulder first. Each vertebra picks up the same turn
// at its own station, without feeding the roll back into transport.
function bankAt(z){
 const {d,kind,side,index}=obstacle(z);
 const envelope=.5+.5*cos(tau*d/pitch);
 const turn=kind%2?(seed(index,9)>.5?1:-1)*sin(.122*d):side*cos(.087*d);
 return motion*envelope*turn*(.83+.26*fury);
}
const spine=[];
const frames=su.frames??=[];
for(let i=1;i<points.length-1;i++){
 const O=points[i],F=norm(sub(points[i-1],points[i+1])),u=(i-1)/(points.length-3);
 const project=v=>norm(sub(v,mul(F,dot(v,F))));
 const prev=resetPose?null:frames[i-1];
 // Transport this bone's own vertical from last frame. A change of
 // reference axis at the head must not reverse 100 metres of spine.
 const prior=i>1?project(spine[i-2].transport):null;
 let Y=prev?project(prev):prior||project(abs(F[1])>.96?[0,0,-1]:up);
 if(len(Y)<.1)Y=project(abs(F[1])>.96?[0,0,-1]:up);
 const X=norm(cross(Y,F));
 const upright=smooth((1-abs(F[1]))/.52);
 let twist=Math.atan2(X[1],Y[1])*upright*(i===1?2.45:.65);
 if(prior)twist+=Math.atan2(dot(X,prior),dot(Y,prior))*19;
 const correction=step*max(-1.94,min(1.94,twist));
 Y=add(mul(Y,cos(correction)),mul(X,sin(correction)));
 frames[i-1]=Y;
 const desiredRoll=.43*spentAir*sin(.77*t-i*.018)+.32*tumbling+motion*(.63*spent-.46*falter+.18*shake*sin(14*age-i*.14))*exp(-i*.025)+.72*bankAt(O[2])+.21*Math.tanh(steer.v*.11)*exp(-i*.049)*(1-act)+.22*sin(clock*1.83-i*.095)*smooth(u*4);
 const roll=resetPose?desiredRoll:banks[i]+max(-step*1.84,min(step*1.84,(desiredRoll-banks[i])*(1-exp(-step*14))));
 banks[i]=roll;
 const lateralAxis=cross(Y,F);
 const U=add(mul(lateralAxis,cos(roll)),mul(Y,sin(roll))), V=cross(F,U);
 const chest=1+.21*blaze*exp(-i/10)+.12*charge+(.21*inhale-.1*spent+.1*falter)*exp(-((i-14)**2)/180)+.066*exp(-((i-11)**2)/95)*(breath+.75*bite);
 const r=growth*chest*(1.19+.18*fury+.14*sin(PI*u))*(.83+.29*sin(min(1,(i-1)/36)*PI*.65))*(1-.956*u**2.23)*(.986+.014*sin(i*.45-clock*2));
 const P=(x,y,z=0)=>add(O,add(mul(U,x*r),add(mul(V,y*r),mul(F,z*r))));
 spine.push({O,transport:Y,X:U,Y:V,F,P,r,axes:[U,V,F]});
}
// Emit from the pearl, shoulders and tail independently. Each sample
// stays on its original water plane, including while the camera orbits.
const foam=mem.foam??=[];
while(foam.length&&t-foam[0].born>1.38)foam.shift();
function skim(point,scale,source){
 const pool=passAt(point[2]);
 if(pool.kind!==4||abs(pool.d)>26)return;
 const h=lakeLevel(pool.center);
 const strength=scale*smooth((5.6-abs(point[1]-h))/2.6)*smooth((26-abs(pool.d))/7);
 if(strength<.035)return;
 const u=pool.d,index=pool.index;
 const A=path(pool.center+u-1),B=path(pool.center+u+1);
 const dx=B[0]-A[0]+stream(index,u+1)-stream(index,u-1);
 foam.push({at:[point[0],h+.076,point[2]+z0],born:t,strength,source,
  normal:norm([2,0,-dx]),key:floor(t*85)+source*977});
}
if(step>0&&t-(mem.lastFoam??-1)>=.031){
 mem.lastFoam=t;
 skim(pearl,.31*(1-swallow),0);
 skim(spine[4].O,1+.4*fast,1);
 skim(spine[43].O,.64,2);
 skim(spine[spine.length-8].O,.37,3);
 if(foam.length>144)foam.splice(0,foam.length-144);
}
if(foam.length){
 const previous=[];
 for(const sample of foam){
  const {born,normal,key,strength,source}=sample;
  const elapsed=t-born,spread=elapsed*(8-2*elapsed),fade=1-smooth(elapsed/1.38);
  const origin=sub(sample.at,[0,0,z0]);
  for(const sign of [-1,1]){
   const id=source*2+(sign>0?1:0);
   const crest=add(origin,mul(normal,sign*strength*(.97+1.31*spread+.35*sin(key))));
   const outer=add(crest,mul(normal,sign*strength*fade*(.92+1.33*seed(key,4))));
   outer[1]+=(.27+.34*seed(key,36))*strength*fade;
   const last=previous[id];
   if(last&&len(sub(crest,last.crest))<5&&elapsed<1.36){
    quad(last.crest,crest,outer,last.outer,source?'#a1e9f7':'#ecfffa',.31+.77*fade,.74);
    if(seed(key,sign)>.38)glow(crest,.9*strength,iris,.28*fade);
   }
   previous[id]={crest,outer};
   if(reduced||elapsed>.92)continue;
   const n=source===1?10:4;
   for(let j=0;j<n*quality;j++){
    const k=key*5+j,launch=(7+12*seed(k,15))*sqrt(strength);
    const y=elapsed*(launch-21*elapsed);
    if(y<=0)continue;
    const travel=sign*(.6+elapsed*(2+seed(k,53)*9))*strength;
    const Q=add(add(origin,mul(normal,travel)),[0,y,-elapsed*4*seed(k,36)]);
    const size=(.094+.18*seed(k,43))*fade*sqrt(strength);
    const w=mul(right,size),tip=add(Q,[0,size*(launch-42*elapsed)*.49,-size]);
    tri(add(Q,w),sub(Q,w),tip,'#d5faff',1.24,.73);
    if(j%4===0)glow(Q,4.5*size,'#7deaff',.89*fade);
   }
  }
 }
}
// Koi break the surface just ahead of the pressure wave. Times are
// captured once so a reversal, pause or tempo shift can't restart a leap.
function carp(fish,elapsed){
 const {at,size,side,span,life,colour,key}=fish;
 const origin=sub(at,[0,0,z0]);
 const F=norm([.86*side,0,1]),X=cross(up,F);
 const h=10.9*life*life;
 const white='#fff3d2',fin='#ffb647';
 const arc=u=>{
  const v=(elapsed-u*.216*size)/life;
  return add(origin,add(mul(F,span*v),[side*u*u*.37*size*sin(12*v-5*u),h*v*(1-v),0]));
 };
 if(elapsed>=0&&elapsed<life+.31*size){
  let previous;
  for(let j=0;j<=8;j++){
   const u=j/8,A=arc(u),T=norm(sub(arc(u-.01),arc(u+.01))),Y=norm(cross(T,X));
   const r=size*(.035+.24*sqrt(max(0,1-(2*u-1)**2))*(1.25-.67*u));
   const rib=[];
   for(let k=0;k<8;k++){
    const a=k*PI/4;
    rib.push(add(A,add(mul(X,r*cos(a)),mul(Y,r*1.27*sin(a)))));
   }
   if(j)for(let k=0;k<8;k++){
    const m=(k+1)%8,patch=sin(j*1.62+k*.9+key);
    quad(previous[k],rib[k],rib[m],previous[m],j>2&&patch>.12?white:colour,.57,.59);
   }
   if(j===1){
    for(const d of [-1,1]){
     const eye=add(A,mul(X,r*d));
     ball(eye,mul([.044,.044,.044],size),rock,.18,.4,undefined,4);
    }
   }
   if(j===3)for(const d of [-1,1]){
    const root=add(A,mul(X,d*r));
    const tip=add(add(root,mul(X,.42*size*d)),mul(T,-.45*size));
    tri(root,tip,add(arc(.59),mul(X,d*r)),fin,.87,.46);
   }
   if(j===7){
    const root=arc(.91),end=arc(1.14);
    for(const d of [-1,1])tri(root,add(arc(1.38),mul(Y,.44*d*size)),end,colour,.95,.47);
   }
   previous=rib;
  }
  const spot=arc(.24);
  if(spot[1]>origin[1])glow(spot,1.72*size,fin,.48);
 }
 // Separate impact rings at take-off and re-entry, fixed in the pool.
 for(const event of [0,1]){
  const a=elapsed-event*life;
  if(a<0||a>.97)continue;
  const Q=add(origin,mul(F,span*event));
  const fade=1-smooth(a/.97),r=.32+3.7*a;
  const edge=(k,w)=>add(Q,[cos(k*tau/23)*(r+w),.095,sin(k*tau/23)*(r+w)]);
  for(let k=0;k<23;k++){
   const w=.19*fade*(1+.6*sin(k*7));
   quad(edge(k,0),edge(k,w),edge(k+1,w),edge(k+1,0),'#b0ecff',.68+.3*fade,.4);
  }
  if(a<.56)for(let j=0;j<14*quality;j++){
   const v=seed(key,j),y=a*(6+7*v-23*a);
   if(y<0)continue;
   const B=add(Q,[4*a*cos(j*2.4),y,4*a*sin(j*2.4)]);
   const w=mul(right,.11*fade);
   tri(add(B,w),sub(B,w),add(B,[0,.27*fade,.1]),white,1.13,.47);
  }
 }
}
const waterway=passAt(0);
if(waterway.kind===4&&waterType(waterway.index)===0&&volcanic(waterway.center+z0)<.25&&abs(waterway.d)<57){
 const {index,center}=waterway;
 if(mem.shoal?.index!==index)mem.shoal={index,fish:[],next:0};
 const shoal=mem.shoal;
 const reach=max(neck[2],pearl[2])-center;
 const count=4+floor(3*seed(index,834));
 // A dash can cross multiple launch points in one frame. Stagger
 // the fish, and let skipped cues pass while motion is reduced.
 if(reduced){
  shoal.fish.length=0;
  while(shoal.next<count&&reach>-20+shoal.next*6.2)shoal.next++;
 }
 if(!reduced&&step>0&&shoal.next<count&&reach>-20+shoal.next*6.2&&t>=(shoal.ready??0)){
  shoal.ready=t+.17;
  const n=shoal.next++,key=index*47+n;
  const d=-14+n*5.4,side=n%3===1?-1:1;
  const at=[path(center)[0]+side*(14.3+4.2*seed(key,302)),lakeLevel(center),center+z0+d];
  const life=1.12+.38*seed(key,145)+.17*music.energy;
  shoal.fish.push({at,side,key,born:t,life,span:7+2*seed(key,8),size:1.32+.76*seed(key,78),
   colour:n%3===2?'#ffa632':n%3===1?'#70e4fb':'#ff5026'});
 }
 for(const fish of shoal.fish)carp(fish,t-fish.born);
 if(!reduced){
  const plunge=[path(center)[0]-17,lakeLevel(center),center-10];
  for(let j=0;j<32*quality;j++){
   const u=(t*.91+seed(j,453))%1,a=j*2.4;
   const Q=add(plunge,[5*u*cos(a),u*(1-u)*(7+13*seed(j,457)),4*u*sin(a)]);
   glow(Q,2.27*sin(PI*u),'#b6faff',.25);
  }
 }
}else if(mem.shoal&&step>0)delete mem.shoal;

// Red-crowned cranes follow the valley, then peel away from the
// oncoming dragon. The wrist lags the shoulder on the upstroke.
function crane(O,F,size,phase,bank){
 const side=norm(cross(up,F)),top=cross(F,side);
 const X=add(mul(side,cos(bank)),mul(top,sin(bank))),Y=cross(F,X);
 const P=(x,y,z)=>add(O,add(mul(X,size*x),add(mul(Y,size*y),mul(F,size*z))));
 const milk='#fff6da',ink='#17213d';
 ball(O,mul([.21,.22,.64],size),milk,.58,.28,[X,Y,F],6);
 rod(P(0,.04,.34),P(0,.21,1.07),.12*size,.061*size,milk,.47,.24,5);
 ball(P(0,.21,1.11),mul([.11,.105,.18],size),ink,.31,.29,[X,Y,F],5);
 rod(P(0,.268,1.08),P(0,.26,1.23),.082*size,.06*size,'#ff472d',.85,.31,5);
 rod(P(0,.2,1.18),P(0,.18,1.57),.057*size,0,'#ffb347',.64,.28,4);
 for(const d of [-1,1]){
  rod(P(.08*d,-.06,-.36),P(.125*d,-.19,-1.15),.037*size,.015*size,ink,.44,.18,3);
  const a=.13+.71*sin(phase),b=.1+.93*sin(phase-.79);
  const shoulder=P(.12*d,.04,.32),hip=P(.1*d,.04,-.53);
  const wrist=P(d*(.13+cos(a)),sin(a),.28+.12*cos(phase));
  const elbow=add(wrist,mul(F,-.74*size));
  const tip=add(wrist,add(mul(X,d*1.19*cos(b)*size),add(mul(Y,1.19*sin(b)*size),mul(F,-.45*size))));
  quad(shoulder,wrist,elbow,hip,milk,.74,.24);
  tri(hip,elbow,P(.27*d,0,-.83),ink,.24,.21);
  const joint=mix(wrist,tip,.48);
  tri(wrist,joint,elbow,milk,.75,.24);
  for(let k=0;k<5;k++){
   const u=k/5,A=mix(elbow,joint,u),B=mix(elbow,joint,u+.22);
   const end=add(mix(elbow,tip,.42+.58*u),mul(F,-size*(.49-.24*u)));
   tri(A,B,end,ink,.37,.28);
  }
  const wristBack=add(joint,mul(F,-.32*size));
  tri(elbow,joint,wristBack,ink,.35,.29);
  quad(joint,tip,add(tip,mul(F,-.27*size)),wristBack,ink,.47,.29);
 }
}
function migration(index,center,at){
 const habitat=i=>['blossom','lake','forest','falls','jade'].includes(region(i));
 if(!habitat(index===-1?0:index)||!habitat(index+1))return;
 const first=index===-1;
 const lift=first?windowAt(at,-42,-23,18,42):windowAt(at,-61,-39,31,60);
 if(lift<=0)return;
 const flock=7+floor(seed(index,753)*4);
 const origin=path(center);
 if(first)origin[1]-=9;
 for(let i=0;i<flock;i++){
  const key=index*37+i,d=i%2===0?1:-1;
  const open=smooth((at+21-2*i)/38);
  const B=add(origin,[d*(17+i*1.44+open*21),15+.42*i+open*(12+11*seed(key,96)),
   at*.52-i*2.71+6+seed(key,87)*4]);
  const F=norm([d*.64*sin(PI*open),.64*sin(PI*open),1]);
  const fade=smooth((dot(sub(B,eye),view)-13)/12);
  if(!fade)continue;
  const scale=fade*lift*smooth((len(sub(B,neck))-13)/10)*(.53+.32*seed(key,99));
  crane(B,F,scale,t*(5.2+.81*seed(key,40))+i*1.87,d*(.1+.61*sin(PI*open)));
 }
}
if(!reduced&&(waterway.kind===2||waterway.kind===4)){
 migration(waterway.index,waterway.center,waterway.d);
}
if(!reduced&&here.index===0)migration(-1,-22-z0,progress-37);

// Flakes caught in the updraft keep their launch momentum, crest,
// then fall away while the dragon continues through the cloud deck.
if(figureId===1&&!reduced){
 if(step>0&&flightTime>-.6&&flightTime<1.5&&plan.lift==null)plan.lift=t;
 if(plan.lift!=null&&t-plan.lift<3.7){
  const base=path(siteZ(here.index)-z0);
  for(let j=0;j<99*quality;j++){
   const dt=t-plan.lift-.75*seed(j,30);
   if(dt<0||dt>2.93)continue;
   const v=dt/2.93,a=2.4*j+dt*(1-v)*3,r=3+4*seed(j,31)+3*dt;
   const h=dt*(22+16*seed(j,76)-14*dt);
   const Q=add(base,[r*cos(a),h-6,r*sin(a)-6]);
   const w=.64*(.4+seed(j,43))*sin(PI*v)**.53;
   const X=mul([cos(a),sin(5*dt+j),sin(a)],w),Y=mul(right,.54*w);
   const C=add(Q,[0,w*(2-4*v),0]);
   tri(sub(Q,X),add(Q,Y),C,j%3?ivory:foliage,.52,.27);
   tri(sub(Q,X),sub(Q,Y),C,j%3?stone:ivory,.35,.27);
   if(j%3===0)glow(Q,w*4,fire,.68*sin(v*PI));
  }
 }
}
let muzzle;
const sides=18;
let ring;
for(let i=0;i<spine.length;i++){
 const {O,P,r,F}=spine[i],v=i/(spine.length-1);
 const R=Array.from({length:sides},(_,k)=>{
  const A=P(cos(k*tau/sides),sin(k*tau/sides)*.99);
  return shade(A,sub(A,O));
 });
 if(ring){
  for(let j=0;j<sides;j++){
   const k=(j+1)%sides,under=j>=10&&j<=16,spotted=j===0||j===8;
   softQuad(ring[j],ring[k],R[k],R[j],under?underside:spotted?crest:scale,.14+.53*light,.61);
   if(!under&&v<.92){
    const a=(j+.5)*tau/sides,A=P(1.09*cos(a),1.09*sin(a),-.125/r);
    tri(ring[j],ring[k],A,scale,.16+.64*light,.68);
    tri(ring[j],A,R[j],j%3===0?mane:scale,.18+.82*light,.69);
    tri(A,ring[k],R[k],j%3===1?crest:scale,.14+.48*light,.57);
    if(spotted)tri(R[j],R[k],A,radiance,.45+.77*light);
   }
  }
 }
 ring=R;
 if(i%2===0){
  // Let the depth-tested surface mask the middle of the halo. Thin
  // the haze when looking along the spine to avoid a white hot spot.
  const broadside=1-dot(F,view)**2;
  glow(O,r*3.6,radiance,light*(.035+.19*broadside)*min(1,r));
  const curl=.2*sin(i*.32+clock*3);
  const peak=P(curl,1.86+.36*fury+.46*spirit+.18*sin(i*.32-T*4)+.12*hi,-1-.72*spirit);
  for(const d of [-1,1]){
   const a=P(.29*d,.81,.37),b=P(.22*d,1.26,-.1),c=P(0,.86,-1.11);
   tri(a,b,c,crest,.18+.3*light,.36);tri(b,c,peak,crest,.25+.66*light,.45);
   tri(a,b,P(0,1.25,-.1),radiance,.45+.78*light);
  }
  rod(P(0,1.13,.05),peak,.095*r,.008,mane,.48+.85*light,.21,4);
 }
}
// Find a support in world space, then pin a front talon through the
// turn. Once the wrist approaches full extension, let go and spring out.
const shoulderJoint=spine[10];
const anchorFor=(kind,O,fracture)=>add(O,[
 [11.15-3.8*fracture,-4.78,10.15-3.26*fracture],[6,1.2,-2],
 [-7.98+2*fracture,.86+fracture,7.98-2*fracture],[fracture?2:0,-.7,-2],[5,0,4]
][kind]);
if(!reduced&&!figure(here.index)&&act<.01&&step>0&&grip?.index!==here.index&&braceAge>2){
 const broken=mem.damage?.get(here.index)?.force||0;
 const point=anchorFor(here.kind,path(siteZ(here.index)-z0),broken);
 const delta=sub(point,shoulderJoint.O);
 if(!(broken&&here.kind===4)&&len(delta)<6.5&&dot(delta,shoulderJoint.F)>-.2){
  hunt.grip={at:add(point,[0,0,z0]),index:here.index,side:dot(delta,shoulderJoint.X)>0?1:-1,
   born:t,weight:0,kind:here.kind,stroke:shoulderJoint.F};
 }
}
const hold=hunt.grip;
if(hold&&t-hold.born<3){
 const point=sub(hold.at,[0,0,z0]),elapsed=t-hold.born;
 const distance=len(sub(point,shoulderJoint.O));
 if(hold.released==null&&(distance>6.6||elapsed>.53||act>.01||reduced))hold.released=t;
 const release=hold.released==null?1:1-smooth((t-hold.released)/.16);
 hold.weight=smooth(elapsed/.13)*release*smooth((8.5-distance)/2);
 if(hold.weight>.15)hold.dug=true;
 if(hold.dug&&elapsed<2.9){
  for(let k=-1;k<=1;k++){
   const Q=add(point,[0,k*.24,0]),A=add(Q,mul(hold.stroke,-1.75*smooth(elapsed/.27)));
   rod(A,Q,.056,.025,ivory,.19+.92*hold.weight,.4,3);
   if(hold.weight>0)glow(Q,.94,fire,hold.weight);
  }
  for(let k=0;k<14;k++){
   const v=elapsed-seed(k,58)*.29;if(v<0||v>.53)continue;
   const Q=add(point,[3*v*sin(k*7),v*(9*seed(k,3)-14*v),v*5*cos(k)]);
   const R=add(Q,mul(hold.stroke,-.82));
   rod(Q,R,.035*(1-v),.001,ivory,1.43,.44,3);
   glow(Q,.37,fire,1-v);
  }
 }
}
// The dragon lights the vapour as its shoulders part it. The denser
// layer at a crossing lets the pearl vanish for the duration of a feint.
const bankHeight=-24+10*veil+10*sin(progress*.014)+6*cos(progress*.021)+
 (-20*climate('lake')+18*climate('storm')+15*climate('isles'))+10*storm;
const shellCenter=add(neck,mul(tangent,1.75));
const shellRadius=cover*6.62;
const stress=windowAt(spellTime,.51,.88,1.12,1.45);
const source=norm(add(mul(tangent,1.28),add(mul(flank,magic.decoy||1),mul(up,.69))));
const rimX=dot(right,source),rimY=dot(vertical,source);
if(ward>0&&spellTime<1.36){
 // The dragon gets between an incoming ember and the pearl. Contact
 // is followed by a gift of light from the pearl.
 const u=smooth(spellTime/.93),impact=add(shellCenter,mul(source,shellRadius*.94));
 const bolt=add(impact,mul(source,28*(1-u)));
 const flash=smooth((1.35-spellTime)/.41);
 for(let k=0;k<21;k++){
  const w=k/21,Q=add(bolt,mul(source,11*w));
  glow(Q,(1-w)*1.24,'#ff471e',flash*(1-w)*.69);
  glow(Q,(1-w)*.49,ivory,flash);
 }
 glow(impact,4.4,'#ff9049',stress*.66);
}
if(repay>0){
 for(let k=0;k<41;k++){
  const v=(spellTime*1.83+k/41)%1;
  const Q=add(mix(pearl,spine[4].O,v),mul(up,1.42*sin(PI*v)));
  glow(Q,.72,jewel,repay*(.12+.46*pow(v,6)));
 }
}
if(shellRadius>.05){
 const pulse=add(shellCenter,mul(source,shellRadius*.91));
 glow(pulse,2.2+stress*2,ivory,stress*.84);
}
atmosphere([
 (.88+.36*sin(.008*progress)+.52*storm+.91*veil)*(1-.999*underground),bankHeight,z0,reduced?0:t*1.08,
 ...neck,.18+.56*blaze+.33*boost,...pearl,(1-swallow)*hunt.reserve,
 ...radiance,storm,...jewel,reduced?0:t,
 shellRadius,spellTime,stress,cover,
 ...spine[42].O,quality<.75?5:9,
 ...shellCenter,Math.atan2(rimY,rimX),
 ...piers.flatMap(d=>[...cavern(bore.index,d),underground]),
 ...[0,4,8,12,16,20].flatMap(i=>[...spine[i].O,spine[i].r]),
 1,tumbling,0,highlight,
 ...[-62,62].flatMap(d=>[...cavern(bore.index,d),0])
]);
// Paired jointed limbs folding back in the slipstream.
for(const joint of [10,Math.round(segments*.51)])for(const sign of [-1,1]){
 const {P,r,axes}=spine[joint];
 const reach=motion*(1-helpless)*(.19*fury+.94*pow(.5+.5*cos(phaseAngle+(joint===10?.23:-.57)+sign*.14),10));
 const fold=-.9*spent+.38*sin(clock*1.65+joint*.23+sign)+su.y*.52+(joint===10?-1.43:.56)*reach;
 const spread=1.94-.62*spent+.51*impact+.46*reach+.31*fury;
 const extension=joint===10?1.36*reach:0;
 const shoulder=P(sign*.68,-.07,0);
 const pin=joint===10&&sign===hold?.side?hold.weight:0;
 const solid=pin?sub(hold.at,[0,0,z0]):shoulder;
 const aim=norm(sub(solid,shoulder));
 let elbow=P(sign*(1.65+.4*reach),-.72,-1.04-fold+.52*extension),paw=P(sign*spread,-1.76+.43*fold,-.37-fold*1.6+extension);
 if(pin){
  const end=sub(solid,mul(aim,.86)),span=sub(end,shoulder);
  const bend=norm(cross(aim,axes[1]));
  const hinge=add(mix(shoulder,end,.52),mul(bend,sign*sqrt(max(.15,(2.02*r)**2-.25*dot(span,span)))));
  elbow=mix(elbow,hinge,pin);paw=mix(paw,end,pin);
 }
 rod(shoulder,elbow,.51*r,.355*r,scale,.14,.6,8);ball(elbow,[.385*r,.38*r,.38*r],scale,.15,.51,axes,7);
 rod(elbow,paw,.354*r,.206*r,scale,.14,.5,8);ball(paw,[.36*r,.22*r,.47*r],crest,.14,.32,axes,7);
 for(let k=-1;k<=1;k++){
  const digit=A=>pin?mix(A,add(solid,[0,k*.24,0]),pin):A;
  let claw=P(sign*(spread+k*(.31+.13*reach)),-1.92+.43*fold,.19-fold*1.6+extension);
  if(pin)claw=mix(claw,add(paw,mul(aim,.36)),pin);
  rod(paw,claw,.153*r,.116*r,scale,.17,.4);
  let talon=P(sign*(spread+k*(.4+.21*reach)),-2.13+.4*fold,.49-fold*1.6+extension+.23*fury);
  if(pin)talon=mix(talon,sub(add(solid,[0,k*.24,0]),mul(aim,.24)),pin);
  rod(claw,talon,.16*r,.105*r,ivory,.39+.4*fury,.55);
  rod(talon,digit(P(sign*(spread-.1+k*(.4+.21*reach)),-2.48-.22*fury+.4*fold,.46-fold*1.6+extension)),.11*r,.006,ivory,.51+.48*fury,.64);
 }
}
// Track the target with the muzzle and close the jaw as it darts away.
{
 const head=spine[0],O=head.O;
 // While the target is screened by a peak, search along the old line.
 const lost=chaseWeight*(1-encounter)*smooth((separation-14)/11);
 const mistake=add(mul(head.X,.5*sin(4*clock)*lost),mul(head.Y,.23*cos(3*clock)*lost));
 const baitPoint=echo>0?mix(pearl,decoy(magic.decoy||1),deception):pearl;
 const guardLook=mix(head.F,source,.82*intercept);
 const target=norm(mix(add(mix(norm(sub(baitPoint,O)),head.F,lost*.94),mistake),guardLook,guard*(1-act)));
 // Turn the grimace slightly towards the lens, then face the launch.
 const glance=norm(sub(eye,O));
 // Eyes stay locked on the pearl. The muzzle follows with a delay.
 const miss=play*(cut(-.34,.13)-cut(.51,.56));
 su.gaze=su.gaze?norm(mix(su.gaze,target,1-exp(-step*5.7))):target;
 const tracking=mix(target,su.gaze,miss);
 const attention=add(mix(head.F,tracking,(.47+.5*bite-.42*miss)*(1-closeup)*(1-helpless)),mul(glance,.51*sour+.21*spent));
 const rattling=motion*shake*sin((age-2.83)*22);
 const jerk=side*.17*overshoot+.11*shiver*sin(34*age)+.47*rattling;
 const droop=motion*(-.58*spentAir+.21*spentAir*sin(6*t)+.44*impact-.71*spent+.39*falter+.35*inhale+.22*rally);
 const nod=-.14*overshoot+motion*(.045*breath-.13*bite+.11*snap)+.16*recoil+.12*intercept*stress;
 // Only the pupils track behind the cheek. Dampen the aim locally
 // so banking cannot fold the skull backwards across a shoulder.
 const demand=add(attention,add(mul(head.Y,droop+nod*(1-act)+.19*sour-.16*spit+.12*shiver*cos(29*age)+.23*relish),mul(head.X,jerk)));
 const localAim=steerToward([0,0,1],norm([dot(demand,head.X),dot(demand,head.Y),max(.36,dot(demand,head.F))]),.53);
 const pose=resetPose||!su.snout?localAim:steerToward(su.snout,norm(mix(su.snout,localAim,1-exp(-step*(9+8*shake)))),step*(2.5+1.4*shake));
 su.snout=pose;
 const F=norm(add(mul(head.F,pose[2]),add(mul(head.X,pose[0]),mul(head.Y,pose[1]))));
 const desiredTilt=motion*(.38*spent-.26*falter)+.34*rattling+.19*shiver*cos(33*age)+motion*(.11*sin(clock*1.83)+.22*recoil*sin(clock*7));
 const tilt=resetPose?desiredTilt:su.tilt+max(-step*2.25,min(step*2.25,desiredTilt-su.tilt));
 su.tilt=tilt;
 const X=norm(cross(add(mix(up,head.Y,.92),mul(head.X,tilt)),F)),Y=cross(F,X),axes=[X,Y,F];
 const size=headSize;
 const P=(x,y,z)=>add(O,mul(add(mul(X,x),add(mul(Y,y),mul(F,z))),size));
 function orb(x,y,z,w,h,d,c,e=.11,l=.42,n=11){ball(P(x,y,z),mul([w,h,d],size),c,e,l,axes,n)}
 function twig(a,b,r,r2,c,e=.18){rod(P(...a),P(...b),r*size,r2*size,c,e,.57,7)}
 muzzle={O:P(0,0,2.34),F,r:.96*size};
 if(blaze+spirit>.01){
  glow(P(0,.36,.15),4.7*size,radiance,.41*blaze+.18*spirit);
  for(const d of [-1,1])glow(P(1.31*d,.71,.36),1.86*size,ivory,.67*blaze);
 }
 let prevRing;
 for(const [z,w,h,y] of [[-1.23,.87,.77,.01],[-.48,1.32,1.25,.17],[.36,1.42,1.18,.16],[1.1,1.19,.92,.04],[1.67,.8,.54,-.06],[2.33,.86,.45,.02],[2.73,.98,.58,.1],[3.02,.68,.37,.07],[3.11,.13,.09,.03]]){
  const R=Array.from({length:16},(_,k)=>{
   const u=cos(k*PI/8),v=sin(k*PI/8);
   return shade(P(w*u,y+h*v,z),add(add(mul(X,u/w),mul(Y,v/h)),mul(F,z>2.72?1.3:z<0?-.41:.13)));
  });
  if(prevRing)for(let k=0;k<16;k++)softQuad(prevRing[k],prevRing[(k+1)%16],R[(k+1)%16],R[k],k>=9&&k<=14?underside:scale,.15+.31*blaze+.48*light,.62);
  prevRing=R;
 }
 // Hinge the lower jaw at the cheek. The tongue and lower fangs
 // stay attached through the bite and the short exhale afterwards.
 // Draw light into the throat before the forward burst.
 glow(P(0,-.38,.72),3.4*charge,radiance,.92*charge);
 for(const side of [-1,1]){
  glow(P(side*1.12,.13,1.26),1.8*charge,iris,charge);
  for(let k=0;k<9;k++){
   const v=(t*2+seed(k,9))%1;
   const Q=P(side*(1+2.4*(1-v)),sin(k*4+t)*2*(1-v),-5+6*v);
   glow(Q,.51*charge,ivory,1.4*sin(v*PI)*charge);
  }
 }
 const catchOpen=beat(.12,.26,.82,.19)*(1-relish);
 // The first school attracts him. On later visits the fish have
 // learned to stay below the surface unless he approaches quietly.
 const fishing=lakePass.kind===4&&waterType(lakePass.index)===0&&
  (lakePass.index===1||seed(lakePass.index,441)>.34)&&!reduced&&!guarding&&act<.05;
 const biteFish=fishing?windowAt(lakePass.d,-15,-6,1,5):0;
 const jaw=.72*biteFish+.37*spentAir+act*(.025+.83*catchOpen+.88*spit+.04*shiver+.21*spent+.17*falter+.25*inhale+.41*rally)+(1-act)*(.045+.13*fury+.07*bass+.035*breath+(.54+.12*fury)*bite*(1-snap)+.1*recoil);
 if(fishing&&lakePass.d>-19&&lakePass.d<8){
  const u=smooth((lakePass.d+19)/22),fade=1-smooth((lakePass.d-1.2)/3.6);
  const start=add(path(lakePass.center),[7,-9.15,6]);
  const destination=P(0,-1.19,2.16),fish=add(mix(start,destination,u),[0,4.6*sin(PI*u),0]);
  const fin=mul(X,.69*fade);
  if(fade>.01){
   ball(fish,mul([.55,.67,1.42],fade),'#ff822d',.72,.61,axes,11);
   const rear=add(fish,mul(F,fade*1.28));
   for(const d of [-1,1]){
    tri(rear,add(rear,mul(F,1.12*fade)),add(rear,mul(Y,d*.76*fade)),gold,.91);
    ball(add(fish,mul(X,.41*fade*d)),mul([.14,.14,.14],fade),rock,.48,.32,axes,6);
    tri(fish,add(fish,mul(fin,d*1.49)),add(fish,mul(F,fade*.65)),ivory,.8);
   }
   glow(fish,2.41*fade,'#ff9e31',.56);
  }
  if(lakePass.d>3)glow(P(0,-.63,1.78),2.7,'#ffb147',sin(PI*(lakePass.d-3)/5));
 }
 const lower=add(mul(F,cos(jaw)),mul(Y,-sin(jaw)));
 const jawAxes=[X,cross(lower,X),lower];
 const chin=(x,y,z)=>add(P(x,-.62,.42),mul(add(mul(lower,z),mul(jawAxes[1],y)),size));
 ball(chin(0,-.06,1.2),mul([.89,.25,1.4],size),underside,.16+.44*light,.42,jawAxes,12);
 ball(chin(0,.06,1.24),mul([.8,.21,1.29],size),'#47132a',.12,.42,jawAxes,12);
 ball(chin(0,.21,1.18),mul([.54,.1,.94],size),'#d94054',.19,.45,jawAxes,9);
 orb(0,-.68,.57,1.1,.5,.96,crest);
 orb(0,.013,2.84,.77,.37,.38,crest);
 const lip=beat(.28,.34,2.78,.36);
 drawPearl(mix(pearl,P(0,-.97,3.18-1.56*swallow),lip));
 if(age<2.95){
  const heat=.84*flash+.51*sour+.74*spit;
  glow(P(0,-.78,2.63),3.5,lemon,heat);
  for(const d of [-1,1]){
   const start=P(d*.62,-.54,1.82);
   const end=P(d*(1+3.6*flash),-.51,.96);
   if(flash>.01)rod(start,end,.15*flash,.01,lemon,1.65,0,5);
   glow(start,2.2,lemon,heat);
   glow(P(1.23*d,.12,1.12),1.16,lemon,.59*sour);
  }
 }
 // Loose channels of light pull back into the throat on the inhale.
 if(inhale>0||rally>0){
  for(let k=0;k<32;k++){
   const v=(age*1.49+seed(k,32))%1,a=tau*seed(k,88);
   const r=(1-v)*4+.55;
   const point=P(cos(a)*r,sin(a)*r-.65,2.3+(1-v)*3.1);
   glow(point,.38*sin(PI*v),gold,1.29*inhale);
  }
  glow(P(0,-.69,2.42),2.8,gold,.48*inhale+.97*rally);
 }
 const blink=(1-smooth(strike*3))*pow(.5+.5*cos(clock*1.51+.66*sin(clock*.85)+1.3),185);
 if(relish>.01)for(const d of [-1,1]){
  glow(P(d*1.1,-.26,1.54),1.62,'#ffa250',.46*relish);
  for(let k=0;k<3;k++)glow(P(d*(1.41+.26*k),.52+.51*k+.47*relish,1.18),.39,gold,relish*(.38+.31*cos(k+6*t)));
 }
 const squint=.23+.18*acid*sin(37*age)**2;
 const open=max(.055,(1-.75*spentAir)*(1-.94*relish)*(1-.97*spent)*(1-sour)*(1-.28*fury-.24*bite-.9*max(blink,snap)*(1-act))+sour*squint+.34*flash+.22*falter+.32*rally);
 const gazeX=dot(target,X)*(1-helpless),gazeY=dot(target,Y)*(1-helpless);
 for(const d of [-1,1]){
  rod(chin(.64*d,.1,1.93),chin(.62*d,.48,2.02),.105,.005,ivory,.4);
  orb(.47*d,.24,3.07,.19,.112+.055*recoil,.146,rock);
  orb(.99*d,.04,.96,.37,.46,.49,crest);
  const lid=.122*shiver*sin(41*age+d);
  if(sour>.03){
   const pinch=.078*sour;
   for(const sign of [-1,1]){
    twig([1.33*d,.2+lid,1.37],[1.47*d,.2+lid+sign*.27,.91],pinch,pinch*.36,'#27102b',.28);
   }
  }
  orb(1.036*d,.23+lid,1.07,.32,.36*open,.35,'#29102b');
  orb(1.09*d,.222+lid,1.16,.316,.305*open,.307,mix(rgb(iris),lemon,sour),1.1+.26*bite+.6*fury,.79);
  glow(P(1.3*d,.23,1.29),.95*growth,iris,(.58*fury+.29*su.thrust+.5*boost)*open);
  if(boost>.01)glow(P(d*1.61,2.65,-2.3),1.36,gold,.81*boost);
  const px=1.27*d+.19*gazeX+.13*shiver*cos(38*age),py=.22+lid+.19*gazeY*open;
  orb(px,py,1.38,.117,.23*open,.11,'#180f24');
  if(open>.32)orb(px+.054*d,py+.105*open,1.461,.054,.064,.05,'#ffffff',1.5);
  twig([d*.64,.52-.19*fury-.17*bite-.12*(1-open),1.54],[d*1.37,.66,.72],.13,.26,ivory,.39);
  // Two short trails of embers curl back in the slipstream after a miss.
  for(let k=0;k<9;k++){
   const age=((phaseAngle-.16-.025*k)%tau+tau)%tau;
   if(age>.84)continue;
   const v=age/.84,r=sin(v*PI)*motion*(1-act);
   const puff=P(d*(.47+v*(1.8+seed(k,13))),.24+v*(.6+seed(k,21))+.22*sin(6*v+k)*v,3.12+1.4*sin(v*PI)-3.8*v*v);
   glow(puff,.54*r,fire,.65*r);
   if(k%2===0)glow(puff,.14*r,ivory,1.4*r);
  }
  twig([d*1.37,.66,.72],[d*1.98,1.09,-.24],.26,.035,ivory,.39);
  twig([d*.62,.95,.07],[d*.97,1.69,-.6],.275,.201,ivory);
  twig([d*.97,1.69,-.6],[d*1.38,2.32,-1.79],.204,.135,ivory);
  twig([d*1.38,2.32,-1.79],[d*1.66,2.79+.38*spirit,-2.38-.8*spirit],.14,.012,mane,.38+.87*light);
  twig([d*1.32,2.18,-1.56],[d*1.07,2.97,-1.69],.113,.018,ivory);
  twig([d*.94,1.65,-.52],[d*.69,2.32,-.63],.14,.013,ivory);
  for(let j=0;j<4;j++)twig([d*.71,-.32,1.58+j*.37],[d*.65,-.62-(j===3?.19:0),1.56+j*.37],.108,.005,ivory,.43);
  let w=P(.7*d,.02,2.86);
  for(let j=1;j<=28;j++){
   const v=j/28,q=P(d*(.71+(2.81+.74*recoil-.5*bite)*sin(v*2.1)+.46*sin(v*8.1-clock*2)*v),.05+v*(1.04*sin(v*8-clock*2.75)-1.08+1.36*recoil-.4*bite),2.86-(6.8+2.65*spirit)*v*v);
   rod(w,q,.077*(1.04-v),.069*(1.03-v),mane,.9+hi*.38,.32,4);w=q;
  }
 }
 for(let j=0;j<33;j++){
  const a=tau*j/33,L=(2.5+2.5*seed(j,73))*(1+.48*spirit),w=cos(a),h=sin(a);
  let root=P(w*1.1,h*1.01,0);
  for(let k=1;k<=6;k++){
   const v=k/6,R=1.11+sin(v*2.31)*(1.16-.55*spent+.33*fury+.37*boost+.57*recoil-.25*bite+.14*breath)+v*.34*sin(j*12+clock*3-v*6);
   const q=P(w*R+.37*v*sin(v*8+clock*2),h*R+.3*v*cos(v*8+j+clock*3.4),-L*v);
   rod(root,q,.251*(1.17-v),.24*(1.016-v),j%4===0?mane:j%3===2?scale:crest,.26+.55*light+.42*blaze,.33,4);root=q;
  }
 }
}

// Only nearby breakable parts test against the resampled body. Keep
// one record per landmark until it has passed out of the valley.
const damage=mem.damage??=new Map();
const lastPose=mem.impactPose??=[];
const sweep=[];
for(let j=-2;j<spine.length;j+=2){
 const part=j<0?muzzle:spine[j],id=(j+2)/2;
 const world=add(part.O,[0,0,z0]);
 const delta=lastPose[id]?sub(world,lastPose[id]):[0,0,0];
 sweep.push({part,delta,speed:step>0?len(delta)/step:0,j});
 lastPose[id]=world;
}
for(const id of damage.keys())if(id<here.index-2)damage.delete(id);
function contact(site,material,point,radius,piece=0){
 const id=site+(material==='limestone'?piece/32:piece*.125);
 if(damage.has(id))return damage.get(id).force;
 if(step<=0||abs(site-here.index)>1||abs(point[2]-neck[2])>bodyLength+10)return 0;
 const anchored=hold?.index===id&&hold.dug&&t-hold.released<.19;
 // Don't detach the support until the toes have uncurled.
 if(hold?.index===id&&hold.released==null)return 0;
 // Closest point of the swept segment prevents a fast dash tunnelling
 // past a small rail. Energy depends on speed and angle of incidence.
 for(const {part:{O,r,F},delta,speed,j} of sweep){
  if(j<0&&lunge<.1&&!encounter)continue;
  const to=sub(O,point),u=clamp(dot(to,delta)/max(.00001,dot(delta,delta)));
  const distance=len(sub(to,mul(delta,u))),grasp=anchored&&j===10;
  if(!grasp&&distance>radius+1.1*r)continue;
  const incidence=1-clamp(distance/(radius+1.1*r));
  const mineral=material==='limestone';
  const force=mineral?clamp((.34+incidence)*growth**3*(speed/21)**2):
   clamp(.09+.34*ram+.31*incidence+.22*clamp(speed/39)+.18*fury+
   (j<=12?.37*lunge+.2*encounter:0)+(grasp?.13:0));
  if(mineral){
   if(force<.065)continue;
   mem.rebound={time:t,side:to[0]<0?-1:1,force};
  }
  const avg=s.flight?.avg||1/60,cap=reduced||avg>.035?4:avg>.024?9:avg>.018?17:31;
  const count=max(3,Math.round(cap*(.38+.62*force)));
  const direction=speed>1?norm(delta):F;
  damage.set(id,{material,origin:add(point,[0,0,z0]),born:t,F:direction,count,force});
  return force;
 }
 return 0;
}
drawLandmarks();
for(const [id,hit] of damage){
 const elapsed=t-hit.born;
 if(elapsed>=2.25)continue;
 const O=sub(hit.origin,[0,0,z0]),dirt=hit.material==='earth'||hit.material==='limestone';
 const tile=hit.material==='tile',pillar=hit.material==='pillar';
 const house=hit.material==='house',wall=hit.material==='wall';
 const timber=pillar||hit.material==='rail'||house;
 const jade=hit.material==='jade',metal=hit.material==='bronze',bamboo=hit.material==='bamboo';
 const colour=wall?stone:jade?'#75ffe1':metal?'#f9953c':bamboo?'#dcac63':dirt?'#ad7852':tile?rock:lacquer;
 const strength=reduced?.42:1+.81*hit.force;
 if(!reduced&&hit.force>.1&&elapsed<.34)glow(O,4+elapsed*14,fire,1.25*hit.force*(1-smooth(elapsed/.34)));
 // The central shaft tumbles clear of the broken sockets.
 if(!reduced&&(house||wall||tile&&hit.force>.67||hit.material==='rail'&&hit.force>.57)){
  // Heavy pieces keep moving after the fine splinters have settled.
  for(let k=0;k<(house?5:3);k++){
   const angle=elapsed*(1.46+seed(id,k)*2.86),side=k%2?1:-1;
   const X=[cos(angle),sin(angle),0],Y=[-sin(angle)*cos(angle),cos(angle)**2,sin(angle)];
   const Q=add(add(O,mul(hit.F,elapsed*(5+k))),[side*(1.15+elapsed*(3+k)),
    elapsed*(4+k-10.5*elapsed),side*elapsed*2.7]);
   const size=house?[3.47,.44,3.12]:wall?[1.89,1.11,.91]:tile?[2.9,.38,2.28]:[1.9,.72,3.76];
   box(Q,mul(size,1-smooth((elapsed-1.81)/.44)),house||tile?rock:colour,.22,.33,[X,Y,cross(X,Y)]);
   if(house||tile)rod(sub(Q,mul(X,1.65)),add(Q,mul(X,1.65)),.12,.12,ivory,.51,.27,5);
  }
 }
 if(pillar){
  const angle=elapsed*2.46;
  const offset=add(O,[-elapsed*1.7,-4.9*elapsed*elapsed,elapsed*15]);
  const shaft=mul([0,cos(angle),sin(angle)],3.1+2.4*hit.force);
  rod(sub(offset,shaft),add(offset,shaft),.64,.63,lacquer,.28,.43,8);
 }
 for(let k=0;k<hit.count;k++){
  const key=id*59+k,life=.87+seed(key,3)*1.36;
  if(elapsed>life)continue;
  const v=elapsed/life,fade=1-smooth((v-.66)/.34);
  const a=seed(key,89)*tau,speed=3+seed(key,16)*8;
  const offset=mul(hit.F,(4+4*seed(key,18))*elapsed*strength);
  const spread=(.42+elapsed*speed)*strength;
  const Q=add(add(O,offset),[cos(a)*spread,elapsed*(2+7*seed(key,47)-9*elapsed),sin(a)*spread]);
  const size=(.11+.36*seed(key,39))*fade*(.5+.72*hit.force);
  if(dirt&&k%2===0){
   const dust=add(O,[cos(a)*spread*.65,elapsed*(2+seed(key,33)),sin(a)*spread*.65]);
   glow(dust,(1+elapsed*2.2)*fade,'#db9760',.28*(1-v));
  }
  const spin=a+elapsed*(5+10*seed(key,48));
  const X=[cos(spin),sin(spin),0],Y=[-sin(spin)*cos(a),cos(spin)*cos(a),sin(a)];
  const c=timber&&k%3===0?ivory:dirt&&k%4===0?foliage:colour;
  if(jade||metal||bamboo){
   const B=add(Q,mul(X,size*(bamboo?6:metal?3:2)));
   rod(Q,B,metal?.04:size*.42,jade||metal?.01:size*.3,c,metal?1.4:.51,.81,5);
   if(jade||metal)glow(B,size*2,c,1.05*fade);
  }else if(dirt){
   const A=add(Q,mul(X,size)),B=sub(Q,mul(X,1.4*size));
   const C=add(Q,mul(Y,.8*size)),D=add(Q,mul(cross(X,Y),size));
   tri(A,B,C,c,.19);tri(A,C,D,stone,.23);tri(B,C,D,c,.14);tri(A,B,D,rock,.18);
  }else box(Q,mul(timber?[3.45,.47,.51]:tile?[1.8,.36,1.23]:[1,1.12,1.3],size),c,.24,.32,[X,Y,cross(X,Y)]);
  if(k%3===0)glow(Q,(dirt?2.3:1.28)*fade,dirt?'#d6935e':ivory,.32*(1-v));
 }
}

},a.shaderScale,true);

// First Ryū scene, from Voos3D.patch, 2026-12-30.
function originalRyu({add,sub,mul,dot,len,norm,mix,cross,rand,tri,quad,box,ball,rod,glow,camera,sky,t,dt,T,bass,mid,hi,hit,energy,wide,phase,reduced,variant,mem}){
// Ryū | The flying sanctuary. Distances in metres, with the observer at local z=0.
const {sin,cos,sqrt,PI,abs,min,max,floor,pow,exp}=Math;
const tau=2*PI, up=[0,1,0],clamp=x=>min(1,max(0,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
const palettes=[
 // Zenith, haze, abyss, sun, cliff, stone, foliage, temple, scales, belly, crest, whiskers, energy, eyes
 ['#50669c','#ffcc9a','#ac656c','#fff1be','#322744','#915653','#294340','#af342a','#ef8c25','#ffe9ae','#b32e13','#ffdd76','#ffb52c','#3cfdf6'],
 ['#577eab','#ffe9de','#6187ae','#fff8f1','#16324f','#72939c','#d2e8ec','#7b3435','#cedeeb','#ffefdb','#4263a4','#fffddd','#a9fcff','#ff7a29'],
 ['#184d73','#ffe293','#3f7973','#fff4bd','#102944','#4b6562','#1c6a42','#bd3325','#00a67e','#ffdf98','#0c4c55','#ffcb77','#50ffbc','#ffb42c'],
 ['#050925','#596499','#191d4a','#9dbbee','#081127','#23395e','#0a2140','#704271','#342b56','#6991a8','#0689e6','#7ee9ff','#1569ff','#64fffc'],
 ['#0b0628','#8b5e98','#181750','#ffdccc','#161135','#564269','#492983','#613663','#7a4ad2','#ffcef0','#3441ce','#fc9eff','#56caff','#fff46a']
];
const mood=variant%5,[zen,haze,abyss,sun,rock,stone,foliage,lacquer,scale,belly,crest,ivory,fire,iris]=palettes[mood];
const night=mood>=3;
const speed=reduced?10:17;
const z0=mem.distance=(mem.distance??T*speed)+max(0,T-(mem.previousT??T))*speed;
mem.previousT=T;
const path=z=>{
 const q=z0+z;
 return [13*sin(q*.016)+5.4*sin(q*.028),9*sin(q*.021)+2.9*sin(q*.043+.45),z];
};
function frame(z){
 const O=path(z), F=norm(sub(path(z+.5),path(z-.5))),X=norm(cross(up,F)),Y=cross(F,X);
 return {O,F,X,Y,P:(x,y,d=0)=>add(O,add(mul(X,x),add(mul(Y,y),mul(F,d))))};
}
const eye=frame(0).P(0,1.82), aim=frame(17).P(0,1.45);
const camRoll=reduced?0:.044*sin(z0*.018);
camera(eye,aim,[camRoll,1,0],55);
sky(zen,haze,abyss,[-.42,.22,1],sun,night?192:220,night?.95:0,night?.088:.107);
const seed=(i,j)=>rand(239*i+13*j+930);
function pagoda(x,y,z,size,floors){
 const P=(a,b,c)=>[x+a*size,y+b*size,z+c*size];
 for(let l=0;l<floors;l++){
  const k=1-l*.11,h=l*3;
  box(P(0,h+1.2,0),[4*k*size,2.6*size,4*k*size],lacquer);
  for(let i=-1;i<=1;i++)box(P(1.32*k*i,h+1,-2.01*k),[.67*k*size,1.46*size,.06*size],fire,.9+mid*.7);
  for(let side=0;side<4;side++){
   const roof=(v,level)=>{let u=side*PI/2,vv=level?1.4:3.55;
    return P((cos(u)-v*sin(u))*k*vv,h+(level?3.6:2.08)+v*v*(level?.1:.97), (sin(u)+v*cos(u))*k*vv)};
   for(let j=-2;j<2;j++){
    let a=roof(j*.5,0),b=roof((j+1)*.5,0);
    quad(a,b,roof((j+1)*.5,1),roof(j*.5,1),rock,.04,.33);
    rod(a,b,size*.085,size*.085,ivory,.28,.38,3);
   }
  }
 }
 rod(P(0,floors*3,0),P(0,floors*3+3,0),size*.36,.012,ivory,.36);
}
function karst(i,x,z,r,top,detail){
 const sides=detail?12:8;let prev;
 for(let level=0;level<6;level++){
  let ring=[];
  const h=[-140,-64,top-29,top-9,top,top+1][level],R=r*[1.94,1.33,.97,1.04,.88,.57][level];
  for(let j=0;j<sides;j++){
   const a=tau*j/sides,rad=R*(.76+seed(i,j+43)*.34+seed(i,j+17*level)*.18);
   ring.push([x+cos(a)*rad+sin(level+2*i)*r*.12,h+seed(i,j+level*81)*(level<4?6:1),z+sin(a)*rad]);
  }
  if(prev)for(let j=0;j<sides;j++){
   const k=(j+1)%sides,c=level===5?foliage:seed(i,j+24)>.66?stone:rock;
   quad(ring[j],ring[k],prev[k],prev[j],c,.045,.08);
  }
  prev=ring;
 }
 for(let j=1;j<sides-1;j++)tri(prev[0],prev[j],prev[j+1],foliage);
 if(!detail)return;
 for(let j=0;j<14;j++){
  const a=tau*j/14,q=r*(.49+.28*seed(i,j+400)),p=[x+cos(a)*q,top+.6,z+sin(a)*q],h=2+seed(i,j)*5;
  rod(p,add(p,[.05,h,.12]),h*.085,.09,rock,0,0,4);
  for(let k=0;k<2;k++)rod(add(p,[0,h*(.19+.3*k),0]),add(p,[0,h*(.95+.4*k),0]),h*(.42-.09*k),.05,foliage,.05,0,5);
 }
 if(i%3===0)pagoda(x,top+1,z,r*.103,3);
 if((i+1)%4===0){
  const X=x-Math.sign(x)*r*1.2;
  for(let j=0;j<4;j++){
   const iz=z+j*.8,dy=top-2;
   quad([X,dy,iz],[X,dy,iz+.76],[X-5*Math.sign(x),-80,iz+1.3],[X-5*Math.sign(x),-80,iz-.3],'#a3dadd',.48);
   for(let k=0;k<3;k++){
    const u=(seed(i,j+k*7)+t*.29)%1,xx=X-5*Math.sign(x)*u;
    rod([xx,dy-(dy+80)*u,iz],[xx,dy-(dy+80)*u-5,iz],.06,.04,belly,.81,0,3);
   }
  }
 }
}
for(let layer=0;layer<3;layer++){
 const pitch=[50,88,144][layer];
 for(let j=-1;j<8;j++)for(const side of [-1,1]){
  const n=floor(z0/pitch)+j,i=n*11+side*463+layer*500;
  const z=(n+seed(i,0)*.8)*pitch-z0, r=(12+seed(i,1)*12)*(1+.65*layer);
  if(z< -r*2||z>560)continue;
  const x=side*(37+layer*56+r+seed(i,8)*29);
  karst(i,x,z,r,-30+layer*16+seed(i,6)*(56+30*layer),layer===0&&z<250);
 }
}
// Distant river and pointed ridge silhouettes through low mist.
quad([-700,-83,-150],[700,-83,-150],[700,-83,750],[-700,-83,750],abyss,.38,.34);
for(let j=-1;j<34;j++){
 const i=floor(z0/9)+j,z=i*9-z0;
 const x=(seed(i,34)-.5)*93,y=-25-seed(i,63)*33;
 for(let j=0;j<4;j++){
  const h=seed(i,j+52);
  glow([x+(j-1.5)*12,y+sin(i*1.3+j)*3,z+3*j],17+h*21,haze,.105+h*.05);
 }
}
// A suspended, open lattice bridge. Every fourth sleeper carries a warm brass inlay.
let prev;
for(let j=-2;j<132;j++){
 const n=floor(z0/1.65)+j,z=n*1.65-z0,b=frame(z),P=b.P;
 if(prev){
  for(const sign of [-1,1]){
   const x=sign*1.26;
   rod(prev(x,-.05),P(x,-.05),.137,.137,rock,.07,.4,6);
   rod(prev(x,.075),P(x,.075),.061,.061,ivory,.67+.43*bass,.59,5);
   if(j<60)rod(prev(x,-.09),P(0,-.87),.067,.067,lacquer,.03,.1,4);
  }
  rod(prev(0,-.87),P(0,-.87),.165,.165,lacquer,.04,.3,5);
  if(j<56)rod(prev(0,-.66),P(0,-.66),.04,.04,fire,.95+mid,.22,4);
 }
 if(j<70||n%2===0)box(P(0,-.19),[3.52,.17,.38],n%4?rock:lacquer,.08,.23,[b.X,b.Y,b.F]);
 if(n%6===0&&j<92)for(const sign of [-1,1]){
  const x=sign*1.73,p=P(x,1.08);
  rod(P(x,-.28),P(x,1.4),.059,.043,lacquer);
  rod(P(x,.78),P(x,1.32),.135,.135,fire,.58+.45*hi,.1,8);
  for(const y of [.76,1.34])rod(P(x,y-.033),P(x,y+.033),.167,.167,rock,.11,.2,8);
  for(let m=0;m<4;m++){
   const a=m*PI/2,xx=x+cos(a)*.14,q=sin(a)*.14;
   rod(P(xx,.78,q),P(xx,1.34,q),.018,.018,lacquer,.11,.12,4);
  }
  rod(P(x,1.35),P(x,1.54),.25,0,rock);
  glow(p,.65,fire,.32+.39*hit);
 }
 prev=P;
}
for(let j=0;j<340;j++){
 const n=floor(z0/1.25)+j,z=(n+seed(n,61))*1.25-z0;
 if(z>110)break;
 const p=add(path(z),[(seed(n,3)-.5)*46+sin(t+n),-8+seed(n,8)*24+cos(t*1.2+n*5),0]);
 const size=.032+seed(n,11)*.07;
 tri(p,add(p,[size*cos(t*2+n),.6*size,size*sin(t*2+n)]),add(p,[-size,.65*size,0]),ivory,1+hi);
 if(n%3===0)glow(p,size*5,fire,.42+hi);
}
// Body follows a continuous helical flight corridor, resampled in metres.
// The orbit banks under musical thrust; successive vertebrae pick up a delayed wave.
const step=Math.min(.067,dt),su=mem.ryu??={v:0,y:0,coil:0,av:0,pulse:100,rest:0};
su.rest+=step;su.pulse+=step;
if(hit>.48&&su.rest>.28){su.rest=0;su.pulse=0}
for(let i=0;i<4;i++){
 const h=step*.25;
 su.v+=((energy-su.y)*12-5.2*su.v)*h;su.y+=su.v*h;
 su.av+=((reduced?0:(.25*su.y+.045*bass))-su.av)*3.2*h;
 su.coil+=su.av*h;
}
const slow=reduced?.38:1,now=.69*t+.31*T;
const clock=su.strokeTime=(su.strokeTime??now*slow)+max(0,now-(su.lastStroke??now))*slow;
su.lastStroke=now;
const orbit=.78+.64*sin(clock*1.11)+.23*sin(clock*.64)+.72*sin(su.coil)+tau*smooth((clock%15-3.8)/4);
const approach=.5-.5*cos(clock*.79+.58);
const near=14.9+approach*11.6+19*pow(.5-.5*cos(.328*clock),6)-1.9*su.y;
const radius=7.5+1.15*sin(.66*clock)+wide*.42;
function course(u){
 const az=orbit+u*.97-.15*sin(1.9*u+clock*1.7)+.057*sin(3.6*u-2.4*clock);
 const z=near+9.9*sin(u*1.15)+2.25*u+1.25*sin(2.15*u-clock*1.3);
 const rr=radius+.76*sin(u*1.56-clock*1.2)+.7*sin(2.1*u-2*clock)+3.8*pow(.5+.5*sin(clock*.76-u*.96),3);
 const b=frame(z),X=cos(az)*rr,Y=1.5+sin(az)*rr*.74;
 return b.P(X,Y);
}
const points=[course(-.055),course(0)];
let q0=points[1],carry=0;
for(let m=1;m<280&&points.length<119;m++){
 const q=course(m*.043);let d=len(sub(q,q0));
 while(d+carry>.565&&points.length<119){
  q0=mix(q0,q,(.565-carry)/d);points.push(q0);d=len(sub(q,q0));carry=0;
 }
 carry+=d;q0=q;
}
const spine=[];
for(let i=1;i<points.length-1;i++){
 const O=points[i],F=norm(sub(points[i-1],points[i+1])),u=(i-1)/(points.length-3);
 let radial=sub(O,add(path(O[2]),[0,1.5,0]));
 let X=norm(cross(i===1?mix(up,norm(radial),.27):norm(radial),F)),Y=norm(cross(F,X));
 if(i>1){
  const old=spine[i-2].Y;
  const transported=norm(sub(old,mul(F,dot(F,old))));
  Y=transported;
  X=norm(cross(Y,F));
 }
 const twist=.27*sin(clock*1.83-i*.123)*smooth(u*4);
 const U=add(mul(X,cos(twist)),mul(Y,sin(twist))), V=cross(F,U);
 const r=(.83+.29*sin(min(1,u*3.2)*PI*.65))*(1-.956*u**2.23)*(.986+.014*sin(i*.45-clock*2));
 const P=(x,y,z=0)=>add(O,add(mul(U,x*r),add(mul(V,y*r),mul(F,z*r))));
 spine.push({O,X:U,Y:V,F,P,r,axes:[U,V,F]});
}
const sides=18;
let ring;
for(let i=0;i<spine.length;i++){
 const {O,P,r,axes}=spine[i],v=i/(spine.length-1),wave=exp(-((i*.565-su.pulse*45)**2)/4.9);
 const R=Array.from({length:sides},(_,k)=>P(cos(k*tau/sides),sin(k*tau/sides)*.93));
 if(ring){
  for(let j=0;j<sides;j++){
   const k=(j+1)%sides,under=j>=10&&j<=16,spotted=j===0||j===8;
   quad(ring[j],ring[k],R[k],R[j],under?belly:spotted?crest:scale,.13+.2*wave,.61);
   if(!under&&v<.92){
    const a=(j+.5)*tau/sides,A=P(1.09*cos(a),1.025*sin(a),-.125/r);
    tri(ring[j],ring[k],A,scale,.19+wave*.36,.68);
    tri(ring[j],A,R[j],j%3===0?ivory:scale,.18+wave*.41,.69);
    tri(A,ring[k],R[k],j%3===1?crest:scale,.14+wave*.39,.57);
    if(spotted)tri(R[j],R[k],A,fire,.7+wave*1.4);
   }
  }
 }
 ring=R;
 if(i%2===0){
  const curl=.2*sin(i*.32+clock*3);
  const peak=P(curl,1.86+.3*sin(i*.32-T*4)+.14*hi,-1);
  for(const d of [-1,1]){
   const a=P(.29*d,.81,.37),b=P(.22*d,1.26,-.1),c=P(0,.86,-1.11);
   tri(a,b,c,crest,.18,.36);tri(b,c,peak,crest,.25,.45);
   tri(a,b,P(0,1.25,-.1),fire,.45);
  }
  rod(P(0,1.13,.05),peak,.095*r,.008,ivory,.48+hi*.3,.21,4);
  if(wave>.01)glow(P(0,1.1),r*2.4,fire,wave);
 }
}
// Paired jointed limbs folding back in the slipstream.
for(const joint of [10,59])for(const sign of [-1,1]){
 const {P,r,axes}=spine[joint],fold=.4*sin(clock*1.65+joint*.23+sign)+su.y*.52;
 const shoulder=P(sign*.68,-.07,0),elbow=P(sign*1.65,-.72,-1.04-fold),paw=P(sign*1.88,-1.76+.43*fold,-.37-fold*1.6);
 rod(shoulder,elbow,.51*r,.355*r,scale,.14,.6,8);ball(elbow,[.385*r,.38*r,.38*r],scale,.15,.51,axes,7);
 rod(elbow,paw,.354*r,.206*r,scale,.14,.5,8);ball(paw,[.36*r,.22*r,.47*r],crest,.14,.32,axes,7);
 for(let k=-1;k<=1;k++){
  const claw=P(sign*(1.88+k*.31),-1.92+.43*fold,.19-fold*1.6);
  rod(paw,claw,.153*r,.116*r,scale,.17,.4);
  rod(claw,P(sign*(1.84+k*.39),-2.26+.4*fold,.27-fold*1.6),.127*r,.008,ivory,.34,.43);
 }
}
// Sculpted head and muzzle. Neck-to-eye rotation retains a fraction of gaze toward rider.
{
 const head=spine[0],O=head.O,F=norm(mix(head.F,norm(sub(eye,O)),.34+.16*cos(clock*.95)));
 const X=norm(cross(mix(up,head.Y,.27),F)),Y=cross(F,X),axes=[X,Y,F];
 const P=(x,y,z)=>add(O,add(mul(X,x),add(mul(Y,y),mul(F,z))));
 function orb(x,y,z,w,h,d,c,e=.11,l=.42,n=11){ball(P(x,y,z),[w,h,d],c,e,l,axes,n)}
 function twig(a,b,r,r2,c,e=.18){rod(P(...a),P(...b),r,r2,c,e,.57,7)}
 let prevRing;
 for(const [z,w,h,y] of [[-1.23,.87,.77,.01],[-.48,1.32,1.25,.17],[.36,1.42,1.18,.16],[1.1,1.19,.92,.04],[1.67,.8,.54,-.06],[2.33,.86,.45,.02],[2.73,.98,.58,.1],[3.02,.68,.37,.07],[3.11,.13,.09,.03]]){
  const R=Array.from({length:16},(_,k)=>P(w*cos(k*PI/8),y+h*sin(k*PI/8),z));
  if(prevRing)for(let k=0;k<16;k++)quad(prevRing[k],prevRing[(k+1)%16],R[(k+1)%16],R[k],k>=9&&k<=14?belly:scale,.15,.62);
  prevRing=R;
 }
 const jaw=.19+.36*bass+.09*sin(clock*2.52);
 orb(0,-.72-jaw,1.63,.89,.25,1.37,belly);
 orb(0,-.60-jaw,1.7,.8,.21,1.25,'#47132a');
 orb(0,-.68,.57,1.1,.5,.96,crest);
 orb(0,.013,2.84,.77,.37,.38,crest);
 for(const d of [-1,1]){
  orb(.47*d,.24,3.07,.19,.112,.146,rock);
  orb(.99*d,.04,.96,.37,.46,.49,crest);
  orb(1.036*d,.23,1.07,.32,.36,.35,'#29102b');
  orb(1.056*d,.222,1.16,.294,.301,.307,iris,1.18,.79);
  orb(1.113*d,.23,1.394,.104,.228,.101,'#180f24');
  orb(1.164*d,.32,1.449,.056,.075,.061,'#ffffff',1.5);
  twig([d*.64,.48,1.54],[d*1.37,.66,.72],.13,.26,ivory,.39);
  twig([d*1.37,.66,.72],[d*1.98,1.09,-.24],.26,.035,ivory,.39);
  twig([d*.62,.95,.07],[d*.97,1.69,-.6],.275,.201,ivory);
  twig([d*.97,1.69,-.6],[d*1.38,2.32,-1.79],.204,.135,ivory);
  twig([d*1.38,2.32,-1.79],[d*1.66,2.79,-2.38],.14,.012,ivory);
  twig([d*1.32,2.18,-1.56],[d*1.07,2.97,-1.69],.113,.018,ivory);
  twig([d*.94,1.65,-.52],[d*.69,2.32,-.63],.14,.013,ivory);
  for(let j=0;j<4;j++)twig([d*.71,-.32,1.58+j*.37],[d*.65,-.62-(j===3?.19:0),1.56+j*.37],.108,.005,ivory,.43);
  let w=P(.7*d,.02,2.86);
  for(let j=1;j<=28;j++){
   const v=j/28,q=P(d*(.71+2.81*sin(v*2.1)+.46*sin(v*8.1-clock*2)*v),.05+v*(1.04*sin(v*8-clock*2.75)-1.08),2.86-6.8*v*v);
   rod(w,q,.077*(1.04-v),.069*(1.03-v),ivory,.9+hi*.38,.32,4);w=q;
  }
 }
 for(let j=0;j<33;j++){
  const a=tau*j/33,L=2.5+2.5*seed(j,73),w=cos(a),h=sin(a);
  let root=P(w*1.1,h*1.01,0);
  for(let k=1;k<=6;k++){
   const v=k/6,R=1.11+sin(v*2.31)*1.16+v*.34*sin(j*12+clock*3-v*6);
   const q=P(w*R+.37*v*sin(v*8+clock*2),h*R+.3*v*cos(v*8+j+clock*3.4),-L*v);
   rod(root,q,.251*(1.17-v),.24*(1.016-v),j%4===0?ivory:j%3===2?scale:crest,.26+.2*hi,.33,4);root=q;
  }
 }
}

}

// Voos.patch, 2026-12-30.
function vertigem(p,a,s){
// PutsPuts · Voos | Vertigem · Dragão
const {sin,cos,PI,abs,min,max,hypot}=Math, tau=2*PI;
const clip=x=>min(1,max(0,x||0)), dt=min(.1,max(0,a.dt??1/60));
if(!s.voos){
 const layer=document.createElement('canvas');
 layer.width=960;layer.height=540;
 s.voos={layer,t:0,T:0,b:[0,0,0],hit:0,energy:0,width:0,hits:[],last:-1};
 s.dispose=()=>{const f=s.voos;if(f?.gl){f.gl.deleteProgram(f.program);f.gl.getExtension('WEBGL_lose_context')?.loseContext()}s.voos=null};
}
const f=s.voos, host=p.drawingContext, W=p.width,H=p.height;
const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||a.reducedMotion;
const delta=Math.min(.1,Math.max(0,a.time-(f.prev??a.time))) * (reduced?.35:1);
f.prev=a.time;f.t+=delta;
const t=f.t;
const raw=[clip(a.bass*1.3),clip(a.mid*2.1),clip(a.treble*3.1)];
const attack=clip(Math.max(a.rhythm?.onset||0,...raw.map((n,i)=>(n-f.b[i])*(3+i))));
for(let i=0;i<3;i++)f.b[i]+=(raw[i]-f.b[i])*(1-Math.exp(-dt/(raw[i]>f.b[i]?.032:.16)));
const [bass,mid,hi]=f.b;
f.energy+=((bass*.45+mid*.35+hi*.2)-f.energy)*(1-Math.exp(-dt*5));
f.width+=(clip(a.stereo?.width)-f.width)*(1-Math.exp(-dt*6));
f.hit=Math.max(f.hit*Math.exp(-dt*11),attack);
const hit=f.hit,energy=f.energy,wide=f.width;
f.T+=delta*(.72+.66*energy);
const T=f.T;
if(hit>.42&&t-f.last>.185&&Math.max(...raw)>.04){
 f.hits.unshift([t,hit,0,raw.indexOf(Math.max(...raw))]);f.hits.length=Math.min(f.hits.length,2);f.last=t;
}
const g=f.layer.getContext('2d');
g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,960,540);
const poly=(c,...v)=>{g.fillStyle=c;g.beginPath();for(const pt of v)g.lineTo(...pt);g.closePath();g.fill()};
const line=(c,w,...v)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();for(const pt of v)g.lineTo(...pt);g.stroke()};
const dot=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=c;g.fill()};
const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
const glow=(x,y,r,c)=>{const m=g.createRadialGradient(x,y,0,x,y,r);m.addColorStop(0,c);m.addColorStop(1,'transparent');rect(x-r,y-r,2*r,2*r,m)};
host.save();
try{
host.fillStyle='#050419';host.fillRect(0,0,W,H);
if(!f.gl){
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false});
 if(!gl)throw Error('Voos requer WebGL 2');
 const program=gl.createProgram();
 for(const [type,src] of [[gl.VERTEX_SHADER,'#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}'],[gl.FRAGMENT_SHADER,"#version 300 es\nprecision highp float;\nuniform vec3 iResolution;\nuniform float iTime;\nuniform vec4 bands,extra;\n#define iLook vec4(3.,bands.xyz)\nuniform vec4 iStrikes[2];\nout vec4 color;\n\nfloat sat(float x){return clamp(x,0.,1.);}\nfloat hash(vec2 p){\n    vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));\n    q+=dot(q,q.yzx+33.33);\n    return fract((q.x+q.y)*q.z);\n}\nfloat noise1(float x){\n    float f=fract(x);\n    return mix(hash(vec2(floor(x),7)),hash(vec2(floor(x)+1.,7)),f*f*(3.-2.*f));\n}\nmat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}\nfloat line(float d,float w,float aa){return 1.-smoothstep(w-aa,w+aa,abs(d));}\nfloat glow(float d,float w){d/=w;return 1./(1.+d*d);}\nfloat repeatDist(float v,float pitch){return abs(mod(v+.5*pitch,pitch)-.5*pitch);}\n\n// World-space stations are locked to the rails, even as the camera accelerates.\nvec3 path(float z){\n    float a=.041*z,b=.063*z;\n    return vec3(12.*sin(a)+3.*sin(.097*z+.45),\n                9.*cos(b)+3.6*cos(.107*z+1.2),\n                .39*sin(a)+.44*sin(.097*z+.45));\n}\nbool pier,arcade,ice;\nvec3 L,R,H,sky,deep;\n// The host keeps the two most recent attacks, independent of visual tempo.\nvec3 wave(float distanceAhead){\n    vec3 result=vec3(0.);\n    for(int j=0;j<2;j++){\n        vec4 h=iStrikes[j];\n        vec3 tint=h.w<.5?L:h.w<1.5?H:R;\n        result+=tint*h.y*glow(distanceAhead-3.-h.x*51.,1.5+3.*h.x)*(1.-smoothstep(.24,1.2,h.x));\n    }\n    return result;\n}\nvec3 landscape(vec3 ray,vec3 eye){\n    vec2 p=ray.xy/max(.36,ray.z);\n    float y=p.y,x=p.x;\n    vec2 sun=p-vec2(.24,.135);\n    float r=length(sun);\n    vec3 gold=pier?vec3(1.,.88,.54):arcade?vec3(1.,.17,.32):H;\n    vec3 c=mix(deep,sky,exp(-abs(y)*4.8));\n    c+=gold*(.24*glow(r,.24)+.36*glow(r,.105));\n    float veil= .22+.12*sin(5.*x+iTime*.7)+.047*sin(11.*x-1.4*iTime)+.014*sin(36.*x-iTime);\n    c+=mix(L,R,.5+.5*sin(x*6.))*glow(y-veil,.09+.07*extra.z)*(.05+.15*noise1(x*71.+iTime))*(.5+.7*extra.x);\n    float disk=1.-smoothstep(.112,.115,r);\n    if(arcade)disk*=smoothstep(.001,.003,repeatDist(sun.y,.016)+sun.y*.035);\n    if(ice)disk*=1.-smoothstep(.108,.112,length(sun-vec2(.024,.012)));\n    c+=disk*mix(gold,vec3(1.,.92,.68),sat(.5+sun.y*5.));\n    vec2 st=p*78.;\n    float id=hash(floor(st));\n    if(!pier && id>.942)c+=vec3(.8,.91,1.)*glow(length(fract(st)-.5),.038)*smoothstep(.03,.45,y)*(1.+iLook.w*2.);\n    for(int i=0;i<3;i++){\n        float f=float(i);\n        float u=(x+eye.x*.002)*(4.+f*3.);\n        float h=.018+.14*noise1(u)+.044*noise1(u*4.)+.022*noise1(u*14.)-.064*f;\n        vec3 rock=mix(sky,deep,.45+.23*f);\n        if(!pier&&!ice&&!arcade && i==1){\n            float tower=u*2.;\n            h=.28*pow(hash(vec2(floor(tower),3)),3.)-.012;\n            rock+=H*.36*step(.68,hash(floor(vec2(tower*7.,y*180.))))*step(.3,fract(y*180.))*step(.5,fract(tower*7.));\n            rock+=R*.7*line(y-h,0.001,.002);\n        }\n        c=mix(c,rock,smoothstep(-.002,.002,h-y));\n    }\n    if(y<-.054){\n        float d=(eye.y+19.)/-ray.y;\n        vec2 q=eye.xz+d*ray.xz;\n        float ripple=.5+.5*sin(q.y*1.8+2.8*sin(q.x*1.7+q.y*.77)+sin(q.x*5.+iTime));\n        ripple=mix(ripple,.5,smoothstep(50.,170.,d));\n        vec3 water=deep*.65+sky*.16+gold*glow(x-.24,.022+.16*abs(y))*(.12+.85*ripple*ripple);\n        if(arcade)water=deep+R*.45*line(min(repeatDist(q.x,6.),repeatDist(q.y,6.)),.05,.04+d*d*.00002);\n        c=mix(c,water,smoothstep(.054,.13,-y));\n    }\n    return c;\n}\nvoid main(){\n    pier=iLook.x==1.; arcade=iLook.x==2.; ice=iLook.x==3.;\n    L=vec3(1.,.042,.255);R=vec3(.32,1.,.13);H=vec3(.045,.59,1.);\n    deep=vec3(.009,.012,.055);sky=vec3(.21,.23,.49);\n    if(pier){\n        L=vec3(1.,.32,.065);R=L;H=vec3(1.,.75,.34);\n        sky=vec3(1.,.53,.28);deep=vec3(.16,.073,.126);\n    }else if(arcade){\n        L=vec3(.1,.94,1.);R=vec3(1.,.04,.59);H=vec3(.59,.17,1.);\n        sky=vec3(.8,.135,.38);deep=vec3(.053,.009,.13);\n    }else if(ice){\n        L=vec3(.06,.95,.83);R=vec3(.25,.49,1.);H=vec3(.58,.91,1.);\n        sky=mix(vec3(.13,.25,.51),vec3(.86,.34,.18),smoothstep(4.,6.,iTime));deep=vec3(.015,.018,.076);\n    }\n    float bass=iLook.y,mid=iLook.z,hi=iLook.w;\n    float t=35.+extra.w*14.45;\n    float z=t-4.6*cos(.063*t);\n    vec3 station=path(z);\n    vec3 eye=vec3(station.xy+rot(station.z)*vec2(0.,1.32),z);\n    vec3 aim=path(z+5.);\n    vec3 forward=normalize(vec3(aim.xy+rot(aim.z)*vec2(0.,.59)-eye.xy,5.));\n    vec3 right=normalize(cross(vec3(0,1,0),forward));\n    vec3 up=cross(forward,right);\n    vec2 uv=(gl_FragCoord.xy-.5*iResolution.xy)/iResolution.y;\n    vec2 view=rot(path(z-1.5).z*.82)*uv;\n    float lens=(.76+.14*forward.y)*min(1.,.78+.16*iResolution.x/iResolution.y);\n    vec3 ray=normalize(forward*lens+right*view.x+up*view.y);\n    vec3 c=landscape(ray,eye);\n    vec3 light=vec3(0.);\n    vec2 slope=ray.xy/max(.06,ray.z);\n    float prev=0.;\n    vec2 a=vec2(0.,1.32);\n    float start=floor(z/2.5);\n    for(int i=1;i<=48;i++){\n        float n=start+float(i);\n        float end=n*2.5;\n        float d=end-z;\n        vec3 track=path(end);\n        vec2 delta=eye.xy+slope*d-track.xy;\n        vec2 b=rot(-track.z)*delta;\n        float aa=max(.003,d/(lens*iResolution.y));\n        float fade=(1.-smoothstep(42.,119.,d))*smoothstep(.03,.17,ray.z);\n        // Intersect the banked deck on each span, including crests seen from below.\n        if(a.y*b.y<=0.){\n            float k=a.y/(a.y-b.y+1.e-7);\n            float u=mix(a.x,b.x,k),x=abs(u),s=z+mix(prev,d,k);\n            float w=max(.002,(s-z)/(lens*iResolution.y));\n            vec3 edge=u<0.?L:R;\n            float level=u<0.?bass:hi;\n            float rail=abs(x-1.17);\n            float tie=repeatDist(s,pier?.72:1.5);\n            float pulse=glow(repeatDist(s-iTime*29.,19.),1.4);\n            float strength=.62+level*.95+pulse*.6;\n            vec3 deck=deep*.52+H*.085;\n            bool solid=x<1.44;\n            if(pier){\n                solid=x<1.49&&(tie<.222||rail<.17||x<.19);\n                deck=vec3(.32,.134,.062)*(.52+.42*hash(vec2(floor(s/.72+.5),1))+.14*sin(82.*u+sin(s*18.)));\n                deck*=.65+.35*smoothstep(.025,.15,.23-tie);\n                if(rail<.14)deck=vec3(.19,.115,.092)+H*(1.+.42*mid)*glow(rail,.047);\n                if(x<.09)deck=vec3(.08)+(.25+.42*mid*H)*line(repeatDist(s,.18),.04,w);\n            }else{\n                deck+=edge*(.15*glow(rail,.26)+.55*line(rail,.067,w)+.34*glow(rail,.074))*strength;\n                deck+=vec3(.83)*line(rail,.017,w);\n                deck+=H*line(tie,.018,w)*(.11+.3*mid);\n                deck+=edge*line(x-1.4,.02,w)*.54;\n                float chevron=repeatDist(s+.82*x,6.);\n                deck+=H*line(chevron,.082,w)*(.32+mid)*step(x,.77);\n                float lane=abs(u-clamp(round(u/.56),-1.,1.)*.56);\n                vec3 band=x<.28?H:edge;\n                float val=x<.28?mid:level;\n                float tile=1.-smoothstep(.18,.205,lane);\n                deck+=tile*band*(.065+.77*val)*smoothstep(-.14,.14,.15+val*.54-hash(vec2(floor(s/1.5),round(u/.56))))*smoothstep(.09,.15,tie);\n                if(ice)deck+=H*(.13+.3*pulse)*glow(x,.58);\n            }\n            if(solid){deck+=wave(s-z)*(.14+.76*glow(rail,.18));c=mix(c,deck,fade);break;}\n        }\n        // Gantries, timber bents, and lit guard posts have fixed world spacing.\n        if((pier||abs(b.x)<5.) && b.y<7.){\n            float x=abs(b.x);\n            vec3 edge=b.x<0.?L:R;\n            float v=b.x<0.?bass:hi;\n            float nearFade=smoothstep(.05,1.3,d)*fade;\n            if(pier){\n                vec2 anchor=rot(track.z)*vec2(1.69,0.);\n                float side=sign(delta.x);\n                float post=abs(abs(delta.x)-anchor.x);\n                float height=delta.y-side*anchor.y;\n                float brace=abs(abs(delta.x)-abs(mod(delta.y,4.)-2.)*anchor.x*.5);\n                bool below=delta.y< -abs(anchor.y);\n                bool timber=(post<.09&&height<1.)||(below&&brace<.082)||\n                    (x<1.8&&abs(b.y+.14)<.13);\n                if(timber&&eye.y+slope.y*d> -19.){\n                    c=mix(c,vec3(.145,.058,.046)+H*.14*step(.046,post),nearFade);break;\n                }\n                float bulb=length(vec2(post,height-1.06));\n                light+=(H+wave(d))*nearFade*(glow(bulb,.095)+.23*glow(bulb,.34))*(1.+v);\n            }else{\n                float marker=length(vec2(x-1.62,b.y-.18));\n                light+=edge*nearFade*glow(marker,.108)*(.76+v);\n                if(mod(n,6.)==0.){\n                    vec2 q=vec2(x,b.y-1.1);\n                    float ring=ice?length(q)-3.4:arcade?max(q.x,abs(q.y))-3.25:max(max(q.x,abs(q.y)),.7071*(q.x+abs(q.y))+.58)-3.45;\n                    vec3 neon=mix(edge,H,smoothstep(1.,3.,q.y));\n                    float power=.56+.94*mix(v,mid,smoothstep(1.,3.,q.y));\n                    light+=nearFade*power*((neon+wave(d))*(.42*glow(ring,.17)+.13*glow(ring,.56))+vec3(.7)*line(ring,.027,aa));\n                    if(abs(ring-.16)<.084){c=mix(c,deep,nearFade);break;}\n                }\n            }\n        }\n        a=b;prev=d;\n    }\n    c+=light;\n    for(int j=0;j<3;j++){\n        float depth=fract(float(j)*.3333-.32*extra.w);\n        vec2 dust=uv*(9.+depth*26.)+float(j)*32.;\n        vec2 cell=floor(dust);\n        float size=.015+.042*hash(cell+26.);\n        float lum=glow(length(fract(dust)-.5),size)*smoothstep(.81,1.,hash(cell));\n        c+=mix(H,vec3(1.,.44,.11),smoothstep(3.8,5.,iTime))*lum*(.52+1.3*hi)*sin(depth*3.14159);\n    }\n    c*=1.-.24*dot(uv,uv);\n    if(arcade)c*=.91+.09*cos(gl_FragCoord.y*3.14159);\n    c+=.024*(hash(gl_FragCoord.xy)-.5);\n    color=vec4(clamp(c,0.,1.),1.);\n}\n"]]){
  const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));gl.attachShader(program,sh);gl.deleteShader(sh);
 }
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 const loc=k=>gl.getUniformLocation(program,k);
 Object.assign(f,{gl,program,canvas,locs:['iTime','iResolution','bands','extra','iStrikes[0]'].map(loc)});
}
const {gl,canvas,locs:l}=f;
const k=Math.min(1,Math.sqrt(1350000/(W*H)),a.shaderScale||1);
const w=Math.max(1,Math.round(W*k)),h=Math.max(1,Math.round(H*k));
if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
gl.viewport(0,0,w,h);gl.useProgram(f.program);
gl.uniform1f(l[0],t);gl.uniform3f(l[1],w,h,1);
gl.uniform4f(l[2],bass,mid,hi,hit);gl.uniform4f(l[3],energy,hi,wide,T);
if(l[4]!=null){
 const pair=[0,1].flatMap(i=>{const b=f.hits[i];return b?[t-b[0],b[1],0,b[3]]:[0,0,0,0]});
 gl.uniform4fv(l[4],pair);
}
gl.drawArrays(gl.TRIANGLES,0,3);host.drawImage(canvas,0,0,W,H);

g.save();
const route=[[290, 88, 9], [463, 138, 11], [655, 90, 12], [820, 120, 15], [851, 238, 19], [710, 303, 22], [502, 148, 24], [293, 100, 29], [163, 240, 32], [353, 374, 38], [657, 232, 42], [920, 121, 35], [1088, 231, 27], [902, 390, 22], [720, 218, 17], [629, 72, 15], [434, 78, 14], [213, 206, 19], [83, 117, 21], [249, 74, 23], [461, 186, 26], [706, 109, 26], [841, 242, 21], [711, 298, 16]];
const loc=v=>{
 const z=t*2-4.34*v,i=Math.floor(z),u=z-i,n=route.length;
 const [x,y,r]=[0,1,2].map(k=>{
  const [a,b,c,d]=[-1,0,1,2].map(j=>route[(i+j+n)%n][k]);
  return b+.5*u*((c-a)+u*((2*a-5*b+4*c-d)+u*(3*(b-c)+d-a)));
 });
 return [x+v*(10+18*wide)*cos(27*v-4*T),y+v*(10+18*wide)*sin(20*v-5*T),r*(1-.9*v**1.6)];
};
const gold='#ffbc39',ivory='#fff6b1',burn='#e56716',red='#882318',dark='#3c1728';
g.lineCap='round';g.lineJoin='round';
for(let j=102;j>=0;j--){
 const v=j/102,[x,y,r]=loc(v),[x1,y1]=loc(v+.006),[x2,y2]=loc(v-.006),w=.12+.55*hypot(x2-x1,y2-y1)/r;
 g.save();g.translate(x,y);g.rotate(Math.atan2(y2-y1,x2-x1));g.scale(r,r);
 if(j%2===0){
  poly(burn,[0,-.74],[-1.2,-1.58-.22*sin(j*.45+T*5)-.25*hi],[-.36,-.95],[.45,-.56]);
  line(gold,.085,[-1.2,-1.5],[-.14,-1.1],[.16,-.7]);
 }
 for(const [size,c,o] of [[1.02,gold,0],[.945,red,0],[.86,ivory,.11],[.85,burn,-.12],[.55,gold,-.26],[.24,ivory,-.47]])line(c,2*size,[-w,o],[w,o]);
 if(j%2===0){
  for(const h of [-.56,-.22,.12,.46]){const m=.24*sin(h*9);line(red,.048,[m+.15,h-.18],[m-.21,h],[m+.15,h+.18])}
  dot(0,-.86,.085+hit*.09,ivory);
  dot(-.33-.45*sin(j+T),-1.44-(.5+.5*cos(j*1.13+T*2))*(1.5+v*6),.06+hi*.08,ivory);
 }
 if(j){g.restore();continue}
 for(const side of [-1,1])for(let n=0;n<9;n++){
  const off=(n*.15+.16)*side,len=1.7+sin(n*12.3+2*T)*.32+.55*energy;
  const pts=Array.from({length:15},(_,u)=>[.63-len*u/14,off*(1+u*.095)+.22*sin(.44*u+T*6+n*.6)]);
  poly(red,...pts,[-.41,off*.7],[.5,0]);line(burn,.18,...pts.slice(0,-3));line(gold,.073,...pts);
 }
 for(const d of [0,.48]){
  line(ivory,.12,[.63,-1.17+d],[-.32,-2.02+d],[-1.76,-2.26+d]);line(gold,.1,[-.78,-2.1+d],[-1.04,-2.55+d],[-1.6,-2.93+d]);
 }
 const jaw=1.05+.48*bass;
 poly(dark,[-.53,.19],[.79,-.09],[2.43,-.13],[1.26,.46],[2.24,jaw-.12],[2.53,jaw-.17],[2.24,jaw+.16],[.49,1.18]);
 line(gold,.18,[2.47,jaw-.18],[2.19,jaw+.1],[.71,.96],[-.29,.56]);
 for(const x of [1.05,1.34,1.66,2.05])poly(ivory,[x-.12,.12],[x+.1,.11],[x-.03,x>2?.61:.4]);
 poly(gold,[-.73,-.68],[.35,-1.36],[1.05,-1.05],[1.57,-.49],[2.17,-.46],[2.42,-.65],[2.74,-.29],[2.43,.16],[1.16,.24],[.27,.79],[-.7,.25]);
 poly(burn,[-.79,-.45],[.6,-.19],[1.33,.09],[.54,.59],[-.81,.83],[-.24,.41],[-1.24,.13]);
 poly(dark,[-.51,-.96],[.65,-.82],[1.41,-.37],[.67,-.22],[.22,-.37]);
 dot(.69,-.5,.21,'#74ffff');line(ivory,.134,[-1.41,-1.4],[.24,-1.02],[1.24,-.54]);dot(2.35,-.24,.108,dark);
 for(const side of [-1,1])line(ivory,.049,...Array.from({length:46},(_,i)=>[2.34+1.12*sin(5*i/45)-4.5*i/45,side*(.28+.054*i+.61*sin(i*.206+T*4)*i/45)]));
 g.restore();
}
host.save();host.globalCompositeOperation='lighter';host.filter='blur(12px)';host.globalAlpha=.28+.3*hit;
const k2=min(W/960,H/540);host.drawImage(f.layer,(W-960*k2)/2,(H-540*k2)/2,960*k2,540*k2);host.restore();

g.restore();
const scale=Math.min(W/960,H/540),bw=960*scale,bh=540*scale;
host.imageSmoothingEnabled=true;
host.drawImage(f.layer,(W-bw)/2,(H-bh)/2,bw,bh);
}finally{host.restore()}
}
