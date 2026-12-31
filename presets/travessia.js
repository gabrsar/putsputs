// @putsputs-sharp-canvas
// @putsputs-native-host-v1
// Travessia · Mundos em movimento
const {sin,cos,PI,abs,floor,min,max}=Math, tau=2*PI;
const wrap=(n,d)=>n-d*floor(n/d);
const clamp=n=>max(0,min(1,n)),lerp=(x,y,f)=>x+(y-x)*f;
const smooth=n=>clamp(n)**2*(3-2*clamp(n));
const ramp=(v,lo,hi)=>smooth((v-lo)/(hi-lo));
const H=900,W=p.width*H/p.height,tile=2100;
// The player includes the music multiplier in dt. Use one motion clock
// for the entire scene, including cloth, water and passing scenery. Gait
// and environmental effects already respond to the music independently.
const rhythm=a.rhythm||{},hostDt=max(0,a.dt??1/60);
const dt=rhythm.speed>0?hostDt/rhythm.speed:hostDt,audioDt=a.analysisDt??hostDt;
const t=s.time=(s.time??0)+dt;
const follow=(key,target,attack,release=attack)=>{
 const prev=s[key]??0;
 if(!dt)return prev;
 return s[key]=lerp(prev,target,1-Math.exp(-audioDt/(target>prev?attack:release)));
};
// Distinguish a new hit from sustained bass, even before tempo locks.
const bass=clamp(a.bass||0),body=follow('body',bass,.32,.38);
const impact=clamp(max((bass-body)*3.6,(rhythm.beatPulse||0)*2.6,(rhythm.onset||0)*1.2));
const pulse=follow('pulse',impact,.019,.18);
const energy=follow('energy',clamp(.72*bass+.45*(a.mid||0)+.32*pulse),.065,.44);
const high=follow('air',clamp((a.treble||0)*3.7),.035,.22);

// A scene is a camera shot. Never draw two bodies or two loads in the same frame.
// Chapter duration stays in real seconds across changes in playback speed.
const chapters=s.chapters??=[
 // plate, load, ground, fog, reflection, light, outerwear, trim, nominal seconds
 ['bruma','free','#090e13','#d5e1e6','#82939b','#d5f4ff','#171f23','#778082',48],
 ['bosque','free','#030d1b','#5ae2ed','#096484','#52eeff','#1f575d','#9afde0',51],
 ['forja','pack','#170e10','#f7b06c','#a74a26','#ff993f','#97512d','#ffc676',50],
 ['dunas','pack','#230f12','#ffd599','#be592b','#ffb55a','#a5744c','#ffdba7',49],
 ['jade','free','#101e23','#ffdeb1','#81b5ac','#ffbd77','#8c2830','#ffb786',55],
 ['frente','pull','#0c1117','#dda488','#476379','#ff8c46','#494b40','#d8a56d',50],
 ['orbita','pull','#182334','#e9f8ff','#7298b1','#9aefff','#9fadab','#e3ffff',51],
 ['neon','push','#08061b','#db548b','#552762','#20ddff','#263752','#47f5ff',50],
 ['fabrica','free','#12171e','#ffd274','#995732','#ff9433','#b56726','#ffcd58',54],
 ['salina','free','#29142f','#ffeea6','#603862','#ffe58d','#872442','#f99569',54],
 ['abissal','free','#031022','#a6faff','#09556d','#79fff1','#c4502b','#ffb656',52],
 ['dobras','free','#2a1931','#fff4d5','#975640','#ffd567','#195459','#80f5cb',50]
];
function generator(seed){
 return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}
const plant=a.presetParams?.factory;
const trip=plant?{...a.presetParams.journey,world:'fabrica',travel:'hold'}:a.presetParams?.journey??{};
const visible=trip.traveler!=='0';
const realDt=dt>0?audioDt:0;
const selectWorld=name=>chapters.findIndex(row=>row[0]===name);
const selection=selectWorld(trip.world);
if(s.world==null){
 const requested=typeof location==='undefined'?'':new URLSearchParams(location.search).get('world');
 s.world=selection>=0?selection:max(0,selectWorld(requested));
}
if(selection>=0&&s.selection!==selection){
 s.selection=selection;
 s.pending=selection;
}
s.age=(s.age||0)+realDt;
const span=chapters[s.world][8];
const drop=impact>.64&&(rhythm.energyTrend||0)>.025;
const hold=trip.travel==='hold'||trip.stay==='infinite';
const automatic=Number(trip.stay)>0?s.age>=Number(trip.stay):
 s.age>=span+3||(s.age>=span&&(impact>.45||energy<.09))||(s.age>=max(45,span-3)&&drop);
if(!s.cut){
 const manual=s.pending!=null&&s.pending!==s.world;
 if(manual||(!plant&&a.mouse?.clicked)||(!hold&&automatic)){
  let target=(s.world+1)%chapters.length;
  if(trip.travel==='shuffle'&&!manual){
   // Give each landscape a turn. Count the opening world in the first
   // tour and keep the last world away from the next opening.
   const seed=(a.seed??1337)+Math.imul((s.edits||0)+1,198721);
   if(!s.places?.length){
    const random=generator(seed);
    const places=chapters.map((_,i)=>i);
    if(!s.places)places.splice(s.world,1);
    for(let i=places.length-1;i>0;i--){
     const j=floor(random()*(i+1));
     [places[i],places[j]]=[places[j],places[i]];
    }
    if(places.at(-1)===s.world)[places[0],places[places.length-1]]=[places.at(-1),places[0]];
    s.places=places;
   }
   target=s.places.pop();
  }else if(trip.travel==='custom'){
   const list=(trip['journey-route']||'').split(',').map(selectWorld).filter(i=>i>=0);
   if(list.length>1)target=list[(list.indexOf(s.world)+1)%list.length];
  }
  if(manual||trip.travel!=='shuffle')s.places=null;
  if(manual)target=s.pending;
  const durations=[1.18,1.64,1.12,1.36,1.8,1.45,.9,1.2,1.92,1.56,1.73,1.48];
  let mode=(s.world+5*(s.lap||0)+2*floor((s.edits||0)/chapters.length))%durations.length;
  if(!visible&&mode===2)mode=10;
  if(mode===s.lastCut)mode=(mode+3)%durations.length;
  s.lastCut=mode;
  s.cut={mode,target,elapsed:0,duration:durations[mode]};
 }
 s.pending=null;
}
const cut=s.cut;
if(cut){
 cut.elapsed+=realDt;
 if(!cut.switched&&cut.elapsed>=cut.duration*.5){
  cut.switched=true;
  s.world=cut.target;
  s.edits=(s.edits||0)+1;
  if(!(s.edits%chapters.length))s.lap=(s.lap||0)+1;
  if(s.pending==null&&a.presetParams?.onWorld){
   s.selection=s.world;
   a.presetParams.onWorld(chapters[s.world][0]);
  }
  s.age=0;s.marks=[];s.layers=null;s.flock=null;
 }
 if(cut.elapsed>=cut.duration)s.cut=null;
}
const edit=cut?clamp(cut.elapsed/cut.duration):0;
const [id,worldJob,groundInk,fog,water,lit,outerwear,edgeTrim]=chapters[s.world];
// Carry acting and breath across landscape edits. A profile swap is masked at
// the next support, without resetting the cadence, the road or the soundtrack.
const action=trip.action||'auto',choice=trip.character||'male';
const actor=s.actor??={character:choice,action,age:0,fatigue:0,heat:0,cooldown:0,fade:0};
if(actor.action!==action){actor.age=0;actor.action=action;}
if(visible)actor.age+=realDt;
if(choice!==actor.character&&(!visible||!s.walk||s.walk.rest||s.walk.u<.36||actor.fade>0)){
 actor.fade=min(1,actor.fade+realDt*10);
 if(actor.fade>=1||!visible)actor.character=choice;
}else actor.fade=max(0,actor.fade-realDt*8);
const female=actor.character==='female',neutral=actor.character==='neutral',alien=actor.character==='alien';
// Profiles share targets, not bone lengths. The alien hock sits above its toe pad.
const thigh=alien?56:neutral?60:female?57:59,shin=alien?52:neutral?60:female?56:57;
const humerus=alien?46:neutral?44:female?41:42,forearm=alien?49:neutral?45:female?43:44;
const legSpan=thigh+shin,build=alien?.85:neutral?.89:female?.92:1;
const factory=id==='fabrica';
const strideEnergy=factory?0:energy;
// Keep the original copper suit by default. Distinct work jackets, helmets and
// fasteners make the other profiles legible even behind a sealed visor.
const cloth=!factory?outerwear:female?'#be4630':neutral?'#367585':alien?'#32766a':outerwear;
const trim=!factory?edgeTrim:female?'#ffd278':neutral?'#bcf1ff':alien?'#beffa8':edgeTrim;
const packet=+(action==='carry'&&(id==='dobras'||factory));
const job=action==='pull'||action==='push'?action:
 action==='carry'?(packet?'parcel':'pack'):worldJob;
const pack=+(job==='pack'),pull=+(job==='pull'),push=+(job==='push'),free=+(job==='free');
const effort=pack*.56+pull*.84+push+packet*.67;
// On a long stay, vary the spacing between glances and exertions
// without changing footfall, chapter duration or the order of a lift.
const phraseTime=wrap(s.age,54),repeat=floor(s.age/54)+(s.edits||0);
const beatTime=repeat&&!factory?phraseTime+
 2.1*sin(repeat*2.4+s.world)*sin(tau*phraseTime/54):phraseTime;
const phrase=(at,hold)=>ramp(beatTime,at,at+.85)*(1-ramp(beatTime,at+hold,at+hold+1.1));
const strain=follow('strain',effort*(phrase(7,2.4)+phrase(22,2.8)+phrase(38,2.1)),.31,.45);
const heave=follow('heave',effort*(phrase(8.1,1.2)+phrase(23.5,1.35)+phrase(39.2,1.1)),.23,.54);
const flats=id==='salina',deep=id==='abissal',paper=id==='dobras';
const special=flats||deep||paper;
const ground=flats?631:deep?747:paper?659:700;
const nativeScale=flats?.52:deep?min(1.51,W/323):paper?min(.86,W/525):min(1.22,W/(factory?520:437));
const scale=pull||push?min(nativeScale,W/(factory?690:465)):nativeScale;
// Keep the operator to the left so incoming waves have a long, visible approach.
const framing=W*lerp(factory?.25:.49,factory?.34:flats?.326:deep?.635:paper?.387:.49,ramp(W,490,1240));
// Leave the road coordinate untouched when changing jobs on a wide shot.
const cargoFrame=factory?framing:framing+105*(pull-push);
const center=!visible?W*.5:pull?min(W-scale*100,max(300*scale,cargoFrame)):
 push?max(114*scale,min(W-285*scale,cargoFrame)):framing;
// Road, equipment and crossings share an origin under the camera. Material
// changes are sampled at the boots, never picked anew on a beat.
const controls=plant??{};
const density=controls.density??1,attacks=controls.attacks??1,bots=controls.bots??1;
const events=controls.events??1,pollution=controls.pollution??1;
const millPitch=440,traction=.62,lane=millPitch/traction;
const districtSize=4,railInterval=7,stretchSize=2*railInterval;
// Each stretch has twelve different districts and two rail yards. Pick the
// opening once on entry, even when the URL keeps the same scenery seed.
function factoryRoute(){
 const visit=a.presetParams?.nextFactoryTrip?.()??s.edits??0;
 const seed=(a.seed??1337)^Math.imul(visit,198721);
 const origin=s.edits?Math.round((s.distance??0)/lane):0;
 const rail=2+floor(generator(seed)()*3);
 return {visit,seed,origin,rail,stretches:new Map()};
}
const worksState=factory?(s.works??={day:0,elapsed:0,nextCrash:0,shots:0,nextWave:4,
 logistics:0,defense:0,launch:0,route:factoryRoute()}):null;
if(!factory)s.works=null;
const route=worksState?.route;
function stretch(index){
 const cache=route.stretches;
 if(cache.has(index))return cache.get(index);
 const r=generator(route.seed^Math.imul(index,371993));
 const zones=['assembly','forest','mine','construction','frontier','smelter','refinery',
  'science','energy','defense','machining','waste'];
 const first=wrap(route.visit+index,3),nextOpening=zones[(first+1)%3];
 [zones[0],zones[first]]=[zones[first],zones[0]];
 for(let i=zones.length-1;i>1;i--){
  const j=1+floor(r()*i);
  [zones[i],zones[j]]=[zones[j],zones[i]];
 }
 zones.splice(route.rail,0,'rail');
 zones.splice(route.rail+railInterval,0,'rail');
 // Keep an entire district between a drill field and either tunnel.
 const mine=zones.indexOf('mine');
 if(zones[mine-1]==='rail'||zones[mine+1]==='rail')
  [zones[mine],zones[railInterval]]=[zones[railInterval],zones[mine]];
 const last=zones.length-1;
 if(zones[last]===nextOpening)[zones[last],zones[railInterval]]=[zones[railInterval],zones[last]];
 for(const i of cache.keys())if(abs(i-index)>1)cache.delete(i);
 cache.set(index,zones);
 return zones;
}
function district(i){
 if(!density)return 'forest';
 const block=floor((i-route.origin+1)/districtSize);
 const name=stretch(floor(block/stretchSize))[wrap(block,stretchSize)];
 if(density===1||block===0&&density>1)return name;
 const toss=generator(Math.imul(block,371993)^(a.seed??1337))();
 if(density<1&&toss>density)return 'forest';
 if(density>1&&name==='forest'&&toss<(density-1)*.45)return 'assembly';
 return name;
}
const railSpacing=railInterval*districtSize*lane,railOrigin=factory?(route.origin+districtSize*route.rail)*lane:0;
// The two central lots form an open approach between the loading cranes.
const railApproach=i=>wrap(i-route.origin,districtSize)<2&&district(i)==='rail';
function crossingAt(u){
 const crossing=railOrigin+railSpacing*Math.round((u-railOrigin)/railSpacing);
 return district(Math.round(crossing/lane))==='rail'?crossing:Infinity;
}
function pavement(u){
 const i=floor(u/lane+.5),zone=district(i);
 if(zone==='forest')return wrap(i,4)===3?0:2;
 if(zone==='waste'||zone==='mine')return 1;
 if(zone==='frontier')return 2;
 if(zone==='rail'||zone==='defense'||zone==='construction')return 6;
 if(zone==='smelter'||zone==='refinery')return 3;
 return wrap(i,3)===1?5:4;
}
const seam=105;
function pavementSpeed(u){
 const speeds=[.7,.85,1,1.3,1.4,1.5,1.5],start=floor(u/lane)*lane;
 return lerp(speeds[pavement(start)],speeds[pavement(start+lane)],
  ramp(u-start,lane*.5-seam,lane*.5+seam));
}
let footU=(s.distance??(W*.5-center))+center-W*.5;
if(factory){
 worksState.day+=realDt*(controls.cycle??1)/480;
 worksState.elapsed+=realDt*events;
 worksState.defense+=dt*attacks;
 worksState.nearTime=(worksState.nearTime??0)+dt;
 worksState.logistics+=dt*(.16+.07*energy);
 // A musical accent can accelerate ignition while the rocket is on its pad.
 const ignition=wrap(worksState.launch+12.4,16);
 worksState.launch+=dt*events*(1+pulse*ramp(ignition,1,2)*(1-ramp(ignition,2.35,2.52)));

 if(!visible||!events||!density){worksState.collision=null;worksState.danger=null;}
 if(worksState.collision){
  worksState.collision.age+=dt;
  const crash=worksState.collision;
  // Move the world once under the blackout, before the reconstruction starts.
  if(!crash.relocated&&crash.age>=1.75){
   footU=crash.u+districtSize*lane;
   s.distance=footU+W*.5-center;
   s.traction=pavementSpeed(footU);
   worksState.wave=null;worksState.remains=[];worksState.nextWave=4;
   if(worksState.sound){worksState.sound.bursts=[];worksState.sound.gust=-100;}
   crash.relocated=true;
  }
  if(crash.age>=3.75)worksState.collision=null;
 }
}
let collision=worksState?.collision;
const night=factory?ramp(-cos(tau*worksState.day),-.24,.62):0;
const surfaceSpeed=factory&&visible?pavementSpeed(footU):1;
const strideBoost=s.traction=factory?lerp(s.traction??1,surfaceSpeed,1-Math.exp(-dt*5)):1;
if(!s.walk&&action==='second')s.walk={index:0,u:0,rear:-16,front:16,next:48,cadence:1.18,rest:true};
const walk=s.walk??={index:0,u:0,rear:-42,front:42,next:126,cadence:1.62};
const pace=walk.pace??={auto:'walk',mode:'walk',intensity:0,run:0,stroll:0};
const accent=impact>.33&&impact>(s.previousHit||0)+.035&&t-(s.lastHit??-1)>.24;

// Sample four times per second. Keep music history across scene edits, never
// the geometry of the outgoing scene. Each window ends at the latest sample.
const history=s.score??={ring:new Array(720),head:0,count:0,elapsed:0,low:0,air:0,level:0,hits:0};
const sub=clamp(a.spectrum?.[2]??bass);
// Split a frame at the sampling boundary, including at 24/30 fps. The
// integrated spectrum is intentionally independent of the bright pulse envelope.
if(accent&&realDt>0)history.hits++;
let remaining=realDt;
while(remaining>1e-8){
 const portion=min(remaining,.25-history.elapsed);
 history.elapsed+=portion;remaining-=portion;
 history.low+=portion*(.58*bass+.42*sub);
 history.air+=portion*clamp((a.treble||0)*2.35);
 history.level+=portion*(.51*bass+.32*clamp(a.mid||0)+.17*energy);
 if(history.elapsed<.25-1e-8)break;
 const h=history;
 h.ring[h.head]={low:h.low/h.elapsed,air:h.air/h.elapsed,level:h.level/h.elapsed,hits:min(1,h.hits)};
 h.head=(h.head+1)%h.ring.length;
 h.count=min(h.ring.length,h.count+1);
 h.elapsed=h.low=h.air=h.level=h.hits=0;
 let low=0,air=0,level=0,hits=0,n=0;
 const avg=seconds=>{
  while(n<min(h.count,seconds*4)){
   const row=h.ring[wrap(h.head-1-n,h.ring.length)];
   low+=row.low;air+=row.air;level+=row.level;hits+=row.hits;n++;
  }
  return {low:low/n,air:air/n,level:level/n,hits:hits/n};
 };
 const recent=avg(2),bar=avg(9),region=avg(35),era=avg(150);
 // A two-second window rejects isolated kicks. Compare a swell with the
 // preceding landscape, with different thresholds for entering and leaving.
 const swell=clamp((recent.level-region.level)*3);
 const strength=rhythm.energy??max(recent.level,recent.low);
 // Smooth the decision on the fixed quarter-second clock as well. One
 // exceptional sample should not interrupt a stroll or a run.
 pace.intensity=factory?0:lerp(pace.intensity,clamp(.5*recent.level+.5*strength+.09*swell),.36);
 if(!factory&&h.count>=8){
  const hot=pace.intensity>=(pace.auto==='run'?.59:.70);
  // A quiet passage can cue a thoughtful pose while walking.
  pace.calm=h.count>=10&&recent.level>.01&&recent.level<region.level*.68&&
   pace.intensity<(pace.calm?.28:.18);
  pace.auto=hot?'run':'walk';
 }
 h.phrase={
  growth:clamp(.57*recent.level+.34*recent.hits+.27*bar.level),
  detail:clamp(recent.air+.19*bar.hits),mass:clamp(.64*bar.low+.33*region.low),
  climate:clamp(.58*region.level+.37*era.level+.14*era.hits),
  crest:clamp(2.6*(recent.level-region.level)+.58*recent.hits)
 };
}

// Select the gait independently from acting. Only deliberate sequences take
// control of a fixed pace. The musical director needs sustained context.
// Older links and Travessia routes may still request musical pacing.
const requestedPace=factory&&(!trip.pace||trip.pace==='music')?'walk':trip.pace??'music';
const live=visible&&requestedPace==='music'&&action==='auto';
const activeDt=visible&&!collision?realDt:0;
actor.cooldown=max(0,actor.cooldown-activeDt);
actor.heat=clamp(actor.heat+activeDt*(pace.intensity>.84?.24:-.44));
if(live&&!actor.cue&&!actor.cooldown&&free&&!cut){
 if(actor.heat>.98&&history.phrase?.crest>.28&&actor.fatigue<.76)actor.cue='escape';
 else if(actor.fatigue>.6&&pace.auto!=='run')actor.cue='recover';
 else if(pace.calm&&s.age>6&&s.age<9)actor.cue='think';
 if(actor.cue){actor.timer=0;actor.cooldown=24;}
}
if(!live)actor.cue=null;
if(actor.cue){
 actor.timer+=activeDt;
 if(actor.timer>({escape:14,recover:10,think:4})[actor.cue])actor.cue=null;
}
const acting=actor.cue||action;
const elapsed=actor.cue?actor.timer:actor.age;
const sceneTime=wrap(elapsed,acting==='escape'?16:acting==='recover'?12:acting==='contemplate'?13:8);
const beat=(start,end,edge=.4)=>ramp(sceneTime,start,start+edge)*(1-ramp(sceneTime,end-edge,end));
const escape=acting==='escape',catching=acting==='recover',second=acting==='second';
const gasping=catching?beat(2.25,8.7,.8):escape?beat(8.1,12.7,.8):second?beat(0,2.45,.6):0;
const reflective=acting==='contemplate'?beat(1.1,9.6,1.2):0;
const guard=acting==='fear'?(.58+.42*beat(1,4.5)):escape?beat(0,1.55):0;
const panic=acting==='despair'?.56+.44*beat(.6,4.9):escape?beat(.8,2.8):0;
const stumble=acting==='stumble'?beat(1.4,2.35,.27):panic*beat(1.73,2.52,.28);
const easingOff=acting==='relief'?beat(.35,6,1.35):escape?beat(11.4,14.75,.9):0;
const thought=follow('thought',+(acting==='think'),.37);
const weary=follow('weary',+(acting==='tired'),.42);
const fear=follow('fear',guard,.12,.36),despair=follow('frantic',panic,.18,.31);
const tripOver=follow('stumble',stumble,.06,.17);
const exhale=follow('release',easingOff,.26,.56);
const initialPace=requestedPace==='music'?pace.auto:requestedPace;
let intent=initialPace;
// A single transient must not switch a walk to a jog.
actor.jogTime=pace.intensity>.585?min(1, (actor.jogTime||0)+activeDt):0;
if(live&&pace.auto==='walk'&&(actor.jogTime>.68||pace.mode==='jog'&&pace.intensity>.56))intent='jog';
// Automatic gestures keep the chosen gait. Only an explicitly selected
// performance can slow the traveler down or bring them to a stop.
if(live){
 if(escape&&intent==='run'&&sceneTime>=2&&sceneTime<6.6)intent='sprint';
}else{
 if(acting==='think'||acting==='fear'||acting==='tired'||acting==='contemplate')intent='slow';
 if(acting==='despair')intent=sceneTime<3.7?'run':'jog';
 if(escape)intent=sceneTime<1.15?'walk':sceneTime<2?'run':sceneTime<6.6?'sprint':sceneTime<7.3?'jog':'walk';
 if(catching)intent=sceneTime<1.35?'run':sceneTime<1.85?'jog':'walk';
 if(second)intent=sceneTime<4?'walk':sceneTime<6?'jog':'run';
}
if(!free&&intent==='sprint')intent='run';
pace.mode=visible?intent:'walk';
const blend=1-Math.exp(-realDt/(intent==='walk'&&pace.run>.01?.20:.26));
pace.run=lerp(pace.run,+['jog','run','sprint'].includes(pace.mode),blend);
pace.stroll=lerp(pace.stroll,+(pace.mode==='slow'),blend);
pace.jog=lerp(pace.jog||0,+(pace.mode==='jog'),blend);
pace.sprint=lerp(pace.sprint||0,+(pace.mode==='sprint'),blend);
const run=smooth(pace.run),stroll=smooth(pace.stroll),jog=smooth(pace.jog),sprint=smooth(pace.sprint);
const demand=walk.rest?0:clamp(.06+.44*run-.23*jog+.48*sprint+.34*effort+.25*strain);
actor.fatigue=lerp(actor.fatigue,demand,1-Math.exp(-activeDt/(demand>actor.fatigue?4.3:7.8)));
const fatigue=actor.fatigue;
const pant=follow('pant',max(fatigue,weary*.76,gasping*(.77+.19*cos(sceneTime*1.44)),.62*run+.38*sprint),.39,2.45);
const rhythmLock=ramp(rhythm.confidence||0,.4,.84);
const bpm=rhythm.bpm||0;
// Lock only to beats in walking range. Halving a fast beat can
// otherwise turn an energetic section into a slow walking cadence.
const bpmStep=bpm>149?bpm/120:bpm/60;
const clockRatio=dt/max(.0001,audioDt);
const sync=requestedPace==='music'&&bpmStep>=1.5&&bpmStep<=2.3?
 (1-ramp(abs(clockRatio-1),.12,.37))*rhythmLock:0;
const targetRate=lerp(1.73-.38*effort+.32*strideEnergy,bpmStep/max(.75,clockRatio),sync);
const phaseError=bpm>149?0:wrap((rhythm.beatPhase||0)-walk.u+.5,1)-.5;
const normalRate=min(2.28,max(1.5-.38*effort,targetRate+sync*phaseError*(rhythm.phaseConfidence||0)*2));
const runningRate=3.39-.74*jog+.65*sprint-.89*effort+.09*strideEnergy;
const rate=lerp(lerp(normalRate,1.18-.16*effort,stroll),runningRate,run);
walk.cadence=lerp(walk.cadence,rate,1-Math.exp(-realDt*6));
// Schedule the last short step. Stop only at double support, never in flight.
const restAt=(id==='jade'?17:deep?12:24)+68*floor(s.age/68);
const nearOffset=1570+366*sin(s.world*1.73);
const clearView=abs(wrap((s.distance??0)*1.28-nearOffset+1245,2490)-1245)>132;
const canRest=requestedPace==='slow'&&visible&&free&&action==='auto'&&
 (!factory||!!plant&&!worksState.danger);
const scenic=+canRest*ramp(s.age,restAt-2,restAt)*(1-ramp(s.age,restAt+5,restAt+6.8));
const brake=live?0:catching?beat(1.55,8.48,.97):escape?beat(7.08,12.52,.96):second?1-ramp(sceneTime,1.94,2.63):
 acting==='contemplate'?beat(1.85,9.46,1.22):0;
const stop=max(scenic,brake);
const pause=visible&&!cut&&((canRest&&(walk.rest||clearView)&&s.age>restAt&&s.age<restAt+5)||brake>.82);
if(!pause)walk.rest=false;
const stepRate=walk.cadence*(factory?strideBoost**.83:1)*(1-stop*.42)*
 (action==='auto'?1:1-.19*weary-.21*fear+.18*tripOver);
if(!walk.rest&&!collision){
 walk.u+=dt*stepRate;
 while(walk.u>=1){
  walk.u-=1;walk.index++;
  walk.rear=walk.front;walk.front=walk.next;
  const step=lerp(lerp(93-26*effort+7*strideEnergy,69-13*effort,stroll),125-23*jog+17*sprint-36*effort,run);
  const length=step*(action==='auto'?1:1-.21*weary-.16*fear-.23*tripOver)*(factory?strideBoost**.17:1);
  walk.next=walk.front+lerp(min(118+25*run,length)+1.6*sin(2.4*walk.index),30,stop);
  // Keep pelvis targets in road coordinates. Lean into the stride while
  // pushing off, rather than reaching farther ahead with an extended shin.
  walk.start=walk.end??(walk.front+walk.rear)*.5;
  const ahead=lerp(.50,.28+.045*jog-.045*sprint,run);
  walk.end=walk.next-(walk.next-walk.front)*ahead;
  if(pause&&run<.15&&walk.front-walk.rear<73){walk.rest=true;walk.u=0;break;}
 }
}
const resting=follow('rest',walk.rest?1:0,.32,.29);
const folded=follow('folded',walk.rest?gasping:0,.26,.24);
const u=walk.u,phase=PI*(walk.index+u);
const load=sin(PI*u)**2;
// Two cleaned 120 Hz CMU gait cycles, normal and slow. Periodic cubic sampling
// retains the relative timing of hip rise, pelvic rotation, arm swing and heel roll.
// Joint data attribution and extraction notes in assets/travessia/README.md.
const cycles=s.cycles??=[{"roll":[-0.397,-0.157,-0.046,-0.009,-0.008,-0.012,-0.011,-0.006,-0.014,0.005,0.008,0.008,0.027,0.037,0.059,0.11,0.188,0.303,0.487,0.791,1.084,1.216,1.189,1.073,0.876,0.707,0.493,0.258,0.018,-0.216,-0.432,-0.546],
 "hip":[1.24,1.274,1.197,1.005,1.052,1.114,1.001,0.773,0.387,-0.104,-0.494,-0.88,-1.097,-1.218,-1.315,-1.364,-1.195,-0.865,-0.791,-0.612,-0.862,-1.015,-1.126,-0.96,-0.658,-0.342,0.011,0.443,0.779,1.142,1.567,1.915],
 "shoulder":[-2.017,-2.095,-2.286,-2.335,-2.155,-1.779,-1.327,-0.701,-0.391,-0.068,0.436,0.449,0.614,0.863,1.148,1.33,1.847,2.195,2.635,2.985,2.856,2.284,1.589,0.657,-0.142,-0.725,-0.994,-1.037,-1.038,-1.058,-0.869,-0.869],
 "arm":[-0.449,-0.462,-0.447,-0.419,-0.378,-0.317,-0.236,-0.158,-0.074,0.019,0.101,0.184,0.269,0.34,0.394,0.432,0.438,0.42,0.389,0.335,0.287,0.238,0.192,0.147,0.088,0.025,-0.052,-0.13,-0.21,-0.276,-0.336,-0.376],
 "fore":[-0.375,-0.395,-0.388,-0.346,-0.279,-0.193,-0.096,0.03,0.184,0.333,0.49,0.617,0.759,0.872,0.968,1.046,1.105,1.141,1.14,1.101,1.031,0.934,0.818,0.681,0.568,0.456,0.331,0.203,0.083,-0.034,-0.185,-0.247],
 "rise":[-2.204,-2.65,-2.455,-2.069,-1.096,0.087,1.38,2.275,2.755,2.373,1.768,1.163,0.751,-0.009,-0.72,-1.349],
 "drift":[0.0,0.652,1.631,2.492,2.86,2.702,2.379,1.744,1.259,0.433,-0.253,-0.783,-1.191,-1.427,-1.235,-0.759],
 "torso":[0.0133,0.0134,0.0165,0.0187,0.0221,0.0231,0.0224,0.0158,0.0039,-0.0008,0.0051,0.0045,0.0042,-0.0014,-0.0089,-0.0162,-0.0224,-0.0155,-0.0222,-0.0273,-0.0277,-0.0219,-0.0228,-0.0151,-0.0155,-0.0098,-0.001,0.005,0.0127,0.0153,0.018,0.0142],
 "neck":[-0.0335,-0.0374,-0.0495,-0.0477,-0.0435,-0.038,-0.0237,-0.0066,0.0109,0.0231,0.0202,0.028,0.031,0.0365,0.0383,0.0319,0.024,0.0135,0.0031,0.0011,-0.0056,0.0022,-0.0001,0.0029,-0.0005,0.0021,-0.002,-0.0004,0.0062,0.0036,0.0037,0.006]},{"roll":[-0.466,-0.257,-0.08,-0.011,-0.008,-0.006,-0.009,0.003,-0.002,0.006,0.009,0.014,0.019,0.028,0.049,0.069,0.112,0.196,0.335,0.568,0.86,1.09,1.041,0.916,0.756,0.564,0.283,0.035,-0.199,-0.372,-0.473,-0.449],
 "hip":[1.53,1.928,1.963,1.953,2.212,2.281,2.276,1.795,1.385,0.956,0.488,0.162,-0.184,-0.513,-0.992,-1.407,-1.68,-1.92,-1.954,-1.941,-2.247,-2.369,-2.184,-1.622,-1.113,-0.691,-0.338,-0.045,0.319,0.548,0.647,0.756],
 "shoulder":[-2.136,-1.569,-0.996,-0.814,-0.381,0.357,0.986,1.768,2.48,2.419,2.641,2.703,2.465,2.145,1.976,1.636,1.144,0.918,0.526,0.335,0.227,-0.521,-0.992,-1.704,-1.805,-2.103,-2.187,-2.145,-2.049,-1.877,-1.766,-1.681],
 "arm":[-0.348,-0.342,-0.321,-0.278,-0.228,-0.175,-0.107,-0.026,0.062,0.151,0.222,0.267,0.28,0.275,0.252,0.227,0.186,0.142,0.094,0.046,0.012,-0.027,-0.083,-0.149,-0.208,-0.263,-0.3,-0.33,-0.345,-0.359,-0.365,-0.363],
 "fore":[0.126,0.126,0.12,0.131,0.17,0.227,0.285,0.35,0.416,0.487,0.568,0.645,0.708,0.772,0.811,0.825,0.809,0.76,0.666,0.537,0.424,0.337,0.277,0.238,0.19,0.149,0.102,0.061,0.027,0.006,0.002,0.014],
 "rise":[-1.69,-2.029,-2.14,-1.465,-0.52,0.532,1.351,1.812,1.88,1.291,0.825,0.674,0.538,0.218,-0.258,-1.019],
 "drift":[0.0,1.219,2.575,3.921,4.669,4.628,4.072,3.172,2.162,0.964,-0.061,-0.788,-1.273,-1.547,-1.486,-1.012],
 "torso":[0.0154,0.0112,0.0067,0.004,0.0048,0.011,0.0089,0.0181,0.0176,0.0167,0.003,-0.0048,-0.0062,-0.0168,-0.0202,-0.0234,-0.03,-0.0404,-0.0458,-0.0537,-0.0507,-0.0387,-0.0231,-0.0082,0.0042,0.0162,0.03,0.0391,0.0424,0.0449,0.0377,0.0303],
 "neck":[-0.0191,-0.0252,-0.0314,-0.0443,-0.0469,-0.0503,-0.0424,-0.0361,-0.0265,-0.0138,0.0017,0.0126,0.0153,0.0164,0.0177,0.0196,0.0224,0.0143,0.0048,-0.0029,-0.0057,-0.0074,-0.0018,0.0077,0.0088,0.026,0.0331,0.0368,0.0228,0.0332,0.0315,0.0294]}];
const slow=follow('slow',clamp(1.1*effort+.2-strideEnergy*.41+stop+stroll),.48);
function sample(track,at){
 const n=track.length,i=floor(at)%n,x=at-floor(at);
 const a=track[(i+n-1)%n],b=track[i],c=track[(i+1)%n],d=track[(i+2)%n];
 return b+.5*x*(c-a+x*(2*a-5*b+4*c-d+x*(3*(b-c)+d-a)));
}
const gait=(name,at=(walk.index%2+u)*16)=>lerp(sample(cycles[0][name],at),sample(cycles[1][name],at),slow);
const transfer=u;
const position=lerp(walk.start??(walk.rear+walk.front)/2,walk.end??(walk.front+walk.next)/2,transfer);
// Integrate displacement so a resize or hiding the traveler cannot teleport the landscape.
const last=s.lastPosition??position;
s.lastPosition=position;
const distance=s.distance=(s.distance??(position*scale+W*.5-center))+
 (visible?(position-last)*scale:dt*(special?scale:1)*(128+48*strideEnergy));
const roadU=distance+center-W*.5;
const millOffset=distance*traction-W*.5;
if(factory&&visible&&events&&density&&!collision){
 // Arm the first crossing, then leave other crossings clear during cooldown.
 const u=crossingAt(roadU);
 if(worksState.danger&&(worksState.danger.u!==u||footU>u))worksState.danger=null;
 if(!worksState.danger&&worksState.elapsed>=worksState.nextCrash&&footU<u&&u-roadU<1550)
  worksState.danger={u};
 if(worksState.danger&&footU<=u&&roadU>=u){
  collision=worksState.collision={u,age:0};
  worksState.danger=null;
  worksState.nextCrash=worksState.elapsed+480+300*generator(walk.index)();
 }
}
const admire=stroll*(.49+.26*sin(.83*t)+.15*sin(.32*t))*(1-.52*effort);
const gazeUp=max(resting*(1-gasping)*(1-folded),admire,reflective,
 (.78-.28*effort)*(phrase(3.2,2.7)+phrase(13.5,2.1)+phrase(27.1,3.6)+phrase(41.5,2.4)));
const glance=follow('look',(factory&&worksState.wave&&acting==='auto'?0:1-run)*gazeUp*(1-max(thought,fear,weary,folded,reflective?0:brake)),.36,.46);
s.breath=(s.breath||0)+dt*(1.68+.72*effort+3.84*pant+.6*strain+.36*sin(t*2.85))*(1-.43*fear);
const breath=sin(s.breath)*(1+.92*pant)-.46*exhale;
// Heel and toe contacts live in road coordinates. During swing the ankle
// travels from the toe-off pivot to the next heel, clearing the ground.
function boot(active){
 const phaseInCycle=(u+(active?0:1))*16;
 let angle=gait('roll',phaseInCycle)*(.82-.12*effort)*(1-resting);
 const f=active?0:clamp((u-.198)/.802);
 let clearance=sin(PI*f)**2*(5.6+6*effort+4.5*cos(PI*f))+(f>0?3.7*sin(PI*f):0);
 let heel=active?walk.front:lerp(walk.rear,walk.next,smooth(f)*(1-.58*(1-f)));
 if(run>0){
  // Release the rear toe, fold the shank, sweep the foot beneath the
  // thigh and match ground velocity before contact. Adjacent steps share
  // the exact same pose at u=1 and u=0, even if the step lengths differ.
  const lift=ramp(u,.58+.13*jog-.07*sprint+.065*effort,1);
  const kick=1-.34*effort-.32*jog+.18*sprint;
  const anchor=active?walk.front:lerp(walk.rear,walk.next,ramp(u,0,.986));
  const roll=active?-.085+.085*ramp(u,0,.12)+1.04*ramp(u,.29,.94)
    :1.04+.25*ramp(u,0,.19)-1.375*ramp(u,.22,.88);
  const air=active?29*lift:(29+21*ramp(u,0,.26))*(1-ramp(u,.31,1))
    +9*ramp(u,.42,.71)*(1-ramp(u,.71,.97));
  angle=lerp(angle,roll,run);
  clearance=lerp(clearance,air*kick,run);
  heel=lerp(heel,anchor,run);
 }
 const pivot=angle<0?-9:23;
 return {x:heel-position+pivot*(1-cos(angle))+12*sin(angle),
  y:-clearance-pivot*sin(angle)-12*cos(angle),angle,heel,clearance};
}
const front=boot(true),back=boot(false);
const near=walk.index%2===0?front:back,far=near===front?back:front;
function joint(x,y,tx,ty,l1,l2,side){
 const dx=tx-x,dy=ty-y,d=max(.001,Math.hypot(dx,dy));
 const along=(d*d+l1*l1-l2*l2)/(2*d);
 const bend=side*Math.sqrt(max(0,l1*l1-along*along));
 return [x+(dx*along+dy*bend)/d,y+(dy*along-dx*bend)/d];
}
const hipX=gait('drift',u*16)*(.68-.45*run)*(1-resting)+2*resting+2*heave-1.8*effort-5*fear-6*folded;
const hipTurn=lerp(gait('hip')*1.6,2.8*cos(phase),run)*(1-resting);
function ankle(foot){
 if(!alien)return foot;
 const bend=.97+.19*load-.29*ramp(foot.clearance,0,30);
 return {x:foot.x-19*cos(bend),y:foot.y-19*sin(bend)};
}
const limit=(foot,x)=>ankle(foot).y-Math.sqrt(max(0,(legSpan-1)**2-(ankle(foot).x-x)**2));
const offsetY=116-legSpan-(alien?15:0)+4*weary+5*fear+10*tripOver+10*folded;
const walkHeight=-124+5.4*effort-gait('rise',u*16)*1.18*(1-resting)+(factory?0:1.34*pulse)+
 resting*(-1+breath*.8)+7*strain-6*heave;
const runHeight=-114+(7.4-2*jog+.8*sprint)*cos(tau*(u-.265))+4*effort+4*strain-3*heave;
const hipY=max(lerp(walkHeight,runHeight,run)+offsetY,limit(near,hipX+hipTurn),limit(far,hipX-hipTurn));
function knee(foot,side){
 const target=ankle(foot);
 return joint(hipX+side*hipTurn,hipY,target.x,target.y,thigh,shin,1);
}
const nearKnee=knee(near,1),farKnee=knee(far,-1);
// Retain the world position of each planted boot as the camera advances.
const marks=s.marks??=[];
const strike=walk.index!==s.lastStep;
if(visible&&(strike||accent)){
 const power=accent?impact:.18+.42*energy;
 const mark={x:front.heel,t,power,accent,step:strike,world:s.world};
 if(flats&&strike&&(s.lastStep!=null||!walk.rest)){
  // The leading foot landed partway through the frame. Keep its world
  // position and speed even after the next swing or a change of pace.
  mark.landing=t-min(dt,u/stepRate);
  mark.side=near===front?1:-1;
  mark.force=.88+.28*run+.12*sprint-.1*stroll;
 }
 marks.push(mark);
}
if(accent)s.lastHit=t;
if(!visible)marks.length=0;
s.previousHit=impact;s.lastStep=walk.index;
while(marks.length&&marks[0].t<t-1.65)marks.shift();

const music=history.phrase??{growth:energy,detail:high,mass:bass,climate:energy,crest:0};
// Bounded event tracks on the analysis clock. A predicted beat in silence
// must not fire a weapon, and a sustained chord only has one leading edge.
function factorySound(){
 const fx=worksState.sound??={time:0,previous:0,hit:-100,star:-100,gust:-100,
  volley:-100,bursts:[],flash:0,heat:0,shine:0,wind:0,serial:0};
 if(!realDt)return fx;
 const now=fx.time+=realDt;
 const mid=clamp(a.mid||0),air=clamp((a.treble||0)*3.7);
 const level=ramp(max(bass,mid,air),.035,.23);
 const transient=level*max(impact,clamp((air-high)*1.64));
 const hit=transient>.36&&transient>fx.previous+.04&&now-fx.hit>.26;
 fx.previous=transient;
 const bursts=fx.bursts??=[];
 while(bursts.length&&now-bursts[0].time>2.8)bursts.shift();
 if(hit){
  fx.hit=now;
  fx.flash=transient;
  if(!a.reducedMotion){
   if(attacks)fx.volley=now;
   if(events){
    const force=clamp(.55*transient+.32*bass+.25*mid+.24*air);
    bursts.push({time:now,origin:distance,count:Math.ceil(min(48,W/42)*force*force)});
   }
   if(events&&now-fx.gust>max(2.8,3.6/events)){
    fx.gust=now;fx.origin=distance;fx.serial++;
   }
   if(events&&transient>.64&&now-fx.star>max(5,10/events))fx.star=now;
  }
 }else fx.flash*=Math.exp(-realDt/.20);
 const smoothLight=(prev,value)=>lerp(prev,value,1-Math.exp(-realDt/(value>prev?.09:.56)));
 fx.heat=smoothLight(fx.heat,clamp(bass*.91+mid*.47));
 fx.shine=smoothLight(fx.shine,clamp(.84*air+.39*mid));
 const age=now-fx.gust;
 fx.wind=events&&!a.reducedMotion?ramp(age,0,.26)*(1-ramp(age,.26,2.5)):0;
 return fx;
}
const sound=factory?factorySound():null;
const wind=(a.presetParams?.windForce??1)*(follow('airflow',(a.presetParams?.journeyAmbientWind??.11)+.42*energy+.35*high+.48*pulse+.28*music.crest,.23,1.24)+(sound?.wind??0)*(a.presetParams?.journeySpatialWind??.79));
const gust=s.wind=(s.wind??0)+dt*(.31+wind*1.74);
const storm=follow('storm',clamp(.62*music.climate+.32*music.growth+.35*music.crest),3.8,7.4);
const wave=s.wave=(s.wave??0)+dt*(.54+wind+sub*.83);
function breeze(x,y){
 return wind*(.7+.27*sin(gust*1.7+x*.009+y*.003)+.16*sin(gust*3+x*.014-y*.022));
}

// Draw in logical units. Cache each visible stretch of the journey.
const view=p.drawingContext;
let c=view;
// Project each plane at its own depth. Keep all
// simulation coordinates fixed and project them only at draw time. Inverse
// bounds let a wide view bring whole tiles and stations in from both sides.
function projection(z,x,y){
 const tx=x-center*z,ty=y-ground*z;
 return {z,tx,ty,left:-tx/z,right:(W-tx)/z,bottom:(H-ty)/z};
}
function frameJourney(){
 // A held view repeats smoothly. Even a short chapter has time to settle
 // into its establishing shot and its close tracking shot.
 const length=34+2*(s.world%3),phase=wrap(s.age,length)/length;
 const move=ramp(phase,.055,.395)*(1-ramp(phase,.525,.9));
 const f=a.reducedMotion?(special?0:.41):move;
 const wide=ramp(W,480,1160);
 const far=deep?.5:special?1:lerp(.68,.49,wide);
 const close=flats?3.34:deep?1.51:paper?2.31:factory?1.24:1.83;
 const back=(pull?301:103)*scale,front=(push?272:109)*scale;
 // At maximum magnification the entire first target must still fit to
 // the right of a rifle or cart, even in portrait.
 const lead=factory?max(front,.95*(W-center)):front;
 const limit=W/max(back+lead,scale*(pull?426:push?408:292));
 const z=lerp(far,min(close,limit),f);
 const feet=deep?lerp(662,730,f)+35*z:lerp(special?ground:635,flats?735:paper?754:766,f);
 const drift=factory?-.125:flats?.045:deep?-.074:s.world%2?.056:-.068;
 let x=visible?max(back*z,min(W-lead*z,center+W*drift*f)):W*.5;
 if(flats||paper)x=max(center*z-W*(z-1),min(center*z,x));
 const road=projection(z,x,feet);
 const depth=1+f*(special?.38:factory?.14:.24);
 const landX=max(center*depth-W*(depth-1),min(center*depth,center+(x-center)*.35));
 const landY=deep?feet+35*(depth-z):special?ground+f*26:feet;
 const land=projection(depth,landX,landY);
 // Keep the hills high in the frame as the camera pulls back. The lamp
 // glow, production machinery, poles and belts all use the same projection.
 const mill=projection(lerp(.65,1.2,f),center+(x-center)*.62,feet);
 // Nearby silhouettes pass faster and move down past the foot line.
 const nearZoom=1+.58*f;
 const verge=projection(nearZoom,center+(x-center)*.55,828+(ground-828)*nearZoom+52*f);
 return {f,road,land,mill,verge};
}
const camera=frameJourney();
function beginPlane(layer){
 c.save();c.translate(layer.tx,layer.ty);c.scale(layer.z,layer.z);
}
function surface(w,h){
 const canvas=document.createElement('canvas');
 canvas.width=w;canvas.height=h;
 return canvas;
}
function gradient(y0,y1,...colors){
 const g=c.createLinearGradient(0,y0,0,y1);
 colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
 return g;
}
function oval(x,y,rx,ry,fill,tilt=0){
 c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,tilt,0,tau);c.fill();
}
function line(x,y,u,v,w,color){
 c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
}
function poly(color,...points){
 c.fillStyle=color;c.beginPath();c.moveTo(points[0],points[1]);
 for(let j=2;j<points.length;j+=2)c.lineTo(points[j],points[j+1]);
 c.closePath();c.fill();
}
function glow(x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
const forest=id==='bruma'||id==='bosque',rain=id==='frente'||id==='neon';
const city=id==='neon',coast=id==='frente';
const industrial=rain||id==='forja'||factory;
const mono=id==='bruma',snow=id==='orbita',temple=id==='jade',desert=id==='dunas';
const blue=mono?'#aecddd':id==='bosque'?'#41f7ff':'#309fff';
// Each trip has a continuous, reproducible coordinate system, even at negative x.
// Only the strips around the camera are retained. No background image files.
const routeSeed=(a.seed??1337)^Math.imul(s.world+1,183771)^Math.imul(s.lap||0,397783);
if(s.layers?.seed!==routeSeed)s.layers={seed:routeSeed,strips:new Map()};
const pal=s.layers;
// Notes are immutable spatial samples. Adjacent strips share anchors even if
// generated minutes apart. Retain a guard region for shadows and tree crowns.
const planes=special?[.085,.19,.36,.64,1,1.26]:[.036,.094,.182,.34,.435,1.28];
const archive=pal.notes??=planes.map(()=>new Map());
function note(cell,level){
 const notes=archive[level];
 if(!notes.has(cell))notes.set(cell,music);
 return notes.get(cell);
}
function relief(x,level){
 const u=x/226,i=floor(u);
 const h=n=>n.mass*91+n.climate*57+n.crest*27;
 return 27-lerp(h(note(i,level)),h(note(i+1,level)),smooth(u-i));
}
function pruneNotes(){
 for(let level=0;level<planes.length;level++){
  const center=distance*planes[level];
  for(const i of archive[level].keys())if(abs(i*226-center)>W*.5+2430)archive[level].delete(i);
 }
}

function salt(i,channel){
 let n=routeSeed^Math.imul(i,0x1f123bb5)^Math.imul(channel,0x54d2ba49);
 n=Math.imul(n^(n>>>16),0x7feb352d);
 n=Math.imul(n^(n>>>15),0x846ca68b);
 return (n^(n>>>16))>>>0;
}
function noise(x,channel){
 const i=floor(x);
 return lerp(salt(i,channel),salt(i+1,channel),smooth(x-i))/4294967296;
}
// Zenith, upper atmosphere, horizon, far ridge, middle ridge, near shore, sunlight.
const [sky,air,haze,farInk,midInk,shore,sun]={
 bruma:['#263042','#95a1ad','#faf8ed','#999ea7','#5b6573','#212b3b','#fffdf3'],
 bosque:['#070b34','#224592','#82ffe3','#3b65aa','#143965','#071a39','#8bfffc'],
 forja:['#342536','#b84d39','#ffc264','#a6513d','#653137','#2d1a2a','#fff0a2'],
 dunas:['#5f2b55','#ee6042','#ffcc75','#d66644','#a44037','#5a2133','#fff3b3'],
 jade:['#237780','#f3c38f','#ffefbe','#bd8e72','#538881','#183b42','#ff6541'],
 frente:['#0d1628','#474e5b','#f4b884','#73676a','#383e50','#1c2031','#ffdd98'],
 orbita:['#142348','#608ac1','#fff2e7','#8498b7','#486087','#27344d','#fffafa'],
 neon:['#060621','#40165a','#fc5b85','#913f86','#243662','#090d29','#ff487f'],
 fabrica:['#132432','#456267','#ffb55a','#86544b','#48383a','#18202a','#fff2a9'],
 salina:['#120f34','#9c568f','#ffbf80','#975674','#653256','#301b3d','#ffefa8'],
 abissal:['#2dc8cb','#0a566e','#7cfcf8','#09506b','#073354','#031325','#affff3'],
 dobras:['#101442','#654473','#ffaf7c','#b94d51','#74344c','#3d2436','#fff7c2']
}[id];
function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
function grain(size,r){
 const canvas=surface(size,size),ctx=canvas.getContext('2d'),pixels=ctx.createImageData(size,size);
 for(let i=0;i<pixels.data.length;i+=4){
  pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=r()*256;
  pixels.data[i+3]=255;
 }
 ctx.putImageData(pixels,0,0);return canvas;
}
// Build a drifting cloud bank from octaves of wraparound value noise.
function cloudBank(){
 const r=generator(salt(0,81)),canvas=surface(512,192),ctx=canvas.getContext('2d');
 const img=ctx.createImageData(512,192),d=img.data;
 const fields=Array.from({length:7},(_,i)=>{
  const n=6<<i,m=4<<i;
  return {n,m,v:Float32Array.from({length:n*(m+1)},()=>r()-.5)};
 });
 for(let y=0;y<192;y++)for(let x=0;x<512;x++){
  let f=0,k=1;
  for(const {n,m,v} of fields){
   const u=x*n/512,w=y*m/192,i=floor(u),j=floor(w)*n;
   const l=j+i,h=j+(i+1)%n,q=smooth(u-i);
   f+=k*lerp(lerp(v[l],v[h],q),lerp(v[l+n],v[h+n],q),smooth(w-floor(w)));
   k*=.56;
  }
  const i=4*(y*512+x);
  const glow=clamp(.39+f*1.65);
  d[i]=d[i+1]=d[i+2]=255*glow;
  d[i+3]=255*ramp(f,-.38,.13)*ramp(y,191,102)*ramp(y,0,39);
 }
 ctx.putImageData(img,0,0);
 return canvas;
}
function atmosphere(){
 rect(0,0,W,692,gradient(0,558,sky,air,haze));
 const x=W*(.5+.255*cos(s.world*4.1+routeSeed*.00013)-.18*sin((distance-pal.start)*.000086));
 const y=mono?203:city?233:snow?116:temple?166:245+sin(s.world)*56;
 const radius=snow?172:mono?65:temple?80:city?115:desert?121:61;
 if(city||snow||id==='bosque'){
  const r=generator(routeSeed);
  for(let j=0;j<380;j++){
   const sy=r()*345;
   rect(wrap(r()*W-distance*.016,W),sy,.4+r()*1.8,1.3,'#cffaff99');
  }
 }
 glow(x,y,505,sun+'80');glow(x,y,radius*1.6,sun+'b4');
 oval(x,y,radius,radius,gradient(y-radius,y+radius,sun,sun+(temple?'92':'12')));
 if(snow){
  oval(x-17,y-19,radius-4,radius-4,gradient(-45,286,sky,air+'77'));
  place(x,y,-.32);
  for(let i=0;i<13;i++){
   c.beginPath();c.ellipse(0,0,326+i*6,24+i*1.5,0,0,PI);
   c.strokeStyle='#e8fcff66';c.lineWidth=i===7?5:1;c.stroke();
  }
  c.restore();
 }
 if(city)for(let j=0;j<10;j++){
  const dy=9+j*10,w=Math.sqrt(radius**2-dy**2);
  rect(x-w,y+dy,w*2,1+j*.69,air+'b2');
 }
 c.save();
 for(let i=0;i<2;i++){
  const w=i?1472:2360;
  c.globalCompositeOperation=i?'screen':'multiply';
  c.globalAlpha=i?.13+.16*(1-storm):.31+.47*storm+(coast?.17:0);
  for(let u=-wrap(distance*.035+gust*(i?13:6)+i*741,w);u<W;u+=w)
   c.drawImage(pal.clouds,u,i?99+37*sin(t*.055):0,w+.6,i?308+146*storm:491+115*storm);
 }
 c.restore();
 // Volumetric shafts converge at the light source.
 const r=generator(routeSeed);
 c.save();c.globalCompositeOperation='screen';
 for(let j=0;j<23;j++){
  const u=x+(r()-.5)*1480+45*sin(t*.11+j),w=r()**3*130;
  poly(gradient(y,635,sun+'00',sun+'13',sun+'00'),x,y,u-w,650,u+w,650);
 }
 c.restore();
}
// A cross section in each plane's own coordinates. Geology always continues
// under the next ridge. The last two profiles are the bank and the road verge.
const chunk=768,waterline=flats?503:620;
const wet=forest||temple||coast||city||flats;
const planeX=level=>distance*planes[level]-W*.5;
const layerMaterial=level=>level===4?(industrial?'paving':snow?'snow':desert?'sand':'soil'):
 level===3&&wet?'bank':industrial?'bedrock':desert?'sandstone':snow?'ice':'soil';
function bank(u){
 return 654+12*(noise(u/196,879)-.5)+4*(noise(u/45,547)-.5)
  -(industrial?0:24*noise(u/416,683)**2);
}
function vergeY(u){
 return industrial?672:671+8*(noise(u/91,984)-.5)+3*(noise(u/15,595)-.5);
}
// Weathered cap rock, fluted faces, then a shallow talus apron. Features
// overlap in world space and ease into the surrounding sediment on both sides.
function canyon(x,level){
 const pitch=[583,722,916][level],cell=floor(x/pitch);
 let height=0;
 for(let i=cell-1;i<=cell+1;i++){
  const rand=k=>salt(i,710+level*20+k)/4294967296;
  const center=pitch*(i+.25+.5*rand(1));
  const w=104+rand(2)*170;
  if(abs(x-center)>w*1.84)continue;
  const record=note(floor(center/226),level);
  const blocks=1+floor(3*rand(4));
  for(let k=0;k<blocks;k++){
   const u=center+(k?(.42+.41*rand(8+k))*w*(k===1?1:-1):0);
   const half=w*(k?.48:1),side=x<u?-1:1;
   const d=abs(x-u)/half;
   if(d>1.55)continue;
   const width=.06+.43*rand(5+k),cliff=.058+.19*rand(12+k);
   const edge=width+(side>0?.05:-.03)*rand(16);
   const rock=ramp(d,edge+cliff,edge);
   const apron=ramp(d,1.54,edge*.65);
   const notch=noise(x/17,170+level)*.62+noise(x/6,180+level)*.38;
   const h=(81+126*rand(3)+46*record.mass)*(k?.38+.45*rand(13+k):1);
   const v=h*(.52*rock+.31*apron**2+.17*apron)-rock*(notch*15+9*sin(x*.024));
   height=max(height,v);
  }
 }
 return height;
}
function ridge(x,level){
 if(level===4)return vergeY(x);
 if(level===3)return bank(x);
 const base=[311,408,527][level]+relief(x,level),freq=[368,239,157][level];
 const key=level*30,v=x/freq;
 const n=noise(v,key)+.47*noise(v*2.25,key+1)+.23*noise(v*4.7,key+2)-.85;
 const rough=noise(v*11,key+3)*24+noise(v*27,key+4)*12+noise(v*73,key+5)*6-21;
 let y;
 if(industrial)y=base+96+96*n+rough*.54;
 else if(desert)y=[414,518,586][level]+.43*relief(x,level)+73*n+rough*.29-canyon(x,level);
 else if(temple)y=base+53+161*Math.tanh(2.4*n)+rough;
 else y=base+(snow?-15:64)+(snow?268:174)*n+rough*(snow?1.35:1);
 // Compress, rather than truncate, the low slopes as they reach the water.
 return y<560?y:560+53*Math.tanh((y-560)/53);
}
function footprint(u,width,level){
 const left=u-width*.5,right=u+width*.5;
 let high=Infinity,low=-Infinity;
 const count=max(4,Math.ceil(width/5));
 for(let i=0;i<=count;i++){
  const y=ridge(lerp(left,right,i/count),level);
  high=min(high,y);low=max(low,y);
 }
 return {left,right,high,low,slope:(ridge(right,level)-ridge(left,level))/width,material:layerMaterial(level)};
}
function silhouette(x0,x1,step,bottom,height){
 c.beginPath();c.moveTo(x0,bottom);
 for(let x=x0;x<x1;x+=step)c.lineTo(x,height(x));
 c.lineTo(x1,height(x1));c.lineTo(x1,bottom);c.closePath();
}
function mountain(start,level,color){
 // Extra profile samples let long shadows cross the canvas boundary.
 const profile=new Float32Array(chunk+316);
 for(let i=0;i<profile.length;i+=2)profile[i]=ridge(i-158+start,level);
 const at=x=>profile[x+158];
 c.save();
 silhouette(-2,chunk+2,2,648,at);c.fillStyle=color;c.fill();c.clip();
 if(desert){
  // Sedimentary layers are part of the rock, not independent horizontal lines.
  for(let j=0;j<90;j++){
   const y=j*7+4*noise(j,712);
   c.beginPath();
   for(let x=-8;x<=chunk+8;x+=8){
    const u=start+x;
    c.lineTo(x,y+5*sin(u*.004+y*.003)+noise(u/100,495)*3+noise(u/19,j)*2);
   }
   c.lineWidth=j%8?1:3.8;c.strokeStyle=j%3?'#5b1a221e':'#ffd39940';c.stroke();
  }
 }
 if(!industrial)for(let x=-126;x<chunk+40;x+=2){
  const u=start+x,y=at(x),delta=at(x+12)-at(x-12);
  const height=(18+noise(u/78,23)*168)*(.45+.55*noise(u/9,25));
  const ice=snow&&y<305+noise(u/66,45)*70;
  if(desert){
   const litSide=delta<0;
   const face=clamp(abs(delta)/43);
   c.globalAlpha=(.12+.58*face)*(.38+noise(u/13,234)*.62);
   const h=height*(.65+face);
   poly(litSide?'#ffb567':'#45152c',x,y-2,x+3,y-2,x+11,h+y,x+9,h+y);
   c.globalAlpha=.56;
   line(x,y,x+2,at(x+2),1.45,'#ffdc97');
  }else{
   poly(delta>1?(ice?'#effaffdc':haze+'2c'):color+'51',x,y,x+2.5,y,x+height*.39+1,y+height);
   if(ice&&delta<1)rect(x,y,2,height*.33,'#effaff75');
  }
 }
 c.restore();
}
// Opt in via ?travessia-debug=1 or the deterministic render harness.
// The overlay uses logical units before the camera transform, just like the art.
const debug=a.debugTerrain??(s.showTerrain??=(typeof location!=='undefined'&&
 new URLSearchParams(location.search).get('travessia-debug')==='1'));
const audit=debug?(s.audit??={errors:[],anchors:[],previous:new Map()}):null;
if(audit){audit.anchors.length=0;audit.species=null;audit.whale=null;}
function problem(message,key,u){
 if(!audit||audit.errors.length>=64)return;
 audit.errors.push({message,key,u,id,seed:a.seed??1337,time:t,distance});
}
function contact(kind,u,level,y,width,foot,allowed){
 if(!audit)return;
 const key=id+'/'+level+'/'+kind+'/'+Math.round(u*10000);
 const x=u-(level===5&&factory?millOffset:planeX(level));
 if(![x,y,foot].every(Number.isFinite))problem('invalid geometry',key,u);
 if(foot<y-.1)problem('gap below base',key,u);
 if(allowed&&!allowed.includes(id))problem('wrong biome',key,u);
 audit.anchors.push({key,kind,u,level,x,y,width,foot});
}
function diagnostics(){
 const next=new Map(),pad=120;
 c.save();c.font='12px monospace';
 beginPlane(camera.land);
 for(let i=0;!special&&i<5;i++){
  const color=['#ffabf0','#ffaa50','#f1fa74','#7bffeb','#8cff4b'][i];
  c.beginPath();
  for(let x=0;x<W+4;x+=4)c.lineTo(x,ridge(x+planeX(i),i));
  c.strokeStyle=color;c.lineWidth=1.2;c.stroke();
  if(i<3)for(let x=wrap(-planeX(i),chunk);x<W;x+=chunk)line(x,0,x,620,.9,color+'62');
 }
 if(wet)line(0,waterline,W,waterline,1.5,'#3cc6ff');
 c.restore();
 if(special){
  beginPlane(camera.road);
  line(camera.road.left,ground,camera.road.right,ground,1.6,'#7bffeb');
  c.restore();
 }
 const consecutive=audit.world===s.world&&audit.seed===routeSeed&&audit.w===W&&abs(distance-audit.distance)<pad*.5;
 for(const a of audit.anchors){
  const old=audit.previous.get(a.key);
  const onscreen=a.x>pad&&a.x<W-pad;
  if(consecutive&&onscreen&&!old)problem('late entry',a.key,a.u);
  if(consecutive&&old&&abs(a.x-old.x+(a.level===5&&factory?.62:planes[a.level])*(distance-audit.distance))>.05)problem('parallax drift',a.key,a.u);
  next.set(a.key,a);
  const layer=a.kind==='path'?camera.road:a.kind==='factory-pole'?camera.mill:camera.land;
  if(a.x<layer.left||a.x>layer.right)continue;
  beginPlane(layer);
  const color=a.foot+.1<a.y?'#ff3838':'#96ff6c';
  line(a.x-a.width/2,a.y,a.x+a.width/2,a.y,1.6,color);
  line(a.x,a.y-12,a.x,a.foot,1.6,color);
  if(a.width>=28){c.fillStyle='#090b19';c.fillText(a.kind+' '+floor(a.u),a.x-20,a.y-15);}
  c.restore();
 }
 if(consecutive)for(const [key,a] of audit.previous)if(a.x>pad&&a.x<W-pad&&!next.has(key))problem('early exit',key,a.u);
 Object.assign(audit,{world:s.world,w:W,seed:routeSeed,previous:next,distance});
 rect(W/2-193,59,386,24,'#111827eb');c.fillStyle='#f8fcff';
 c.fillText(id+' · '+(a.seed??1337)+' · x '+floor(distance)+' · '+next.size+' apoios · '+audit.errors.length+' alertas',W/2-184,76);
 c.restore();
}
function pine(x,y,h,color,r){
 const b=h*(.095+r()*.17);
 line(x,y,x,y-h,max(.7,h*.033),color);
 for(let j=1;j<=12;j++){
  const u=j/13,v=y-h*(1-.84*u),w=(.4+r()*.6)*u*b;
  poly(color,x,v-h*.21,x-w,v,x,v-h*.036,x+w,v+h*.026);
 }
}
function pagoda(x,y,h,color,r){
 const levels=3+floor(r()*4);
 place(x,y);c.scale(h/150,h/150);
 line(0,-141,0,-175,2,color);
 for(let i=0;i<levels;i++){
  const w=42-i*4,v=-150*i/levels;
  rect(-w*.55,v-150/levels,w*1.1,152/levels,color);
  for(let j=-1;j<=1;j++)rect(j*w*.29-2,v-17,4,8,'#ffc565');
  const a=v-150/levels;
  c.beginPath();c.moveTo(-w,a-7);c.quadraticCurveTo(-w*.6,a+5,0,a-21);
  c.quadraticCurveTo(w*.6,a+5,w,a-7);c.lineTo(w*.72,a+4);c.lineTo(-w*.72,a+4);
  c.fillStyle=color;c.fill();
  line(-w,a-8,-w*.55,a-5,1.4,'#ffca7a');
 }
 c.restore();
}
function tower(x,y,w,h,color,r,level){
 const top=y-h,light=city?(r()>.46?'#46f5ff':'#ff508e'):'#ffbe69';
 const shade='#090b1d',shadeX=x+w*(.54+.3*r());
 const style=floor(r()*5);
 rect(x,top,w,h,color);rect(shadeX,top,x+w-shadeX,h,shade+'56');
 const mast=x+w*(.31+r()*.34);
 if(style===1||style===3){
  for(let i=1;i<=3;i++){
   const height=(w*.13+3)*i;
   rect(x+i*w*.09,top-height,w*(1-i*.18),height,color);
   rect(x+i*w*.09,top-height,w*.12,height,shade+'45');
  }
 }else if(style===2){
  poly(color,x,top,x+w*.82,top-w*.32,x+w,top,x+w,top+6,x,top+6);
  line(x,top,x+w*.82,top-w*.32,1.3,light);
 }else{
  for(let j=0;j<3;j++)rect(x+4+j*w*.25,top-r()*9,w*.19,11,color);
  rect(x-3,top,w+6,5,color);
 }
 if(style===3||r()<.4){
  const z=top-24-r()*64-w*.29;
  line(mast,z,mast,top+1,2,color);line(mast-6,z+13,mast+6,z+13,1,color);
  glow(mast,z,10,light);rect(mast-1,z-1,2,2,'#fffde9');
 }
 const step=5+floor(r()*5),dy=step+(level===2?3:1);
 for(let j=top+7;j<y-dy;j+=dy){
  if(r()<.33)continue;
  for(let i=x+4;i<x+w-step;i+=step){
   if(r()<.56)rect(i,j,step*.59,style===2?dy*.63:2,r()<.27?light:air+'c5');
  }
 }
 if(style===4)for(let u=x+7;u<x+w-3;u+=11)rect(u,top,2.1,h,shade+'87');
 if(city&&level&&r()<.7){
  rect(x+1,top,2,h*.82,light);rect(x,top,w,2,light);
  if(w>46&&h>75){
   const u=x+w*.37;
   rect(u,top+11,22,min(96,h-16),shade);
   for(let j=0;j<min(7,floor((h-27)/9));j++)rect(u+3,top+16+j*9,4+r()*12,4,light);
   glow(u+11,top+45,54,light+'86');
  }
 }
}
function works(x,y,w,h,color,r){
 const top=y-h;
 rect(x,top,w,h,color);
 // A boiler and flue always share a service building.
 if(w>65&&r()<.64)stack(x+w*.75,top+3,70+h*(.22+.4*r()),color,r);
 if(r()<.55){
  const radius=w*.24;
  oval(x+radius,top+2,radius,radius*.43,color);
  rect(x,top,radius*2,h,'#11102034');
  for(let i=0;i<4;i++)rect(x,top+i*h*.22,radius*2,3,'#261422a3');
 }else{
  for(let i=0;i<4;i++)poly(color,x+w*i/4,top,x+w*(i+1)/4,top-14,x+w*(i+1)/4,top+1);
 }
 for(let j=0;j<4;j++){
  const z=top+13+j*16;
  if(z>y-5)break;
  for(let v=x+6;v<x+w-8;v+=9)rect(v,z,5,5,r()>.61?'#ffd587':'#170e184e');
 }
 const deck=top+h*.39;
 rect(x-3,deck,w+6,4,'#170e18b8');line(x-3,deck-12,x+w+3,deck-12,1,color);
 for(let k=0;k<=w;k+=12)line(x+k,deck,x+k,deck-12,1,color);
}
function stack(x,y,height,color,r){
 const w=height*.048+3;
 poly(color,x-w*1.37,y,x-w*.67,y-height,x+w*.67,y-height,x+w*1.37,y);
 rect(x-w,y-height-4,w*2,7,color);
 for(let j=1;j<=4;j++)rect(x-w,y-height+j*15,w*2,6,j%2?'#d97a4ba1':color);
 line(x+w*.23,y-height+2,x+w*.73,y,1.5,'#ffd39972');
 glow(x,y-height,18,'#ff8a27b7');
 for(let i=0;i<29;i++){
  const f=i/28;
  oval(x-f*133+r()*(f*40+4),y-height-7-f*81+r()*f*25,6+f*53,5+f*31,color+'22');
 }
}
// Each cell owns the whole feature, including its footing. Replay neighboring
// cells into the strip margins to keep crossings identical on both canvases.
function buildStrip(index,level){
 const start=index*chunk,canvas=surface(chunk+4,waterline),old=c;
 c=canvas.getContext('2d');c.translate(2,0);
 const color=[farInk,midInk,shore][level];

 if(debug)canvas.supports=[];
 const size=industrial?112:80;
 for(let j=floor((start-432)/size);!desert&&j*size<start+chunk+432;j++){
  const r=generator(salt(j,103+level)),u=j*size+r()*size*.61;
  const imprint=note(floor(u/226),level);
  const grove=noise(u/721,154+level);
  const density=clamp(.14+.46*grove+imprint.growth*.49+imprint.climate*.28);
  if(r()>density+(city?.22:0))continue;
  const x=u-start,y=ridge(u,level);
  function anchor(kind,v,width,surface,bottom){
   if(debug&&v>=start&&v<start+chunk)canvas.supports.push([kind,v,level,surface,width,bottom]);
  }
  if(factory){
   for(let k=0;k<4;k++)pine(x+k*17,y+17,23+92*r(),color,r);
  }else if(industrial){
   if(coast&&level!==0)continue;
   const h=(.45+.39*level)*(54+r()**2*(city?311:143))*(.77+imprint.mass*.5);
   const width=54+r()*93;
   const f=footprint(u,width,level),floorY=f.low+8;
   const z=f.high-h;
   if(city||coast)tower(x-width/2,floorY,width,floorY-z,color,r,level);
   else works(x-width/2,floorY,width,floorY-z,color,r);
   // Plinths extend to bedrock even on the downhill side.
   rect(x-width/2-3,f.high-3,width+6,floorY-f.high+4,color);
   rect(x-width/2-3,f.high-3,width+6,3,'#18102154');
   anchor('building',u,width,f.low,floorY);
  }else if(forest&&level>0){
   const root=y+9;
   anchor('tree',u,12,y,root);
   place(x,root);
   const z=.17+r()**1.5*(.35+.28*imprint.mass);
   c.scale((j%2?-1:1)*z,z);
   tree(r,!mono,color,mono?5:4);
   c.restore();
  }else if(temple&&j%6===0&&level>0){
   const h=65+r()*115;
   const f=footprint(u,h*.38,level);
   if(f.low-f.high<h*.43){
    const w=h*.19;
    rect(x-w,f.high-3,w*2,f.low-f.high+8,color);
    pagoda(x,f.high,h,color,r);
    anchor('pagoda',u,w*2,f.low,f.low+5);
   }
  }else if((level>0||temple)&&!mono){
   for(let i=0;i<12;i++){
    const v=u+r()*size;
    const root=ridge(v,level);
    pine(v-start,root+6,10+r()**2*(level===2?93:34),color,r);
    anchor('pine',v,3,root,root+6);
   }
  }
 }
 // Ground masks the buried geometry. Use a single depth gradient over
 // both, so a change of value cannot outline the bottom of a foundation.
 mountain(start,level,color);
 c.globalCompositeOperation='source-atop';
 if(!desert)rect(-2,0,chunk+4,620,gradient(level===0?175:350,670,haze+'00',haze+'27',haze+'87'));
 c.globalAlpha=[.49,.3,.14][level];
 rect(-2,0,chunk+4,620,gradient(0,620,haze+'60',haze));
 c.globalAlpha=.086;
 for(let v=0;v<620;v+=256)for(let u=-256;u<=chunk;u+=256)c.drawImage(pal.grain,u,v);
 c=old;return canvas;
}
// The shoreline actually ends the geometry. Reflections sample its upper
// side, starting with the very last row of the same world-space strip.
function reflection(canvas,x,width,y,depth){
 const n=Math.ceil(depth/3);
 c.save();
 for(let i=0;i<n;i++){
  const dy=i*3,f=dy/depth;
  const shift=(1+wind*5)*sin(3.9*wave+i*1.76)*f;
  const sample=6+(wind*2.4)*f;
  const bottom=canvas.height-2*dy;
  c.globalAlpha=.76-.49*f;
  c.drawImage(canvas,0,bottom-sample,canvas.width,sample,x+shift-abs(shift),y+dy,width+2*abs(shift),3.45);
 }
 c.restore();
}
function rings(x,y,width,color){
 c.save();
 for(let j=0;j<4;j++){
  const f=wrap(j*.25+wave*.29,1);
  c.globalAlpha=(1-f)*(.52+.29*energy);
  c.beginPath();c.ellipse(x,y+1.5*f,width+f*37,1+4*f,0,0,PI);
  c.strokeStyle=color;c.lineWidth=1.1;c.stroke();
 }
 c.restore();
}
function panorama(){
 pal.start??=distance;
 pal.grain??=grain(256,generator(routeSeed));
 pal.clouds??=cloudBank();
 atmosphere();
 pruneNotes();
 if(debug&&!pal.hasAnchors){pal.strips.clear();pal.hasAnchors=true;}
 const used=new Set();
 rect(0,waterline,W,95,gradient(620,704,wet?midInk:shore,groundInk));
 for(let level=0;level<3;level++){
  const offset=planeX(level);
  for(let i=floor(offset/chunk);i*chunk<offset+W+56;i++){
   const key=level+':'+i;
   used.add(key);
   if(!pal.strips.has(key))pal.strips.set(key,buildStrip(i,level));
   const canvas=pal.strips.get(key),x=i*chunk-offset;
   if(audit)for(const values of canvas.supports||[])contact(...values);
   const {a:scaleX,e:tx}=c.getTransform();
   const left=(Math.round(x*scaleX+tx)-tx)/scaleX;
   const right=(Math.round((x+chunk)*scaleX+tx)-tx)/scaleX;
   c.save();c.beginPath();c.rect(left,0,right-left,703);c.clip();
   // Clip on physical pixels, but keep subpixel motion inside each strip.
   c.drawImage(canvas,x-2,0);
   if(level===2&&wet)reflection(canvas,x-2,chunk+4,waterline,72);
   c.restore();
  }
  rect(0,96,W,524,gradient(96,620,haze+'00',haze+'0a',haze+'31',haze+(level===2?'56':'9c')));
 }
 for(const key of pal.strips.keys())if(!used.has(key))pal.strips.delete(key);
 if(!wet){
  for(let j=0;j<3;j++){
   const speed=.203+j*.047;
   const y=x=>{
    const u=x+distance*speed;
    return 539+j*40+53*noise(u/412,87+j)+9*noise(u/112,91+j);
   };
   silhouette(0,W,6,700,y);
   c.fillStyle=gradient(534+j*40,624+j*40,j===2?midInk:haze,midInk,shore);
   c.fill();
  }
 }else{
  rect(0,waterline,W,77,gradient(620,697,haze+'71',midInk+'6e',shore));
  line(0,620,W,620,1.4,haze+'b4');
  const r=generator(routeSeed);
  for(let j=0;j<320;j++){
   const y=r()*61;
   const x=wrap(r()*(W+105)-distance*(planes[2]+.001*y)+sin(wave*2+j)*(4+14*wind),W+105)-70;
   rect(x,620+y,(1+r()**3*56)*(.5+y*.012),.4+r()*1.3,j%4?haze+'66':shore+'72');
  }
 }
 // Sunbreak, storm front or mist drifting through the longer shots.
 const frontLight=.3+.23*sin(t*.085)+.32*music.crest;
 c.fillStyle=gradient(0,655,groundInk+'62',water+'00',fog+'4e');
 c.globalAlpha=frontLight;c.fillRect(0,0,W,680);c.globalAlpha=1;
 const skyX=(.49+.31*sin(s.world*5.2+2))*W-W*.055*sin(s.age*.022);
 c.save();c.globalCompositeOperation='screen';
 c.globalAlpha=.09+.19*energy+.24*pulse;
 glow(skyX,235,530,lit+'d0');
 c.fillStyle=gradient(335,657,fog+'00',fog);c.fillRect(0,335,W,345);
 c.restore();
 const r=generator(s.world+454);
 for(let j=0;j<12;j++){
  const x=wrap(r()*(W+1250)-distance*(.034+r()*.08)-gust*6,W+1250)-625;
  place(x,490+r()*184);c.scale(1,.07+.08*r());
  glow(0,0,300+r()*320,fog+'22');c.restore();
 }
}
// The foundry shares one drive shaft. One revolution advances the feed by one
// pallet, so the claw meets its load even when the music changes speed.
function cog(x,y,r,angle){
 place(x,y,angle);
 const metal='#242330';
 for(let i=0;i<12;i++){
  rect(-r*.103,-r*1.14,r*.206,r*.28,metal);
  rect(-r*.091,-r*1.12,r*.16,r*.14,'#957451');c.rotate(PI/6);
 }
 oval(0,0,r,r,metal);oval(0,0,r*.89,r*.89,'#a5744b');
 oval(0,0,r*.77,r*.77,'#312835');
 for(let i=0;i<6;i++){
  line(0,0,0,r*.79,r*.17,'#97674c');line(-r*.06,0,-r*.06,r*.76,1,'#e1bd7d');c.rotate(PI/3);
 }
 oval(0,0,r*.32,r*.32,metal);oval(0,0,r*.2,r*.2,'#bf905b');oval(0,0,r*.11,r*.11,metal);c.restore();
}
function mineral(x,y,r,iron,coal=false){
 place(x,y);c.scale(r,r);
 const shade=coal?'#1a171f':iron?'#364355':'#793526';
 const face=coal?'#322e39':iron?'#62889b':'#d67542';
 const light=coal?'#746976':iron?'#d5e0dc':'#ffcb85';
 poly('#1b1920',-1,0,-.96,-.59,-.67,-.78,-.46,-1.29,.22,-1.43,.68,-1.15,1,-.53,.8,0);
 poly(shade,-.94,-.11,-.83,-.57,-.52,-.76,.22,-1.36,.92,-.58,.76,-.09);
 poly(face,-.69,-.72,-.43,-1.22,.19,-1.37,.6,-1.06,.24,-.52,-.18,-.36);
 poly(light,-.6,-.79,-.39,-1.18,.12,-1.32,-.14,-1.02,-.31,-.66);
 poly('#221c2880',-.03,-.52,.12,-1.28,.36,-.63,.24,-.48);
 for(const [u,v,q] of [[-.57,-.29,.36],[.59,-.4,.34],[.12,-.2,.28]]){
  oval(u,v,q,q*.78,shade);poly(face,u-q,v,u,v-q,u+q*.73,v-.13,u+.04,v+.12);
  line(u-q*.64,v-.08,u-.03,v-q,.067,light);
 }
 c.restore();
}

// One station owns the ore from the preceding chute through the pickup.
// Its serial and material stay the same across both pitch boundaries.
function feed(index,drive,slot){
 const age=wrap(drive,1)+slot;
 const serial=index*5-floor(drive)+slot;
 return {x:-99+(age-2)*88,iron:serial%2===0};
}
function conveyor(y,drive,upper,W,millOffset,pitch=upper?110:88){
 c.save();c.beginPath();c.rect(0,y,W,31);c.clip();
 const dx=upper?-drive:drive;
 rect(0,y,W,31,'#171b27');
 rect(0,y+3,W,21,gradient(y+3,y+24,'#716b62','#494448','#2b2931'));
 rect(0,y+26,W,4,'#4e4341');
 for(let x=-wrap(millOffset,22);x<W+22;x+=22){
  oval(x,y+12,8,8,'#24212b');oval(x,y+12,3,3,'#927760');
 }
 for(let x=-wrap(millOffset-dx*pitch,22);x<W+22;x+=22){
  rect(x,y,20,4,'#8e8370');rect(x,y,17,1.3,'#ddc9a7');
  line(x,y+4,x+4,y+20,2,'#211e23');line(x+2,y+5,x+6,y+19,1,'#a6977e');
  rect(x,y+21,18,3,'#5d4b3c');
 }
 for(let x=-wrap(millOffset-dx*pitch,88);x<W+42;x+=88){
  const d=upper?-1:1;
  for(let j=0;j<2;j++){
   const u=x+j*10;
   poly('#ffc338',u,y+5,u+6*d,y+5,u+12*d,y+12,u+6*d,y+19,u,y+19,u+6*d,y+12);
  }
 }
 line(0,y+27,W,y+27,2,'#be6637');
 c.restore();
}
// Each four-lot workshop contains two complete furnace/assembler pairs.
// Pairing is relative to the route, including trips starting mid-landscape.
const recipes=[
 {plate:'iron',cost:2,item:'gear',count:1},
 {plate:'iron',cost:1,item:'stick',count:2},
 {plate:'copper',cost:1,item:'cable',count:2}
];
function isWorkshop(zone){
 return zone==='machining'||zone==='assembly'||zone==='construction';
}
function recipeAt(i,zone=district(i)){
 if(!isWorkshop(zone))return null;
 const lot=wrap(i-route.origin+1,districtSize);
 const first=i-lot%2;
 const stretchIndex=floor((first-route.origin+1)/(stretchSize*districtSize));
 const offset=zone==='construction'?1:0;
 const step=zone==='assembly'?-1:1;
 const recipe=recipes[wrap(offset+step*floor(lot/2)+stretchIndex,recipes.length)];
 return {first,recipe,assembling:i!==first};
}
// A plate leaves the furnace at .5, rides one revolution and enters the
// press half a turn later. The last plate in a batch releases the ram.
function batchTiming(cycle,recipe){
 const intake=cycle-1.5;
 const batch=(intake+.15)/recipe.cost;
 const loaded=wrap(floor(intake-.5),recipe.cost)+1;
 return {intake,batch,loaded:loaded===recipe.cost&&wrap(intake-.5,1)>=.35?0:loaded};
}
function product(index,cycle){
 return feed(index,cycle-1,2).iron?'iron':'copper';
}
function finishedBatch(x,y,recipe){
 if(recipe.item==='gear'){
  // Deep teeth and a dark bore keep the silhouette readable at road scale.
  place(x,y-17);
  for(let j=0;j<8;j++){
   rect(-5,-19,10,11,'#171820');rect(-3.5,-18,7,10,'#b5c6cd');
   rect(-3.5,-18,7,2,'#fff4d0');c.rotate(PI/4);
  }
  oval(0,0,14,14,'#242933');
  oval(0,0,12,12,gradient(-12,12,'#fff9e2','#b7c1c8','#5f727c'));
  oval(0,0,7,7,'#536071');oval(0,1,5,5,'#141622');c.restore();return;
 }
 if(recipe.item==='stick'){
  for(let j=0;j<recipe.count;j++){
   place(x-3+j*6,y-5-j*9,-.045);
   box(-22,-4,44,8,2,'#1d222b');
   rect(-21,-3,41,6,gradient(-3,3,'#e6fbff','#91aab8','#47596a'));
   oval(20,0,2.5,3,'#d7e7eb');c.restore();
  }
  return;
 }
 if(recipe.item==='cable'){
  for(let j=0;j<recipe.count;j++){
   const u=x-11+j*22;
   oval(u,y-11,12,12,'#3b1c1b');
   oval(u,y-11,10,10,gradient(y-21,y-1,'#ffe2a0','#f17734','#9d301b'));
   oval(u,y-11,7,7,'#973a1d');oval(u,y-11,5,5,'#ffc175');
   oval(u,y-11,3,3,'#331921');line(u+6,y-6,u+12,y-2,3,'#ffad5e');
  }
  return;
 }
}
function plateItem(x,y,kind){
 const iron=kind==='iron';
 box(x-20,y-13,40,13,2,iron?'#222f42':'#4d261f');
 rect(x-18,y-12,36,9,iron?gradient(y-12,y-3,'#fff7e0','#a7c9dd','#566d84'):
  gradient(y-12,y-3,'#ffd9a1','#d17043','#9b4126'));
 rect(x-17,y-8,34,1.6,iron?'#516172':'#7a3525');glow(x,y-6,24,'#ff782e6a');
}
function outputBelt(index,drive){
 const last=floor(drive-.5);
 for(let j=0;j<3;j++){
  const cycle=last-j,x=-56-110*(drive-.5-cycle);
  plateItem(x,372,product(index,cycle));
 }
}
// The same joint motion runs in reverse at the receiving end of a belt.
function plateArm(drive,kind,receiving=false){
 const phase=wrap(drive,1),swing=ramp(phase,0,.5)-ramp(phase,.57,1);
 const f=receiving?1-swing:swing;
 const x=lerp(94,-56,f),y=389-41*f-57*sin(PI*f);
 casing(30,343,62,47);vents(38,351,46,5);
 casing(61,391,67,27);rect(67,398,55,16,'#321c1a');
 const u=22+36*cos(PI*f),v=300-28*sin(PI*f);
 linkBar(20,381,u,v,17,'#55aab7');linkBar(u,v,x,y,12,'#55aab7');
 for(const [a,b,r] of [[20,381,14],[u,v,10],[x,y,8]])bearing(a,b,r,true);
 if(phase<.5)plateItem(x,y+24,kind);
 const gap=18+8*ramp(phase,.47,.53)*(1-ramp(phase,.92,1));
 for(const d of [-1,1]){
  line(x,y,x+d*gap,y+8,5,'#242226');
  line(x+d*gap,y+8,x+d*gap,y+21,5,'#242226');
 }
}
function workshop(i,cycle,cell){
 const {recipe,assembling}=cell;
 if(!assembling){
  // Ore arrives from below. Only this furnace feeds the adjacent press.
  casing(-42,594,84,38);
  place(-220,0);conveyor(600,cycle,false,193,0);c.restore();
  foundry(i,cycle,true,recipe.plate);
  casing(-220,541,34,90);vents(-215,552,24,5);
  place(212,0);
  conveyor(372,cycle-.5,false,204,0,140);
  plateItem(32+140*wrap(cycle-.5,1),372,recipe.plate);
  strut(-17,405,258,405,11);
  strut(-17,463,41,405,10);strut(258,463,200,405,10);
  for(const x of [41,200])bearing(x,405,7);
  c.restore();
  place(188,0);c.scale(-1,1);plateArm(cycle,recipe.plate);c.restore();
  return;
 }
 const {intake,batch,loaded}=batchTiming(cycle,recipe);
 assembler(wrap(batch+.36,1),recipe);
 plateArm(intake,recipe.plate,true);
 // Lit slots show plates already accepted, including the first of two
 // during the gear cycle. The press clears them as the batch leaves.
 for(let j=0;j<recipe.cost;j++){
  const x=67+j*42;
  rect(x,419,39,9,'#15171d');
  if(j<loaded)
   rect(x+2,420,35,6,recipe.plate==='iron'?'#b6e8ff':'#ff9d46');
 }
 // Return the finished batch on the lower belt to a covered output.
 casing(-42,594,84,38);
 place(-276,0);
 conveyor(600,batch-.5,true,244,0);
 for(let j=0;j<2;j++){
  const x=177-110*(wrap(batch-.5,1)+j);
  if(x>0)finishedBatch(x,600,recipe);
 }
 casing(-24,550,60,82);vents(-14,563,38,6);c.restore();
 inserter(i,batch,recipe);
}
// Service details sit around the working hatch so the claw can still
// disappear behind its lip. Each model has a different thermal circuit.
function furnaceFace(model){
 const dark='#191920',rust='#8a4937';
 for(const x of [49,155]){
  strut(x,561,x-7,591,14);bearing(x,559,7);
 }
 hardware(73,598,117,22);
 if(model===1){
  box(39,385,164,85,13,dark);box(43,389,156,75,9,gradient(389,464,'#887d73','#484443','#30323b'));
  for(const u of [60,102]){
   strut(u,405,u,326,24,'#646261','#b8b6af');
   oval(u,325,13,5,'#2a2728');rect(u-15,338,30,5,'#26262d');
   vents(u-14,381,28,5,7);
  }
  for(let j=0;j<3;j++){
   const y=401+j*23;
   strut(127,y,189,y,19,'#787981','#dfe0da');rect(139,y-9,4,16,rust);
  }
  strut(194,410,194,527,13);bearing(194,522,11);
  box(57,463,107,71,10,dark);
  box(62,468,97,57,8,gradient(468,523,'#c75026','#802216','#431919'));
  for(let i=0;i<4;i++){
   const x=74+20*i;
   line(x,477,x,510,6,'#ffdc54');line(x,510,x+10,510,6,'#ffdc54');
   line(x+10,510,x+10,477,6,'#fff6ae');
  }
  glow(110,498,52+25*pulse,'#ff561c99');vents(80,541,57,4,7);
 }else{
  casing(166,326,28,165,'#795841','#dc9e67');
  for(const y of [341,407,469])flange(161,y,38);
  strut(178,345,131,345,14,'#83644c');bearing(179,346,9);
  if(model===0){
   for(const u of [77,104])strut(u,400,u,446,12);
   strut(95,412,145,412,12);bearing(144,412,9);
   vents(153,532,38,5);
  }else{
   for(const d of [-1,1]){
    const x=99+d*34;
    strut(x,420,x+d*16,491,10);bearing(x,422,7,true);
   }
   strut(94,308,146,308,17);bearing(95,308,12);
   rect(64,479,88,35,'#bf3416');
   rect(67,483,83,27,gradient(483,510,'#c14512','#ffba2a','#fff5b1'));
   for(let k=0;k<6;k++){
    const u=74+13*k;
    poly('#ffec7c',u,508,u+4,497-8*sin(t*7+k*5),u+9,508);
   }
   glow(108,503,53,'#ffa034ae');
  }
 }
 for(const x of [60,158])for(const y of [466,525])bearing(x,y,3.6);
 worn(75,536,118,58,.77);
}
function assemblyHead(z,hydraulic,paint,rim){
 const dark='#19191c';
 // Crosshead slides on guide rails and drives the ram below.
 box(34,329,156,81,9,dark);
 for(const x of [43,169]){
  casing(x,317,12,98,paint,rim);
  for(const v of [334,382])flange(x-3,v,18);
 }
 const q=108+34*cos(z*tau);
 strut(51,353,172,353,14);strut(51,389,172,389,9);
 casing(q-14,337,28,46,paint,rim);bearing(q,349,9);
 strut(q,372,105,416,12);bearing(q,372,7);
 if(hydraulic){
  cable(154,323,q,347,70,7,dark);
  strut(27,390,27,482,14);strut(27,390,50,358,14);
  bearing(27,390,8);bearing(28,481,9,true);
 }else{
  strut(151,324,151,378,17);bearing(151,377,14);
  strut(67,328,67,369,13);bearing(67,368,8);
 }
 for(const d of [-1,1]){
  const x=111+78*d;
  strut(x,543,x+9*d,583,22,paint,rim);
  strut(x,406,x+10*d,465,16,paint,rim);
  bearing(x,411,8);bearing(x,549,7);
 }
 for(let i=0;i<5;i++){
  const x=43+i*29;
  rect(x,565,27,32,gradient(565,597,rim,paint,'#262831'));
  bearing(x+6,571,3);rect(x+4,589,19,3,dark);
 }
 worn(41,561,146,35,.85);
}

function assembler(z,recipe){
 const {item}=recipe,hydraulic=item==='gear';
 const steel='#20212c',paint=hydraulic?'#738331':item==='cable'?'#a34b29':'#345777',rim=hydraulic?'#bebe66':item==='cable'?'#ffb762':'#7f9fbc';
 // Braced housing, coolant loop, counter-rotating gears and stamping ram.
 box(21,390,186,235,8,steel);
 box(28,398,169,186,6,gradient(398,584,paint,'#303434',paint));
 for(const x of [34,181]){
  rect(x,399,10,167,paint);rect(x,399,3,166,rim);
  for(let j=0;j<5;j++)oval(x+5,410+j*37,3,3,steel);
 }
 for(const x of [57,80]){
  line(x,415,x,316,15,steel);line(x-2,410,x-2,316,5,'#b6815c');
  for(const y of [338,367,394])rect(x-10,y,20,6,steel);
 }
 if(hydraulic){
  // Oil reservoir with two pressure cylinders and a drive wheel.
  box(39,278,134,69,13,steel);
  box(44,283,123,57,9,gradient(283,340,rim,paint,'#393d28'));
  for(const u of [62,134]){
   rect(u,279,10,66,steel);rect(u+2,281,2,61,'#8c7662');
   rect(u-3,340,16,59,steel);rect(u+1,348,6,48,'#c9bb9c');
  }
  cog(103,316,24,-z*tau);
 }else{
  box(37,294,146,42,7,steel);
  rect(42,299,136,6,rim);rect(42,306,136,21,paint);
  for(let k=0;k<8;k++)rect(49+k*10,309,6,15,steel);
  rect(142,311,27,8,'#79ffde');
  box(104,329,68,61,4,steel);
  for(let j=0;j<5;j++)rect(110,338+j*10,56,4,paint);
 }
 box(50,413,123,116,5,steel);
 cog(76,443,26,z*tau);cog(128,434,24,-z*tau+.26);
 const ram=458+28*ramp(z,.06,.35)*(1-ramp(z,.37,.65));
 rect(96,444,17,ram-444,'#bdcfd1');rect(99,444,4,ram-444,'#ffffff');
 box(74,ram,61,11,2,paint);rect(77,ram+8,55,3,rim);
 for(const x of [25,164]){
  casing(x,433,22,104,'#675543');
  for(let v=448;v<=523;v+=32)flange(x-3,v,28);
 }
 for(const d of [-1,1])cable(110+d*42,397,110+d*66,467,67,6,'#17171f');
 rect(61,497,93,19,'#1f8ba5');rect(63,507,90,8,'#bffff1');
 glow(104,506,53+24*pulse,'#45faffab');
 for(let j=0;j<5;j++)rect(39+j*18,545,11,7,j<=energy*5?'#60ffd0':'#426162');
 vents(42,568,78,4);
 worn(30,401,163,183);
 for(const d of [0,1])worn(41+d*67,301,70,24);
 assemblyHead(z,hydraulic,paint,rim);
 if(item==='cable'){
  for(const x of [64,148]){
   oval(x,354,26,26,steel);oval(x,354,21,21,'#db7842');
   for(let j=0;j<5;j++){
    const a=z*tau+j*tau/5;
    line(x,354,x+20*cos(a),354+20*sin(a),4,'#8f4026');
   }
   bearing(x,354,9);
  }
  line(64,333,148,333,3,'#ffbf71');
 }else if(item==='stick'){
  for(let j=0;j<3;j++)strut(56,343+j*13,159,343+j*13,7,'#829cac','#f2ffff');
 }
 // A backlit product sample identifies the tooling between batches.
 casing(24,240,165,55,paint,rim);
 box(34,246,144,42,5,steel);
 for(const d of [-1,1])vents(90+d*44,255,27,5);
 place(106,287);c.scale(1.17,1.1);finishedBatch(0,0,recipe);c.restore();
 rect(60,510,91,8,steel);rect(64,511,83,3,'#95fded');
}
function furnace(index,z,h,model){
 const metal='#22212b',edge='#a25932';
 const r=generator(salt(index,398));
 // Boiler, firebox, service pipes and steam.
 for(let j=0;j<17;j++){
  const f=wrap(j/17+t*.31+index*.37,1);
  c.globalAlpha=min(.6,pollution*(.25+.14*energy))*(1-f);
  glow(139-113*f+sin(9*f+t+index)*f*45,h-160*f,26+f*69,'#fff2c8');
 }
 c.globalAlpha=1;
 rect(123,h,32,492-h,metal);rect(127,h,10,487-h,edge);
 for(let j=h;j<427;j+=34)rect(119,j,40,7,metal);
 rect(71,424,136,251,metal);
 casing(43,412,33,188,'#795541');
 for(let j=0;j<4;j++)flange(40,432+42*j,39);
 conduit(60,442,108,442,11);
 rect(84,434,113,155,gradient(434,589,'#bb7449','#573834','#392d32'));
 for(const x of [74,197]){
  rect(x,434,7,158,edge);rect(x,436,2,155,'#ecaa69');
  for(let j=0;j<6;j++)oval(x+3,441+j*28,2,2,metal);
 }
 box(49,456,117,85,12,metal);
 box(52,459,111,79,11,gradient(459,538,'#eea059',edge,'#532d25'));
 for(let j=0;j<6;j++)line(96+j*18,440,96+j*18,554,9,metal);
 box(58,461,101,77,9,metal);box(67,472,82,52,6,'#b72b15');
 rect(70,481,75,39,gradient(481,520,'#ed4b13','#fff3a0'));
 for(let i=0;i<4;i++){
  const u=78+i*17;
  line(u,482,u,511,7,'#972915');line(u,483,u,510,4,'#fff080');
  line(u,510,u+9,510,4,'#fff080');line(u+9,510,u+9,480,4,'#ffce31');
 }
 glow(110,500,67+52*pulse,'#ff8d19a7');
 for(let j=0;j<15;j++){
  const f=wrap(j/15+gust*.33,1);
  const x=119-65*f+24*sin(4*j+f),y=488-f*(82+r()*51);
  c.globalAlpha=sin(PI*f);
  line(x,y,x+2,y+3+7*pulse,1.5,'#ffe17e');
 }
 c.globalAlpha=1;
 oval(116,563,21,21,metal);oval(116,563,16,16,'#f6dca2');
 line(116,563,108+16*energy,551,3,'#b31f12');
 for(let j=0;j<5;j++){
  rect(80+j*23,424,10,6,j<=energy*5?'#bdfeca':'#516658');
 }
 if(model===1){
  rect(36,320,25,231,metal);rect(41,320,7,228,edge);
  for(let j=0;j<6;j++)rect(32,332+j*38,33,6,metal);
  line(47,325,130,325,16,metal);line(47,322,130,322,3,edge);
 }
 if(model===0){
  // Copper air receiver with riveted bands.
  const g=c.createLinearGradient(66,0,133,0);
  for(const [v,col] of [[0,metal],[.36,'#db8547'],[.8,'#69362a'],[1,metal]])g.addColorStop(v,col);
  box(66,285,67,137,26,g);
  for(let j=0;j<3;j++){
   rect(63,310+j*41,73,8,metal);rect(65,310+j*41,70,1,'#e79d4b');
   for(let m=0;m<6;m++)rect(69+m*11,313+j*41,3,2,'#bc9677');
  }
  for(const u of [77,115]){rect(u,413,11,15,metal);rect(u+1,413,2,13,edge);}
  rect(93,261,13,26,metal);rect(82,257,35,7,metal);
  line(100,246,100,271,4,metal);line(91,246,109,246,4,'#ca4426');
 }else if(model===2){
  // Reciprocating press powered by the same shaft as the conveyor.
  rect(67,305,65,22,metal);rect(71,308,58,4,edge);
  const v=344+28*sin(z*tau)**2;
  rect(91,326,17,v-326,'#d4af77');rect(81,v,38,16,metal);
  for(const u of [71,121])rect(u,327,6,102,metal);
  rect(67,388,65,33,metal);
  for(let i=0;i<5;i++)line(71+i*11,405,78+i*11,391,4,'#fcaa2b');
  glow(99,388,47,'#ff8f24ac');
 }
 worn(77,428,119,159,.69);
 worn(126,h,27,412-h);
 furnaceFace(model);
 if(model!==1){cog(183,446,24,z*tau);cog(152,420,16,-z*tau*1.5);}
}
function foundry(index,drive,first,plate){
 const metal='#22212b',edge='#a25932';
 const model=salt(index,732)%3;
 furnace(index,wrap(drive+index*.37,1),254+salt(index,324)%100,model);
 // The chute covers the first few pixels of travel. Both rocks slide out
 // from under it, without changing size or switching color at the claw.
 c.save();c.beginPath();c.rect(first?-220:-259,566,first?151:190,34);c.clip();
 for(let slot=0;slot<2;slot++){
  const ore=feed(index,drive,slot);
  mineral(ore.x,600,16,plate?plate==='iron':ore.iron);
 }
 c.restore();
 poly(metal,138,521,209,521,198,600,145,600);
 rect(145,529,56,19,edge);rect(151,555,45,44,metal);
 for(let i=0;i<5;i++)line(151+i*9,545,158+i*9,531,4,metal);
 rect(151,566,41,31,'#10111a');rect(152,565,40,4,edge);
 rect(150,571,6,29,metal);rect(188,571,7,29,metal);
 rect(56,518,91,8,metal);rect(59,518,85,2,'#ffcf67');
 inserter(index,drive,null,plate);
}
// The base lies between the two tiles. The telescoping end follows a
// half-turn over the pedestal, with a short dwell at the input hatch.
function inserterPose(index,drive){
 const phase=wrap(drive,1),release=.41+.074*(salt(index,732)%3);
 const f=ramp(phase,0,release)-ramp(phase,release+.085,1);
 const pickup=feed(index,floor(drive),2);
 const angle=PI*(1-f);
 const x=lerp(pickup.x,104,(1+cos(angle))*.5);
 const y=574-94*f-106*sin(angle);
 const elbowX=x*.49-19*sin(angle),elbowY=lerp(495,460,f)-33*sin(angle);
 const gap=13+10*ramp(phase,release-.015,release+.046)*(1-ramp(phase,.91,1));
 const drop=ramp(phase,release+.008,release+.083);
 return {x,y,elbowX,elbowY,gap,drop,carrying:phase<release+.083,iron:pickup.iron};
}
function linkBar(x,y,u,v,width,paint){
 const span=Math.hypot(u-x,v-y);
 place(x,y,Math.atan2(v-y,u-x));
 box(-5,-width/2,span+10,width,4,'#201f20');
 rect(1,-width*.36,span-2,width*.72,gradient(-width*.36,width*.36,'#ffe2a2',paint,'#643b1c'));
 rect(5,-3,span*.57,6,'#2e2a24');rect(6,-2,span*.56,2,'#ded7bd');
 line(3,width*.59,span-4,width*.59,4,'#17161b');
 line(10,width*.59,span*.66,width*.59,2,'#cbbba0');
 for(const q of [9,span-10])rect(q,-width*.44,4,width*.83,'#2c241dc9');
 c.restore();
}
// The product arm picks from the press and opens over the return belt.
function outputPose(batch){
 const phase=wrap(batch,1),f=ramp(phase,0,.5)-ramp(phase,.58,1);
 const x=lerp(104,-99,f),y=480+94*f-89*sin(PI*f);
 const gap=21+9*ramp(phase,.47,.53)*(1-ramp(phase,.91,1));
 return {x,y,elbowX:x*.48,elbowY:458+36*f-30*sin(PI*f),gap,carrying:phase<.5};
}
function inserter(index,drive,recipe,plate){
 const pose=recipe?outputPose(drive):inserterPose(index,drive);
 const {x,y,elbowX:u,elbowY:v,gap,drop,carrying,iron}=pose;
 const dark='#1b1a1c',yellow='#e99d19';
 poly(dark,-42,599,-31,569,-19,550,19,550,31,569,42,599);
 casing(-28,564,56,28,'#806643','#b3a07b');flange(-41,589,82);
 for(let i=-2;i<=2;i++)line(i*11-3,585,i*11+3,574,5,dark);
 cable(-11,558,u-10,v,22,5,dark);
 strut(14,555,u+10,v,10);
 strut(u+8,v+9,x,y+6,6);
 linkBar(0,557,u,v,21,yellow);linkBar(u,v,x,y,14,yellow);
 casing(-17,566,34,16,'#b17920','#f7bd45');
 for(const d of [-1,1])bearing(d*29,587,4);
 for(const [px,py,r] of [[0,557,18],[u,v,13],[x,y,9]]){
  bearing(px,py,r,true);
  rect(px-r*.32,py-1,r*.64,2,'#49341a');
 }
 if(recipe){
  if(carrying)finishedBatch(x,y+26,recipe);
 }else if(carrying){
  c.save();c.beginPath();c.rect(-138,300,300,218);c.rect(-138,518,178,82);c.clip();
  mineral(x,y+26+40*drop,16,plate?plate==='iron':iron);c.restore();
 }
 for(const d of [-1,1]){
  const q=x+d*gap;
  line(x,y,q,y+8,6,dark);line(q,y+6,q+d*2,y+18,6,dark);
  line(q,y+7,q+d*2,y+18,2,'#d79e46');line(q+d*2,y+18,q-d*5,y+22,5,dark);line(x,y-1,q,y+7,2,'#e3b35b');
 }
 oval(x,y,5,5,'#c18b29');
}
// Pads remain fixed in the distant skyline. The lift returns underground
// before the next cycle, and the exhaust outlives the rocket.
function launchPads(){
 const offset=distance*.109;
 for(let i=floor((offset-535)/1050);i*1050<offset+W+195;i++){
  const x=i*1050+340-offset;
  if(x< -190||x>W+190)continue;
  const age=wrap(worksState.launch+12.4+i*7.1,16),burn=max(0,age-2.4);
  const y=357-141*ramp(age,0,2.3)-21*burn**2;
  const steel='#40353b';
  place(x,0);
  for(const d of [-1,1]){
   rect(d*47-5,128,10,345,steel);
   for(let k=0;k<8;k++){
    const v=128+k*35;
    line(d*47,v,d*66,v+35,3,steel);
    line(d*66,v+35,d*47,v+35,3,steel);
   }
   line(d*66,128,d*66,475,4,steel);
   strut(d*63,169,d*85,212,13);
   cable(d*49,137,d*32,210,66,6,steel);
   casing(d*63-16,172,32,68,'#67594c','#a99d85');flange(d*63-19,183,38);
   bearing(d*49,163,6,true);
   rect(d*47-4,123,8,5,'#ff5343');glow(d*47,125,17,'#ff6930cb');
   line(d*47,164,d*(13+30*ramp(age,1.9,2.5)),164,6,steel);
  }
  if(y> -180){
   place(0,y);
   const flame=ramp(age,2.16,2.67);
   if(flame>0){
    const h=flame*(116+15*sin(t*38)+16*energy);
    glow(0,23,93*flame,'#ff953cee');
    poly('#ff852a',-18,-3,18,-3,0,h);poly('#fff7bd',-10,-4,10,-4,0,h*.77);
   }
   poly(steel,-17,0,-17,-70,0,-108,17,-70,17,0);
   poly(turned(-15,30,'#9c9890','#ded4b5'),-15,-8,-15,-71,0,-105,15,-71,15,-8);
   for(const y of [-69,-45,-14])rect(-15,y,30,4,steel);
   vents(-6,-42,12,3,4);
   for(const d of [-1,1]){
    const u=20*d;
    poly(steel,14*d,-34,30*d,-9,31*d,1,14*d,-5);
    box(u-6,-60,12,61,5,turned(u-6,12,'#87888a','#eee4cd'));
    rect(u-6,-49,12,7,'#a84728');rect(u-7,-11,14,10,steel);
    oval(u,-2,5,3,flame?'#fff4af':'#2b2123');
   }
   rect(-9,-11,18,10,'#3b3230');rect(-7,-7,14,5,flame?'#ffc776':'#453b34');
   c.restore();
  }
  for(const d of [-1,1]){
   rect(d*63-9,472,18,187,steel);
   line(d*63,481,-d*63,609,9,steel);
   rect(d*63-7,481,3,149,'#89573f');
  }
  box(-81,239,162,250,8,steel);rect(-88,239,176,9,'#9a6546');
  for(let j=0;j<5;j++){
   rect(-76,270+j*43,152,5,'#624342');
   for(const d of [-1,1])rect(d*68,274+j*43,4,11,'#dc8d46');
  }
  for(let k=0;k<23;k++){
   const f=(age-2.26-k*.114)/2.66;
   if(f<=0||f>=1)continue;
   c.globalAlpha=.65*sin(PI*f);
   const u=(k%2?1:-1)*f*(85+19*sin(k));
   oval(u,225-74*f-18*sin(k)-max(0,k-6)**2*.31,22+42*f,20+29*f,'#f7d5a8');
  }
  c.restore();
 }
}
// A wave enters from behind the rocks. Aim, impacts and collapse all use
// the same clock, including when the camera stops or the player pauses.
function raid(age){
 const hit=3.72;
 const x=636-86*min(age,hit);
 const y=-28+2*sin(min(age,hit)*17);
 return {x,y,burstAge:age-hit,
  beam:age<=hit?ramp(age,hit-.92,hit-.85):0};
}
function acidCrawler(age){
 const {x,burstAge}=raid(age);
 if(burstAge>=0){
  rupture(x,0,.56,0,burstAge);
  return;
 }
 const charge=ramp(age,1.6,2.08)*(1-ramp(age,2.12,2.32));
 bug(x,0,0,.56,age,false,charge);
 const f=(age-2.12)/.91;
 if(f>=0&&f<1){
  const u=(raid(2.12).x-48)*(1-f),v=lerp(-22,-59,f)-44*sin(PI*f);
  glow(u,v,19,'#c7ff58bf');oval(u,v,8,4,'#c4fc64');line(u,v,u+16,v+1,3,'#90bb32');
 }
}
function sentry(index){
 const period=2.68,age=wrap(worksState.defense+index*1.17,period);
 // The front crawler bursts while the next one is already approaching.
 const target=age+period;
 const {x,y,beam}=raid(target);
 const next=raid(age);
 const angle=lerp(Math.atan2(y+59,x),Math.atan2(next.y+59,next.x),ramp(target,4.05,4.91));
 c.save();c.beginPath();c.rect(0,-250,583,266);c.clip();
 if(attacks){acidCrawler(age);acidCrawler(target);}
 c.restore();
 poly('#46333a',552,1,562,-21,582,-31,601,-48,632,-38,661,1);
 poly('#796054',562,-21,582,-31,601,-48,625,-38,591,-25);
 if(wrap(index,2)){
  const reach=target<3.72?Math.hypot(x,y+59):target>=4.91?Math.hypot(next.x,next.y+59):0;
  gunTurret(attacks?angle:0,reach,target-3.31);
  return;
 }
 battery(attacks?angle:0,attacks?beam:0);
 if(!attacks)return;
 place(0,-59,angle);
 const splash=max(0,1-abs(target-3.03)/.19);
 if(splash)glow(0,0,42*splash,'#bdff55d0');
 if(beam>0){
  const reach=Math.hypot(x,y+59);
  c.globalAlpha=beam;
  line(46,0,reach,0,11,'#ff303884');line(46,0,reach,0,3,'#fff1cf');
  glow(reach,0,34,'#ff7a21ef');
 }
 c.restore();
}
// Each band samples a continuous world profile, so the skyline moves more
// slowly than the firing line, the ballast and the nearby assembly halls.
function headlands(){
 for(let j=0;j<2;j++){
  const off=distance*(.029+.046*j),step=19-j*6;
  c.beginPath();c.moveTo(-step,475);
  for(let i=floor(off/step);i*step<off+W+step;i++){
   const u=i*step;
   c.lineTo(u-off,176+j*34-72*noise(u/231,744+j)-31*noise(u/99,139+j)-12*noise(u/21,932));
  }
  c.lineTo(W+step,475);c.closePath();
  c.fillStyle=gradient(78,293,j?'#6a5858':'#a58b73',j?'#ae805d':'#e3b571');c.fill();
 }
}
function hillY(u){
 const i=floor(u/900),v=u-i*900;
 const height=k=>181+salt(k,719)%39;
 const slope=ramp(v,563,900);
 return lerp(height(i),height(i+1),slope)+sin(PI*slope)*(73*noise(u/177,487)-24);
}
function perimeter(){
 const offset=distance*.145;
 c.beginPath();c.moveTo(-12,615);
 for(let k=floor(offset/10);k*10<offset+W+10;k++)
  c.lineTo(k*10-offset,hillY(k*10)+salt(k,611)%5-3);
 c.lineTo(W+10,615);c.closePath();
 c.fillStyle=gradient(173,334,'#483d38','#936b54','#c29a71');c.fill();
 for(let k=floor(offset/34)-2;k*34<offset+W+63;k++){
  const x=k*34-offset,y=hillY(k*34),r=generator(salt(k,147));
  const h=5+27*r();
  poly('#392d304d',x-15,y+2,x+30,y+5,x+41,y+h*.64,x-7,y+h);
  if(wrap(k*34,900)>550||r()<.34){
   for(let j=0;j<5;j++){
    const u=x+r()*34-17;
    line(u,y+4,u-9+r()*18,y-r()*h,3,'#4c4134');
   }
  }
  const v=y+37+49*r();
  poly('#4a35332c',x-15,v,x+21,v-8,x+42,v,x,v+5);
 }
 for(let i=floor((offset-620)/900);i*900<offset+W+8;i++){
  place(i*900-offset+45,hillY(i*900)+1);
  c.scale(.76,.76);sentry(i);c.restore();
 }
}

function cable(x,y,u,v,sag,width,color){
 c.beginPath();c.moveTo(x,y);
 c.quadraticCurveTo((x+u)/2,(y+v)/2+sag,u,v);
 c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
// Long-distance grid beside the freight line.
function powerGrid(){
 const offset=distance*.206,steel='#463d40';
 c.save();c.globalAlpha=.72;
 for(let i=floor((offset-115)/710);i*710<offset+W+115;i++){
  const x=i*710-offset,top=86+salt(i,517)%54;
  for(const d of [-1,1]){
   line(x+d*12,top,x+d*62,581,7,steel);
   line(x+d*12-2,top,x+d*62-2,581,1.7,'#998d81');
   for(let j=0;j<8;j++){
    const y=top+j*54,w=12+j*6;
    line(x+d*w,y,x-d*(w+6),y+54,3,steel);
    line(x-w,y,x+w,y,3,steel);
   }
  }
  for(let j=0;j<2;j++){
   const y=top+14+j*53,w=62+25*j;
   line(x-w,y,x+w,y,6,steel);
   for(const d of [-1,1]){
    line(x+d*w,y,x,y+26,4,steel);
    const u=x+d*(w-6);
    line(x+d*20,y+25,u,y,3,'#8c7e70');
    insulator(u,y,20);
    c.beginPath();c.moveTo(u,y-15);
    c.quadraticCurveTo(u+355,y+70+18*d,u+710,86+salt(i+1,517)%54+14+j*53-15);
    c.strokeStyle='#5b3a2e';c.lineWidth=2.1;c.stroke();
   }
  }
  rect(x-3,top-8,6,11,'#ff523c');glow(x,top-5,16,'#ff652acf');
 }
 c.restore();
}
function bogies(motion){
 const iron='#1e1b22';
 rect(-174,-23,174,9,iron);rect(-165,-21,158,3,'#997258');
 for(const u of [-136,-39]){
  for(const d of [-13,13]){
   oval(u+d,-10,10,10,iron);oval(u+d,-10,7,7,'#7e6860');
   const angle=motion/10;
   line(u+d-6*cos(angle),-10-6*sin(angle),u+d+6*cos(angle),-10+6*sin(angle),2,iron);
  }
  box(u-21,-17,42,10,3,iron);rect(u-6,-14,12,7,'#665449');
  for(const d of [-13,13])oval(u+d,-10,3,3,'#d09e65');
 }
}
function diesel(){
 const steel='#241f26',red=gradient(-82,-22,'#cb6550','#7e251e','#a03528','#411e22'),trim='#d39950';
 // Sloping nose, stepped cab, twin exhausts and an exposed radiator bank.
 poly(steel,-169,-20,-169,-60,-105,-60,-98,-70,-79,-70,-79,-88,-26,-88,-16,-58,-6,-55,-1,-20);
 poly(red,-164,-25,-164,-56,-102,-56,-96,-65,-75,-65,-75,-84,-29,-84,-20,-54,-10,-51,-7,-25);
 rect(-82,-91,61,7,steel);rect(-79,-89,55,2,'#cc6742');
 for(const u of [-140,-118]){
  rect(u,-75,12,18,steel);rect(u-3,-76,18,5,steel);rect(u,-69,2,10,'#978270');
 }
 rect(-157,-53,75,21,steel);
 for(let i=0;i<10;i++)rect(-154+i*7,-50,3,16,'#826452');
 rect(-71,-82,34,57,steel);rect(-68,-79,28,51,red);
 rect(-65,-77,22,20,gradient(-77,-57,'#fff8b5','#c48245'));
 rect(-56,-77,3,21,steel);rect(-50,-50,7,3,steel);
 poly('#ffe194',-34,-78,-28,-78,-22,-57,-34,-57);
 rect(-165,-31,153,3,trim);rect(-168,-59,66,2,'#d78a58');
 // The cooling bank and fuel cylinder sit outside the red bonnet.
 box(-160,-69,60,44,8,steel);
 box(-157,-66,54,37,6,red);vents(-151,-57,42,4,5);
 strut(-156,-26,-84,-26,10,'#70685b');bearing(-92,-27,6);
 for(const u of [-161,-104,-85])strut(u,-56,u,-22,5);
 for(let j=0;j<3;j++)strut(-100+j*8,-43,-94+j*8,-54,5,'#4a4744');
 vents(-62,-48,15,3,4);
 strut(-29,-47,-19,-21,5);bearing(-35,-25,4);
 line(-69,-84,-34,-84,2,'#fcac75');
 worn(-156,-61,90,32,.81);worn(-63,-56,39,30,.65);
 for(let i=0;i<4;i++)line(-30+6*i,-31,-24+6*i,-41,4,trim);
 poly(steel,-6,-28,3,-6,-18,-9,-20,-27);
 const light=c.createLinearGradient(-4,0,188,0);
 light.addColorStop(0,'#fff5ae98');light.addColorStop(1,'#fff9c400');
 poly(light,-5,-45,192,-63,192,4,-5,-36);
 rect(-11,-45,9,10,'#fffccc');glow(-6,-40,58,'#ffdc76df');
 if(pollution){
  c.save();
  for(let k=0;k<14;k++){
   const f=wrap(t*1.42+k/14,1);
   c.globalAlpha=min(1,pollution*.48)*(1-f)*ramp(f,0,.12);
   oval(-112-288*f,-74-62*f,9+32*f,6+19*f,steel);
  }
  c.restore();
 }
}
function wagon(kind,serial){
 const iron='#29222a',edge='#b18d65';
 if(kind===0){
  for(let j=0;j<3;j++){
   const x=-159+49*j;
   box(x,-71,50,52,13,iron);
   box(x+2,-68,46,46,11,turned(x+2,46,'#858480','#c3c0af'));
   rect(x+2,-39,46,4,'#241d1f83');
   rect(x+13,-75,24,7,iron);rect(x+11,-76,28,3,edge);
   bearing(x+25,-51,5);
  }
  for(const u of [-165,-113,-63,-11])strut(u,-76,u,-21,5);
  line(-165,-76,-11,-76,4,iron);line(-165,-76,-11,-76,1,edge);
 }else if(kind===1){
  for(let i=0;i<14;i++){
   const x=-151+i*10,y=-60-salt(serial,i)%9;
   poly(i%3?'#4c4142':'#6f6764',x-10,-54,x-6,y,x+2,y-4,x+11,-54);
  }
  poly(iron,-168,-60,-7,-60,-21,-19,-151,-19);
  poly(gradient(-57,-24,'#a86644','#6b3c31','#32272c'),-163,-57,-12,-57,-23,-24,-149,-24);
  for(let j=0;j<7;j++)bearing(-138+j*18,-29,2);
  for(let i=0;i<8;i++)rect(-147+i*17,-56,5,32,iron);
  rect(-166,-60,158,3,edge);
 }else{
  box(-165,-74,155,54,4,iron);rect(-161,-70,147,46,gradient(-70,-24,'#8d8a7d','#535152','#363537'));
  for(let k=0;k<17;k++)rect(-158+8*k,-68,3,42,'#292a2d');
  rect(-109,-71,45,48,iron);rect(-105,-65,37,38,'#716858');
  line(-103,-63,-69,-29,4,iron);line(-69,-63,-103,-29,4,iron);
  rect(-159,-71,143,3,'#8e9d91');
  strut(-157,-74,-16,-74,7);strut(-157,-29,-16,-29,5);
  for(const u of [-144,-119,-56])strut(u,-75,u,-22,6);
 }
 for(const x of [-35,-20])rect(x,-63,2,44,iron);
 for(let y=-59;y<=-25;y+=8)rect(-35,y,17,2,edge);
 worn(-141,-55,99,28);
}
function freight(industry){
 const offset=distance*.295,rail=318,iron='#282329';
 rect(0,rail+4,W,350,gradient(rail,490,'#4e4141','#866449','#c1915f'));
 for(let k=floor(offset/28)-1;k*28<offset+W+24;k++){
  const x=k*28-offset;
  rect(x,rail+4,19,8,'#392823');rect(x+1,rail+5,16,2,'#7f614b');
  rect(x+4,rail+4,4,6,'#28252b');
  poly(k%2?'#665555':'#392d30',x-7,rail+12,x+19,rail+9,x+29,rail+17+salt(k,473)%11,x+2,rail+21);
 }
 rect(0,rail,W,6,iron);rect(0,rail,W,1.8,'#e4bf94');
 // After the woods, let the track come into view first. A new consist
 // enters from off screen, even if the next district is a mine.
 const drive=390*t+gust*17;
 if(industry>=.999)worksState.freightStart??=drive-offset+220;
 const motion=worksState.freightStart==null?offset-220:drive-worksState.freightStart;
 for(let i=floor((offset-motion-220)/5350);i<=0&&i*5350+motion-offset<W+1460;i++){
  const nose=i*5350+motion-offset;
  for(let j=7;j>=0;j--){
   const x=nose-j*174;
   if(x< -210||x>W+(j?178:430))continue;
   place(x,rail);
   bogies(motion);
   if(!j)diesel();
   else wagon(wrap(floor((j-1)/2)+i,3),i*8+j);
   if(j===7){rect(-168,-30,6,8,'#ff5537');glow(-167,-28,17,'#f94424b3');}
   c.restore();
  }
 }
 for(let k=floor(offset/810)-1;k*810<offset+W+30;k++){
  const x=810*k-offset;
  rect(x-4,rail-42,8,68,iron);box(x-11,rail-73,22,38,5,iron);
  strut(x,rail-38,x,rail+19,7);
  casing(x-9,rail-4,18,23);flange(x-13,rail+14,26);
  for(const h of [46,63]){
   oval(x,rail-h,7,7,'#12131b');rect(x-11,rail-h-9,22,3,'#6f6960');
  }
  const stop=motion-810*k>=-180&&wrap(motion-810*k+180,5350)<1710;
  const y=rail-(stop?63:46),signal=stop?'#ff5937':'#adff73';
  oval(x,y,6,6,signal);glow(x,y,20,signal+'b0');
 }
}

// Paving is built once per world tile. The same function that selects the
// gait material also determines the exact location of every seam in the art.
function millRoad(index){
 const canvas=surface(tile,280),old=c,r=generator(salt(index,439));
 c=canvas.getContext('2d');
 const palette=['#533e32','#a3754d','#76533a','#735440','#65615b','#797970','#54504b'];
 const start=index*tile,road=c,span=Math.ceil(lane+2*seam),strip=surface(span,280);
 for(let i=floor((start-seam)/lane+.5);(i-.5)*lane-seam<start+tile;i++){
  const x=(i-.5)*lane-start,m=pavement(i*lane),base=palette[m],r=generator(salt(i,821));
  c=strip.getContext('2d');c.clearRect(0,0,span,280);
  c.save();c.translate(seam,0);
  rect(-seam,27,span,253,gradient(24,220,base,'#2a2425','#0b0e17'));
  if(m>=3){
   // Thin bonded brick, broken slabs and interlocking concrete pavers.
   const step=m===3?46:m===4?62:84,h=m===3?18:m===4?28:32;
   rect(-seam,27,span,154,'#302c29');
   for(let j=0;j*h<154;j++)for(let k=-4;k<(lane+seam)/step;k++){
    const u=(k+(j%2)*.5)*step,v=27+j*h;
    const chip=m>4?3:1+4*r();
    const tint=m===3?['#99755a','#86654c','#735445']:
     m===4?['#625e57','#777068','#665f56']:['#87867c','#817e74','#787974'];
    const tone=tint[floor(r()*3)];
    poly(tone,u+chip,v+1,u+step-3,v+1,u+step-1,v+chip,u+step-1,v+h-1,
     u+chip,v+h-1,u+1,v+h-chip,u+1,v+chip);
    rect(u+chip,v+1,step-2*chip,2,'#fff0bc38');rect(u+3,v+h-3,step-5,2,'#13111655');
    if(m>4){
     rect(u+step*.29,v-3,step*.42,6,'#302c29');
     rect(u+step*.29+1,v-1,step*.42-2,8,tone);
     rect(u+step*.29+1,v-1,step*.42-2,1,'#eddecb55');
    }else if(r()<.26){
     const a=u+10+r()*(step-26);
     line(a,v+1,a+6,v+8,1.2,'#2a1b1699');line(a+6,v+8,a+2,v+12,1,'#382e27aa');
    }
   }
   if(m===6){
    rect(-seam,67,span,47,'#17171ac7');
    for(let j=-151;j<lane+seam;j+=58)poly('#dfaa39',j,112,j+37,69,j+63,69,j+26,112);
    for(let j=0;j<280;j++)rect(r()*span-seam,68+r()*42,.5+r()*9,1+r()*2,'#301e1d85');
   }
  }else{
   for(let j=0;j<260;j++){
    const u=r()*span-seam,v=29+r()*145,len=2+11*r();
    const rock=m===0?'#595436':m===1?'#6a4129':'#614532';
    poly(rock+'93',u-len,v,u-2,v-4,u+len,v-2,u+len*.5,v+3,u-5,v+3);
    line(u-len*.6,v-1,u+2,v-3,1,'#e6bc8369');
    if(j%9===0){
     line(u,v,u+11,v+9,1,'#211c1b83');line(u+11,v+9,u+26,v+5,1,'#211c1b83');
    }
   }
  }

  // Overlap the two materials on a shared shoulder. Stagger the worn
  // edge across rows and seed all debris by station, including tile joins.
  const prev=pavement((i-1)*lane);
  if(m!==prev){
   for(let j=0;j<90;j++){
    const u=(r()-r())*seam,v=29+r()*125;
    oval(u,v,1+r()*10,1+3*r(),j%3?'#2d201b78':palette[prev]);
   }
  }
  c.globalCompositeOperation='destination-in';
  for(let y=0;y<280;y+=25){
   const shift=m===prev?0:(r()-.5)*38;
   const mask=c.createLinearGradient(-seam+20+shift,0,seam-20+shift,0);
   mask.addColorStop(0,'#0000');mask.addColorStop(.18,'#0001');
   mask.addColorStop(.82,'#000e');mask.addColorStop(1,'#000');
   c.save();c.beginPath();c.rect(-seam,y,span,25);c.clip();
   rect(-seam,y,span,25,mask);c.restore();
  }
  c.restore();
  road.drawImage(strip,x-seam,0);
 }
 c=road;
 for(let j=0;j<10300;j++){
  const x=r()*tile,y=27+r()**1.4*163;
  rect(x,y,1+7*r()**4,1+r()*2,j%4?'#13111744':'#ffe9b334');
 }
 rect(0,26,tile,4,'#242026');rect(0,30,tile,2,'#ffcc775e');
 rect(0,59,tile,177,gradient(59,218,'#100e1400','#100e14a3','#080911'));
 c=old;return canvas;
}
// Boards rest on the road with their contacts facing the viewer.
function circuit(color){
 const [edge,paint,shade]=color==='blue'?['#85dcff','#1763e0','#092879']:
  color==='red'?['#ff9a68','#de3026','#841729']:['#c5fb78','#36ad3f','#09603c'];
 const ink='#14161c',gold='#ffda85';
 box(-23,-29,46,29,3,ink);
 box(-21,-27,42,24,2,gradient(-27,-3,edge,paint,paint,shade));
 rect(-19,-27,37,1.4,edge);
 for(let k=0;k<6;k++)rect(-17+k*6,-5,4,4,gold);
 if(color==='blue'){
  for(const d of [-1,1]){
   for(let j=0;j<3;j++){
    const y=-21+j*5;
    line(7*d,y,16*d,y,1.6,gold);rect(15*d-1.5,y-1.5,3,3,gold);
   }
  }
  box(-9,-24,18,17,2,ink);rect(-6,-21,12,11,'#43475d');
  rect(-6,-21,11,2,'#a8cbeb');rect(-4,-18,7,6,'#252636');
 }else if(color==='red'){
  for(const x of [-15,3]){
   for(let j=0;j<3;j++)rect(x+1+j*4,-23,2,15,gold);
   box(x,-21,12,10,1,ink);rect(x+1,-20,10,2,'#827570');
  }
  rect(-13,-9,26,1.5,gold);
 }else{
  for(let j=0;j<3;j++){
   const x=1+j*7,y=-12-j*5;
   line(-15,y,x,y,1.8,gold);line(x,y,x,-6,1.8,gold);
   rect(-17,y-1.7,3.4,3.4,gold);
  }
 }
}
function scrap(kind){
 const dark='#19191d';
 oval(0,0,26,5,'#1710188a');
 if(kind<3){
  mineral(-9,0,12,kind===0,kind===2);mineral(8,0,10,kind===0,kind===2);
  mineral(2,-6,13,kind===0,kind===2);
 }else if(kind===3){
  place(0,-14,.2);
  for(let j=0;j<8;j++){
   rect(-3,-16,6,8,dark);rect(-3,-16,6,5,'#838784');rect(-3,-16,6,1,'#ece3cb');c.rotate(PI/4);
  }
  oval(0,1,13,13,dark);oval(0,0,12,12,gradient(-11,10,'#e7d7bc','#80827e','#393b42'));
  bearing(0,0,7);oval(0,0,4,4,dark);c.restore();
 }else if(kind===4){
  for(let j=0;j<4;j++){
   const u=-17+(j*3)%5,v=-6-j*5;
   box(u,v,37,6,1,dark);
   rect(u+1,v,35,3.5,turned(u,38,'#999c98','#e7e4cf'));rect(u+1,v,32,.8,'#fff1db');
  }
 }else if(kind===5){
  box(-22,-34,44,34,3,dark);
  for(let j=0;j<4;j++){
   const y=-31+7*j;
   rect(-20,y,40,6,gradient(y,y+6,'#c79356','#84552d','#593a24'));
   line(-16,y+3,-8+j*7,y+2,1,'#41281e86');
  }
  for(const d of [-1,1]){
   const x=d*16;rect(x-2,-33,4,31,dark);rect(x-2,-32,1,29,'#a8997d');
   for(const y of [-29,-7])oval(x,y,1,1,'#c6b89b');
  }
  rect(-22,-26,44,2,dark);rect(-4,-28,8,8,dark);rect(-2,-26,4,5,'#c7894a');
 }else if(kind===6){
  box(-16,-44,32,44,4,dark);
  rect(-15,-42,30,39,turned(-15,30,'#8a8580','#d8d1bf'));
  for(let j=0;j<3;j++){
   const y=-42+j*19;
   rect(-17,y,34,4,dark);rect(-17,y,34,2,turned(-17,34));
  }
  worn(-15,-39,30,37,.72);rect(6,-45,6,3,'#594c3b');
 }else if(kind===7){
  circuit('green');
 }else{
  for(let j=0;j<5;j++){
   const u=j*3.7-9;
   oval(u,-11,8,11,'#522b23');oval(u,-12,6,9,gradient(-21,-4,'#ffc597','#be5d32','#84371c'));
  }
  oval(7,-12,5,6,dark);
  line(12,-12,17,-6,3,'#e29664');line(17,-6,21,-7,3,'#bd6039');
 }
}

// Leave whole stretches of road empty. Even at the viewport edges, each
// spill belongs to its original world position and stays clear of the rails.
const spillSpacing=5*lane;
function spill(i){
 if(salt(i,45)%5===0)return null;
 const u=i*spillSpacing+lane*(1.75+1.5*noise(i,434));
 if(abs(u-crossingAt(u))<325)return null;
 const floorType=pavement(u);
 if(floorType===0||floorType===2)return null;
 const zone=district(floor(u/lane+.5));
 // Replace an existing spill, keeping item-free stretches and crossings clear.
 const boards=zone==='construction'||zone==='science';
 const items=boards?['green','blue','red']:Array.from({length:1+salt(i,41)%2},
  (_,j)=>salt(i,86+j)%(floorType===1?3:9));
 return {u,items};
}
function roadItems(){
 const offset=distance-W*.5;
 for(let i=floor((offset+camera.road.left-158)/spillSpacing);i*spillSpacing<offset+camera.road.right+100;i++){
  const pile=spill(i);
  if(!pile)continue;
  const {u,items}=pile;
  for(const [j,item] of items.entries()){
   if(typeof item==='string'){
    place(u-offset+(j-1)*54,690+salt(i,63+j)%6);
    oval(0,0,27,5,'#17101898');
    c.rotate((j-1)*.065);circuit(item);
   }else{
    place(u-offset+j*48,679+salt(i,63+j)%12);
    scrap(item);
   }
   c.restore();
  }
 }
}
// Cache a handful of whole tree silhouettes. Branches and foliage are
// seeded together, so no leaf changes when a stretch comes back into view.
function millTree(key,bare){
 const cache=pal.trees??=new Map(),tag=key+(bare?10:0);
 if(cache.has(tag))return cache.get(tag);
 const img=surface(360,626),old=c,r=generator(salt(tag,269));
 c=img.getContext('2d');c.translate(180,620);
 const trunk='#2b2423',leaves=[
  ['#242f22','#4f5a2a','#8a913b','#b7a54a','#6c782b'],
  ['#243426','#35492a','#61783a','#8eac54','#49532c'],
  ['#392a20','#63472c','#946133','#cf9044','#956d3b']
 ][key%3];
 const bend=(r()-.5)*56;
 for(let j=-3;j<=3;j++)poly(trunk,-17,-6,5*j,-82,16,-6,21*j,0,12*j,-12);
 for(let j=0;j<16;j++){
  const x=sin(j*15)*21;
  line(x,-2,x*.7+bend*.26,-112-38*sin(j),3,j%2?'#7a5536':'#422e21');
 }
 for(let j=0;j<3;j++){
  const u=14*j-14;
  line(u,0,bend,-464,16-j*4,trunk);line(u+4,0,bend+4,-440,3,'#775338');
 }
 for(let j=0;j<27;j++){
  const f=j/27,d=j%2?1:-1,y=-137-f*337,x=max(-119,min(119,bend+(.22+.78*r())*(122-49*f)*d));
  line(-bend*y/464,y,x,y-83,9-6*f,trunk);
  line(x,y-83,x+12*d,y-112,3,trunk);
  if(bare)continue;
  for(let k=0;k<50;k++){
   const u=x+r()*71-36,v=y-69-61*r();
   oval(u,v,4+r()*15,5+9*r(),leaves[k<25?0:k<40?1:k%5],r()*.8-.4);
   for(let m=0;m<7;m++){
    const i=u+r()*29-16,h=v+r()*22-11;
    poly(m%3?'#0e160f4a':'#d3bf5779',i-4,h+2,i+1,h-4,i+6,h-1,i,h+2);
   }
  }
 }
 c.globalCompositeOperation='source-atop';c.globalAlpha=.14;
 for(let v=-620;v<0;v+=256)for(let x=-180;x<180;x+=256)c.drawImage(pal.grain,x,v);
 c=old;cache.set(tag,img);return img;
}
function woodland(i,zone){
 const r=generator(salt(i,771)),bare=zone==='waste';
 for(let j=0;j<7;j++){
  const u=-214+68*j+r()*36,h=(j%2?359:476)+r()*159;
  const z=zone==='frontier'&&j%3?49:h;
  if(z<60){rect(u,640,34,34,'#302421');oval(u+17,640,17,5,'#bd8753');continue;}
  const w=h*.575;
  const tree=millTree(salt(i*7+j,24)%6,bare);
  if(sound.wind){
   c.save();c.translate(u,680);
   c.transform(1,0,sound.wind*(.044+.012*sin(sound.time*5+i+j)),1,0,0);
   c.drawImage(tree,-w/2,-h,w,h);c.restore();
  }else c.drawImage(tree,u-w/2,680-h,w,h);
 }
 for(let j=0;j<52;j++){
  const x=r()*440-220;
  oval(x,664-r()*22,11+r()*34,7+r()*24,bare?'#362727':j%2?'#343d23':'#212c22');
 }
}
// Metal profiles share one light direction, even as the actuators turn.
// Material maps are generated once. Scuffs follow the plate being drawn,
// never the viewport. A cut or seed change releases them with the other layers.
function worn(x,y,w,h,strength=.58){
 if(!pal.grain)return;
 if(!pal.patina){
  const old=c,r=generator(salt(11,932));
  pal.patina=surface(256,256);c=pal.patina.getContext('2d');
  c.globalAlpha=.16;c.drawImage(pal.grain,0,0);c.globalAlpha=1;
  for(let j=0;j<120;j++){
   const u=r()*256,v=r()*255;
   rect(u,v,1+r()*3,3+r()*38,'#2c151359');
   line(u-1,v,u+1+r()*8,v-1,1,'#ffde9685');
   for(let k=0;k<7;k++)rect(u+8*r()-4,v+10*r()-5,r()*6,1+r()*4,k%3?'#7d3a187f':'#1a1014a6');
  }
  for(let j=0;j<80;j++){
   const v=j%2?0:255;
   rect(r()*256,v,2+r()*12,(j%2?1:-1)*r()**3*19,'#2517179a');
  }
  c=old;
 }
 c.save();c.globalAlpha*=strength;
 const u=wrap(floor(x+y),65),v=wrap(floor(y-x),37);
 c.drawImage(pal.patina,u,v,min(w,191),min(h,219),x,y,w,h);
 c.restore();
}
// Shared material cues for the side elevation. Hard highlights face the
// same upper-left light. Dark collars separate moving parts at small sizes.
function turned(x,w,paint='#686364',lit='#d9d3bc'){
 const g=c.createLinearGradient(x,0,x+w,0);
 for(const [stop,tint] of [[0,'#242127'],[.13,paint],[.28,lit],[.42,paint],[.74,'#393537'],[.92,'#25252b'],[1,paint]])
  g.addColorStop(stop,tint);
 return g;
}
function bearing(x,y,r,bronze=false){
 const face=bronze?'#bc8037':'#817f77';
 oval(x+1,y+1,r+1,r+1,'#141318');
 oval(x,y,r,r,gradient(y-r,y+r,'#f2dfb8',face,'#383333','#71685b'));
 oval(x,y,r*.71,r*.71,'#28262a');
 oval(x-.3,y-.5,r*.44,r*.44,face);
 line(x-r*.24,y-r*.24,x+r*.18,y-r*.24,max(.65,r*.16),'#f0dec3');
}
function strut(x,y,u,v,w,paint='#6d6962',lit='#dbc99c'){
 const l=Math.hypot(u-x,v-y);
 place(x,y,Math.atan2(v-y,u-x));
 rect(0,-.53*w,l,w*1.24,'#19191f');
 rect(0,-.5*w,l,w,gradient(-w*.5,w*.5,paint,lit,paint,'#433a35','#25262c'));
 for(const q of [.08,.86]){
  rect(l*q,-w*.59,w*.24,w*1.16,'#201e21');
  rect(l*q,-w*.54,1,w*.76,lit);
 }
 c.restore();
}
function vents(x,y,w,n,step=6){
 rect(x-2,y-2,w+4,n*step+2,'#252329');
 for(let j=0;j<n;j++){
  rect(x,y+j*step,w,step*.49,'#100f12');
  rect(x+1,y+j*step+step*.53,w-1,step*.21,'#968776');
 }
}
function insulator(x,y,h){
 line(x,y,x,y-h,3,'#252226');
 for(let j=0;j<3;j++){
  const v=y-h*(.32+j*.26);
  rect(x-5,v,10,3,'#302d30');rect(x-5,v-1,9,2,'#bdc3b6');
 }
}

function hardware(x,y,w,h){
 // Diagonal stamped ribs with countersunk fasteners.
 rect(x,y,w,h,gradient(y,y+h,'#625749','#373031','#211f26'));
 for(let u=x+12;u<x+w-8;u+=24){
  line(u-6,y+h-4,u+4,y+4,5,'#201d22');
  line(u-3,y+h-4,u+7,y+4,1.4,'#a78260');
 }
 for(const u of [x+4,x+w-4])for(const v of [y+4,y+h-4]){
  oval(u,v,3,3,'#151619');oval(u-1,v-1,1.6,1.6,'#bba686');
 }
 worn(x,y,w,h);
}
function casing(x,y,w,h,paint='#6d6860',rim='#c0b69a'){
 const g=c.createLinearGradient(x,0,x+w,0);
 for(const [stop,col] of [[0,'#17171b'],[.08,paint],[.26,rim],[.44,paint],[.83,'#3a3331'],[1,'#17181d']])g.addColorStop(stop,col);
 box(x-2,y-2,w+4,h+4,4,'#17181f');box(x,y,w,h,3,g);
 rect(x+2,y,w-4,2,'#ffe1ad88');rect(x+2,y+h-5,w-4,5,'#0e111781');
 if(w>22&&h>16)worn(x,y,w,h,.72);
}
function flange(x,y,w){
 rect(x,y,w,10,'#24212a');rect(x+1,y,w-2,2,'#b89f75');
 for(let k=5;k<w-2;k+=13)oval(x+k,y+5,1.8,1.8,'#907762');
}
function conduit(x,y,u,v,w){
 line(x,y,u,v,w,'#171820');line(x,y-1,u,v-1,w*.68,'#6a5545');line(x,y-3,u,v-3,w*.16,'#edbc81');
}
function steamVent(x,y,index){
 if(!pollution)return;
 for(let j=0;j<12;j++){
  const f=wrap(j/12+t*.27+index*.57,1);
  c.globalAlpha=min(.45,.18*pollution)*(1-f);
  glow(x-(120+85*sound.wind)*f+sin(7*f+t+index)*f*29,y-183*f,24+f*52,'#dfc9ac');
 }
 c.globalAlpha=1;
}
// The origin is the flat foot of the flask, shared by belt, claw and carousel.
function reagent(x,y,kind,size=1){
 place(x,y);c.scale(size,size);
 const [light,body,shade]=[
  ['#ffac83','#ff392a','#91172e'],['#cbff77','#4fdf43','#197946'],
  ['#72faff','#119dff','#233495'],['#ffbaff','#c757ff','#682095'],
  ['#fff8a4','#ffbf15','#bf5512'],['#ffffff','#dceaff','#7192ac']
 ][wrap(kind,6)];
 poly('#111927',-8,-42,8,-42,8,-29,20,-8,19,-2,15,0,-15,0,-19,-2,-20,-8,-8,-29);
 poly(turned(-16,32,'#59818e','#deffff'),-5,-40,5,-40,5,-28,17,-7,15,-3,-15,-3,-17,-7,-5,-28);
 poly(gradient(-21,-4,light,body,shade),-8,-21,8,-21,15,-7,14,-5,-14,-5,-15,-7);
 oval(0,-21,8,2,light);oval(5,-12,2,2,light);
 line(-3,-38,-3,-29,2,'#fff');line(-6,-23,-12,-11,2.6,'#ffffffcf');
 box(-10,-46,20,7,2,'#14212b');rect(-8,-44,16,3,'#cff9ff');
 c.restore();
}
function labSupply(i,drive){
 const phase=wrap(drive,1),batch=floor(drive)+i;
 const f=ramp(phase,0,.46)-ramp(phase,.59,1);
 const x=lerp(-85,76,f),y=558-108*f-67*sin(PI*f);
 const u=43*(2*f-1),v=480-77*sin(PI*f);
 place(-220,600);conveyor(0,drive,false,177,0);
 c.save();c.beginPath();c.rect(0,-55,177,55);c.clip();
 for(let k=1;k<=2;k++)reagent(135+(phase-k)*88,0,batch+k);
 c.restore();c.restore();
 casing(-220,545,31,86);vents(-214,554,20,5);
 casing(45,490,62,39);rect(51,492,50,29,'#12232d');
 glow(76,501,36,'#4affedaa');
 casing(-32,551,64,40,'#335966');flange(-41,583,82);
 linkBar(0,557,u,v,21,'#e99d19');linkBar(u,v,x,y,14,'#e99d19');
 for(const [a,b,r] of [[0,557,17],[u,v,13],[x,y,9]])bearing(a,b,r,true);
 if(phase<.59){
  c.save();c.beginPath();c.rect(-140,300,280,221);c.rect(-140,521,175,79);c.clip();
  reagent(x,y+42+49*ramp(phase,.48,.59),batch);c.restore();
 }
 const gap=9+9*ramp(phase,.45,.5)*(1-ramp(phase,.93,1));
 for(const d of [-1,1]){
  line(x,y,x+d*gap,y+4,5,'#181b21');line(x+d*gap,y+4,x+d*gap,y+12,5,'#181b21');
 }
}
function glassLab(){
 const dark='#20232a';
 // Three staggered rings of struts form a triangulated glass hemisphere.
 const rings=[[[0,271]],[[-111,326],[-38,305],[38,305],[111,326]],
  [[-150,405],[-85,395],[0,386],[85,395],[150,405]],
  [[-159,483],[-121,489],[-44,497],[44,497],[121,489],[159,483]]];
 const glass=c.createRadialGradient(-49,321,6,0,426,166);
 glass.addColorStop(0,'#b7d8d0');glass.addColorStop(.34,'#497c89');
 glass.addColorStop(.86,'#193239');glass.addColorStop(1,'#101421');
 poly(glass,-159,483,-150,405,-111,326,0,271,111,326,150,405,159,483,0,521);
 for(let j=0;j<6;j++){
  const a=t*.75+j*tau/6,u=80*cos(a),v=423+32*sin(a);
  strut(0,471,u,v+4,6,'#314550','#92bec4');
  oval(u,v+2,19,5,dark);oval(u,v,18,3,'#9cb7b2');
  reagent(u,v,j,.82);
 }
 glow(0,407,52+65*pulse,'#69e8ffbc');
 const edge=(p,q)=>{
  line(...p,...q,7,dark);line(...p,...q,3.7,'#77756c');line(p[0],p[1]-1.2,q[0],q[1]-1.2,1.3,'#d9cdb2');
 };
 for(let j=1;j<rings.length;j++){
  const row=rings[j],prev=rings[j-1];
  for(let k=0;k<row.length;k++){
   if(k)edge(row[k-1],row[k]);
   const a=prev[max(0,k-1)],b=prev[min(k,prev.length-1)];
   if(a&&a!==b){
    poly((k+j)%2?'#10102449':'#e1fff51b',...a,...b,...row[k]);
    edge(a,row[k]);
   }
   edge(b,row[k]);
  }
 }
 for(const r of rings)for(const [x,y] of r)bearing(x,y,6);
 casing(-149,497,298,80,'#545256','#b1b19d');flange(-157,493,314);
 for(let k=-3;k<=3;k++){
  const x=k*41;
  vents(x-13,518,26,5,7);rect(x-9,561,18,5,k<energy*6-3?'#8df7ff':'#29282b');
 }
}

function solarArray(){
 // Independent footings on the same ground plane as the utility poles.
 for(const x of [-155,16]){
  strut(x,603,x,650,12);
  strut(x,645,x+27,605,7);
  casing(x-22,644,44,13);
 }
 box(-194,464,244,150,5,'#21212a');
 for(let j=0;j<4;j++)for(let k=0;k<6;k++){
  const x=-186+38*k,y=471+34*j;
  rect(x,y,36,32,gradient(y,y+32,'#62849a','#19344a','#111d35'));
  for(let m=0;m<4;m++)line(x+4+8*m,y,x+4+8*m,y+32,1,'#afccd74b');
  line(x,y+15,x+36,y+15,1,'#e6ce8f');
 }
 for(let k=0;k<=3;k++)strut(-190+78*k,469,-190+78*k,609,6);
 poly('#defff626',-186,471,-80,471,-160,605,-186,605);
 cable(47,593,87,599,58,5,'#252120');
 casing(69,635,130,22);
 for(const x of [103,165]){
  casing(x-23,524,46,111,'#565443');
  flange(x-28,534,56);flange(x-28,612,56);
  for(let k=0;k<5;k++)rect(x-14,594-k*10,28,6,k<4.7-3*night?'#b3dc72':'#1e2829');
  for(const d of [-1,1])insulator(x+12*d,527,23);
  cable(x-12,507,x+12,507,12,2,'#c9a05d');
 }
 cable(115,507,153,507,19,3,'#252120');
}
function modulePlant(i,zone,drive){
 if(zone==='energy'&&i%2===0)return solarArray();
 const metal='#21212a',z=wrap(drive+i*.27,1);
 for(const x of [-166,96]){
  casing(x,498,68,148);flange(x-5,574,79);
 }
 box(-193,582,385,71,6,metal);flange(-190,584,380);
 for(let x=-162;x<180;x+=42){
  rect(x,609,22,15,'#745640');vents(x,609,21,3,4);
 }
 strut(-185,632,185,632,9);
 if(zone==='refinery'&&i%2===0){
  // Walking beam, pitman and counterweight share a single crank.
  const green='#23834d',light='#99dc84',a=tau*z;
  const pinX=-114+38*cos(a),pinY=474+38*sin(a);
  // Intersection of the 119-unit rocker and the fixed 161-unit pitman.
  const span=Math.hypot(pinX,pinY-313);
  const tilt=Math.atan2(pinY-313,pinX)+Math.acos(clamp((span*span+119**2-161**2)/(238*span)))-PI;
  const endX=-119*cos(tilt),endY=313-119*sin(tilt);
  for(const d of [-1,1]){
   strut(76*d,581,0,311,24,green,light);
   strut(d*55,505,-d*30,410,10,green,light);
   casing(76*d-22,555,44,28,green,light);
  }
  casing(-169,504,99,77,green,light);vents(-157,525,74,6);
  cog(-114,474,52,a);
  strut(-114,474,-114-42*cos(a),474-42*sin(a),41,green,light);
  strut(pinX,pinY,endX,endY,13);bearing(pinX,pinY,10);
  // The bridle wraps around the curved head to the vertical tangent.
  const rod=149;
  c.beginPath();c.arc(0,313,rod,tilt-.44,0);c.lineWidth=6;c.strokeStyle=metal;c.stroke();
  line(rod,313,rod,567,7,metal);
  line(rod-1,313,rod-1,567,2,'#ffdfac');
  casing(141,410+149*tilt,16,18,green,light);
  place(0,313,tilt);
  strut(-128,0,130,0,28,green,light);
  bearing(-119,0,10);
  c.beginPath();c.arc(0,0,149,-.44,.44);c.lineTo(108,22);c.lineTo(108,-23);c.closePath();
  c.fillStyle=green;c.fill();c.strokeStyle=metal;c.lineWidth=5;c.stroke();
  for(const d of [-1,0,1])strut(114,d*14,139,d*38,6,green,light);
  c.restore();bearing(0,313,21,true);
  if(district(i+1)==='refinery')conduit(149,540,220,540,19);
  else conduit(149,540,149,602,23);
  casing(129,476,40,106,green,light);
  for(let k=0;k<4;k++)flange(123,479+26*k,52);
 }else if(zone==='refinery'){
  if(district(i-1)==='refinery')conduit(-220,540,-130,540,19);
  else conduit(-135,602,-135,540,23);
  for(let k=0;k<3;k++){
   const x=k*115-165,y=246+salt(i+k,344)%171;
   if(k<2)conduit(x+35,519,x+147,519,22);
   casing(x,y,84,575-y,k===1?'#99512a':'#796b59');
   for(let v=y+22;v<563;v+=48)flange(x-4,v,92);
   casing(x+28,y-37,31,40);steamVent(x+42,y-38,i+k);
   if(k===1){
    const h=35+9*sin(27*t)+12*pulse;
    poly('#ed7629',x+31,y-35,x+48,y-35-h,x+55,y-35);
    poly('#fff6b4',x+35,y-35,x+39,y-35-h*.77,x+51,y-35);
    glow(x+43,y-48,50,'#f69545bb');
   }
   if(k<2){
    const mid=410+k*94;
    strut(x+42,mid,x+155,mid,24,'#785143','#d59e6d');bearing(x+42,mid,14,true);
   }
   for(let v=y+10;v<544;v+=14)line(x+54,v,x+73,v,3,metal);
   for(const u of [54,73])line(x+u,y+6,x+u,550,3,metal);
  }
 }else if(zone==='science'){
  glassLab();labSupply(i,drive+i*.27);
 }else if(zone==='mine'){
  const depth=395+101*(1+cos(tau*z))*.5;
  for(const d of [-1,1]){
   conduit(151*d,580,63*d,305,39);
   casing(d*141-26,465,52,113,'#ba7025');
   for(let k=0;k<6;k++)flange(d*141-31,479+k*14,62);
  }
  casing(-21,322,42,depth-322);casing(-74,281,148,94,'#a45d22','#fbc047');
  for(let j=0;j<7;j++)line(-61+j*18,343,-49+j*18,319,9,metal);
  strut(-136,294,135,294,22);
  for(const d of [-1,1]){
   const x=d*(63+22*cos(z*tau));
   strut(x,290,d*96,380,20);strut(d*96,380,d*15,depth+13,14);
   bearing(x,291,13);bearing(d*96,380,16,true);
   vents(d*140-15,489,30,6);
  }
  // Exposed rock at the lip of the shaft, behind the cutter and discharge.
  const iron=i%2===0;
  poly('#221f23',-103,582,-91,548,-51,557,-19,544,17,552,44,567,56,582);
  for(let j=0;j<4;j++){
   const x=-83+29*j;
   poly(iron?'#60747c':'#a55431',x-12,579,x-5,557,x+11,563,x+15,580);
   line(x-5,559,x+6,565,3,iron?'#bcd2d1':'#fca567');
  }
  strut(0,depth-20,0,depth+61,61);
  for(let k=0;k<4;k++)strut(-28,depth-7+k*15,28,depth+3+k*15,8);
  cog(0,depth+39,45,z*tau*2);
  // Each drill ejects a fragment directly onto the moving belt.
  const speed=176;
  conveyor(582,drive*2,false,220,0);
  for(let k=0;k<2;k++){
   const f=z+k,x=f*speed;
   if(x<202)mineral(x,582-26*(1-ramp(f,0,.17)),16,iron);
  }
  // The covered belt drops underground before the next drill.
  conduit(201,604,201,652,27);flange(178,644,46);
  casing(183,539,37,77);vents(189,549,25,5);
 }else if(zone==='energy'){
  for(let k=-2;k<=2;k++){
   casing(k*65-26,414,52,163,'#566251');
   for(let j=0;j<13;j++)rect(k*65-20,422+j*11,40,6,metal);
   casing(k*65-8,331,16,84);
   for(let j=0;j<6;j++)flange(k*65-16,341+12*j,32);
   if(k<2)cable(k*65,331,k*65+65,331,53,5,'#c38048');
  }
  for(const d of [-1,1]){
   strut(d*91,278,d*149,546,12);
   strut(d*114,325,-d*122,417,7);strut(d*94,279,-d*107,333,5);
   insulator(d*91,276,27);insulator(d*49,276,24);
   cable(d*91,251,d*128,341,42,4,'#a37040');
  }
  strut(-120,278,119,278,11);strut(-98,336,95,336,8);
  casing(-68,448,136,104,'#4b5e68','#a2b2ae');vents(-52,459,104,8,9);
  for(let j=0;j<8;j++)rect(-137+36*j,559,21,9,j<=energy*8?'#e5ff87':'#343331');
 }else{
  // Station cargo bay or armored outpost.
  const roof=398;
  for(const d of [-1,1]){
   casing(d*149-16,roof,32,583-roof);
   for(let j=roof+20;j<549;j+=41)flange(d*149-24,j,48);
  }
  casing(-181,roof,362,44,'#8e5d30');
  for(let j=-158;j<166;j+=37)line(j,roof+37,j+13,roof+9,14,metal);
  if(zone==='defense'&&wrap(i,2)){
   // A linked ammunition feed runs up from the magazine to the turntable.
   casing(-93,485,186,96,'#5f6543','#bab27c');
   for(let j=0;j<8;j++){
    const x=-76+22*j;
    casing(x-8,509,16,52,'#987038','#ffd57e');
    poly('#df9846',x-7,509,x,492,x+7,509);
   }
   conduit(-122,roof,-122,539,20);conduit(-122,539,-93,539,20);
   for(let j=0;j<8;j++)rect(-131,roof+wrap(17*j-68*drive,136),18,8,'#c49952');
  }else if(zone==='defense'){
   conduit(-122,roof,-122,520,14);
   strut(-122,520,98,520,13);
   for(let j=-1;j<=1;j++){
    const x=66*j;
    insulator(x,484,25);cable(x,462,max(-122,x-66),462,23,4,'#ee9d49');
    casing(x-28,484,56,98,'#35605b','#92b9a2');
    vents(x-19,493,38,4);
    for(let k=0;k<4;k++)rect(x-16,565-10*k,32,6,k<3+sin(tau*z)?'#8effce':'#263233');
   }
  }else for(let j=0;j<5;j++){
   place(-98+49*j,579);scrap(6);c.restore();
  }
  for(const d of [-1,1]){
   strut(d*149,roof+104,d*78,roof+41,13);
   bearing(d*149,roof+105,10);
   if(zone==='defense'){
    hardware(d*152-34,roof+38,68,138);
    vents(d*152-23,roof+66,46,6);
   }
  }
  if(zone==='rail'){
   casing(-114,361,228,34,'#843225','#de6d49');vents(-62,368,124,3);
   strut(-164,402,-142,247,12);strut(-149,252,-61,252,12,'#963d31');
   strut(-161,364,-104,383,11);strut(-150,320,-84,254,6);
   bearing(-151,320,8);bearing(-141,252,8);
   rect(-77,246,21,11,'#e8b053');glow(-67,251,19,'#ff9854aa');
  }
  if(zone==='defense'){
   place(-123,roof);c.scale(.9,.9);
   roofDefense(i);
   c.restore();
  }
  else for(const d of [-1,1]){
   const x=90*d,h=roof+76+49*(1+sin(tau*z+d));
   line(x,roof+41,x,h,4,metal);box(x-16,h-4,32,16,4,metal);
   glow(x,h+8,28,'#ffbf568c');rect(x-10,h+6,20,4,'#ffda71');
  }
 }
}
// A compact turbine pod and a three-footed delivery tug share a charging
// socket. The load is physically under the clamps only on the outbound leg.
function serviceBot(x,y,builder,angle,loaded){
 place(x,y,angle);
 const dark='#19191e',white='#d8d2b6',red='#b94126';
 if(loaded){place(0,26);c.scale(.68,.68);scrap(builder?3:4);c.restore();}
 for(const d of [-1,1]){
  const w=loaded?13:8;
  strut(7*d,4,w*d,17,4);
  line(w*d,16,(w-2)*d,21,4,red);
  glow(10*d,10,9+high*5,'#ffbe6e68');
 }
 c.scale(1.15,1.1);
 if(builder){
  // Tall, single duct repair pod with a folded double-link tool.
  place(0,0,-.16);
  poly(dark,-16,-12,15,-12,11,6,3,16,-9,13,-14,4);
  poly(turned(-16,30,'#b1a487','#fff4d3'),-15,-12,14,-12,9,5,1,13,-8,11,-13,1);
  oval(0,-12,18,12,dark);oval(0,-13,16,10,white);oval(0,-12,14,8,'#1b1a1d');
  for(let j=0;j<8;j++){
   const a=t*19+j*PI/4;
   poly('#898579',0,-12,13*cos(a),-12+7*sin(a),9*cos(a+.55),-12+6*sin(a+.55));
  }
  oval(0,-12,4,3,'#484344');oval(0,-13,2,1,'#ede1c3');
  rect(-9,0,13,5,dark);rect(-8,1,9,3,'#fa6d39');
  strut(8,4,20,6,4);strut(20,6,12,13,3);bearing(19,6,3);
  c.restore();
 }else{
  // Broad twin lift pods, ceramic spine, short aerial and a central clamp.
  line(7,-12,13,-26,1.7,dark);oval(13,-26,1.6,1.6,'#ffdc8b');
  oval(0,-2,21,15,dark);
  for(const d of [-1,1]){
   place(13*d,-3,d*.28);
   oval(0,0,10,14,dark);
   oval(0,0,8.8,12,turned(-9,18,'#999a8c','#f5edcb'));
   oval(0,-8,7,4.5,dark);oval(-1,-9,4.5,1.7,'#646461');
   rect(-6,5,13,3,'#343235');rect(-4,8,8,2,'#d7b484');
   c.restore();
   strut(14*d,-3,24*d,9,5,'#978e77',white);
   line(d*24,8,d*25,13,4,red);
  }
  box(-8,-18,16,32,5,dark);
  box(-6,-17,12,27,4,turned(-6,12,'#a5a395','#fff4c9'));
  rect(-6,-9,12,6,dark);rect(-4,-8,6,2,'#ffbd66');
  rect(-4,7,8,10,dark);rect(-3,12,6,6,red);
 }
 c.restore();
}

// Only logistics chests can be endpoints. A bot departs with cargo
// after pickup, drops it at the requester, and flies home empty.
const provider={role:'provider',x:-174,y:514},requester={role:'requester',x:173,y:514};
function transferFlight(f,slot){
 const p=ramp(f,.11,.46)-ramp(f,.59,.94);
 const x=lerp(provider.x,requester.x,p);
 const y=lerp(provider.y,requester.y,p)-26-(115+slot*43)*sin(PI*p);
 const bank=.16*sin(tau*p)*(f<.5?1:-1);
 const sourceOpen=ramp(f,.005,.05)*(1-ramp(f,.14,.2));
 const targetOpen=ramp(f,.36,.445)*(1-ramp(f,.56,.62));
 return {x,y,bank,sourceOpen,targetOpen,loaded:f>=.11&&f<.51,
  pickup:ramp(f,.044,.11),delivery:ramp(f,.51,.56)};
}
function logisticsChest(chest,lid,front){
 const supply=chest.role==='provider',black='#19191d';
 const edge=supply?'#ff9a78':'#9bd2ed',paint=supply?'#af2822':'#215c90';
 place(chest.x,chest.y);
 if(!front){
  for(const d of [-1,1])casing(d*23-5,48,10,38);
  strut(-24,55,23,85,5);strut(24,55,-23,85,5);
  box(-37,-3,74,57,6,black);oval(0,0,30,6,'#08090c');
  for(const d of [-1,1]){
   place(d*34,1,d*lid*1.24);c.scale(-d,1);
   box(-2,-10,36,13,2,black);
   rect(1,-8,32,7,gradient(-8,0,edge,paint,'#322929'));
   rect(16,-10,17,5,'#39393a');rect(17,-10,15,1,'#aea997');
   bearing(0,0,4);c.restore();
  }
 }else{
  // Ribbed door behind a protective frame. The two lids form a recessed
  // round docking socket when closed, leaving cargo visible on approach.
  box(-37,4,74,51,4,black);
  rect(-31,8,62,41,gradient(8,49,edge,paint,paint,'#302329'));
  for(let j=0;j<4;j++){
   rect(-23,17+j*8,46,3,'#17121c91');rect(-23,20+j*8,46,1,edge+'80');
  }
  for(const d of [-1,1]){
   const x=d*30;
   casing(x-5,6,10,46,'#686961','#cdc9ae');
   for(const v of [10,42])bearing(x,v,3);
   box(x-8,48,16,7,1,black);
   rect(x-7,48,14,1.7,'#8d8071');
  }
  rect(-22,6,44,3,edge);rect(-11,5,22,7,'#393234');rect(-7,6,14,2,'#c7b9a0');
  rect(-21,46,42,4,'#252326');worn(-25,9,50,39,.74);
  if(lid>.05)glow(0,-1,23,edge+'88');
 }
 c.restore();
}

function port(z,building){
 const fleet=Math.ceil(bots*2);
 const flights=[];
 let sourceOpen=0,targetOpen=0;
 for(let k=0;k<fleet;k++){
  const f=wrap(z+k/fleet,1),flight=transferFlight(f,k);
  sourceOpen=max(sourceOpen,flight.sourceOpen);targetOpen=max(targetOpen,flight.targetOpen);
  flights.push(flight);
 }
 logisticsChest(provider,sourceOpen,false);logisticsChest(requester,targetOpen,false);
 for(const [k,flight] of flights.entries()){
  const {x,y,bank,loaded,pickup,delivery}=flight;
  const builder=building||k%2===1;
  if(!loaded&&pickup>0&&delivery<1){
   const chest=pickup===1?requester:provider;
   place(chest.x,chest.y+23*(pickup===1?delivery:1-pickup));
   c.scale(.68,.68);scrap(builder?3:4);c.restore();
  }
  serviceBot(x,y,builder,bank,loaded);
 }
 logisticsChest(provider,sourceOpen,true);logisticsChest(requester,targetOpen,true);
}
function roofTarget(index,clock){
 const age=wrap(clock+index*1.43,4.8),hit=3.4;
 const x=351-46*min(age,hit),y=-24+sin(age*17);
 return {age,x,y,alive:age>=.65&&age<hit,remaining:hit-age};
}
function roofDefense(index){
 const {age,x,y,alive,remaining}=roofTarget(index,worksState.defense);
 const locked=attacks&&alive;
 const angle=attacks?lerp(-.22,Math.atan2(y+59,x),ramp(age,.08,.62)*(1-ramp(age,3.4,4.1))):-.22;
 const reach=Math.hypot(x,y+59);
 if(attacks){
  c.save();c.beginPath();c.rect(0,-196,337,208);c.clip();
  if(remaining>0)bug(x,0,2,.46,age);
  else rupture(x,0,.46,2,-remaining);
  c.restore();
 }
 if(wrap(index,2)){
  gunTurret(angle,locked?reach:0,.41-remaining);
 }else{
  const beam=locked?ramp(age,2.35,2.43):0;
  battery(angle,beam);
  if(beam){
   place(0,-59,angle);c.globalAlpha*=beam;
   line(46,0,reach,0,12,'#ff303888');line(46,0,reach,0,3,'#fff1cf');
   glow(reach,0,36,'#ff7323f1');c.restore();
  }
 }
}
function gunTurret(angle,reach,tracking=Infinity){
 const dark='#19191d',steel='#546268',brass='#db9d43';
 const beat=sound.time-(sound.volley??-100);
 const age=attacks&&reach&&!a.reducedMotion?(beat<.41?beat:tracking):Infinity;
 const kick=age>=0&&age<.22?1-ramp(wrap(age,.10),0,.083):0;
 // Armored turntable, ammunition drum and a pair of sliding barrels.
 for(const d of [-1,1]){
  strut(d*47,-5,d*21,-29,18,steel);
  casing(d*43-15,-9,30,9,steel);
 }
 casing(-33,-33,66,31,steel);vents(-22,-24,44,4);
 flange(-42,-36,84);casing(-20,-57,40,21,'#7b492c');
 place(0,-59,angle);
 for(const d of [-1,1]){
  const y=d*8;
  strut(8,y,79-7*kick,y,12,steel,'#c7d3cf');
  casing(67-7*kick,y-7,15,14,'#434448');
  for(let j=0;j<4;j++)rect(32+j*7,y-6,3,12,dark);
 }
 casing(-45,-21,75,43,'#ce7915','#ffda5a');vents(-13,-14,33,5,5);
 casing(-18,-29,32,10,steel);rect(9,-27,6,5,'#ffcc5c');
 oval(-39,2,23,23,dark);cog(-39,2,20,.2);bearing(-39,2,10,true);
 for(let j=0;j<8;j++){
  place(-49+j*6,12+11*sin(j*.42),.67*cos(j*.42));
  rect(-3,-6,7,15,dark);rect(-2,-5,5,12,brass);rect(-1,-4,2,10,'#ffdf81');c.restore();
 }
 bearing(3,20,10,true);
 for(let j=0;j<3;j++){
  const f=(age-j*.1)/.21;
  if(f>=.93&&f<1.25)glow(reach,0,29,'#ffb83bd4');
  if(f<0||f>=1)continue;
  const start=82-7*kick,y=j%2?8:-8,tip=lerp(start,reach,f);
  c.save();
  if(f<.27){
   glow(start,y,40,'#ff982adc');
   poly('#fff3ae',start,y-5,start+17,y-9,start+12,y-3,start+37,y,start+14,y+6,start,y+4);
  }
  const tail=max(start,tip-56);
  line(tail,y*(1-f),tip,y*(1-f),7,'#ff832a83');
  line(tail,y*(1-f),tip,y*(1-f),2.6,'#fff5b7');
  glow(tip,y*(1-f),15,'#ff9a34cf');c.restore();
 }
 c.restore();
}
function battery(angle,beam){
 const dark='#17171c';
 // Low cast base, sprung outriggers and a swivelling, ceramic-lined tube.
 casing(-24,-32,48,32,'#4c5352','#a8aaa1');
 vents(-10,-21,20,3,5);
 for(const d of [-1,1]){
  strut(d*29,-3,d*11,-32,12);strut(d*39,-3,d*25,-25,6);
  box(31*d-16,-6,32,7,2,dark);rect(d*31-12,-6,24,2,'#b9b4a6');
  bearing(d*20,-25,6);
 }
 flange(-29,-37,58);
 strut(-11,-32,4,-59,14);strut(12,-33,1,-58,7,'#ad906b');
 cable(-21,-28,-24*cos(angle)+9*sin(angle),-59-24*sin(angle)-9*cos(angle),20,4,dark);
 place(0,-59,angle);
 box(-34,-14,53,28,5,dark);
 box(-32,-12,46,21,4,gradient(-12,10,'#fbdec0','#b79a6b','#85694b','#373539'));
 for(let j=0;j<4;j++){
  const u=-28+8*j;
  box(u,-9,4,12,2,dark);rect(u+4,-7,1,8,'#f4e2bb');
 }
 bearing(2,8,7);
 strut(12,-2,41,-2,16,'#99866a','#ece0c1');
 casing(33,-15,12,27,'#8d785d','#e3c18a');
 oval(45,-1,6,10,dark);oval(46,0,3,6,beam?'#fff8b1':'#b54125');
 line(-28,-12,10,-12,2,'#ffe9bf');glow(46,0,9+23*beam,'#ff4628ac');c.restore();
}

const outage=factory?wrap(worksState.elapsed,79):0;
const brownout=events?ramp(outage,48,48.55)*(1-ramp(outage,51.5,52.65)):0;
function productionLine(){
 // During a brownout the entire shaft coasts down together. The independent
 // battery-backed repair pods keep flying and restore the local panel.
 const load=follow('machineLoad',sub,.11,.42);
 const drive=s.drive=(s.drive??0)+dt*(.46+.23*energy+.23*pulse+.16*load)*(1-brownout);
 const {left,right}=camera.mill;
 const start=floor((millOffset+left)/millPitch)-1,end=Math.ceil((millOffset+right)/millPitch)+1;
 const wild=i=>['forest','waste','frontier'].includes(district(i));
 const lineCell=zone=>zone==='smelter'||isWorkshop(zone);
 // Distant installations vanish behind the tree line as the camera enters
 // wilderness. Use a spatial envelope so the transition never depends on FPS.
 const u=distance/lane,cell=floor(u);
 const cover=k=>ramp(u-k,-.4,1.4);
 let industry=1;
 for(let i=cell-1;i<=cell+2;i++)if(wild(i))industry-=cover(i-1)-cover(i);
 industry=clamp(industry);
 if(industry>0){
  factorySky();
  c.save();c.translate(0,58-66*camera.f);headlands();
  if(events)launchPads();
  perimeter();powerGrid();freight(industry);c.restore();
  rect(0,0,W,661,gradient(0,667,'#3e555528','#8a64403d','#a4805778'));
 }else worksState.freightStart=null;
 if(industry<1){
  c.save();c.globalAlpha=1-industry;
  rect(0,0,W,679,gradient(0,655,'#394952','#bfc59d','#455337','#263525'));
  glow(W*.73,190,126,'#fff5ab9c');
  factorySky();
  for(let j=0;j<2;j++){
   const off=distance*(.12+j*.15);
   for(let k=floor(off/80)-1;k*80<off+W+90;k++)
    pine(k*80-off,665,160+salt(k,j+934)%250,j?'#293826':'#526045',generator(salt(k,15)));
  }
  c.restore();
 }
 beginPlane(camera.mill);
 for(let i=start;i<=end;i++){
  if(wild(i))continue;
  const x=i*millPitch-millOffset,top=322+salt(i,423)%65;
  if(railApproach(i)){
   // Retaining wall and safety fence behind the tunnel cut.
   rect(x-220,517,441,162,gradient(517,679,'#796654','#3c3534','#27232a'));
   for(let j=-220;j<220;j+=88){
    const u=x+j;
    rect(u,521,4,149,'#29242a');
    strut(u,524,u,467,6);
    for(const h of [472,493])line(u,h,u+88,h,3,'#463638');
    line(u,522,u+87,522,3,'#b6a083');
    worn(u,534,86,108);
   }
   strut(x+220,524,x+220,467,6);
   continue;
  }
  if(i%2){
   line(x-178,656,x-178,top,13,shore);line(x-181,651,x-181,top,3,'#98735a');
   for(let v=top+28;v<633;v+=80)rect(x-186,v,16,6,'#272329');
  }else{
   for(const d of [-1,1])strut(x-178+19*d,652,x-178+7*d,top,6,'#655247');
   for(let j=0;j<9;j++){
    const dx=(j%2?1:-1)*(7+1.3*j),h=(651-top)/9;
    line(x-178+dx,top+h*j,x-178-dx,top+h*(1+j),4,shore);
   }
  }
  rect(x-198,628,40,29,groundInk);
  contact('factory-pole',i*millPitch-178,5,631,40,657,['fabrica']);
  line(x-204,top,x-150,top,7,shore);
  line(x-178,490,x-108,382,9,shore);
  for(let j=0;j<3;j++){
   const u=x-198+j*19;
   const v=322+salt(i+1,423)%65;
   insulator(u,top,16);
   if(wild(i+1)||railApproach(i+1))continue;
   cable(u,top-9,u+440,v-9,90+21*j,3.7,'#30232c');
   cable(u,top-10,u+440,v-10,90+21*j,1.8,'#e39343');
   // Follow the same quadratic as the copper wire, behind the conveyor.
   const f=(sound.time-sound.hit-.036*j)/.32;
   if(!a.reducedMotion&&f>=0&&f<1){
    const sag=90+21*j;
    c.save();c.globalAlpha=(1-brownout)*(.55+.45*sound.shine)*(1-ramp(f,.8,1));
    const yy=lerp(top,v,f)-10+2*sag*f*(1-f);
    const g=max(0,f-.14),py=lerp(top,v,g)-10+2*sag*g*(1-g);
    const tip=u+440*f;
    line(u+440*g,py,tip,yy,3,j===1?'#a5fffd':'#fffbbd');
    glow(tip,yy,24,j===1?'#7dffffed':'#ffb146de');
    c.restore();
   }
  }
  cable(x-178,top,x+86,436,123,4,'#38232a');
  cable(x-178,top,x+86,436,119,2,'#e3a24a');
  box(x-193,401,30,36,3,'#24202b');
  if(wrap(i,3)!==0&&!wild(i-1)&&!railApproach(i-1)){
   for(let k=0;k<2;k++){
    const col=k?'#60dd98':'#f85642';
    const y=410+k*13;
    cable(x-180,y,x-618,y,86+24*k,4,'#2f2932');
    cable(x-180,y,x-618,y,86+24*k,2,col);
    rect(x-189,y-3,8,6,col);
   }
  }
  glow(x-178,top,22,'#ff7723cd');rect(x-181,top-4,6,6,'#ffda81');
  rect(x-220,631,441,48,gradient(631,679,shore,groundInk));
  if(lineCell(district(i))){
   // Pipe racks bridge the shadowed space behind the arm and the belts.
   for(let k=0;k<2;k++){
    const u=x-220,v=563+19*k;
    strut(u,v,u+440,v,k?10:16,'#58463c','#b88d62');
    for(let j=0;j<4;j++)rect(u+37+112*j,v-8,9,16,'#26232a');
   }
   strut(x-214,624,x-214,397,11);
   strut(x-214,464,x-160,399,7);
  }
  for(let k=0;k<4;k++){
   const u=x-220+k*110;
   hardware(u+2,635,105,34);
  }
 }
 // Smelters share long belts. Workshops use their own short transfers.
 const smelters=[];
 for(let i=start;i<=end;i++)if(district(i)==='smelter')smelters.push(i);
 function belts(upper){
  if(!smelters.length)return;
  c.save();c.beginPath();
  for(const i of smelters)c.rect(i*440-millOffset-220,0,440.5,640);
  c.clip();c.translate(left,0);
  conveyor(upper?372:600,drive,upper,right-left,millOffset+left);
  if(upper)for(const i of smelters){
   place(i*440-millOffset-left,0);outputBelt(i,drive+wrap(i*2,5)/5);c.restore();
  }
  c.restore();
 }
 belts(true);
 for(let i=start;i<=end;i++){
  if(wild(i)||railApproach(i))continue;
  const x=i*440-millOffset,zone=district(i);
  place(x,0);
  if(lineCell(zone)){
   const building=zone==='construction',cell=recipeAt(i,zone);
   if(cell)workshop(i,drive+wrap(cell.first*2,5)/5,cell);
   else{
    const cycle=drive+wrap(i*2,5)/5;
    foundry(i,cycle,district(i-1)!=='smelter');
    plateArm(cycle,product(i,floor(cycle)));
    if(district(i-1)!=='smelter'){casing(-220,343,34,260);flange(-220,546,35);}
    if(district(i+1)!=='smelter'){casing(185,343,35,260);flange(184,546,36);}
   }
   if(building||(!cell&&wrap(i,3)===0))port(wrap(worksState.logistics+i*.57,1),building);
   if(brownout){
    rect(30,396,176,202,'rgba(15,16,29,'+(.55*brownout)+')');
    c.save();c.globalAlpha=brownout;
    glow(59,420,27+8*sin(t*7),'#ff4216d8');rect(54,417,12,6,'#ffc547');
    if(bots){
     const f=ramp(outage,48,49.5)*(1-ramp(outage,51,52.65));
     serviceBot(59+88*(1-f),396-129*(1-f),true,.1*sin(12*t),false);
     if(f>.99)glow(59,420,24+11*sin(t*43),'#95ffffef');
    }
    c.restore();
   }
  }else modulePlant(i,zone,drive);
  c.restore();
 }
 belts(false);
 for(let i=start;i<=end;i++)if(wild(i)){
  place(i*440-millOffset,0);woodland(i,district(i));c.restore();
 }
 if(pollution&&industry){
  c.globalAlpha=industry*min(1,pollution*.56);
  rect(left,100,right-left,580,gradient(100,680,haze+'00',haze+'27','#e4863247'));c.globalAlpha=1;
 }
 glow(center,570,210,'#ffd59260');
 c.restore();
}
function road(index){
 const canvas=surface(tile,280),old=c,r=generator(salt(index,3245));
 c=canvas.getContext('2d');
 c.fillStyle=gradient(44,236,snow?'#899eb1':groundInk,groundInk,'#05070d');c.fillRect(0,46,tile,236);
 for(let x=0;x<tile;x+=2){
  const y=33+(industrial?2*r():sin(x*.06)*3+r()*10);
  c.fillStyle=groundInk;c.fillRect(x,y,2,62-y);
 }
 if(industrial||temple){
  for(let x=0;x<tile;x+=150){
   c.fillStyle=water+'4a';c.fillRect(x,38,149,5);
   c.fillStyle='#0000006a';c.fillRect(x,49,148,13);
   c.fillStyle=water+'35';c.fillRect(x+6,69,137,1);
   if(industrial)for(let k=0;k<5;k++)box(x+15+k*26,112,16,9,2,'#00000077');
  }
 }else{
  for(let i=0;i<460;i++){
   const x=r()*tile,y=50+r()*125,b=3+r()*36;
   poly(r()<.6?'#00000045':water+'19',x,y,x+b,y-b*.39,x+b*2,y,x+b*1.1,y+b*.16);
  }
 }
 for(let j=0;j<12500;j++){
  const x=r()*tile,y=36+r()**1.55*195;
  c.fillStyle=j%3?'#02030b37':fog+'22';c.fillRect(x,y,1+r()**4*(rain?55:12),r()*1.8+.1);
 }
 if(!industrial){
  for(let j=0;j<1100;j++){
   const x=r()*tile,y=42+r()*4,b=(5+r()**6*43)*(desert||snow?.22:1);
   poly(groundInk,x-1,y,x-b*.45,y-b,x+2,y);
  }
 }
 c=old;return canvas;
}
// Ground and foreground advance independently. Generate each section once.
function track(cache,build,speed,y,layer){
 const offset=distance*speed-W*.5;
 const first=floor((offset+(layer?.left??0))/tile),last=floor((offset+(layer?.right??W)+90)/tile);
 for(const i of cache.keys())if(i<first||i>last)cache.delete(i);
 for(let i=first;i<=last;i++){
  if(!cache.has(i))cache.set(i,build(i));
  const strip=cache.get(i),x=i*tile-offset;
  if(layer&&layer.bottom>y+strip.height){
   // Keep paving and foot contacts in scale. Extend just the buried face.
   const split=92;
   c.drawImage(strip,0,0,tile,split,x,y,tile+.8,split+.8);
   c.drawImage(strip,0,split,tile,strip.height-split,x,y+split,tile+.8,layer.bottom-y-split+1);
  }else c.drawImage(strip,x,y,tile+.8,strip.height);
 }
}
// A separate, faster plane for the nearest silhouettes.
function verge(index){
 const canvas=surface(tile+48,250),old=c;
 c=canvas.getContext('2d');c.translate(24,0);
 // Sample adjacent cells into a guard band so the blur crosses strip edges.
 for(let i=-4;i<46;i++){
  const r=generator(salt(index*42+i,118));
  const x=i*50+r()*40,y=109+r()*108;
  poly('#04050af9',x-90,255,x-39,y+19,x-4,y,x+63,y+9,x+122,255);
  if(!industrial&&!snow&&!desert){
   for(let j=0;j<38;j++){
    const v=x+r()*95-47,l=14+r()**3*136;
    poly('#05060bef',v-4,y+45,v-l*(r()-.28),y-l+36,v+3,y+33);
   }
  }
 }
 const blurred=surface(tile,250);
 const ctx=blurred.getContext('2d');
 ctx.filter='blur(5px)';ctx.drawImage(canvas,-24,0);
 c=old;return blurred;
}
function tree(r,mystic,material=groundInk,depth=7){
 const fork=.31+r()*.42,drift=(r()-.5)*.36;
 function branch(x,y,ang,len,thick,n){
  const u=x+sin(ang)*len,v=y-cos(ang)*len;
  const bend=(r()-.5)*len*.42;
  c.beginPath();
  for(let i=0;i<=17;i++){
   const side=i<=8?-1:1,f=(i<=8?i:17-i)/8;
   const w=thick*(1-f*.36)*(.95+.1*r());
   const off=sin(PI*f)*bend+w*side;
   c.lineTo(lerp(x,u,f)+off*cos(ang),lerp(y,v,f)+off*sin(ang));
  }
  c.fillStyle=material;c.fill();oval(x,y,thick,thick,material);
  if(n>0){
   branch(u,v,ang*.84+r()*.42-.21+drift,len*(.66+r()*.17),thick*.68,n-1);
   branch(u,v,ang+(r()<.5?-1:1)*(fork+.36*r()),len*(.49+.22*r()),thick*.49,n-1);
  }else if(mystic){
   // Leaves start at a twig. Luminous tendrils grow down from the crown.
   for(let j=0;j<5;j++){
    const dx=(r()-.5)*61,dy=-15*r();
    line(u,v,u+dx,v+dy,2,material);
    oval(u+dx,v+dy,34+r()*24,8+r()*13,j%2?material:midInk,ang*.25);
    oval(u+dx,v+dy-8,27+r()*13,4+r()*8,'#39afa36a',ang*.25);
   }
   const l=13+r()**2*115;
   line(u,v,u-3,v+l,1.2,'#6de5c7a9');
   glow(u-3,v+l,16,'#59f6fcbb');oval(u-3,v+l,2,4,'#9affed');
  }else if(n===0&&r()<.27){
   line(u,v,u+r()*16-8,v+21+r()*41,.8,material);
  }
 }
 const width=15+r()*21;
 branch(0,0,r()*.31-.15,135+r()*48,width,depth);
 for(let k=0;k<12;k++){
  const x=(r()-.5)*width*7;
  poly(material,-width*.7,8,0,-29-r()*36,x*.48,-9,x,8);
 }
}
function stone(x,y,w,h,r,base,edge){
 // The lit facets share vertices with the outline. Bury the foot in its bank.
 const shoulder=x-w*(.1+.58*r()),right=x+w*(.16+.34*r());
 const l=y-h*(.72+.22*r()),top=y-h,b=y-h*(.34+.27*r());
 poly(base,x-w,y+6,shoulder,l,right,top,x+w*.79,b,x+w,y+6);
 poly(edge,shoulder,l,right,top,x+w*.79,b,x+w*.1,lerp(b,top,.55));
 poly('#1b112e56',shoulder,l,x+w*.1,lerp(b,top,.55),x-w*.08,y+5,x-w,y+6);
}
function hillside(index,r,scale){
 const mirrored=r()<.5?-1:1;
 c.scale(mirrored*scale,scale);
 if(forest){
  tree(r,!mono,groundInk,6);
  if(r()<.55){
   place(-125,20);c.scale(-.52,.52);tree(r,!mono,groundInk,5);c.restore();
  }
 }else if(temple){
  const drift=37+53*r();
  for(let j=0;j<6+index%3;j++){
   const x=r()*170-85,h=206+388*r(),tilt=drift*(.6+r()*.67);
   line(x,23,x-tilt,-h,4+r()*5,groundInk);
   for(let k=1;k<h/43;k++){
    const u=x-tilt*(k*43+23)/(h+23),v=-k*43;
    line(u-5,v,u+5,v,2,water);
    if(k%3!==0)continue;
    for(let i=0;i<11;i++){
     const length=12+r()*73,d=(i%2?1:-1),z=v-27+51*r();
     line(u,v,u+length*d,z,1,groundInk);
     oval(u+length*d,z,12,1.8,groundInk,d*(r()-.6));
    }
   }
  }
 }else if(snow){
  for(let j=0;j<6;j++){
   const x=(r()-.5)*316,h=108+r()*342;
   pine(x,24,h,groundInk,r);
   for(let k=0;k<42;k++){
    const y=24-h*(1-k/48),b=(.16+r()*.8)*k*h*.004;
    line(x,y-4,x-b,y+b*.5,1.4,fog+'a5');
   }
  }
 }else if(desert){
  // Split sandstone outcrop, with scree becoming finer towards the apron.
  const tint='#692d32';
  for(let j=0;j<11;j++){
   const dx=(r()-.5)*253,h=(55+163*r())*(1-abs(dx)/168);
   stone(dx,35,31+62*r(),h+32,r,tint,'#b85431');
  }
  for(let j=0;j<48;j++){
   const dx=(r()-.5)*511,w=6+27*(1-abs(dx)/266)*r();
   stone(dx,15,w+8,22+w*r(),r,'#572832','#9e4930');
  }
 }
}
function utilityLine(){
 const off=planeX(3),spacing=384;
 const location=i=>{
  const x=i*spacing+salt(i,502)%97;
  return {x,top:bank(x)-213-salt(i,501)%139};
 };
 for(let i=floor((off-144)/spacing)-1;i<=Math.ceil((off+W+144)/spacing);i++){
  const first=location(i),last=location(i+1);
  const x=first.x-off,y=first.top,u=last.x-off;
  const f=footprint(first.x,42,3),h=f.low+6;
  const steel=city||i%3===0;
  if(steel){
   for(const side of [-1,1])line(x+side*14,h,x+side*4,y,5,groundInk);
   for(let j=y+39;j+29<h;j+=28){
    const w=4+10*(j-y)/(h-y);
    line(x-w,j,x+w,j+28,2,groundInk);line(x+w,j,x-w,j+28,2,groundInk);
   }
  }else{
   poly(groundInk,x-9,h,x-5,y,x+5,y,x+9,h);
   line(x-3,y+6,x-6,h,1.6,midInk);
  }
  rect(x-21,f.high-14,42,h-f.high+14,groundInk);
  line(x-36,y+13,x+36,y+13,6,groundInk);
  for(let k=-1;k<=1;k++){
   const dx=k*27;
   rect(x+dx-3,y+5,6,9,groundInk);
   rect(x+dx-5,y+5,10,3,midInk);
   c.beginPath();c.moveTo(x+dx,y+6);
   c.quadraticCurveTo((x+u)*.5+dx,(y+last.top)*.5+62+11*k,u+dx,last.top+6);
   c.strokeStyle=groundInk;c.lineWidth=1.6;c.stroke();
  }
  if(i%3===0){
   box(x-24,y+46,43,61,5,groundInk);
   for(let j=0;j<6;j++)rect(x-19,y+56+j*6,32,2,midInk);
   rect(x-13,y+98,9,3,lit);glow(x-9,y+97,12+pulse*14,lit+'b0');
  }
  contact('pole',first.x,3,f.low,42,h,['neon','forja']);
 }
}
function landmarks(){
 const off=planeX(3);
 if(city||id==='forja')utilityLine();
 if(!industrial){
  const items=pal.items??=new Map(),gap=forest?916:1088;
  const first=floor((off-672)/gap)-1,last=Math.ceil((off+W+672)/gap);
  for(const i of items.keys())if(i<first||i>last)items.delete(i);
  for(let i=first;i<=last;i++){
   const r=generator(salt(i,118)),u=(i+.34+.32*r())*gap;
   const x=u-off;
   if(x< -630||x>W+630)continue;
   const region=note(floor(u/226),3);
   if(r()>.62+.35*region.growth)continue;
   const size=.57+.35*r()+.1*region.detail;
   if(!items.has(i)){
    const canvas=surface(1120,805),old=c;
    c=canvas.getContext('2d');c.translate(560,760);
    hillside(i,r,size);c=old;items.set(i,canvas);
   }
   const f=footprint(u,desert?377:temple||snow?310:84,3);
   place(x,f.low+5);
   if(forest||temple)c.transform(1,0,.025*breeze(x,0)*sin(gust+x*.002),1,0,0);
   c.drawImage(items.get(i),-560,-760);c.restore();
   contact(desert?'outcrop':'grove',u,3,f.low,f.right-f.left,f.low+5);
  }
 }
 // Paint the bank last to bury trunk ends and footings. Its material and
 // silhouettes move at precisely the same speed as the scenery it supports.
 silhouette(0,W,4,711,x=>bank(x+off));
 c.fillStyle=gradient(607,694,desert?'#b75232':midInk,shore,groundInk);c.fill();
 for(let i=floor(off/17)-4;i*17<off+W+66;i++){
  const r=generator(salt(i,953)),u=i*17,x=u-off,y=bank(u);
  if(coast||snow||desert){
   const scree=noise(u/107,125)**2;
   if(desert&&r()>.18+.82*scree)continue;
   stone(x,y,6+17*r(),4+(10+26*scree)*r(),r,desert?'#7b3831':shore,snow?haze:midInk);
  }else if(forest||temple){
   for(let j=0;j<5;j++){
    const dx=r()*17;
    line(x+dx,y+4,x+dx-4*breeze(x,y),y-4-16*r(),1.5,shore);
   }
  }
 }
}
function details(){
 const r=generator(623+s.world);

 if(city){
  for(let j=0;j<16;j++){
   const x=wrap(333*j+t*(j%2?182:-123),W+230)-110,y=139+r()*185+10*cos(j*3);
   box(x-9,y-3,18,5,2,shore);
   line(x,y,x+(j%2?-36:21),y,1.5,j%2?blue:lit);
   glow(x,y,12,lit+'cb');
  }
 }
 if(temple){
  // Lanterns climb in loose clusters, one flight per musical phrase.
  for(let i=0;i<25;i++){
   const phase=wrap((s.age*.03+gust*.013)+i*.373,1);
   const x=wrap(73+i*281+phase*110+27*sin(i+t*.42),W+60)-30;
   const y=616-phase*529;
   c.globalAlpha=.9*sin(phase*PI);
   glow(x,y,26+13*pulse,lit+'b5');
   box(x-2,y-4,4,7,1.3,'#fff3bc');
  }
  c.globalAlpha=1;
 }
 if(!factory)landmarks();
 vergeLife();
}
function roadSurface(){
 const {left,right,bottom}=camera.road;
 // A continuous bed behind the paving prevents fractional tile boundaries
 // from showing through as the lens passes between pixel alignments.
 rect(left-1,ground-3,right-left+2,bottom-ground+4,groundInk);
 if(factory&&pal.density!==density){pal.road=new Map();pal.density=density;}
 track(pal.road??=new Map(),factory?millRoad:road,1,642,camera.road);
 if(factory)roadItems();
 c.fillStyle=gradient(675,max(850,bottom),fog+(snow?'c2':'0f'),groundInk+'48','#02030bd4');
 c.fillRect(left-1,675,right-left+2,max(0,bottom-674));
}
// Structures are planned in full before their first edge can enter the shot.
// The bridge, both banks and both access roads share a single transform.
function estuaryPlan(i){
 const r=generator(salt(i,807)),u=i*2260+188*(r()-.5);
 const imprint=note(floor(u/226),3);
 const arches=3+floor(r()*3),span=88+floor(49*r());
 const half=span*arches/2;
 const rise=61+r()*39+27*imprint.mass;
 return {u,arches,span,half,rise,road:half+338,kind:coast?'wreck':wrap(i,3)===1?'shrine':'bridge'};
}
function crossing(plan,r){
 const {half,span,arches,rise,road,kind}=plan;
 const deck=x=>-rise+17*(x/half)**2;
 // Each raised bank tails off into the water. The path follows the slope
 // all the way from the deck to a landing on the outer shore.
 for(const d of [-1,1]){
  const bankAt=x=>{
   const q=(x-half)/(road-half);
   const access=deck(half)*(1-ramp(q,0,1));
   return access+6+min(0,q)*-206+9*sin(q*19)*sin(PI*clamp(q))**2;
  };
  c.save();c.scale(d,1);
  const end=road+37;
  silhouette(half-40,end,3,21,bankAt);
  c.fillStyle=gradient(-rise,10,midInk,shore);c.fill();
  c.save();c.clip();
  for(let i=0;i<130;i++){
   const x=half+r()*354,y=bankAt(x)+r()*86;
   line(x,y,x+8+19*r(),y-3,1.5,i%3?groundInk+'49':lit+'47');
  }
  c.restore();
  for(let j=0;j<20;j++){
   const x=half+41+r()*244;
   pine(x,bankAt(x)+6,18+82*r(),midInk,r);
  }
  if(d<0){
   const x=half+117,h=kind==='shrine'?176:92;
   const top=bankAt(x)-15;
   rect(x-32,top,64,14-top,shore);pagoda(x,top,h,shore,r);
   for(let j=0;j<5;j++)rect(x-35-j*3,top+4*j,70+6*j,4,midInk);
  }
  if(kind==='shrine'){
   // The island slopes back into the estuary with no truncated bridge stub.
   silhouette(half-188,half+53,3,15,x=>bankAt(half+53)*ramp(x,half-182,half+53)+6*(1-ramp(x,half-182,half+53)));
   c.fillStyle=gradient(-rise,10,midInk,shore);c.fill();
   c.restore();break;
  }
  c.beginPath();c.moveTo(half-1,deck(half));
  for(let x=half;x<=road;x+=3)c.lineTo(x,bankAt(x)-3);
  c.strokeStyle=shore;c.lineWidth=10;c.stroke();c.strokeStyle=lit;c.lineWidth=1.5;c.stroke();
  c.restore();
 }
 if(kind==='shrine')return;
 const thick=12;
 for(let i=0;i<arches;i++){
  const x=-half+span*i,l=x+thick,h=x+span-thick;
  c.beginPath();c.moveTo(x,deck(x));c.lineTo(x+span,deck(x+span));
  c.lineTo(x+span,9);c.lineTo(h,9);c.lineTo(h,-8);
  c.bezierCurveTo(h,deck(h)+4,l,deck(l)+4,l,-8);
  c.lineTo(l,9);c.lineTo(x,9);c.closePath();c.fillStyle=shore;c.fill();
  c.beginPath();c.moveTo(l-3,-4);c.bezierCurveTo(l-3,deck(l),h+3,deck(h),h+3,-4);
  c.strokeStyle=midInk;c.lineWidth=3;c.stroke();
 }
 for(let i=0;i<=arches;i++){
  const x=-half+span*i;
  rect(x-16,-11,32,16,shore);rect(x-14,-7,28,2,midInk);
  rect(x-14,-3,28,4,groundInk);
 }
 for(let i=0;i<arches*6;i++){
  const x=lerp(-half,half,i/(arches*6)),v=x+span/6;
  line(x,deck(x),v,deck(v),8,shore);
  line(x,deck(x)-14,v,deck(v)-14,2,shore);
  line(x,deck(x)-14,x,deck(x),3,shore);
  if(i%6===0){
   line(x,deck(x)-31,x,deck(x),3,shore);
   box(x-5,deck(x)-39,10,14,4,'#b63e23');
   glow(x,deck(x)-32,21,'#ffba5a96');
  }
 }
 line(half,deck(half)-15,half,deck(half),3,shore);
}
function shipwreck(r){
 // A grounded cargo hull with broken ribs and a partly collapsed wheelhouse.
 c.save();c.rotate(-.078);
 c.beginPath();c.moveTo(-310,-85);c.lineTo(-86,-71);c.lineTo(17,-54);
 c.lineTo(26,-42);c.lineTo(48,-58);c.lineTo(235,-77);c.lineTo(298,-109);
 c.quadraticCurveTo(277,12,187,65);c.lineTo(-258,65);c.closePath();
 c.fillStyle=gradient(-110,33,midInk,shore,groundInk);c.fill();
 c.save();c.clip();
 for(let j=0;j<35;j++){
  const x=-300+17*j;
  rect(x,-96,2,147,'#0b14236e');rect(x+2,-77,2,89,'#d8995a4b');
  line(x,-76,x+6,-42+r()*45,4,'#9e532a44');
  if(j%2===0)oval(x+6,-42,5,4,groundInk);
 }
 rect(-330,-22,670,7,'#ac4e32');c.restore();
 rect(-233,-138,105,76,shore);rect(-246,-142,132,8,midInk);
 for(let j=0;j<7;j++)rect(-226+j*14,-129,9,11,j===2?lit:groundInk);
 line(-198,-128,-229,-215,8,shore);line(-232,-192,-191,-204,4,shore);
 line(-228,-206,-302,-81,1.6,shore);
 for(let j=0;j<7;j++){
  const x=36+j*25;
  line(x,-57,x+13,-82-r()*44,5,midInk);
 }
 c.restore();
}
function shorelineDistricts(){
 if(!temple&&!coast)return;
 const offset=planeX(3),cache=pal.districts??=new Map();
 const first=floor((offset-970)/2260),last=Math.ceil((offset+W+970)/2260);
 for(const i of cache.keys())if(i<first||i>last)cache.delete(i);
 for(let i=first;i<=last;i++){
  if(coast&&wrap(i,3)!==0)continue;
  const plan=estuaryPlan(i),x=plan.u-offset;
  if(x< -855||x>W+855)continue;
  if(!cache.has(i)){
   const canvas=surface(1500,352),old=c;
   c=canvas.getContext('2d');c.translate(750,352);
   const r=generator(salt(i,822));
   if(coast)shipwreck(r);else crossing(plan,r);
   c=old;cache.set(i,canvas);
  }
  const canvas=cache.get(i);
  c.drawImage(canvas,x-750,waterline-352);
  reflection(canvas,x-750,1500,waterline,61);
  if(coast){
   contact('wreck',plan.u,3,waterline,509,waterline+35,['frente']);
   for(let j=-3;j<=3;j++)rings(x+j*77,620,37,haze);
  }else{
   if(plan.kind==='bridge')for(let j=0;j<=plan.arches;j++){
    const dx=j*plan.span-plan.half;
    contact('pier',plan.u+dx,3,waterline,27,waterline+9,['jade']);
    rings(x+dx,waterline,14,haze);
   }
   for(const d of [-1,1]){
    if(d===1&&plan.kind==='shrine')break;
    rings(x+d*(plan.half+116),620,110,haze);
   }
  }
 }
}
// The rail is a continuous alignment through the industrial district.
// Vehicles move in world space, including when the camera stops.
function railway(){
 if(!city&&id!=='forja')return;
 const off=planeX(3),spacing=236;
 const trackY=u=>408+43*sin(u*.00094)+21*sin(u*.0019);
 const start=floor((off-90)/spacing),end=Math.ceil((off+W+90)/spacing);
 for(let i=start;i<=end;i++){
  const u=i*spacing,x=u-off,y=trackY(u),g=bank(u);
  const f=footprint(u,64,3);
  rect(x-26,f.high-15,52,f.low-f.high+22,shore);
  rect(x-14,y,28,g-y,midInk);rect(x-10,y,6,g-y,shore);
  line(x,y+75,x-61,trackY(u-61)+9,12,midInk);
  line(x,y+75,x+61,trackY(u+61)+9,12,midInk);
  rect(x-35,y+7,70,13,shore);
  if(i%3===0){
   rect(x-2,y-71,4,75,shore);
   line(x-11,y-71,x+12,y-71,2,shore);
   glow(x,y-68,16,lit+'b5');
  }
  contact('rail',u,3,f.low,52,f.low+7,['forja','neon']);
 }
 for(let u=spacing*start;u<spacing*end;u+=spacing/10){
  const v=u+spacing/10,x=u-off,b=v-off;
  line(x-.5,trackY(u)+6,b+.5,trackY(v)+6,15,shore);
  line(x-.5,trackY(u),b+.5,trackY(v),1.7,lit);
 }
 const motion=(city?153:81)*t+gust*14;
 const gap=city?2690:3660;
 for(let i=floor((off-motion-600)/gap);i*gap+motion<off+W+124;i++){
  for(let j=0;j<5;j++){
   const u=i*gap+motion+j*90;
   place(u-off,trackY(u),Math.atan2(trackY(u+45)-trackY(u-45),90));
   for(const d of [-30,30])oval(d,-4,4,4,groundInk);
   box(-44,-37,88,31,j===4?9:3,midInk);
   rect(-44,-11,88,3,city?lit:'#cd6c42');
   if(j!==4)line(42,-11,50,-11,4,shore);
   if(city||j===4){
    for(let k=0;k<7;k++)rect(-38+k*11,-31,8,11,city?'#95fcfc':'#fbd38b');
   }else for(let k=0;k<11;k++)rect(-37+k*7,-33,3,20,shore);
   if(j===4)glow(43,-17,25+12*pulse,sun);
   c.restore();
  }
 }
}
// Species have their own anatomy, scale and flight cadence. Flocks enter from
// beyond the image, cross it once, then stay offstage until the next pass.
function wildlife(){
 const kind=mono?'raven':desert?'raptor':temple?'heron':coast?'gull':null;
 if(!kind)return;
 if(audit)audit.species=kind;
 const [count,period,phaseOffset,rate,wing]={
  raven:[3,31,5,7.5,13],raptor:[1,46,8,2.1,21],heron:[2,39,4,3.4,19],gull:[5,29,6,5,12]
 }[kind];
 const flight=wrap(s.age+phaseOffset,period),cycle=floor((s.age+phaseOffset)/period);
 const speed=period*.58;
 if(flight>speed)return;
 const direction=salt(cycle,1401)%2?1:-1;
 const base=lerp(-480,W+480,flight/speed);
 const r=generator(salt(cycle,1402));
 const lift=s.lift=lerp(s.lift??0,clamp(.6*wind+.5*music.crest),1-Math.exp(-dt*1.4));
 for(let j=0;j<count;j++){
  const x=(direction===1?base:W-base)-j*direction*62;
  const y=(desert?172:coast?328:238)+55*sin(flight*.35+r()*.7)+31*j-68*lift;
  const phase=flight*rate+j*3,glide=ramp(sin(flight*.9+j),-.4,.7);
  const beat=sin(phase)*(desert?.15:.89-.64*glide);
  const size=wing*(.63+.39*r()),tone=mono?groundInk:shore;
  place(x,y);c.scale(direction*size/16,size/16);
  poly(tone,-9,-2,-5,-1,4,-2,6,0,1,2,-5,1,-10,3,-8,0);
  if(temple){
   line(-5,0,-15,1,.95,tone);
   c.beginPath();c.moveTo(3,0);c.bezierCurveTo(11,0,1,-6,10,-5);
   c.strokeStyle=tone;c.lineWidth=1.7;c.stroke();
   poly(tone,9,-6,17,-5,9,-4);
  }else poly(tone,3,0,5,-3,8,-2,11,0,6,.6);
  for(const sign of [-1,1]){
   const v=beat*14-3;
   c.beginPath();c.moveTo(-4,0);
   c.quadraticCurveTo(3*sign,v*.65,9*sign,v*.75-3);
   c.lineTo(17*sign,v+2);c.lineTo(9*sign,v*.74+1);c.lineTo(3,0);
   c.fillStyle=coast?'#dbd5ca':tone;c.fill();
  }
  c.restore();
 }
}
function vergeLife(){
 const off=planeX(4);
 for(let i=floor((off-158)/113);i*113<off+W+158;i++){
  const r=generator(salt(i,889)),u=i*113+r()*71,x=u-off;
  const imprint=note(floor(u/226),4);
  if(r()>.12+.72*imprint.growth+.26*noise(u/502,45))continue;
  const size=.55+.69*r()+.43*imprint.mass;
  const y=vergeY(u);
  if(industrial){
   if(!city||r()>.43)continue;
   const h=26+35*size;
   rect(x-6,y-h,12,h+5,groundInk);rect(x-4,y-h+4,2,h-7,midInk);
   rect(x-11,y-5,22,10,groundInk);
   for(let k=0;k<3;k++)rect(x-4,y-h+5+k*6,8,3,k<energy*4?blue:shore);
   glow(x,y-h+12,12+32*energy,blue+'a0');
   contact('light',u,4,y,22,y+5,['neon']);
  }else if(desert||snow){
   if(r()>.65)continue;
   for(let j=0;j<5;j++){
    const h=(5+17*r()**2)*size,z=u+r()*52-26;
    const f=footprint(z,h*1.6,4);
    stone(z-off,f.low,h*.8,h,r,groundInk,snow?haze:'#be683c');
    contact('rock',z,4,f.low,h*1.6,f.low+6);
   }
  }else{
   const n=5+floor(imprint.detail*11);
   for(let j=0;j<n;j++){
    const h=(12+r()**2*61)*size,z=u+r()*69-35,bottom=vergeY(z)+4;
    const dx=-h*.28*breeze(z-off,y)+13*sin(i+j);
    place(z-off,bottom);
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(0,-h*.52,dx,-h);
    c.lineWidth=1.6;c.strokeStyle=groundInk;c.stroke();
    oval(dx*.36+5,-h*.61,9,1.9,groundInk,-.56);
    if(mono)oval(dx,-h,2.3,8.5,groundInk,dx/h);
    else if(j%2===0){
     const w=3+r()*4,tint=temple?'#ffab8e':blue;
     if(!temple)glow(dx,-h,w*(3+4*high+2*pulse),tint+'b2');
     for(let k=0;k<4;k++)oval(dx+cos(k*1.56)*w*.54,-h+sin(k*1.56)*w*.54,w*.81,w*.37,tint,k*1.56);
     oval(dx,-h,w*.46,w*.46,'#fff9d8');
    }
    c.restore();
   }
   contact('reeds',u,4,y,12,y+4);
  }
 }
 silhouette(0,W,3,705,x=>vergeY(x+off));
 c.fillStyle=gradient(665,702,groundInk,shore);c.fill();
}
// A much closer crawler only crosses the camera briefly. The cycle has
// offscreen margins, including on portrait displays, and never drives combat.
function nearPass(clock){
 if(!attacks||a.reducedMotion)return null;
 const i=floor(clock/29),start=i*29+(i?4+salt(i,443)%14:8.3);
 const size=2.55+.55*noise(i,559),margin=110*size;
 const speed=1380+W*.41,f=(clock-start)*speed/(W+2*margin);
 if(f<0||f>1)return null;
 return {x:lerp(W+margin,-margin,f),y:819,size,age:(clock-start)*1.62};
}
function foreground(){
 if(factory){
  const pass=collision||worksState.danger?null:nearPass(worksState.nearTime);
  if(pass){
   const {x,y,size,age}=pass;
   c.save();c.globalAlpha=.16;
   bug(x+24,y,0,size,age-.02,true);
   c.globalAlpha=1;bug(x,y,0,size,age,true);
   c.restore();
  }
  return;
 }
 const offset=distance*1.28-W*.5-nearOffset;
 for(let i=floor((offset-380)/2490);i*2490<offset+W+380;i++){
  const x=i*2490-offset,score=note(floor(i*2490/226),5);
  if(salt(i,61)%100>32+60*score.growth||abs(x-W*.5)>W*.5+339)continue;
  place(x,790);
  const ink='#070912';
  if(forest||temple){
   c.rotate((salt(i,90)%10-5)*.024);
   if(temple){
    for(let k=-1;k<=1;k++){
     place(k*34,0,k*.054);rect(-7,-957,14,1060,ink);
     for(let v=0;v<11;v++)rect(-10,-v*89,20,7,'#192127');
     c.restore();
    }
   }else{
    const r=generator(salt(i,90));
    c.scale((i%2?1:-1)*(.75+r()*.6),1);
    shape(ink,'M-87 105 Q-10 -58 -35 -199 C-72 -546 -7 -502 -18 -955 L32 -956 C46 -471 -15 -566 35 -183 Q38 -47 85 113Z');
    shape(ink,'M0 -502 Q-92 -676 -154 -812 Q-96 -741 -55 -697 L-78 -820 -34 -708 14 -608Z');
    for(let k=0;k<11;k++){
     const dx=r()*42-25;
     line(dx,-230-k*28,dx+4,-336-k*28,1.3,'#181c27');
    }
   }
  }else if(industrial){
   rect(-22,-823,44,963,ink);rect(12,-823,5,963,'#232633');
   for(let j=0;j<6;j++)rect(-27,-100-j*143,54,10,ink);
   line(-21,-346,-170,-735,19,ink);
   rect(-182,-758,213,30,ink);rect(-178,-752,197,3,midInk);
   line(-163,-753,-163,-893,7,ink);
  }
  c.restore();
 }
}
function weather(){
 const r=generator(413+s.world);
 const count=rain?320:mono?69:factory?min(224,68*pollution):153;
 for(let j=0;j<count;j++){
  const depth=r(),size=.26+depth**3*2.27;
  const v=r(),u=r();
  const rawY=v*900+t*(rain?415:snow||temple?36:-14)*size;
  const y=wrap(rawY,900);
  const dx=gust*(9+size*25)+19*sin(gust*.46+j)*depth;
  const x=wrap(u*(W+68)-dx-distance*.22*depth,W+68)-34;
  const force=breeze(x,y);
  const light=clamp(.21+energy*.54+high*.26+wind*.19-depth*.26);
  c.globalAlpha=light;
  if(rain)line(x,y,x+size*(2+force*8),y-21*size,.52+high*.39,'#bed9ff97');
  else if(snow||temple)oval(x,y,2.6*size,size,temple?'#ffc2ac':'#ffffff',gust+j);
  else if(mono||id==='bosque')oval(x,y,2.9*size,size,mono||j%3?shore:lit,gust+j);
  else line(x,y,x+size*force*9,y-2*size,size,lit);
 }
 // A few particles approach the lens, crossing their own focal plane.
 for(let j=0;!mono&&j<22;j++){
  const z=wrap(.093*gust+j*.618,1),size=.4+z**3*6;
  const x=W*.5+(r()-.5)*W*(.23+z*1.7)-z*113;
  const y=420+(r()-.42)*(250+z*970);
  c.globalAlpha=sin(z*PI)*clamp(.1+.42*high+.22*wind);
  if(z>.64)glow(x,y,5*size,lit+'a8');
  oval(x,y,size*1.65,size*.7,temple?'#ffcacf':lit,gust+j);
 }
 c.globalAlpha=1;
 if(id==='bosque'||temple){
  for(let j=0;j<39;j++){
   const x=wrap(r()*W-gust*(20+r()*35),W),y=395+240*r()+42*sin(t*.73+j*83);
   const k=.5+.5*sin(t*2.1+j*25);
   glow(x,y,4+15*k+11*high,lit+'95');oval(x,y,1.4,1.4,'#fff7ce');
  }
 }
}
// Local coordinates are in anatomical units, with the hip as the torso origin.
// Cache the tailoring, boot and equipment outlines between frames.
const shapes=s.shapes??=new Map();
function shape(fill,d){
 if(!shapes.has(d))shapes.set(d,new Path2D(d));
 c.fillStyle=fill;c.fill(shapes.get(d));
}
function box(x,y,w,h,r,fill){
 c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
}
function place(x,y,angle=0){
 c.save();c.translate(x,y);c.rotate(angle);
}
function segment(x,y,u,v,length){
 place(x,y,Math.atan2(x-u,v-y));
 c.scale(1,Math.hypot(u-x,v-y)/length);
}
const ink='#100f1e',gold='#ffbb66',sunlit='#ffdc9b',leather='#563133';
const lean=.068+(factory?.15*(strideBoost-1):0)+run*(.145-.09*effort)-.079*jog+.14*sprint+
 .26*pack+.47*pull+.59*push-.105*glance+.105*strain-.094*heave-.044*packet+
 (gait('torso')*(1-.72*run)+.023*effort*sin(2*phase+.48))*(1-resting)+.012*breath+
 .135*thought+.19*weary-.115*fear+.134*despair+.31*tripOver+.90*folded*free+.13*folded*(1-free)
 -.095*exhale+(neutral?.026:female?-.022:alien?.075:0);
const shoulderTurn=lerp(1.32*gait('shoulder'),-5.2*cos(phase+.19),run)*(1-resting);
const chest=-66-(neutral?3:alien?5:0)-breath*(1.05+1.38*folded)+effort*2.4-5*fear+3*weary+4*exhale;
const headPitch=.135-.093*run+.14*effort-.55*glance+.19*strain-.21*heave+gait('neck')*(1-resting)+.019*breath+
 .33*thought+.27*weary+.12*fear-.25*despair+.13*tripOver+.72*folded-.17*exhale;
const point=(x,y)=>[hipX+x*cos(lean)-y*sin(lean),hipY+x*sin(lean)+y*cos(lean)];
const [neckX,neckY]=point(6,chest-15);
const headX=neckX+3+effort*3-5*fear+2*thought,headY=neckY-10+2*effort+3*fear+2*folded;
const tension=ramp(pull,.13,.63);
const impulse=1.6*sin(phase*2-.7)+3*heave-2.4*strain;
const travelSpeed=follow('roadSpeed',walk.rest?0:(position-last)/max(.001,dt),.095,.16);
const inertia=follow('haul',travelSpeed,.34,.25)-travelSpeed;
const cartBase=98+impulse+.7*sin(position*.076)+min(7,max(-8,inertia*.06));
const cartY=-138+.93*sin(position*.24)+.51*sin(position*.46);
const sledX=-123+impulse+1.2*breath+min(10,max(-9,inertia*.085));
const sledY=id==='orbita'?-29:-31;
const slack=3+10*resting+max(0,inertia*.07)+4*(1-load);
const gripLimit=humerus+forearm-.25;
const shoulder=side=>point(shoulderTurn*side,chest+(side===1?1:-2));
function gripX(side){
 const [sx,sy]=shoulder(side),dy=cartY-(side===1?0:6)-sy;
 return sx+Math.sqrt(max(0,gripLimit**2-dy**2))-(side===1?0:5);
}
const cartX=push?min(cartBase,gripX(1),gripX(-1)):cartBase;
const [handleX,handleY]=shoulder(1);
const ropeY=hipY-11+4*heave;
const ropeHand=[max(-25+4*sin(phase)+6*strain,handleX-Math.sqrt(max(0,gripLimit**2-(ropeY-handleY)**2))),ropeY];
const [parcelX,parcelY]=point(43,-39);
const strapLag=pack?follow('strapPitch',lean,.095):lean;
// Torso and limbs share the same light direction, but the far side falls into
// shadow. The jacket, boot and finger outlines overlap at flexing joints.
const tech=industrial||snow,lined=snow||mono,wraps=desert||temple;
const shadow=mono?'#050609':'#10111b';
const shaft=tech?'#222732':'#2e2630';
// Hem length, width, flexibility, damping, scarf length, knee reinforcement.
// These dimensions stay fixed for a shot, including when the song changes.
const cuts=s.cuts??=[
 [46,1.17,.48,9,3.3,0], [9,1.04,.59,12,3.8,1], [7,1.06,.35,15,0,2],
 [42,1.10,1.15,8,5.8,0], [39,1.02,1.2,7,6.8,0], [23,1.2,.52,14,0,2],
 [27,1.3,.34,14,0,2], [7,1,.65,13,0,1], [6,1.07,.21,16,0,2],
 [16,1.14,1.1,8,4.6,0], [8,.99,.69,11,4.4,1], [30,1.05,.72,10,3.6,0]
];
const [tail,volume,flex,drag,ribbon,reinforced]=cuts[s.world];
const longCut=!!(Math.imul(((a.seed??1337)^(s.world+1)*92821^(s.lap||0)),2654435761)>>>31);
const hem=tail+(longCut?tech?5:9:0),broad=build*volume;
const airFlow=wind*(deep?.06:factory?.15:1)+(deep?.72:1)*clamp(travelSpeed/440);
const loose=flex*(pack?.64:1)*(rain?.8:1);
const springTarget=loose*(airFlow*13+3.8*sin(phase*2-1.1)*(1-resting)-.033*inertia);
const flare=s.hem=lerp(s.hem??0,springTarget,1-Math.exp(-dt*drag*.58));
const gustEdge=follow('tailEdge',flare,.068+flex*.065);
const tuft=follow('tuft',(.7+.9*run)*sin(phase*2-.9)*(1-resting)+.12*breath,.045);
const earLift=follow('membrane',.43+.38*glance+.13*sin(s.breath-.5)-.43*fear-.34*sprint,.13);
const lining=mono?'#212530':id==='bosque'?'#328f95':temple?'#9c2832':desert?'#c49b69':cloth;
function textile(x1,x2,base,edge){
 const g=c.createLinearGradient(x1,0,x2,0);
 g.addColorStop(0,shadow);g.addColorStop(.41,base);g.addColorStop(.8,base);
 g.addColorStop(.95,edge);g.addColorStop(1,shadow);return g;
}
function leg(foot,isNear){
 const x=hipX+(isNear?hipTurn:-hipTurn);
 const [kx,ky]=isNear?nearKnee:farKnee,heel=ankle(foot);
 const rim=isNear?trim:water;
 c.save();c.lineJoin='round';
 segment(x,hipY,kx,ky,59);c.scale(build*(wraps?1.16:snow?1.22:reinforced?1:.98),1);
 shape(textile(-15,16,isNear?shaft:shadow,rim),'M-15 -6 Q-20 4 -15 14 L-17 22 -13 30 -14 36 -9 49 -11 55 Q-8 68 4 68 L11 61 10 53 Q15 29 16 15 L13 -6Z');
 shape('#02050d88','M-15 4 Q-3 18 10 27 L-10 18 -4 27 -14 26Z M-13 37 Q-9 46 9 48 L-4 49 4 56 -10 53Z');
 line(-7,8,-4,41,.85,'#97918c60');
 if(isNear&&tech){
  box(-14,15,19,21,2,shadow);box(-14,14,20,6,1,'#48404a');line(-10,18,-7,18,1,trim);
  line(-9,41,10,40,3,ink);
 }
 c.restore();
 segment(kx,ky,heel.x,heel.y,57);c.scale(alien?.76:build*(snow?1.18:1),1);
 shape(textile(-12,10,isNear?shaft:shadow,rim),'M-8 -4 Q-9 4 -12 13 Q-15 21 -9 35 L-6 55 6 56 9 11 11 1 Q7 -9 -3 -9Z');
 shape(shadow,'M-10 25 L8 21 7 50 -8 51Z');
 shape(isNear?'#3e3233':'#17151c','M-7 26 L7 24 6 49 1 46 -5 37Z');
 for(let i=0;i<4;i++)line(-9+i*.65,27+i*5,7,24+i*5,1.7,mono?ink:'#635354');
 if(tech){
  shape(textile(-5,12,'#383743',rim),'M3 -8 Q13 -9 12 3 L7 13 -3 10 -5 -3Z');
  if(factory){
   box(-11,-8,24,21,5,ink);box(-8,-6,19,15,4,isNear?cloth:'#493735');
   line(-6,-4,8,-4,2,rim);box(-11,17,21,7,1,ink);rect(-8,18,16,3,'#bc925b');
  }
  line(7,16,6,43,2,shadow);line(7,19,7,24,1.45,trim);
 }else line(-7,1,7,5,1.5,'#0303147a');
 c.restore();
 if(alien){
  line(heel.x,heel.y,foot.x,foot.y,11,shadow);
  line(heel.x,heel.y,foot.x,foot.y,6,isNear?cloth:shaft);
  oval(heel.x,heel.y,6,6,shadow);oval(heel.x+1,heel.y-1,3,3,trim);
 }
 place(foot.x,foot.y,foot.angle);
 if(snow||desert||flats){
  shape(snow?'#526475':desert?'#784231':'#b98c6a','M-9 -18 L7 -18 8 -5 12 0 -8 2Z');
  line(-9,-16,8,-15,3,trim);line(-9,-10,8,-8,2,ink);
 }
 if(alien){
  shape(shadow,'M-5 -10 Q4 -8 7 1 L20 6 Q24 7 23 12 L10 12 5 10 -9 12Z');
  line(2,2,18,7,4,isNear?lining:shaft);line(14,7,21,9,1.8,trim);
  c.restore();c.restore();return;
 }
 shape(shadow,'M-8 -14 L7 -13 8 -5 Q10 1 21 3 Q26 5 23 12 L10 12 1 10 -1 12 -9 12Z');
 shape(isNear?'#35282a':ink,'M-8 -11 L6 -11 Q7 1 21 4 L22 7 -8 7Z');
 shape('#04050ab5','M-8 -4 L-4 -4 5 4 15 5 22 7 -8 7Z');
 line(-8,8,22,8,1.3,isNear?'#926747':water);
 line(12,1,21,4,.93,rim);
 for(let j=0;j<4;j++)line(1+j*2,-7+j*2.6,7+j*1.5,-8+j*2.6,1.1,mono?ink:'#897164');
 c.restore();c.restore();
}
function coat(){
 place(hipX,hipY,lean);
 c.scale(broad*(1+.014*breath),-chest/66);
 if(wraps||mono||paper){
  // The two tails open separately, with the far panel behind the near one.
  const tip=-26-gustEdge-8*sin(phase)*(1-resting);
  poly(shadow,-21,-23,13,-19,5,hem+1,tip,hem+9,tip-5,hem-2);
  poly(lining,-17,-19,7,-18,tip+14,hem+3,tip,hem+6);
  line(tip+2,hem+3,tip+12,hem-1,1.6,trim);
 }
 c.fillStyle=textile(-36,23,cloth,trim);
 c.beginPath();c.moveTo(-19,-61);
 c.bezierCurveTo(-27,-48,-14,-31,-29-flare,hem-3);
 c.quadraticCurveTo(-8,hem+8,20,hem*.48);
 c.quadraticCurveTo(14,-26,22,-46);
 c.quadraticCurveTo(24,-77,6,-79);
 c.quadraticCurveTo(-21,-80,-19,-61);c.fill();
 poly('#03071969',-17,-42,-5,-21,-24-flare,hem,0,hem-3,-4,1,9,hem-10,4,-29);
 shape('#08091385','M-18 -63 Q-6 -34 17 -37 L-4 -32 10 -27 -10 -29 -18 -18Z M-18 -19 L14 -25 0 -17Z');
 // Curved storm flap, stitching, gusset and a hanging zip pull.
 c.beginPath();c.moveTo(-15,-64);c.quadraticCurveTo(-4,-51,-10,-27);
 c.strokeStyle=shadow;c.lineWidth=1.7;c.stroke();
 for(let j=0;j<13;j++)line(14-j*.25,-57+3*j,14.5-j*.25,-56+3*j,.62,trim);
 line(14,-43,11-2*sin(phase),-36,1.35,gold);
 shape('#10132277','M-19 -27 Q-8 -23 13 -34 L2 -25 -17 -20Z M-20 -1 Q-1 4 15 -6 L9 0 -10 8Z');
 line(16,-60,12,-16,1.9,shadow);line(15,-54,13,-32,.82,trim);
 if(factory){
  shape(ink,'M-24 -60 L-16 -78 13 -80 26 -57 20 -33 -16 -30Z');
  shape(textile(-23,25,cloth,trim),'M-21 -58 L-14 -74 12 -76 23 -56 18 -38 -14 -36Z');
  for(let j=0;j<3;j++){
   const y=-43+j*9;
   line(-17,y,18,y-4,5,'#452e29');line(-16,y-2,18,y-6,1.7,'#d99750');
  }
  if(longCut){
   poly(ink,-21,-13,18,-14,16,16,-12,23,-25,15);
   poly(cloth,-19,-10,16,-12,14,12,-12,19,-22,13);
   line(-19,11,13,7,3,trim);box(-15,-3,12,10,2,shaft);
  }
  casing(-29,-64,10,40,'#775332','#bf9a60');
  for(const y of [-57,-37])rect(-30,y,13,4,'#30292a');
  box(-24,-20,46,11,3,ink);
  for(const u of [-22,-7,8]){box(u,-19,13,14,2,'#654334');rect(u,-18,12,3,'#ba8554');}
 }
 if(lined)for(let j=0;j<6;j++){
  const y=-55+12*j;line(-19,y,14,y+3,1.6,'#11172787');
  line(-16,y+2,12,y+5,.6,trim+'6a');
 }
 if(mono||id==='bosque'||rain){
  const edge=-27-.43*gustEdge;
  poly(shadow,-19,-68,13,-61,3,-37,edge-3,-34,-23,-52);
  poly(lining,-18,-72,15,-60,3,-41,edge,-38,-22,-57);
  line(edge,-38,2,-41,rain?2.6:1.35,trim);
  if(rain)for(let j=0;j<4;j++)line(9-7*j,-59+3*j,8-7*j,-56+4*j,.9,'#caf6ff99');
 }else if(wraps){
  poly(lining,-15,-70,16,-58,3,-17,-10,-14,4,-52);
  line(-11,-69,11,-49,3,trim);line(11,-49,-4,-15,2,shadow);
  line(-22,-16,17,-19,10,temple?'#4e1d28':'#76473b');
 }else if(paper){
  for(let j=0;j<4;j++){
   const x=-16+8*j,dx=-flare*(4-j)*.25;
   poly(j%2?lining:shadow,x,-8,x+8,-9,x+6+dx,hem-6*j,x-3+dx,hem+2-6*j);
   line(x,-8,x+dx,hem-6*j,1,trim);
  }
 }else if(id==='forja'){
  poly(leather,-17,-65,12,-62,20,9,-21,14);line(-17,-57,12,-54,2,'#dd965a');
  box(-7,-47,15,13,2,'#45222a');
 }else if(flats){
  poly('#f5c78e',-18,-67,9,-68,16,-42,8,-13,-18,-7,-26,-25);
  line(9,-60,5,-17,1.7,'#773b37');
 }else if(deep){
  for(let j=0;j<4;j++)line(-19,-10+j*3,14,-13+j*3,1.35,'#301622b3');
  line(-14,-53,12,-55,2,trim);
 }
 line(-21,-11,18,-13,7,shadow);box(11,-16,7,7,1,trim);box(13,-15,4,4,1,ink);
 if(longCut&&!wraps&&!factory){
  line(-20,-34,7,-21,3,shadow);box(-14,-33,12,9,2,lining);line(-12,-31,-5,-31,1.5,trim);
 }
 if(snow){
  line(-19,-67,-11,-74,4,'#d8f8ff');line(-23,-61,-19,-66,2,'#f0ffff');
 }
 if(!wraps){
  box(-19,-15,15,15,2,'#211e26');box(-20,-15,17,5,2,'#423840');box(-13,-13,3,3,1,trim);
 }
 if(pack||pull||temple){
  shape('#191721','M-19 -69 Q9 -88 20 -62 L14 -44 -11 -12 -20 -14 7 -52 Q12 -69 -15 -61Z');
  line(15,-51,-13,-14,1,'#b5724e');box(6,-54,11,7,1,'#be7850');box(8,-53,7,4,1,ink);
 }
 if(id==='frente'){
  line(-21,-64,-19,-17,9,shadow);line(-21,-63,-19,-24,2.7,'#687171');
  box(-29,-55,10,33,2,'#252932');line(-27,-51,-27,-41,1.5,lit);
 }
 c.restore();
}
function face(){
 line(neckX-3,neckY+12,headX,headY+4,alien?11:15,alien?'#205764':'#35252b');
 place(headX,headY,headPitch);
 const hood=lined||desert||id==='bosque';
 const blink=wrap(t+sin(t*.67)*.27,4.81)<.125;
 // Rotate the face away through a back view, preserving the skull volume.
 const turnBack=escape?beat(.17,1.4,.42):acting==='relief'?beat(.12,1.67,.52):0;
 const away=sin(PI*turnBack);
 if(turnBack){
  c.translate(-3*turnBack,-1.6*away);
  oval(-1,-5,15,16,alien?'#246973':factory?'#b56726':hood||tech?cloth:shadow);
  if(away>.15)line(-11,-9,12,-10,2,trim);
  c.scale(cos(PI*turnBack),1);
 }
 if(alien){
  // Paired fins share a fold at the occipital ridge. Their tips lag the gaze.
  for(let i=0;i<2;i++){
   place(-12,-11,-.33+earLift*(hood||factory?.27:1)+.48*i);
   const span=(hood||factory?.66:1)*(i?.95:1.12);c.scale(span,1);
   shape(i?'#26717b':'#174353','M1 1 Q-6 -14 -44 -9 Q-30 -4 -25 3 Q-15 11 1 6Z');
   shape(i?'#6ac7b2':'#346e7b','M-2 -2 Q-16 -10 -41 -9 L-22 -4 -12 3Z');
   line(-32,-7,-6,2,1.35,i?'#9af2ce':trim);c.restore();
  }
  shape(textile(-36,16,'#277381','#a0eed3'),'M-37 -14 Q-25 -28 -6 -24 C11 -24 20 -15 15 -2 Q11 12 4 13 Q-3 13 -6 5 C-12 -5 -27 1 -37 -14Z');
  shape('#163448','M-26 -10 Q0 -12 15 -6 Q10 4 3 4 L-6 -3Z');
  oval(7,-4,7,blink?.85:4.7,'#041723',-.22);
  oval(9,-4,3.2,blink?.35:3,'#d6feab',-.22);
  if(!blink)oval(10,-4,1.2,2.6,'#123d3f');
  for(let j=0;j<4;j++)oval(-7-4*j,-15+sin(j)*2,1.6-j*.19,1.35,trim);
  line(6,7,10,5,1.25,shadow);
  if(hood||factory||tech){
   shape(textile(-30,8,cloth,trim),'M-34 -14 Q-21 -29 -3 -27 L12 -23 17 -16 Q-2 -22 -13 -11 L-12 3 -5 11 -13 13 -23 -4Z');
   line(-25,-18,-8,-23,2.3,trim);oval(-14,-6,5,6,ink);oval(-14,-6,3,3,lit);
   if(factory){
    line(-5,-14,17,-12,5,trim);box(9,-22,10,9,2,ink);
    rect(16,-20,4,6,'#fff9bc');glow(20,-18,13,'#ffe78099');
    line(-20,-17,-7,-22,3,trim);line(-10,3,7,12,4,shaft);
   }
  }
 }else{
 if(female){
  place(-18,-9+tuft*1.9,-.27+.1*tuft);
  const cap=hood||factory;
  oval(-5,0,13,12,cap?cloth:'#331f31');
  for(let j=0;j<9;j++){
   const z=tau*j/9;
   oval(-6+cos(z)*9,sin(z)*8,5.3,4.9,cap?lining:j%2?'#271927':'#3f2430');
  }
  line(-2,-9,3,8,3.4,trim);line(-10,-10,-4,-11,1.1,cap?trim:'#985f51');
  c.restore();
 }
 if(female||neutral){
  shape(textile(-14,16,neutral?'#a36756':'#864439',neutral?'#ffcea0':'#e39360'),
   'M-13 1 Q-19 -20 1 -19 Q14 -19 12 -6 L16 0 13 1 12 6 Q11 12 7 11 L-2 8 -11 6Z');
  poly('#64333188',-9,-3,2,3,11,2,5,8,-5,7);
  if(female){
   shape('#291c28','M-17 5 Q-23 -12 -12 -19 Q-1 -26 11 -17 L13 -10 Q7 -17 1 -9 L-3 -4 -7 4Z');
   line(-15,-11,0,-19,2,trim);oval(-2,5,1.8,3.1,gold);
  }else{
   shape(shadow,'M-13 6 L-19 0 -15 -4 -21 -10 -13 -11 -16 -21 7 -25 19 -17 12 -6 9 -12 2 -3 3 -11 -10 1Z');
   shape('#526278','M-16 -19 L7 -24 16 -18 -1 -16 -9 -10 -4 -18Z');
   line(-15,-10,-7,-14,2.2,trim);
  }
  line(5,-6,11,-6+fear*2,1.6,shadow);
  line(7,-3,12,-3,1.3,ink);
  if(!blink)oval(10,-3,.85,1.25,sunlit);
 }else{
 // Ear, jaw, nose bridge, forehead, temple and cheek in profile.
 shape(shadow,'M-12 7 C-21 -12 -7 -23 6 -18 Q15 -14 13 -6 L14 -3 17 2 14 3 13 7 12 12 5 13 -4 9Z');
 shape(mono?'#101113':textile(-3,16,'#8f523b','#f1ad6e'),'M-3 -6 L5 -15 11 -12 13 -7 12 -4 16 1 13 2 13 4 11 5 13 6 12 10 Q10 12 3 10 L-3 4Z');
 shape('#0b0b11a6','M1 -5 L7 -6 12 -4 8 -2 3 -2Z M-2 1 L5 6 12 7 12 11 3 13 -3 7Z');
 shape(shadow,'M-11 8 L-15 -1 -14 -12 -16 -14 -7 -19 -10 -21 4 -19 8 -21 15 -15 13 -9 7 -13 4 -8 1 -3 -1 3 -3 -1 -6 6Z');
 oval(-2,.2,2.2,3.5,mono?ink:'#714336',-.3);
 line(7,-5,12,-5.5,1.3,ink);
 if(!blink)line(10,-3,11.1,-3,.85,sunlit);
 }
 oval(11,5,1.8,.55+pant*max(0,breath)*.72,shadow);
 if(flats){
  oval(-1,-14,34,4.7,'#73432f',-.05);
  shape('#e0a968','M-18 -15 L-13 -26 6 -27 12 -15Z');
  line(-16,-17,11,-18,3,lining);line(-29,-14,28,-16,1.6,'#ffdf95');
 }
 if(factory){
  // Sealed copper helmet, smoked faceplate, filter and work light.
  shape(ink,'M-21 6 L-21 -11 Q-16 -30 4 -27 L17 -21 22 -8 19 11 10 17 -10 14Z');
  shape(textile(-21,20,cloth,trim),'M-19 3 L-18 -13 Q-9 -30 7 -24 L16 -18 19 -11 -5 -7 -9 9Z');
  shape(gradient(-10,7,'#646461','#15191e','#302e25'),'M-5 -9 L20 -11 18 2 5 7 -6 3Z');
  poly('#a8b9af',3,-7,18,-9,16,-6,9,-4);
  line(-16,-14,-7,-21,2,'#d9a464');line(-6,-21,3,-20,1.5,'#f5c587');
  line(-16,-11,20,-14,3,trim);
  if(neutral){
   poly(ink,-19,-16,-10,-31,7,-30,25,-16,14,-14);
   poly(cloth,-15,-17,-8,-28,5,-27,19,-17);
   line(-9,-25,5,-24,2,trim);
   line(-22,-6,-26,-24,2.6,shaft);oval(-26,-24,2,2,trim);
  }
  if(female){
   line(-22,-8,-17,-18,4,trim);
   poly('#531e1b',-17,-19,-12,-23,1,-25,11,-20,-3,-20);
  }
  box(10,-23,9,10,2,ink);rect(16,-21,4,6,'#fff9bc');glow(20,-18,13,'#ffe78099');
  oval(-10,-2,9,10,ink);oval(-10,-2,6,7,'#845342');oval(-10,-2,4,4,shaft);
  poly('#855536',3,6,15,2,21,6,17,14,6,15);
  for(let j=0;j<3;j++)line(10+j*3,6,9+j*3,11,1.6,ink);
  line(-11,4,-6,13,5,ink);
  bearing(-10,-2,6);
  cable(-12,3,-19,17,5,3,'#47392d');
 }else if(temple){
  oval(-10,-18,7,5,ink);
  shape('#512e29','M-38 -7 Q-20 -14 -4 -28 L32 -10 Q20 -7 -38 -7Z');
  shape('#b37446','M-37 -8 L-4 -28 31 -10 5 -12Z');
  for(let j=-29;j<31;j+=5)line(-4,-27,j,-10,1,'#442b2c89');
  line(-37,-8,32,-10,1.4,gold);
 }else if(lined||desert||id==='bosque'){
  shape(textile(-21,16,cloth,trim),'M-16 15 Q-24 5 -18 -12 Q-12 -25 6 -21 Q15 -19 17 -10 Q3 -11 2 -4 Q-1 6 6 13 L-8 17Z');
  shape('#05061689','M-18 9 Q-14 -6 5 -14 L-4 0 2 12Z');
  if(snow||desert){
   line(3,-8,16,-6,5,ink);line(7,-8,15,-7,1.85,trim);
   poly(cloth,-1,5,14,2,13,12,0,16);
  }
 }else if(tech){
  shape(textile(-19,18,'#2c3441',trim),'M-15 5 Q-22 -20 -3 -21 Q14 -22 17 -8 L5 -6 -6 8Z');
  line(-1,-7,16,-7,6,shadow);line(4,-8,16,-8,1.8,lit);
  oval(-5,-3,6,7,shadow);oval(-5,-3,4,4,shaft);
  if(!push)poly(ink,4,4,16,1,15,11,6,14);
 }
 if((deep||paper||city||id==='bosque'||id==='forja')&&!neutral){
  c.beginPath();c.arc(-3,-6,14,PI,PI*1.73);c.strokeStyle=ink;c.lineWidth=3.6;c.stroke();
  oval(-6,-1,6.2,7.6,ink);oval(-6,-1,4.7,5.9,'#474556');
  oval(-6,-1,3.7,4.7,blue);oval(-6,-1,2.7,3.6,ink);
  glow(-6,-1,6+18*pulse,blue+'93');
 }
 if(neutral){line(-15,-9,-7,-12,3,ink);line(-15,-10,-8,-13,1.65,'#d9f7ff');}
 if(female&&tech)line(-15,-12,-7,-18,2.3,trim);
 }
 c.restore();
 place(neckX,neckY+6,lean*.48);
 shape(lining,'M-24 -7 Q-7 4 18 -2 L13 12 Q-11 11 -25 1Z');
 shape('#07081973','M-23 -4 Q-6 6 17 1 L9 5 -10 6Z');
 line(-19,-5,1,0,1,trim);
 if(female){
  poly(trim,-18,1,13,5,6,12,-12,9);line(-14,3,4,8,1.7,lining);
 }else if(neutral){
  poly(shadow,-25,-12,-12,-7,2,8,-15,10);line(-22,-10,-14,5,1.4,trim);
 }
 c.restore();
}
// A damped chain of fabric angles carries the collar's motion downstream.
// Fixed link lengths and a bounded turn keep the cloth from folding through itself.
// Advance the fabric once, independent of the number of render passes.
const nSilk=18;
if(s.silk?.id!==id)s.silk={id,angles:new Float32Array(nSilk).fill(.42),rates:new Float32Array(nSilk)};
if(ribbon&&visible&&dt>0){
 const {angles,rates}=s.silk;
 const steps=min(32,Math.ceil(dt*120)),h=min(dt,.25)/steps;
 for(let j=0;j<steps;j++)for(let k=0;k<nSilk;k++){
  const drop=1.27-1.33*clamp(airFlow*.86);
  const wave=(.09+.17*airFlow)*sin(3.3*gust-.38*k)+.14*sin(phase*2-k*.26)*(1-resting);
  const target=min(1.44,max(-.58,drop+(wave-.0009*inertia)*flex));
  const pullFrom=k?.66*angles[k-1]+.34*target:target*.55;
  rates[k]+=((138+63*flex)*(pullFrom-angles[k])-(drag+7)*rates[k])*h;
  angles[k]=min(1.48,max(-.62,angles[k]+rates[k]*h));
 }
}
function scarf(){
 if(!ribbon)return;
 const [x,y]=point(-15,chest-5);
 const n=nSilk,len=ribbon*(longCut?1.13:.86),{angles}=s.silk;
 c.beginPath();c.moveTo(x,y);
 let u=x,v=y;
 for(const angle of angles){
  u-=len*cos(angle);v+=len*sin(angle);c.lineTo(u,v);
 }
 for(let k=n-1;k>=0;k--){
  c.lineTo(u,v+11-7*k/n);u+=len*cos(angles[k]);v-=len*sin(angles[k]);
 }
 c.fillStyle=temple?'#a22b25':desert?'#b87349':lining;c.fill();
 let tx=x,ty=y;
 for(let k=0;k<n;k++){
  const a=angles[k],xx=tx-len*cos(a),yy=ty+len*sin(a);
  line(tx,ty+1,xx,yy+1,.9,trim+'be');tx=xx;ty=yy;
 }
}
// Keep the operator's aim and encounter timing on the same clock as the road.
function patrol(){
 const state=worksState;
 if(!state||!visible||!attacks){
  if(state){state.wave=null;state.remains=[];}
  return null;
 }
 const remains=state.remains??=[];
 while(remains.length&&(t-remains[0].time>=1.55||remains[0].u<distance-W*.5-310))remains.shift();
 if(!dt&&!state.wave)return null;
 const toTrack=crossingAt(roadU)-roadU;
 if(!state.wave&&!collision){
  state.nextWave-=dt*attacks;
  if(state.nextWave<0&&(toTrack< -500||toTrack>2600)){
   const n=state.shots++,kind=n%6===5?3:n%3;
   state.wave={age:0,laser:n%2===1,kind,size:[1,1.28,1.08,1.64][kind],count:kind===3?1:2+n%2};
  }
 }
 const w=state.wave;
 if(!w)return null;
 w.age+=dt;
 const first=2.03+(w.kind===3?.67:0),open=.68;
 const dead=min(w.count,max(0,floor((w.age-first)/.64)+1));
 const space=W-center;
 const sight=camera.road.right-center;
 const size=min(w.size,space/660);
 // Reserve the far side of the road for the fireball. A pushed cart must
 // also clear the leading mandibles, including on narrow screens.
 const stopRange=max(max(space,sight)*.61,scale*249*push+105*size);
 if(dead>(w.dead??0)){
  for(let k=w.dead??0;k<dead;k++){
   const lag=max(0,w.age-first-k*.64);
   const at=lerp(roadU,footU,dt?clamp(lag/dt):0);
   remains.push({u:at+stopRange,kind:w.kind,size,time:t-lag});
  }
  w.dead=dead;
 }
 if(w.age>first+(w.count-1)*.64+.43){
  state.wave=null;state.nextWave=7+salt(state.shots,310)%9;return null;
 }
 const left=first+.64*dead-w.age;
 // Let the lead bug clear the edge of the zoomed view before opening fire.
 // Later bugs sprint through the same kill point, one shell length apart
 // or more. Their paths depend on time to impact, never on who is alive.
 const viewWidth=camera.road.right-camera.road.left;
 const aimRange=sight-max(.073*viewWidth,105*size+.016*viewWidth);
 const stride=max(192*size,(aimRange-stopRange)*.7);
 const approach=(aimRange-stopRange)/(first-open);
 const rangeAt=(remaining,index)=>{
  if(index)return stopRange+stride*remaining/.64;
  const entry=max(0,remaining-first+open)/open;
  return stopRange+approach*remaining+(sight+108*size-aimRange-approach*open)*entry*entry;
 };
 const range=rangeAt(left,dead);
 const lift=ramp(w.age,.08,open-.05)*(1-ramp(w.age,first+(w.count-1)*.64,first+(w.count-1)*.64+.4));
 const flash=w.age>=open&&dead<w.count?(w.laser?1:1-ramp(wrap(w.age-open,.128),.015,.091)):0;
 // Fire the last round right before impact as well.
 const power=dead<w.count?max(flash,1-ramp(left,0,.09)):0;
 // A hinged mount takes over while the operator is working or acting.
 // A wave must never override an authored grip, a stumble or a resting pose.
 const mounted=!free||acting!=='auto'||resting>.1;
 const [x,y]=mounted?[headX+30-4*power,headY-55-16*push+3*sin(phase)]:point(8-6*power,chest+13);
 const pitch=Math.atan2(-54*size/scale-y,range/scale-x);
 return {...w,size,dead,left,range,rangeAt,first,open,lift,power,x,y,pitch,mounted};
}
// Side-on burrowing insect. The shell bridges two sets of legs, while
// each overlapping plate follows its own section of the curved abdomen.
function bug(x,y,kind,size,age,near=false,charge=0){
 place(x,y);c.scale(size,size);
 const dark=near?'#06070c':'#21181d',leg=near?dark:'#68392e';
 const [light,mid,low]=near?['#28202a','#110f18','#0a0910']:[
  ['#e2c387','#956244','#452834'],['#b2bbcb','#506384','#2a273f'],
  ['#d7ad7b','#8f4b47','#46263b'],['#b2bd88','#5c6e51','#292435']
 ][kind];
 const phase=age*17,heave=2.2*sin(phase*2);
 oval(1,-1,81,7,'#100c1199');
 function legs(side){
  for(let j=0;j<4;j++){
   const stride=phase+PI*(j+side)+.28*j;
   const u=-41+27*j,knee=u+13*(j-1.5)+8*cos(stride);
   const h=-34+heave+6*cos(stride),v=-max(0,sin(stride))*14;
   const toe=u+16*(j-1.5)+16*cos(stride)+side*6;
   line(u,-38+heave,knee,h,9,dark);
   line(knee,h,toe,v-4,6,dark);
   poly(dark,toe-2,v-11,toe+5,v,toe-12,v);
   if(!near&&side){
    line(u,-40+heave,knee,h-1,5,leg);line(knee-1,h,toe-1,v-6,2.5,'#98583c');
    oval(knee,h,5,6,'#4e2924');oval(knee-1,h-2,3,2,'#ba7a58');
    line(u,-39+heave,knee,h-4,1.6,'#b78761');
   }
  }
 }
 legs(0);
 place(0,heave);
 oval(4,-41,69,23,dark,-.02);
 // Jaw and submandibular pouch tuck under the foreplates.
 place(-54,-34-charge*4,-.17+charge*.26);
 oval(-7,3,21,16,dark);
 oval(-8,3,16,12,gradient(-10,13,mid,low,dark));
 oval(-6,9,11+charge*4,6+charge*4,near?dark:gradient(0,16,'#d0cf83','#777238','#4e3427'));
 for(const d of [-1,1]){
  const a=3+charge*6+1.5*sin(phase);
  poly(dark,-17,0,-25,d*a-3,-39,d*a+2,-27,d*a+5,-16,9);
  line(-21,1,-32,d*a+1,2.4,near?dark:'#b99065');
 }
 oval(-21,0,6,5,dark);oval(-22,-1,2.8,1.6,near?'#96482d':'#ffac4c');
 if(charge>0&&!near)glow(-31,2,charge*18,'#c4ff60ce');
 c.restore();
 // Each shell segment is a curved band with a shadow under the next rim.
 // Low, broad ends and a raised central arch keep the head close to ground.
 const top=[-49,-68,-81,-90,-92,-87,-76,-62,-46];
 const bottom=[-27,-30,-34,-37,-37,-34,-30,-27,-25];
 for(let j=7;j>=0;j--){
  const u=-68+j*18,a=top[j],b=top[j+1],v=bottom[j],w=bottom[j+1];
  const bend=(j-3.5)*3.8,shift=sin(phase+j*.6)*1.35;
  place(u,shift);
  c.beginPath();
  c.moveTo(bend,a+1);
  c.quadraticCurveTo(9+bend,min(a,b)-5,22+bend,b);
  c.bezierCurveTo(26+bend,b+9,25,w-12,20,w+1);
  c.quadraticCurveTo(10,w+7,0,v+2);
  c.bezierCurveTo(-4,v-9,bend-4,a+11,bend,a+1);
  c.closePath();
  c.fillStyle=gradient(min(a,b)-3,v+5,light,mid,mid,low,dark);
  c.fill();c.strokeStyle=dark;c.lineWidth=2.7;c.stroke();
  if(!near){
   c.save();c.clip();
   for(let k=0;k<9;k++){
    const z=(k+1)*.09,r=lerp(bend,0,z),h=lerp(a,v,z);
    line(r+1,h,r+9+sin(j*7+k)*5,h+(b-a)*.35,1.3,k%3?'#170f1b52':'#ffe9cb47');
   }
   line(bend+3,a+3,bend+12,lerp(a,b,.6),2,light);
   for(let k=0;k<3;k++)oval(6+k*5,v-6-sin(j+k)*2,1.4,2.1,'#22141daa',.32);
   c.restore();
  }
  c.restore();
 }
 c.restore();legs(1);c.restore();
}
// A short white core lights the road, then the hot cloud rolls up through
// the ejecta. Everything evolves from hit age; a paused frame stays identical.
function rupture(x,y,size,kind,age){
 if(age<0||age>=1.55)return;
 const calm=a.reducedMotion,spread=calm?.7:1;
 const shell=['#ae7047','#8e9fbe','#ac5b46','#798454'][kind];
 const heat=1-ramp(age,.12,.56),lift=1-(1-clamp(age/.42))**3;
 const r=generator(salt(kind+1,486));
 place(x,y);c.scale(size*spread,size*spread);
 c.save();c.globalAlpha*=ramp(age,0,.09)*(1-ramp(age,.75,1.55));
 oval(0,-4,129,11,'#27191b99');
 for(let j=0;j<15;j++){
  const u=sin(j*11.4)*106,v=-4+cos(13*j)*4;
  oval(u,v,9+j%4*4,2+j%4,'#38202dda');
  oval(u-2,v-2,5+j%4*3,1+j%3,'#999744');
 }
 c.restore();
 // Shaded billows rise independently of the fast, outward shock front.
 for(let j=0;j<13;j++){
  const f=clamp((age-.035*j)/(1.08+.42*r()));
  const u=(r()-.5)*(78+185*f)-62*f*f,v=-55-f*(94+187*r());
  const rad=12+r()*24+f*60;
  if(!f||f>=1)continue;
  c.save();c.globalAlpha*=sin(PI*f)**.65*(calm?.26:.66);
  const soot=c.createRadialGradient(u,v+rad*.44,0,u,v,rad);
  soot.addColorStop(0,'#65392e');
  soot.addColorStop(.61,'#35292a');soot.addColorStop(.86,'#443b38aa');soot.addColorStop(1,'#372b2c00');
  oval(u,v,rad,rad,soot);c.restore();
 }
 if(heat>0){
  c.save();c.globalAlpha*=heat*(calm?.32:1);
  glow(0,-70,325,'#ff8126de');
  c.save();c.scale(1,.21);glow(0,-18,317,'#ffae3ee5');c.restore();
  // The rolling flame front breaks up as it climbs, exposing the smoke.
  const radius=36+118*lift;
  for(let j=0;j<12;j++){
   const theta=j*2.4+kind*.54;
   const u=radius*.78*cos(theta),v=-46-radius*(.49+.49*sin(theta))*(.9+.21*cos(j*7))-145*age*age;
   const rad=radius*(.35+.2*sin(j*13)**2);
   const fire=c.createRadialGradient(u*.85,v*.85,0,u,v,rad*1.12);
   fire.addColorStop(0,'#fff39e');fire.addColorStop(.47,'#ffac26');
   fire.addColorStop(.85,'#ef5515');fire.addColorStop(1,'#9b2c1100');
   c.beginPath();
   for(let k=0;k<28;k++){
    const a=k*tau/28,d=rad*(.92+.18*sin(5*a+theta+age*9)+.12*cos(9*a-j));
    c.lineTo(u+cos(a)*d,v+sin(a)*d);
   }
   c.closePath();c.fillStyle=fire;c.fill();
  }
  if(!calm){
   // A fast pressure front and narrow, incandescent jets outrun the fire.
   const front=1-(1-clamp(age/.29))**3,radius=65+215*front;
   c.save();c.globalAlpha*=1-ramp(age,.1,.47);
   c.beginPath();c.ellipse(0,-4,radius,radius*.115,0,0,tau);
   c.strokeStyle='#ffe9a2cf';c.lineWidth=7-5*front;c.stroke();
   for(let j=0;j<17;j++){
    const theta=-PI*(.04+.92*j/16)+.046*sin(j*33+kind);
    const reach=radius*(.64+.52*sin(j*37)**2);
    place(0,-40,theta);
    poly('#ff7016cd',16,-18,reach,0,35,14);
    poly('#ffdf5e',17,-10,reach*.88,0,39,9);
    c.restore();
   }
   c.restore();
  }
  const core=1-ramp(age,.08,.37);
  if(core){
   c.save();c.globalAlpha*=core;
   glow(0,-66,168,'#fff0a6ff');
   c.beginPath();
   for(let j=0;j<38;j++){
    const angle=j*tau/38,len=(j%2?58:100+66*sin(j*7)**2)*core;
    c.lineTo(cos(angle)*len,-56+sin(angle)*len*(j<19?.38:.96));
   }
   c.closePath();c.fillStyle='#fff8cc';c.fill();c.restore();
  }
  c.restore();
 }
 if(!calm&&age<1.14){
  // Shell pieces spin on ballistic arcs. Hot fragments leave short trails.
  for(let j=0;j<54;j++){
   const life=.52+.61*r(),dx=(r()>.5?1:-1)*(63+256*r()),peak=39+226*r();
   const f=age/life;
   if(f>=1)continue;
   const u=dx*f*(2-f),v=-52*(1-f)-4*peak*f*(1-f);
   c.save();c.globalAlpha*=1-ramp(f,.71,1);
   if(j%4===0){
    place(u,v,f*(j%8?11:-9)+j);
    poly('#2e1b25',-16,3,-9,-13,12,-7,17,2,-1,10);
    poly(shell,-13,0,-7,-10,11,-5,1,5);
    line(-9,-9,8,-6,2,'#ffc37a');c.restore();
   }else{
    const prev=max(0,f-.055),acid=j%3===1;
    line(dx*prev*(2-prev),-52*(1-prev)-4*peak*prev*(1-prev),u,v,acid?3:2,acid?'#a4c543aa':'#ff8520e8');
    oval(u,v,2+j%4,2+j%3,acid?'#dcff75':'#ffe891');
   }
   c.restore();
  }
 }
 c.restore();
}

function hostiles(){
 for(const item of worksState.remains??[])rupture(item.u-distance+W*.5,ground,item.size,item.kind,t-item.time);
 if(!fight)return;
 const w=fight;
 for(let k=w.dead;k<w.count;k++){
  const x=center+w.rangeAt(w.left+(k-w.dead)*.64,k);
  if(x>camera.road.right+105*w.size)break;
  const charge=w.kind===2&&k===w.dead?ramp(1.3-w.left,0,.18)*(1-ramp(1.12-w.left,0,.25)):0;
  bug(x,ground,w.kind,w.size,w.age+k,false,charge);
 }
 if(w.kind===2&&w.dead<w.count){
  const f=1-w.left/1.12;
  if(f>0&&f<1){
   const u=center+lerp(w.range-86*w.size,32,f),v=ground-36*w.size-146*sin(f*PI);
   glow(u,v,26,'#bffe569c');oval(u,v,10,6,'#cefb57');
  }
 }
}
function rifle(){
 const w=fight;
 if(!w||!w.lift)return;
 const {x,y,pitch,power,laser}=w;
 if(w.mounted){
  const [ax,ay]=point(-23,chest+26);
  c.save();c.globalAlpha*=w.lift;
  const hingeX=min(ax-9,headX-41);
  strut(ax,ay,hingeX,y+8,7);strut(hingeX,y+8,x,y,7);
  bearing(hingeX,y+8,6);bearing(x,y,7);c.restore();
 }
 place(x,y,pitch+(w.mounted?0:(1-w.lift)*.96));
 c.globalAlpha*=w.lift;
 const gun='#15151c';
 if(laser){
  casing(-5,-9,48,18,'#796545','#c6c7af');
  strut(31,0,62,0,14);casing(42,-12,13,24,'#a5642b','#f7c74d');
  for(let j=0;j<5;j++)rect(j*7,-6,4,11,'#272529');
  cable(9,8,40,5,28,3,'#a45e35');oval(62,0,4,7,'#712c1e');
 }else{
  for(const d of [-1,1])strut(-9,9*d,19,2*d,4);
  line(-8,-9,-8,10,4,gun);
  box(14,-9,46,17,2,gun);rect(18,-7,36,4,'#866c53');
  poly(gun,35,5,47,5,51,16,57,23,48,28,40,19);
  line(40,7,48,23,2,'#766b5c');
  strut(54,0,83,0,6);strut(41,-2,69,-2,13);
  for(let k=0;k<4;k++)rect(45+6*k,-6,3,6,gun);
  box(74,-5,8,10,1,gun);rect(21,-12,9,4,gun);
  for(let j=0;j<5;j++){
   const age=wrap(w.age-w.open+j*.128,.64);
   if(age>w.age-w.open||w.age>w.first+(w.count-1)*.64+age)continue;
   place(32-113*age,-13-129*age+345*age*age,22*age);
   rect(-3,-1,7,3,'#f4b957');c.restore();
  }
 }
 if(power){
  const muzzle=laser?65:82;
  const reach=Math.hypot(w.range/scale-x,-54*w.size/scale-y);
  c.globalAlpha*=power;
  if(laser){
   line(muzzle,0,reach,0,9,'#fb312f80');line(muzzle,0,reach,0,3,'#ffebc5');
   glow(muzzle,0,32,'#ff4835e8');
  }else{
   poly('#fff5ae',82,-4,99,-9,94,-3,122,0,97,3,106,9,82,4);
   // The last hit brightens the muzzle again. Keep the projectile moving
   // forward on its own clock, independently of the flash intensity.
   const flight=clamp(wrap(w.age-w.open,.128)/.076);
   const start=lerp(muzzle,max(muzzle,reach-118),flight),tip=min(start+118,reach);
   line(muzzle+27,0,reach,0,1.6,'#ffbf51a6');
   line(start,0,tip,0,7,'#ff922b80');
   line(start,0,tip,0,2.8,'#fff4ad');
   line(max(muzzle,reach-46),0,reach,0,2,'#ffc34d');
   glow(84,0,28,'#ffc43ca4');
  }
  glow(reach,0,34,'#ff9134e0');
 }
 c.restore();
}
// A level crossing is a fixed point in road coordinates. The express
// approaches almost head-on, on the same vanishing lines as both rails.
function engineFront(car){
 const red='#9a3824',black='#18171d';
 for(const d of [-1,1]){
  casing(d*65-16,-38,32,36,'#26252a');
  line(d*75,-28,d*75,-7,8,black);
 }
 poly(black,-116,-26,-104,-258,-76,-284,76,-284,104,-258,116,-26);
 box(-102,-261,204,203,12,gradient(-261,-58,car?'#6d6354':red,'#382629'));
 for(const d of [-1,1]){
  casing(d*92-9,-247,18,197,'#63352c');
  line(d*105,-210,d*105,-78,6,'#d29045');
 }
 flange(-112,-270,224);
 if(car){
  for(let k=-3;k<=3;k++)casing(k*24-8,-242,16,160,'#615345');
 }else{
  for(const d of [-1,1]){
   const u=d*43;
   box(u-38,-240,76,75,6,black);
   box(u-33,-235,66,63,4,gradient(-237,-172,'#a9c1b4','#384454','#1c2025'));
   line(u-27,-174,u+19,-210,4,black);
   rect(u-34,-250,66,5,'#cb9158');
  }
  casing(-76,-158,152,84,red,'#d5653b');
  for(const d of [-1,1]){
   strut(d*88,-151,d*113,-90,9,'#80776b');
   bearing(d*88,-152,7);
   strut(d*90,-234,d*90,-176,5);
   line(d*74,-230,d*53,-182,6,'#ead7ac29');
   vents(d*91-7,-110,14,5,5);
  }
  worn(-69,-148,135,71,.7);
  for(let k=0;k<7;k++)rect(-42,-148+k*9,84,5,black);
  for(const x of [-64,64]){
   oval(x,-116,19,21,black);oval(x,-116,14,15,'#ffe094');oval(x,-116,10,10,'#fffce1');
   glow(x,-116,79,'#ffbd55ae');
  }
  glow(0,-267,64,'#ffd589d0');oval(0,-267,13,10,'#ffffc9');
 }
 rect(-115,-72,230,42,black);
 for(let j=-5;j<=4;j++)poly('#d99f3d',j*20,-39,j*20+9,-64,j*20+20,-64,j*20+11,-39);
 box(-22,-61,44,37,4,black);box(-14,-55,28,26,4,'#594b44');
}
// A sleeper, the two rails and the train use the same vanishing point.
// The tunnel cuts into the bank behind the road, hiding the far rail ends.
const tunnelDepth=.3;
function tunnelOpening(px,py){
 c.beginPath();c.roundRect(px(tunnelDepth)-47,py(tunnelDepth)-102,94,134,14);
}
function railBed(px,py){
 const far=tunnelDepth,near=max(1.71,1+(camera.road.bottom-ground)/385+.06);
 const u=px(far),y=py(far),dark='#211c22';
 poly(gradient(y-192,670,'#927157','#4e423b','#2c2726'),u-355,670,u-229,y+31,
  u-162,y-73,u-134,y-81,u-85,y-160,u-39,y-171,u+18,y-200,u+81,y-179,
  u+136,y-109,u+174,y-80,u+202,y+7,u+319,670);
 poly('#34272a77',u+18,y-200,u+81,y-179,u+136,y-109,u+174,y-80,u+202,y+7,u+319,670,
  u+157,670,u+89,y+26,u+117,y-35,u+69,y-142);
 for(let j=0;j<52;j++){
  const v=y-157+salt(j,86)%384,span=54+(v-y+157)*.47;
  const x=u+(j%2?1:-1)*span*(.15+(salt(j,87)%70)*.01),w=12+salt(j,88)%43;
  poly(j%3?'#281e233f':'#ffd69836',x-w,v+5,x-.38*w,v-12,x+.44*w,v-7,x+w,v+4,x+.13*w,v);
 }
 for(let j=0;j<35;j++){
  const d=j%2?1:-1,v=y-57+salt(j,53)%253,x=u+d*(74+salt(j,664)%44+(v-y)*.21);
  poly(j%3?'#604c3d':'#332a27',x-33,v+23,x-14,v-18,x+26,v-22,x+42,v+14,x+13,v+37);
 }
 for(let j=0;j<85;j++){
  const d=j%2?1:-1,v=y-48+salt(j,305)%270,x=u+d*(68+salt(j,662)%51+(v-y)*.27);
  const w=3+salt(j,409)%21;
  poly(j%3?'#3426247a':'#bb946054',x-w,v,x+w*.5,v-w*.2,x+w,v+4,x,v+w*.42);
 }
 box(u-78,y-135,156,165,20,dark);box(u-72,y-129,144,153,17,gradient(y-129,y+24,'#ac9170','#655449','#3b302d'));
 flange(u-84,y-138,168);
 for(let j=-6;j<6;j++)poly('#292429',u+j*11,y-115,u+j*11+6,y-125,u+j*11+12,y-125,u+j*11+6,y-115);
 tunnelOpening(px,py);c.fillStyle='#121118';c.fill();
 c.save();c.clip();
 for(const d of [-65,65])line(px(.17,d),py(.17),px(far,d),y,1.5,'#6a5751');
 c.restore();
 for(const d of [-1,1]){
  for(let i=0;i<7;i++)rect(u+d*60-12,y-88+17*i,24,3,dark);
  oval(u+d*59,y-104,5,5,dark);oval(u+d*59,y-104,3,3,'#ffcb65');glow(u+d*59,y-104,18,'#ff8323ba');
  casing(u+d*86-8,y-103,16,158);
  for(const v of [-96,-50,0,42])flange(u+d*86-13,y+v,26);
 }
 const bed=gradient(y,880,'#14141b','#493f3b','#403534','#211c22');
 poly(bed,px(far,-145),y,px(far,145),y,px(near,145),py(near),px(near,-145),py(near));
 for(let k=Math.ceil((1/near-.585)/.118);k<24;k++){
  const f=1/(.585+k*.118),h=py(f);
  for(const d of [-1,1])for(let n=0;n<4;n++){
   const x=px(f,d*(98+salt(k,230+n)%42));
   oval(x,h+n*f*2,f*(3+salt(k,882+n)%10),f*5,n%2?'#665048':'#291f24');
  }
  line(px(f,-101),h,px(f,101),h,17*f,dark);
  line(px(f,-101),h,px(f,101),h,11*f,'#684330');
  line(px(f,-101),h-5*f,px(f,101),h-5*f,2*f,'#997553');
 }
 for(const d of [-65,65]){
  for(const [w,color] of [[9,dark],[4,'#b69f83']]){
   poly(color,px(far,d-w),y,px(far,d+w),y,px(near,d+w),py(near),px(near,d-w),py(near));
  }
 }
}
function carriage(k,front,rear,px,py){
 const black='#1e1b22',red=k?'#635344':'#9c402c',gold='#e6ad5a';
 const side=(a,b,d,top,bottom,color)=>{
  poly(color,px(a,d),py(a)+a*top,px(b,d),py(b)+b*top,
   px(b,d),py(b)+b*bottom,px(a,d),py(a)+a*bottom);
 };
 const roof=(a,b,w,h,color)=>{
  poly(color,px(a,-w),py(a)+a*h,px(b,-w),py(b)+b*h,
   px(b,w),py(b)+b*h,px(a,w),py(a)+a*h);
 };
 // Close the bevel between the roof and the right wall.
 poly(black,px(rear,72),py(rear)-284*rear,px(front,72),py(front)-284*front,
  px(front,111),py(front)-244*front,px(rear,111),py(rear)-244*rear);
 roof(rear,front,86,-282,black);roof(rear,front,76,-285,k?'#8a7d66':'#a95839');
 for(let j=1;j<6;j++){
  const f=lerp(rear,front,j/6);
  line(px(f,-71),py(f)-284*f,px(f,71),py(f)-284*f,1.5*f,'#392d30');
 }
 side(rear,front,110,-264,-20,black);
 side(rear,front,108,-252,-69,red);
 side(rear,front,110,-264,-253,'#c58e64');
 side(rear,front,110,-88,-76,gold);
 for(let j=0;j<7;j++){
  const f=lerp(rear,front,(j+.5)/7);
  line(px(f,109),py(f)-249*f,px(f,109),py(f)-91*f,6*f,black);
  if(j===1||j===5)oval(px(f,106),py(f)-33*f,12*f,27*f,black);
 }
 if(!k){
  side(lerp(rear,front,.61),front,111,-241,-171,black);
  side(lerp(rear,front,.66),front,112,-233,-179,'#73858a');
  const f=lerp(rear,front,.31);
  for(const d of [-32,32]){
   const x=px(f,d),y=py(f)-282*f;
   box(x-14*f,y-33*f,28*f,34*f,3*f,black);
   rect(x-9*f,y-26*f,6*f,23*f,'#584a46');
   rect(x-17*f,y-35*f,34*f,6*f,black);
  }
 }
 place(px(front),py(front));c.scale(front,front);engineFront(k);c.restore();
}
// The locomotive approaches from behind. Its nose reaches the walking
// plane at clock zero, when the engineer's feet are between both rails.
function crossingView(){
 if(!factory||!density)return null;
 const u=collision?.u??crossingAt(roadU),dx=u-roadU,x=center+dx;
 if(x<camera.road.left-760||x>camera.road.right+1160)return null;
 const clock=collision?collision.age:worksState.danger?.u===u?-dx/240:null;
 const px=(f,d=0)=>x-(f-1)*510+d*f;
 const py=f=>ground+385*(f-1);
 const depth=z=>1/max(.036,1-z*1.39);
 return {x,clock,px,py,depth};
}
function levelCrossing(frontPass){
 const view=crossingView();
 if(!view)return;
 const {x,clock,px,py,depth}=view;
 if(!frontPass){
  railBed(px,py);
  // Planks bridge the ties underfoot. Leave both running rails exposed.
  for(const d of [-1,1]){
   for(let k=0;k<3;k++){
    const f=.94+.052*k,g=f+.046;
    const a=d*77,b=d*126;
    poly('#654632',px(f,a),py(f),px(f,b),py(f),px(g,b),py(g),px(g,a),py(g));
    line(px(f,a),py(f),px(f,b),py(f),2,'#b38a5a');
    oval(px(f+.02,92*d),py(f+.02),2,2,'#262329');
   }
   const u=px(.98,d*65);
   line(u-27,ground-2,u-7,ground-17,2,'#fbe1b1');
  }
  place(x-165,679);
  casing(-8,-222,16,224);box(-38,-205,76,38,8,ink);
  for(const d of [-1,1]){
   line(-27*d,-223,27*d,-264,12,'#e7d2ae');
   line(-19*d,-229,19*d,-258,6,'#a53327');
   const warn=clock!==null&&clock> -4.5&&clock<1.95;
   const on=warn?d*sin(t*12)>0:d===1;
   const color=warn?'#ff4128':'#87ee7f';
   oval(d*17,-186,12,12,on?color:'#462e27');
   if(on)glow(d*17,-186,32,color+'be');
  }
  c.restore();
 }
 if(clock===null||clock< -4.5||clock>2.1)return;
 if(!frontPass&&clock<0){
  const f=depth(clock);
  c.save();c.globalAlpha=ramp(f,.23,tunnelDepth);
  glow(px(tunnelDepth),py(tunnelDepth)-39,88,'#ffbd5561');
  c.globalAlpha=ramp(f,tunnelDepth,.48);
  poly('#fff2b83a',px(f,-62),py(f)-116*f,px(f,62),py(f)-116*f,
   x+82,ground+16,x-136,ground+15);
  glow(x,ground-12,122,'#ffce7959');c.restore();
 }
 for(let k=4;k>=0;k--){
  const z=clock-k*.27;
  if(z< -4.5||z>=.956||(z>=0)!==frontPass)continue;
  const f=depth(z);
  if(f<tunnelDepth){
   // The nose is still inside the bore. The portal masks it until the
   // wheels reach the outside track, where the side of the car is visible.
   c.save();tunnelOpening(px,py);c.clip();
   c.globalAlpha=ramp(f,.15,.27);
   place(px(f),py(f));c.scale(f,f);engineFront(k);c.restore();c.restore();
  }else carriage(k,f,max(tunnelDepth,depth(z-.263)),px,py);
 }
 if(frontPass&&collision&&clock<.68)trainImpact(clock,depth(clock),py);
}
function trainImpact(age,depth,py){
 // Keep the walking pose at first contact. The bumper tips the engineer
 // left, then the engine occludes the falling body as it runs over the rail.
 if(age<.26){
  const fall=age/.26,pivot=119*scale;
  const y=ground-pivot+(pivot+85)*ramp(fall,.03,.86);
  // The buffer sweeps over the suit once it has fallen to the sleepers.
  // Occlude against the whole train so a boot can't poke through its flank.
  c.save();c.beginPath();
  const lip=py(depth)-depth*(336-330*ramp(fall,.48,.865));
  c.rect(0,lip,W,H+100);c.clip();
  place(center-183*fall,y,-1.59*ramp(fall,0,.88));
  c.translate(-center,-ground+pivot);
  traveler(true);
  c.restore();c.restore();
 }
 if(a.reducedMotion)return;
 if(age<.34){
  const p=age/.34;
  c.save();c.globalAlpha=sin(PI*p);
  glow(center-85*p,ground-36+30*p,94,'#ffb54aaf');
  for(let j=0;j<15;j++){
   const x=center+cos(j*9)*192*p-88*p,y=ground-85*sin(j*41)*p;
   oval(x,y,18+19*p,11+21*p,j%2?'#b69a798f':'#80655288');
  }
  c.restore();
 }
 const f=age/.68;
 c.save();c.globalAlpha=1-ramp(f,.22,1);
 for(let i=0;i<21;i++){
  const d=i%2?1:-1,u=center+f*(d*(143+salt(i,917)%310)-115);
  const y=ground-32+f*28-(48+salt(i,831)%179)*4*f*(1-f);
  if(i%3)line(u,y,u-16*d,y-8,2.7,i%2?'#fff2ba':'#fa902e');
  else oval(u,y,13+30*f,8+19*f,'#b1957277');
 }
 c.restore();
}

function rebuild(){
 const age=collision.age;
 if(age<2.1)return;
 const f=ramp(age,2.22,3.54),y=ground-f*335;
 c.save();c.globalAlpha=1-ramp(age,3.54,3.75);
 oval(center,ground,117,12,'#122838');oval(center,ground,99,7,'#82f6ed');
 for(const d of [-1,1])line(center+d*93,ground,center+d*64,y,3,'#5ef0ff99');
 c.restore();
 c.save();c.beginPath();
 c.rect(center-(pull?310*scale:170),y,350+(push||pull?310*scale:0),351);
 c.clip();traveler();c.restore();
 c.save();c.globalAlpha=sin(f*PI);
 line(center-67,y,center+67,y,4,'#c1feff');glow(center,y,96,'#65eafaac');c.restore();
}
// A fine trail with a white-hot core and fragments that lag behind the head.
function shootingStar(){
 const age=sound.time-sound.star;
 if(!events||a.reducedMotion||age>=1.22)return;
 const r=generator(salt(floor(sound.star*10),712)),travel=min(W*.59,895);
 const start=(W-travel)*(.2+.64*r())+travel;
 const f=age/1.22,x=start-travel*f,y=24+22*r()+79*f;
 const len=min(325,travel*f),tail=79*len/travel;
 place(x,y,-Math.atan2(tail,len));
 c.globalAlpha*=ramp(f,0,.06)*(1-ramp(f,.59,1));
 const ray=c.createLinearGradient(0,0,max(len,1),0);
 ray.addColorStop(0,'#fffeea');ray.addColorStop(.33,'#96fafaed');ray.addColorStop(1,'#83cfff00');
 poly(ray,0,-2.6,len,0,0,2.6);
 glow(0,0,72,'#5bdff775');glow(0,0,18,'#adffff');
 oval(0,0,6.4,3.4,'#fffeea');line(0,-11,0,11,1.2,'#fff9dc');
 for(let j=0;j<18;j++){
  const u=wrap(r()+age*.61,1);
  oval(u*len,(r()-.5)*u*30,2.6-1.8*u,1.15,j%3?'#96efffc2':'#fff7b9');
 }
 c.restore();
}
// The wind front bends the trees, strips leaves and carries them left.
// Each leaf keeps its depth, spin and road position throughout the gust.
function windfall(){
 const age=sound.time-sound.gust;
 if(!events||a.reducedMotion)return;
 for(const burst of sound.bursts??[])leafCloud(sound.time-burst.time,burst.origin,burst.count,floor(burst.time*1000));
 if(age<2.8)leafCloud(age,sound.origin,min(56,12+W/62),sound.serial);
}
function leafCloud(age,origin,count,seed){
 const r=generator(salt(seed,594));
 c.save();
 for(let j=0;j<count;j++){
  const depth=.32+.68*r(),spin=r()*tau,life=age-r()*.46;
  const drift=(distance-origin)*.61+life*186+260*(1-Math.exp(-life*2));
  const x=r()*(W+540)-depth*drift,y=156+r()*504+48*life*life-97*life+34*sin(life*5+spin);
  if(life<=0||life>=2.32||x< -22||x>W+22)continue;
  place(x,y,spin+life*(1.4+depth)+.64*sin(life*6+spin));
  c.globalAlpha=ramp(life,0,.17)*(1-ramp(life,1.45,2.32));
  c.scale(depth,depth*(.15+.85*abs(cos(life*6+spin))));
  shape(j%3?'#db7931':'#87b155','M-13 0Q-2 -10 12 0Q1 10 -13 0Z');
  shape(j%3?'#ffdb73':'#e7ed92','M-13 0Q-2 -10 12 0L-13 0Z');
  line(-16,1,9,0,1.3,'#744029');
  c.restore();
 }
 c.restore();
}
// Paint the meteor before the horizon, rockets and trees so they occlude it.
function factorySky(){
 if(night){
  c.save();c.globalAlpha*=night;
  rect(0,0,W,280,gradient(0,280,'#061127d8','#081630ba','#07112600'));
  const stars=generator(salt(111,901));
  for(let i=0;i<85;i++){
   const x=wrap(W*stars()-distance*.012,W),y=stars()*83;
   rect(x,y,1+stars(),1.6,'#ffefcd75');
  }
  c.restore();
 }
 shootingStar();
}
function factoryLighting(){
 const {heat,shine,flash}=sound;
 const power=(1-brownout)*(a.reducedMotion?.36:1);
 const light=power*clamp(.54*heat+.46*shine+.88*flash);
 const accent=power*clamp(.27*heat+.23*shine+.89*flash);
 if(night){
  c.save();c.globalAlpha=night;
  const shade=gradient(56,H,'#06112700','#081630a0','#08163096','#071126a0');
  shade.addColorStop(.14,'#07142e81');
  rect(0,56,W,H-56,shade);
  c.restore();
 }
 if(light>.01){
  c.save();c.globalAlpha=light;
  rect(0,0,W,270,gradient(0,270,'#3fceff54','#ffb84c30','#ffc25f00'));
  c.restore();
 }
 if(!night&&light<=.01)return;
 beginPlane(camera.mill);
 for(let i=floor((millOffset+camera.mill.left)/440)-1;i*440<millOffset+camera.mill.right+285;i++){
  const zone=district(i);
  if(['forest','waste','frontier'].includes(zone)||railApproach(i))continue;
  const x=i*440-millOffset,y=322+salt(i,423)%65;
  const cell=recipeAt(i,zone),hall=zone==='smelter'||!!cell;
  const cool=zone==='science'||cell?.assembling;
  const tint=cool?'#4affee':'#ff882e';
  if(night){
   c.globalAlpha=night;
   glow(x-178,y,61,'#ffa64ee9');
   glow(x-178,568,133,'#ffa43c67');
   for(const offset of [-48,31,99])rect(x+offset,638,17,3,'#ffd58f');
   if(hall)glow(x+110,502,108,cool?'#52efe8a1':'#ff7d2ee5');
   if(zone==='science')glow(x,412,165,'#71f9ffae');
  }
  if(light<=.01)continue;
  c.save();c.globalCompositeOperation='lighter';
  c.globalAlpha=light;
  glow(x-178,y,50+46*shine,'#ffb740bc');
  for(let j=-1;j<=1;j++)oval(x-179+j*19,y-10,4,3,'#ffefa9');
  // Keep beat accents local to powered equipment, even in full daylight.
  c.globalAlpha=accent;
  const base=zone==='science'?'#68eaff':zone==='energy'?'#a5ff75':tint;
  const solar=zone==='energy'&&i%2===0;
  glow(x+(solar?134:0),585,solar?75+25*flash:125+75*flash,base+'a6');
  for(const d of [-1,1]){
   const u=x+(solar?134+d*31:d*125);
   glow(u,626,44+35*flash,base+'b8');
   if(!solar)rect(u-10,624,20,4,base);
  }
  if(hall||zone==='science'){
   const u=x+(hall?102:0),v=hall?505:412;
   c.globalAlpha=power*clamp(.76*(cool?shine:heat)+.96*flash);
   glow(u,v,144+52*heat+36*flash,tint+(hall?'c2':'79'));
   if(hall)rect(x+58,492,87,24,tint+'66');
   // Reflected spill under the workstation follows its world coordinate.
   place(u,678);c.scale(1,.32);glow(0,0,196,tint+'76');c.restore();
  }
  c.restore();
 }
 c.restore();
 beginPlane(camera.road);
 if(night&&visible&&!collision){
  c.globalAlpha=night;
  const x=center+scale*(headX+20),y=ground+scale*(headY-16);
  const beam=c.createLinearGradient(x,0,x+515,0);
  beam.addColorStop(0,'#ffdf95a0');beam.addColorStop(1,'#ffdf9500');
  poly(beam,x,y-5,x+515,y+24,x+515,ground+41,x,y+5);
  glow(x,y,40,'#fff2bdca');
 }
 c.restore();
}

const fight=patrol();
function solveArm(isNear){
 const side=isNear?1:-1;
 const [sx,sy]=shoulder(side);
 const sampleAt=((walk.index+(isNear?0:1))%2+u)*16;
 const range=(1-resting)*(1-.28*effort)*(1-.33*stroll)*(1-.48*weary);
 const swing=-cos(PI*sampleAt/16+.22);
 const drive=-.31+(.94-.32*jog+.19*sprint)*swing;
 const upper=lerp(gait('arm',sampleAt)*range-.09*resting,drive,run);
 const lower=lerp(max(upper+.13,gait('fore',sampleAt)*range+.21*resting),drive+1.49+.26*swing-.14*jog,run);
 let hx=sx+humerus*sin(upper)+forearm*sin(lower),hy=sy+humerus*cos(upper)+forearm*cos(lower);
 const aim=(x,y,amount)=>{hx=lerp(hx,x,amount);hy=lerp(hy,y,amount);};
 const [kx,ky]=isNear?nearKnee:farKnee;
 if(free){
  if(isNear){
   aim(hipX+14,hipY-7,weary*(.59+.39*sin(t*1.65)));
   aim(...point(13,-41),thought*(.79+.15*cos(t*2.3)));
   aim(sx+47,sy+27,exhale*.52);
  }
  aim(sx+(isNear?26:38),sy+(isNear?14:-6),fear);
  aim(sx+(isNear?-54:62),sy+(isNear?34:-29)+13*sin(t*6),max(tripOver,despair*.73));
 }
 const [gx,gy]=point(16+(isNear?0:4),-48+(isNear?2:-6));
 const cinch=phrase(15,1.05)+phrase(34,1.8);
 const strap=pack*(isNear?1-.81*cinch:.05+.8*max(cinch,strain));
 hx=lerp(hx,gx,strap);hy=lerp(hy,gy,strap);
 if(pull){
  if(isNear)[hx,hy]=ropeHand;
  else {hx=sx+4+23*sin(lower);hy=sy+69-8*sin(lower);}
 }
 if(push){hx=cartX+(isNear?0:5);hy=cartY-(isNear?0:6);}
 if(packet){hx=parcelX+(isNear?10:22);hy=parcelY+(isNear?17:11);}
 const cover=factory?0:free*(1-run)*(1-resting)*ramp(wind,.78,1.12)*phrase(10,1.4);
 const shade=isNear?0:free*(1-brake)*(1-folded)*max(cover,glance*ramp(resting,.35,.96));
 const browX=headX+19*cos(headPitch)+11*sin(headPitch),browY=headY+19*sin(headPitch)-11*cos(headPitch);
 hx=lerp(hx,browX,shade)+42*sin(PI*shade);hy=lerp(hy,browY-1,shade);
 if(free){
  // Cross the abdomen before bracing. Stagger the release of the palms.
  const brace=ramp(folded,isNear?.16:.07,isNear?.84:.71);
  // Rest high enough on each thigh to keep a bent elbow through inhalation.
  const onThigh=isNear?.59:.56;
  aim(lerp(hipX+side*hipTurn,kx,onThigh)+6,lerp(hipY,ky,onThigh)-6,brace);
  if(acting==='contemplate'&&isNear&&!alien&&!neutral&&!female)aim(headX-6,headY,beat(3.2,5.75,.72));
  if(acting==='relief'&&isNear)aim(headX+7,headY-6,beat(2.65,4.75,.65));
  if(acting==='tired'&&isNear)aim(headX+10,headY-7,beat(3.4,5.4,.63));
 }
 if(fight&&!fight.mounted){
  const grip=isNear?26:53,angle=fight.pitch+(1-fight.lift)*.96;
  hx=lerp(hx,fight.x+grip*cos(angle),fight.lift);
  hy=lerp(hy,fight.y+grip*sin(angle)+6,fight.lift);
 }
 const reach=Math.hypot(hx-sx,hy-sy);
 const length=max(abs(humerus-forearm)+1,min(gripLimit,reach));
 if(reach>0){hx=sx+(hx-sx)*length/reach;hy=sy+(hy-sy)*length/reach;}
 const [ex,ey]=joint(sx,sy,hx,hy,humerus,forearm,-1);
 return {sx,sy,ex,ey,hx,hy};
}
const nearArm=solveArm(true),farArm=solveArm(false);
function arm(isNear){
 const {sx,sy,ex,ey,hx,hy}=isNear?nearArm:farArm;
 const rim=isNear?trim:water;
 const sleeve=textile(-11,12,isNear?(flats?'#e5ae72':cloth):shadow,rim);
 segment(sx,sy,ex,ey,42);c.scale(broad,1);
 shape(sleeve,'M-12 2 C-12 -16 7 -17 11 -4 Q15 2 11 18 L12 23 9 31 Q14 48 0 51 Q-10 51 -11 39 L-12 29 -10 22Z');
 line(-9,1,-8,20,.82,rim+'90');line(-8,21,-9,29,.92,shadow);
 shape('#070b195e','M-10 8 L0 15 10 14 -7 19 6 22 -9 26Z M-7 32 L9 27 -1 34 6 36 -6 41Z');
 if(tech){
  box(-11,3,21,10,3,shadow);line(-6,7,5,7,1.7,lit);
  if(factory){
   shape(ink,'M-17 13 L-15 -6 Q-7 -22 10 -14 L16 -5 15 14 2 19Z');
   shape(textile(-14,14,isNear?cloth:'#493735',rim),'M-15 9 L-12 -5 Q-4 -19 8 -11 L13 -4 12 11 1 15Z');
   poly('#635442',-13,-4,-6,-13,6,-12,13,-5,9,-2,-7,-6);
   line(-11,-4,-4,-11,1.5,'#e5c188');
   line(-12,6,12,9,3,ink);line(-9,4,9,6,1.4,rim);
   if(longCut)line(-9,18,10,19,3,rim);
   oval(-4,-4,3,3,ink);oval(-4,-4,1,1,rim);
  }
  if(id==='frente')box(-12,15,5,29,2,'#54535a');
 }
 if(lined)for(let j=0;j<3;j++)line(-9,13+8*j,10,12+8*j,1,'#050812a1');
 if(flats||longCut&&!tech)box(-11,29,22,9,3,flats?'#ffe2a3':lining);
 if(city){line(-10,20,11,20,3,trim);line(-10,26,11,26,1.6,'#baceff');}
 if(id==='forja')box(-10,25,19,17,5,leather);
 c.restore();
 segment(ex,ey,hx,hy,44);c.scale(broad,1);
 shape(textile(-10,10,isNear?cloth:shadow,rim),'M-10 1 Q-8 -9 5 -7 Q13 -3 8 18 L6 38 -6 39 -9 24 -11 19Z');
 shape('#05091556','M-9 8 L3 3 9 8 -5 10 9 15 -8 14Z');
 if(factory){
  box(-12,4,23,28,4,ink);
  poly(isNear?cloth:'#493735',-10,7,9,5,7,28,-8,29);
  line(-9,12,9,10,3,rim);line(-8,23,7,21,3,ink);
 }
 if(flats)shape(isNear?'#905538':'#482d2b','M-8 2 L9 3 6 41 -5 41Z');
 if(rain||snow)box(-9,21,18,15,3,shaft);
 line(-6,31,6,31,5,shadow);line(-6,30,6,30,.95,rim);
 c.restore();
 place(hx,hy,lerp(Math.atan2(hy-ey,hx-ex),.43,folded*free));
 const closed=max(run*(1-folded),push,pull*+isNear,packet);
 const skin=alien?'#66b6b9':tech||mono?ink:'#754530';
 shape(skin,closed>.54?'M-8 -5 Q1 -9 7 -6 Q11 -3 8 6 L2 8 -6 4Z':'M-9 -5 L1 -6 Q12 -6 10 0 L8 5 1 6 -9 5Z');
 const count=alien?3:4;
 for(let i=0;i<count;i++){
  const fy=(i-(count-1)*.5)*2.8;
  line(1,fy,10-closed*4,fy+1,alien?2:1.4,alien?trim:tech?shaft:'#ae8059');
 }
 line(-3,-4,3,-1,3.1,skin);c.restore();
}
function parcel(){
 if(!packet)return;
 place(parcelX,parcelY,-.095+.022*sin(phase));
 if(factory){
  casing(-24,-19,48,38,'#66594b','#ab9470');
  box(-25,-21,50,9,2,ink);rect(-23,-19,46,3,'#f19936');
  for(const x of [-20,13]){box(x,-20,6,40,1,shaft);rect(x,-13,6,6,'#e5ab58');}
  box(-11,-8,20,16,2,'#1b252b');
  for(let j=0;j<4;j++)rect(-8+4*j,-5,2.5,9,j<2+2*energy?'#98f6d6':'#3a574e');
  c.restore();return;
 }
 box(-25,-22,52,43,2,ink);rect(-23,-20,48,39,'#bf6745');
 poly('#f6c887',-23,-20,25,-20,19,13,-23,19);
 poly('#d79b66',-23,-20,3,1,25,-20);line(-23,-19,3,1,1.2,'#7c4834');
 line(3,1,25,-19,1.2,'#7c4834');rect(-6,-22,4,42,'#a23233');rect(-24,-5,50,4,'#b84537');
 oval(-4,-3,5,5,'#842328');oval(-4,-4,3,3,'#eb8840');c.restore();
}
function rucksack(){
 if(!pack)return;
 // Anchor the lumbar pad to the pelvis. The upper attachment follows the
 // shoulder blade, with just a few degrees of lag under the straps.
 const [x,y]=point(-18,-7-4*heave);
 const [topX,topY]=point(-20,chest-7);
 const pitch=Math.atan2(topX-x,y-topY);
 const settle=strapLag;
 place(x,y,pitch+min(.043,max(-.043,settle-pitch)));
 const h=(y-topY)/cos(pitch);
 c.scale(1,h/70);
 shape('#151924','M1 4 Q-5 9 -25 6 C-49 4 -55 -4 -54 -23 L-51 -54 Q-54 -74 -32 -79 Q-11 -83 -3 -72 L0 -50 Q-5 -34 1 4Z');
 shape(textile(-53,-2,desert?'#99523b':'#5f5247','#e99651'),'M-5 -6 Q-19 8 -40 -1 Q-54 -6 -50 -29 L-48 -58 Q-44 -73 -32 -73 L-8 -69 Q-11 -31 -5 -6Z');
 shape('#241722b3','M-47 -45 Q-23 -50 -11 -41 L-35 -42 -48 -37Z M-44 -14 L-15 -19 -31 -12 -19 -8 Q-39 -4 -44 -14Z');
 shape('#392732','M-54 -57 Q-51 -75 -40 -77 L-16 -78 Q-6 -76 -6 -62 L-10 -53 Q-24 -47 -52 -50Z');
 shape('#a2603d','M-52 -59 Q-52 -70 -40 -74 L-20 -75 -8 -68 -12 -58 Q-39 -50 -52 -55Z');
 for(let i=0;i<13;i++)line(-50+i*3,-56,-49+i*3,-55.5,.64,gold);
 // Frame stays and padded webbing.
 line(-3,1,-6,-75,4,ink);line(-5,-4,-8,-74,.92,trim);
 for(const v of [-39,-16]){
  line(v,-76,v+1,-3,5,'#201b25');line(v+1,-74,v+2,-9,.76,'#a07c5a');
  box(v-3,-53,7,9,1,'#c38d58');box(v-2,-51,5,5,1,ink);
 }
 shape('#2e222b','M-58 -39 Q-74 -35 -65 -11 L-50 -6 -47 -36Z');
 box(-64,-37,15,21,5,'#704035');line(-63,-31,-49,-30,3,ink);
 box(-38,-38,22,29,6,'#3e2a2d');box(-38,-38,22,11,4,'#7f4b38');
 box(-36,-32,17,4,1,ink);
 for(let j=0;j<5;j++)rect(-35+j*3,-31,2,2,j<1+4*energy?lit:shaft);
 glow(-29,-31,10+18*pulse,lit+'64');
 place(-31,-82,.044*sin(phase*2-.8));
 box(-26,-9,52,19,8,ink);box(-24,-8,49,16,7,gradient(-8,8,trim,'#864a33',leather));
 for(const v of [-15,12])box(v,-9,4,19,2,ink);
 oval(-20,0,6,8,'#653328');oval(-20,0,3,4,'#b36a3e');c.restore();
 place(-58,-12,.21*sin(phase*2-.94)+.09*wind);
 line(0,0,-3,9,2.5,ink);box(-9,7,13,21,5,'#202531');box(-8,10,10,14,4,'#997857');
 line(-6,11,-6,19,1.5,'#f5dbb2');c.restore();
 c.restore();
}
function rope(x,y,u,v,slack){
 c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+u)*.5,(y+v)*.5+slack,u,v);
 c.strokeStyle='#140f1b';c.lineWidth=4;c.stroke();
 c.strokeStyle='#e3aa72';c.lineWidth=1.4;c.stroke();
}
function sled(){
 if(!pull)return;
 c.save();c.globalAlpha*=ramp(pull,.35,.83);
 oval(sledX-66,-1,92,5,'#020818bd');
 place(sledX,sledY);
 if(!snow){
  // A two-axle salvage trolley on the broken coast. Runners only on ice.
  for(const x of [-124,-36]){
   line(x-9,4,x,12,7,ink);line(x+9,4,x,12,7,ink);
   place(x,12,(position+sledX)/19);
   oval(0,0,19,19,ink);oval(0,0,14,14,'#554553');
   for(let j=0;j<7;j++){
    c.rotate(tau/7);line(0,0,0,13,4,ink);
    line(-3,17,3,17,1.4,'#726770');
   }
   oval(0,0,5,5,trim);c.restore();
  }
 }else for(let i=0;i<2;i++){
  place(-i*7,6*i);
  shape('#120e1e','M-155 17 L-23 17 Q-4 17 4 -5 Q14 23 -28 23 L-155 23Z');
  line(-154,18,-28,18,1.6,'#83dada');
  for(let j=-127;j<=-25;j+=45)line(j,18,j-6,1,6,ink);
  c.restore();
 }
 box(-151,-5,144,12,4,'#3f2731');
 line(-146,-3,-8,-3,2.4,'#ca8051');
 if(!snow){
  box(-141,-58,113,54,4,'#232632');
  for(let j=0;j<6;j++)box(-136+j*18,-53,11,42,2,'#3e4549');
  if(factory)for(let j=0;j<7;j++)line(-135+j*15,-11,-129+j*15,-19,5,'#e0a047');
  box(-118,-82,82,24,4,'#30373d');
  for(let k=0;k<10;k++)rect(-111+k*6,-72,4,7,k<=energy*10?lit:ink);
  glow(-79,-67,25+39*pulse,lit+'87');
  for(const x of [-123,-46])line(x,-58,x,-5,5,ink);
 }else{
  box(-138,-46,115,43,4,'#271d2d');
 for(let j=-42;j<-6;j+=10)box(-135,j,109,8,1,'#73423c');
 box(-122,-75,82,29,10,'#2f3246');box(-117,-74,74,20,9,'#565369');
 shape('#9db5c5','M-124 -71 Q-100 -87 -45 -73 L-38 -66 -71 -70 -89 -66Z');
 for(const x of [-119,-57]){
  line(x,-72,x+19,-2,6,ink);line(x+1,-72,x+20,-2,1.8,'#ecaa66');
  line(x+21,-71,x+2,-2,3,leather);
 }
 }
 c.restore();
 rope(sledX,sledY,...point(2,-64),slack);
 c.restore();
}
function handcart(){
 if(!push)return;
 c.save();c.globalAlpha*=ramp(push,.52,.85);
 oval(cartX+92,1,107,7,'#0d081db0');
 for(const x of [cartX+40,cartX+147]){
  place(x,-18,(position+cartX)/18);
  oval(0,0,18,18,ink);oval(0,0,12,12,'#574358');
  for(let j=0;j<5;j++){
   c.rotate(tau/5);line(0,3,0,10,3,ink);
  }
  oval(0,0,4,4,'#aa7769');c.restore();
 }
 place(cartX,cartY+138);
 line(5,-142,29,-38,7,'#442e49');
 line(-3,-138,22,-37,7,ink);line(-3,-138,5,-144,9,ink);
 line(-1,-126,17,-48,1.7,'#d79073');
 box(12,-43,161,14,4,ink);box(15,-41,154,3,1,'#f49466');
 for(const z of [40,147])line(z,-34,z,-18,6,ink);
 if(factory){
  // Two pressure vessels with retaining bands and a live pressure gauge.
  for(const x of [33,95]){
   casing(x+14,-161,21,24,'#727270','#d2ae80');
   line(x+6,-162,x+44,-162,5,'#ac421f');
   casing(x,-144,50,99,'#5e7b78','#b2c5b0');
   for(const y of [-126,-69]){flange(x-2,y,54);rect(x-1,y+3,51,3,'#de893a');}
   oval(x+25,-99,14,14,ink);oval(x+25,-99,11,11,'#ffeac5');
   const angle=-2.65+2.23*energy;
   line(x+25,-99,x+25+9*cos(angle),-99+9*sin(angle),2,'#9c371e');
   bearing(x+25,-99,3);
  }
  conduit(56,-156,119,-156,6);
  c.restore();c.restore();return;
 }
 // Road cases are strapped to the deck. The bass drivers move inside them.
 for(const x of [29,97]){
  box(x,-149,66,106,3,'#0b0b1b');
  box(x+3,-146,60,98,1,'#282036');
  box(x+6,-143,54,92,2,'#100e1c');
  for(const y of [-143,-51]){
   line(x+1,y,x+10,y,5,'#936879');line(x+56,y,x+65,y,5,'#936879');
  }
  for(const [y,r] of [[-122,14],[-80,23]]){
   oval(x+33,y,r+2,r+2,'#48334e');oval(x+33,y,r,r,'#160f27');
   oval(x+33,y,r*(.59+.32*pulse),r*(.59+.32*pulse),'#923459');
   oval(x+33,y,r*(.48+.31*pulse),r*(.48+.31*pulse),'#27162e');
   oval(x+33,y,r*.28,r*.28,'#48233e');
   if(pulse>.08){c.save();c.globalAlpha*=pulse;glow(x+33,y,2*r,'#ff2488cb');c.restore();}
  }
 }
 box(43,-177,104,28,4,ink);box(48,-173,94,18,2,'#342739');
 for(let j=0;j<18;j++){
  const h=1+12*(a.spectrum?.[floor(2**(j*.47))]||0);
  box(54+j*4.8,-158-h,3,h,.6,j>12?'#ff4b69':'#63fff1');
 }
 for(const x of [32,155])line(x,-149,x,-43,4,'#ad5e36');
 c.globalAlpha=.46*pulse;
 glow(17,-123,76,'#ff368284');glow(87,-28,93,'#ff468668');
 c.restore();c.restore();
}
function traveler(airborne=false){
 place(center,ground);c.scale(scale,scale);c.globalAlpha*=1-smooth(actor.fade);
 c.lineJoin='round';c.lineCap='round';
 const opacity=c.globalAlpha;
 if(!airborne&&!flats){
  oval(-7,1,86+12*run,6,'#0804187a');
  for(const foot of [near,far]){
   c.globalAlpha=opacity*(1-.87*ramp(foot.clearance,0,18));
   oval(foot.x+6,1,23+foot.clearance*.4,3,'#070512c2');
  }
  c.globalAlpha=opacity;
 }
 sled();handcart();
 scarf();leg(far,false);arm(false);leg(near,true);
 coat();rucksack();face();parcel();
 if(tension){
  c.save();c.globalAlpha*=ramp(pull,.39,.75);
  rope(sledX-7,sledY+3,...ropeHand,slack*.68);
  rope(...ropeHand,...point(2,-62),4);
  c.restore();
 }
 if(fight)rifle();
 arm(true);
 // Breath condenses at the lips only on the snowy pass.
 if(snow){
  for(let j=0;j<10;j++){
   const z=wrap((s.breath-1.6)/tau-j*.021,1);
   if(z>.44)continue;
   c.globalAlpha=opacity*(1-z/.44)*(.09+.08*pant);
   oval(headX+17+54*z,headY+5-z*52+sin(j*12)*6,3+z*42,3+z*21,'#ddfcff');
  }
  c.globalAlpha=1;
 }
 c.restore();
}
// Contacts disturb the local material. No beat rings travel with the subject.
function wake(){
 c.save();
 for(const mark of marks){
  const age=t-mark.t,x=center+(mark.x-position)*scale;
  const fade=clamp(1-age/1.5);
  if(!mark.step)continue;
  if(snow||desert){
   c.globalAlpha=.38*fade;
   oval(x+5,ground,17*scale,2.6,shore);
   line(x-9,ground+2,x+12,ground+2,1.3,haze);
  }
  if(age>.56)continue;
  c.globalAlpha=fade*(.32+.09*mark.power);
  if(rain){
   c.beginPath();c.ellipse(x,ground,6+49*age,.8+5*age,0,0,tau);
   c.strokeStyle=fog;c.lineWidth=.96;c.stroke();
  }
  if(industrial&&!rain){
   line(x-9,ground,x+9,ground,1,lit);continue;
  }
  const r=generator(211+floor(mark.x));
  for(let j=0;j<9;j++){
   const dx=age*(r()-.75)*63,dy=age*(14+r()*52)-age*age*138;
   if(dy<0)continue;
   oval(x+dx,ground-dy,1.55*r()+.4,r()+.4,snow||rain?haze:desert?fog:midInk);
  }
 }
 c.restore();
}
// Draw short sections of continuous paths rather than spawning random points.
// The light head and reflection share a trajectory and a frequency band.
function filaments(){
 c.save();c.globalCompositeOperation='screen';
 const r=generator(s.world+2890);
 for(let j=0;j<(W<700?10:18);j++){
  const delay=r()*32,sign=j%5?1:-1;
  const v=94+287*r(),depth=.32+r()*.68;
  const x=wrap((gust+delay)*v+distance*.15,W+680)-340;
  const px=sign>0?x:W-x,base=366+r()*287;
  const band=a.spectrum?.[floor(2**(j*.45))]||0;
  const power=clamp(.14+band*.64+high*.37+pulse*.5);
  const length=(28+power*146)*depth;
  const y=d=>base+21*sin(d*.009+delay)+11*sin(d*.017+2*delay);
  const color=j%4===1?lit:blue;
  const g=c.createLinearGradient(px-sign*length,0,px,0);
  g.addColorStop(0,color+'00');g.addColorStop(.8,color);g.addColorStop(1,'#ecffff');
  c.beginPath();
  for(let i=0;i<=12;i++){
   const d=length*(1-i/12);c.lineTo(px-d*sign,y(px-d*sign));
  }
  c.strokeStyle=g;
  for(const [w,alpha] of [[10,.055],[3.2,.25],[1.1,.85]]){
   c.globalCompositeOperation=w===3.2?'source-over':'screen';
   c.globalAlpha=power*alpha*depth;c.lineWidth=w*depth;c.stroke();
  }
  c.globalAlpha=power*.62;
  glow(px,y(px),10*depth,color+'be');oval(px,y(px),2.5*depth,.86*depth,'#efffff');
  c.globalAlpha=power*.13;
  line(px-length*sign*.46,665-j,px,665-j,1.4,g);
 }
 c.restore();
}
function cutMask(mode,f){
 const peak=1-abs(2*f-1),veil=ramp(peak,.06,.93);
 c.save();
 if(mode===8||mode===9){
  // A ribbed tunnel or a bridge girder moves in front of the lens.
  const left=W*(1.62-4.24*f);
  place(left,0);
  if(mode===9)c.transform(1,0,-.19*W/H,1,0,0);
  rect(0,0,W*2.25,H,'#070912');
  for(let j=0;j<17;j++){
   const x=j*.14*W;
   rect(x,0,W*.014,H,'#151824');
   line(x+1,0,x+1,H,2,'#393844');
   if(mode===8){
    box(x+13,95,W*.082,16,6,'#7d3d27');
    glow(x+27,99,87,'#ef824384');
   }else line(x,0,x+.16*W,H,17,'#202431');
  }
  c.restore();
 }else if(mode===10||mode===11){
  // Travel through the reflection or a bank of illuminated cloud.
  const color=mode===10?'#173e51':'#ffdaa4';
  c.globalAlpha=veil;rect(0,0,W,H,color);
  if(mode===10)for(let j=0;j<84;j++){
   const y=wrap(j*12+f*869,924);
   line(0,y,W,y+sin(j*.6)*21,1+sin(j)**2*5,'#80eaf928');
  }
  else for(let j=0;j<7;j++)glow(W*(.17*j),480+190*sin(f*6+j),410,'#fff2d4b7');
 }else if(mode===0||mode===7){
  // Close trunk or a carriage passing directly in front of the lens.
  const left=W*(1.23-f*3.04),width=W*1.58;
  place(left,H*.5,mode===0?.035:0);
  const g=c.createLinearGradient(-65,0,width+65,0);
  for(const [n,col] of [[0,'#05050700'],[.04,'#100e13'],[.08,'#040508'],[.87,'#040509'],[.96,'#141116'],[1,'#07071000']])g.addColorStop(n,col);
  c.fillStyle=g;c.fillRect(-65,-H,width+130,H*2);
  if(mode===7){
   for(let i=0;i<7;i++){
    box(i*width/7+20,-210,width*.117,243,16,'#121c2c');
    line(i*width/7+25,-189,i*width/7+width*.119,-189,4,'#2297aa');
   }
   line(0,138,width,138,10,'#3f4064');
  }else{
   for(let j=0;j<22;j++){
    const u=width*(.09+j*.038);
    line(u,-H,u+34*cos(j),H,3+8*sin(j)**2,'#26232929');
   }
  }
  c.restore();
 }else if(mode===2||mode===4){
  // Close on the planted boot or tilt into a shadowed overhead structure.
  const y=H*1.12*(1-veil);
  c.fillStyle='#060810';
  c.fillRect(0,0,W,max(0,H*.55-y));c.fillRect(0,H*.45+y,W,H*.6);
 }else if(mode===1||mode===6){
  // A whip pan through parallel light streaks.
  c.globalAlpha=veil;c.fillStyle=mode===1?'#091925':'#232839';c.fillRect(0,0,W,H);
  for(let i=0;i<116;i++){
   const x=wrap(i*934+f*W*4,W*2)-W*.6,y=wrap(i*233.7,H);
   c.globalAlpha=veil*.33*(.6+.4*sin(i*21));
   line(x,y,x+W*(.5+.3*sin(i*53)),y,2+13*cos(i)**4,i%4?'#3e748c':'#78ebff');
  }
 }else{
  // Dust or snow in the lens. Fully opaque at the instant of the cut.
  const color=mode===3?'#efd0aa':'#cfdfed';
  c.globalAlpha=veil;c.fillStyle=color;c.fillRect(0,0,W,H);
  for(let i=0;i<14;i++){
   const x=wrap(W*i*.618-f*W,W*1.5)-W*.25;
   glow(x,450+410*sin(i*17),400,'#ffffff8a');
  }
 }
 c.restore();
}
// Each journey has its own lens, depth planes and walking surface.
// A district is committed to the score on approach. Leave enough space on
// either side for the whole landmark, including moving parts and shadows.
function districts(level,pitch,margin,channel,draw){
 const off=planeX(level);
 for(let n=floor((off-margin)/pitch)-1;n*pitch<off+W+margin+pitch;n++){
  const r=generator(salt(n,channel)),u=(n+(r()-.5)*.22)*pitch,x=u-off;
  if(x< -margin||x>W+margin)continue;
  const memory=note(floor(u/226),level);
  // A three-part phrase with a seed-dependent direction, no adjacent repeats.
  const direction=salt(floor(n/3),channel+11)%2?1:-1;
  const type=wrap(wrap(n,3)*direction,3);
  draw(x,u,r,memory,type,n);
 }
}
function expedition(){
 pruneNotes();
 pal.grain??=grain(256,generator(routeSeed));
 if(flats)saltSea();
 if(deep)observatory();
 if(paper)paperCity();
 if(audit)districts(4,230,200,721,(x,u)=>contact('path',u,4,ground,14,ground+1));
 c.save();c.globalAlpha=paper?.102:.047;
 c.fillStyle=c.createPattern(pal.grain,'repeat');c.fillRect(0,0,W,H);
 c.restore();
}
// Textured strata cover the full silhouette down to their own baseline.
function strata(level,bottom,amplitude,pitch,top,base,key){
 const offset=planeX(level);
 const surfaceY=x=>{
  const u=(offset+x)/pitch;
  const ridge=noise(u,key)**2*.6+noise(u*3,key+1)*.25+noise(u*11,key+2)*.1+noise(u*42,key+3)*.05;
  return bottom-amplitude*ridge;
 };
 silhouette(-4,W+4,4,bottom+4,surfaceY);
 c.fillStyle=gradient(bottom-amplitude,bottom,top,base);c.fill();
 return surfaceY;
}
function stardust(count,ceiling,channel){
 const r=generator(salt(0,channel));
 for(let j=0;j<count;j++){
  const x=wrap(r()*(W+8)-distance*.012,W+8)-4,y=ceiling*r();
  const w=.3+1.55*r()**4;
  c.globalAlpha=(.15+.52*r())*(.86+.14*sin(j+wave))*(1-.75*y/ceiling);
  oval(x,y,w,w,'#f9fffe');
 }
 c.globalAlpha=1;
}
// Erosion at lake level. The rock, its cutouts and the scree share one
// cross-section. Profiles are fixed on approach, including the musical record.
function saltProfile(index,memory){
 const r=generator(salt(index,5217));
 const family=wrap(floor(index/3),4);
 const height=158+66*r()+62*memory.mass;
 const width=247+68*r(),tilt=(r()-.5)*.29;
 const key=index*23+6014;
 const towers=[],windows=[];
 if(family===0||family===2){
  const double=family===2;
  const offset=(r()-.5)*34;
  const n=double?2:1;
  for(let i=0;i<n;i++){
   const x=offset+(double?(i?64:-64):0);
   const span=(double?31:57)*(1+.29*r());
   windows.push({x,span,rise:height*(.41+.18*r()),lean:(r()-.5)*.18});
  }
 }else{
  const n=family===1?4+floor(r()*3):3;
  for(let j=0;j<n;j++){
   const x=(j-(n-1)*.5)*(family===1?61:124)+r()*24-12;
   towers.push({x,span:(family===1?17:51)*(1+.6*r()),rise:(.45+.55*r())*height});
  }
 }
 const profile=u=>{
  const f=abs(u)/width,mask=ramp(f,1,.54);
  const fan=height*(.04*ramp(f,1,.51)+.29*ramp(f,.91,.04)**2);
  const rough=16*noise(u/34,key)+7*noise(u/10,key+1)+4*noise(u/3,key+2)-12;
  let h=0;
  if(windows.length){
   const d=abs(u-tilt*112);
   h=height*(.63+.12*noise(u/92,key+9))*ramp(d,windows.length===1?186:216,windows.length===1?81:116);
   h+=height*.11*ramp(abs(u+69),87,27);
  }else for(const t of towers){
   const d=abs(u-t.x)/t.span;
   h=max(h,t.rise*(.73*ramp(d,1.13,.58)+.27*ramp(d,2.35,.62)));
  }
  return max(0,fan+mask*(h+rough+tilt*u*.42));
 };
 const opening=(a,i)=>{
  const angle=PI*i/100,rise=sin(angle)**.69;
  const v=-rise*a.rise;
  const u=a.x-a.span*cos(angle)*(1+.12*sin(angle*4))+
   v*a.lean+rise*(noise(i/6,key+3)-.5)*8;
  return [u,v];
 };
 return {profile,height,width,key,family,windows,opening};
}
function limestone(index,memory){
 const {profile,height,width,key,family,windows,opening}=saltProfile(index,memory);
 const r=generator(salt(index,5131));
 const old=c,canvas=surface(722,432);
 c=canvas.getContext('2d');c.translate(361,432);
 const contour=new Path2D(),crest=new Path2D();
 const upper=u=>-profile(u);
 const bank=floor(width);
 contour.moveTo(-bank,6);crest.moveTo(-bank,0);
 for(let u=-bank;u<=bank;u++){
  contour.lineTo(u,upper(u));crest.lineTo(u,upper(u));
 }
 contour.lineTo(bank,6);contour.closePath();
 // Each opening erodes inwards from its waterline, with a distinct crown.
 const shadow=new Path2D();
 for(const a of windows){
  contour.moveTo(a.x-a.span,3);
  for(let i=0;i<=100;i++){
   const [u,v]=opening(a,i);
   contour.lineTo(u,v);
   if(i===0)shadow.moveTo(u,v);else shadow.lineTo(u,v);
  }
  contour.lineTo(a.x+a.span,3);contour.closePath();
 }
 c.fillStyle=gradient(-height,0,'#a44d53','#793548','#47213d','#311c36');
 c.fill(contour,'evenodd');
 c.save();c.clip(contour,'evenodd');
 // Angled sediment beds with a common dip. Fractures deepen on lee faces.
 const dip=(r()-.5)*.46;
 for(let j=0;j<92;j++){
  const y=-398+5*j,alpha=r();
  c.beginPath();
  for(let u=-334;u<=340;u+=6)c.lineTo(u,y+u*dip+14*sin(.016*u+y*.009)+5*noise(u/27,key+j+34));
  c.lineWidth=alpha> .74?5:1.6;c.strokeStyle=j%4?'#3319334d':'#ffb07367';c.stroke();
 }
 for(let u=-bank;u<bank;u+=2){
  const v=upper(u),slope=upper(u+9)-upper(u-9);
  const strength=clamp(abs(slope)/36);
  c.globalAlpha=(.18+.59*strength)*(.44+.56*noise(u/17,key+6));
  const dx=lerp(-45,32,noise(u/123,key+2));
  const l=(24+167*noise(u/28,key+14))*(.45+.55*r());
  poly(slope>0?'#210e2b':'#fd8c56',u,v-3,u+3,v-3,u+dx+2,v+l,u+dx,v+l);
 }
 c.globalAlpha=1;
 c.strokeStyle='#30132999';c.lineWidth=21;c.stroke(shadow);
 c.strokeStyle='#ffac6e83';c.lineWidth=2.7;c.stroke(shadow);
 c.strokeStyle='#ffc47c';c.lineWidth=3.2;c.stroke(crest);
 for(let j=0;j<260;j++){
  const x=(r()-.5)*width*2,y=upper(x)+r()*39;
  line(x,y,x+r()*5,y-1,.8,'#ffc480ad');
 }
 c.restore();
 // Rubble is deposited at the toes, leaving a clear channel under each arch.
 const supports=[];
 for(let u=-bank;u<=bank;u+=28){
  if(windows.some(a=>abs(u-a.x)<a.span+18)||profile(u)<4)continue;
  supports.push(u);
  for(let j=0;j<6;j++){
   const x=u+r()*24-12,w=4+17*r();
   const h=3+17*r()**2;
   stone(x,0,w,h,r,'#331530','#99505b');
  }
  line(u-15,-1,u+14,-1,1.9,'#ffb7779c');
 }
 c=old;
 return {canvas,supports,family};
}
// Each footfall sends a crest and a weaker echo through the shallow lake.
// Use the same coordinate system as the planted heel, including during a zoom.
function saltWaves(){
 const waves=[];
 for(const mark of marks){
  if(mark.landing==null)continue;
  const age=t-mark.landing,force=mark.force;
  const x=center+(mark.x-position)*scale,y=ground+mark.side*1.15;
  for(let i=0;i<2;i++){
   const elapsed=age-i*.145,f=elapsed/(i?1.12:1.6);
   if(f<0||f>=1)continue;
   const radius=6+force*(i?79:121)*f*(1.65-.65*f);
   const alpha=(i?.48:1)*(1-ramp(f,.09,1))*(i?ramp(elapsed,0,.09):1);
   waves.push({x,y,radius,height:1+radius*.176,alpha,age,force,echo:i,side:mark.side});
  }
 }
 return waves;
}
function saltRipples(){
 const waves=saltWaves();
 if(!waves.length)return;
 // Sample only the patch around the reflected boots, before painting any
 // crests. No pixel readback, and overlapping ripples cannot feed back.
 const calm=a.reducedMotion;
 const water=calm?null:(pal.footWater??=surface(768,128));
 const left=center-192,top=ground-32;
 if(!calm){
  const m=c.getTransform(),ctx=water.getContext('2d');
  ctx.clearRect(0,0,768,128);
  ctx.drawImage(c.canvas,m.a*left+m.e,m.d*top+m.f,384*m.a,64*m.d,0,0,768,128);
 }
 for(const q of waves){
  const {x,y,radius:r,height:h,alpha,age,force,side}=q;
  if(x+r<camera.road.left||x-r>camera.road.right)continue;
  c.save();c.globalAlpha=alpha*(calm?.65:1);
  // Tiny deviations break up the glints along each crest as it travels.
  const rim=new Path2D(),phase=side*1.3+age*5;
  for(let k=0;k<80;k++){
   const theta=tau*k/80;
   const wobble=sin(5*theta+phase)+.42*cos(11*theta-phase);
   const dx=r*cos(theta)*(1+.016*wobble);
   const dy=h*sin(theta)+min(1,r/33)*(.52*wobble+.21*sin(21*theta+phase));
   rim.lineTo(x+dx,y+dy);
  }
  rim.closePath();
  if(!calm&&x+r>left){
   c.save();
   const band=new Path2D(rim);
   band.ellipse(x,y,max(1,r-10),max(.4,h-2.7),0,0,tau);
   c.clip(band,'evenodd');
   c.drawImage(water,left+side*3.1,top+2.3,384,64);
   c.restore();
  }
  // The far slope picks up plum shadow, the near slope catches the sun.
  const width=1/Math.sqrt(camera.road.z);
  c.lineJoin='round';c.lineCap='round';
  c.translate(0,1);
  c.strokeStyle='#42193f90';c.lineWidth=2.7*width;c.stroke(rim);
  c.translate(0,-1);
  c.strokeStyle=gradient(y-h,y+h,'#ffd29e9a','#ffaa8878','#fff2bd');
  c.lineWidth=1.55*width;c.stroke(rim);
  c.setLineDash([9,5,15,12,3,4,2,9,19,6,4,12]);
  c.lineDashOffset=side*age*17;
  c.strokeStyle='#fff2c8ed';c.lineWidth=.79*width;c.stroke(rim);
  c.translate(0,1.9);
  c.setLineDash([3,11,1,4,8,15,2,8]);
  c.strokeStyle='#ffdc9aaf';c.stroke(rim);
  c.restore();
  if(calm||q.echo||age>.31)continue;
  // Small beads lift from the heel and settle inside the first wave.
  for(let k=0;k<8;k++){
   const f=age/(.18+.12*sin(k*4+side)**2);
   if(f>=1)continue;
   const dx=(k%2?1:-1)*(6+f*force*(8+17*cos(k*9)**2));
   const dy=(3+8*sin(k*7+side)**2)*force*4*f*(1-f);
   oval(x+dx,y-dy,.9*(1-f),1.6*(1-f),'#fff1bb',dx*.022);
  }
 }
}
// Maré de vidro. A low salt lake reflects a moving penumbra. Use a separate
// plate for sky and shore so refraction never samples the preceding frame.

function saltSea(){
 beginPlane(camera.land);
 const horizon=waterline;
 const width=Math.ceil(W),old=c;
 if(pal.plate?.width!==width)pal.plate=surface(width,horizon);
 c=pal.plate.getContext('2d');
 const sx=W*(.616+.073*sin(t*.052)),sy=222+43*sin(t*.041),radius=min(304,W*.454);
 rect(0,0,width,horizon,gradient(0,horizon,sky,'#452451',air,'#fd886d','#fff4a4'));
 stardust(372,381,1551);
 const dawn=.6+.36*sin(t*.13);
 glow(sx,sy,radius*1.9,'#ff9b567c');
 glow(sx-radius*.34,sy+radius*.59,radius*1.42,'#ff8257e9');
 // Scattering in the thin atmosphere of the eclipsing body.
 c.save();c.beginPath();c.arc(sx,sy,radius,0,tau);c.clip();
 rect(0,0,width,horizon,gradient(0,horizon,'#e57999','#ffbd7c','#fff6bb','#ffffe6'));
 const dx=radius*(.09+.14*dawn),dy=radius*(.12+.12*dawn);
 const g=c.createRadialGradient(sx+dx,sy-dy,0,sx+dx,sy-dy,radius*1.01);
 g.addColorStop(0,'#181334');g.addColorStop(.72,'#321e4b');g.addColorStop(.978,'#874157');
 g.addColorStop(.996,'#f47a56');g.addColorStop(1,'#ffbe7500');
 oval(sx+dx,sy-dy,radius*1.01,radius*1.01,g);
 c.restore();
 c.beginPath();c.arc(sx,sy,radius,0,tau);c.strokeStyle='#ffe3a6b0';c.lineWidth=1.5;c.stroke();
 c.save();c.globalCompositeOperation='screen';
 pal.clouds??=cloudBank();
 for(let j=0;j<4;j++){
  c.globalAlpha=.19+.07*j+.08*energy;
  for(let x=-wrap(distance*.026+42*j+gust*(2+2*j),1080);x<W;x+=1080)
   c.drawImage(pal.clouds,x,65+j*103,1081,145-j*17);
 }
 c.globalAlpha=.5+.25*pulse;glow(sx-radius*.56,sy+radius*.66,142,'#fff5a9');
 c.restore();
 rect(0,82,width,421,gradient(82,503,'#f9745700','#ff996635','#ffc47efa'));
 strata(0,horizon,252,267,'#783356','#ea8765',1140);
 strata(1,horizon,132,211,'#30152f','#ae5260',1147);
 strata(2,horizon,74,196,'#401c43','#562046',1152);
 // Rotate between arches, fractured stacks, twin windows and low shelves.
 const formations=pal.formations??=new Map();
 for(const n of formations.keys())if(abs(n*965-distance*planes[3])>W*.5+723)formations.delete(n);
 districts(3,965,434,1156,(x,u,r,m,k,n)=>{
  if(k===1){
   if(!formations.has(n))formations.set(n,limestone(n,m));
   const rock=formations.get(n);
   c.drawImage(rock.canvas,x-361,horizon-rock.canvas.height);
   if(audit)for(const dx of rock.supports)contact('limestone',u+dx,3,horizon,23,horizon+6,['salina']);
   return;
  }

  if(k===0){
   const n=2+floor(4*m.growth+r()*2);
   for(let j=0;j<n;j++){
    const v=(j-(n-1)*.5)*87,h=39+r()*43,b=h+30+r()*28;
    const z=x+v;
    for(const d of [-24,0,24])rect(z+d-2,horizon-h,4,h+4,shore);
    line(z-24,horizon,z+24,horizon-h,3,shore);
    rect(z-34,horizon-b,68,b-h,shore);
    poly('#2f1937',z-43,horizon-b+3,z-7,horizon-b-25,z+36,horizon-b,z+38,horizon-b+3);
    rect(z-42,horizon-h,84,5,'#1e1329');
    for(let a=0;a<4;a++){
     const lx=z-26+a*14;
     rect(lx,horizon-b+9,8,13,r()>.42?lit:midInk);
     if(a===1)glow(lx,horizon-b+14,21+18*pulse,'#ff782a9e');
    }
    if(j)line(z-87,horizon-21,z,horizon-21,5,shore);
    const ladder=z+(j===0?8:-19);
    for(const dx of [0,11])line(ladder+dx,horizon-h,ladder+dx,horizon-21,2.5,shore);
    for(let step=25;step<h;step+=6)line(ladder,horizon-step,ladder+11,horizon-step,1.7,shore);
    if(j===0||j===n-1){
     line(z,horizon-b,z,horizon-b-56,2,shore);
     poly('#a62d43',z,horizon-b-55,z-30,horizon-b-52+wind*6*sin(wave),z,horizon-b-44);
    }
    contact('stilts',u+v,3,horizon,52,horizon+4,['salina']);
   }
  }else{
   for(let j=0;j<2+floor(m.growth*2);j++){
    const z=x+j*121-122,b=42+r()*86;
    poly(shore,z-54,492,z+57,489,z+45,506,z-36,506);
    line(z,496,z,487-b,2,shore);
    poly('#fff0b2',z-2,487-b,z-5,486,z-46,486);
    poly('#dc6247',z+2,496-b,z+5,484,z+39,484);
    contact('sail',u+j*121-122,3,horizon,70,506,['salina']);
   }
  }
 });
 c=old;c.drawImage(pal.plate,0,0);
 const r=generator(salt(0,1555));
 const chop=.36+wind*1.35+.47*pulse;
 for(let y=0;y<H-horizon;){
  const h=1+floor(y/49),v=y/(H-horizon),dx=chop*(.26+14*v)*sin(y*1.25+wave*2.2+6*sin(y*.072-wave));
  const row=horizon-y*1.19;
  const pad=min(58,1+51*v);
  c.drawImage(pal.plate,0,max(0,row-h*1.28),width,h*1.28,dx-pad,horizon+y,W+2*pad,h+.45);
  y+=h;
 }
 rect(0,horizon,W,H-horizon,gradient(horizon,H,'#6f245337','#4d194165','#160f36c9'));
 for(let j=0;j<630;j++){
  const depth=r()**1.8,y=horizon+depth*398;
  const x=wrap(r()*(W+231)-distance*(.64+depth)+9*sin(j+wave),W+231)-110;
  const w=(2+76*r()**3)*(.35+depth);
  c.globalAlpha=(.09+.47*r())*(.63+.32*sin(j+wave*2));
  rect(x,y,w,.65+depth*1.7,abs(x-sx)<155+110*r()?'#fff39c':j%2?'#cc81b9':'#43204a');
 }
 c.globalAlpha=1;
 // A low note disturbs the far shore. Crests spread across the reflection
 // and flatten again without moving either the skyline or the walking plane.
 const swell=pal.swell??=[];
 if(accent&&dt>0)swell.push({began:t,force:impact});
 while(swell.length&&t-swell[0].began>2.8)swell.shift();
 for(const q of swell){
  const f=(t-q.began)/2.8,y=horizon+394*f*f;
  c.globalAlpha=q.force*.41*sin(PI*f);
  for(let j=0;j<4;j++){
   c.beginPath();
   for(let x=0;x<=W+16;x+=16)c.lineTo(x,y+j*(1.2+3*f)+f*(8*sin(.012*x+wave)+4*sin(x*.06+j)));
   c.strokeStyle=j%2?'#663963':'#ffe9ac';c.lineWidth=1+2*f;c.stroke();
  }
 }
 c.globalAlpha=1;
 c.restore();
 beginPlane(camera.road);
 // Near shore. The salt edge runs through the entire foreground. Successive
 // terraces share a waterline rather than being placed as separate islands.
 const off=planeX(5);
 const crust=(u,j)=>{
  const growth=note(floor(u/226),5).growth,next=note(floor(u/226)+1,5).growth;
  const saltMass=lerp(growth,next,smooth(wrap(u,226)/226));
  return 773+93*noise(u/336,251)+24*noise(u/69,252)+11*noise(u/18,253)+
   4*noise(u/6,254)-36*saltMass+j*(7+11*noise(u/105,99+j));
 };
 const nearY=x=>crust(x+off,0);
 silhouette(-3,W+3,3,905,nearY);
 c.fillStyle=gradient(747,906,'#ae6560','#5f304d','#20152f');c.fill();
 c.save();c.clip();
 for(let j=1;j<=5;j++){
  silhouette(-4,W+4,4,905,x=>crust(x+off,j));
  c.fillStyle=j%2?'#2b1635a8':'#e186674a';c.fill();
  c.strokeStyle=j===1?'#ffbd76b4':'#ffb87540';c.lineWidth=1.2;c.stroke();
 }
 for(let i=floor(off/12)-4;i*12<off+W+44;i++){
  const g=generator(salt(i,1180)),u=i*12,x=u-off,y=crust(u,0);
  for(let j=0;j<6;j++){
   const v=x+g()*13,h=y+g()**2*95;
   line(v,h,v+2+g()*21,h-g()*2,.64+g()*2,j%2?'#ffd2907c':'#19112880');
  }
 }
 c.restore();
 c.beginPath();
 for(let x=-2;x<W+3;x+=2)c.lineTo(x,nearY(x));
 c.strokeStyle='#ffbd79cc';c.lineWidth=1.6;c.stroke();

 if(visible){
  c.save();c.translate(0,ground*2);c.scale(1,-1);c.globalAlpha=.53;traveler();c.restore();
  saltRipples();
  traveler();
 }
 c.restore();
}
// Propagate a stroke down the spine with a phase lag. Fixed segment lengths
// keep the peduncle from stretching as the tail reaches either extreme.
function tailSpine(phase,drive){
 const joints=[{x:-76,y:-4,half:85,angle:0}];
 for(let i=1;i<=20;i++){
  const f=i/20,prev=joints[i-1];
  const angle=.026+drive*(.09+.42*f)*sin(phase-f*2.33);
  const half=10+75*(1-f)**1.47;
  joints.push({x:prev.x-22*cos(angle),y:prev.y-22*sin(angle),angle,half});
 }
 return joints;
}
// A pass comprises a powered descent, a glide and a slow climb. The animal
// crosses outside the glass before we select the depth and direction again.
function whalePass(){
 const trip=pal.passage??={index:0,progress:null,phase:0,last:distance};
 const advance=distance-trip.last;
 trip.last=distance;
 const margin=782;
 function layout(){
  const i=trip.index;
  const size=min(1.06,max(.51,W/1510))*(i===0?1:.61+.38*noise(i,3387));
  const direction=i%2?-1:1;
  const half=margin*size;
  return {size,direction,half,length:W+2*half};
 }
 let slot=layout();
 if(trip.progress===null){
  trip.progress=(slot.half+W*.274)/slot.length;
 }
 const speed=78+14*storm+14*noise(trip.index,3391);
 trip.progress+=max(0,dt*speed-slot.direction*advance*.075)/slot.length;
 if(trip.progress>=1){
  trip.progress-=1;trip.index++;
  slot=layout();
 }
 const {size,direction,half,length}=slot;
 const d=trip.progress*length-half;
 const x=direction>0?d:W-d;
 const arc=(d-W*.27)*.00354+trip.index*1.78;
 const depth=.5-.5*cos(arc);
 const glide=ramp(cos(arc-2.08),-.12,.85);
 const drive=.28+.72*(1-glide);
 trip.phase+=dt*(.61+.61*drive+.26*storm);
 const y=235+155*depth+8*sin(trip.phase-.9);
 const pitch=.197*sin(arc)+.026*sin(trip.phase);
 const z=size*(1-.17*depth);
 return {x,y,z,direction,pitch,phase:trip.phase,drive,depth};
}
function humpback(pose){
 const {x,y,z,direction,pitch,phase,drive,depth}=pose;
 const spine=tailSpine(phase,drive),tail=spine[20];
 const roll=.4+.3*sin(phase*.43)+.3*sin(phase-.5);
 place(x,y);c.scale(direction*z,z);c.rotate(pitch);
 const skin=gradient(-121,114,'#579cac','#17536c','#0b304a','#071c34','#19354c','#789796');
 const fin=gradient(-80,77,'#3a7788','#102e43','#052039');
 // The far flipper passes behind the body. The near flipper banks separately.
 place(109,44,.24+pitch-.22*sin(phase-.85));
 shape('#09283d','M-5 -15 Q-34 75 -193 214 Q-160 222 -53 153 C-5 115 39 33 35 1Z');
 c.restore();
 place(tail.x,tail.y,tail.angle-.22*cos(phase-2.3)*drive);
 c.scale(1,.63+roll*.45);
 shape(fin,'M10 -9 C-39 -15 -84 -95 -177 -117 Q-154 -92 -149 -66 C-145 -39 -123 -15 -88 -2 Q-130 1 -153 20 Q-172 39 -185 93 C-130 70 -68 26 -25 16 L10 9Z');
 shape('#73acb590','M-177 -117 Q-122 -103 -77 -66 Q-138 -102 -166 -108 L-158 -92Z');
 shape('#89a5a27d','M-185 93 Q-170 51 -131 34 L-145 50 -116 37 Q-142 70 -185 93Z');
 c.restore();
 function edge(i,side){
  const q=spine[i];
  return [q.x-side*q.half*sin(q.angle),q.y+side*q.half*cos(q.angle)];
 }
 c.beginPath();c.moveTo(...edge(20,-1));
 for(let i=19;i>=0;i--)c.lineTo(...edge(i,-1));
 c.bezierCurveTo(62,-115,101,-106,185,-90);
 c.bezierCurveTo(242,-82,285,-77,352,-44);
 c.bezierCurveTo(403,-21,409,-8,409,4);
 c.bezierCurveTo(408,41,307,93,207,103);
 c.bezierCurveTo(102,118,8,104,...edge(0,1));
 for(let i=1;i<=20;i++)c.lineTo(...edge(i,1));
 c.closePath();c.fillStyle=skin;c.fill();
 // Dorsal fin moves with the lumbar section.
 const [fx,fy]=edge(7,-1);
 place(fx,fy,spine[7].angle);
 shape('#23556b','M-18 11 Q-19 -13 -47 -31 Q-24 -38 -3 -23 Q19 -8 65 0 L61 24Z');
 c.restore();
 c.save();c.clip();
 const r=generator(salt(0,3107));
 // Skin marks follow the spine. Surface caustics slide independently.
 for(let j=0;j<334;j++){
  const px=r()*781-422,q=spine[max(0,Math.round((-76-px)/22))];
  const py=q.y+(r()*2-1)*(px< -76?q.half:99);
  oval(px,py,1+r()**2*4,.5+r()*1.34,j%3?'#9bd2d323':'#0115254d',q.angle);
 }
 for(let j=0;j<15;j++){
  const u0=j*63-495,offset=18*sin(j*6.5+wave)+11*cos(j*3.3+wave);
  c.beginPath();
  for(let i=0;i<=11;i++){
   const u=u0+i*6;
   c.lineTo(u,-77+offset+8*sin(u*.027+wave)+5*cos(i*.48+wave));
  }
  c.strokeStyle='#95f6ef1a';c.lineWidth=.8+r()*2.6;c.stroke();
 }
 const lower=gradient(0,117,'#325462','#88a9a8','#bcc7b6');
 shape(lower,'M406 2 Q302 -27 171 11 Q55 93 -182 73 L-97 133 370 154 426 24Z');
 for(let j=0;j<20;j++){
  const f=j/19;
  c.beginPath();c.moveTo(402-31*f,6+f*20);
  c.bezierCurveTo(293,2+f*85,140,6+f*114,-57+f*181,96+f*22);
  c.strokeStyle='#082337a6';c.lineWidth=1.2+f;c.stroke();
 }
 for(let j=0;j<104;j++){
  const u=-108+r()*377,v=74+r()*42;
  oval(u,v,2+r()*13,1+r()*5,'#0b314040',-.22);
 }
 // Broken highlights on the snout and lower jaw.
 for(let j=0;j<47;j++){
  const u=231+r()*165,v=-11-r()*(405-u)*.43;
  oval(u,v,3+r()*4,1+r()*3,'#00182b90');
  oval(u-1,v-2,2+r()*2,1.3,'#80b6bd91');
 }
 c.restore();
 c.beginPath();c.moveTo(164,11);c.quadraticCurveTo(284,-27,406,3);
 c.strokeStyle='#031729';c.lineWidth=5;c.stroke();
 line(154,6,182,1,3,'#124158');
 oval(161,11,13,7,'#031929');oval(164,10,5,4,'#93ccd1');oval(165,10,3.4,3.3,'#01142a');
 place(87,45,pitch*.5+.19*sin(phase-1.21)-.096);
 c.scale(1,.68+.32*roll);
 const wing=gradient(0,202,'#09283e','#12384b','#447789','#b4d1c4');
 shape(wing,'M54 -10 Q13 -11 -54 30 L-81 54 -93 57 -115 79 -127 82 -145 101 -156 103 -183 130 -199 136 -224 162 -237 167 -258 189 -285 206 Q-224 221 -139 174 C-55 129 39 63 54 -10Z');
 shape('#cde5d6a4','M-284 206 L-218 172 -230 185 -188 172 -201 188 -165 182 Q-232 218 -284 206Z');
 for(let j=0;j<45;j++){
  const f=r(),u=-206+f*182,v=165-f*105-19*r();
  oval(u,v,2+r()*5,1+r()*2,'#9ed2cd67',-.54);
 }
 c.restore();c.restore();
 // Scatter light in front of the animal as it recedes.
 c.save();c.globalAlpha=depth*.38;glow(x,y,720*z,'#278da0ad');c.restore();
}

function observatory(){
 beginPlane(camera.land);
 const r=generator(salt(0,3080));
 const cx=W*(.38+.13*sin(t*.16)),light=.51+energy*.32;
 rect(0,0,W,H,gradient(0,785,'#49ced4','#128daa','#0a4c70','#082441','#030f23'));
 glow(cx,30,748,'#77ffecbc');
 c.save();c.globalCompositeOperation='screen';
 pal.clouds??=cloudBank();
 for(let j=0;j<5;j++){
  c.globalAlpha=.56-j*.077;
  for(let x=-wrap(t*9+gust*2+j*366,854);x<W;x+=854)c.drawImage(pal.clouds,x,-41+14*j,855,84+19*j);
 }
 c.globalAlpha=1;
 for(let j=0;j<42;j++){
  const x=W*r()*1.5-.25*W,dx=(x-cx)*.37-252+56*sin(wave*.31+j),w=5+r()**3*83;
  c.globalAlpha=light*(.23+.7*r());
  poly(gradient(0,626,'#acffef55','#5ad9e612','#44c6fa00'),x,-5,x+w,-5,x+dx+w*1.9,635,x+dx,635);
 }
 c.restore();
 strata(0,740,480,411,'#157793','#052039',3100);
 strata(1,730,337,256,'#0c445f','#04162d',3105);
 // Coherent swimming speed integrated over time. Shoals contract on onsets.
 const pose=whalePass();
 humpback(pose);
 if(audit)audit.whale=pose;

 if(audit)audit.species='whale';
 // A bloom follows the low current through the trench. Its bell and
 // filaments share the same anchor and contract with a slight phase lag.
 districts(2,1100,453,3299,(x,u,g,m,k)=>{
  if(k===0)return;
  for(let j=0;j<4+floor(m.growth*6);j++){
   const theta=wave*1.83+j*2.75;
   const size=.4+g()*.84;
   place(x+g()*523-264+21*sin(theta*.29),249+g()*263+sin(theta)*17);
   c.scale(size,size);c.save();
   const w=27+4*sin(theta)+4*pulse;
   for(let i=-3;i<=3;i++){
    c.beginPath();c.moveTo(i*5,0);
    for(let k=1;k<=13;k++)c.lineTo(i*5+sin(theta-k*.49+i)*k*.98,k*(6+cos(i)*2));
    c.strokeStyle=i%2?'#87edee8c':'#f9cdff96';c.lineWidth=i===0?3:1.4;c.stroke();
   }
   c.beginPath();c.ellipse(0,2,w,26-6*sin(theta),0,PI,tau);
   c.closePath();c.fillStyle=gradient(-25,4,'#f9fbffbd','#85d1eb42','#c18be1ce');c.fill();
   oval(0,2,w,4,'#d6aafa80');oval(0,-4,15,6,'#fae2fff0');glow(0,-5,42+high*38,'#be8eff72');
   c.restore();c.restore();
  }
 });
 const school=pal.school=(pal.school??0)+dt*(89+104*energy);
 for(let j=0;j<4;j++){
  const sign=j%2===0?1:-1;
  const head=wrap((j+.5)*W*.55+school*sign-distance*.36+600,W+1250)-600;
  const y=162+j*119+38*cos(t*.42+j*4);
  for(let k=0;k<43;k++){
   const l=4+r()**2*11,stagger=r()*430,u=head-sign*stagger;
   const v=y+(r()-.5)*(38+stagger*.27)*(1-.46*pulse)+8*sin(stagger*.023+t*1.8);
   const ink=j%2?'#07304c':'#0a4962';
   oval(u,v,l,l*.315,ink);
   const w=l*sign*(1.31+.18*cos(t*8+k));
   poly(ink,u-l*.7*sign,v,u-w,v-l*.43,u-w,v+l*.43);
   if(k%4===0)line(u-l*.4,v-l*.21,u+l*.4,v-l*.26,1,'#b4fafa');
  }
 }
 // Kelp beds alternate with fan corals and dark trenches.
 const reef=strata(3,703,115,157,'#052638','#041323',3122);
 districts(3,595,372,3152,(x,u,g,m,k)=>{
  if(k===2)return;
  const n=11+floor(m.growth*25);
  for(let i=0;i<n;i++){
   const dx=g()*439-220,h=(52+g()**2*(k?122:232))*(.48+.52*m.mass);
   const b=reef(x+dx);
   const at=f=>x+dx+f*(19*sin(wave+u+f*4)+wind*38);
   if(k===0){
    c.beginPath();c.moveTo(at(0),b+7);
    for(let j=0;j<=20;j++)c.lineTo(at(j/20)+sin(PI*j/20)*8,b-h*j/20);
    for(let j=20;j>=0;j--)c.lineTo(at(j/20)-sin(PI*j/20)*8,b-h*j/20);
    c.fillStyle=i%2?'#053243':'#061d33';c.fill();
   }else{
    for(let j=0;j<5;j++){
     const v=j/5,w=(j+1)/5;
     line(at(v),b-h*v+3,at(w),b-h*w,7-5*v,'#722f51');
     for(const d of [-1,1]){
      const end=at(w)+d*(5+22*g());
      line(at(w),b-h*w,end,b-h*w-14,3,'#ab455e');
      oval(end,b-h*w-14,2,3,lit);
     }
    }
   }
   contact('reef',u+dx,3,b,5,b+3,['abissal']);
  }
 });
 for(let i=0;i<336;i++){
  const z=r(),x=wrap(r()*W-distance*z*.41+sin(t+i)*7,W);
  const y=wrap(r()*732-t*z*26,732);
  oval(x,y,.44+z*1.75,.46+z*1.62,i%5?'#89e7e676':'#c4ffffd6');
 }
 // Steel pressure ribs connect the overhead channel to the continuous plinth.
 const bottom=673,period=1140,off=planeX(4);
 const steel='#020e1b';
 for(let j=floor((off-301)/period);j*period<off+W+300;j++){
  const u=j*period+period*.57,x=u-off;
  place(x,bottom);
  for(const d of [-1,1]){
   c.save();c.scale(d,1);
   shape(steel,'M0 18 V-700 H294 V-630 Q25 -596 25 -372 L25 -133 Q28 -38 163 1 V17Z');
   shape('#104456','M18 -396 Q21 -604 246 -626 Q34 -580 24 -396Z');
   rect(13,-471,3,378,'#11445a');rect(17,-289,3,92,'#55b9c9');
   c.restore();
  }
  rect(-33,-144,66,164,steel);rect(-24,-110,48,6,lit);glow(0,-111,36,'#48d8f568');
  for(let a=-615;a<-160;a+=58)oval(0,a,4,4,'#183245');
  c.restore();
  contact('rib',u,4,bottom,50,bottom+17,['abissal']);
 }
 rect(0,0,W,49,steel);rect(0,48,W,4,'#196077');
 rect(0,bottom,W,45,steel);rect(0,bottom,W,4,'#24536c');
 c.restore();
 beginPlane(camera.road);
 // Keep the glass enclosure in the distance as the deck comes forward.
 const {left,right,bottom:edge}=camera.road;
 rect(left-1,712,right-left+2,edge-711,gradient(712,edge,'#0c2839','#145069','#081f33','#030c19'));
 for(let x=left-wrap(off+left,186);x<right+222;x+=186){
  line(x,712,x+(x-W*.5)*.58,edge,2,'#020e1c');
  rect(x+17,686,148,3,'#18384e');
  if(wrap(floor((x+off)/186+.1),3)===0){
   rect(x+8,685,114,4,lit);
   glow(x+63,687,63+26*pulse,'#52eafd5b');
   poly('#6bd5e32e',x+8,712,x+122,712,x+148,edge,x-44,edge);
  }
 }
 if(visible){
  c.save();c.globalAlpha=.25;c.translate(0,ground*2);c.scale(1,-1);traveler();c.restore();
  traveler();
 }
 c.restore();
}
// Cidade de papel. Layers of card are folded toward an amber footlight.
// The right bevel and the small cast shadow belong to the same cutout.
function card(color,...points){
 c.save();c.translate(7,7);poly('#28182d69',...points);c.translate(-4,-4);
 poly('#f6cc87',...points);c.restore();poly(color,...points);
}
function paperStar(x,y,w,angle){
 const points=[];
 for(let j=0;j<10;j++){
  const a=j*PI/5+angle,l=w*(j%2?.42:1);
  points.push(x+l*cos(a),y+l*sin(a));
 }
 poly('#ffe5a1',...points);
}
function fairWheel(x,y,radius){
 place(x,y);
 const ink='#45213b',ivory='#ffda87';
 for(const sign of [-1,1]){
  card(ink,0,-radius*1.18,sign*radius*.59,0,sign*radius*.43,0,-sign*10,-radius);
 }
 c.translate(0,-radius*1.16);
 for(const [k,col,l] of [[1,ink,12],[1,ivory,3],[.87,ink,5],[.72,ink,3],[.32,ivory,4]]){
  c.beginPath();c.arc(0,0,radius*k,0,tau);c.strokeStyle=col;c.lineWidth=l;c.stroke();
 }
 const angle=pal.wheel;
 for(let i=0;i<16;i++){
  const a=i*PI/8+angle,dx=cos(a)*radius,dy=sin(a)*radius;
  line(0,0,dx,dy,4,ink);line(dx,dy,radius*cos(a+.39)*.72,radius*sin(a+.39)*.72,2,ink);
  for(let k=0;k<4;k++){
   const v=a+k*.09817;
   oval(radius*cos(v),radius*sin(v),3,3,'#fff8ae');
  }
  place(dx,dy,.027*sin(i+wave));
  line(0,0,0,16,3,ink);
  box(-16,14,32,26,5,i%2?'#b3264d':'#227580');
  rect(-12,17,24,11,i%3?lit:'#fff9c7');line(0,16,0,29,3,ink);
  poly(ink,-21,15,0,6,21,15);c.restore();
 }
 oval(0,0,34,34,ink);oval(0,0,28,28,'#ca3a37');
 paperStar(0,0,23,angle);
 c.restore();
}
// A plot ends halfway to its neighbour. Reserve room for the eaves on
// both streets. A seeded permutation gives each block a different skyline.
function paperPlot(i,m){
 const location=j=>(j+(generator(salt(j,2261))()-.5)*.22)*138;
 const block=floor(i/6),phase=wrap(i,6);
 const r=generator(salt(block,4191));
 const district=wrap(block,4),start=floor(r()*6),order=r()>.5?1:-1;
 const type=wrap(start+order*phase,6);
 const lot=location(i),gap=min(location(i+1)-lot,lot-location(i-1));
 const height=100+salt(i,4192)%42+27*m.mass+(district===1?27:0);
 const park=district===2;
 const tree=park?phase!==2&&phase!==3:phase===wrap(start+3,6);
 const w=min(gap-22,87+salt(i,4193)%49);
 const h=height+[0,42,14,20,-17,11][type];
 return {type,tree,park,phase,w,h};
}
function paperHouse(x,y,w,h,r,m,i,type){
 const dark='#302038',cream='#ffdc97',creamShadow='#e99359';
 const walls=['#b34144','#32616f','#d47642','#328179','#d8964a','#935062'];
 const wall=walls[wrap(type+floor(i/6)*2,6)];
 const roof=['#42203a','#952b39','#29304b'][floor(r()*3)];
 const b=w/2;
 place(x,y-h);
 card(wall,-b,h,-b,0,b,0,b,h);
 poly('#1e12354a',b*.43,0,b,0,b,h,b*.43,h);
 rect(-b,h-6,w,6,dark);rect(-b+3,0,3,h-6,'#ffdb8f6b');
 const pitch=31+24*r();
 // Six different cut patterns. All decorations sit on the card below.
 if(type===0){
  // A bakery with a tiled pitched roof and a striped valance.
  poly(wall,-b,1,0,-pitch,b,1);
  card(roof,-b-7,3,-b-7,-6,0,-pitch-11,b+7,-6,b+7,3,0,-pitch);
  line(-b,-3,0,-pitch-6,2,cream);line(0,-pitch-6,b,-3,2,cream);
  oval(0,-pitch*.4,10,10,dark);oval(0,-pitch*.4,7,7,lit);
  rect(-1,-pitch*.4-8,2,16,dark);
 }else if(type===1){
  // Stepped canal gable, with a hoist fixed to the uppermost step.
  for(let j=0;j<4;j++){
   const e=b*(1-j*.24),v=-12*(j+1);
   rect(-e,v,2*e,14,wall);rect(-e-2,v,2*e+4,3,cream);
   rect(e-4,v+3,4,10,'#4825307a');
  }
  box(-8,-28,16,24,7,dark);rect(-4,-23,8,13,lit);
  line(-5,-42,22,-51,4,dark);line(20,-51,20,-25,1.6,dark);
  oval(20,-23,3,3,dark);
 }else if(type===2){
  // Mansard with dormers folded over the lower slope.
  rect(-b*.5,-61,13,54,wall);rect(-b*.5-3,-63,19,6,dark);
  card(roof,-b-5,1,-b*.78,-38,b*.78,-38,b+5,1);
  rect(-b*.78-3,-41,b*1.56+6,6,dark);
  for(const d of [-1,1]){
   const v=d*b*.4;
   card(creamShadow,v-10,-4,v-10,-22,v,-30,v+10,-22,v+10,-4);
   rect(v-6,-21,12,15,dark);rect(v-4,-19,8,11,lit);
   line(v-13,-20,v,-33,3,dark);line(v,-33,v+13,-20,3,dark);
  }
 }else if(type===3){
  // Art deco picture house. A fan of rays is cut into the parapet.
  for(let j=0;j<3;j++){
   const v=-(j+1)*11,e=b-j*w*.115;
   rect(-e,v,e*2,14,wall);rect(-e-2,v,e*2+4,3,cream);
  }
  oval(0,-19,22,22,dark);
  for(let j=0;j<11;j++)line(0,-19,19*cos(j*tau/11),-19+19*sin(j*tau/11),1.2,creamShadow);
  oval(0,-19,13,13,wall);paperStar(0,-19,10,-PI*.5);
 }else if(type===4){
  // North-light workshop with glazed sawteeth and a brick chimney.
  rect(b-22,-59,16,62,wall);rect(b-24,-61,20,6,roof);
  for(let j=0;j<3;j++){
   const a=-b+j*w/3;
   card(roof,a,0,a+w/3,-28,a+w/3,0);
   poly('#87bfad',a+8,-3,a+w/3-4,-20,a+w/3-4,-3);
   line(a,-1,a+w/3,-29,2,cream);
  }
 }else{
  // Rounded pediment, copper finial and bell-shaped oculus.
  c.beginPath();c.moveTo(-b,0);c.bezierCurveTo(-b*.28,0,-b*.66,-52,0,-52);
  c.bezierCurveTo(b*.66,-52,b*.28,0,b,0);
  c.fillStyle=wall;c.fill();c.lineWidth=5;c.strokeStyle=cream;c.stroke();
  oval(0,-55,5,5,cream);box(-9,-37,18,29,9,dark);
  box(-6,-34,12,23,6,lit);line(0,-34,0,-10,2,dark);
 }
 rect(-b,0,w,7,'#2d142c76');rect(-b-3,0,w+6,3,cream);
 const shop=[0,3,4].includes(type),columns=type===1?2:type===4?4:3;
 const stories=max(1,floor((h-(shop?53:42))/32)),dh=(h-(shop?53:42))/stories;
 function glazing(u,v,width,height,band){
  const open=r()<.24+m.growth*.65;
  const brightness=clamp((open?.27:0)+pal.chimes[wrap(i+band,8)]*.88);
  rect(u,v,width,height,open?'#ffb251':'#383453');
  c.save();c.globalAlpha=brightness;
  rect(u,v,width,height,'#fff3a7');glow(u+width/2,v+height*.5,27,'#ffb33fa6');c.restore();
 }
 for(let j=0;j<stories;j++){
  const v=8+dh*j;
  for(let a=0;a<columns;a++){
   const u=(a+.5)*(w-12)/columns-b+6,e=type===4?8:type===1?11:9;
   box(u-e,v,2*e,24,type===1||type===5?9:1,dark);
   glazing(u-e+3,v+4,2*e-6,17,a+j*3);
   rect(u-1,v+4,2,18,roof);rect(u-e,v+11,2*e,2,roof);
   rect(u-e-2,v+24,2*e+4,2,cream);
   if(type===0||type===5)for(const d of [-1,1])rect(u+d*(e+3)-2,v+4,4,20,roof);
  }
  if(type===2||type===1&&j===stories-1){
   rect(-b+6,v+26,w-12,4,dark);rect(-b+6,v+15,w-12,2,dark);
   for(let u=-b+8;u<b-6;u+=6)rect(u,v+15,1.5,13,dark);
  }
 }
 if(shop){
  rect(-b+5,h-40,w-10,40,dark);
  glazing(-b+9,h-35,w-39,25,5);glazing(b-24,h-35,15,31,1);
  for(let j=-b+13;j<b-34;j+=9){
   if(type===4)rect(j,h-31,2,21,dark);
   else rect(j,h-15-r()*8,6,12,roof);
  }
  if(type===0){
   for(let j=0;j<9;j++){
    const l=w/9,u=-b+l*j,col=j%2?'#fff1bf':'#c12932';
    rect(u,h-49,l+.5,12,col);oval(u+l/2,h-37,l*.5,4,col);
   }
  }else{
   card(dark,-b-4,h-36,-b,h-52,b,h-52,b+4,h-36);
   for(let k=-b+7;k<b-3;k+=10)oval(k,h-44,2.2,2.2,lit);
   if(type===3)glow(0,h-44,52,'#ffac364b');
  }
 }else{
  box(-13,h-36,26,39,9,dark);rect(-8,h-26,16,12,lit);oval(7,h-9,2,2,cream);
  for(const d of [-1,1]){
   const u=d*b*.64;
   rect(u-7,h-28,14,20,roof);glazing(u-4,h-26,8,15,d===1?6:7);
  }
 }
 c.restore();
}

function paperCity(){
 beginPlane(camera.land);
 const d=planeX(4);
 // Window rows answer different registers. Retain each district's lit
 // rooms when a short note decays, even as new streets become busier.
 const chimes=pal.chimes??=new Float32Array(8);
 for(let i=0;i<8;i++){
  const v=a.spectrum?.[floor(3*2**(.86*i))]??(i<3?bass:high);
  const target=clamp((v-.24)*1.34+.3*pulse);
  chimes[i]=lerp(chimes[i],target,1-Math.exp(-dt*(target>chimes[i]?22:4)));
 }
 pal.wheel=(pal.wheel??0)+dt*(.063+.08*energy+.031*pulse);
 rect(0,0,W,H,gradient(0,610,'#101330','#393367','#b65670','#ffbd69','#ffeb94'));
 stardust(197,335,2201);
 const moon=W*.24+sin(t*.033)*W*.07;
 glow(moon,199,202,'#ffd9698a');oval(moon+6,203,87,87,'#e78440');
 oval(moon,197,87,87,'#ffe7a0');
 // Stars are sewn to the upper border, not free-floating particles.
 districts(0,237,110,2220,(x,u,r,m,k)=>{
  const y=72+r()*167,h=11+r()*22;
  c.save();c.translate(x,0);c.rotate(.065*sin(wave*.53+u));
  line(0,0,0,y,1.2,'#f8d09199');paperStar(0,y,h,-PI*.5);c.restore();
 });
 for(let level=0;level<2;level++){
  const off=planeX(level+1),step=level?186:284;
  for(let k=floor(off/step)-2;k*step<off+W+step;k++){
   const x=k*step-off,h=level?292:425;
   const y=610-h*(.42+.58*noise(k,2260+level));
   const color=level?'#723451':'#af5261';
   card(color,x-201,616,x,y,x+212,616);
   if(!level)poly('#ffc69a',x-52,y+(616-y)*52/201,x,y,x+56,y+(616-y)*56/212,x+21,y+45,x+8,y+62,x-26,y+46);
   poly('#2a1c3a33',x,y,x+212,616,x+18,616);
  }
 }
 districts(2,1210,511,2212,(x,u,r,m,k)=>{
  if(k===0){
   fairWheel(x,586,198+32*m.mass);
   contact('wheel',u,2,586,247,589,['dobras']);
  }else if(k===1){
   // Clock tower built into the hillside.
   const y=210+r()*87;
   card('#bc503d',x-58,592,x-58,y,x+58,y,x+58,592);
   card('#2b223e',x-77,y,x,y-143,x+77,y);
   line(x,y-143,x,y-176,3,'#572641');paperStar(x,y-176,18,-PI*.5);
   oval(x,y+61,47,47,shore);oval(x,y+61,41,41,'#ffecb6');
   for(let a=0;a<12;a++)oval(x+34*cos(a*PI/6),y+61+34*sin(a*PI/6),2,2,shore);
   line(x,y+61,x+23*sin(pal.wheel),y+61-23*cos(pal.wheel),4,shore);
   line(x,y+61,x+32*cos(pal.wheel*3),y+61+32*sin(pal.wheel*3),2,shore);
   contact('clock',u,2,586,116,592,['dobras']);
  }else{
   for(let j=-3;j<=3;j++){
    const v=x+j*105,h=120+r()*181;
    card('#216163',v-83,591,v,592-h,v+83,591);
    poly('#0e3c48',v,592-h,v+83,591,v+1,591);
   }
   contact('copse',u,2,586,384,591,['dobras']);
  }
 });
 rect(0,582,W,121,'#36253b');
 districts(3,138,220,2261,(x,u,r,m,k,i)=>{
  const {type,tree,park,phase,w,h}=paperPlot(i,m);
  if(tree){
   const height=park?98+94*r():96+r()*73;
   const radius=34+r()*22;
   rect(x-8,555-height*.37,16,39+height*.37,shore);
   const color=k?'#206764':'#a04242';
   if((i+phase)%3===0){
    oval(x+4,557-height*.43,radius,height*.51,'#f9b066');
    oval(x,554-height*.43,radius,height*.51,color);
    for(let j=0;j<15;j++){
     const v=r()*tau;
     oval(x+radius*.68*cos(v),554-height*.43+height*.35*sin(v),3,4,'#ffc076');
    }
    line(x,580,x,554-height*.79,4,shore);
    for(const d of [-1,1])line(x,548-height*.28,x+d*17,548-height*.5,3,shore);
   }else for(let j=0;j<3;j++){
    const v=559-j*height*.32,b=radius*(1-j*.16);
    card(color,x-b,v,x,v-height*.83,x+b,v);
    poly('#11203963',x,v-height*.83,x+b,v,x+1,v);
   }
   contact('card-tree',u,3,586,16,594,['dobras']);
  }else if(park){
   // A pavilion takes the place of two adjacent lots in the public garden.
   if(phase!==2)return;
   const p=x+67;
   for(let j=-2;j<=2;j++){
    const v=p+j*39;
    rect(v-4,467,8,124,shore);rect(v-2,467,2,112,'#ffcf82');
    if(j<2){
     line(v,543,v+39,543,3,shore);
     for(let l=4;l<39;l+=6)line(v+l,543,v+l,580,2,shore);
     line(v+20,478,v+20,494,1.3,shore);
     oval(v+20,498,7,9,lit);glow(v+20,498,22+15*pulse,'#ffd970a3');
    }
   }
   rect(p-94,575,188,15,shore);
   card('#a63342',p-108,477,p-39,440,p,412,p+39,440,p+108,477);
   for(let d=-2;d<=2;d++)line(p,415,p+d*44,475,2,lit);
   rect(p-106,476,212,7,shore);paperStar(p,409,12,-PI*.5);
   contact('pavilion',u+67,3,586,175,590,['dobras']);
  }else{
   paperHouse(x,590,w,h,r,m,i,type);
   contact('house',u,3,586,w,590,['dobras']);
  }
 });

 // Wind-up train runs on a continuous track behind the walking surface.
 rect(0,587,W,42,'#48243a');rect(0,588,W,4,'#ffcf7a');
 for(let x=-wrap(planeX(3),31);x<W;x+=31)rect(x,593,18,10,'#aa503a');
 const train=pal.train=(pal.train??0)+dt*(191+46*energy);
 const tx=wrap(train-planeX(3)+720,W+1670)-720;
 for(let i=0;i<5;i++){
  const x=tx+105*i;
  rect(x-4,562,110,7,shore);box(x,517,99,56,6,i===4?'#b12538':'#1e6570');
  rect(x-3,514,104,7,'#3f2237');rect(x,560,99,4,lit);
  for(let j=0;j<4;j++)rect(x+9+j*22,528,15,19,'#ffe9a7');
  for(const k of [19,79]){
   oval(x+k,576,12,12,'#1e1628');oval(x+k,576,8,8,'#cd6036');
   line(x+k,576,x+k+7*cos(train/12),576+7*sin(train/12),3,lit);
  }
  if(i===4){rect(x+69,488,16,33,shore);rect(x+65,487,24,6,shore);glow(x+99,549,46,lit);}
 }
 c.restore();
 beginPlane(camera.road);
 rect(0,608,W,292,gradient(609,850,'#a7563a','#eca25f','#9a4b37','#511f34'));
 for(let x=-wrap(d,133)-320;x<W+420;x+=133){
  line(x,608,x+(x-W*.5)*.38,805,2,'#63312c');
  line(x+3,608,x+(x-W*.5)*.38+3,805,2,'#ffd794');
 }
 for(let j=0;j<4;j++)rect(0,613+j*39,W,1.5,'#72342a');
 if(visible)traveler();
 // Scalloped proscenium and brass lights on the front edge.
 const w=min(188,W*.115);
 for(const sign of [-1,1]){
  place(sign===1?0:W,0);c.scale(sign*w/172,1);
  for(let j=0;j<6;j++){
   const edge=170-j*27,waist=.35*edge+8*sin(t*.6+j*.23)*wind;
   c.beginPath();c.moveTo(-5,0);c.lineTo(edge,0);
   c.bezierCurveTo(edge+19,193,waist,255,waist,365);
   c.bezierCurveTo(waist-3,439,edge*.96,577,edge*.96,720);
   c.lineTo(-5,737);c.closePath();
   c.fillStyle=j%2?'#9e263b':'#5e1935';c.fill();
   c.strokeStyle=j===0?'#ffb33e':'#c54940';c.lineWidth=j===0?7:3;c.stroke();
  }
  rect(0,354,73,17,'#e89538');rect(0,357,74,4,'#ffda83');
  c.restore();
 }
 rect(0,0,W,39,'#441628');
 const n=Math.ceil(W/238);
 for(let i=0;i<n;i++){
  const x=(i+.5)*W/n,b=W/n*.56;
  for(let j=0;j<3;j++){
   oval(x,-19,b,112-j*22,j===1?'#ae2436':'#68172b');
   c.strokeStyle=j===0?'#ffbd61':'#ca4a40';c.lineWidth=3;c.stroke();
  }
 }
 rect(0,720,W,182,gradient(720,894,'#8c3628','#361422','#190f20'));
 rect(0,720,W,7,'#ffcc6f');rect(0,736,W,6,'#ba5936');
 for(let x=0;x<W+70;x+=81){
  oval(x,754,12,12,'#361225');oval(x,754,8,8,'#ffdd85');glow(x,754,43+19*energy,'#ff9b32ad');
 }
 c.restore();
}

const mode=cut?.mode,crest=cut?smooth(1-abs(2*edit-1)):0;
c.save();c.scale(p.height/H,p.height/H);
c.imageSmoothingQuality='low';
c.save();
const journeyFraming=a.presetParams?.journeyZoom??1;
if(journeyFraming!==1){c.translate((1-journeyFraming)*W*.5,(1-journeyFraming)*H*.61);c.scale(journeyFraming,journeyFraming);}
// A cut is a short overlay on the continuous camera move.
if(cut&&!a.reducedMotion){
 const z=1+(mode===2?.31:mode===4?.22:.065)*crest;
 const pan=(mode===1||mode===6)?(edit<.5?-1:1)*crest*W*.024:0;
 const pivot=mode===2?656:mode===4?186:512;
 c.translate((1-z)*W*.5+pan,(1-z)*pivot);c.scale(z,z);
}
if(special)expedition();
else{
 if(collision&&collision.age<.27&&!a.reducedMotion){
  const kick=7*(1-ramp(collision.age,0,.27));
  c.translate(kick*sin(collision.age*90),kick*sin(collision.age*57));
 }
 beginPlane(camera.land);
 panorama();wildlife();shorelineDistricts();railway();
 if(!mono&&!desert&&!coast&&!factory)filaments();
 details();c.restore();
 if(factory)productionLine();
 beginPlane(camera.road);roadSurface();c.restore();
 if(factory){factoryLighting();windfall();}
 beginPlane(camera.road);
 if(factory){levelCrossing(false);hostiles();}
 if(visible){
  if(collision)rebuild();
  else {wake();traveler();}
 }
 if(factory)levelCrossing(true);
 c.restore();
 weather();
 if(factory)foreground();
 beginPlane(camera.verge);
 if(!factory)foreground();
 track(pal.verge??=new Map(),verge,1.67,657);
 c.restore();
}
if(audit)diagnostics();
c.restore();
const vignette=c.createRadialGradient(W*.51,418,160,W*.51,418,Math.hypot(W*.54,510));
vignette.addColorStop(0,'#08051900');vignette.addColorStop(.66,'#08051909');vignette.addColorStop(1,'#050311a6');
c.save();c.globalAlpha*=a.presetParams?.edgeShade??1;
c.fillStyle=vignette;c.fillRect(0,0,W,H);c.restore();
if(collision){
 c.save();c.globalAlpha*=ramp(collision.age,1.36,1.68)*(1-ramp(collision.age,1.82,2.14));
 rect(0,0,W,H,'#080e15');c.restore();
}
if(cut)cutMask(mode,edit);
c.restore();
