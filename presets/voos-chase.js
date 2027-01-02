// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
window.PutsVoos.draw(p,a,s,({pyroModel,hullTrace,add,sub,mul,dot,len,norm,mix,cross,rand,tri,quad,shade,softQuad,box,ball,rod,rigid,stationary,asteroid,glow,spotlight,camera,sky,atmosphere,t,dt,bass,mid,hi,hit,energy,wide,phase,reduced,variant,mem,rhythm})=>{
// Periapsis • Pyro-GX and autonomous drones. Coordinates relative to the lead ship's longitudinal station.
const {PI,sin,cos,abs,floor,sqrt,max,min,exp}=Math;
const tau=2*PI, air=variant===1, siege=variant===6, Y=[0,1,0], sat=x=>min(1,max(0,x));
const smooth=x=>sat(x)**2*(3-2*sat(x));
const comb=(o,r,u,v,x,y,z)=>[o[0]+r[0]*x+u[0]*y+v[0]*z,o[1]+r[1]*x+u[1]*y+v[1]*z,o[2]+r[2]*x+u[2]*y+v[2]*z];

// Véspera uses a moving origin. One flight unit is four metres.
const seed=a.seed??1337, bay=64, bays=44, span=bay*bays;
let dock;
function route(z){
 if(siege)return dock.path(station+z,z);
 const q=z+station;
 return [21*sin(q*.013)+5*sin(q*.021+.36),9*cos(q*.017+.6)+5*sin(q*.019),z];
}
const frame=(forward,roll=0)=>{
 const r=norm(cross(Y,forward)),u=cross(forward,r);
 const R=add(mul(r,cos(roll)),mul(u,sin(roll)));
 return [R,cross(forward,R),forward];
};
// Patrol, crossing attack, pursuit and breakaway. Different speeds, radii,
// firing windows and handedness. Kinematics evaluated in the moving sector frame.
const rate=reduced?.34:1;
// Retire world-space effects at a change of environment, not at a camera cut.
if(mem.air!==air||mem.siege!==siege||(siege&&mem.sortie!==seed)){
 for(const key of Object.keys(mem))delete mem[key];
 mem.air=air;mem.siege=siege;

}
// Integrate changes in reduced motion without jumping across sectors.
const beat=(x,a,b,c,d)=>smooth((x-a)/(b-a))*smooth((d-x)/(d-c));
const belt=!air&&!siege;
// Neither combat nor approaching a platform changes forward travel.
mem.clock=siege&&mem.clock==null?0:(mem.clock??0)+dt*rate;
const clock=mem.clock,speed=siege?55:air?45:59,station=clock*speed;
// Mining refuges are fixed to a rock in sector coordinates.
const siteIndex=floor((clock+4)/14),distance=(siteIndex*14+6-clock)*speed;
const sideSign=siteIndex%2?-1:1;
const pad=belt&&add(route(distance),[sideSign*26,-3,0]);
// A fixed outcrop divides the pursuit. The outside pair swings wide
// while the Pyro rounds the inner face, breaking line of sight.
const coverZ=(14*Math.round((clock-3.2)/14)+3.2-clock)*speed;
const cover=belt&&add(route(coverZ),[-10,0,0]);
const rescue=belt?beat(-distance,-155,-65,2,43):0;
const sector=floor(station/span),along=station-sector*span,story=siege&&sector%3===0;
const ambush=story?beat(along,1700,1780,1850,1920):0;
if(siege)dock=vespera();
const crew=mem.crew??=Array.from({length:5},(_,j)=>({
  bank:0,dodge:-10,salvo:0,lock:-1
}));
const local=q=>[q[0],q[1],q[2]-station],world=q=>[q[0],q[1],q[2]+station];
// A rival sweeps down the formation's flank. Fly through
// the other side at a different height before rejoining the patrol.
mem.nextPass??=t+4.25;
if(mem.pass&&(reduced||t>=mem.pass.end))mem.pass=undefined;
if(dt>0&&!reduced&&t>=mem.nextPass){
 const index=mem.passes=(mem.passes??0)+1;
 const draw=rand(seed+index*29);
 const end=t+7.9+draw*1.35;
 // The route seed determines the approach even during a quiet passage.
 const preferred=index===1?(draw>.27?1:-1):rand(seed+index*71)>.5?1:-1;
 const high=preferred===mem.lastHigh&&preferred===mem.previousHigh?-preferred:preferred;
 const side=draw>.5?1:-1;
 const arc=index===1?1:high<0?.66:1.24;
 mem.pass={pilot:index%2?3:1,side,begin:t,end,high,arc};
 mem.previousHigh=mem.lastHigh;mem.lastHigh=high;
 mem.nextPass=end+5.2+6.1*rand(94+index*47);
}
const breaks=mem.breaks??=[];
while(breaks.length&&t-breaks[0].at>3.2)breaks.shift();
const duel=mem.pass;
const weight=age=>duel?smooth((age-duel.begin)/2.46)*smooth((duel.end-age)/2.69):0;
const focus=weight(t);
function course(j,u,age){
 const k=crew[j],w=(age-k.dodge)/2.28,evade=(reduced||!j?0:.72)*sin(PI*sat(w))**2;
 const sweep=sin(.58*u-.48*j),echo=sin(.31*u+.62*j);
 let x,y,z=0;
 if(j===0){
  const room=reduced||siege?0:1;
  const r=2.2+.62*echo+room*(1.42+.83*sin(.83*u))+evade;
  const az=.52*u+.22*sweep+room*(.39*sin(.92*u)+.17*sin(1.31*u));
  x=r*cos(az);y=r*sin(az);
 }else{
  // Two staggered pairs trail the pilot. Leave the center open for the camera.
  const wing=j===1||j===4?-1:1,outer=j>2;
  z=-(outer?29:16)+3.2*sweep;
  x=wing*((outer?13:7)+3.2*echo+2*evade);
  y=(j%2?4:-4)+3.3*sin(.73*u+j)+2*evade;
  if(j===duel?.pilot){
   // Gain speed outside the wingtip, cross the nose, then peel off.
   const q=sat((age-duel.begin)/(duel.end-duel.begin)),f=weight(age);
   const bend=PI*smooth((q-.33)/.41);
   z+=(23-z)*beat(q,.09,.43,.64,.94);
   x+=f*(duel.side*(14+2*evade)*cos(bend)-x);
   y+=f*(duel.high*(7-4*duel.arc*sin(bend)+2*evade)-y);
  }
 }
 if(!j&&!reduced){
  for(const move of breaks){
   const bend=sin(PI*sat((age-move.at)/3.2))**4;
   x+=move.x*bend*(siege?.32:1);
   y+=move.y*bend*(siege?.32:1);
  }
 }
 const transverse=add([x,y,0],j&&k.pursuit||[0,0,0]);
 if(belt){
  // Reserve wing clearance through the whole approach, including the
  // predicted positions used for banking. Only bend toward the open side.
  const dz=distance-z-(u-clock)*speed;
  const over=sideSign*transverse[0]-2;
  if(over>0)transverse[0]-=sideSign*(over-2*Math.tanh(over/2))*beat(dz,-56,-21,21,56);
 }
 if(siege){
  // Lead and wingman split vertically at the first gantry. Rejoin in the canyon.
  const s=station+(u-clock)*speed;
  const bridge=beat(s+z-sector*span,376,514,568,738);
  const slip=beat(s+z-sector*span,1370,1510,1740,1950);
  const climb=j===2||j===3;
  const pos=route(z+(u-clock)*speed);
  const diverge=j===3?slip:0;
  const rise=(climb?36:-6)*bridge;
  return add(pos,[transverse[0]*(j?.91:1)+diverge*12,transverse[1]*(1-.78*bridge)+rise+diverge*6,0]);
 }
 const result=add(route(z+(u-clock)*speed),transverse);
 if(belt){
  const dz=result[2]-coverZ;
  if(abs(dz)<125){
   const blend=cos(PI*.5*dz/125)**4;
   const outside=j===4||j===1;
   const lane=outside?-15:j===2?24:j===3?20:17;
   const tangent=sub(route(coverZ+12),route(coverZ-12));
   const edge=add(cover,[lane,(j===4?-3:j===1?3:y*.46),dz]);
   edge[0]+=tangent[0]*dz/24;edge[1]+=tangent[1]*dz/24;
   return mix(result,edge,blend);
  }
 }
 return result;
}
// Avoid hull contact even at crossing points. Use the same correction for
// previous and projected positions so pilots bank into their detours.
function deconflict(offset){
 const pts=crew.map((k,j)=>course(j,clock+offset,t+offset/rate));
 for(let pass=0;pass<4;pass++)for(let j=1;j<pts.length;j++)for(let i=0;i<j;i++){
  const d=sub(pts[j],pts[i]),r=len(d);
  if(r>=9)continue;
  const gap=mul(norm(d),.49*(9-r)*smooth((9-r)/3));
  // The escorts yield to the lead ship without pushing it backwards.
  if(!i)pts[j]=add(pts[j],mul(gap,2));
  else{pts[j]=add(pts[j],gap);pts[i]=sub(pts[i],gap)}
 }
 return pts;
}
// Close on the target's flight line, then peel off when threatened.
// Low-pass lateral guidance independently from aiming to avoid snaps on lock changes.
for(let j=1;j<crew.length;j++){
 const k=crew[j],d=k.error||[0,0,0];
 const sign=t-k.dodge<1.25?-1:1;
 const desired=mul(norm([d[0],d[1],.001]),sign*min(len(d)*.145,2.6));
 desired[2]=0;
 k.pursuit=mix(j&&k.pursuit||[0,0,0],desired,1-exp(-dt*(reduced?.34:1.24)));
}
const now=deconflict(0),next=deconflict(.106),lastFrame=deconflict(-.106);
const fleet=crew.map((k,j)=>{
 const p=now[j],ahead=next[j],behind=lastFrame[j];
 const travel=sub(ahead,behind),accel=sub(add(ahead,behind),mul(p,2));
 // Braking during a pass can nearly cancel the forward component. Keep
 // a stable flight tangent even when two pilots are trading places.
 const vel=norm([travel[0],travel[1],max(travel[2],speed*.092)]);
 const lateral=dot(accel,norm(cross(Y,vel)));
 const bank=-(reduced?.16:.51)*Math.tanh(1.85*lateral);
 return {p,vel,bank,velocity:mul(travel,rate/.212)};
});
const hostile=j=>j>0;
const sparks=mem.sparks??=[],fireballs=mem.fireballs??=[];
if(mem.time!=null&&(t<mem.time||t-mem.time>.25)){
 sparks.length=fireballs.length=0;
 crew.forEach((k,j)=>{k.start=null;k.beam=k.contact=null;k.f=k.pose=null;k.bank=0;k.dodge=t-15;k.flare=false;k.throttle=undefined});
 mem.since=t;
}
mem.time=t;
// React to fresh transients, not to a loud sustained note. The shared
// analyzer measures positive spectral flux before the visual envelope.
const pulse=rhythm?.onset??hit;
const floorLevel=mem.fluxFloor??0;
// Follow the recent crest, so quieter sections can regain the initiative
// while small subdivisions after a hard downbeat stay below threshold.
const crest=mem.crest??0;
const threshold=max(.17,2.65*floorLevel,.66*crest);
const attack=dt>0&&pulse>threshold&&pulse>(mem.lastPulse??0)+max(.052,.18*threshold);
if(dt>0){
 mem.crest=max(pulse,crest*exp(-dt/2.35));
 mem.lastPulse=pulse;
 mem.fluxFloor=floorLevel+(pulse-floorLevel)*(1-exp(-dt*3));
}
function evadePyro(origin,missile,draw){
 const pilot=crew[0];
 if(missile&&!reduced)pilot.flare=true;
 if(reduced||t-pilot.dodge<2.4)return;
 const incoming=sub(origin,fleet[0].p);
 const side=incoming[0]>0?-1:1,high=incoming[1]>0?-1:1;
 pilot.dodge=t;pilot.breakSide=side;pilot.breakHigh=high;
 breaks.push({at:t,x:side*(3+draw*2),y:high*(3-draw)});
}
// Read the firing lane before committing. An escort crossing in front
// of the guns briefly protects the Pyro, including outside Véspera.
function stoneHit(a,b,center,r){
 const ray=sub(b,a),off=sub(center,a),d=dot(ray,ray);
 if(d<1e-10)return null;
 const h=dot(off,ray)/d,near=sub(off,mul(ray,h)),span=r*r-dot(near,near);
 if(span<0)return null;
 const u=h-sqrt(span/d);
 return u>=0&&u<=1?mix(a,b,u):null;
}
function clearLane(j){
 const origin=fleet[j].p,line=sub(fleet[0].p,origin);
 if(origin[2]>-9)return false;
 if(belt&&stoneHit(origin,fleet[0].p,cover,6.1))return false;
 if(siege&&dock.trace(origin,fleet[0].p))return false;
 for(let i=1;i<fleet.length;i++)if(i!==j){
  const rel=sub(fleet[i].p,origin),u=dot(rel,line)/max(1,dot(line,line));
  if(u>.02&&u<.98&&len(sub(rel,mul(line,u)))<2.65)return false;
 }
 return true;
}
let shooter=-1;
if(attack&&t>=(mem.fireAfter??0)){
 const open=crew.slice(1).filter(k=>k.start!=null).length;
 const crossfire=!reduced&&pulse>max(.45,crest*.92)&&open===1;
 if(!open||crossfire){
  let score=-Infinity;
  const last=mem.lastShooter;
  for(let j=1;j<crew.length;j++){
   const k=crew[j],ship=fleet[j];
   if(k.start!=null||t<(k.coolUntil??0)||!clearLane(j))continue;
   const line=sub(fleet[0].p,ship.p),range=len(line),dir=norm(line);
   const alignment=dot(k.f||ship.vel,dir);
   const flank=last?1-dot(dir,norm(sub(fleet[0].p,fleet[last].p))):0;
   const ready=min(1,(t-(k.lastRun??-9))/6);
   const opportunity=.56*alignment-.022*abs(range-20)+.43*flank+
    1.26*ready+(duel?.pilot===j?.74*focus:0)-(j===last?.75:0);
   if(opportunity>score){score=opportunity;shooter=j}
  }
  if(shooter>0){
   const pilot=crew[shooter],range=len(sub(fleet[shooter].p,fleet[0].p));
   const strength=sat((pulse-threshold)/max(.12,.85-threshold));
   // A close pass favors a tracking burst. A distant pilot has time to
   // launch a missile. Leave room for a reply and a new approach.
   const missile=range>26&&t>=(mem.missileAfter??0)&&pulse>.35;
   const beam=!missile&&range>17&&t>=(mem.beamAfter??0);
   pilot.weapon=missile?2:beam?0:1;
   if(missile)mem.missileAfter=t+5.4;
   if(beam)mem.beamAfter=t+2.9;
   pilot.rounds=reduced?3:4+Math.round(5*strength);
   pilot.spacing=.115-.034*strength;
   pilot.lastRun=t;
   pilot.coolUntil=t+2.15+.7*(1-strength);
   mem.fireAfter=t+(reduced?1.85:crossfire?1.4:missile?1.25:beam?.91:1.02-.38*strength);
   mem.lastShooter=shooter;
   mem.volleyCount=(mem.volleyCount??0)+1;
  }
 }
}
for(let j=0;j<crew.length;j++){
 const k=crew[j],ship=fleet[j];
 if(!reduced&&t-k.dodge<.7&&t-(k.burn??-10)>2.1)k.burn=t;
 let best=j?0:-1;
 if(!j&&duel){
  const rival=fleet[duel.pilot].p,d=sub(rival,ship.p);
  if(d[2]>10&&dot(ship.vel,norm(d))>.48&&(!siege||!dock.trace(ship.p,rival)))best=duel.pilot;
 }
 if(siege&&j===0&&ambush>.2)best=-1;
 k.lock=best;k.error=best<0?null:sub(fleet[best].p,ship.p);
 // Derive thrust from actual displacement. The gimballed guns aim
 // separately, so acquiring a target never rotates a sliding hull.
 const previous=k.pose;
 const motion=previous&&dt>0?sub(world(ship.p),previous.center):ship.velocity;
 const desired=norm(motion);
 const prev=k.f||desired;
 const angle=Math.acos(max(-1,min(1,dot(prev,desired))));
 const step=min((reduced?.42:.99)*dt,angle);
 k.f=step===0||angle<1e-6?prev:step===angle?desired:
  norm(add(mul(prev,sin(angle-step)),mul(desired,sin(step))));
 // Bank into curvature, then level out as the break turn ends.
 const limit=dt*(reduced?.36:1.02);
 k.bank+=max(-limit,min(limit,(ship.bank-k.bank)*(1-exp(-dt*3.6))));
 ship.axes=frame(k.f,k.bank);
 ship.previous=dt>0?previous:null;
 k.pose={center:world(ship.p),axes:ship.axes};
 ship.scale=[1,.86,.72,.76,.82][j];
 ship.tint=['#44f5ff','#ff6036','#ffb242','#ff467e','#b480ff'][j];
 ship.P=(x,y,z)=>comb(ship.p,...ship.axes,x*ship.scale,y*ship.scale,z*ship.scale);
 // Wait until the rival clears the wing and crosses into the gunsight.
 const reply=!j&&best>=0&&!duel.countered&&energy>.074&&dt>0&&
  t-duel.begin>(attack?.48:.52)*(duel.end-duel.begin)&&dot(k.f,norm(k.error))>.81;
 if(reply)duel.countered=true;
 if(j===shooter||reply){
  const draw=rand(seed+(++k.salvo)*33+j*11);
  k.mode=j?k.weapon:k.salvo===1?1:draw>.78?2:draw>.36?1:0;
  if(!j){k.rounds=6;k.spacing=.078}
  k.wind=k.mode===0?.23:k.mode===2?.18:.055;
  k.useTurret=j>0&&dot(norm(k.error),k.f)<.75;
  k.aimVelocity=fleet[best].velocity;
  k.prediction=world(add(fleet[best].p,mul(k.aimVelocity,k.wind)));
  k.beam=null;k.start=t;k.target=best;
  k.round=0;k.side=draw>.5?1:-1;
  if(j)evadePyro(ship.p,k.mode===2,rand(k.salvo*83+j*7));
  else{
   const defender=crew[best];
   if(t-defender.dodge>2.15){defender.dodge=t;defender.flare=k.mode===2}
  }
 }
}
// Mk4 authored in flight units, +Z through the nose. Center the longer
// fuselage about the pilot station without changing the authored proportions.
const primary=fleet[0],p0=primary.p;
const hot=crew[0].hot??=[-9,-9,-9,-9];
const offset=-.66;
const mk4=pyroModel?.({origin:primary.P(0,0,offset),axes:primary.axes,marks:crew[0].marks||[],hot,t});
const guns=mk4?[[4.01,-1.78,4.214+offset],[2.52,-1.06,3.538+offset]]:[[3.94,-1.48,3.74],[1.92,-.59,2.47]];
const pods=mk4?[[1.71,-.38,1.1],[2.02,-.44,.8]]:[[1.98,.55,-.93],[2.55,.89,-1.15]];
// A long chord follows the sweep of the belt, ignoring short steering corrections.
const tangent=norm(sub(route(p0[2]+39),route(p0[2]-39)));
const [R,U,F]=frame(norm(mix([0,0,1],tangent,.68)));
const at=(x,y,z)=>comb(p0,R,U,F,x,y,z);
// The automatic lens never crosses the formation. Move along a single
// boom to reveal the pursuer, then lead the approach to the launch platform.
const shot=siege?6:reduced||variant===2?0:variant===3?3:variant===4?2:variant===5?4:0;
const auto=variant===0&&!reduced;
const attacker=crew[1],threat=belt&&attacker.lock===0&&fleet[1].p[2]<-10;
const reveal=threat&&mem.lastShooter===1?.54:0;
if(threat&&attacker.start!=null)mem.followUntil=attacker.start+1.55;
const follow=mem.follow??0;
mem.follow=follow+(max(reveal,t<(mem.followUntil??0)?1:0)-follow)*(1-exp(-dt*1.65));
// The dolly follows the route rather than the pilot's roll. Lead the action
// and let the ship drift across the composition between camera changes.
const pan=reduced?.2:sin(clock*.21),boom=reduced?0:sin(clock*.17+.6);
let eye=at(10+6*pan,6.2+3.5*boom,-26+4*boom);
let aim=at(-3.8,1.8,10),up=Y,fov=47;
// A lock is a firing decision. Only a sustained pass changes framing.
if(shot===2){eye=at(10+4*pan,10.4+2*boom,18.5);aim=at(-.5,.3,-1.6);fov=46;}
if(shot===3){eye=at(21.5,5.8+2.6*boom,-7+7*pan);aim=at(1,.8,3);fov=50;}
if(shot===4){eye=at(-9+8*pan,13+3*boom,-44);aim=at(0,1.8,15);fov=48;}
if(duel&&variant<2&&!reduced){
 // Anticipate the crossing. Let the rival run across the frame without
 // yanking the lens through the same arc.
 const delta=sub(fleet[duel.pilot].p,p0);
 aim=mix(aim,add(p0,mul(delta,.34)),.68*focus);
 // Rise abeam of the Pyro as the two flight lines cross.
 const dolly=at(23,8.2+duel.high*1.3,-6);
 eye=mix(eye,dolly,focus);
 fov+=3*focus;
}
if(auto){
  const chase=mem.follow*(1-focus);
  const salvo=crew[0].start!=null&&crew[0].mode===1;
  if(salvo)mem.volley=t;
  const firing=beat(t-(mem.volley??-10),0,.91,1.49,3.7)*(1-focus);
  eye=mix(eye,at(18,10,-35),chase);
  aim=mix(aim,mix(p0,fleet[1].p,.36),chase*.83);
  eye=mix(eye,at(16,6,-15),firing*.63*(1-chase));
  // Approach on the current shoulder. Do not whip across the tail to
  // follow a launch on the opposite side of the lane.
  const approachShot=beat(-distance,-165,-40,4,96);
  eye=mix(eye,at(10-sideSign*2,7.8,-25),approachShot*.62);
  const toPad=sub(add(pad,[0,2,0]),p0);
  aim=mix(aim,add(p0,mul(toPad,min(.29,4/max(.01,len(toPad))))),approachShot);
  fov+=rescue*2;
 }
if(siege){
 ({eye,aim,fov,up}=dock.camera(p0,primary.vel));
}
// Keep a missed frame from triggering a hard cut during a close pass.
const cut=mem.shot!==shot||!mem.eye||dt>.23||abs(station-mem.z)>16;
// Critically damped springs operate relative to the pilot. Integrating
// the sector's forward travel into them would make every boost a zoom.
function glide(key,target,omega){
 const spring=mem[key];
 if(cut||!spring){
  mem[key]={value:target,velocity:[0,0,0]};
  return target;
 }
 const x=sub(spring.value,target),v=spring.velocity;
 const step=mul(add(v,mul(x,omega)),dt),decay=exp(-omega*dt);
 spring.velocity=mul(sub(v,mul(step,omega)),decay);
 spring.value=add(target,mul(add(x,step),decay));
 return spring.value;
}
if(siege){
 // Keep the short response inside the gantries, where a long lag could
 // pull the lens through the walls.
 if(cut){mem.eye=eye;mem.aim=aim;mem.up=up}
 else{
  const shift=sub(route(0),dock.path(mem.z,0));
  shift[2]=-.075*(station-mem.z);
  mem.eye=mix(add(mem.eye,shift),eye,1-exp(-dt*4.7));
  mem.aim=mix(add(mem.aim,shift),aim,1-exp(-dt*5.4));
  mem.up=norm(mix(mem.up,up,1-exp(-dt*5)));
 }
}else{
 // Leave room around the wingtips. Track the route through a dodge so
 // the pilot can actually cross the image instead of dragging the lens.
 const targetArm=mul(sub(eye,p0),auto?1.28:1.17);
 const arm=glide('arm',targetArm,auto?2.52:3.8);
 const look=glide('look',sub(aim,p0),auto?2.52:3.8);
 // Dampen short lateral kicks while keeping the hull inside the shot.
 const track=mix(p0,route(0),auto?.56:.38);
 const anchor=mix(track,glide('anchor',track,9),.31);
 // Preserve boom length across a turn instead of cutting inside the arc.
 const reach=glide('reach',[len(targetArm),0,0],auto?2.52:3.8)[0];
 mem.eye=add(anchor,mul(norm(arm),reach));
 mem.aim=add(anchor,look);
 mem.up=Y;
 fov=glide('lens',[fov,0,0],3.25)[0];
}
// Keep a following camera outside a pilot's blind approach.
for(const ship of fleet){
 const d=sub(mem.eye,ship.p),r=len(d);
 if(r<7){
  const gap=7-r;
  // Translate both ends of the sight line. Moving the eye alone
  // produces a brief pan in the opposite direction as a drone passes.
  const shift=mul(norm(d),gap*gap/14);
  mem.eye=add(mem.eye,shift);
  mem.aim=add(mem.aim,shift);
 }
}
mem.shot=shot;mem.z=station;
// Frame the swept tips in both orientations. Pull back along the optical
// axis, leaving the pursuit spring independent of the ship's roll.
const lens=1/Math.tan(fov*PI/360),aspect=p.width/Math.max(1,p.height);
// On a narrow screen, spend the safe area on the wings, not empty
// space beside the ship. Keep the vertical lead and the full boom path.
const lead=sub(mem.aim,mem.eye),heroRay=sub(p0,mem.eye);
const aligned=add(mem.eye,mul(heroRay,len(lead)/max(.01,len(heroRay))));
const narrow=smooth((1.26-aspect)/.84);
const framing=mix(mem.aim,aligned,.89*narrow);
const sight=norm(sub(framing,mem.eye)),right=norm(cross(mem.up,sight)),vertical=cross(sight,right);
let retreat=0;
const bounds=mk4?[guns[0],[4.25,-2,-1.17],[2.76,2.75,-2.94],[.88,-.46,-4.54],[.57,-.22,5.1]]:
 [guns[0],[3.97,-1.5,.53],[2.76,2.36,-3.1],[.8,-.32,-3.15],[.36,-.33,4.04]];
for(const side of [-1,1]){
 for(const [x,y,z] of bounds){
  const d=sub(primary.P(side*x,y,z),mem.eye);
  retreat=max(retreat,lens*max(abs(dot(right,d))/aspect,abs(dot(vertical,d)))/.87-dot(sight,d));
 }
}
if(duel&&variant<2&&!reduced){
 // Let the outer pilot enter and leave the shot naturally. Protect
 // both silhouettes during the pass, without chasing a distant drone.
 const d=sub(fleet[duel.pilot].p,mem.eye);
 const need=lens*max((abs(dot(right,d))+2.2)/aspect,abs(dot(vertical,d))+2.2)/.91-dot(sight,d);
 // A lateral boom must stay inside the cleared lane in the belt.
 const limit=auto?4:6+5*narrow;
 const extra=max(0,min(need,limit))*smooth((focus-.24)/.67);
 retreat=max(retreat,glide('wide',[extra,0,0],4)[0]);
}
else if(mem.wide)glide('wide',[0,0,0],4);
mem.retreat=cut?retreat:max(retreat,(mem.retreat??0)*exp(-dt*1.12));
const cameraEye=sub(mem.eye,mul(sight,mem.retreat));
camera(cameraEye,framing,mem.up,fov);
if(siege){
 sky('#030615','#17223e','#080a19',norm([.73,.54,.37]),'#ffe0ae',4400,1.38,.027,4,station,along);
}else if(air){
 sky('#104d94','#efc99c','#5c9db2',norm([.58,.43,1]),'#ffdc9b',550,0,.059);
 // Cloud shelves sit below the islands. Jets carve a channel through
 // the high wisps and light the mist as the formation descends.
 const rival=fleet[1].p;
 atmosphere([.56,-17+5*sin(.006*station),station,t*.54,
  ...p0,.27+.36*bass,...rival,.16+.27*hi, .29,.61,.94,0, 1,.41,.14,t,
  0,0,0,0,...route(-20),5, 0,0,0,0]);
}else{
 sky('#010107','#07060e','#010209',norm([.85,.43,.52]),'#ffdaa1',2120,1.27,.023,3);
}
const view=sight;
const visible=(p,r)=>dot(sub(p,cameraEye),view)>-r;
// The lens follows the local nose. A faint scattering halo is visible
// from the side, with full glare only when looking down the optical axis.
function headlamp(P,forward,y,z,r,range,power=1){
 const lens=P(0,y,z),axis=norm(forward);
 const facing=sat(dot(axis,norm(sub(cameraEye,lens))));
 const ahead=d=>add(lens,mul(axis,d*r));
 rod(ahead(-1.48),ahead(-.12),r*1.26,r*1.12,'#222933',.14,.72,14);
 rod(ahead(-.12),lens,r*1.12,r,'#a9bed1',.32,.8,14);
 rod(lens,ahead(.16),r*.92,r*.72,'#a2dcff',.24+power,0,14);
 rod(ahead(.16),ahead(.23),r*.72,0,'#f7ffff',.26+power*1.6,0,14);
 if(power<=0)return;
 glow(ahead(.35),r*(3.4+3*facing),'#a0d9ff',power*(.35+1.1*facing**3));
 if(range){
  spotlight?.(lens,axis,range,power*(range>60?1.48:.88));
  for(let i=1;i<=9;i++){
   const d=i*(1.1+.18*i);
   glow(ahead(d),r*(2.3+.48*d),'#96ceff',.086*power*(1-i/10)**2);
  }
 }
}
// Integrate a short plume with overlapping, depth-tested light samples.
// The dense core fades rapidly. The wider, cooler gas shears away from
// the turning nozzle. No opaque cone or persistent line in sector space.
function exhaust(origin,axes,r,power,color,seed,slip=0){
 if(power<.005)return;
 const [right,up,forward]=axes;
 const view=sub(cameraEye,origin),range=len(view);
 if(!visible(origin,r*13))return;
 const endOn=abs(dot(view,forward))/max(range,.001);
 const thrust=sat(power),phase=seed*17+(reduced?0:t*8);
 const reach=r*(3.2+8.7*thrust)*(1+.034*sin(phase));
 const samples=range>r*235?9:20;
 const gain=thrust*(1-.69*endOn**4),paleCore=[.86,.94,1];
 glow(origin,r*2.8,color,.45*thrust);
 for(let i=0;i<samples;i++){
  const a=i/samples,u=a*(.54+.46*a);
  const swirl=phase-11*u;
  const width=r*(1.32+2.65*u+.11*u*sin(swirl));
  const x=r*u*u*(slip*2+.43*sin(swirl));
  const y=r*u*u*(.32*cos(swirl*.79+seed));
  const q=comb(origin,right,up,forward,x,y,-reach*u);
  const density=gain*(1-u)**2*(.85+.15*cos(swirl))*20/samples;
  glow(q,width,color,density*.29);
  if(u<.46)glow(q,r*(.82+u),paleCore,density*.42*(1-u/.46));
 }
}
const silver='#d6dad9',gold='#f4a22b';
// A nearby moon has its own parallax against the much farther gas giant.
if(!air&&!siege)ball([180,134,550],[26,26,26],'#bdaaa7',.03,.12,undefined,32);
// The tapered, eroded stone and pine canopy share the same rim.
function island(c,r,id,detail){
 const n=detail?12:7,layers=detail?7:4;
 const angle=id*1.76;
 const field=(i,k)=>rand(id*1871+i*41+k);
 const hue=field(12,13);
 let prev;
 for(let i=0;i<=layers;i++){
  let row=[];
  for(let k=0;k<n;k++){
   const a=angle+k*tau/n,b=i/layers;
   const radius=(.12+1.04*b**.66)*(.78+.27*field(i,k)+.13*sin(a*3+id));
   const h=2.7*(b-1);
   row.push(add(c,mul([cos(a)*radius,h,sin(a)*radius*(.78+.34*hue)],r)));
  }
  if(!prev)for(let k=0;k<n;k++)tri(row[k],row[(k+1)%n],add(c,[0,-2.82*r,0]),'#24323a',station,-1);
  if(prev)for(let k=0;k<n;k++){
   const k1=(k+1)%n;
   const tint=mix([.065,.15,.19],[.39,.38,.31],field(i,k)*.6+.18*i/layers);
   tri(prev[k],prev[k1],row[k],tint,station,-1);
   tri(row[k1],row[k],prev[k1],mul(tint,.8+.4*field(i+2,k)),station,-1);
  }
  prev=row;
 }
 // Close the bottom even when the pursuit passes below a ledge.
 const crown=add(c,[0,r*(.085+.17*hue),0]);
 const near=detail&&len(sub(c,cameraEye))<330;
 for(let k=0;k<n;k++){
  const a=prev[k],b=prev[(k+1)%n],q=field(15,k);
  tri(crown,a,b,mix([.085,.32,.23],[.45,.63,.22],field(7,k)),.12);
  if(!detail||q<.15)continue;
  const base=mix(mix(a,b,field(16,k)),crown,.16+.69*field(17,k));
  const size=r*(.11+q*.35);
  const point=u=>add(base,[size*.13*u*cos(k),size*u,size*.08*u*sin(id)]);
  const green=mix([.03,.135,.15],[.18,.43,.23],field(18,k));
  if(near){
   rod(point(-.06),point(.69),size*.047,size*.021,'#513d32',0,0,4);
   for(let i=0;i<3;i++)rod(point(.08+.21*i),point(.61+.195*i),size*(.34-.064*i),0,mul(green,.86+i*.22),.06,0,6);
  }else rod(point(-.04),point(1),size*.28,0,green,.07,0,5);
 }
 if(detail&&hue<.54){
  const lip=prev[0],out=norm(sub(lip,c)),across=cross(Y,out);
  const stream=(q,d)=>comb(lip,out,Y,across,r*(.026+.29*q+.12*q*q),-r*3.2*q*q,r*d);
  // Divide at the lip. The finer strands shear away sooner and dissolve
  // into a spray of separate highlights on their way down.
  for(let k=-2;k<=2;k++){
   const width=r*(.018+.024*field(22,k)),end=.79+.21*field(27,k);
   let last=stream(0,k*.045);
   for(let j=1;j<=6;j++){
    const u=j/6,b=stream(end*u,k*(.045+.038*u*u));
    rod(last,b,width*(1-(j-1)/6),width*(1-u),k%2?'#83d4df':'#c2f6f4',.41,0,4);
    last=b;
   }
   if(near){
    const u=(clock*.88+field(24,k))%1;
    const drop=stream(.19+u*.8,k*.083);
    glow(drop,r*.12,'#b2ffff',.33*sin(PI*u));
   }
  }
 }
}
const stones=[];
// Stable rings of debris indexed by absolute longitudinal sector, in both directions.
// A body has the same mesh and spin whether seen on approach or through the rear camera.
if(siege){
 dock.draw();
}else if(!air){
 if(abs(coverZ)<400){
  const radius=6.6*(1-smooth((abs(coverZ)-280)/120));
  stones.push([cover,radius*.93]);
  asteroid(cover,radius,6.28,.09,.42,.16,radius/max(1,len(sub(cover,cameraEye))));
 }
 // Cull against the actual lens before submitting instances to the GPU.
 function drawBody(p,r,id){
  if(abs(p[2])<300+r)stones.push([p,r*.87]);
  const d=sub(p,cameraEye),depth=dot(d,view);
  if(depth< -1.35*r||abs(dot(d,vertical))>depth/lens+1.6*r||
     abs(dot(d,right))>depth*aspect/lens+2*r)return;
  const spin=id%31+(.016+.075*rand(id+311))*(rand(id+733)<.5?-1:1)*clock;
  asteroid(p,r,rand(id*17)*97,spin,rand(id*11),.18+.62*bass,r/max(1,len(d)));
 }
 // Generate in absolute sectors. A higher-priority neighbor owns any
 // contested space even when it is behind the lens or outside the draw range.
 const first=floor(station/32),sectors=mem.sectors??=new Map();
 function candidates(ix){
  if(sectors.has(ix))return sectors.get(ix);
  const group=[],cloud=.5+.5*sin(ix*.14+.8*sin(ix*.27));
  for(let j=0;j<10;j++){
   const id=ix*17+j+753005,rng=k=>rand(id*2.381+k*33.52);
   // Leave long windows below the equatorial band. A few large
   // silhouettes near the lens give scale to the smaller rubble.
   if(j>0&&rng(3)>(j<4?.23:.073)+cloud*(j<4?.56:.6))continue;
   if(j===0&&rng(4)>.51+cloud*.43)continue;
   const z=(ix+rng(1))*32;
   const r=j===0?11+20*rng(2):j<4?5+19*rng(2):j<8?9+33*rng(2):38+72*rng(2);
   const phi=j<4?tau*rng(7):((j%2)*PI+.48*sin(ix*.081)+1.35*(rng(7)-.5));
   const radial=37+r*1.38+(j===0?0:j<4?58*rng(8):92+410*rng(8));
   const [x,y]=route(z-station);
   group.push({id,x:x+cos(phi)*radial,y:y+sin(phi)*radial,z,r,priority:(j===0?2:0)+rng(21)});
  }
  sectors.set(ix,group);
  return group;
 }
 function clearOfNeighbors(body,ix){
  const range=Math.ceil((body.r+134)*1.12/32);
  for(let n=ix-range;n<=ix+range;n++)for(const other of candidates(n)){
   if(other.priority<=body.priority)continue;
   const limit=1.12*(body.r+other.r);
   if((body.z-other.z)**2+(body.x-other.x)**2+(body.y-other.y)**2<limit*limit)return false;
  }
  return true;
 }
 for(const ix of sectors.keys())if(abs(first-ix)>56)sectors.delete(ix);
 for(let ix=first-43;ix<=first+43;ix++)for(const body of candidates(ix)){
  const z=body.z-station,fade=1-smooth((abs(z)-875)/475);
  if(fade<=0)continue;
  body.clear??=clearOfNeighbors(body,ix);
  if(body.clear)drawBody([body.x,body.y,z],body.r*fade,body.id);
 }
 // Ribbon of small tumbling chips. A second scale makes the belt read at planetary distances.
 for(let i=-25;i<=25;i++){
  const index=floor(station/54)+i;
  for(let j=0;j<32;j++){
   const id=index*53+j+5238,k=n=>rand(id*21.53+n);
   const z=(index+k(1))*54-station;
   const span=(k(2)-.5)*1660,h=span*.186+90*sin(index*.21)+180*(k(3)-.5);
   const p=[span,h,z];
   if(span*span+h*h<14800||!visible(p,6))continue;
   const r=(.6+5.7*k(4)**2)*(1-smooth((abs(z)-850)/400));
   if(r<=0)continue;
   drawBody(p,r,id);
  }
 }
}else{
const step=52,sector=floor(station/step);
for(let i=-16;i<=16;i++){
 const idx=sector+i,z=idx*step-station;
 for(let j=0;j<4;j++){
  const id=idx*37+j*31+40000,rng=k=>rand(id*91+k);
  if((j===3&&rng(26)>.25)||(j>0&&rng(28)>.67))continue;
  const radius=j===0?5+9*rng(1):j===1?10+20*rng(1):18+52*rng(1);
  const a=PI*(idx%2===0?0:1)+.75*(rng(2)-.5)+j*2.5;
  const radial=radius*2.8+(j===0?20:j===1?56:121+105*rng(3));
  const c=add(route(z+step*rng(5)),[cos(a)*radial,sin(a)*radial,0]);
  if(!visible(c,radius*4)||abs(c[2])>=780)continue;
  island(c,radius*(1-smooth((abs(c[2])-590)/190)),id,j===0||j===1&&rng(5)>.57);
 }
}
}
// A mining ledge penetrates the rock. Its outer lip supports the
// pressure suits and a folded interceptor in a recessed magnetic cradle.
if(belt&&distance>-165&&distance<570){
 const L=(x,y,z)=>add(pad,[sideSign*x,y,z]);
 const rock=L(0,-10,0);
 stones.push([rock,9.8]);
 asteroid(rock,10.8,1.48,0,.42,.17,10.8/max(1,len(sub(rock,cameraEye))));
 const metal='#525967',black='#181c26',amber='#ff9e26';
 box(L(0,-1.4,0),[10,2.6,6],metal,.09,.41);
 box(L(0,-.1,0),[10.4,.25,6.3],black,.18);
 for(const x of [-4.9,4.9]){
  rod(L(x,-3.8,-2.8),L(x,.22,-2.8),.22,.22,metal);
  box(L(x,.25,-2.8),[.38,.19,.38],amber,1.4);
  glow(L(x,.36,-2.8),.88,amber,.82);
 }
 // One occupied outpost in four. Keep the same occupants on replay
 // and leave the launch sequence independent of the rescue party.
 if(distance<180&&(siteIndex+floor(rand(seed+419)*4))%4===0){
  for(const x of [-3.8,-1.6]){
   const suit='#2353dd',white='#e1edff';
   const H=(dx,y,z=0)=>L(x+dx,y,-1.75+z);
   const wave=sin(t*5+x);
   ball(H(0,1.49),[.49,.69,.36],suit,.44,.42,9);
   box(H(0,1.58,.35),[.77,.93,.42],metal,.32);
   ball(H(0,2.38),[.46,.49,.46],white,.53,.52,10);
   ball(H(0,2.41,-.21),[.42,.32,.34],'#122138',.21,.84,9);
   rod(H(0,1.86),H(0,1.98),.43,.43,amber,.8);
   for(const sign of [-1,1]){
    const elbow=H(.78*sign,2.18+.21*wave*sign);
    const hand=H(sign*(.81+.4*wave),2.87+.17*sign*wave,-.16);
    rod(H(sign*.34,1.78),elbow,.21,.17,suit,.5);
    rod(elbow,hand,.18,.13,white,.47);
    ball(hand,[.17,.21,.16],amber,.66,.3,6);
    rod(H(sign*.23,.21),H(sign*.23,1.14),.19,.23,suit,.46);
    box(H(sign*.23,.15,-.11),[.41,.3,.66],white,.44);
   }
  }
 }
 // Thaw the launch clamps, unfold the fins and burn across the bow.
 const wake=smooth((101-distance)/51),launch=sat((57-distance)/71);
 const ship=L(2.22-26*launch*launch,1.03+2.4*wake+2.4*launch,-.23+35*launch*launch);
 const axes=frame(norm([-sideSign*launch,.24*wake,1]));
 const S=(x,y,z)=>comb(ship,...axes,x,y,z);
 if(distance<21&&distance>6&&energy>.074&&!reduced)mem.intercept=siteIndex;
 const flash=distance<=-6&&mem.intercept===siteIndex;
 if(flash&&distance>-24&&mem.kill!==siteIndex){
  mem.kill=siteIndex;
  sparks.push({origin:world(ship),c:'#ff8631',id:siteIndex+501,kind:1,start:t});
  mem.wreck={p:world(ship),at:t};
 }
 if(mem.kill!==siteIndex){
  headlamp(S,axes[2],0,2.33,.24,45,wake);
  ball(ship,[.96,.7,2.25],metal,.12,.63,axes,10);
  ball(S(0,.41,.64),[.63,.54,.97],black,.16,.84,axes,8);
  for(const side of [-1,1]){
   const tip=S(side*(1.16+1.73*wake),1.29*(1-wake),-.8);
   tri(S(0,0,1.71),tip,S(0,0,-1.78),'#b65435',.21,.5);
   rod(tip,add(tip,mul(axes[2],1.75)),.19,.08,metal,.18);
   const jet=S(side*.54,0,-1.8);
   exhaust(jet,axes,.29,wake,amber,side+7);
  }
  if(distance<6&&distance>-6&&mem.intercept===siteIndex){
   const [x,y,z]=guns[0],gun=primary.P(x*sideSign,y,z);
   rod(gun,ship,.069,.095,primary.tint,1.66,0,6);
   glow(ship,1.9,primary.tint,1.1);
   (crew[0].hot??=[-9,-9,-9,-9])[+(sideSign>0)]=t;
  }
 }
}
if(belt&&mem.wreck){
 const age=t-mem.wreck.at,q=local(mem.wreck.p);
 if(age<1.6){
  glow(q,6,'#ffbf59',1.7*exp(-4*age));
  for(let i=0;i<14;i++){
   const v=[cos(i*7),sin(9*i),rand(i)*2-1],r=.54*(1-age/1.6);
   const pos=add(q,mul(v,(2+8*rand(i+9))*age));
   box(pos,[r,.41*r,r*1.7],i%3?'#49424a':'#ff8b36',i%3?.16:1.22,.3,frame(norm(v),i+age*5));
  }
 }
}
// Dust and fast fragments in world space.
if(!siege)for(let n=-45;n<47;n++){
 const i=floor(station/6)+n,z=i*6-station;
 const falloff=1-smooth((abs(z)-153)/100);
 if(falloff<.001)continue;
 for(let j=0;j<6;j++){
  const id=5000+11*i+j,theta=rand(id)*tau,rho=17.8+rand(id+53)*46;
  const b=add(route(z),[cos(theta)*rho,sin(theta)*rho,0]);
  if(!visible(b,3))continue;
  if(j===0&&!air&&rho>34){
   const r=(.76+rand(id+93)*2.65)*falloff;
   stones.push([b,r*.85]);
   asteroid(b,r,rand(id)*97,clock*.19+id%17,rand(id+23),.2,r/max(1,len(sub(b,cameraEye))));
  }
  else{
   const h=(.016+rand(id+99)*.036)*falloff;
   tri(b,add(b,[h,h,0]),add(b,[-h,h,(.36+hit*.45)*falloff]),air?'#faffcc':'#daeafa',.74+hi*.78);
  }
 }
}
// Pyro-GX. Local +Z points through the nose. The firing solution and
// geometry share hardpoints so muzzle flashes follow roll and pitch.
function muzzle(j,side,inner=false,missile=false){
 if(j&&fleet[j].turret)return fleet[j].turret;
 const [x,y,z]=j?model(j).gun:(missile?pods:guns)[+inner];
 return fleet[j].P(x*side,y,z);
}
// Section profiles are in local coordinates. Keep the hot cores dynamic.
function nozzle(P,side,z,r,roundness=.72){
 const row=[];
 for(let i=0;i<32;i++){
  const angle=i*tau/32,c=cos(angle),s=sin(angle);
  const radius=r*(roundness+(1-roundness)/(abs(c)+abs(s)));
  row.push(P(side*(.796+c*radius),.44+s*radius,z));
 }
 return row;
}
function pyroGX(){
 const P=(x,y,z)=>[x,y,z];
 const alloy='#646d79',edge='#b7bec4',wall='#404753',joint='#212630',dark='#16171e';
 const ring=(a,b,c,e=.14,s=.68)=>{
  for(let i=0;i<a.length;i++){
   const k=(i+1)%a.length;
   quad(a[i],a[k],b[k],b[i],typeof c==='string'?c:c[i],e,s);
  }
 };
 const cap=(row,c,e=.13)=>{
  for(let i=2;i<row.length;i++)tri(row[0],row[i-1],row[i],c,e,.48);
 };
 const seam=(a,b,r=.014,c=joint)=>rod(a,b,r,r,c,.13,.58,10);
 // Quadratic fillets keep the broad flat nose and rolled chines distinct.
 function bevel(points,f,steps){
  const row=[];
  points.forEach((p,i)=>{
   const a=mix(p,points[(i+points.length-1)%points.length],f);
   const b=mix(p,points[(i+1)%points.length],f);
   for(let j=0;j<=steps;j++){
    const u=j/steps;
    row.push(mix(mix(a,p,u),mix(p,b,u),u));
   }
  });
  return row;
 }
 // Aircraft sections: broad pressure deck, tucked waist, dropped keel
 // and a long sloping prow. Keep the canopy sill and deck plates planar.
 function skin(rows,paint){
  for(let j=0;j<rows.length;j++){
   const row=rows[j],n=row.length;
   row.forEach((p,i)=>{
    const tangent=sub(row[(i+1)%n],row[(i+n-1)%n]);
    const axis=sub(rows[min(j+1,rows.length-1)][i],rows[max(0,j-1)][i]);
    shade(p,cross(tangent,axis));
   });
   if(!j)continue;
   const prev=rows[j-1];
   for(let i=0;i<n;i++){
    const k=(i+1)%n;
    softQuad(prev[i],prev[k],row[k],row[i],paint(j,i),.11);
   }
  }
 }
 const shell=[];
 for(const [z,w,y,b] of [[-2.74,.88,.18,-.32],[-2.28,1.29,.39,-.54],[-1.21,1.63,.44,-.72],
  [-.54,1.56,.44,-.78],[.32,1.22,.44,-.82],[.98,1.26,.44,-.84],
  [1.56,1.54,.44,-.81],[1.93,1.51,.44,-.76],[2.68,1.19,.44,-.65],
  [3.24,.85,.44,-.55],[3.56,.66,.28,-.47],[3.89,.47,-.04,-.38],[4.04,.36,-.22,-.33]]){
  const h=y-b;
  const half=[[0,y],[.64*w,y],[.84*w,y-.023*h],[.99*w,y-.24*h],[w,y-.48*h],[.88*w,b+.21*h],[.54*w,b+.07*h],[0,b]];
  shell.push([...half,...half.slice(1,-1).reverse().map(([x,h])=>[-x,h])].map(([x,h])=>P(x,h,z)));
 }
 skin(shell,(j,i)=>j===11||i>=4&&i<=9?wall:alloy);
 cap(shell[0],wall);cap(shell.at(-1),joint);
 // Framed black trapezoidal windshield and triangular side glazing.
 for(const side of [-1,1]){
  const Q=(x,y,z)=>P(x*side,y,z);
  const nose=Q(.62,.468,1.96),brow=Q(.49,1.39,.16),roof=Q(.39,1.29,-.77);
  const sill=Q(1.02,.45,.23),aft=Q(.74,.45,-1.32);
  tri(nose,brow,sill,'#080910',.07,.32);
  quad(brow,roof,aft,sill,'#10101a',.07,.31);
  for(const [a,b] of [[nose,brow],[brow,roof],[roof,aft],[aft,sill],[sill,nose],[sill,brow]])seam(a,b,.038,wall);
  if(side===1){
   const mirror=([x,y,z])=>[-x,y,z];
   quad(nose,mirror(nose),mirror(brow),brow,'#05060b',.06,.26);
   quad(brow,mirror(brow),mirror(roof),roof,'#151f2a',.08,.64);
   quad(roof,mirror(roof),mirror(aft),aft,wall,.15,.64);
   for(const v of [nose,brow,roof])seam(v,mirror(v),.042,alloy);
  }
  for(const contour of [[[.2,2.06],[.86,1.84],[.99,2.12],[.71,2.79],[.2,2.65]],[[.2,2.84],[.63,2.96],[.5,3.2],[.2,3.22]]]){
   const rim=contour.map(([x,z])=>Q(x,.45,z));
   const centre=mul(rim.reduce(add),1/rim.length);
   const lip=rim.map(v=>add(mix(v,centre,.08),[0,.024,0]));
   const inset=rim.map(v=>add(mix(v,centre,.14),[0,.004,0]));
   ring(rim,lip,edge);ring(lip,inset,joint);cap(inset,'#39424f');
  }
  const vent=(z,y)=>Q(1.252+(.46-z)*.355,y,z);
  quad(vent(-.77,.15),vent(.46,.15),vent(.46,-.48),vent(-.77,-.48),dark,.11,.23);
  for(let k=0;k<7;k++){
   const z=.44-k*.19;
   const fin=(q,h)=>add(vent(q,h),[side*.062,0,0]);
   quad(vent(z,.15),fin(z-.055,.14),fin(z-.055,-.46),vent(z,-.48),wall,.16,.7);
   seam(fin(z-.055,.14),fin(z-.055,-.46),.013,alloy);
  }
  // Tapered blade sections, with short returned tips on the upper pair.
  function blade(stations){
   let prev;
   for(const [x,y,back,front,h] of stations){
    const row=bevel([[0,back],[h*.83,back+.09],[h,back+(front-back)*.62],[h*.82,front-.1],[0,front],[-h*.8,front-.11],[-h,back+.13]].map(([dy,z])=>Q(x,y+dy,z)),.23,3);
    if(prev)ring(prev,row,alloy,.135,.84);
    else cap(row,wall);
    prev=row;
   }
   cap(prev,wall);
  }
  blade([[1.27,.087,-1.74,.08,.195],[1.71,-.15,-1.18,.51,.176],[3.85,-1.43,.44,2.24,.115],[3.97,-1.5,.53,2.29,.086]]);
  blade([[.99,.34,-2.59,-1.01,.145],[2.81,1.47,-2.94,-1.66,.105],[2.88,1.56,-2.95,-1.69,.091],[2.76,2.16,-3.04,-1.86,.086],[2.24,2.36,-3.11,-2.14,.055]]);
  // Inset inspection plates follow each wing's changing chord and pitch.
  function plate(map,u,v,a,b){
   const corners=(d,h)=>[map(u+d,a+d,h),map(v-d,a+d,h),map(v-d,b-d,h),map(u+d,b-d,h)];
   const base=corners(0,.012),rim=corners(.015,.032),face=corners(.034,.027);
   ring(base,rim,wall);ring(rim,face,edge);cap(face,'#303946');
  }
  const wing=(u,f,h)=>Q(1.71+2.14*u,.026-1.341*u+h,-1.18+1.62*u+(1.69+.11*u)*f);
  const vane=(u,f,h)=>Q(.99+1.82*u,.485+1.09*u+h,-2.59-.35*u+(1.58-.3*u)*f);
  for(let i=0;i<3;i++)plate(wing,.1+i*.275,.36+i*.275,.15,.81);
  plate(vane,.25,.91,.16,.83);
  // Pale squadron bars stay inside the recessed panels.
  for(let i=0;i<3;i++){
   const u=.164+i*.275,v=u+.13;
   quad(wing(u,.24,.049),wing(v,.24,.049),wing(v,.72,.049),wing(u,.72,.049),edge,.2,.5);
  }
  seam(Q(2.88,1.56,-2.95),Q(2.88,1.56,-1.69),.094,joint);
  seam(Q(2.24,2.36,-3.11),Q(2.24,2.36,-2.14),.062,edge);
  for(const [x,y,z] of guns){
   const shaft=(a,b,r,s,c)=>rod(Q(x,y,a),Q(x,y,b),r,s,c,.14,.76,24);
   const root=x>3?.41:-.51;
   if(x>3){
    for(let i=0;i<4;i++)shaft(root+.22+i*.19,root+.31+i*.19,.184,.184,i===2?'#d2a342':joint);
   }
   shaft(root,z-1.14,.145,.182,wall);
   shaft(z-1.14,z-.97,.19,.124,'#e5ac38');
   shaft(z-.97,z-.42,.108,.097,joint);
   shaft(z-.42,z-.32,.113,.144,wall);
   shaft(z-.32,z-.045,.151,.17,wall);
   shaft(z-.045,z,.17,.168,alloy);
   for(const q of [root+.06,z-1.28,z-.51]){
    const r=q>z-.7?.109:q===root+.06?.148:.181;
    shaft(q,q+.025,r,r+.016,edge);
    shaft(q+.025,q+.083,r+.016,r+.016,joint);
    shaft(q+.083,q+.105,r+.016,r,wall);
   }
   shaft(z,z+.002,.168,.117,edge);
   shaft(z+.002,z-.08,.117,.105,dark);
   shaft(z-.08,z-.081,.105,0,'#050508');
   if(x<3)rod(Q(x,-.2,0),Q(x,y,0),.13,.12,wall);
  }
  for(const [x,y,z] of pods){
   const pod=(a,b,r,s,c)=>rod(Q(x,y,z+a),Q(x,y,z+b),r,s,c,.13,.73,24);
   pod(-1.53,-.43,.19,.235,joint);
   for(let i=0;i<8;i++){
    const radius=u=>.235*sqrt(max(0,1-u*u));
    pod(-.43+i*.05375,-.43+(i+1)*.05375,radius(i/8),radius((i+1)/8),wall);
   }
   pod(-1.54,-1.52,.21,.21,edge);pod(-1.54,-1.55,.185,0,dark);
   rod(Q(x,y,-2.16),Q(x,y+.32,-2.16),.096,.116,wall);
  }
  // Rounded cowls fair into the original diamond-shaped exhaust housings.
  const cowl=[nozzle(P,side,-.68,.012,1)],colors=[];
  for(const [z,r,roundness,c] of [
   [-.76,.225,1,alloy],[-.89,.378,1,alloy],[-1.08,.502,1,alloy],[-1.29,.598,1,alloy],
   [-1.53,.66,.98,alloy],[-1.74,.697,.96,alloy],[-1.89,.71,.92,alloy],
   [-1.918,.699,.92,joint],[-1.956,.701,.91,joint],[-1.98,.721,.91,edge],
   [-2.21,.738,.85,alloy],[-2.25,.745,.84,wall],[-2.285,.738,.82,joint],
   [-2.32,.75,.8,edge],[-2.57,.76,.8,wall],[-2.73,.762,.77,joint],
   [-2.82,.763,.76,wall],[-2.86,.753,.75,joint],[-2.9,.775,.74,edge],
   [-3.055,.775,.72,wall],[-3.09,.747,.72,edge],[-3.09,.665,.72,wall],
   [-3.055,.636,.72,joint],[-2.985,.606,.72,dark]]){
   const row=nozzle(P,side,z,r,roundness);
   cowl.push(row);colors.push(c);
  }
  skin(cowl,j=>colors[j-1]);
  // Worn leading edges, exposed primer and hairline gouges.
  for(let i=0;i<23;i++){
   const u=.08+.81*rand(i+side*102),f=.16+.72*rand(i*93);
   tri(wing(u,f,.052),wing(u+.013,f,.052),wing(u+.04,f-.14*rand(31+i),.054),i%3?edge:joint,.24);
  }
  for(const z of [3.31,3.41,3.51]){
   const h=.44-(z-3.24)*.5;
   seam(Q(.06,h+.02,z),Q(.39,h+.02,z),.022,joint);
  }
  // Cooling slots cut across the exposed crown of each drive.
  for(const z of [-1.47,-1.59,-1.71]){
   const r=.661-(z+1.47)*.18;
   const arc=(a,d)=>Q(.796+sin(a)*r,.44+cos(a)*r,z+d);
   for(let k=-6;k<6;k++){
    const a=k*.105,b=a+.105;
    quad(arc(a,0),arc(b,0),arc(b,-.048),arc(a,-.048),joint,.12,.32);
   }
  }
 }
}
primary.key=mk4?null:"pyro-gx";
if(!mk4)rigid('pyro-gx',p0,primary.axes,pyroGX);
headlamp(primary.P,primary.axes[2],mk4?-.056:-.14,mk4?5.84+offset:4.16,mk4?.166:.225,78);
// Project each hit onto the nearest exposed armor in ship coordinates.
if(!mk4)for(const mark of crew[0].marks||[]){
 const {u,v,side,surface}=mark;
 const spot=(a,r)=>{
  if(surface==='engine'){
   const theta=mark.angle+.32*r*cos(a),z=-1.69+.22*r*sin(a);
   const radius=.713-.15*(z+1.69);
   return primary.P(side*.796+radius*sin(theta),.44+radius*cos(theta),z);
  }
  if(surface==='nose')return primary.P(side*(.32+.27*u+.15*r*cos(a)),.487,2.55+.2*r*sin(a));
  const x=u+.112*r*cos(a),f=v+.155*r*sin(a);
  return primary.P(side*(1.71+2.14*x),.092-1.341*x,-1.18+1.62*x+(1.69+.11*x)*f);
 };
 for(let i=0;i<13;i++){
  const edge=j=>spot(tau*(j%13)/13,.7+.42*rand(j%13+u));
  const a=edge(i),b=edge(i+1),middle=spot(0,0);
  quad(a,b,mix(b,middle,.29),mix(a,middle,.29),'#50392b',.08);
  tri(middle,mix(a,middle,.29),mix(b,middle,.29),'#141317',.08);
 }
 glow(spot(0,0),.64,'#ff6117',exp(-3*(t-mark.at)));
}
for(let i=0;i<4;i++){
 const heat=exp(-max(0,t-hot[i])*2.4);
 if(heat<.025)continue;
 const [x,y,z]=guns[i>>1],side=i%2?1:-1;
 const tip=primary.P(side*x,y,z+.009);
 if(mk4){glow(tip,.54+.57*heat,'#ff681b',heat);continue}
 const temperature=mix([.41,.43,.46],[1,.21+.54*heat,.06],min(1,heat*3.8));
 rod(primary.P(side*x,y,z-.18),tip,.169,.174,temperature,.17+1.19*heat,0,14);
 rod(tip,primary.P(side*x,y,z+.015),.115,0,'#1b1010',.38,0,12);
 glow(tip,.46+.46*heat,'#ff6a19',heat);
}
const boost=abs(crew[0].bank);
const heat=sat(.56+.16*abs(crew[0].bank)+.34*boost+.045*sin(2.7*clock));
function spool(pilot,demand){
 const last=pilot.throttle??demand;
 return pilot.throttle=last+(demand-last)*(1-exp(-dt*(demand>last?8:5)));
}
const thrust=spool(crew[0],heat);
for(const side of [-1,1]){
 const engine=(z)=>mk4?primary.P(.88*side,.19,-3.872+offset+z):primary.P(.796*side,.44,-3.09+z);
 if(mk4){
  rod(engine(.49),engine(.47),.435,.42,'#387eff',1+.5*heat,0,24);
  rod(engine(.47),engine(.46),.325,0,'#d2f7ff',1+.61*heat,0,24);
 }else{
 const outer=nozzle(primary.P,side,-2.985,.606);
 const inner=nozzle(primary.P,side,-2.97,.43);
 const centre=primary.P(.796*side,.44,-2.96);
 for(let i=0;i<outer.length;i++){
  const k=(i+1)%outer.length;
  quad(outer[i],outer[k],inner[k],inner[i],'#375dff',1+.51*heat,0);
  tri(inner[i],inner[k],centre,'#caf3ff',1+.66*heat,0);
 }
 }
 exhaust(engine(-.04),primary.axes,.455,.22+.59*thrust+.21*boost,'#428dff',side,crew[0].bank);
}
// Draw without replacement. A shared seed repeats the same cast on replay.
const chassis=[
 {name:'borer',paint:'#e9a84b',gun:[2.14,-.24,2.33]},
 {name:'relay',paint:'#77c2b6',gun:[1.38,.04,2.14]},
 {name:'hauler',paint:'#b15738',gun:[2.59,.18,1.94]},
 {name:'sentry',paint:'#d3d7da',gun:[1.7,-.62,2.46]},
 {name:'survey',paint:'#8274be',gun:[2.4,0,1.84]}
];
const sortie=a.seed??1337;
if(mem.sortie!==sortie){
 mem.sortie=sortie;
 const ids=chassis.map((_,i)=>i);
 for(let i=ids.length-1;i>0;i--){
  const k=floor(rand(sortie+i*71)*(i+1));
  [ids[i],ids[k]]=[ids[k],ids[i]];
 }
 mem.models=siege?[0,2,3,4]:ids.slice(0,4);
}
const model=j=>chassis[mem.models[j-1]];
function drone(j){
 const sh=fleet[j],{P,tint}=sh,{name,paint,gun}=model(j);
 const black='#171c27',rim='#8791a3',shell='#454f63';
 // Local machinery stays rigid; flight, muzzle position and thrust are live.
 sh.key=name+tint;
 rigid(sh.key,sh.p,sh.axes.map(v=>mul(v,sh.scale)),()=>{
  const block=(p,d,c)=>box(p,d,c,.14,.63);
  const pipe=(a,b,r,s,c,e=.13)=>rod(a,b,r,s,c,e,.68,12);
  const orb=(p,d,c,e=.12)=>ball(p,d,c,e,.73,12);
  const span=name==='hauler'?1.75:name==='relay'?.94:1.3;
  orb([0,0,0],[span,1.12,1.49],shell);
  pipe([0,0,.95],[0,0,1.49],.93,.67,paint);
  pipe([0,0,1.47],[0,0,1.63],.62,.52,black);
  orb([0,0,1.62],[.4,.4,.17],tint,1.55);
  for(const side of [-1,1]){
   const q=(x,y,z)=>[x*side,y,z];
   const [x,y,z]=gun;
   pipe(q(.47,0,-.22),q(x,y,.22),.37,.245,rim);
   pipe(q(x,y,-.18),q(x,y,z-.65),.42,.34,paint);
   pipe(q(x,y,z-.65),q(x,y,z),.23,.18,black);
   pipe(q(x,y,z-.23),q(x,y,z-.08),.257,.252,rim);
   pipe(q(x,y,z),q(x,y,z+.01),.155,0,tint,1.3);
   pipe(q(.73,0,-.42),q(.73,0,-1.56),.61,.46,paint);
   pipe(q(.73,0,-1.56),q(.73,0,-1.77),.5,.39,black);
   pipe(q(.73,0,-1.78),q(.73,0,-1.79),.34,0,tint,1.62);
   if(siege&&j%2===0){
     const tip=q(4.32,.39,-1.01),root=q(.56,.1,.7);
     tri(root,tip,q(.84,-.41,-1.39),paint,.18,.69);
     tri(root,tip,q(1.33,.42,-1.2),rim,.26,.54);
     pipe(tip,q(4.32,.46,-1.5),.23,.13,tint,1.38);
    }
    if(name==='borer'){
    // Industrial jaws with replaceable cutting teeth.
    for(const sign of [-1,1]){
     const elbow=q(1.82,sign*1.41,.35);
     pipe(q(.67,.41*sign,-.6),elbow,.46,.29,paint);
     orb(elbow,[.36,.36,.36],black);
     pipe(elbow,q(1.62,sign*1.54,2.1),.25,.38,shell);
     pipe(q(1.62,sign*1.54,2.1),q(.94,sign*1.02,2.88),.38,.018,rim);
    }
   }else if(name==='relay'){
    for(let k=0;k<12;k++){
     const arc=h=>q(2.19*sin(h),2.19*cos(h),-.52);
     pipe(arc(k*PI/12),arc((k+1)*PI/12),.235,.235,k%3?paint:black);
    }
    pipe(q(0,.8*side,0),q(0,2.22*side,-.52),.25,.13,rim);
    orb(q(2.22,0,-.48),[.44,.49,.78],shell);
   }else if(name==='hauler'){
    block(q(1.39,0,-.04),[1.45,2.56,2.4],paint);
    for(let k=-2;k<=2;k++)block(q(1.42,k*.41,1.2),[1.13,.23,.18],black);
    block(q(1.42,0,-1.29),[1.27,1.95,.3],shell);
    for(let k=-1;k<=1;k++)block(q(1.58,k*.45,-1.46),[.69,.19,.08],tint);
   }else if(name==='sentry'){
    for(const sign of [-1,1]){
     const end=q(2.31,sign*1.79,-.85);
     pipe(q(.43,.37*sign,.02),end,.49,.18,paint);
     pipe(end,q(2.31,sign*1.79,.96),.37,.19,black);
     orb(q(2.31,sign*1.79,.96),[.18,.18,.15],tint,1.3);
    }
   }else{
    pipe(q(.22,.7,0),q(.61,2.37,-.29),.24,.105,rim);
    orb(q(.61,2.37,-.29),[.45,.42,.6],paint);
    block(q(1.73,0,-.24),[1.62,.48,1.86],paint);
    for(let k=0;k<3;k++)pipe(q(1.4+.45*k,0,-.8),q(1.4+.45*k,-1.74+.31*k,-1.68),.28,.071,rim);
   }
  }
 });
 // A swiveling mount covers the rear hemisphere while the pilot
 // continues to fly forward. Start each shot clear of the fuselage.
 const line=norm(sub(p0,sh.p));
 if(crew[j].start!=null?crew[j].useTurret:dot(line,sh.axes[2])<.75){
  const mount=P(0,1.14,-.38);
  const aim=norm(sub(p0,mount));
  const tip=add(mount,mul(aim,1.38*sh.scale));
  ball(mount,[.38,.35,.38],shell,.18,.64,8);
  rod(mount,tip,.16*sh.scale,.1*sh.scale,rim,.17,.74,8);
  sh.turret=tip;
 }
 headlamp(P,sh.axes[2],0,1.87,.25*sh.scale,48);
 const pilot=crew[j],burn=sin(PI*sat((t-(pilot.burn??-20))/1.06))**2;
 const demand=.47+.15*abs(pilot.bank)+.31*burn+.05*sin(2.4*clock+j);
 const power=spool(pilot,demand);
 for(const side of [-1,1]){
  exhaust(P(side*.73,0,-1.8),sh.axes,.35*sh.scale,power,tint,j*3+side,pilot.bank);
 }
}
for(let j=1;j<crew.length;j++)drone(j);
// Salvoes use separate clocks. Missile exhaust and foil remain in sector space.
const burst=(p,c,id,kind)=>sparks.push({origin:world(p),c,id,kind,start:t});
// Render units are four metres. Sweep in the moving hull's own frame
// so a fast round cannot tunnel through an engine between two frames.
function traceHull(ship,a,b,moving){
 const project=(p,pose)=>pose.axes.map(axis=>dot(sub(world(p),pose.center),axis)/ship.scale);
 const pose={axes:ship.axes,center:world(ship.p)};
 const start=project(a,moving&&ship.previous||pose),end=project(b,pose);
 const shift=ship.key===null?offset:0;
 start[2]-=shift;end[2]-=shift;
 const dir=sub(end,start),near=add(start,mul(dir,sat(-dot(start,dir)/max(1e-9,dot(dir,dir)))));
 if(dot(near,near)>49)return null;
 const hit=hullTrace(ship.key,start,end,.05/ship.scale);
 if(!hit)return null;
 const point=[hit.p[0],hit.p[1],hit.p[2]+shift];
 return {u:hit.u,point,normal:hit.normal,at:ship.P(...point)};
}
function obstruction(a,b){
 if(siege)return dock.trace(a,b);
 if(!belt)return null;
 let first=null;
 for(const [center,r] of stones){
  const hit=stoneHit(a,b,center,r);
  if(hit&&(!first||len(sub(hit,a))<len(sub(first,a))))first=hit;
 }
 return first;
}
function impact(j,hit,tint,id,heavy){
 const k=crew[j],axes=hit.normal;
 k.contact={at:t,axes,point:hit.point,tint,heavy};
 if(!j){
  const marks=k.marks??=[];
  marks.push({at:t,point:sub(hit.point,[0,0,offset]),side:axes[0]<0?-1:1,u:.23+.52*abs(axes[0]),v:.45+.22*axes[2],
   surface:abs(axes[0])>.57?'wing':axes[2]<0?'engine':'nose',angle:axes[0]});
  if(marks.length>7)marks.shift();
 }
 burst(hit.at,tint,id,heavy?1:0);
}
for(let j=0;j<crew.length;j++){
 const k=crew[j],sh=fleet[j],tint=sh.tint;
 if(k.flare&&t-k.dodge>.24){burst(sh.p,'#ffbd62',j*79+k.salvo,2);k.flare=false}
 if(k.start==null)continue;
 const age=t-k.start-k.wind,target=fleet[k.target];
 if(j?sh.p[2]>-9:target.p[2]<7){k.start=null;k.beam=null;continue}
 const missile=k.mode===2,laser=k.mode===0;
 const gun=muzzle(j,k.side,false,missile);
 if(!j&&age>=0&&laser)k.hot[+(k.side>0)]=k.start+k.wind;
 if(age<0){
  const q=smooth(1+age/k.wind);
  glow(gun,.74+1.02*q,tint,.42+q+.77*(1-q)**5);
  if(q>.15)ball(gun,[.105*q,.105*q,.105*q],'#fffbdd',1.62,0,6);
  continue;
 }
 if(laser){
  if(age<.19){
   const dir=k.beam?.dir||norm(sub(local(k.prediction),gun));
   const far=add(gun,mul(dir,700));
   const strike=traceHull(target,gun,far,false);
   const wall=obstruction(gun,strike?.at||far);
   const end=wall||strike?.at||far;
   const normal=!wall&&strike?.normal;
   if(wall&&!k.beam?.wall)burst(wall,tint,k.salvo,0);
   if(normal&&!k.beam?.normal)impact(k.target,strike,tint,j*83+k.salvo,false);
   k.beam={dir,normal,wall};
   const f=sin(PI*age/.19);
   // A hot axial stripe rides the camera-facing side of the beam.
   const axis=norm(sub(end,gun)),view=sub(mem.eye,gun);
   const lift=mul(norm(sub(view,mul(axis,dot(axis,view)))),.088*f);
   rod(gun,end,.089*f,.082*f,tint,1.27,0,7);
   rod(add(gun,lift),add(end,lift),.037*f,.029*f,'#fffde9',1.85,0,5);
   glow(gun,1.7,tint,f);
   if(normal)glow(end,2.5,tint,.68*f);
  }else{k.start=null;k.beam=null}
 }else{
  const rounds=missile?1:k.rounds;
  // The pilot corrects once between groups, leaving the Pyro a chance
  // to slip successive rounds. A crossing wingman interrupts the burst.
  const split=j&&rounds>=7?4:0;
  const due=k.round*k.spacing+(split&&k.round>=split?.15:0);
  if(dt>0&&k.round<rounds&&age>=due){
   if(j&&!clearLane(j)){k.start=null;continue}
   if(split&&k.round===split){
    k.aimVelocity=target.velocity;
    k.prediction=world(sub(target.p,mul(k.aimVelocity,age)));
   }
   const omega=k.side*(k.round%2?-1:1);
   const launch=muzzle(j,omega,!!(k.round&2),missile);
   const duration=(missile?.74:.15)+len(sub(launch,target.p))*(missile?.004:.0012);
   // Tracers keep their launch solution in world space. Only missiles steer.
   const aim=missile?null:j?add(k.prediction,mul(k.aimVelocity,age+duration)):
    world(add(target.p,mul(target.velocity,duration)));
   if(j&&aim){
    // Adjacent rounds share a small tracking error. The next pair
    // walks across the target instead of drilling the exact same point.
    const phase=k.salvo*71+j*19+floor(k.round/2);
    const spread=min(3.8,len(sub(target.p,launch))*.118)*sqrt(rand(phase));
    const angle=tau*rand(phase+17);
    aim[0]+=spread*cos(angle);aim[1]+=spread*sin(angle);
   }
   fireballs.push({source:world(launch),aim,target:k.target,start:t,life:duration,tint,missile,omega,decoy:missile&&rand(j*51+k.salvo)>.38,seed:k.salvo*7+j,trail:[]});
   if(!j&&!missile)k.hot[+(omega>0)+2*Number(!!(k.round&2))]=t;
   glow(launch,1.3,tint,1.3);k.round++;
  }
  if(k.round>=rounds)k.start=null;
 }
}
for(let i=fireballs.length-1;i>=0;i--){
 const f=fireballs[i],u=(t-f.start)/f.life,start=local(f.source);
 const dest=f.missile?fleet[f.target].p:local(f.aim);
 const arc=r=>!f.missile?mix(start,dest,r):add(mix(start,dest,r),[f.omega*6*sin(r*PI)+(f.decoy?f.omega*7*smooth((r-.52)*2.1):0),3.8*sin(r*PI*2),0]);
 // A decoy or a miss releases guidance. Keep the last inertial velocity.
 if(f.missile&&u>=1&&!f.coast){
  f.coast={origin:world(arc(1)),slope:mul(sub(arc(1),arc(.98)),50)};
 }
 const p=f.coast?add(local(f.coast.origin),mul(f.coast.slope,u-1)):arc(u);
 const before=f.previous?local(f.previous):start;
 const dir=norm(f.coast?f.coast.slope:sub(p,arc(u-.016)));
 const hit=t>f.start&&dt>0?traceHull(fleet[f.target],before,p,true):null;
 const wall=obstruction(before,hit?mix(before,p,hit.u):p);
 if(wall||hit){
  if(wall)burst(wall,f.tint,f.seed,0);
  else impact(f.target,hit,f.tint,f.seed,f.missile);
  fireballs.splice(i,1);continue;
 }
 f.previous=world(p);
 const ray=sub(p,cameraEye),depth=dot(ray,view);
 const outside=depth< -6||abs(dot(ray,right))>depth*aspect/lens+6||abs(dot(ray,vertical))>depth/lens+6;
 if(u>1&&(outside||depth>1200)){
  fireballs.splice(i,1);continue;
 }
 if(f.missile){
  const rear=add(p,mul(dir,-1.25));
  rod(p,rear,.09,.17,silver,.31,.36);rod(p,add(p,mul(dir,.47)),.13,0,gold,.57,.51);
  const fin=norm(cross(dir,abs(dir[1])<.9?[0,1,0]:[1,0,0]));
  for(const axis of [fin,cross(dir,fin)])for(const side of [-1,1]){
   tri(add(rear,mul(dir,.56)),rear,add(rear,mul(axis,.37*side)),silver,.45,.56);
  }
  rod(rear,add(rear,mul(dir,-.82)),.14,.014,'#fff0b4',1.7,0,6);
  glow(rear,1.5,'#ffae3e',1.46);
  let prev=rear;
  if(f.at!=null&&abs(t-f.at)>.2)f.trail.length=0;
  if(!f.trail.length||t-f.at>.023){f.trail.unshift(world(rear));f.at=t}
  if(f.trail.length>32)f.trail.pop();
  for(let n=1;n<f.trail.length;n++){
   const q=local(f.trail[n]),r=.13*(1-n/f.trail.length);
   rod(prev,q,r,.78*r,n<4?'#ff984c':'#c6b4a8',n<4?1.24:.44,0,4);prev=q;
  }
 }else{
  // Keep the projectile compact even across a long engagement.
  const fade=1-smooth((depth-680)/520);
  const tail=arc(max(0,u-min(.19,4.8/max(.01,len(sub(dest,start))))));
  const neck=mix(p,tail,.18);
  rod(tail,neck,.009*fade,.109*fade,f.tint,1.42*fade,0,6);
  rod(neck,p,.107*fade,.055*fade,'#fff6ce',1.78*fade,0,6);
  glow(p,.85,f.tint,1.06*fade);
 }
}
// Anchor a compact shield ripple to the actual contact, including wings.
for(let j=0;j<crew.length;j++){
 const k=crew[j],fx=k.contact;
 if(!fx)continue;
 const age=(t-fx.at)/(fx.heavy?.56:.34);
 if(age>=1){k.contact=null;continue}
 const sh=fleet[j],normal=norm(comb([0,0,0],...sh.axes,...fx.axes));
 const r=norm(cross(abs(normal[1])>.93?[1,0,0]:Y,normal)),v=cross(normal,r);
 const origin=sh.P(...fx.point),size=.12+(fx.heavy?2.6:1.68)*(1-(1-age)**2);
 const spot=q=>add(origin,add(mul(r,size*cos(q)),mul(v,size*sin(q))));
 const power=(1-age)**1.5*(reduced?.42:1);
 glow(origin,3.4,fx.tint,1.45*power);
 glow(origin,1.36,'#fffbea',1.86*power);
 const color=mul(hostile(j)?[1,.49,.21]:[.18,.81,1],power);
 for(let i=0;i<24;i++){
  const q=i*tau/24;
  if(i%6===0&&age>.25)continue;
  rod(spot(q),spot(q+tau/24),.054*power,.038*power,color,1.6,0,4);
  if(i%3===0)glow(spot(q),.69,sh.tint,.35*power);
 }
}
for(let i=sparks.length-1;i>=0;i--){
 const fx=sparks[i],p=local(fx.origin),foil=fx.kind===2,big=fx.kind===1,age=t-fx.start,u=age/(foil?1.52:big?.68:.33);
 if(u>=1){sparks.splice(i,1);continue}
 if(!foil)glow(p,(big?5.6:1.94)*(1+u),fx.c,(1-u)**2*(reduced?.45:1.16));
 for(let j=0;j<(foil?36:big?28:10);j++){
  const v=fx.id*33+j,r=rand(v*13),angle=r*tau;
  const dir=[cos(angle),sin(angle),rand(v+34)-.5];
  const d=(foil?12:big?6:2.5)*(1-(1-u)**3)*(.23+rand(v*77)*.8);
  const q=add(p,mul(dir,d));
  const d2=add(q,mul(dir,(foil?1.5:.89)*(1-u)));
  rod(q,d2,.044*(1-u),.011,foil?'#f9f4e6':gold,1.28,0,3);
  // Overlapping flares should still resolve as separate points.
  if(foil||j%3===0)glow(q,(foil?.67:1.14)*(1-u),fx.c,foil?(.16+.14*hi)*(.5+.5*r):.57+.32*hi);
 }
}


// The dock is generated in longitudinal bays. The same cross sections drive
// the hull, pilots, tracking camera and weapon visibility. No audio in layout.
function vespera(){
 const steel='#65748a',tile='#a8b3bd',bone='#d5c8ad',rust='#c96a35',carbon='#273345',dark='#111a2b';
 const ice='#77dfff',amber='#ff9b42',hot='#fff0b8',blue='#2f96ff';
 const sides=[-1,1],base=sector*span,random=i=>rand(seed*3.7+i*5.13);
 const turn=sector%2?-1:1;
 function section(s){
  const n=floor(s/span),u=s-n*span,k=n*83,hand=n%2?-1:1;
  const enclosed=u>=896&&u<1728;
  const bow=beat(u,40,630,1760,2420);
  const room=beat(u,1056,1216,1344,1504);
  const canyon=beat(u,128,448,1710,2000);
  const basin=n%3===1?beat(u,118,413,1585,1830):0;
  const drydock=n%3===2?beat(u,142,469,1480,1850):0;
  const drift=sin(u*.008+random(k)*tau)*25+sin(u*.015+random(k+1)*tau)*9;
  const x=hand*bow*(drift+(n%3===1?21*sin(.007*u):0))*(1-.78*room);
  const y=bow*(7*sin(u*.012+random(k+17)*tau)-7);
  const w=38+48*basin+9*drydock+room*(n%3===1?60:35)+12*(1-canyon)+5*bow*sin(.012*u)
   +beat(u,1770,1880,2010,2090)*23;
  const roof=43+room*11+23*basin;
  return {u,x,y,w,roof,enclosed,bottom:-35-24*room-78*(1-canyon)-36*basin,top:8+68*canyon-29*beat(u,1728,1890,1970,2060)+drydock*44,
   flight:y+123*(1-smooth((u-12)/490))+123*smooth((u-1840)/523)};
 }
 function path(s,z){
  const a=section(s);
  return [a.x,a.flight,z];
 }
 const gunSection=section(base+1960);
 const relay=[gunSection.x+turn*45,gunSection.y+19+94*(1-smooth((along-1040)/480)),1960-along];
 // A ray can meet the sides, floor or bridge before it reaches a pilot.
 const hasBeam=(u,n)=>n%3===0?(u<19||u>22):n%3===1?u%3!==0:true;
 function blocked(q){
  const s=q[2]+station,c=section(s),x=abs(q[0]-c.x),y=q[1]-c.y;
  if(c.u<128||c.u>2120)return false;
  if(c.u>=529&&c.u<=551&&abs(y-15)<3)return true;
  return y<c.bottom+1||(x>c.w-4&&y<c.top)||
   (c.enclosed&&y>c.roof-2&&(x>c.w-13||
    (hasBeam(Math.round(c.u/bay),floor(s/span))&&abs((c.u%64)-32)>21)));
 }
 function trace(a,b){
  const steps=Math.ceil(len(sub(b,a))/3);
  for(let i=1;i<=steps;i++){
   const p=mix(a,b,i/steps);
   if(blocked(p)){
    let lo=(i-1)/steps,hi=i/steps;
    for(let j=0;j<5;j++){
     const v=(lo+hi)*.5;
     if(blocked(mix(a,b,v)))hi=v;else lo=v;
    }
    return mix(a,b,lo);
   }
  }
  return null;
 }
 function camera(hero,forward){
  const q=along,calm=reduced?.23:1;
  const overhead=beat(q,961,1140,1480,1670)*(reduced?.62:1)*(story?1:.12);
  const flank=!story&&!reduced?beat(q,643,836,1330,1610):0;
  const reveal=reduced?0:beat(q,1970,2285,2340,2710)*(story?1:.34);
  const glance=beat(q,0,40,215,410)+beat(q,1650,1740,1940,2050);
  const wide=beat(q,1930,2130,2440,2720);
  const yaw=2.96*reveal+turn*.57*flank+.19*calm*sin(station*.004)+turn*.16*glance;
  const reach=27+6*wide+6*overhead+13*reveal+3*cos(station*.009)*calm;
  const aft=route(-reach*cos(yaw));
  const eye=[aft[0]+reach*sin(yaw)+1.8,aft[1]+6.5-20*overhead+11*wide,aft[2]];
  // In portrait, put the camera on the gun-to-ship axis. Pulling the
  // lens back alone kept the wings in view but lost the target off screen.
  const portrait=smooth((1.12-p.width/max(1,p.height))/.68);
  if(story&&portrait){
   const stationView=portrait*beat(q,1610,1750,1860,1940);
   const offset=(hero[0]-relay[0]+5*turn)*reach/max(76,relay[2]-26);
   eye[0]+=(hero[0]+offset-eye[0])*stationView;
   eye[0]+=turn*14*portrait*(1-smooth((q-21)/195));
  }
  const lead=route(38);
  const aim=mix(hero,lead,.24*(1-reveal)*(1-.7*flank));
  aim[1]+=2.2+10.4*overhead+1.3*wide+1.2*glance;
  aim[0]+=turn*2.1*glance-1.35+.9*forward[0];
  if(ambush>0){
   const target=add(hero,mul(norm(sub(relay,hero)),22));
   aim[0]+=ambush*(target[0]-hero[0])*.48;
   aim[1]+=ambush*(target[1]-hero[1])*.45;
  }
  const bank=.075*calm*sin(station*.013)*(1-reveal);
  return {eye,aim,up:[bank,1,0],fov:52+10*overhead+6*wide+portrait*(5+7*ambush)};
 }
 function structure(id){
  const start=id*bay,u=(id%bays+bays)%bays,z=start-station,n=floor(id/bays);
  const rng=i=>random(id*163+i);
  const inside=u>=14&&u<27,city=u>=2&&u<33;
  const copper=n%3===1?'#d9aa57':n%3===2?'#739a99':rust;
  const hull=(p,size,c=steel,axes)=>box(p,size,c,station,-10,axes);
  const girder=(a,b,w,d,c)=>{
   const delta=sub(b,a);
   hull(mix(a,b,.5),[w,d,len(delta)],c,frame(norm(delta)));
  }
  const light=(p,size,c)=>box(p,size,c,1.42,.04);
  const at=(v,side=1)=>{
   const a=section(start+v);
   return (x,y)=>[a.x+side*(x+a.w),a.y+y,z+v];
  };
  const center=section(start+32);
  // Seam vertices are identical for neighbouring bays, including on bends.
  function strip(a,b,side,c){
   for(let h=0;h<64;h+=32){
    const one=section(start+h),two=section(start+h+32);
    const pt=(k,f,d)=>[k.x+side*f(k)[0],k.y+f(k)[1],z+d];
    quad(pt(one,a,h),pt(one,b,h),pt(two,b,h+32),pt(two,a,h+32),c,station,-10);
   }
  }
  if(city){
   strip(k=>[-k.w,k.bottom],k=>[k.w,k.bottom],1,steel);
   for(const side of sides){
    strip(k=>[k.w,k.bottom],k=>[k.w,k.top],side,u%4?steel:tile);
    strip(k=>[k.w,k.top],k=>[k.w+118,k.top],side,tile);
    strip(k=>[k.w+118,k.top],k=>[k.w+118,k.bottom-50],side,carbon);
    strip(k=>[k.w-9,k.bottom],k=>[k.w,k.bottom+10],side,carbon);
    const at0=at(0,side),at1=at(64,side);
    // Trunk ducts, service catwalks and recessed work lights.
    for(const d of [0,1,2]){
     const h=-19+2*d;
     rod(at0(-1,h),at1(-1,h),.9,.9,d===0?copper:carbon,.16,.5,6);
    }
    const pier=at(32,side);
    const t=center.top,b=center.bottom;
    hull(pier(-1,(t+b)/2),[4,t-b,6],u%3?carbon:copper);
    hull(pier(-2,-11),[3,1.6,59],dark);
    for(let m=0;m<4;m++){
     const P=at(8+16*m,side),h=6+10*rng(m+side*21);
     hull(P(-.6,h),[2,10,12],rng(45+m)<.3?tile:carbon);
     light(P(-1.7,h-1.8),[.2,.53,8],m===2?amber:ice);
     light(P(-3.58,-10.73),[.21,.34,9],m===2?amber:ice);
     if(m%2===0)glow(P(-3.8,-10.7),1.8,ice,.51);
    }
    for(const m of [0,1]){
     const P=at(14+33*m,side);
     hull(P(23,t+3),[36,6,24],m?steel:carbon);
     const roofType=rng(127+side*31+m);
     if(roofType<.42){
      for(let j=0;j<3;j++){
       const v=16+j*8;
       rod(add(P(v,t+7),[0,0,-11]),add(P(v,t+7),[0,0,11]),3.3,3.3,j===1?copper:steel,.15,.68,8);
       for(const sign of sides)rod(add(P(v,t+7),[0,0,11*sign]),add(P(v,t+7),[0,0,11.5*sign]),3.31,0,dark,.18,.41,8);
      }
     }else if(roofType>.74){
      hull(P(17,t+9),[13,6,14],tile);
      hull(P(17,t+13),[10,2,12],dark);
      light(P(10,t+10),[1,1,9],amber);
     }
     if((!inside||m===1)&&rng(44+m+side*7)>.23){
      const height=5+49*rng(60+side*4+m);
      hull(P(49,t+height*.5),[18,height,20],rng(75+side)>.5?bone:steel);
      hull(P(49,t+height),[21,3,18],carbon);
      if(height>24){
       hull(P(49,t+height-9),[20,6,22],copper);
       hull(P(49,t+height-9),[21,3,23],dark);
       light(P(38.4,t+height-9),[.24,.65,16],ice);
       for(const d of sides)rod(P(49+d*7,t+height),P(49+d*7,t+height+10),.46,.14,tile,.17,.4,5);
      }
      light(P(49,t+height+1.65),[9,.5,2],amber);
      rod(P(49,t+height),P(49,t+height+16),.82,.25,carbon,.25,.6,5);
     }
    }
    // Recessed locks, external heat exchangers and trusses give the bays
    // a different silhouette even with the texture completely removed.
    const kind=floor(rng(91+side)*4);
    if(kind===0||kind===2){
     const h=kind===0?2:23;
     hull(pier(-1.7,h),[3.2,13,28],carbon);
     hull(pier(-3.4,h),[.7,11,24],dark);
     for(let i=-4;i<=4;i++)hull(at(32+i*2.5,side)(-3.92,h),[1,10,1.13],i%3===0?copper:steel);
     for(const k of sides)light(at(32+k*14,side)(-3.7,h),[.42,8,.51],kind===2?amber:ice);
    }else{
     for(const k of sides){
      const e=at(32+k*23,side);
      girder(pier(-2.4,-9),e(-2.4,22),2.3,3.6,kind===1?steel:bone);
      hull(e(-1.6,21),[4,4,6],copper);
     }
    }
    if(t>29){
     const h=29+rng(57)*2;
     girder(at0(-2,h),at1(-2,h),2.2,3,carbon);
     for(const k of [9,16,45,52]){
      const P=at(k,side);
      hull(P(-2.1,h),[4,4.9,4],tile);
      light(P(-4.24,h),[.35,1.3,2],amber);
     }
    }
    if(!inside&&t>32&&u%3!==0){
     const h=t-15;
     hull(pier(-4,h),[9,9,26],carbon);
     hull(pier(-7,h+4),[5,4,22],copper);
     for(let i=-3;i<=3;i++)light(at(32+i*3,side)(-8.6,h),[.25,.9,2.4],ice);
    }
    if(inside){
     // A continuous stringer borders an open skylight. Deep transverse
     // beams cast moving bars of shade on the lining below.
     strip(k=>[k.w,k.roof],k=>[k.w-13,k.roof],side,bone);
     strip(k=>[k.w-13,k.roof],k=>[k.w-13,k.roof+7],side,carbon);
     strip(k=>[k.w-13,k.roof+7],k=>[k.w,k.top],side,steel);
     const top=section(start).roof;
     if(!hasBeam(u,n)){
      // Twin illuminated rails span the sides of the long observation well.
      girder(at0(-11,top),at1(-11,section(start+64).roof),5,4,dark);
      girder(at0(-13,top-2),at1(-13,section(start+64).roof-2),1,1,copper);
     }
     girder(at0(-2,top-16),at0(-15,top),6,5,copper);
     light(at0(-5,top-10),[2,2,2],amber);
    }
   }
   if(inside&&hasBeam(u,n)){
    const c=section(start);
    if(n%3===2){
     // In the shipbuilding district the ribs of an unfinished hull arch
     // over the lane, while its keel remains open to space.
     for(const side of sides){
      const point=(x,y)=>[c.x+side*x,c.y+y,z];
      girder(point(c.w-2,-26),point(c.w-9,28),5,7,steel);
      girder(point(c.w-9,28),point(9,c.roof),5,7,copper);
      for(let j=-1;j<3;j++)light(point(c.w-11,9*j),[1,4,2],amber);
     }
    }
    hull([c.x,c.y+c.roof+3,z],[2*c.w,7,19],carbon);
    hull([c.x,c.y+c.roof+6,z],[2*c.w-8,9,9],tile);
    for(const side of sides)light([c.x+side*(c.w-17),c.y+c.roof-.7,z],[5,.55,12],ice);
    if(u===14||u===26||u===19){
     hull([c.x,c.y+c.roof+8,z],[2*c.w+18,16,7],copper);
     light([c.x,c.y+c.roof+1,z-4],[2*c.w-13,1,1],hot);
    }
   }
   // Landing lights trace the curve along the deck. The guide stripe is
   // broken at the maintenance pits rather than painted across them.
   if(u%4!==0)for(const side of sides){
    const p=(a,x)=>[a.x+x*side,a.y+a.bottom+.21,0];
    for(let k=0;k<64;k+=32){
     const a=section(start+k),b=section(start+k+32);
     const A=x=>add(p(a,x),[0,0,z+k]),B=x=>add(p(b,x),[0,0,z+k+32]);
     quad(A(13),A(14.3),B(14.3),B(13),copper,.38,.35);
     quad(A(16),A(16.31),B(16.31),B(16),ice,1.2,.12);
    }
   }
   if(u===8){
    const c=section(start+28),p=h=>[c.x,c.y+h,z+28];
    hull(p(15),[c.w*2+9,5.6,21],copper);
    hull(p(15),[c.w*2+5,3,22],dark);
    light([c.x,c.y+15,z+16.8],[c.w*2,.45,.3],amber);
   }
  }
  // Véspera's external keel and the stepped jaws of its building slips.
  for(const side of sides){
   const x=center.x+side*196,y=center.y;
   hull([x,y-74,z+32],[226,77,65],u%5?steel:tile);
   for(let k=0;k<3;k++){
    const h=18+70*rng(83+side*14+k),fx=x+side*k*35;
    hull([fx,y-37+h*.5,z+30],[33,h,56],k===1?carbon:steel);
    if(k===0){
     hull([fx,y+h-36,z+31],[27,4,46],carbon);
     for(let i=0;i<4;i++)hull([fx,y+h-33,z+17+i*9],[22,3,5],steel);
     light([fx-side*17,y+h-47,z+30],[.4,1,38],u%3?ice:amber);
    }
   }
   if(u%4===0){
    const a=[x+side*99,y-55,z],b=[x+side*132,y+148,z],c=[x+side*74,y+216,z];
    girder(a,b,39,54,steel);girder(b,c,36,54,tile);
    // Paired actuators and a trunnion make the angular jaw read as a
    // piece of machinery, with an open shadow line under the pressure pad.
    for(const sign of sides){
     const offset=[-side*19,0,sign*25];
     rod(add(a,offset),add(b,offset),6,6,carbon,.16,.57,8);
     rod(add(b,offset),add(c,offset),5,5,copper,.18,.62,8);
     const hub=d=>add(b,[0,0,sign*d]);
     rod(hub(24),hub(36),24,19,carbon,.14,.75,12);
     rod(hub(36),hub(37),18,0,tile,.29,.58,12);
     rod(hub(37),hub(38),9,0,copper,.45,.4,12);
    }
    for(const j of [.41,.52,.63,.74]){
     const pt=mix(a,b,j);
     hull(pt,[46,7,62],carbon);
     light(add(pt,[-23.2*side,0,0]),[.8,1,46],amber);
    }
    hull(c,[51,23,68],copper);
    hull(add(c,[0,13,0]),[44,5,61],carbon);
    for(let j=-2;j<=2;j++)hull(add(c,[0,17,j*12]),[39,4,7],steel);
    for(let k=-1;k<=1;k++)light(add(c,[-26*side,2,17*k]),[1,3,10],ice);
   }
  }
 }

 // Three eccentric arcs cross the far side of the orbital basin. Their
 // kilometres of ribs are represented at a reduced distance in the far field.
 function horizon(){
  for(let band=0;band<3;band++){
   const r=2280-band*365,bank=.52+band*.32+random(band)*.15;
   const center=[-450+band*340,1050+band*300,2830+band*365];
   const point=(a,h,b)=>add(center,[(r+h)*cos(a),sin(a)*(r+h)*sin(bank)+b*cos(bank),sin(a)*(r+h)*cos(bank)-b*sin(bank)]);
   for(let j=0;j<88;j++){
    if((j+20*band)%88>72||(j+band*12)%88===64)continue;
    const a=tau*j/88,b=a+tau/88,m=(a+b)*.5;
    const p=(h,d)=>point(a,h,d),q=(h,d)=>point(b,h,d);
    const slab=(h,d,l,f,c)=>quad(p(h,d),p(l,f),q(l,f),q(h,d),c,0,-11);
    slab(-88,22,80,22,j%4?steel:tile);
    slab(80,22,80,-47,carbon);slab(-88,22,-88,-47,carbon);
    slab(-88,-47,80,-47,tile);
    for(let k=-1;k<=1;k++)slab(k*51-5,23,k*51+7,23,k?dark:rust);
    if(j%2===0){
     const axes=frame(norm(sub(q(0,0),p(0,0))));
     box(point(m,-103,29),[103,116,50],steel,0,-11,axes);
     rod(point(m,-80,0),point(m,-244,82),34,16,bone,.09,.3,5);
     box(point(m,-232,78),[55,43,69],carbon,0,-11,axes);
     glow(point(m,-235,115),18,amber,.85);
    }
   }
  }
 }
 // A bruised carrier. The double chevron wraps over the bow. A third
 // engine is dark; the other two can be followed through the roof slots.
 function carrier(pos){
  const p=(x,y,z)=>add(pos,[x,y,z]);
  const panel=(a,b,c,d,color)=>quad(a,b,c,d,color,-pos[2],-12);
  const rect=(x,y,z,w,h,d,c)=>box(p(x,y,z),[w,h,d],c,-pos[2],-12);
  const lamp=(x,y,z,w,h,d,c)=>box(p(x,y,z),[w,h,d],c,1.38,.22);
  const profile=(z,w,h)=>[[-.71,-1],[.71,-1],[1,-.44],[1,.49],[.69,1],[-.69,1],[-1,.49],[-1,-.44]].map(([x,y])=>p(x*w,y*h,z));
  let last;
  for(const [z,w,h,c] of [[-89,27,13],[-54,31,16,steel],[-30,23,13,bone],[23,20,11,carbon],[59,25,10,tile],[89,15,7,steel],[100,6,4,bone]]){
   const row=profile(z,w,h);
   if(last)for(let k=0;k<8;k++)panel(last[k],last[(k+1)%8],row[(k+1)%8],row[k],k===2||k===6?carbon:c);
   else for(let k=2;k<8;k++)tri(row[0],row[k-1],row[k],dark,.15);
   last=row;
  }
  rect(0,0,99,12,8,2,bone);
  headlamp(p,[0,0,1],0,101.1,1.3,0);
  rect(0,-13,-1,12,4,98,steel);
  rect(0,-15,-3,7,2,86,carbon);
  for(let j=0;j<8;j++)lamp(0,-16.1,-40+j*10,4,.35,1,ice);
  for(const j of [-1,1]){
   for(let k=0;k<4;k++){
    rect(j*19,-10,-67+k*15,5,7,11,steel);
    rect(j*19,-14,-67+k*15,4,1,7,dark);
   }
   for(let k=-1;k<=1;k++)rect(j*31,2,-60+k*10,3,16,4,k?steel:rust);
  }
  for(const side of sides){
   rect(side*21,0,-11,7,9,107,carbon);
   rect(side*26,0,-57,8,13,45,steel);
   for(let i=0;i<19;i++){
    lamp(side*24.6,.7,i*5-51,.31,1,3,i%3?hot:ice);
    lamp(side*12,-13.3,i*5-61,1.4,.48,3,hot);
   }
   for(const i of [0,1]){
    const z=32+i*13;
    quad(p(0,-11.49,z+5),p(side*16,-11.49,z-4),p(side*16,-11.49,z+3),p(0,-11.49,z+12),rust,.76,.28);
    panel(p(0,11.49,z+5),p(side*16,11.49,z-4),p(side*16,11.49,z+3),p(0,11.49,z+12),rust);
   }
   for(let i=0;i<6;i++)rect(24*side,-6,-70+i*9,8,5,6,i%3?steel:rust);
  }
  rect(0,16,-40,17,12,42,steel);rect(0,24,-48,29,5,16,bone);
  lamp(0,24,-56.2,22,1,.5,ice);
  for(let i=-1;i<=1;i++){
   const x=17*i,y=i?-3:3;
   rod(p(x,y,-82),p(x,y,-99),9,7,carbon,.13,.62,12);
   rod(p(x,y,-99),p(x,y,-100),7,5.7,tile,.19,.42,12);
   rod(p(x,y,-100),p(x,y,-100.2),5.7,0,i?ice:dark,i?1.8:.04,0,12);
   if(i){
    exhaust(p(x,y,-100.3),[[1,0,0],Y,[0,0,1]],5.6,.64,blue,i);
   }else{
    for(let n=0;n<9;n++){
     const life=(clock*.62+n/9)%1;
     glow(p(3*sin(n*21),y+life*4,-102-life*24),2*(1-life),amber,.83*(1-life));
    }
   }
  }
 }
 function skiff(p,d,side,size){
  const axes=frame(norm(d),.16*sin(p[2]*.009+clock*.55)),color=side>0?ice:amber;
  const P=(x,y,z)=>comb(p,...axes,x*size,y*size,z*size);
  headlamp(P,axes[2],0,2.65,.17*size,0);
  const fin=side>0?2.6:1.36;
  for(const s of sides){
   const wing=P(s*fin,.4,-1.73),nose=P(0,0,2.6);
   tri(P(0,.7,-1.25),nose,wing,side>0?tile:rust,.33,.65);
   tri(P(0,-.68,-1.25),nose,wing,steel,.23,.33);
   tri(P(0,.7,-1.25),P(0,-.68,-1.25),wing,carbon,.18);
   exhaust(P(.51*s,0,-1.6),axes,size*.28,.56,color,s+size);
  }

 }
 function traffic(){
  // Traffic follows the uncluttered central channel and the high orbital lanes.
  const volume=section(station+87);
  const hangar=beat(along,1060,1190,1340,1510);
  const high=1-beat(along,250,565,1680,2010);
  const intensity=reduced?.28:energy;
  for(let g=0;g<6;g++){
   const lane=g<2?hangar:high;
   if(lane<.001)continue;
   const scale=g<2?1:4,side=g%2?1:-1;
   const sweepRate=g<2?.53:.29,phase=clock*sweepRate+g*3.4;
   const origin=g<2?[volume.x,volume.y+18,87]:[side*126,180+g*14,340+83*(g-2)];
   const q=add(origin,[scale*31*sin(phase),scale*9*cos(phase),scale*14*cos(phase)]);
   // These offsets move with the sector. Include its forward travel
   // when orienting the squadron at either end of the sweep.
   const drift=scale*sweepRate;
   const dir=norm([31*drift*cos(phase),-9*drift*sin(phase),speed-14*drift*sin(phase)]);
   const count=4;
   for(let i=0;i<count;i++){
    const ship=add(q,[(i%2?1:-1)*i*4*scale,i*1.7*scale,-i*4*scale]);
    const size=lane*scale*(i<2?1:smooth((intensity-.27-i*.034)/.23));
    if(size>.015&&(!hangar||!blocked(ship)))skiff(ship,dir,side,size);
   }
   const fire=(clock*1.7+g*.69)%1;
   if(fire<.28&&intensity>.13&&lane>.46){
    const a=add(q,mul(dir,fire*92*scale));
    const b=add(a,mul(dir,6*scale));
    if(g>=2||!trace(q,b))rod(a,b,.14*scale,.11*scale,side>0?ice:amber,1.87,0,4);
   }
  }
 }
 function capitalShips(){
  const angle=clock*.075;
  const capitals=[[-510+107*cos(angle),362+35*sin(angle),790+248*sin(angle)],
   [492+137*sin(angle*.7),386+60*cos(angle*.83),870-218*cos(angle)]];
  for(let j=0;j<2;j++){
   const side=j?1:-1,axes=frame(norm([-side,.12,sin(angle+j)*.53]),side*.16);
   const P=(x,y,z)=>comb(capitals[j],...axes,x,y,z);
   const tint=j?amber:ice;
   for(const hand of sides){
    const nose=P(0,0,133),tip=P(hand*(j?41:23),0,-88);
    tri(nose,tip,P(0,27,-91),j?rust:tile,.24,.45);
    tri(nose,tip,P(0,-21,-91),carbon,.25,.54);
    tri(P(0,27,-91),P(0,-21,-91),tip,steel,.27,.67);
    box(P(hand*18,3,-83),[15,16,63],carbon,.26,.51,axes);
    for(let k=0;k<8;k++)box(P(hand*(j?29:16),1,-81+13*k),[3,2,7],tint,1.56,.21,axes);
    exhaust(P(hand*17,0,-114.6),axes,6.4,.62,tint,hand+3*j);
   }
   box(P(0,22,-51),[22,18,47],steel,.23,.41,axes);
   box(P(0,32,-59),[28,5,21],tile,.24,.5,axes);
   if(!reduced&&energy>.19&&hit>.52&&t>=(mem.salvoAt??0)){
    mem.broadside={at:t,j:(mem.broadside?.j??1)^1};mem.salvoAt=t+4.7-1.7*energy;
   }
   if(mem.broadside?.j===j){
    const v=(t-mem.broadside.at)/.8;
    if(v>=0&&v<1){
     const a=P(0,0,133),b=capitals[1-j];
     rod(mix(a,b,max(0,v-.17)),mix(a,b,v),1.8,1.4,tint,1.82,0,5);
     glow(mix(a,b,v),15,tint,.96);
     if(v>.85)glow(b,68,hot,(v-.85)*8);
    }
   }
  }
 }
 function battery(cruiser){
  const p=(x,y,z)=>add(relay,[x*turn,y,z]);
  const knocked=story&&along>=1840&&mem.attack===sector;
  const tint=knocked?dark:amber;
  const target=story?cruiser:[turn*220,202,-320];
  const f=norm(sub(target,p(0,17,0)));
  // Sweep back toward the escort just before the shot, then lose elevation.
  const sweep=story?beat(along,1540,1770,1980,2140):0;
  const axes=frame(norm(mix(f,[-.28*turn,knocked?-.21:.07,-1],sweep)));
  const mount=p(0,16,0),point=(x,y,z)=>comb(mount,...axes,x,y,z);
  const anchor=relay[1]+73;
  box(p(11,-anchor/2,0),[32,anchor,47],carbon,station,-10);
  for(const k of sides){
   box(p(2,-9,k*21),[20,18,5],rust,station,-10);
   box(p(-5,-7,k*21),[8,12,6],steel,station,-10);
  }
  box(p(6,-2,0),[31,7,44],tile,station,-10);
  rod(p(0,0,0),mount,14,10,steel,.14,.42,12);
  box(mount,[24,14,23],steel,station,-10,axes);
  for(const side of sides){
   box(point(side*12,1,0),[3,11,19],rust,station,-10,axes);
   box(point(side*12,1,-10),[2,8,1],tint,knocked?.17:1.12,.17,axes);
   rod(point(side*6,0,5),point(side*6,0,18),4.9,4,steel,.24,.67,10);
  }
  for(const i of sides){
   rod(point(i*6,0,6),point(i*6,0,38),3.3,2.1,carbon,.2,.5,10);
   rod(point(i*6,0,28),point(i*6,0,31),3,3,tint,knocked?.03:1.28,0,10);
   const load=beat(along,1650,1795,1835,1840);
   glow(point(i*6,0,38),7+load*13,amber,knocked?0:(.25+load*1.27)*(reduced?.3:1));
  }
  const terminal=p(-5,0,-26);
  const socket=z=>p(-5,0,z);
  rod(socket(-19),socket(-24),8.8,7.4,carbon,.21,.71,12);
  rod(socket(-24),socket(-25),7.5,6.5,tile,.18,.42,12);
  rod(socket(-25),socket(-25.4),6.6,0,dark,.24,.44,12);
  for(let i=0;i<10;i++){
   const point=t=>p(-5+5.4*cos(t),5.4*sin(t),-25.8);
   rod(point(i*tau/10),point((i+.8)*tau/10),.73,.73,tint,knocked?.17:1.46,.31,5);
  }
  rod(terminal,socket(-26.4),3.1,0,knocked?dark:hot,knocked?.13:1.61,.12,10);
  if(!knocked)glow(socket(-27),12,amber,.66);
  box(p(3,-1,46),[9,5,54],steel,station,-10);
  for(let j=0;j<9;j++){
   const live=!knocked||along-1840<j*5;
   box(p(3,1.9,24+j*6),[6,1.2,5],live?amber:carbon,live?1.25:.16,.16);
  }
  if(!story)return;
  // The opening salvo is a glancing hit. The escort gets a clear flank
  // shot only after leaving the last covered bay.
  const shot=beat(along,20,24,37,42);
  if(shot&&energy>.074){
   const target=add(cruiser,[24,-3,-58]);
   rod(point(6,0,38),target,1.25,.67,amber,1.75,0);
   for(let j=0;j<10;j++){
    const d=[random(910+j),random(88+j)-.75,-random(j+611)];
    rod(add(target,mul(d,2)),add(target,mul(d,15+shot*8)),.47,.07,hot,1.5,0,4);
   }
   glow(target,21,hot,shot*1.44);
  }
  if(along>1730&&along<1840&&energy>.074&&dt>0)mem.attack=sector;
  if(mem.attack!==sector)return;
  const age=along-1840;
  if(age>=-20&&age<0){
   for(const s of sides){
    const m=muzzle(0,s),q=mix(m,terminal,smooth(1+age/20));
    rod(m,q,.112,.23,ice,1.64,0,5);
    glow(m,2,ice,.96);
   }
  }
  if(age>=0&&mem.outage!==sector){
   mem.outage=sector;
   sparks.push({origin:world(terminal),c:amber,id:sector+387,kind:1,start:t});
  }
  if(age>=0&&age<108){
   const k=age/108;
   glow(terminal,24+22*k,amber,(reduced?.51:2.1)*(1-k)**2);
   for(let j=0;j<27;j++){
    const d=[random(j+613)-.79,random(j+755)-.41,-random(j+803)];
    const q=add(terminal,mul(d,64*k));
    rod(q,add(q,mul(d,5*(1-k))),.34*(1-k),.04,hot,1.56,0,4);
    glow(q,1.95,amber,.73*(1-k));
   }
  }
 }
 function draw(){
  const idx=floor(station/bay);
  const behind=view[2]<0,wide=abs(view[2])<.62;
  const depth=along>935&&along<1510?14:26;
  for(let k=idx-(wide?14:behind?22:4);k<=idx+(wide?15:behind?8:depth);k++){
   stationary('dock/'+seed+'/'+k,station,()=>structure(k));
  }
  stationary('arcs/'+seed,0,horizon);
  const rise=smooth((along-505)/510);
  const flyby=beat(along,1590,1940,2330,2610);
  const cruiser=[turn*(-98*(1-rise)+47*flyby),164-84*rise+73*flyby+910*smooth((along-2200)/510),
   255-min(along,900)*.5+max(0,along-900)*.68];
  if(story){
   // The stern clears the gallery before the camera swings round.
   carrier(cruiser);
   for(const s of sides)skiff(add(cruiser,[s*41,-4,47]),[.13*s,0,1],1,1.4);
  }
  // A second, distant line of battle above the gantries. The larger
  // hulls barely yaw, contrasting with the motion of the interceptors.
  capitalShips();
  battery(cruiser);
  traffic();
 }
 return {path,trace,camera,relay,draw};
}


},a.shaderScale,true);
