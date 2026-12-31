// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
window.PutsVoos.draw(p,a,s,({add,sub,mul,dot,len,norm,mix,cross,rand,tri,quad,box,ball,rod,glow,camera,sky,atmosphere,solarSilhouette,t,dt,T,bass,mid,hi,hit,energy,wide,phase,reduced,variant,mem})=>{
// Overdrive • Estrada do Sol. Dimensions in metres, course-local origin.
const {sin,cos,abs,floor,exp,sqrt,PI,max,min}=Math;
const tau=2*PI, sat=u=>max(0,min(1,u)),smooth=u=>{const k=sat(u);return k*k*(3-2*k)};
const style=variant%6,city=style===1||style===4,alpine=style===2,desert=style===3,rain=style===4,classic=style===5;
const [zenith,horizon,water,farRidge,ridge,lamp,solar]=[
 ['#262657','#e49780','#41598a','#a36c85','#6c4159','#75d9de','#f3b06b'],
 ['#0c112b','#732e68','#20183e','#49385e','#302641','#72f1e3','#e48fff'],
 ['#337eb5','#d8ece4','#1d778b','#8eb7cd','#527888','#ffd1a4','#fff2ce'],
 ['#6a4066','#efa867','#ca7958','#c17b68','#9c514b','#f7c16e','#ffe9af'],
 ['#081128','#384d7e','#172647','#324d72','#1f2c4e','#9dc7dc','#c8e9ff'],
 ['#29196f','#e2609a','#281744','#8552a3','#492b7e','#78f7e0','#ffcc66']
][style];
const sunDir=norm([style===0?-.26:.27,city?.21:.139,1]),up=[0,1,0];
// The skyline is fully lost in mist before the 270 m mesh cutoff.
const skylineFade=city?245:0;
sky(zenith,horizon,water,sunDir,solar,rain?116:154,rain?.12:city||classic?.72:.02,rain?.039:city?.065:classic?.124:style===0?.076:.094,5,reduced?0:t,skylineFade);
const step=max(0,min(dt,.1));
// A quiet break is not a tempo reading. Hold through short losses of confidence.
const rhythm=typeof a==='undefined'?null:a.rhythm;
const reliable=rhythm?.confidence>.4&&rhythm.bpm>0;
mem.slowTime=reliable&&rhythm.bpm<=72?(mem.slowTime||0)+step:0;
mem.releaseTime=!reliable||rhythm.bpm>=80?(mem.releaseTime||0)+step:0;
if(mem.slowTime>=1.6)mem.slow=true;
if(mem.releaseTime>=(reliable?1.5:7))mem.slow=false;
const convoy=mem.convoy;
const cruising=!!convoy||mem.slow;
mem.boost??=0;mem.wait??=-3;mem.charge??=0;mem.load??=0;
mem.load+=(bass-mem.load)*(1-exp(-step*(bass>mem.load?8:4)));
// A sustained chord stores pressure. Only a fresh front releases it.
const attack=hit>.49&&(mem.prevHit??0)<=.49;
mem.prevHit=hit;
if(reduced||cruising)mem.wait=-3;
mem.charge=reduced||cruising?0:min(1.36,mem.charge+step*(energy*.31+mid*.14+hit*.14));
if(energy<.09)mem.charge*=exp(-step*1.65);
if(step&&(attack||t-mem.wait>18)&&t-mem.wait>10&&mem.charge>.7&&energy>.29&&!mem.braking){
 mem.wait=t;mem.charge=0;
}
mem.spread??=0;
mem.spread+=(smooth((energy-.14)/.49)-mem.spread)*(1-exp(-step*.62));
const nitroAge=t-mem.wait;
const surge=reduced||cruising?0:smooth(nitroAge/.31)*smooth((2.45-nitroAge)/.93);
// Integrate braking as lost distance, preserving the shared musical clock.
const decel=mem.braking||0;
mem.boost+=step*(13*surge*(1-decel)-(reduced?5:14)*decel);
const fullPace=reduced?18:33+6*smooth((energy-.5)/.4);
const following=convoy&&!convoy.open;
const followPace=convoy?.request!=null?(reduced?15:25):(reduced?10:14);
const target=following?followPace:fullPace;
const pace=target+((mem.pace??fullPace)-target)*exp(-step*(target>(mem.pace??target)?2.45:1.1));
mem.routeOffset??=0;
if(mem.pace!=null&&pace!==mem.pace)mem.routeOffset+=(mem.pace-pace)*T;
mem.pace=pace;
const D=pace*T+mem.boost+mem.routeOffset, S=D+33;
// Use distance actually travelled, including the shared clock, braking and turbo.
const speed=step&&mem.station!=null?max(0,(S-mem.station)/step):mem.speed??0;
const slowing=step?((mem.speed??speed)-speed)/step:0;
mem.station=S;mem.speed=speed;
// Close pairs of wavelengths alternate sweeping S bends with long
// open straights. Sample the same continuous profile for wheels and camera.
const key=(typeof a==='undefined'?0:a.seed??0)+style*717;
const bearing=key?rand(key+23)*tau:0;
const bend=key?rand(key+63)*tau:0;
const freq=.01167+(key?.00029*(rand(key+14)-.5):0);
const trackX=z=>4.6*sin(.032*z+bend+1.6)+13*sin(.01169*z)+13*sin(.01413*z+bearing)
 +6*sin(.01751*z+.56)+6*sin(.02017*z+bend)+27*sin(.00523*z-1);
const trackY=z=>6.1*sin(freq*z-1.62)+2.52*sin(.02173*z+1.52)+.52*sin(.00411*z+bearing);
const dx=z=>4.6*.032*cos(.032*z+bend+1.6)+13*.01169*cos(.01169*z)+13*.01413*cos(.01413*z+bearing)
 +6*.01751*cos(.01751*z+.56)+6*.02017*cos(.02017*z+bend)+27*.00523*cos(.00523*z-1);
const dy=z=>6.1*freq*cos(freq*z-1.62)+2.52*.02173*cos(.02173*z+1.52)+.52*.00411*cos(.00411*z+bearing);
const curv=z=>-4.6*.032**2*sin(.032*z+bend+1.6)+-13*.01169**2*sin(.01169*z)-13*.01413**2*sin(.01413*z+bearing)
 -6*.01751**2*sin(.01751*z+.56)-6*.02017**2*sin(.02017*z+bend)-27*.00523**2*sin(.00523*z-1);
const bank=z=>-curv(z)*8;
const X0=trackX(S),Y0=trackY(S);
// The same cross section supplies all strips, paint, bolts and kerbs.
const sections=new Map();
function pt(z,x=0,y=0){
 let row=sections.get(z);
 if(!row){
  const h=dx(z);
  row={x:trackX(z)-X0,y:trackY(z)-Y0+elevation(z),h,slope:bank(z),scale:1/sqrt(1+h*h)};
  sections.set(z,row);
 }
 const r=x*row.scale;
 return [row.x+r,row.y+y+x*row.slope,z-S-row.h*r];
}
function basis(z,turn=0,pitch=0,roll=0){
 const fwd=norm([dx(z)+turn,gradeAt(z)+pitch,1]),right=norm(cross(up,fwd)),high=cross(fwd,right);
 const r=norm(add(right,mul(high,bank(z)+roll)));return [r,cross(fwd,r),fwd];
}
// The shoulder grows into a passing lane on both sides.
// Pin tapers to the ground. Never slide the guardrails sideways with the camera.
const single=z=>{
 const zone=mem.single;
 if(!zone)return 0;
 const closed=smooth((z-zone.start)/75);
 return zone.end==null?closed:closed*(1-smooth((z-zone.end)/84));
};
const extra=z=>{
 const u=((z+850)%1050+1050)%1050;
 return 3.8*smooth(u/90)*smooth((485-u)/105)*(1-single(z))-3.66*single(z);
};
const tunnelStart=n=>3*Math.ceil((630+1370*n)/3),tunnelLength=city||classic?60:156;
function tunnel(z){
 const start=tunnelStart(floor((z-630)/1370));
 return z>=start&&z<start+tunnelLength;
}
// Traffic calming only on the approach to occasional portals.
const humpAt=n=>tunnelStart(2+4*n)-48;
const nearestHump=z=>humpAt(Math.round((z-humpAt(0))/5480));
const exits=[];
for(let n=max(0,floor(S/1370)-1);n<=floor(S/1370)+1;n++){
 const low=n?1370*n-450:90;
 for(let k=0;k<10;k++){
  const start=3*Math.round((low+(n?45*((k+floor(7*rand(n+key)))%10):0))/3);
  const end=start+360;
  const hump=nearestHump(start+180);
  if(hump>start-20&&hump<end+54)continue;
  // Pick one diversion per pair. On the coast introduce it on the opening pass.
  const pair=floor(n/2),pick=pair===0&&style===0?0:floor(2*rand(key+pair*137+29));
  exits.push({start,end,id:n+1,chosen:n%2===pick});break;
 }
}
const exitAt=z=>exits.find(e=>z>=e.start&&z<e.end);
const offsetAt=(e,z)=>z-e.start;
const slipWidth=d=>3.86*smooth(d/54);
const divider=d=>14.4*smooth((d-78)/102);
const rightEdge=z=>5.87+extra(z);
function exitLane(z){
 const e=exitAt(z),base=3.83+extra(z);
 if(!e)return diversion&&z<diversion.start?base:0;
 const d=offsetAt(e,z);
 return (base+3.97*smooth((d-9)/58)+divider(d))*(1-smooth((d-180)/150));
}

// Lock the decision before positioning for the exit. A tempo change can
// postpone the next queue, but cannot move the car across a crash barrier.
const candidate=exits.find(e=>e.chosen&&S>=e.start-270&&S<=e.end+175);
if(candidate&&mem.fork?.start!==candidate.start){
 mem.fork={start:candidate.start,take:!convoy&&!mem.slow&&!(rhythm?.bpm>0&&rhythm.bpm<=72)};
}
const diversion=candidate&&mem.fork.take?candidate:null;
// The first frame is already at station 33. Allow one signal pulse before steering.
const approachStart=diversion?max(49,diversion.start-72):0;
const routeWeight=z=>diversion?smooth((z-approachStart)/(diversion.start-approachStart))*smooth((diversion.end+85-z)/85):0;
const onBranch=routeWeight(S);
// The selected flyover becomes the new road datum. Its approach is shared
// with the surface road only up to the end of the painted gore.
const rise=d=>11*smooth((d-129)/105);
const elevation=z=>diversion?rise(z-diversion.start)*(1-smooth((z-diversion.end+45)/160)):0;
const gradeAt=z=>dy(z)+.5*(elevation(z+1)-elevation(z-1));
const departing=(e,z)=>{
 const d=z-e.start,u=max(0,d-180),drift=.68*u*u/(u+63);
 return e===diversion?drift:rightEdge(min(z,e.start+180))+1.93+divider(d)-drift;
};
function sheltered(z,x=0){
 if(tunnel(z))return true;
 const e=exitAt(z);
 return !!e&&e!==diversion&&z>e.start+178&&abs(x-departing(e,z))<5.53;
}
const humps=[];
for(let n=max(0,floor((S-humpAt(0))/5480)-1);n<=floor((S+310-humpAt(0))/5480);n++){
 const z=humpAt(n);
 if(z>S-80&&z<S+300)humps.push(z);
}
const bumpHeight=(z,center)=>{
 const u=(z-center)/2.9;
 return abs(u)<1?.14*(1+cos(PI*u))*.5:0;
};
const roadLift=z=>humps.reduce((h,c)=>h+bumpHeight(z,c),0);
const nearHump=z=>humps.some(c=>abs(z-c)<12);
// Plan in road coordinates so paint, tyre marks and steering agree at any frame rate.
let encounters=[];
for(let i=max(0,floor((S-140)/222)-2);i<=floor((S+800)/222);i++){
 const at=140+222*i+32*rand(key+i*19);
 if(at<(mem.resumeAt??0))continue;
 const works=i%13===3&&!tunnel(at)&&!tunnel(at-55)&&abs(at-nearestHump(at))>120&&
  !exits.some(e=>at>=e.start-110&&at<e.end+145);
 const apex=curv(at);
 // Keep the outside lane free during the approach and split.
 const reserved=exits.some(e=>e.chosen&&at>=e.start-205&&at<=e.end+175);
 const side=reserved?1:exitAt(at)&&works?-1:abs(apex)>.003?Math.sign(apex):i%2?1:-1;
 encounters.push({at,i,side,works});
}
// Finish an ongoing manoeuvre, then queue behind the next real car.
const pack=18+22*mem.spread;
if(mem.slow&&!convoy&&!mem.single&&!diversion&&
 !encounters.some(e=>e.at>S-100&&e.at<S+(e.works?165:65))){
 const ahead=encounters.filter(e=>e.at>S);
 if(ahead.length){
  const cars=[];
  for(const e of ahead){
   const gap=.47*(e.at-S);
   if(!e.works)cars.push({gap,kind:floor(e.i*1.5)%5,paint:e.i,side:0});
   cars.push({gap:gap+pack,kind:(e.i+2)%5,paint:e.i+3,side:-e.side});
  }
  mem.single={start:S+280};
  mem.convoy={cars,start:S,initial:cars[0].gap,side:ahead[0].side,from:mem.previousLane??0};
 }
}
const queue=mem.convoy;
if(queue){
 const zone=mem.single;
 // Reserve the next passing bay beyond the visible road. The physical
 // taper never follows the camera, even if the beat estimate changes again.
 if(!mem.slow&&queue.request==null){
  queue.request=t;
  queue.askAt=S;
  const earliest=max(S+280,zone.start+100);
  zone.end=300*Math.ceil((earliest-155)/300)+155;
  queue.pullOver=zone.end-S>425&&S>zone.start+70;
  queue.side=-1;
 }
 const travel=S-queue.start;
 // The leader initially travels at half speed. Ease into a steady following gap.
 const approach=max(0,queue.initial-14);
 const remaining=approach-.65*travel;
 queue.gap=14+min(approach,.5*(remaining+sqrt(remaining*remaining+49)));
 if(queue.request!=null){
  const run=S-queue.askAt;
  if(queue.requestGap==null)queue.requestGap=queue.gap;
  // The leader answers the headlights by picking up speed, keeping a gap.
  queue.gap=queue.requestGap+(min(25,queue.requestGap+6)-queue.requestGap)*smooth(run/max(64,2*queue.requestGap));
  const ready=queue.pullOver?run>=72:S>=zone.end+84;
  if(ready&&!queue.open){
   queue.open=S;
   queue.pass=S+(queue.pullOver?56:94);
   queue.releaseGap=queue.gap;
   mem.resumeAt=max(S+590,zone.end+180);
  }
 }
 encounters=queue.open?encounters.filter(e=>e.at>=mem.resumeAt):[];
 if(queue.open){
  const d=S-queue.open;
  queue.gap=queue.releaseGap*(1-d/(queue.pass-queue.open));
  if(!queue.pullOver)encounters.push({at:queue.pass,side:-1,passing:true});
  if(d>215&&S>zone.end+95){mem.convoy=null;mem.single=null}
 }
}
const askAge=queue?.request==null?-1:t-queue.request;
const asking=askAge>=0&&askAge<2.3;
const flash=asking&&!reduced?max(0,...[.25,.94].map(c=>1-smooth(abs(askAge-c)/.24))):0;
const pull=q=>queue?.pullOver?3.66*smooth((q-queue.askAt-29)/46):0;
// Stay out for a second pass when both cars leave the same side free.
const holds=[];
for(let i=1;i<encounters.length;i++){
 const a=encounters[i-1],b=encounters[i];
 if(a.side===b.side&&b.at-a.at<260&&!a.passing&&!b.passing)
  holds.push({from:a.at,to:b.at,side:a.side});
}
const shift=(d)=>smooth((d+85)/57)*smooth((95-d)/65);
function throughLane(z){
 // Entering a queue during a held pass must not snap the car to the centre.
 if(queue&&z<queue.start+72)return queue.from*(1-smooth((z-queue.start-14)/58));
 for(const h of holds)if(z>=h.from&&z<=h.to)return h.side*3.86;
 const e=encounters.find(e=>abs(z-e.at)<95);
 return e?e.side*3.86*shift(z-e.at):0;
}
function plannedLane(z){
 const w=routeWeight(z),main=throughLane(z);
 return w?main+(exitLane(z)-main)*w:main;
}
// Fixed patches of standing water. Test the two wheel tracks independently.
const pools=[];
if(rain)for(let n=floor((S-80)/68);n<=floor((S+145)/68);n++){
 const z=58+68*n+18*rand(n+23);
 if(z<S-26||sheltered(z)||tunnel(z-13)||tunnel(z+10)||nearHump(z))continue;
 // Choose a strip of pavement independently of traffic or steering.
 const ramp=diversion&&z>=diversion.start+80&&z<diversion.end;
 const center=ramp?exitLane(z):0;
 const width=.72+.52*rand(n+98),length=2.3+1.55*rand(n+61);
 const available=ramp?1.93:rightEdge(z);
 const strip=available>=5.7?3.83*(floor(3*rand(n*7.31+14))-1):0;
 const offset=strip+(rand(n*3.71+72)-.5)*2.78;
 const limit=available-width;
 const x=center+max(-limit,min(limit,offset));
 pools.push({z,x,width,length,depth:rand(n*9.13+51)});
}
function wheelContact(p,x){
 return smooth(1-abs(x-p.x)/p.width);
}
function slide(z){
 if(reduced||speed<=28)return 0;
 for(const p of pools){
  const u=(z-p.z+1.45)/24;
  if(u<=0||u>=1||p.depth<.72)continue;
  const x=plannedLane(p.z),imbalance=wheelContact(p,x+.965)-wheelContact(p,x-.965);
  // A deep patch under one wheel gives a small pull and a gradual recovery.
  return .068*imbalance*smooth((speed-28)/12)*smooth((p.depth-.72)/.21)*sin(PI*u)**2;
 }
 return 0;
}
const lane=rain?z=>plannedLane(z)+slide(z):plannedLane;
const work=encounters.find(e=>e.works&&abs(S-e.at)<110);
const gap=work?work.at-S:120;
const trafficBrake=queue&&!queue.open?.38*smooth((S-queue.start)/12)*smooth((queue.gap-14)/18):smooth((105-gap)/40)*smooth((gap+12)/43);
const humpBrake=humps.reduce((v,c)=>max(v,smooth((S-c+76)/49)*smooth((c+16-S)/17)),0);
// The works are on the through lanes. Ease off for the two bends instead.
const bendBrake=diversion ? .53*smooth((S-diversion.start-14)/52)*smooth((diversion.end-S-8)/59) : 0;
const brake=max(trafficBrake*(1-onBranch),humpBrake,bendBrake);
mem.braking=queue&&!queue.open?.28*humpBrake:brake;
const nitro=surge*(1-brake);
const smoke=!reduced&&((!following&&speed>=36)||nitro>0);
const skid=!reduced&&speed>19&&brake>.35&&slowing>9?smooth((slowing-9)/12)*brake:0;
mem.previousLane=lane(S);
const turn=(lane(S+1)-lane(S-1))*.5;
// Only signal lane crossings, not every change in curvature on the slip road.
const signal=asking?-1:diversion&&S>=diversion.start-89&&S<diversion.start+75?1:
 diversion&&S>=diversion.start+75&&S<diversion.end?0:Math.sign(plannedLane(S+18)-plannedLane(S-1));
// Start each blink cycle with a visible pulse before crossing the line.
if(mem.signal!==signal){mem.signal=signal;mem.since=t}
const blink=signal&&(reduced||(t-mem.since)%.66<.35);
// Sample both contact patches on the same rounded profile as the paint.
function suspension(z,half=1.45){
 const d=half/Math.hypot(1,dx(z)),back=roadLift(z-d),front=roadLift(z+d);
 return {lift:(front+back)*.5,pitch:(front-back)/(2*half)};
}
const ride=suspension(S);
const asphaltRGB=[
 [.261,.218,.255],[.126,.128,.190],[.251,.283,.296],
 [.318,.224,.207],[.102,.131,.206],[.186,.121,.244]
][style];
const sense=curv(S)*105;
// A route sample records what left the contact patch. Later notes can
// create new samples, but cannot pull a streak forward with the camera.

const lateral=reduced?0:0.092*(smooth((sense+.84)/1.68)*2-1);
const raceLane=lane(S)+lateral;
const pressure=smooth((abs(sense)-.24)*1.73);
const stance=!reduced?.65*mem.load+.35*nitro:0;
const roadExtraPitch=(-.033*brake+.012*stance-.023*pressure)*smooth((S-34)/22);
const roadExtraRoll=-sense*(.035+.018*stance);
const heel=(z,side,dx=0,h=.038)=>pt(z,lane(z)+.092*(smooth((curv(z)*105+.84)/1.68)*2-1)+side*.965+dx,h);
mem.wake??=[];
if(dt>0&&!reduced&&S>mem.lastStamp){
 const next=mem.lastStamp;
 const from=max(S-4,next);
 for(let station=from;station<=S+.01;station+=.82){
  mem.lastStamp=station+.82;
  const z=station-1.43;
  const flat=!nearHump(z);
  if(!flat||(!skid&&(!smoke||(!rain&&pressure<.35&&nitro<.14))))continue;
  const corner=sat(pressure*(.62+.38*mem.load));
  mem.wake.push({z,t,style,corner,skid,smoke,wet:rain&&!sheltered(z,lane(z)),boost:nitro,grit:hi});
 }
}
if(!Number.isFinite(mem.lastStamp))mem.lastStamp=S-.001;
mem.wake=mem.wake.filter(mark=>mark.z>S-155&&mark.z<S+.1);
for(const mark of mem.wake){
 const {z,style:surface,corner,wet,boost,grit}=mark, age=t-mark.t;
 const fade=smooth((153-S+z)/35);
 if(surface===style&&mark.skid>0)for(const side of [-1,1]){
  const width=.083+.057*mark.skid, k=fade*mark.skid*.64;
  const ink=rain?mix([.091,.11,.17],[.063,.07,.113],k):mix(asphaltRGB,[.058,.049,.065],k);
  quad(heel(z,side,-width),heel(z,side,width),heel(z+.81,side,width),heel(z+.81,side,-width),ink,.71,rain?.42:.12);
 }
 if(!smoke||!mark.smoke||(wet&&tunnel(S))||age>.91||age<0||surface!==style)continue;
 const lifetime=wet?.91:.66, tail=smooth(1-age/lifetime);
 for(const side of [-1,1]){
  const r=rand(z*11+side*23), spread=age*(.67+r*.9+.92*corner);
  const drift=-age*(wet?12+r*8:9+r*8), peak=wet?.58+.41*grit:.19+.5*grit;
  const q=heel(z+drift,side,side*spread,.075+age*(peak-.33*age));
  if(wet){
   const end=add(q,[side*(.17+age*.33),.035,-.52-r*.46]);
   rod(q,end,.019*tail*(.75+grit),.004,'#84a8bf',.6+.28*grit,0,3);
   if(r>.31)glow(q,(.12+.39*age), '#7da6ca',tail*(.3+.37*corner));
  }else if((boost>.22||corner>.37)&&r>.58){
   glow(q,.16+.46*age,desert?'#d8a571':'#9a86aa',tail*(.27+.48*boost+.24*corner));
  }
 }
}

const camR=basis(S)[0];
// The sprung chase camera reads the approach without sharing the impact.
const camLift=.20*suspension(S-7).lift+.34*ride.lift+.22*suspension(S+8).lift;
const aspect=p.width/p.height;
const narrow=smooth((.86-aspect)/.41);
const shoulder=reduced?0:.42*smooth(abs(sense))*(sense<0?-1:1);
// Open the framing gradually so the driver can read both branches over a crest.
const junction=exitAt(S);
const overview=!reduced&&junction?smooth((S-junction.start)/78)*smooth((junction.end-S)/126):0;
const eyeZ=S-8.2-1.52*overview-4.85*narrow-nitro*.52,aimZ=S+11-narrow*5;
const eyeX=lane(S-6)*.88-shoulder*(1-.72*narrow);
const aimX=lane(S+4)*.81+shoulder*.32+overview*(1.9-1.45*narrow);
// Follow the branch in world space instead of looking across the median.
const behind=pt(eyeZ,eyeX+(lane(eyeZ)-eyeX)*onBranch,2.21+.46*narrow+camLift+1.58*overview);
const look=pt(aimZ,aimX+(lane(aimZ)-aimX)*onBranch,.78+camLift*.65);
camera(behind,look,norm(add(up,mul(camR,reduced?0:-bank(S)*.19))),47+nitro*2.1+narrow*4+overview*3.5);
const alt='#33263d', midnight='#131324';
// Landscape surfaces follow a separate world datum below the elevated road.
const field=[water,'#151329','#406c64','#ba6641','#111b35','#160f3c'][style];
const sea=-10-Y0;
const shore=style===0;
const interchange=z=>exits.find(e=>z>=e.start+129&&z<e.end+145);
const coastOffset=(z,r)=>{
 const e=exitAt(z);
 return 34+10*sin(z*.006)+14*r+(e?divider(offsetAt(e,z)):0);
};
if(shore){
 atmosphere([0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,reduced?0:t*.38]);
 quad([-850,sea,-120],[850,sea,-120],[850,sea,860],[-850,sea,860],field,S,-5);
}else{
 quad([-850,sea,-120],[850,sea,-120],[850,sea,860],[-850,sea,860],field,.55,.23);
}
// Fixed ridges pass behind the landmarks. Snow follows the crest, picking
// out ridges in the light, while the nearer shaded walls keep their mass.
for(let layer=0;layer<2;layer++){
 const spacing=alpine?34:42,first=floor(S/spacing)-2;
 for(let i=first;i<first+12;i++)for(const side of [-1,1]){
  if(shore&&side<0||city&&layer===0)continue;
  const z=(i+.25*rand(i+layer*72))*spacing, r=rand(i*4.614+side*93+layer*11);
  const extent=spacing*(.76+.6*r),offset=58+layer*83+r*56;
  const x=trackX(z)*.55-X0+side*(offset+11), d=z-S;
  const base=[x,sea-.08,d],h=alpine?30+52*r+layer*5:desert?12+26*r+layer*5:11+32*r;
  const a0=add(base,[-extent,0,-extent*.5]),b0=add(base,[extent*.84,0,-extent*.31]);
  const c0=add(base,[extent*.4,0,extent*.82]),e0=add(base,[-extent*.65,0,extent*.84]);
  const crest=add(base,[(r-.5)*extent*.68,h,extent*.28]);
  const stone=layer===1?farRidge:ridge;
  if(desert&&layer===0){
   const rows=[a0,b0,c0,e0], tops=rows.map(v=>add(mix(v,crest,.46),[0,h*.53,0]));
   const bands=['#a44d46','#da8357','#b65e4a','#ec9b67','#a94f46'];
   let previous=rows;
   for(let j=0;j<bands.length;j++){
    const f=(j+1)/bands.length, next=rows.map((v,k)=>mix(v,tops[k],f));
    for(let k=0;k<4;k++)quad(previous[k],previous[(k+1)%4],next[(k+1)%4],next[k],bands[j],.16+layer*.12);
    previous=next;
   }
   quad(...tops,'#e5a16d',.44);
  }else{
   // Broken ridgelines share vertices from the foothills up to the snow line.
   const count=12,phase=rand(i*73+layer)*tau;
   let previous;
   for(let j=0;j<=5;j++){
    const ring=[];
    for(let k=0;k<count;k++){
     const angle=phase+k*tau/count,noise=rand(i*101+k*7+side);
     const u=j===0?0:j===5?1:(j+.56*(rand(i*19+j+k*31)-.5))/5;
     const radius=extent*(1-u**1.48)*(.53+.44*noise);
     const q=mix(base,crest,u);
     ring.push(add(q,[cos(angle)*radius,0,sin(angle)*radius*.83]));
    }
    if(previous)for(let k=0;k<count;k++){
     const n=(k+1)%count, snow=alpine&&j>=4;
     const hue=snow?(j===5?'#d7f2f5':'#9fbccc'):stone;
     const light=.15+.12*layer+.15*rand(k+7*i)+.035*j;
     tri(previous[k],previous[n],ring[k],hue,light);
     if(j<5)tri(previous[n],ring[n],ring[k],hue,light+.04);
    }
    previous=ring;
   }
  }
 }
}
if(shore){
 for(let i=floor(S/25)-3;i<floor(S/25)+14;i++){
  const z=25*i, q=rand(i*8+23), x=coastOffset(z,q);
  const face=pt(z,x, -1.6+q*6.6),base=[face[0]-13,sea,face[2]-9];
  const far=pt(z+25,coastOffset(z+25,rand((i+1)*8+23)),-1.6+rand((i+1)*8+23)*6.6);
  const next=[far[0]-13,sea,far[2]-9];
  const ledge=add(face,[56,-1.7,9]),edge=add(far,[56,-1.7,9]);
  quad(face,ledge,edge,far,'#a76065',.26);
  // Strata have shared endpoints across adjacent cliff sections.
  const profile=(a,b,n)=>[a,...[.23,.32,.61,.76].map((u,k)=>
   add(mix(a,b,u),[-(1.1+rand(n*17+k)*2.6)*(k%2?.45:1),0,0])),b];
  const left=profile(face,base,i),right=profile(far,next,i+1);
  ['#bc7669','#774858','#a65c56','#834450','#cd8a67'].forEach((ink,k)=>
   quad(left[k],right[k],right[k+1],left[k+1],ink,.25,.14));
  const foam=[.62,.53,.57],crest=.43+.11*sin(z*.43+t*1.4);
  quad(add(base,[-.3,.08,0]),add(next,[-.3,.08,0]),add(next,[-1.9,.08,0]),add(base,[-.65,.08,0]),foam,crest);
 }
}
if(classic){
 for(let i=floor(S/15)-2;i<floor(S/15)+24;i++){
  const z=i*15-S;
  quad([-265,sea+.04,z],[265,sea+.04,z],[265,sea+.04,z+.15],[-265,sea+.04,z+.15],'#8347d3',.69);
 }
 for(let x=-270;x<=270;x+=15){
  const a0=x-X0;
  quad([a0,sea+.04,-40],[a0+.13,sea+.04,-40],[a0+.13,sea+.04,430],[a0,sea+.04,430],'#5650bd',.62);
 }
}
// Keep the city lit at rest. Attacks lift fixed bands of windows and reach
// the roof a fraction later, without changing the buildings' seeded patterns.
const cityDt=a?.pausedRedraw?0:max(0,min(a?.analysisDt??step,.1));
const cityAudio=city&&!reduced?(mem.cityAudio??={age:1,attack:0,previous:0,flood:0,gate:0}):null;
if(!cityAudio)mem.cityAudio=null;
if(cityAudio&&cityDt>0){
 const signal=a?.audioMode==='silence'?0:max(1.27*(a?.bass??bass),1.93*(a?.mid??mid),2.67*(a?.treble??hi),1.6*(a?.level??0));
 const gate=smooth((signal-.018)/.12);
 const beat=rhythm?.phaseConfidence>.4?rhythm.beatPulse??0:0;
 const cue=gate*max(hit,.84*beat);
 cityAudio.age+=cityDt;
 if(cue>.29&&cityAudio.previous<=.29&&cityAudio.age>.26){
  cityAudio.age=0;
  cityAudio.attack=.57+.43*smooth((cue-.29)/.5);
 }
 cityAudio.previous=cue;
 const gain=(rain?.74:1)*gate;
 const flood=gain*smooth((max(.68*mid+.32*bass,.54*bass+.46*hi)-.05)/.5);
 cityAudio.flood+=(flood-cityAudio.flood)*(1-exp(-cityDt*(flood>cityAudio.flood?9:5)));
 cityAudio.gate+=(gain-cityAudio.gate)*(1-exp(-cityDt*(gain>cityAudio.gate?35:12)));
}
function cityAccentAt(delay){
 if(!cityAudio)return 0;
 const age=cityAudio.age-delay;
 if(age<=-.025||age>=.29)return 0;
 return cityAudio.attack*cityAudio.gate*smooth((age+.025)/.075)*(1-smooth((age-.05)/.24));
}
// Keep complete façades, including the nearest corner, beyond the mist.
const cityEnd=Math.ceil((S+skylineFade+65)/18);
if(city)for(let i=floor(S/18)-4;i<=cityEnd;i++)for(const side of [-1,1]){
 const z=i*18, id=i*5.39+side*11, r=rand(id);
 const crossing=interchange(z);
 if(crossing&&z>crossing.start+222&&side===(crossing===diversion?1:-1))continue;
 const xx=trackX(z)-X0+side*(28+r*22+(side>0&&exitAt(z)?16:0)),d=z-S,h=16+rand(id+1.8)*(rain?45:58);
 const w=8+8*rand(id*2),depth=8+5*rand(id*3),y=sea+h/2;
 const ink=rain?['#141b36','#202038','#1f2548']:['#231838','#32203e','#222245'];
 const light=rain?['#7d83a8','#eed097','#315f96']:['#b54491','#69cbbc','#df9e76'];
 // A short stagger keeps the skyline from flashing as one surface.
 const delay=.022*((i%5+5)%5)+.032*r+(side>0?.024:0);
 const flicker=cityAccentAt(delay);
 const flood=cityAudio?.flood??0;
 box([xx,y,d],[w,h,depth],ink[floor(r*3)],.21,.24);
 box([xx-side*w*.12,sea+h+2.2,d],[w*.7,4.4,depth*.64],ink[1],.3);
 if(r>.67){
  rod([xx,sea+h+4.4,d],[xx,sea+h+9.2,d],.12,.04,ink[0],.57);
  box([xx,sea+h+9.2,d],[.26,.26,.26],rain?'#ff9eb3':'#ff6092',1.06+.86*flicker);
 }
 const x=xx-side*(w*.5+.025),face=d-depth*.5-.03;
 const cols=3+floor(3*r),yd=3.3+rand(id+8);
 const roof=cityAccentAt(delay+.11)+.24*flood;
 if(r>.35){
  const cx=xx-side*w*.12,rw=w*.35,rd=depth*.32,y=sea+h+3.86;
  const edge=cx-side*(rw+.025),front=d-rd-.03;
  const trim=.36+1.34*roof*(1-smooth((d-128)/115));
  const tint=light[r>.76?2:1];
  quad([edge,y,d-rd],[edge,y+.22,d-rd],[edge,y+.22,d+rd],[edge,y,d+rd],tint,trim);
  quad([cx-rw,y,front],[cx-rw,y+.22,front],[cx+rw,y+.22,front],[cx+rw,y,front],tint,trim);
 }
 for(let j=1;j*yd<h-2;j++){
  const yy=sea+j*yd;
  const floorBand=(j+floor(r*6))%6;
  const rowLight=(floorBand<2?.76:.21)*flood+
   (floorBand<2?.97:.52)*cityAccentAt(delay+.115*j*yd/h);
  for(let k=0;k<cols;k++){
   const rn=rand(id*20+j*5+k*2);
   if(rn<.29||(rain&&rn<.42))continue;
   const a0=(k+.17)*(depth/cols)-depth*.5,x0=(k+.17)*(w/cols)-w*.5;
   const long=(.49+r*.17)/cols,col=light[floor(3*rn)];
   quad([x,yy,d+a0],[x,yy+1,d+a0],[x,yy+1,d+a0+depth*long],[x,yy,d+a0+depth*long],col,.59+rowLight);
   quad([xx+x0,yy,face],[xx+x0,yy+1,face],[xx+x0+w*long,yy+1,face],[xx+x0+w*long,yy,face],col,.53+rowLight);
  }
 }
 if(r>.59&&!rain){
  const y=sea+h*.71,edge=d-depth*.5-.039;
  const trim=.85+.73*flicker+.31*flood;
  quad([x,y,d-depth*.49],[x,y+.18,d-depth*.49],[x,y+.18,d+depth*.49],[x,y,d+depth*.49],lamp,trim);
  quad([xx-w*.5,y,edge],[xx-w*.5,y+.18,edge],[xx+w*.5,y+.18,edge],[xx+w*.5,y,edge],lamp,trim);
 }
}
// Wildlife and aircraft follow seeded encounters on the continuous route.
{
 const world=(x,y,z)=>[x-X0,y-Y0,z-S];
 const level=(x,z)=>[x-X0,sea,z-S];
 const visible=(origin,r)=>origin[2]>-32-r&&len(sub(origin,behind))<271+r;
 const calm=reduced?.28:1;
 const local=(o,heading,pitch=0,roll=0)=>{
  const f=norm([sin(heading),pitch,cos(heading)]),right=norm(cross(up,f)),vertical=cross(f,right);
  const r=add(mul(right,cos(roll)),mul(vertical,sin(roll))),u=cross(f,r);
  return (x,y,z)=>add(o,add(mul(r,x),add(mul(u,y),mul(f,z))));
 };
 function airplane(o,heading,pitch,roll,id,banner=false){
  solarSilhouette(true);
  const P=local(o,heading,pitch,roll),ink=['#c74d4e','#428d9b','#d68a3e','#627da1'][floor(4*rand(id+17))];
  const white=city?'#c5cbde':'#f2dfc2',canopy='#3c4e67',wheel='#353044';
  // Tapered fuselage, glazed cockpit, broad wing, rudder and landing gear.
  rod(P(0,0,-3.88),P(0,0,1.18),.16,.67,white,.28,.18,5);
  rod(P(0,0,1.18),P(0,0,2.8),.67,.32,ink,.39,.14,5);
  quad(P(-.45,.42,-.81),P(.45,.42,-.81),P(.4,.72,.72),P(-.4,.72,.72),canopy,.47);
  rod(P(0,.05,2.79),P(0,.05,3.16),.27,.04,white,.55,0,4);
  for(const j of [-1,1]){
   quad(P(0,-.11,1.07),P(5.1*j,-.03,-.06),P(5.05*j,-.04,-1.26),P(0,-.12,-1.58),white,.44);
   quad(P(4.24*j,-.03,.12),P(5.1*j,-.02,-.055),P(5.05*j,-.03,-1.26),P(4.22*j,-.03,-1.31),ink,.59);
   tri(P(0,.3,-2.44),P(1.89*j,.38,-3.65),P(0,.3,-3.86),ink,.49);
   rod(P(j*.69,-.83,.32),P(j*.31,-.34,.38),.12,.065,wheel,.31,0,4);
   const angle=S*.47*calm;
   rod(P(1.06*j*cos(angle),.05+1.06*j*sin(angle),3.09),P(0,.05,3.09),.055,.09,canopy,.55,0,3);
  }
  tri(P(0,.13,-2.03),P(0,1.8,-3.42),P(0,.18,-3.87),ink,.55);
  if(banner){
   const cloth=(x,v)=>P(.35*calm*sin(S*.12+x*.43),v+.31*calm*sin(S*.08+x*.6)-x*.023,-7.7-x);
   rod(P(0,0,-3.5),cloth(0,0),.026,.026,white,.36,0,3);
   for(let i=0;i<7;i++){
    const a=i*1.76,b=a+1.76;
    quad(cloth(a,-1),cloth(b,-1),cloth(b,.88),cloth(a,.88),i===0||i===6?ink:'#ffe4aa',.56);
    if(i>0&&i<6){
     const mark=(x,v)=>add(cloth(x,v),[.018,0,0]);
     quad(mark(a+.32,-.22),mark(b-.25,-.22),mark(b-.25,.11),mark(a+.32,.11),ink,.5);
    }
   }
  }
  solarSilhouette(false);
 }
 function airfield(z,along,takeoff,id){
  const first=z-57,last=z+57;
  // A straight strip beside the whole bend, with clearance for both wing tips.
  let edge=trackX(first);
  for(let q=first+6;q<=last;q+=6)edge=min(edge,trackX(q));
  const x=edge-24.5;
  const y=-9.47;
  const surface=(u,v,h=0)=>world(x+u,y+h,z+v);
  if(visible(surface(0,0),67)){
   box(surface(0,0,-.42),[18,.81,128],shore?'#76606c':desert?'#bd7958':'#676777',.28);
   quad(surface(-5.2,-57),surface(5.2,-57),surface(5.2,57),surface(-5.2,57),'#444451',.34);
   for(const j of [-1,1]){
    quad(surface(j*4.55,-56,.017),surface(j*4.39,-56,.017),surface(j*4.39,56,.017),surface(j*4.55,56,.017),'#d9d0b4',.54);
    for(const q of [-51,-28,-5,18,41,55]){
     box(surface(j*5.65,q,.095),[.29,.19,.33],j<0?'#edb76d':'#d4d7ce',.78);
    }
    for(let k=-2;k<=2;k++){
     const u=k*1.34;
     quad(surface(u-.18,j*51,.02),surface(u+.18,j*51,.02),surface(u+.18,j*54,.02),surface(u-.18,j*54,.02),'#e9dabc',.62);
    }
   }
   for(let q=-41;q<47;q+=12)quad(surface(-.13,q,.02),surface(.13,q,.02),surface(.13,q+5,.02),surface(-.13,q+5,.02),'#eadcc8',.6);
  }

  // Continuous approach, flare and roll. Excess runway remains at both ends.
  const ground=.97;
  let q,h,pitch;
  if(takeoff){
   q=-31+along*.51;
   const climb=max(0,q-9);
   h=ground+climb*climb/(176+climb*2.5);
   pitch=.20*smooth(climb/31);
   // The aircraft taxis slowly onto the runway, keeping its wings over the apron.
   if(q<-31)q=-31-20*(1-exp((q+31)/20));
  }else{
   q=7+along*.53;
   const approach=max(0,-q-12);
   h=ground+approach*approach/(131+approach*2.9);
   pitch=-.21*smooth(approach/32)+.05*smooth((q+18)/12)*smooth((22-q)/30);
   if(q>12)q=12+36*(1-exp((12-q)/36));
  }
  const taxiSide=takeoff?-1:1;
  const apron=smooth((takeoff?-q-32:q-21)/14);
  const origin=surface(taxiSide*7.7*apron,q,h);
  if(visible(origin,7))airplane(origin,0,pitch,0,id);
 }

 const flightPeriod=990;
 for(let n=max(0,floor(S/flightPeriod)-1);n<=floor(S/flightPeriod)+1;n++){
  const id=key+71.63*n+47,anchor=n*flightPeriod+248+259*rand(id);
  const type=(n+floor(4*rand(key+163)))%4;
  const d=S-anchor,side=rand(id+6)<.5?-1:1;
  if(type>=2&&!city&&d>-470&&d<208){
   airfield(anchor+65,d,type===2,id);
  }
  if(type<2||city){
   const z=anchor+92+.20*d;
   const x=trackX(anchor+92)+side*(.66*d+51);
   const y=(city?43:24)+12*rand(id+9)+(type===1?0:6)+d*.023;
   const origin=world(x,y,z);
   if(visible(origin,type===1?24:7))airplane(origin,side*1.28,.035,side*(.05+.09*calm*sin(d*.014)),id,type===1);
  }
 }

 function bird(o,yaw,w,id){
  solarSilhouette(true);
  const P=local(o,yaw),tail=P(0,-.04*w,-.42*w),head=P(0,.06*w,.32*w);
  const wing=(reduced?.19:.18+.38*sin(S*.39+id))*w;
  const ink=shore?'#574359':city?'#9997ad':'#473c54',light=shore?'#ead2bf':ink;
  tri(P(-.125*w,0,0),head,tail,light,.55);
  tri(P(.125*w,0,0),tail,head,light,.55);
  for(const j of [-1,1]){
   const joint=P(j*.46*w,wing*.59,.04*w),end=P(j*w,wing,-.29*w),inside=P(j*.43*w,wing*.57,-.23*w);
   quad(head,joint,inside,tail,light,.48);
   tri(joint,end,inside,ink,.49);
  }
  solarSilhouette(false);
 }
 const flockPeriod=560;
 for(let n=max(0,floor(S/flockPeriod)-1);n<=floor(S/flockPeriod)+1;n++){
  const id=key+53.91*n+199,seed=rand(id),side=rand(id+2)<.5?-1:1;
  const anchor=n*flockPeriod+80+215*seed,d=S-anchor,z=anchor+76+.24*d;
  const x=trackX(anchor+76)+side*(.37*d+33);
  const o=world(x,15+15*rand(id+8)+1.8*calm*sin(d*.029),z);
  if(visible(o,12))for(let k=0;k<5+floor(seed*5);k++){
   const row=floor((k+1)/2),wing=k%2===0?1:-1;
   const lead=[row*wing*2.1+.54*sin(id+k*7),.88*sin(id+k*2.1),-row*1.4];
   bird(add(o,lead),side*.94,.83+.41*rand(id+k*5),id+k*2.1);
  }
 }

 const companionPeriod=1060;
 const companion=floor(S/companionPeriod),partnerSeed=key+997+companion*13.16;
 const trail=S-companion*companionPeriod-420-185*rand(partnerSeed);
 if(trail>-140&&trail<385){
  const come=smooth((trail+111)/115),leave=smooth((trail-56)/136),side=rand(partnerSeed+29)<.5?-1:1;
  const reach=21+1.06*min(0,trail)+max(0,trail-66)*.98;
  const z=S+reach,x=trackX(z)+side*(11+32*(1-come)+54*leave);
  const h=trackY(z)+4.8+8*(1-come)+8*leave+.29*calm*sin(trail*.087);
  const o=world(x,h,z);
  if(visible(o,4))bird(o,side*(-.43*(1-come)+.52*leave),1.24,partnerSeed+5);
 }

 function balloon(o,seed){
  solarSilhouette(true);
  const ropes=city?'#85838e':'#6e5357',basket='#80583e',s=3.55+2.33*seed;
  const panels=seed<.48?['#d95a59','#e89c63','#eed59f','#b74e5c']:['#518c9a','#84b4ad','#d6cf9a','#638496'];
  const ring=(radius,y,k)=>{
   const angle=k*PI/4;
   return add(o,[s*radius*cos(angle),s*y,s*radius*sin(angle)]);
  };
  let prev;
  for(const [radius,y] of [[.26,0],[.66,.42],[.95,.9],[1,1.41],[.68,1.81],[0,2]]){
   const row=Array.from({length:8},(_,k)=>ring(radius,y,k));
   if(prev)for(let k=0;k<8;k++){
    const j=(k+1)%8,color=panels[k%4];
    if(radius)quad(prev[k],prev[j],row[j],row[k],color,.39);
    else tri(prev[k],prev[j],row[k],color,.53);
   }
   prev=row;
  }
  const B=(x,y,z)=>add(o,[x+.25*calm*sin(S*.018),y,z]);
  for(const j of [-1,1])for(const k of [-1,1]){
   rod(add(o,[j*s*.17,0,k*s*.17]),B(j*.56,-2.15,k*.56),.048,.048,ropes,.51,0,3);
  }
  box(B(0,-2.47,0),[1.23,.63,1.11],basket,.39);
  solarSilhouette(false);
 }
 const balloonPeriod=895;
 for(let n=max(0,floor(S/balloonPeriod)-1);n<=floor(S/balloonPeriod)+1;n++){
  const id=key+87.8*n+717,r=rand(id);
  if(r<.24)continue;
  const anchor=n*balloonPeriod+186+235*rand(id+3),d=S-anchor;
  const side=shore?-1:rand(id+5)<.5?-1:1,z=anchor+.012*d;
  const o=world(trackX(anchor)+side*(35+18*r+.014*d),21+12*r+(city?30:0)+1.1*calm*sin(d*.018),z);
  if(visible(o,13))balloon(o,r);
 }

 if(shore){
  const beachPeriod=455;
  for(let i=floor((S-38)/25);i<=floor((S+300)/25);i++){
   const coast=q=>{
    const r=rand(q*8+23),z=q*25;
    return add(pt(z,coastOffset(z,r),-1.6+r*6.6),[-13,0,-9]);
   };
   const width=q=>{
    const n=Math.round((q*25-179)/beachPeriod),val=n*beachPeriod+179+37*(rand(n*13.65+key)-.5);
    return 18*smooth((69-abs(q*25-val))/48);
   };
   const w=width(i),v=width(i+1);
   if(max(w,v)<.07)continue;
   const a0=coast(i),a1=coast(i+1);
   const sand=(a,x,h)=>[a[0]-x,sea+h,a[2]];
   const A=f=>sand(a0,w*f,.16-.12*f),B=f=>sand(a1,v*f,.16-.12*f);
   quad(A(0),B(0),B(.76),A(.76),'#cba387',.42);
   quad(A(.76),B(.76),B(1),A(1),'#ac8882',.44);
   quad(A(1),B(1),sand(a1,v+.85,.025),sand(a0,w+.85,.025),'#b2a0a5',.43);
   if(min(w,v)>10){
    const shade=rand(i*93+key)>.5?'#d87a79':'#7da9aa';
    const pole=mix(A(.42),B(.39),.47);
    const top=add(pole,[0,1.78,0]);
    rod(pole,top,.043,.033,'#8d6066',.43,0,4);
    for(let k=0;k<6;k++){
     const edge=a=>add(top,[1.02*cos(a),-.31,1.02*sin(a)]);
     tri(top,edge(k*tau/6),edge((k+1)*tau/6),k%2?shade:'#fae5c7',.56);
    }
    const towel=add(pole,[2.1,.018,-.97]);
    quad(towel,add(towel,[.73,0,0]),add(towel,[.73,0,1.38]),add(towel,[0,0,1.38]),shade,.47);
   }
  }

  const sailingPeriod=352;
  for(let n=max(0,floor(S/sailingPeriod)-1);n<=floor(S/sailingPeriod)+1;n++){
   const id=key+n*61.39+917,anchor=n*sailingPeriod+45+157*rand(id);
   const d=S-anchor,heading=.67-1.27*rand(id+1);
   const z=anchor+.108*d,x=trackX(anchor)-44-22*rand(id+2)+.08*sin(heading)*d;
   const o=level(x,z);
   if(!visible(o,7))continue;
   solarSilhouette(true);
   const hull=rand(id+3)>.53?'#9e5269':'#3b6a8d';
   const P=local(o,heading,0,.06*calm*sin(d*.031+id));
   const deck=P(0,.28,2.6),stern=P(0,.47,-2.05);
   for(const j of [-1,1]){
    quad(stern,P(j*.83,.48,-1.07),P(j*.62,.35,1.55),deck,hull,.48);
    quad(P(j*.83,.48,-1.07),P(j*.62,.35,1.55),P(j*.43,.015,1.5),P(j*.59,.015,-1.2),'#634b62',.44);
    tri(P(j*.62,.35,1.55),deck,P(j*.43,.015,1.5),hull,.43);
    const foam=local(o,heading);
    tri(foam(j*.49,.035,-1.6),foam(j*.61,.035,-2.1),foam(j*1.56,.035,-5.8),'#7c879d',.52);
   }
   rod(P(0,.33,.2),P(0,5.62,.22),.051,.029,'#8c6673',.52,0,4);
   const mast=P(.04,5.62,.19),clew=P(.08,.86,-2.22),belly=P(.49,.96,-.67),tack=P(.06,.66,.16);
   tri(mast,tack,belly,'#f9e3bc',.64);
   tri(mast,belly,clew,'#e1bfa9',.53);
   tri(P(.13,4.83,.35),P(.32,.7,.51),P(.07,.57,2.11),'#e9d4c4',.60);
   tri(P(.11,1.36,-1.97),P(.46,1.52,-.68),P(.13,2.13,-1.57),hull,.59);
   solarSilhouette(false);
  }
 }
}


// Road skin, stripe cadence and kerbs share persistent station coordinates.
const base=floor(S/3);
const edgeTone=['#65506a','#493653','#627179','#a45b50','#3c4267','#593678'][style];
const trackTone=asphaltRGB.map(v=>v*.92);
const pale=['#eadcc7','#dfd7ca','#dbded8','#e9cfb2','#bed0dc','#f2c7d9'][style];
const indoor=city||classic;
const charge=reduced?0:smooth(mem.charge/.96);
const lighting=reduced?.12:.12+.22*bass+.46*nitro;
const impulse=(i,side)=>.24*sin(i*.42+side*2)+.16*sin(i*.77);
// Cluster two pylons on a crossing and leave the next stretch open.
// Keep stations aligned with the three-metre road mesh.
const gates=[];
for(let n=max(0,floor(S/620)-1);n<=floor(S/620)+1;n++){
 const first=3*Math.round((n*620+96+249*rand(key+37*n))/3);
 gates.push(first);
 if(shore||rand(key+11*n)>.64)gates.push(first+3*(21+floor(26*rand(key+n+142))));
}
const nearGate=(z,margin)=>gates.some(g=>abs(z-g)<=margin);
function decal(z,next,x1,x2,y,c,e,g=0){
 quad(pt(z,x1,y),pt(z,x2,y),pt(next,x2,y),pt(next,x1,y),c,e,g);
}
// Distances are measured from the right edge of the through lanes. The two
// half shoulders meet at the crash cushion, then become independent decks.
// Beyond the crossing, continue along a tangent. Large offsets on a curved
// centreline would otherwise fold the unused highway back across the player.
function otherPoint(e,z,x,h){
 const anchor=e.start+270,q=min(z,anchor),u=departing(e,q);
 const p=pt(q,u+x,h-elevation(q)+(e===diversion?0:rise(q-e.start)));
 if(z>q){
  const distance=z-q;
  const direction=e===diversion?1:-1;
  p[0]+=distance*direction*max(.48,direction*dx(q)+.68);
  p[2]+=distance;
 }
 return p;
}
function deck(e,z,selected,color){
 const highway=!selected&&e===diversion;
 function row(q){
  const w=selected?smooth((q-e.start-285)/75):highway?1:0;
  const edge=1.93+(rightEdge(min(q,e.start+360))-1.93)*w;
  const P=(x,y)=>selected?pt(q,exitLane(q)+x,y):otherPoint(e,q,x,y);
  return {edge,P};
 }
 const a=row(z),b=row(z+3);
 const strip=(x,y,h,k,c,em=.3,g=.12)=>quad(a.P(x(a.edge),h),a.P(y(a.edge),k),b.P(y(b.edge),k),b.P(x(b.edge),h),c,em,g);
 strip(w=>-w,w=>w,0,0,color,rain?.38:.21,rain?.73:.12);
 strip(w=>-w-3.6,w=>w+3.6,-1.24,-1.24,midnight);
 for(const side of [-1,1]){
  const edge=x=>w=>side*(w+x);
  strip(edge(0),edge(3.6),0,0,trackTone);
  strip(edge(-.23),edge(-.09),.036,.036,pale,.93);
  strip(edge(2.4),edge(2.74),.027,.027,z%6?pale:'#bd4e66',.85);
  strip(edge(3.59),edge(3.59),-1.24,.56,midnight);
  strip(edge(3.44),edge(3.61),.56,.56,alt,.61);
  if(z%6)strip(edge(3.55),edge(3.55),.39,.49,lamp,.91+lighting);
  if(z%6)for(const x of [1.88,5.68])if(a.edge>x+1){
   strip(()=>side*x,()=>side*(x+.12),.032,.032,pale,.88);
  }
 }
 if(z%27===0&&(z-e.start>318||z-e.start<181||highway)){
  const top=a.P(0,-1.2);
  box(add(top,[0,-.51,0]),[a.edge*1.75+4,1.03,1.7],ridge,.38,0,basis(z));
  box(add(top,[0,-17,0]),[2.1,33,1.56],ridge,.33);
 }
}
for(const e of exits){
 for(let z=max(e.start+129,base*3-75);z<min(e.end+400,base*3+310);z+=3)
  deck(e,z,false,asphaltRGB);
}

function drawExit(e,z,next,odd,grade){
 const d=offsetAt(e,z+1.5);
 const row=q=>{
  const r=offsetAt(e,q),w=slipWidth(r),gap=divider(r);
  return {z:q,gap,w,edge:rightEdge(q),outer:gap+w};
 };
 const a=row(z),b=row(next);
 const P=(r,x,h=0)=>pt(r.z,r.edge+x,h);
 const band=(l,r,h,c,em=.3,g=.12,h2=h)=>quad(P(a,l(a),h),P(a,r(a),h2),P(b,r(b),h2),P(b,l(b),h),c,em,g);
 const rel=(f,x)=>r=>f(r)+x;
 const main=()=>0,inner=r=>r.gap,outer=r=>r.outer;
 function shoulder(f,side){
  const at=x=>rel(f,x*side);
  band(at(0),at(2.4),0,trackTone,.27);
  band(at(2.4),at(3.6),0,edgeTone);
  band(at(2.4),at(2.74),.023,odd?'#bd4e66':pale,.82);
  band(at(3.59),at(3.59),-1.23,midnight,.35,0,.56);
  band(at(3.46),at(3.6),.56,alt,.58);
  if(odd)band(at(3.53),at(3.53),.41,lamp,.79,0,.5);
 }
 band(inner,outer,0,grade,rain?.38:.21,rain?.73:.12);
 shoulder(outer,1);
 band(rel(outer,-.23),rel(outer,-.14),.035,pale,.92);
 if(d>=78||odd&&d>=12)band(rel(main,-.23),rel(main,-.12),.038,pale,.95);
 if(d>=78)band(rel(inner,.08),rel(inner,.2),.038,pale,.95);
 if(d>78){
  band(main,inner,0,trackTone);
  // Diagonal gore stripes lean towards the carriageway that continues.
  if(d>84){
   const r0=row(z+.3),r1=row(z+.94),r2=row(z+2),r3=row(z+2.64);
   quad(P(r0,.04,.032),P(r1,.04,.032),P(r3,r3.gap-.04,.032),P(r2,r2.gap-.04,.032),pale,.9);
  }
 }
 if(z%24===0){
  box(P(a,1.5,-10.2),[1.35,20,1.59],ridge,.33);
 }
 if(offsetAt(e,z)===126){
  const axes=basis(next),tip=P(b,3.6,.54);
  box(tip,[.98,1.07,2.14],'#f9b42c',.84,.15,axes);
  for(const u of [-.3,0,.3])box(add(tip,mul(axes[1],u)),[1,.119,2.17],midnight,.53,0,axes);
  {
   const pole=P(b,3.6,2.2);
   rod(tip,pole,.061,.061,midnight);
   box(pole,[1.1,1.1,.12],'#09664d',.76,0,axes);
   const mark=(x,y)=>add(pole,add(mul(axes[0],x),add(mul(axes[1],y),mul(axes[2],-.085))));
   for(const [x,y] of [[-.31,-.31],[-.15,.3],[.3,-.15]])rod(mark(x,y),mark(.3,.3),.055,.055,pale,1,0,4);
  }
 }
}
// Road paint follows both the bend and the camber under the wheels.
function pavementArrow(z,x,dir){
 const P=(u,v)=>pt(z+v,x(z+v)+u,.053);
 quad(P(-.135,-3),P(.135,-3),P(.135,.45),P(-.135,.45),pale,.94);
 if(!dir)tri(P(-.65,.35),P(.65,.35),P(0,3.1),pale,.96);
 else{
  quad(P(-.135*dir,.34),P(.135*dir,-.23),P(.84*dir,1.36),P(.58*dir,1.94),pale,.96);
  tri(P(.21*dir,2.25),P(1.16*dir,.44),P(1.14*dir,3.19),pale,.96);
 }
}
// Stroke lettering keeps the signs editable without loading fonts or textures.
const signLetters={
 S:'4010010232433404',A:'040110304144/0242',I:'0040/2024/0444',
 D:'04003041433404',0:'0040440400',1:'012024/0444',2:'004042020444',3:'00404404/0242',
 4:'000242/4044',5:'400002424404',6:'400004444202',7:'004014',8:'0040440400/0242',9:'044440000242'
};
function exitBoard(e,z){
 if(z<S-16||z>S+278)return;
 const axes=basis(z),edge=rightEdge(z),w=slipWidth(offsetAt(e,z));
 const anchor=pt(z,edge+w+3.05),center=pt(z,edge+w-1.2,6.45);
 const P=(x,y,d=0)=>add(center,add(mul(axes[0],x),add(mul(axes[1],y),mul(axes[2],d))));
 const steel='#647385',white='#eff9e4';
 rod(anchor,P(4.25,.21),.138,.115,steel,.43,.32,6);
 rod(P(4.25,.12),P(-3.28,.12),.12,.12,steel,.52,.2,6);
 rod(P(4.25,-1.89),P(2.7,-.1),.08,.08,steel,.38,.2,5);
 const plate=(x,y,w,h,d,c)=>box(P(x,y,d),[w,h,.06],c,.87,.08,axes);
 plate(0,0,7.06,2.08,-.16,midnight);
 plate(0,0,6.98,2,-.21,white);
 plate(0,0,6.85,1.87,-.26,'#08654e');
 const stroke=(a,b,c,d,r=.05)=>rod(P(a,b,-.325),P(c,d,-.325),r,r,white,1.06,0,4);
 const text='SAIDA '+String(e.id%100).padStart(2,'0');
 for(let j=0;j<text.length;j++){
  if(text[j]===' ')continue;
  const x=-3.04+.65*j;
  if(text[j]==='I')stroke(x+.19,.56,x+.35,.77,.043);
  for(const path of signLetters[text[j]].split('/')){
   for(let i=2;i<path.length;i+=2){
    const y=k=>k==='-'?.75:.41-.204*Number(k);
    stroke(x+.12*path[i-2],y(path[i-1]),x+.12*path[i],y(path[i+1]));
   }
  }
 }
 for(const [x,y] of [[2.43,-.45],[2.43,.47],[3.13,-.27]])stroke(x,y,3.13,.47,.076);
}
for(const e of exits){
 exitBoard(e,e.start-24);exitBoard(e,e.start+60);
 for(const q of [e.start-9,e.start+33,e.start+68]){
  if(q<S-14||q>S+275)continue;
  if(q<e.start+55)pavementArrow(q,z=>rightEdge(z)-2.04,1);
  else pavementArrow(q,exitLane,0);
  if(single(q)<.5&&!encounters.some(event=>event.works&&event.at-q> -21&&event.at-q<95))pavementArrow(q,()=>0,0);
 }
}

for(let i=base-4;i<base+103;i++){
 const z=i*3, next=z+3,odd=i&1,near=z-S<84;
 // Leave a paved shoulder between the solid white line and the rail.
 const verge=(q,x,y=0)=>pt(q,x+Math.sign(x)*(extra(q)+(abs(x)>=6?2.25:0)),y);
 const under=tunnel(z);
 function strip(x1,x2,y,c,e=0,g=0,y2=y){quad(verge(z,x1,y),verge(z,x2,y2),verge(next,x2,y2),verge(next,x1,y),c,e,g)}
 const wear=.88+.18*rand(i*3+.42);
 const grade=asphaltRGB.map(v=>v*wear*(under?.68:1));
 const fork=exitAt(z);
 if(fork&&fork===diversion&&z>=fork.start+129){
  deck(fork,z,true,grade);
  continue;
 }
 strip(-5.87,5.87,0,grade,rain&&!under?.38:.21,rain&&!under?.73:.12);
 if(near){
  for(let k=0;k<9;k++){
   const r=rand(i*32+k*13.2),x=(12.5*rand(i*17+k*7.14)-6.25)*(1-.63*single(z));
   const a0=z+.18+r*1.61,b0=a0+(rain?.55:.28)+r*.77;
   decal(a0,b0,x,x+.035+r*.075,.014,(k%3===0?grade:trackTone),.63,rain?.43:.09);
  }
 }
 for(const side of [-1,1]){
  if(odd&&extra(z)>.55)decal(z,z+1.92,5.64*side,5.75*side,.036,pale,.89);
  if(odd&&single(z)<.99)decal(z,z+1.92,1.82*side,(1.94-.12*single(z))*side,.036,pale,.93);
  const branch=side>0&&fork&&z<fork.start+129?fork:null;
  if(branch){drawExit(branch,z,next,odd,grade);continue}
  strip(5.87*side,6.4*side,0,trackTone,.25);
  strip(6.4*side,10.75*side,-.01,edgeTone,.24);
  strip(6.02*side,6.36*side,.023,odd?(desert?'#b25146':'#bd4e66'):pale,.82);
  strip(5.64*side,5.73*side,.035,pale,.92);

  strip(10.75*side,10.75*side,-.02,midnight,.39,0,-1.23);
  if(i%8===0)box(verge(z,side*8.29,-10.2),[1.35,20,1.59],ridge,.33);
  const rail=side>0?(rain?'#aa638b':'#ec7792'):lamp;
  strip(7.24*side,7.24*side,0,midnight,.41,0,.55);
  strip(7.17*side,7.35*side,.55,alt,.58);
  if(indoor||i%5<2)strip(7.21*side,7.21*side,.42,rail,.74+lighting,.13,.49);
  if(rain&&near&&!under){
   const u=rand(i*.39+side*23), w=.13+.29*u, x=(impulse(i,side)+4.88)*side;
   const hue=side>0?[.25,.16,.25]:[.19,.27,.36];
   const c=mix(grade,hue,u*u*.69*smooth((84-z+S)/35));
   quad(verge(z+.1,x-w,.028),verge(z+.25,x+w,.028),verge(z+2.48,x+w*.52,.028),verge(z+2.62,x-w*.32,.028),c,.51,.48);
  }
  if(under){
   const wall=city?'#292643':'#514353';
   const arch=(q,k)=>pt(q,side*[1,1,.92,.71,0][k]*(9.85+extra(q)),[0,4.1,5.6,6.46,6.82][k]);
   for(let k=0;k<4;k++){
    quad(arch(z,k),arch(next,k),arch(next,k+1),arch(z,k+1),i%6?wall:midnight,.17,.15);
   }
   strip(side*7.55,side*7.55,1.4,lamp,.92,0,1.52);
   if(i%3===0)box(pt(z,side*.71*(9.85+extra(z)),6.31),[.37,.115,2.1],pale,1.32,0,basis(z));
   for(const q of [z,next])if(!tunnel(q===z?z-3:next)){
    for(let k=0;k<4;k++)rod(arch(q,k),arch(q,k+1),.36,.36,edgeTone,.44,.2,6);
   }
  }
  if(i%4===0){
   const b=verge(z,side*7.29),h=.75+.17*rand(i*5+side);
   box(add(b,[0,h*.5,0]),[.17,h,.18],midnight,.32);
   box(add(b,[0,h,0]),[.21,.15,.26],rail,.99+lighting*.65);
   if(near)glow(add(b,[0,h+.04,0]),.45,rail,(.2+lighting)*smooth((84-z+S)/25));
  }
  if(!under&&!tunnel(z-18)&&!tunnel(z+18)&&!interchange(z)&&i%8===0&&(!shore||!nearGate(z,26)&&rand(key+floor(i/27)+side*.61)>.24)){
   const r=rand(i+side*73),root=verge(z,side*(9+(shore?.65:0)+r*2),-1),size=7+r*7;
   solarSilhouette(!city);
   if(city){
    const tip=add(root,[-side*.65,10,0]),head=add(tip,[-side*3.2,.4,0]);
    rod(root,tip,.14,.07,midnight);rod(tip,head,.12,.09,midnight);
    const pulse=cityAccentAt(.035*((i/8%5+5)%5));
    box(head,[2.4,.18,.69],lamp,1.12+pulse);glow(add(head,[0,-.2,0]),2.6+pulse,lamp,.68+.61*pulse);
   }else if(alpine){
    rod(root,add(root,[0,size*.81,0]),.22,.09,'#473e42',.24);
    for(let l=0;l<5;l++){
     const start=add(root,[0,size*(.11+l*.148),0]),tip=add(root,[.22*r,size*(.43+l*.145),.12]);
     const radius=size*(.195-l*.028);
     rod(start,tip,radius,.025,l===0?'#213a42':'#345854',.16,0,7);
     if(l>0)rod(mix(start,tip,.32),add(tip,[0,.045,0]),radius*.69,.026,l>2?'#cce6e9':'#9fbec1',.23,0,7);
    }
   }else if(desert){
    if(rand(i*.7+side)>.46){
     const top=add(root,[.15,1.92+.18*size,0]);
     rod(root,top,.19,.16,'#386758',.19);ball(top,[.167,.19,.17],'#386758',.19,0,5);
     for(const branch of [-1,1]){
      const a0=mix(root,top,branch>0?.51:.66),b0=add(a0,[.56*branch,.15,.14]);
      rod(a0,b0,.11,.10,'#3f685a',.2);rod(b0,add(b0,[0,.77+.4*r,0]),.105,.075,'#3f685a',.21);
     }
    }else{
     const top=add(root,[r-.55,.35+1.2*r,0]);
     rod(root,top,.72+1.5*r,.3+r,'#a65e50',.3,0,5);
    }
   }else{
    const apex=add(root,[side*(r*3-1.5),size,0]);
    rod(root,apex,.31,.145,'#361836',.43);
    const layers=9+floor(3*r),segments=6;
    for(let k=0;k<layers;k++){
     const u=k*2.4+r*6,dir=[sin(u),0,cos(u)],w=[cos(u),0,-sin(u)];
     const extent=3.4+rand(k+i)*1.5,arch=1.4+sin(k*6.81+r)*.57,endHeight=-1.06+1.43*cos(k*2.33+r);
     const leaf=k%3===0?'#231236':k%3===1?'#30163c':'#482348';
     let a=apex,b=apex;
     for(let j=1;j<=segments;j++){
      const f=j/segments,midpoint=add(add(apex,mul(dir,extent*f)),[0,4*arch*f*(1-f)+endHeight*f,0]);
      const width=.56*sqrt(sin(PI*f)),drop=[0,-width*.55,0];
      const c=add(midpoint,mul(w,width)),d=add(add(midpoint,mul(w,-width)),drop);
      quad(a,b,d,c,leaf,.5);
      if(j>1&&j<segments){
       for(const sign of [-1,1]){
        const shoot=add(add(add(midpoint,mul(w,sign*(width+.19))),mul(dir,.28)),[0,-(.52+.26*sin(j*45+k))*(.5+width),0]);
        tri(sign===1?a:b,sign===1?c:d,shoot,leaf,.65);
       }
      }
      a=c;b=d;
     }
    }
   }
   solarSilhouette(false);
  }
 }
 // Reflector clusters indicate the outside of a curve before the car turns.
 const tip=curv(z+11);
 if((tip>0||!exitAt(z))&&i%5===0&&abs(tip)>.0057&&!nearHump(z)){
  const s=tip>0?-1:1, next=z+1.6;
  decal(z,next,s*(8.86+extra(z)),s*(9.24+extra(z)),.027,classic?'#f5b175':'#e1af76',.81);
  if(i%10===0){
   const a0=verge(z,s*8.1,1.43), ax=basis(z), c=rain?'#c6d8db':'#ffcc82';
   rod(verge(z,s*8.1),a0,.065,.043,midnight);
   box(a0,[1.15,.61,.11],midnight,.56,0,ax);
   const sign=(u,v)=>add(add(a0,mul(ax[0],u*s)),add([0,v,0],mul(ax[2],-.066)));
   rod(sign(.4,.15),sign(.05,0),.052,.052,c,.93,0,4);
   rod(sign(.05,0),sign(.4,-.15),.052,.052,c,.93,0,4);
  }
 }
 if(!exits.some(e=>z>=e.start-54&&z<=e.end+22)&&!under&&!tunnel(z-22)&&!tunnel(z+22)&&nearGate(z,0)&&!nearHump(z)){
  const axes=basis(z),c=rain?'#bbcada':lamp;
  const stone=city||classic?midnight:shore?'#63525f':desert?'#8f594b':'#55757e';
  const crossbar=desert?8.05:7.32;
  // A tall paired portal marks the next section, visible across the bend.
  for(const j of [-1,1]){
   const height=crossbar+(shore?5.36:0);
   const foot=verge(z,j*7.72,0),top=verge(z,j*7.32,height);
   if(shore){
    rod(foot,top,.57,.33,stone,.29,.33,4);
    for(let k=1;k<=4;k++)rod(top,verge(z+j*5*k,j*8.22,.57),.042,.032,'#c8afbb',.61,.42,4);
    glow(top,.36,'#ffe0c7',.52);
   }else{
    box(verge(z,j*7.72,height*.5),[desert?1.57:.76,height,1.72],stone,.34,.27,axes);
    box(verge(z-.87,j*7.72,height*.45),[.24,height*.74,.045],c,.64,.29,axes);
    rod(verge(z,j*7.6,crossbar-1.7),verge(z,j*6.1,crossbar),.17,.17,stone,.3,.4);
   }
  }
  box(verge(z,0,crossbar),[20.96+2*extra(z),desert?1.21:.73,1.45],stone,.4,.21,axes);
  box(verge(z-.75,0,crossbar+.15),[8.3,.079,.052],c,.93,.23,axes);
  for(let j=-5;j<=5;j++){
   const lit=reduced?.34:.34+.43*smooth(charge*1.65-abs(j)*.14)+nitro*.38;
   box(pt(z-.76,j*.59,crossbar-.06),[.48,.09,.045],j<0?c:solar,lit,.14,axes);
  }
 }
}
// Cut the same opening as the lining through the landscape or the viaduct abutment.
{
 const mountain=shore||alpine||desert;
 const masonry=alpine?['#576572','#728493','#8fa1a8']:desert?['#8c4b45','#b47258','#d6956b']:shore?
  ['#654452','#966465','#bd8779']:rain?['#35425c','#677d92','#92a3b1']:['#39334e','#625578','#8c7d9d'];
 const rock=alpine?['#465b6b','#607582','#748d97','#a8c2cd']:desert?
  ['#9e5948','#b7664d','#d48760','#e9a478']:['#79505e','#9c6266','#a96e6a','#c8917b'];
 const sides=[-1,1];
 const archX=[1,1,.92,.71,0],archY=[0,4.1,5.6,6.46,6.82];
 const rimX=[1,1,.92,.66,0],rimY=[0,4.54,6.06,7.06,7.76];
 const rimPoint=(z,side,k)=>pt(z,side*(rimX[k]*(9.85+extra(z))+(k<4?.82:0)),rimY[k]);
 function keystone(z,side,k){
  const inner=i=>pt(z,side*archX[i]*(9.85+extra(z)),archY[i]);
  return [inner(k),inner(k+1),rimPoint(z,side,k+1),rimPoint(z,side,k)];
 }
 for(let n=floor((S-630)/1370)-1;n<=floor((S+425-630)/1370);n++){
  const start=tunnelStart(n),end=start+tunnelLength;
  if(end<S-100||start>S+362)continue;
  if(mountain){
   const rows=13;
   const shape=(z,side)=>{
    const u=(z-start)/(end-start),interior=sin(PI*u);
    const j=Math.round(rows*u), r=rand(key+89*n+17*j+side);
    const width=shore?(side>0?43:27):desert?40:43;
    const spread=width+interior*(10+8*r)+extra(z);
    const peak=alpine?17:desert?13:14;
    const crown=peak+interior*(alpine?28:desert?15:16)+2.2*rand(key+89*n+17*j);
    const crest=pt(z,interior*(6*rand(key+n*19+j*7)-3),crown);
    const ground=pt(z,side*spread);ground[1]=sea-.08;
    const outslope=pt(z,side*(spread*.76),1.6+interior*(2+4*r));
    const shoulder=pt(z,side*(spread*.53),crown*(desert?.60:.53));
    const ridgeTop=pt(z,side*(spread*(.26+.10*r)),crown*(desert?.91:.79));
    return [ground,outslope,shoulder,ridgeTop,crest];
   };
   for(const side of sides){
    let prev=shape(start,side);
    for(let j=1;j<=rows;j++){
     const z=start+tunnelLength*j/rows,next=shape(z,side);
     for(let k=0;k<4;k++){
      const snowy=alpine&&k===3&&j>2&&j<rows-1;
      const hue=snowy?(j%3?'#bfd5de':'#9ebbc7'):rock[k];
      const light=.23+.18*rand(key+n*147+j*11+k*23+side);
      tri(prev[k],next[k],prev[k+1],hue,light,.12);
      tri(next[k],next[k+1],prev[k+1],hue,light+.045,.11);
     }
     prev=next;
    }
    for(const [z,out] of [[start,-1],[end,1]]){
     const surface=shape(z,side);
     for(let k=0;k<4;k++){
      quad(surface[k],surface[k+1],rimPoint(z,side,k+1),rimPoint(z,side,k),
       rock[k],.28+.09*rand(key+n*19+k*27+side));
      quad(...keystone(z,side,k),masonry[(k+Math.abs(side+n))%3],.37,.23);
     }
     // The cut runs along the shoulder and opens out into the foothill.
     const wing=q=>{
      const x=13.5+extra(q), f=abs(q-z)/18;
      const foot=pt(q,side*(x+9*f));foot[1]=sea-.08;
      const face=pt(q,side*(x+9*f),2.5*(1-f)**2);
      const top=pt(q,side*(x+8+13*f),5.2*(1-f)**2);
      const ground=pt(q,side*(x+22+8*f));ground[1]=sea-.08;
      return [foot,face,top,ground];
     };
     const adjacentExit=side>0&&exits.some(e=>e.start<=max(z,z+18*out)&&e.end>=min(z,z+18*out));
     if(!adjacentExit){
      let a=wing(z);
      for(const d of [6,12,18]){
       const b=wing(z+d*out);
       for(let k=0;k<3;k++)quad(a[k],b[k],b[k+1],a[k+1],rock[k],.28+.055*k,.13);
       a=b;
      }
     }
    }
   }
  }else{
   const concrete=masonry[0],trim=masonry[1],edge=masonry[2];
   const gallery=(z,side,y,bias=0)=>pt(z,side*(13+extra(z)+bias),y);
   for(let z=start;z<end;z+=6){
    const q=min(z+6,end);
    quad(gallery(z,-1,8.6),gallery(z,1,8.6),gallery(q,1,8.6),gallery(q,-1,8.6),trim,.35,.34);
    for(const side of sides){
     quad(gallery(z,side,.06),gallery(q,side,.06),gallery(q,side,8.6),gallery(z,side,8.6),concrete,.33,.28);
     quad(gallery(z,side,7.84,.045),gallery(q,side,7.84,.045),
      gallery(q,side,8.06,.045),gallery(z,side,8.06,.045),edge,.52,.24);
    }
   }
   for(const z of [start,end])for(const side of sides){
    const outer=[gallery(z,side,0),gallery(z,side,8.6),pt(z,side*(9+extra(z)),8.6),
     pt(z,side*(5+extra(z)*.5),8.6),pt(z,0,8.6)];
    for(let k=0;k<4;k++){
     quad(outer[k],outer[k+1],rimPoint(z,side,k+1),rimPoint(z,side,k),trim,.38,.28);
     quad(...keystone(z,side,k),edge,.45,.3);
    }
   }
   // Transverse streets carry traffic over the gallery and land among the city blocks.
   for(const [z,skew] of [[start+8,-.24],[end-8,.31]]){
    const o=pt(z,0,10.1),r=norm([1,0,-dx(z)]),f=cross(r,up);
    const deck=(x,d,h)=>add(o,add(mul(r,x),add(mul(f,d+skew*x),[0,h,0])));
    const left=-94,right=94,half=5.15;
    quad(deck(left,-half,0),deck(right,-half,0),deck(right,half,0),deck(left,half,0),'#27283a',.34,.45);
    for(const side of sides){
     const d=side*half,face=h=>deck(left,d,h),far=h=>deck(right,d,h);
     quad(face(-1.17),far(-1.17),far(.21),face(.21),concrete,.35,.32);
     quad(face(.21),far(.21),far(.94),face(.94),trim,.44,.29);
     quad(face(.87),far(.87),far(.94),face(.94),edge,.58,.25);
    }
    quad(deck(left,-half,-1.17),deck(right,-half,-1.17),deck(right,half,-1.17),deck(left,half,-1.17),concrete,.29,.3);
    for(let x=left+3;x<right-2;x+=6)
     quad(deck(x,-.07,.025),deck(x+2.4,-.07,.025),deck(x+2.4,.07,.025),deck(x,.07,.025),'#d2bd94',.59,.18);
    for(const side of sides)for(const x of [18+extra(z),39,63,89]){
     const top=deck(side*x,0,-1.15),foot=[top[0],sea-.12,top[2]];
     const head=deck(side*x,0,-1.74);
     box(mix(foot,head,.5),[1.62,head[1]-foot[1],2.16],concrete,.37,.26);
     box(mix(head,top,.5),[2.91,top[1]-head[1],4.56],trim,.43,.35);
    }
   }
  }
 }
}

// Warning diamonds live outside the shoulder, including in single file.
function warning(z,side,type){
 if(side>0&&exitAt(z)){if(type==='bump')return;side=-1}
 if(z<S-18||z>S+275)return;
 const x=side*(8.98+extra(z)),axes=basis(z),o=pt(z,x,2.3);
 const P=(u,h,d=0)=>add(o,add(mul(axes[0],u),add(mul(axes[1],h),mul(axes[2],d))));
 rod(pt(z,x),o,.074,.055,midnight,.46);
 for(const [size,col,d] of [[.99,midnight,0],[.91,'#ffbf28',-.025]])
  quad(P(-size,0,d),P(0,size,d),P(size,0,d),P(0,-size,d),col,.95);
 const line=(a,b,c,d)=>rod(P(a,b,-.06),P(c,d,-.06),.051,.051,midnight,.58,0,5);
 if(type==='bump'){
  line(-.48,-.11,.48,-.11);
  for(let k=-4;k<4;k++){
   const y=i=>.32*cos(i*PI/8)-.1;
   line(k*.093,y(k),(k+1)*.093,y(k+1));
  }
 }else for(const j of [-1,1]){
  const u=type==='open'?.15:.34,v=.49-u;
  line(j*u,-.42,j*u,-.17);line(j*u,-.17,j*v,.17);line(j*v,.17,j*v,.42);
 }
}
if(mem.single){
 warning(mem.single.start-42,1,'close');
 if(mem.single.end!=null)warning(mem.single.end-38,1,'open');
}
for(const center of humps){
 for(const side of [-1,1])for(const offset of [68,12])warning(center-offset,side,'bump');
 const at=(q,u)=>pt(q,u*(5.59+extra(q)),.018+bumpHeight(q,center));
 for(let k=0;k<16;k++){
  const q=center-2.9+k*5.8/16,next=q+5.8/16;
  for(let j=0;j<16;j++){
   const u=j/8-1,v=u+.125;
   quad(at(q,u),at(q,v),at(next,v),at(next,u),j%2?'#ffbe32':'#292435',.79,.16);
  }
 }
}
// Headlight pools on the pavement and a brief reflection on the lead car.
if(flash>0)for(const side of [-1,1]){
 for(let j=0;j<6;j++){
  const q=S+4+j*1.8;
  glow(pt(q,side*(.78+.09*j),.13+roadLift(q)),1.45+j*.27,'#e4f5ff',flash*(.41-.043*j));
 }
}
// Shared bodywork with fixed silhouettes and road-space contact shadows.
const commuterProfiles=[
 // End stations: depth, half-width and shoulder height. Cabin stations: floor, roof and height.
 {body:[[-2.01,.82,.80],[-1.75,.91,.91],[.92,.91,.87],[1.80,.87,.79],[1.96,.77,.72]],
  cabin:[-1.84,-1.59,.35,1.16,1.66],axles:[-1.31,1.27],tire:.32},
 {body:[[-2.23,.90,.90],[-2.04,.99,1.00],[1.53,.97,.97],[2.03,.93,.89],[2.23,.84,.77]],
  cabin:[-2.08,-1.87,1.16,1.94,1.94],axles:[-1.39,1.40],tire:.34},
 {body:[[-1.74,.70,.62],[-1.48,.82,.77],[.84,.85,.76],[1.55,.78,.67],[1.76,.68,.58]],
  cabin:[-1.47,-.74,.27,1.14,1.43],axles:[-1.10,1.07],tire:.30},
 {body:[[-2.30,.89,.82],[-2.11,.98,.94],[-.65,.98,.947],[1.18,.97,.95],[2.10,.94,.88],[2.29,.82,.79]],
  cabin:[-.65,-.49,.69,1.34,1.69],axles:[-1.54,1.44],tire:.36},
 {body:[[-2.24,.81,.74],[-2.02,.89,.85],[1.02,.91,.83],[1.99,.87,.75],[2.18,.76,.66]],
  cabin:[-2.05,-1.72,.42,1.35,1.56],axles:[-1.45,1.40],tire:.32}
];
function commuter(z,x,paint,kind,turn=0,indicator=0,leader=false,onLower=false){
 // Traffic already on the lower road keeps its course below the flyover.
 const lower=diversion&&z>=diversion.start+129&&onLower;
 if(lower&&z>diversion.end+225)return;
 const ground=(q,u,h)=>lower?otherPoint(diversion,q,u,h):pt(q,u,h);
 const {body,cabin,axles,tire}=commuterProfiles[kind];
 const [back,endWidth,tail]=body[0], [front,noseWidth,nose]=body[body.length-1];
 const contact=suspension(z,(axles[1]-axles[0])*.5);
 const halfWidth=body[1][1],axes=basis(z,turn+(lower?(departing(diversion,z+1)-departing(diversion,z-1))*.5:0),contact.pitch+(lower?dy(z)-gradeAt(z):0)),[R,U,F]=axes,origin=ground(z,x,.012+contact.lift);
 const P=(u,v,w)=>[
  origin[0]+R[0]*u+U[0]*v+F[0]*w,
  origin[1]+R[1]*u+U[1]*v+F[1]*w,
  origin[2]+R[2]*u+U[2]*v+F[2]*w
 ];
 const rubber='#151725',trim='#202132',silver='#a6aebd',ivory='#e7dbc2';
 const glass=rain?'#30455e':alpine?'#35556d':'#28334b';
 const glaze=rain?'#4d627d':alpine?'#7c9baa':'#63617a';
 const upper=kind===1?ivory:paint, spec=rain?.82:.62;
 const block=(u,v,w,b,h,l,c,e=.24,g=.38)=>box(P(u,v,w),[b,h,l],c,e,g,axes);
 const face=(depth,x1,x2,y1,y2,c,e=.35,g=.32)=>
  quad(P(x1,y1,depth),P(x2,y1,depth),P(x2,y2,depth),P(x1,y2,depth),c,e,g);
 const deck=(near,far,w1,w2,y1,y2,c,e=.34,g=spec)=>
  quad(P(-w1,y1,near),P(w1,y1,near),P(w2,y2,far),P(-w2,y2,far),c,e,g);
 // Match the asphalt's material and keep the shadow attached on a crest.
 const outer=asphaltRGB.map(c=>c*.72),core=asphaltRGB.map(c=>c*.50);
 const shadeRows=[[back-.22,.62],[back+.4,halfWidth+.12],[front-.45,halfWidth+.12],[front+.22,.61]]
  .map(([q,w])=>{
   const dx=turn*q*.72;
   return [-1,-.70,.70,1].map(f=>ground(z+q,x+dx+w*f,.032+roadLift(z+q)));
  });
 for(let i=1;i<shadeRows.length;i++)for(let k=0;k<3;k++){
  const a=shadeRows[i-1],b=shadeRows[i];
  quad(a[k],a[k+1],b[k+1],b[k],k===1&&i===2?core:outer,rain?.38:.21,rain?.62:.12);
 }
 const wheelY=tire-.012,skirt=.52, paintSeam=.72;
 const wheelEdge=halfWidth+.038;
 if(rain&&!lower)splash(z,x,turn,wheelEdge-.11,axles,leader?min(speed,followPace):speed*.53);
 let previous,previousDepth,previousHeight;
 for(const [depth,w,shoulder] of body){
  const strip=[];
  for(const side of [-1,1]){
   const minHeight=min(skirt,shoulder-.075);
   strip.push([
    P(side*w*.99,minHeight,depth),P(side*w,min(shoulder-.035,paintSeam),depth),
    P(side*w*.93,shoulder,depth)
   ]);
  }
  if(previous){
   for(let i=0;i<2;i++){
    const a=previous[i],b=strip[i];
    quad(a[0],a[1],b[1],b[0],paint,.24,spec);
    quad(a[1],a[2],b[2],b[1],upper,.32,spec);
   }
   if(kind===3&&depth<=-.65){
    for(let i=0;i<2;i++){
     const side=2*i-1;
     const a=P(side*.74,previousHeight,previousDepth),b=P(side*.74,shoulder,depth);
     quad(previous[i][2],strip[i][2],b,a,paint,.40,spec);
     quad(a,b,P(side*.74,.70,depth),P(side*.74,.70,previousDepth),trim,.27,.26);
    }
    deck(previousDepth,depth,.74,.74,.70,.70,trim,.21,.25);
   }else{
    quad(previous[0][2],previous[1][2],strip[1][2],strip[0][2],paint,.38,spec);
   }
  }
  previous=strip;previousDepth=depth;previousHeight=shoulder;
 }
 for(const side of [-1,1]){
  const rocker=(from,to,w1,w2,low)=>quad(
   P(side*w1,low,from),P(side*w2,low,to),
   P(side*w2,.534,to),P(side*w1,.534,from),paint,.19,.43
  );
  const [rearAxle,frontAxle]=axles,arch=tire+.045;
  rocker(back,rearAxle-arch,endWidth*.98,halfWidth*.97,.34);
  rocker(rearAxle+arch,frontAxle-arch,halfWidth*.985,halfWidth*.985,.26);
  rocker(frontAxle+arch,front,noseWidth*1.07,noseWidth*.98,.34);
  for(const axle of axles){
   const outside=P(side*wheelEdge,wheelY,axle);
   rod(P(side*(halfWidth-.20),wheelY,axle),outside,tire,tire,rubber,.18,.13,10);
   // A two-band wheel face supplies tire and hub shading without spokes.
   const center=P(side*(wheelEdge+.006),wheelY,axle);
   for(let i=0;i<10;i++){
    const a=i*tau/10,b=(i+1)*tau/10;
    const edge=(angle,k)=>P(side*(wheelEdge+.003),wheelY+tire*k*cos(angle),axle+tire*k*sin(angle));
    quad(edge(a,1),edge(b,1),edge(b,.59),edge(a,.59),rubber,.24,.12);
    tri(edge(a,.59),edge(b,.59),center,i%2?silver:'#7a8598',.36,.55);
   }
  }
 }
 const [rear,roofRear,roofFront,windshield,top]=cabin;
 const cabinBase=kind===3?.946:kind===1?.987:kind===2?.764:kind===4?.838:.882;
 const sill=halfWidth*(kind===1?.91:.87),roof=sill*(kind===2?.76:kind===1?.94:.88);
 const cabinSide=(side,u,v,offset=0)=>{
  const depth=mixNumber(rear,windshield,u)+v*(mixNumber(roofRear,roofFront,u)-mixNumber(rear,windshield,u));
  return P(side*(mixNumber(sill,roof,v)+offset),mixNumber(cabinBase,top,v),depth);
 };
 function mixNumber(a,b,k){return a+(b-a)*k}
 deck(roofRear,roofFront,roof,roof,top,top,upper,.42);
 deck(rear,roofRear,sill,roof,cabinBase,top,glass,.27,.70);
 deck(roofFront,windshield,roof,sill,top,cabinBase,glass,.36,.78);
 const door=(side,a,b,low,high,c,offset=0,e=.34,g=.55)=>quad(
  cabinSide(side,a,low,offset),cabinSide(side,b,low,offset),
  cabinSide(side,b,high,offset),cabinSide(side,a,high,offset),c,e,g
 );
 function shoulderAt(depth){
  for(let i=1;i<body.length;i++){
   const [b,,y2]=body[i];
   if(depth>b)continue;
   const [a,,y1]=body[i-1];
   return mixNumber(y1,y2,(depth-a)/(b-a));
  }
  return nose;
 }
 for(const depth of [rear,windshield]){
  const y=shoulderAt(depth)-.014;
  if(y<cabinBase)face(depth,-sill,sill,y,cabinBase,upper,.28,spec);
 }
 const divisions=kind===1||kind===4?[.035,.32,.35,.62,.65,.965]:[.043,.47,.495,.957];
 for(const side of [-1,1]){
  let start=rear;
  for(const end of [...body.map(row=>row[0]).filter(d=>d>rear&&d<windshield),windshield]){
   quad(P(side*sill,shoulderAt(start)-.018,start),P(side*sill,shoulderAt(end)-.018,end),
    P(side*sill,cabinBase,end),P(side*sill,cabinBase,start),upper,.29,spec);
   start=end;
  }
  door(side,0,1,0,1,upper,0,.31,spec);
  for(let i=0;i<divisions.length;i+=2){
   const a=divisions[i],b=divisions[i+1];
   door(side,a,b,.155,.85,glass,.005,.25,.69);
   tri(cabinSide(side,a,.77,.011),cabinSide(side,b,.77,.011),cabinSide(side,b,.42,.011),glaze,.31,.48);
  }
  const mirrorZ=windshield-.16, mirrorX=side*(halfWidth-.025);
  block(mirrorX,cabinBase+.072,mirrorZ,.16,.095,.185,upper,.32,.49);
 }
 // Glass borders and a horizon stripe on the backlight.
 deck(rear-.012,rear+.065,sill,sill-.039,cabinBase+.018,cabinBase+.094,upper,.35);
 deck(roofRear-.038,roofRear-.006,roof+.022,roof+.024,top+.008,top+.012,upper,.47);
 deck(rear+(roofRear-rear)*.42,rear+(roofRear-rear)*.69,sill*.90,sill*.84,
  mixNumber(cabinBase,top,.42)+.009,mixNumber(cabinBase,top,.69)+.009,glaze,.31,.56);
 face(back-.005,-endWidth*.97,endWidth*.97,.31,tail,paint,.30,spec);
 face(front+.004,-noseWidth*.97,noseWidth*.97,.31,nose,paint,.29,spec);
 const bumper=kind===0||kind===3?trim:silver;
 face(back-.024,-endWidth,endWidth,.34,.45,bumper,.38,.51);
 face(front+.021,-noseWidth,noseWidth,.34,.44,bumper,.38,.51);
 face(back-.03,-.19,.19,.48,.586,ivory,.63,.24);
 face(front+.025,-.22,.22,.46,.57,trim,.22,.38);
 for(const side of [-1,1]){
  const tailX=side*endWidth*.77,noseX=side*noseWidth*.73;
  const lampY=kind===0||kind===4?tail-.18:.54;
  const height=kind===0||kind===4?.157:.09;
  face(back-.025,tailX-.095,tailX+.095,lampY,lampY+height,'#ff4b61',1.03,.26);
  face(back-.03,tailX-.078,tailX+.078,lampY+.016,lampY+.040,'#ffb774',1.07,.21);
  if(leader&&flash>0)glow(P(tailX,lampY,back-.1),.69,'#fff4cb',flash*.58);
  const cycle=indicator===2?askAge:t+kind*.13;
  if((indicator===side||indicator===2)&&(reduced||cycle%.69<.37)){
   face(back-.041,tailX-.106,tailX+.106,lampY,lampY+height,'#ffbc26',1.65);
   glow(P(tailX,lampY+.055,back-.06),.39,'#ff9c23',.91);
  }
  if(kind===1||kind===2){
   rod(P(noseX,nose-.13,front+.024),P(noseX,nose-.13,front+.032),.095,0,'#fff0cd',1.03,.38,8);
  }else{
   face(front+.020,noseX-.139,noseX+.139,nose-.18,nose-.074,'#ffe9bc',1.02,.36);
  }
 }
 if(kind===0){
  const ladder='#aeb5bb';
  for(const q of [-1.24,.22])rod(P(-.69,top+.045,q),P(.69,top+.045,q),.05,.05,trim,.35,0,4);
  for(const u of [-.27,.27])rod(P(u,top+.13,-2.19),P(u,top+.13,1.62),.055,.055,ladder,.54,.51,4);
  for(let k=0;k<10;k++){
   const q=-2.03+.38*k;
   rod(P(-.27,top+.13,q),P(.27,top+.13,q),.033,.033,ladder,.61,.38,4);
  }
  const step=(u,k)=>P(u,mixNumber(cabinBase,top,k),mixNumber(rear-.08,roofRear-.08,k));
  for(const u of [.37,.63])rod(step(u,-.15),step(u,.98),.023,.023,ladder,.53,.37,4);
  for(let i=0;i<4;i++)rod(step(.37,i*.235),step(.63,i*.235),.019,.019,ladder,.55,.38,4);
 }else if(kind===1){
  face(back-.017,-endWidth*.96,endWidth*.96,.745,tail,ivory,.48,.56);
  face(front+.014,-noseWidth*.96,noseWidth*.96,.58,nose,ivory,.46,.56);
  face(back-.027,-.013,.013,.61,.846,trim,.25,.25);
 }else if(kind===2){
  const hood=.757;
  deck(.89,1.36,.63,.55,hood,.711,upper,.45,.68);
 }else if(kind===3){
  // Close the bed at the cab and add two pressed ribs to the floor.
  face(-.649,-.75,.75,.70,.947,trim,.23,.25);
  for(const side of [-1,1]){
   const u=side*.36;
   quad(P(u-.018,.706,-2.18),P(u+.018,.706,-2.18),P(u+.018,.706,-.73),P(u-.018,.706,-.73),silver,.27,.22);
  }
 }else if(kind===4){
  for(const side of [-1,1]){
   const u=side*roof*.87;
   rod(P(u,top,-1.60),P(u,top+.10,-1.50),.025,.025,trim,.34,.42,4);
   rod(P(u,top+.10,-1.50),P(u,top+.10,.17),.025,.025,silver,.34,.49,4);
   rod(P(u,top+.10,.17),P(u,top,.25),.025,.025,trim,.34,.42,4);
  }
 }
}

// Body-space loft with louvred engine cover, stepped Kamm tail and wing.
function coupe(z,x,paint,hero=false,mark=false){
 const jump=hero?ride.lift:0, pitch=hero?ride.pitch:0, compression=0;
 const pitchLoad=hero?roadExtraPitch:0, rollLoad=hero?roadExtraRoll:0;
 const lift=hero?.012*stance:0;
 const origin=pt(z,x,.017+jump+lift-compression);
 const tangent=sub(pt(z+1,lane(z+1)),pt(z-1,lane(z-1)));
 const yaw=turn*(1+dx(z)**2);
 const axes=basis(z,hero?yaw+(tangent[0]/tangent[2]-dx(z)-yaw)*onBranch:0,
  pitch+pitchLoad+onBranch*(tangent[1]/tangent[2]-gradeAt(z)),rollLoad);
 const [R,U,F]=axes;
 const P=(x,y,z)=>add(origin,add(mul(R,x),add(mul(U,y),mul(F,z))));
 const block=(x,y,z,w,h,l,c,e=.16,g=.3)=>box(P(x,y,z),[w,h,l],c,e,g,axes);
 const dark='#100f1c',glass=alpine?'#23405b':'#172947',chrome='#c4cbd2';
 const dist=z-S, detailed=dist<39;
 const highlight=hero?(classic?'#fff5d8':'#ff8c61'):mark?'#fce6aa':'#9a9aac';
 const sideTone=hero?(classic?'#d0bdb7':'#92283f'):mark?'#b76d36':'#212e4a';
 const glassTone=rain?'#435977':alpine?'#6d8ca2':'#62486b';
 // The shadow follows both the local grade and the raised road markings.
 const shadowZ=z,shadowX=x;
 const length=2.47+min(.72,.16*jump), spread=1.15+min(.46,.115*jump);

 const falloff=.67/(1+.66*jump);
 const row=q=>{
  const w=spread*sqrt(max(0,1-abs((q-shadowZ)/length)**3));
  const h=.039+roadLift(q);
  return [-1,-.78,-.54,.54,.78,1].map(u=>pt(q,shadowX+u*w,h));
 };
 const bands=dist>94?2:detailed?7:4;
 for(let k=0;k<2*bands;k++){
  const a=shadowZ+(k-bands)*length/bands,b=a+length/bands;
  const stripe=(start,end,deck)=>{
   const near=row(start),far=row(end);
   const fade=smooth((1-abs((.5*(start+end)-shadowZ)/length))/.48);
   const grade=deck?[.174,.122,.192]:asphaltRGB;
   const reflectance=.87+.18*rand(floor((start+end)/6)*3+.42);
   for(let i=0;i<5;i++){
    const band=1-.38*abs(i-2), amount=.06+falloff*fade*band;
    const ink=grade.map(v=>v*reflectance*(1-amount));
    quad(near[i],near[i+1],far[i+1],far[i],ink,rain?.38:.21,rain?.58:.10);
   }
  };
  stripe(a,b,nearHump(a));
 }
 const sections=[[-2.28,.99,.78,.89],[-1.88,1.115,.81,.93],[-1.07,1.095,.8,.95],[-.45,1.03,.76,.87],[.86,1.04,.74,.8],[1.53,1.09,.76,.79],[2.26,.97,.58,.62]];
 for(const j of [-1,1]){
  let prev;
  for(const [d,b,h,c] of sections){
   const row=[P(j*b*.93,.21,d),P(j*b,.45,d),P(j*b,h,d),P(j*b*.87,c,d),P(0,c,d)];
   if(prev)for(let i=0;i<4;i++)quad(prev[i],prev[i+1],row[i+1],row[i],i===0?dark:i===1?sideTone:paint,i?.17:.10,.74);
   prev=row;
  }
  const A=P(.8*j,.91,-1.65),B=P(.66*j,1.24,-.46),C=P(.65*j,1.24,.3),E=P(.84*j,.81,1.33);
  quad(A,B,C,E,glass,.18,.86);
  const belt=P(.774*j,.91,.74);
  tri(mix(A,B,.42),mix(B,C,.85),mix(E,belt,.44),glassTone,.41,.54);
  quad(A,B,P(0,1.24,-.46),P(0,.91,-1.65),glass,.4,.86);
  quad(B,C,P(0,1.24,.3),P(0,1.24,-.46),paint,.48,.75);
  quad(C,E,P(0,.81,1.33),P(0,1.24,.3),glass,.44,.8);
  rod(A,B,.082,.048,paint,.32,.77,5);rod(C,E,.042,.039,paint,.27,.79,5);
  if(detailed){
   rod(P(j*1.1,.78,-1.93),P(j*1.079,.773,-.5),.022,.011,highlight,.46,.58,4);
   rod(P(j*1.058,.747,-.2),P(j*1.097,.746,1.52),.013,.019,highlight,.38,.62,4);
   if(mark)block(j*1.066,.635,-.24,.035,.24,.47,'#f9e5b9',.61,.3);
  }
  block(j*1.12,.85,.62,.22,.11,.29,paint);
  if(detailed){
   block(j*1.12,.858,.471,.15,.071,.022,chrome,.43);
   for(let i=0;i<4;i++)block(j*1.063,.51+.048*i,-.42,.044,.023,.85,dark);
  }
  for(const axle of [-1.45,1.45]){
   const hub=.34+compression-lift-axle*pitchLoad-j*.96*rollLoad;
   const a0=P(j*.75,hub,axle),b0=P(j*1.127,hub,axle);
   rod(a0,b0,.35,.35,'#090919',.24,.12,detailed?18:8);
   if(detailed){
    rod(b0,P(j*1.135,hub,axle),.245,.242,chrome,.34,.8,12);
    rod(P(j*1.136,hub,axle),P(j*1.144,hub,axle),.214,.2,'#363444',.29,.44,12);
    for(let k=0;k<5;k++){const a=k*tau/5-D/.35;rod(P(j*1.151,hub,axle),P(j*1.151,hub+.21*sin(a),axle+.21*cos(a)),.04,.02,dark,.45,0,4)}
   }
  }
 }
 block(0,.56,-2.2,2.01,.65,.17,paint,.32,.62);
 block(0,.43,2.2,1.89,.37,.12,paint);
 block(0,.628,-2.306,2.015,.292,.054,dark);
 block(0,.305,-2.294,1.98,.146,.095,dark);
 block(0,.435,-2.314,2.03,.088,.065,paint,.32,.65);
 block(0,.468,-2.345,2.02,.019,.016,highlight,.64,.57);
 block(0,.614,-2.345,.42,.155,.023,mark?'#fdf0c5':'#ddd6b7',.71);
 if(detailed){
  for(let i=0;i<6;i++)block((i-2.5)*.051,.614,-2.359,.025,i%2?.081:.059,.009,dark,.83);
  for(let i=0;i<7;i++)block(0,.96+i*.045,-1.61+i*.161,1.47-i*.027,.038,.089,dark,.38,.55);
  for(let i=0;i<6;i++)block((i-2.5)*.17,.256,-2.35,.046,.195,.32,dark,.5);
 }
 for(const j of [-1,1]){
  block(j*.59,.958,-1.986,.071,.26,.21,dark);
  block(j*1.031,1.086,-2.03,.047,.18,.38,paint,.5,.6);
  for(let i=0;i<3;i++){
   const l=j*(.39+i*.234);
   const stop=hero?brake*.92+pressure*.29:0;
   const amber=hero&&i===2&&blink&&signal===j;
   block(l,.622,-2.35,.204,.119,.038,amber?'#ffbe23':i===2?'#7e382a':'#ff2e53',amber?2.35:1.03+stop);
   if(amber)glow(P(l,.63,-2.41),.55,'#ffad12',1.5);
   if(detailed&&i!==2)block(l,.641,-2.377,.153,.037,.018,'#ffaf8b',1.42);
  }
  if(detailed)glow(P(j*.65,.625,-2.39),.42+.23*brake,'#ff2343',.36+.33*pressure+.68*brake);
  for(let k=0;k<2;k++){
   const l=j*(.642+.184*k);
   if(dist>94)continue;
   rod(P(l,.266,-2.22),P(l,.266,-2.426),.099,.091,chrome,.4,.75,10);
   rod(P(l,.266,-2.427),P(l,.266,-2.436),.076,.074,dark,.3,.1,9);
   if(!hero||nitro<=0)continue;
   const boost=nitro*(1.23+.17*mem.load);
   const plume=boost*(.88+.12*sin(36*t+k*2.6+j));
   rod(P(l,.269,-2.44),P(l,.246,-2.44-plume),.067,.004,nitro>.32?'#469afa':'#2f63e2',1.5,.13,7);
   rod(P(l,.269,-2.45),P(l,.246,-2.45-plume*.7),.046,.002,'#9effff',1.45,.13,6);
   if(detailed)glow(P(l,.263,-2.54),.1+.32*boost,'#3e9aff',.92*nitro);
  }
 }
 block(0,1.09,-2.023,2.095,.064,.293,paint,.39,.78);
 block(0,1.114,-2.173,2.09,.021,.021,highlight,.55,.67);
 block(0,1.053,-2.16,1.992,.041,.04,dark,.42);
 block(0,.817,-2.31,.74,.052,.03,brake>.08?'#ff3d48':'#6e1524',.68+1.6*brake);
}
// Each meeting has a fixed passing point. Only open gaps breathe with the music.
const paints=['#e8b352','#1fb2b1','#d9ddc8','#5265bb','#e57351','#86b779','#a9749b'];
const bypass=q=>{
 for(const e of encounters)if(e.works&&abs(q-e.at)<96)return e.side*3.86*shift(q-e.at);
 return 0;
};
if(queue){
 for(const [index,car] of queue.cars.entries()){
  // Traffic ahead carries on while we settle behind the slow car.
  const travel=S-queue.start;
  const gap=index?car.gap+1.04*travel*smooth(travel/54):queue.gap;
  if(gap< -17||gap>290)continue;
  const q=S+gap;
  const merge=smooth(travel/35);
  const yieldNow=!index&&queue.pullOver;
  const x=yieldNow?pull(q):car.side*max(0,3.83+extra(q))*(1-merge);
  commuter(q,x,paints[car.paint%paints.length],car.kind,
   yieldNow?(pull(q+1)-pull(q-1))*.5:-car.side*.065*sin(PI*merge),
   yieldNow?2:merge<1?-car.side:0,!index);
 }
}
for(const {at,i,side,works,passing} of encounters){
 if(passing)continue;
 // A crest can hide the cones. Announce the open side before braking.
 if(works&&at-S<390&&at-S>46){
  for(const q of [at-114,at-67]){
   const x=(exitAt(q)?-1:-side)*(8.92+extra(q)),axes=basis(q);
   const sign=(u,h)=>pt(q-.09,x+u*side,1.96+h);
   rod(pt(q,x),pt(q,x,1.96),.077,.059,midnight,.42);
   box(pt(q,x,1.96),[1.34,1.31,.15],'#ffae32',.86,.13,axes);
   rod(sign(-.29,-.39),sign(-.29,-.14),.083,.083,midnight,.35,0,4);
   rod(sign(-.29,-.14),sign(.32,.32),.083,.083,midnight,.35,0,4);
   for(const [u,h] of [[-.08,.35],[.36,-.09]])
    rod(sign(u,h),sign(.32,.32),.083,.083,midnight,.35,0,4);
  }
 }
 if(works&&at-S<300&&at-S>-38){
  for(let k=-3;k<=3;k++){
   const q=at+4*k;
   for(const j of [-1,1]){
    const x=j*(1.32-.13*abs(k)),foot=pt(q,x,.12);
    box(foot,[.44,.13,.44],midnight,.47,0,basis(q));
    rod(foot,pt(q,x,.87),.2,.04,'#ff6426',.89,0,7);
    rod(pt(q,x,.43),pt(q,x,.57),.144,.11,pale,1,0,7);
   }
  }
  for(const q of [at-7,at+7]){
   const axes=basis(q);
   for(const j of [-1,1])box(pt(q,j*.84,.53),[.13,1.06,.31],midnight,.38,0,axes);
   box(pt(q,0,.88),[2.43,.76,.21],'#e85a27',.84,0,axes);
   for(let k=-1;k<=1;k++)for(const j of [-1,1])
    rod(pt(q-.13,k*.74-side*.18,.88+j*.3),pt(q-.13,k*.74+side*.14,.88),.072,.072,pale,1,0,4);
   for(const j of [-1,1])glow(pt(q,j*.86,1.31),.45,'#ffad24',.8);
  }
 }
 const gap=.47*(at-S);
 // Cars bound for the old road stay there. Later traffic enters from
 // beyond the new deck, with space to change lanes after it widens.
 const oldRoute=!!diversion&&at<diversion.end+120;
 const nextDeck=!!diversion&&!oldRoute;
 if(!works&&gap>-20&&gap<300){
  const q=S+gap;
  commuter(q,nextDeck&&q<diversion.end?exitLane(q):bypass(q),paints[i%paints.length],floor(i*1.5)%5,(bypass(q+1)-bypass(q-1))*.5,Math.sign(bypass(q+13)-bypass(q)),false,oldRoute);
 }
 const delta=gap+pack;
 if(delta>-20&&delta<300){
  const q=S+delta,outer=z=>-side*(3.83+extra(z))*(nextDeck?smooth((z-diversion.end+45)/65):1)+(nextDeck&&z<diversion.end?exitLane(z):0);
  const indicator=Math.sign(outer(q+13)-outer(q));
  commuter(q,outer(q),paints[(i+3)%paints.length],(i+2)%5,(outer(q+1)-outer(q-1))*.5,indicator,false,oldRoute);
 }
}
if(rain&&!sheltered(S,raceLane)){
 for(const side of [-1,1]){
  const z=S-2.78, x=raceLane+.64*side;
  const reflected=[.38,.15,.215];
  const bands=[-1,-.54,.54,1];
  const row=u=>{
   const width=.249*sqrt(max(0,1-u));
   const drift=.034*sin(S*.15+u*5)*u;
   return bands.map(k=>pt(z-3.28*u,x+drift+k*width,.032));
  };
  for(let j=0;j<8;j++){
   const u=j/8,start=row(u),end=row((j+1)/8),fade=smooth(1-u)*.58;
   for(let k=0;k<3;k++){
    const pulse=fade*(k===1?1:.39)*(.91+.09*sin(S*.4+j*2));
    quad(start[k],start[k+1],end[k+1],end[k],mix(asphaltRGB,reflected,pulse),.44,.51);
   }
  }
 }
}
// Broken reflections on the water, then two successive fans from the axles.
for(const p of pools){
 const point=(u,v,h)=>pt(p.z+v*p.length,p.x+u*p.width,h);
 const centre=point(0,0,.047);
 for(let i=0;i<18;i++){
  const rim=k=>{
   const a=k*tau/18,r=.87+.13*sin(3*a+p.z)+.06*cos(7*a);
   return point(cos(a)*r,sin(a)*r,.047);
  };
  tri(centre,rim(i),rim(i+1),[.105,.205,.35],.55,.94);
 }
 for(let j=0;j<6;j++){
  const u=.48*sin(j*7+p.z),v=-.58+j*.21;
  quad(point(u-.19,v,.058),point(u+.26,v,.058),point(u+.2,v+.047,.058),point(u-.29,v+.047,.058),j%2?'#6b95b7':'#9895c9',.8,.82);
 }
}
// Spray only along the part of each tyre track that intersects the water.
function splash(station,center,slope,track,axles,pace){
 if(reduced||pace<5||tunnel(station))return;
 for(const p of pools){
  if(p.z-station>6||station-p.z>6+.36*pace)continue;
  for(const side of [-1,1])for(const axle of axles)for(let i=0;i<20;i++){
   const v=rand(i+12+axle)*1.7-.85,z=p.z+v*p.length;
   const age=(station+axle-z)/pace;
   if(age<0||age>.36)continue;
   const x=center+slope*(z-station-axle)+side*track;
   if((x-p.x)**2/p.width**2+v*v>.81)continue;
   const power=sat(pace/32)*(.58+.42*p.depth);
   const lift=power*(2.4+2.5*rand(i+73));
   if(age*12>lift)continue;
   const drop=u=>pt(z+u*pace*.32,x+side*u*power*(2+4*rand(i+29)),.08+u*(lift-12*u));
   rod(drop(age),drop(age+.016),.035*(1-age*2),.007,i%3?'#99caee':'#e5f7ff',.96,0,3);
  }
 }
}
if(rain)splash(S,raceLane,turn,.965,[-1.45,1.45],speed);

coupe(S,raceLane,classic?'#f8e7cb':'#e53947',true);
// Rain sheets have staggered periods; tire spray uses the world-space
// release station above, so each droplet has a source and a departure.
if(rain&&!reduced)for(let i=0;i<156;i++){
 const loop=rand(i+9)*.35+.65;
 const q=((rand(i+10.7)-t*loop*.94)%1+1)%1;
 const depth=2.6+rand(i+8.9)*48;
 const x=27*rand(i+24.4)-13.5+q*.9;
 if(sheltered(S+depth-7,x)||(tunnel(S)&&depth<9))continue;
 const xyz=pt(S+depth-7,x,q*(10+4*rand(i*3)));
 const white=i%6===0?'#a0bed6':'#6483a6';
 rod(xyz,add(xyz,[.064,-.35-q*.23,-.42]),.009+.006*rand(i*4.8),.001,white,.65,0,3);
}

},a.shaderScale);
