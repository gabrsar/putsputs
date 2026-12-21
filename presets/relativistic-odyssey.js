// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// @putsputs-prepare-program
// Relativistic Odyssey | lengths in Schwarzschild radii. Each model has its own rail.
if(!s.draw){
 const {sin,cos,exp,sqrt,min,max,abs,PI}=Math, tau=2*PI;
 const clamp=x=>min(1,max(0,x));
 const add=(x,y,k=1)=>x.map((v,i)=>v+y[i]*k);
 const mul=(x,k)=>x.map(v=>v*k);
 const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
 const turn=(u,v,t)=>add(mul(u,cos(t)),v,sin(t));
 // Radius, height, unwrapped longitude, pan from inward, tilt from nadir-facing
 // sightline, bank, vertical half-frame tangent. Hold the gaze after each pass.
 const voyage=[
 [21,3,0,.15,.03,-.12,.43],[18,2,.17,-.09,-.04,.07,.4],
 [15.6,1,.48,.32,.07,.18,.48],[14,.45,.92,1.12,.14,-.16,.55],
 [12,.9,1.55,.46,-.07,-.22,.47],[9,.58,2.32,.18,-.13,.09,.51],
 [7,.08,3.24,.72,.04,.23,.6],[5,.68,4.22,.34,.12,-.08,.56],
 [3.32,1,5.73,-.16,.02,-.31,.78],[5,2.7,7.41,-.62,.08,.11,.62],
 [8,9,8.47,-.23,-.04,.24,.55],[4,19,9.26,.23,.06,.07,.63],
 [9,17,10,.56,.08,-.08,.57],[16,8,10.45,.08,.03,-.16,.48],
 [20,-1,10.84,-.63,.16,.05,.52],[23,-4,11.12,-1.68,.42,.19,.55],
 [25,-3,11.53,-2.42,.23,.11,.5],[26,-1,11.88,-1.24,.63,-.22,.54],
 [24,1,12.25,.03,.12,-.2,.48]];
 const colossal=6,polar=7,skim=8;
 const paths=[voyage,[voyage[0],voyage[1],[12,.7,1,.12,0,-.1,.38],[10,6,2,0,0,.13,.45],[8,13,3,-.12,0,0,.55],[13,5,4,0,0,-.2,.45],[15,-2,5,.12,.03,.1,.42]],
 voyage.slice(4,9).concat([[6,1,7,.4,0,.2,.59],[10,.25,8,.7,0,-.1,.48]]),
 voyage.slice(1,4).concat([[16,-2,1.6,1.65,.2,.21,.52],[21,-1,2.4,.2,0,.1,.44],[20,2,3,-.55,.03,-.23,.43]]),
 [[9,.8,0,0,0,.08,.38],[7,2,1,.05,0,-.1,.44],[6,-.4,2,0,0,.16,.48],[8,-3,3,-.1,0,0,.44],[12,.25,4,.13,0,-.18,.36]],
 voyage.slice(7,10).concat([[7,-1,9,.21,0,.3,.58],[4,-1,10,.22,0,.1,.68]]),
 [[6.8,.96,0,0,0,-.065,.56]]];
 // Alternate passages through the same system. A high orbit can replace the
 // surf, or an outbound dive can interrupt the retreat. End knots are shared.
 const detours=[
  {},
  {4:[14,5,1.52,.28,-.1,.15,.49],5:[11,10,2.1,-.45,.03,.23,.53],
   6:[6,8,3.1,-.2,.01,.11,.54],7:[4,3,4.3,.1,0,-.18,.6]},
  {10:[8,1,8.5,.8,.03,.2,.52],11:[10,-.18,9.3,1.25,.04,.3,.56],
   12:[13,-1,10,.45,0,.08,.48],13:[16,-3,10.45,-.15,.03,-.12,.41]},
  {14:[12,3,10.9,.4,0,.12,.51],15:[7,.8,11.32,.07,0,.2,.53],
   16:[6,-1,11.72,-.2,0,-.2,.62],17:[14,-3,12.03,-.3,.09,-.14,.52]}
 ];
 const routes=new Map([[0,0]]);
 // Eccentric polar flyby. Soften Kepler's timing to give the observer
 // several seconds to see the photon ring at closest approach.
 function polarPose(u){
  const near=3.8,far=42,major=(far+near)/2,minor=sqrt(near*far);
  const phase=u-.36;
  let anomaly=phase;
  for(let i=0;i<4;i++){
   anomaly-=(anomaly-.46*sin(anomaly)-phase)/(1-.46*cos(anomaly));
  }
  // Use the orbit normal for screen right so crossing a pole never flips the view.
  const north=[sin(.1),cos(.1),0],equator=[0,0,1];
  const periapsis=turn(equator,north,-1.24);
  const transverse=turn(north,equator,1.24);
  const eye=add(mul(periapsis,major*cos(anomaly)-(far-near)/2),transverse,minor*sin(anomaly));
  const distance=Math.hypot(...eye);
  const inward=mul(eye,-1/distance);
  const right=cross(north,equator);
  const tangent=cross(right,inward);
  const proximity=near/distance;
  const forward=turn(inward,tangent,.075*proximity);
  const lens=.41+.61*proximity;
  return {eye,forward,right,up:cross(right,forward),lens};
 }
 // Operational threshold, separate from the event horizon at 1 Rs.
 const safetyRadius=2;
 function warningOpacity(r,outbound,elapsed){
  return Number(outbound?elapsed<2.65:r<2.65);
 }
 // Keep 1 Rs registered to the no-return hatch. The visible interval grows
 // sublinearly with clearance, so the cursor still moves out as we zoom out.
 function rangeScale(radius){
  const gap=max(0,radius-1);
  const span=.20+1.13*gap+.265*sqrt(gap);
  const boundary=-158,end=280,unit=(end-boundary)/span;
  const x=value=>boundary+(value-1)*unit;
  // i counts steps of 0.05 Rs from the horizon.
  // Phase out quarter marks before the denser tenths can overlap them.
  const quarters=smooth(265,320,unit)*(1-smooth(495,555,unit));
  const tenths=smooth(555,640,unit);
  const fine=smooth(1040,1210,unit);
  const halves=smooth(105,145,unit);
  function weight(i){
   if(i%20===0)return (i+20)%100===0?1:smooth(48,68,unit);
   if(i%10===0)return halves;
   if(i%5===0)return quarters+fine;
   return i%2===0?tenths:fine;
  }
  return {boundary,end,unit,x,weight};
 }
 // Kerr comparison only. The ray integrator and flight remain Schwarzschild.
 // Boyer-Lindquist radii in 2GM/c² units, evaluated at the observer's latitude.
 function ergoBand(spin,cosTheta){
  const a2=clamp(spin*spin),mu2=clamp(cosTheta*cosTheta);
  if(!a2||mu2===1)return null;
  return [.5*(1+sqrt(1-a2)),.5*(1+sqrt(1-a2*mu2))];
 }
 function foldVisor(elapsed){
  // Fold vertically into a luminous seam before pulling both tips inward.
  return {height:1-smooth(1.85,2.15,elapsed),width:1-smooth(2.13,2.54,elapsed)};
 }
 // Three distinct local alarms on entry. Keep the numbers visible between peaks.
 function annunciator(r,outbound,age,reduced=false,alarmPhase=0){
  const safe=outbound&&r>=safetyRadius;
  const danger=1-smooth(1.055,safetyRadius,r);
  const entry=!outbound&&age<1.5;
  const phase=entry?age*2:alarmPhase;
  const cycle=phase-Math.floor(phase);
  const beat=1-smooth(.16,.61,cycle);
  const pulse=reduced||safe?.35:entry?1-smooth(.39,.48,cycle):.22+.78*beat;
  const level=safe?0:outbound?.55*danger:entry?1:.48+.52*danger;
  return {safe,danger,entry,pulse,level};
 }
 // Powered flyby, not a free orbit. Look toward the shrinking escape cone
 // inside the photon sphere, then bank back to watch the hole recede.
 function skimPose(u){
  const phase=u-1.65;
  const offset=1-cos(phase);
  const r=1.055+offset*(.42+8.86*offset/(offset+.22));
  const close=smooth(0,1,1.055/r);
  const h=2*phase+1.68*sin(phase);
  const outward=[sin(h),.21*cos(h),sqrt(1-.21**2)*cos(h)];
  const tangent=[cos(h),-.21*sin(h),-sqrt(1-.21**2)*sin(h)];
  const inward=mul(outward,-1);
  const look=1-smooth(1.09,1.52,r);
  const boost=smooth(-.07,.12,sin(phase))*(1-smooth(1.18,3.9,r));
  const pan=2.58*close+.36*smooth(0,1,3/r)-.22*sin(phase)*close+.72*look*sin(9*phase);
  const forward=turn(turn(inward,tangent,pan),cross(tangent,inward),.29*look*cos(12*phase));
  const level=turn(tangent,inward,-pan);
  const right=turn(level,cross(level,forward),close*(.44+1.1*sin(4*phase)));
  const blackout=smooth(.015,.32,sin(phase))*(1-smooth(1.22,2.64,r));
  return {boost,blackout,outbound:sin(phase)>0,eye:mul(outward,r),forward,right,up:cross(right,forward),lens:.48+.21*boost+.59*close-.38*smooth(0,1,(1.42-r)/.365)};
 }
 function pose(u,m,intensity){
  if(m===skim)return skimPose(u);
  if(m===polar)return polarPose(u);
  const path=paths[m],n=path.length,i=Math.floor(u),f=u-i;
  function knot(j){
   const lap=Math.floor(j/n),k=j-lap*n;
   if(!m&&!routes.has(lap))routes.set(lap,(Math.abs(lap)+(intensity>.54?2:0))%4);
   const row=(!m&&detours[routes.get(lap)][k]||path[k]).slice();
   row[2]+=lap*(path[n-1][2]-path[0][2]+(m===0?.32:.8));
   if(m===5&&k===1)row[0]=2.25;
   return row;
  }
  const [A,B,C,D]=[-1,0,1,2].map(j=>knot(i+j));
  let [r,y,h,pan,tilt,bank,lens]=B.map((b,j)=>{
   const a=A[j],c=C[j],d=D[j];
   return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)));
  });
  routes.delete(Math.floor(i/n)-2);
  if(m===colossal){
   // Follow the tangent, easing into occasional looks at the ring and outer belt.
   h=u;
   y+=.16*sin(1.7*u);
   const inward=(.5+.5*cos(2.3*u-2.85))**5;
   const outward=(.5+.5*cos(2.3*u+1.14))**9;
   pan=PI/2-.085-1.475*inward+.39*outward;
   tilt=-.16+.18*inward+.075*sin(2.3*u);
   bank+=.055*sin(2.3*u);
   lens-=.105*inward;
  }else{
   const drift=sin(u*.257);
   r*=1+.085*drift-.09*intensity;
   y+=r/Math.hypot(12,r)*sin(u*.43)*.45;
   if(!m){
    const side=sin(u*.081);
    y*=1+.32*side;
    pan+=.12*side*sin(u*1.22);
    y+=intensity*.17*sin(u*1.4);
   }
   h+=.28*sin(.187*u);
   pan+=.075*sin(u*.713);
   bank=.45*bank+.018*sin(.94*u);
  }
  const radial=[sin(h),0,cos(h)],east=[cos(h),0,-sin(h)],up=[0,1,0];
  const eye=add(mul(radial,r),up,y);
  // Derive the horizon from heading, even when looking straight down.
  const heading=turn(mul(radial,-1),east,pan);
  const forward=turn(heading,up,.78*tilt-Math.atan2(y,r)*cos(pan));
  const level=cross(heading,up);
  const right=turn(level,cross(level,forward),bank);
  return {eye,forward,right,up:cross(right,forward),lens};
 }
 const audio={bands:Array(6).fill(0),peak:Array(6).fill(.1),last:Array(6).fill(0),
  beats:0,shake:0,slow:0,fast:0,drive:0,dolly:0,cruise:1,acceleration:0,pace:1,shock:10,cool:0,release:0,events:new Float32Array(32),index:0};
 const hz=[20,65,160,420,1800,5000,16000];
 let time=0,flow=0,travel=0,model=-1,delay=.026,coordinateTime=0;
 // Full beat response inside the Colossal orbit, fading to zero at 20 Rs.
 function beatGain(eye){
  const t=clamp((20-Math.hypot(...eye))/13);
  return t*t*(3-2*t);
 }
 const flightRates=[.099,.044,.135,.09,.056,.12,.085,tau/68,tau/49];
 function listen(a,dt,step,m,opt,eye){
  eye??=pose(travel,m,audio.dolly).eye;
  const gain=beatGain(eye);
  const b=audio,r=a.rhythm||{},ease=(x,y,t)=>x+(y-x)*(1-exp(-dt/t));
  let flux=0,sum=0,kick=0;
  for(let i=0;i<6;i++){
   const x=a.energy?.(hz[i],hz[i+1])||0;
   sum+=x/6;b.peak[i]=max(.045,x,ease(b.peak[i],0,4));
   const level=clamp((x-.003)/b.peak[i]);
   const rise=max(0,level-b.last[i]);
   flux+=rise;
   if(i<2)kick+=rise;
   b.last[i]=level;
   b.bands[i]=ease(b.bands[i],level,level>b.bands[i]?(i===0?.24:.045):.48);
  }
  b.fast=ease(b.fast,sum,.16);b.slow=ease(b.slow,sum,9);
  const contrast=clamp((b.fast-b.slow)/(b.slow+.06));
  b.drive=ease(b.drive,sum<.003?0:clamp((r.energy??b.slow)*1.4+.33*contrast+.3*(r.energyTrend||0)),3);
  b.shock+=step;b.cool-=dt;
  b.release*=exp(-dt/3);
  b.beats*=exp(-dt/2.6);
  b.shake*=exp(-dt/.19);
  if(kick>.22&&b.last[1]>.65&&b.shock>.22){
   b.shock=0;
   const strength=clamp(kick)*clamp(sum*6);
   b.beats=min(1,b.beats+.18*strength);
   b.shake=max(b.shake,strength);
  }
  if(contrast>.55&&kick>.45&&b.slow>.015&&b.release<.1)b.release=1;
  if((flux>.48&&b.cool<=0)||time>b.next){
   const j=b.index++,angle=j*2.4+flow*.15;
   b.events.set([time,3.4+2.3*abs(sin(j*7)),angle,flux>.48?1:.46],4*(j%8));
   b.cool=.36;b.next=time+(m===2?2.8:6)+1.6*sin(angle);
  }
  delay=ease(delay,opt.syncEcho!==0&&r.confidence>.4&&r.bpm>0?30/r.bpm/16.32*min(2,step/max(dt,.001)):.026,2);
  flow+=step*(m===colossal?.055:1)*(1+(opt.diskMusic===0?0:.4*gain*b.bands[1])+(m===2?.55:0));
  const boost=4*b.release*(1-b.release);
  // Accumulate repeated beats over several seconds, independent of frame rate.
  b.dolly=ease(b.dolly,b.drive,2.2);
  const flight=opt.flight??1;
  b.cruise=ease(b.cruise,flight,1.35);
  b.acceleration=ease(b.acceleration,flight*(.46*b.dolly+.92*b.beats+.22*boost),1.35);
  // Stretch the crossing, keeping plasma and particle clocks independent.
  const radius=Math.hypot(eye[0],eye[2]);
  const altitude=abs(eye[1])/diskHeight(radius,opt);
  const approach=diskEdge(radius)*(1-smooth(.8,3.4,altitude));
  b.pace=(b.cruise+gain*b.acceleration)/(1+3*approach);
  if(m===skim){
   const d=Math.hypot(...eye);
   const brake=smooth(1.08,1.8,d)*(1-smooth(7,16,d));
   const escape=smooth(0,.25,sin(travel-1.65))*(1-smooth(2,5,d));
   const cruise=.62+.38*smooth(8,17,d);
   b.pace=cruise*(b.cruise+.18*gain*b.acceleration)*(1+.36*escape)/(1+1.75*brake+.7*approach);
  }
  travel+=step*flightRates[m]*b.pace;
  return gain;
 }
 audio.next=1;
 function smooth(lo,hi,value){
  const t=clamp((value-lo)/(hi-lo));
  return t*t*(3-2*t);
 }
 function diskHeight(radius,o){
  return (o.thickness??1)*(.036+.021*radius);
 }
 function diskEdge(radius){
  return smooth(1.35,3.35,radius)*(1-smooth(7,13.45,radius));
 }
 function interference(eye,prior,o){
  const [x,y,z]=eye,r=Math.hypot(x,z),altitude=abs(y);
  const density=diskEdge(r)*(1-smooth(.2,1.8,altitude/diskHeight(r,o)));
  const delta=add(eye,prior,-1);
  const incidence=Math.asin(clamp(abs(delta[1])/max(.000001,Math.hypot(...delta))))*2/PI;
  const friction=density*(.15+.85*incidence);
  const jetWidth=.12+.057*altitude;
  const jet=o.jets===0?0:smooth(1.65,3.5,altitude);
  const staticNoise=jet*(1-smooth(1.8,4.2,r/jetWidth));
  const glitch=jet*(1-smooth(1.15,2.05,r/jetWidth));
  // Keep the outer static subtle. Only the jet core reaches 50x gain.
  const peak=jet*(1-smooth(.85,1.55,r/jetWidth));
  return {density,friction,noise:.024*friction+.23*staticNoise*(1+49*peak*peak),glitch};
 }
 // Count exposure to dense plasma even on a shallow, low-friction pass.
 let untilBurst=.55,burstLeft=0,burstIndex=0;
 function diskLoss(density,dt,reset=false){
  if(reset){untilBurst=.55;burstLeft=burstIndex=0}
  if(!density){burstLeft=0;return 0}
  untilBurst-=dt*density;
  if(untilBurst<=0){
   const variation=(++burstIndex*.618033989)%1;
   untilBurst=2.4+2.8*variation;
   burstLeft=.14+.14*variation;
  }
  if(burstLeft<=0)return 0;
  burstLeft-=dt;
  return .76*smooth(.08,.78,density);
 }
 // Receiver timing uses real seconds, independent of camera speed.
 // Gate entire interference events, never individual frames.
 let encounters=0,activeLoss=false,dropSignal=false;
 function occasionalLoss(loss){
  if(loss>0&&!activeLoss)dropSignal=(++encounters*7)%10===1;
  activeLoss=loss>0;
  return dropSignal?loss:0;
 }
 let missing=0,nextPacket=0;
 function receive(loss,dt,reset=false){
  if(reset)missing=nextPacket=0;
  const first=missing===0;
  // Slow reacquisition after a burst of lost packets.
  missing=max(loss,missing-dt/.55);
  if(missing<.04){missing=nextPacket=0;return 'live'}
  nextPacket-=dt;
  if(nextPacket>0)return 'repeat';
  nextPacket=.18*missing*missing;
  return first?'capture':'partial';
 }
 // Local velocity of the orbiting gas relative to the moving observer.
 function particleVelocity(cam,displacement,step,flowRate){
  const [x,,z]=cam.eye;
  const r=Math.hypot(x,z);
  const omega=flowRate/sqrt(2*r*r*r);
  const relative=add([-z*omega,0,x*omega],displacement,-1/max(step,.00001));
  return [cam.right,cam.up,cam.forward].map(axis=>
   axis.reduce((sum,value,i)=>sum+value*relative[i],0));
 }
 const visor={x:0,y:0,roll:0};
 const buffet={x:0,y:0,vx:0,vy:0};
 // A damped steering response lags behind each gust and briefly
 // countersteers when the observer clears the disk.
 function shakeCamera(cam,amount,friction,step){
  const skimFlight=cam.boost!==undefined;
  const force=friction**.72*(skimFlight?.46:1);
  const slices=max(1,Math.ceil(step*120)),dt=step/slices;
  for(let i=0;i<slices;i++){
   const t=time-step+(i+1)*dt;
   // Low-frequency, phase-modulated corrections under thrust.
   const lateral=skimFlight?force*(.046*sin(5*t+.9*sin(2*t))+.022*sin(12.7*t)):force*(.095*sin(8*t)+.052*sin(14.7*t+.8));
   const vertical=skimFlight?force*(.055*sin(6.7*t+sin(3.4*t))+.018*sin(15.1*t)):force*(.08*sin(10.3*t+1.2)+.04*sin(17*t));
   buffet.vx+=dt*(156*(lateral-buffet.x)-12*buffet.vx);
   buffet.vy+=dt*(156*(vertical-buffet.y)-12*buffet.vy);
   buffet.x+=dt*buffet.vx;
   buffet.y+=dt*buffet.vy;
  }
  const thrust=(cam.boost??0)*amount;
  const strength=amount*audio.shake*(.0015+.005*audio.beats);
  const yaw=buffet.x+.004*thrust*sin(time*29+sin(time*8))+strength*(sin(time*47)+.4*sin(time*71))
   +(skimFlight?0:.021)*force*sin(63*time+.8*sin(21*time));
  const pitch=buffet.y+.006*thrust*sin(time*36+sin(time*9))+strength*(sin(time*56)+.3*sin(time*39))
   +(skimFlight?0:.03)*force*sin(79*time+.9*sin(34*time));
  // A lightly damped visor follows only part of the head motion.
  if(cam.boost!==undefined){
   cam.tremor=[.105*yaw/cam.lens,.105*pitch/cam.lens];
   const k=1-exp(-step/.085);
   const roll=-.6*buffet.x-.025*buffet.vx;
   visor.x+=k*(.38*yaw-visor.x);
   visor.y+=k*(.38*pitch-visor.y);
   visor.roll+=k*(.41*roll-visor.roll);
  }
  const heading=turn(cam.forward,cam.right,yaw);
  cam.right=turn(cam.right,cam.forward,-yaw);
  cam.forward=turn(heading,cam.up,pitch);
  const up=cross(cam.right,cam.forward);
  cam.right=turn(cam.right,up,-.6*buffet.x-.025*buffet.vx);
  cam.up=cross(cam.right,cam.forward);
 }
 // Timelike Schwarzschild geodesic, Rs=c=1, specific energy E=1.
 // Integrate backwards from the disk node once, then play the inbound arc
 // in coordinate time. Neither the camera nor the beat can steer it.
 const fallTime=26,orbitHz=8;
 let burst=[0,0,-10,0],nextBurst=1.2,impactOrbit;
 function planImpact(x,z,inclination,momentum){
  const radius=Math.hypot(x,z);
  const node=[x/radius,0,z/radius];
  const tangent=turn([-node[2],0,node[0]],[0,1,0],-inclination);
  const dt=1/orbitHz;
  function radialRate(r){
   const lapseSquared=1-1/r;
   return lapseSquared*sqrt(1/r-lapseSquared*(momentum/r)**2);
  }
  let r=radius,angle=0;
  const samples=[[r,angle]];
  for(let i=0;i<fallTime*orbitHz;i++){
   const mid=r+.5*dt*radialRate(r);
   angle-=dt*(1-1/mid)*momentum/(mid*mid);
   r+=dt*radialRate(mid);
   samples.push([r,angle]);
  }
  return {node,tangent,samples};
 }
 function fallingRock(){
  const remaining=burst[2]-time;
  if(!impactOrbit||!burst[3]||remaining<=0||remaining>fallTime)return;
  const {node,tangent,samples}=impactOrbit;
  const frame=remaining*orbitHz,i=min(samples.length-2,Math.floor(frame));
  const [r,angle]=samples[i],[nextR,nextAngle]=samples[i+1];
  const position=mul(turn(node,tangent,angle+(nextAngle-angle)*(frame-i)),r+(nextR-r)*(frame-i));
  const size=.024*smooth(0,1.4,fallTime-remaining)*smooth(.06,.24,remaining/fallTime);
  return [...position,size];
 }
 function updateBurst(cam,o,gain){
  if(o.explosions===0||o.opticalFilter===1){burst[3]=0;return;}
  if(time<nextBurst||(gain*audio.shake<.4&&time<nextBurst+2.8))return;
  const dropping=o.rocks!==0;
  const lead=fallTime*flightRates[model]*audio.pace;
  const target=dropping?pose(travel+lead,model,audio.dolly*gain):cam;
  const [x,y,z]=target.eye,[dx,dy,dz]=target.forward;
  const range=clamp((Math.hypot(x,y,z)-7)/22);
  const ahead=4.6+range*16;
  const px=x+dx*ahead,pz=z+dz*ahead;
  const radius=Math.hypot(px,pz);
  if(radius<.01||radius>13){nextBurst=time+.25;return;}
  const scale=max(3.7,min(10.5,radius))/radius;
  const side=y<0?-1:1;
  const inclination=side*(.53+.12*sin(time));
  const momentum=1.68+.12*cos(time);
  impactOrbit=dropping?planImpact(px*scale,pz*scale,inclination,momentum):null;
  const impactTime=time+(dropping?fallTime:0);
  burst=[px*scale,pz*scale,impactTime,.8+.6*gain*audio.shake];
  nextBurst=impactTime+6.5+1.2*(1-gain*audio.beats)+.6*sin(time);
 }
 // Broad phase. Insert swept bounds including half the longest ray segment.
 const grid=new Uint16Array(32*10*32*4),bodies=new Float32Array(4096*4);
 let seed=7951;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const belt=Array.from({length:3800},(_,i)=>{
  const fine=i>=800,r=(fine?5:12)+random()*14,h=random()*tau;
  return {r,h,y:(random()-.5)*(fine?3:6),speed:sqrt(.5/r**3)*(1+.24*random()),
   size:fine?.008+.023*random():.048+random()**5*.64};
 });
 // Two prominent rocks on the opening route.
 belt[0]={r:15.1,h:.45,y:1.55,speed:.012,size:.76};
 belt[1]={r:18,h:1.27,y:-1.05,speed:.009,size:.98};
 const sides=new Int8Array(800);
 let previousEye;
 function populate(o,m,eye,step=1/60){
  grid.fill(0);
  const rockScale=m===colossal?.026:.055;
  // Limit apparent size on fast flybys. A slow neighbour can fill more of the view.
  const observer=previousEye??eye;
  const [vx,vy,vz]=mul(add(eye,observer,-1),1/max(.001,step));
  previousEye=eye.slice();
  function put(id,x,y,z,size){
   if(size<.001)return;
   let index=id*4;
   bodies[index]=x;bodies[index+1]=y;bodies[index+2]=z;bodies[index+3]=size;
   const pad=(size*1.15+.58)*.5;
   x=x*.5+16;y=y*.5+5;z=z*.5+16;
   for(let k=max(0,Math.floor(z-pad));k<=min(31,z+pad);k++)
    for(let j=max(0,Math.floor(y-pad));j<=min(9,y+pad);j++)
     for(let i=max(0,Math.floor(x-pad));i<=min(31,x+pad);i++){
      const key=((k*10+j)*32+i)*4;
      for(let n=0;n<4;n++)if(!grid[key+n]){grid[key+n]=id;break;}
     }
  }
  const age=time-burst[2];
  if(o.rocks!==0&&burst[3]){
   const rock=fallingRock();
   if(rock)put(3899,...rock);
   if(age>=0&&age<6){
    for(let i=0;i<28;i++){
     const angle=i*2.4;
     const spread=(.12+.16*abs(sin(i*41)))*Math.log1p(age);
     const lift=age*exp(-age)*.65*sin(i*13);
     put(3900+i,burst[0]+spread*cos(angle),lift,burst[1]+spread*sin(angle),
      .006*(1-smooth(2,6,age)));
    }
   }
  }
  // A few small companions share the orbital speed and drift slowly past the lens.
  if(m===colossal){
   for(let i=0;i<12*(o.rocks??1);i++){
    const angle=.92*travel+.18+i*2.4;
    const orbitRadius=6.8+.36*cos(i*9.7);
    put(3810+i,orbitRadius*sin(angle),.77+.26*sin(i*4.3),orbitRadius*cos(angle),.009+.004*cos(i));
   }
  }
  const railHeight=eye[1];
  const diskTime=o.opticalFilter===1?coordinateTime:flow;
  for(let i=0;i<belt.length;i++){
   const fine=i>=800;
   if(fine&&i-800>=(m===colossal?240:1500)*(o.dust??1))break;
   if(!fine&&i>=min(800,(m===3?400:220)*(o.rocks??1)))continue;
   const {r,h,y,size,speed}=belt[i];
   // The belt uses (sin q, cos q), the reverse of the plasma angle.
   const q=fine?h-speed*diskTime:h+speed*(o.opticalFilter===1?diskTime:time);
   const x=r*sin(q),z=r*cos(q),alt=y+.42*sin(q*2)+.7*sin(q);
   if(fine){put(i+1,x,alt,z,size*.12);continue;}
   const separation=Math.hypot(x-eye[0],alt-eye[1],z-eye[2]);
   const vertical=speed*(.84*cos(q*2)+.7*cos(q));
   const relative=Math.hypot(vx-speed*z,vy-vertical,vz+speed*x);
   const angularLimit=.012+.065/(1+36*relative*relative);
   const radius=min(size*rockScale,separation*angularLimit,.026);
   put(i+1,x,alt,z,radius);
   // Pick a side on approach and hold it until clear of the limb.
   const margin=radius*1.09+.06;
   // Start steering early. Even a small rock needs time to pass beneath us.
   const distance=Math.hypot(x-eye[0],z-eye[2]);
   const approach=2.85*margin+.5;
   if(distance>approach){sides[i]=0;continue;}
   if(!sides[i])sides[i]=railHeight<alt?-1:1;
   const dy=(railHeight-alt)*sides[i]/margin;
   const lift=clamp(1-distance/approach);
   const gap=1.1-dy;
   const clearance=gap<=0?0:gap<.2?gap*gap*2.5:gap-.1;
   eye[1]+=sides[i]*margin*clearance*lift**3*(10+lift*(6*lift-15));
  }
  // Damp only the clearance correction, preserving the timing of the flight rail.
  const k=1-exp(-step/.19);
  const correction=eye[1]-railHeight;
  steering??={lead:correction,lift:correction};
  steering.lead+=k*(correction-steering.lead);
  steering.lift+=k*(steering.lead-steering.lift);
  eye[1]=railHeight+steering.lift;
 }
 let steering;
 // Smooth the observer boost separately from position. Dividing raw position
 // changes by a single frame's duration used to turn tiny corrections into pans.
 function stabilize(cam,old,step){
  const delta=add(cam.eye,old?.eye??cam.eye,-1);
  const target=mul(delta,.085/Math.hypot(.7*step,...delta,.00001));
  const k=1-exp(-step/.48);
  const follow=(from,to)=>add(from,add(to,from,-1),k);
  cam.drift=follow(old?.drift??[0,0,0],target);
  cam.velocity=follow(old?.velocity??[0,0,0],cam.drift);
  return delta;
 }
 // Treat the rail as a powered worldline in Physical Realism. Reconstruct
 // the local static frame displacement and coordinate time from proper time.
 function flightFrame(eye,delta,proper){
  const r=Math.hypot(...eye),normal=mul(eye,1/r);
  const lapse=sqrt(1-1/r);
  const radial=normal.reduce((sum,x,i)=>sum+x*delta[i],0);
  const local=add(delta,normal,radial*(1/lapse-1));
  const duration=Math.hypot(max(proper,.00001),...local);
  return {velocity:mul(local,1/duration),elapsed:duration/lapse};
 }
 // Keep a pixel budget independent of the host's changing presentation scale.
 const budget={limit:1,elapsed:0,frames:0,stable:0,retry:0,probe:0};
 function sceneScale(w,h,ceiling,adaptive,dt,reset){
  const fullHD=min(1920/max(w,h),1080/min(w,h));
  const maximum=min(2,ceiling/fullHD);
  if(reset||!adaptive){
   budget.limit=min(1,maximum);
   budget.elapsed=budget.frames=budget.stable=budget.retry=budget.probe=0;
   return adaptive?min(ceiling,fullHD):ceiling;
  }
  // A smaller host surface or manual cap invalidates a pending upgrade.
  if(maximum<budget.limit){
   budget.limit=maximum;
   budget.probe=budget.stable=0;
  }
  budget.elapsed+=dt;
  budget.frames++;
  // Average complete frames to ignore single missed refreshes.
  if(budget.elapsed>=.45&&budget.frames>=5){
   const fps=budget.frames/budget.elapsed;
   budget.retry=max(0,budget.retry-budget.elapsed);
   budget.stable=fps>=58?budget.stable+budget.elapsed:0;
   if(fps<54||(budget.probe&&fps<57)){
    const reduced=budget.limit*max(.65,sqrt(fps/62));
    budget.limit=budget.probe||max(min(maximum,.35),reduced);
    budget.retry=budget.probe?12:3;
    budget.probe=0;
   }else{
    budget.probe=0;
    // Probe gradually even on displays capped at 60 Hz.
    if(budget.stable>=2&&!budget.retry&&budget.limit<maximum){
     budget.probe=budget.limit;
     budget.limit=min(maximum,budget.limit*1.15);
     budget.stable=0;
    }
   }
   budget.elapsed=budget.frames=0;
  }
  return min(ceiling,budget.limit*fullHD);
 }
 const sharedGLSL=`#version 300 es
 precision highp float;
 precision highp int;
 uniform vec2 res;
 uniform float clock;
 float sat(float x){return clamp(x,0.,1.);}
 float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
  q+=dot(q,q.yzx+19.19);
  return fract((q.x+q.y)*q.z);
 }
 `;
 const common=sharedGLSL+`uniform float physical;
 in vec2 uv;
 out vec4 color;
 `;
 const scene=common+`
 uniform vec3 eye,velocity;
 uniform mat3 basis;
 uniform vec4 bands,activity,quality,disk,events[8],burst;
 uniform vec2 echo;
 uniform float lens,parity,music;
 uniform sampler2D field,objects;
 uniform highp usampler3D cells;
 float noise3(vec3 p){
  vec3 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  vec2 z=textureLod(field,(i.xy+vec2(37,17)*i.z+f.xy+.5)/256.,0.).rg;
  return mix(z.x,z.y,f.z);
 }
 mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 vec3 sky(vec3 d){
  vec3 v=d;v.xy=rot(.46)*v.xy;
  float n=noise3(v*5.)+.45*noise3(v*14.)+.19*noise3(v*45.)+.1*noise3(v*135.);
  float band=exp(-6.*abs(v.y+.18+.23*(n-.9)));
  vec3 c=vec3(.00024,.00048,.0012)+mix(vec3(.004,.012,.026),vec3(.027,.012,.021),noise3(v*3.))*band*n*n;
  // Octahedral chart with the seam on the far hemisphere.
  vec2 st=d.xy/dot(abs(d),vec3(1));
  if(d.z<0.)st=(1.-abs(st.yx))*sign(st);
  vec2 dx=dFdx(st),dy=dFdy(st);
  // Adjacent packed rows are offset by one physical pixel.
  if(parity>=0.){
   dx*=.5;
   dy+=dx*(2.*parity-1.);
  }
  for(int i=0;i<3;i++){
   float scale=i==0?64.:i==1?216.:610.;
   vec2 p=st*scale,id=floor(p),q=fract(p)-.25-.5*vec2(hash(id+3.),hash(id+7.));
   float h=hash(id);
   float sigma=i==0?.025:i==1?.049:.081;
   mat2 J=mat2(dx,dy)*scale*.38;
   mat2 cov=J*transpose(J)+mat2(sigma*sigma);
   float size=sqrt(max(1.e-10,determinant(cov)));
   float w=exp(-.5*dot(q,inverse(cov)*q))*sigma*sigma/size;
   if(h<.05+.23*band){
    float power=i==0?4.:i==1?.53:.072;
    c+=mix(vec3(.4,.66,1),vec3(1,.74,.48),hash(id+12.))*power*w*(.15+hash(id+17.));
    if(i==0&&h<.008){
     q=rot(h*800.)*q;
     c+=vec3(.09,.073,.06)*exp(-length(q*vec2(9,42)));
    }
   }
  }
  return c;
 }
 // Local rest coordinates of a tumbling, stratified fragment.
 vec3 local(vec3 p,float id){
  p.xy=rot(id+clock*(.02+.08*fract(id*.327)))*p.xy;
  p.yz=rot(id*17.+clock*.047)*p.yz;
  return p*vec3(1.,1.13+.59*fract(id*.31),1.24);
 }
 float surface(vec3 p,float id){
  vec3 q=local(p,id);
  return max(length(q)-.84,max(abs(q.y)-.68,abs(dot(q,vec3(.8,.1,.55)))-.73))
    +.34*(noise3(q*3.+id)-.5)+.13*(noise3(q*9.)-.5)+.046*(noise3(q*30.)-.5);
 }
 vec3 rock(vec3 p,float id,vec3 center){
  vec2 e=vec2(.009,0);
  vec3 n=normalize(vec3(surface(p+e.xyy,id)-surface(p-e.xyy,id),
    surface(p+e.yxy,id)-surface(p-e.yxy,id),surface(p+e.yyx,id)-surface(p-e.yyx,id)));
  vec3 q=local(p,id);
  float grit=noise3(q*64.)+.45*noise3(q*194.);
  vec3 cell=q*4.+id;
  vec3 crater=fract(cell)-.5;
  float rim=length(crater)-.29;
  float pit=1.-smoothstep(-.08,.04,rim);
  grit*=1.-.66*pit+.36*exp(-abs(rim)*60.);
  float cracks=pow(sat(1.-abs(noise3(q*6.+.14*grit)-.5)*22.),3.);
  float heat=max(sat((16.-length(center))*.26),id>=3900.?exp(-activity.w*.5):0.);
  float light=max(0.,dot(n,-normalize(center))+.12*(grit-.7));
  float cold=max(0.,dot(n,normalize(vec3(.1,1.,.2))));
  return (.19+.81*grit)*(vec3(.002,.004,.009)*cold+vec3(.19,.09,.047)*light*light)
   +vec3(2.,.31,.035)*heat*heat*cracks;
 }
 bool intersectRock(vec3 start,vec3 dir,float len,out vec3 shade,out float hit,out float cover,float range){
  ivec3 cell=ivec3(floor((start+dir*len*.5)*.5))+ivec3(16,5,16);
  uvec4 ids=texelFetch(cells,cell,0);
  hit=len+1.;cover=1.;
  for(int j=0;j<4;j++){
   int k=int(ids[j]);if(k==0)break;
   vec4 body=texelFetch(objects,ivec2(k%64,k/64),0);
   vec3 offset=body.xyz-start;
   float b=dot(offset,dir),h=body.w*body.w-dot(offset,offset)+b*b;
   if(h<=0.)continue;
   float t=max(0.,b-sqrt(h));
   if(t>len||t>=hit||b+sqrt(h)<0.)continue;
   if(k>800&&k<=3800){
    // A small fragment only hides its share of the projected pixel.
    float projected=body.w*res.y/max(.001,2.*lens*(range+t));
    cover=min(1.,3.14159*projected*projected);
    shade=vec3(1.,.56,.22)*(.12+activity.x)*(.24+fract(float(k)*.427));
    hit=t;continue;
   }
   for(int l=0;l<28;l++){
    vec3 p=(dir*t-offset)/body.w;
    float dist=surface(p,float(k));
    if(dist<.006){
     cover=1.;shade=rock(p,float(k),body.xyz);
     if(k>=3900)shade+=vec3(8,2,.4)*exp(-activity.w*.86);
     hit=t;break;
    }
    t+=dist*.55*body.w;
    if(t>min(len,hit)||t>b+body.w)break;
   }
  }
  return hit<=len;
 }
 // Advected polar octaves. Periodic angular coordinates avoid a longitude seam.
 void plasma(inout vec4 light,vec3 p,vec3 ray,float ds,float distance,float observer){
  float r=max(.1,length(p.xz)),height=disk.x*(.036+.021*r);
  float z=p.y/height;
  if(r<1.35||r>13.45||abs(z)>3.8)return;
  float lag=distance*echo.x;
  // Schwarzschild circular flow outside the ISCO. Inside, continue with
  // E=sqrt(8/9), L=sqrt(3) in Rs=c=1 units (equatorial, stress-free plunge).
  float fMetric=1.-1./r;
  float vPhi=r>=3.?inversesqrt(2.*(r-1.)):sqrt(27./8.*fMetric)/r;
  float drop=max(0.,3./r-1.);
  float vIn=sqrt(drop*drop*drop/8.);
  float omega=vPhi*sqrt(fMetric)/r;
  float t=activity.y-(physical>.5?distance:lag);
  vec2 axis=p.xz/r;
  float plunge=1.-smoothstep(1.5,3.2,r);
  float radial=r+.05*sin(3.*r-t*.42)+.12*bands.x*sin(r*2.-t*.87);
  vec2 stream=rot(-.057*t+2.7*log(r))*axis;
  // Bound accumulated shear at small scales with alternating, crossfaded flow maps.
  float phase=t/14.;
  float f=fract(phase);
  vec3 coord=vec3(stream*2.,radial*1.4+z*.42);
  float macro=noise3(coord);
  vec2 a=rot(-omega*(14.*f)+3.*log(r))*axis;
  vec2 b=rot(-omega*(14.*fract(phase+.5))+3.*log(r))*axis;
  float w=smoothstep(0.,1.,abs(f*2.-1.));
  float vortex=mix(noise3(vec3(a*6.,r*3.+z)),noise3(vec3(b*6.,r*3.+z)),w);
  float warp=(macro-.5)*(.48+.37*bands.z)+(vortex-.5)*(.14+.15*bands.w);
  float lane=radial+warp+.033*z+.024*t+.14*plunge*sin(5.*r+t);
  // Backtrace both windows with the same inward coordinate velocity.
  float fall=vIn*fMetric;
  float laneA=lane+fall*(14.*f);
  float laneB=lane+fall*(14.*fract(phase+.5));
  vec3 fine=vec3(a*12.+z,12.*laneA);
  vec3 other=vec3(b*12.+z,12.*laneB);
  float ridge=mix(noise3(fine),noise3(other),w);
  float fil=1.-abs(2.*ridge-1.);
  float grain=.5;
  // Suppress unresolved structure before sampling the most expensive octave.
  float detail=quality.z*(1.-smoothstep(.017,.052,distance*lens/res.y));
  if(detail>0.){
   float za=42.*laneA+.6*fil,zb=42.*laneB+.6*fil;
   grain=mix(noise3(vec3(a*49.+1.4*z,za)),noise3(vec3(b*49.+1.4*z,zb)),w);
   if(detail>1.1)grain+=.35*(mix(noise3(vec3(a*127.,laneA*144.+z)),noise3(vec3(b*127.,laneB*144.+z)),w)-.5);
  }
  float structure=.36*macro+.32*vortex+.32*ridge+.24*(grain-.5)*detail;
  float crest=smoothstep(.32,.81,ridge);
  float heat=smoothstep(.24,.78,structure+.12*(grain-.5));
  float gaps=smoothstep(.13,.64,macro+.25*vortex);
  float thread=pow(fil,9.)*(.52+bands.y*.22);
  float density=exp(6.6*(structure-.56))*(.18+thread+.58*fil*fil)*(.14+.86*gaps);
  float pulse=music>0.?music*exp(-pow(abs(r-2.6-activity.z*2.6)*3.,2.)):0.;
  float layer=z+1.16*warp;
  // Pressure variations puff up the dense fronts. Normalize the column
  // so changing local thickness does not conjure extra material.
  float thickness=.83+.34*macro+.23*(vortex-.5);
  float scaled=layer/thickness;
  float profile=exp(-scaled*scaled*2.65)/thickness+.022*exp(-.31*z*z);
  float edge=smoothstep(1.35,3.35,r)*(1.-smoothstep(7.,13.45,r));
  float tau=ds/height*profile*density*edge*(1.65+.8*bands.x+1.7*pulse);
  float flare=0.;
  if(music>0.&&r<6.9&&echo.y>0.)for(int j=0;j<8;j++){
   vec4 ev=events[j];
   float age=clock-ev.x-lag;
   if(age<0.||age>3.||ev.w==0.||abs(r-ev.y)>1.65)continue;
   vec2 spot=rot(ev.z+omega*age)*vec2(1,0);
   vec2 delta=(axis-spot)*r;
   flare+=ev.w*exp(-age*1.6-6.*(r-ev.y)*(r-ev.y)-dot(delta,delta)/(.16+age));
  }
  float age=clock-burst.z-lag;
  if(physical<.5&&burst.w>0.&&age>0.&&age<6.){
   float d=length(p.xz-burst.xy)+.12*(vortex-.5);
   float front=d-.29*log(1.+age);
   float fire=exp(-d*d/(.014+.026*age))*(.16+1.9*ridge*ridge);
   float shock=exp(-front*front*245.)*(.12+.42*ridge);
   float blast=burst.w*(fire+shock)*smoothstep(0.,.12,age)*exp(-.78*age)*(1.-smoothstep(4.,6.,age));
   tau+=ds/height*blast*exp(-.52*z*z);
   light.rgb+=light.a*vec3(1.,.29+.45*fire,.055+.36*fire)*blast*ds/height*exp(-2.8*z*z)*8.;
  }
  // Flow maps sample at -omega*t, so the plasma moves along +omega in XZ.
  // Rays point away from the observer, making dot(vel,ray) negative on approach.
  vec3 tangent=vec3(-axis.y,0.,axis.x);
  vec3 vel=tangent*vPhi-vec3(axis.x,0.,axis.y)*vIn;
  // Convert the coordinate ray to the emitter's local static frame.
  float lapse=sqrt(max(.001,1.-1./length(p)));
  vec3 radialDir=normalize(p);
  vec3 localRay=normalize(ray+radialDir*dot(ray,radialDir)*(1./lapse-1.));
  float doppler=sqrt(max(.001,1.-dot(vel,vel)))/(1.+dot(vel,localRay));
  float g=observer*lapse*doppler;
  if(physical>.5){
   // Three Planck samples at 650, 550 and 450 nm, white-balanced at 6500 K.
   // Evaluating at g*T already includes the specific-intensity transformation.
   // Thin-disk temperature proxy with a zero-torque taper and a faint
   // plunging component. The normalization is a visual choice.
   float flux=.012+max(0.,1.-sqrt(3./r));
   float temperature=7600.*disk.y*pow(3.5/r,.75)*sqrt(sqrt(flux/.15))*(.72+.24*structure+.29*heat+.1*thread+.05*crest);
   const vec3 c2OverLambda=vec3(22135.,26160.,31973.);
   vec3 thermal=(exp(c2OverLambda/6500.)-1.)/(exp(c2OverLambda/max(450.,g*temperature))-1.);
   float opacity=1.-exp(-tau/(lapse*doppler));
   light.rgb+=light.a*opacity*thermal;
   light.a*=1.-opacity;
   return;
  }
  float temp=disk.y*pow(3.5/r,.76)*(.58+.21*structure+.43*heat+.14*thread+.45*music*flare)*sqrt(g);
  vec3 spectrum=mix(vec3(1.,.34,.095),vec3(1.,.61,.27),smoothstep(.32,.81,temp));
  spectrum=mix(spectrum,vec3(1.,.89,.69),smoothstep(.72,1.35,temp));
  spectrum=mix(spectrum,vec3(1.,.97,.91),smoothstep(1.25,1.85,temp));
  float emission=pow(4.35/r,1.9)*(.12+.30*density+.19*fil+.78*thread+.16*crest+.2*ridge*activity.x+flare*echo.y*16.+pulse*.75);
  float opacity=1.-exp(-tau);
  // Limit very bright disk samples before they spread into the bloom buffer.
  float radiance=emission*g*g*g*g;
  light.rgb+=light.a*opacity*spectrum*radiance*inversesqrt(1.+.28*radiance);
  light.a*=1.-opacity;
 }
 // Affine Schwarzschild orbit: x'' = -3 L² x / (2 r^5), Rs=1.
 vec3 accel(vec3 x,float L2){
  float u=inversesqrt(max(.5,dot(x,x)));
  return -1.5*L2*x*u*u*u*u*u;
 }
 void main(){
  // Pack alternating checkerboard samples into the left half of the target.
  vec2 pixel=gl_FragCoord.xy;
  if(parity>=0.)pixel.x=2.*pixel.x-.5+mod(floor(pixel.y)+parity,2.);
  vec2 screen=(pixel-.5*res)*2./res.y;
  vec3 view=normalize(basis*vec3(screen*lens,1));
  float gamma=inversesqrt(1.-dot(velocity,velocity)),mu=dot(view,velocity);
  vec3 ray=normalize(view+velocity*gamma*(mu*gamma/(1.+gamma)-1.));
  float R=length(eye),lapse=sqrt(1.-1./R);
  float observer=1./(gamma*(1.-mu)*lapse);
  vec3 x=eye,n=x/R;
  // An azimuthal shift in the local frame offsets the capture cone.
  ray=normalize(ray+disk.z*.48*cross(vec3(0,1,0),n)/(R*R));
  vec3 v=n*dot(ray,n)+(ray-n*dot(ray,n))/lapse;
  vec3 L=cross(x,v);
  float L2=dot(L,L),path=0.,depth=55.,range=0.;
  bool blocker=false;
  // At b²=27/4 the ray can orbit indefinitely. Use a fourth-order
  // force-gradient step near the separatrix to resolve the narrow images.
  bool critical=abs(L2-6.75)<.24&&disk.z==0.;
  vec4 light=vec4(0,0,0,1);
  bool escaped=false;
  float jitterStep=hash(pixel);
  vec3 acceleration=accel(x,L2);
  for(int i=0;i<640;i++){
   float r=length(x);
   if(r<1.006||light.a<.006)break;
   // No sources inside 1.35 Rs. An outgoing ray with b² > 1.35³/.35
   // turns back before reaching the emitting region.
   if(r<1.35&&(dot(x,v)<=0.||L2>7.03))break;
   if(r>27.&&dot(x,v)>0.){escaped=true;break;}
   float rho=length(x.xz),height=disk.x*(.036+.021*rho);
   float h=min(1.,r*(r<3.5?.062/quality.w:.155)/quality.x);
   // The polar arc extends beyond the debris field.
   if(r>30.)h=min(4.,r-28.);
   if(disk.w>0.&&rho<2.&&abs(x.y)>1.5)h=min(h,max(.13,.36*rho));
   if(rho<14.6&&rho>1.25){
    // Skip empty space above the midplane in affine units. Include curvature
    // in the bound so a grazing ray cannot step across the whole layer.
    float gap=max(0.,abs(x.y)-height*2.15);
    float vertical=abs(v.y)+.5*h*abs(acceleration.y)+.05;
    float stride=height*2./(quality.y*(.19+abs(v.y)));
    if(path<2.)stride*=.58+.42*smoothstep(.0,2.,path);
    h=min(h,max(stride,gap*.88/vertical));
   }
   float kick=critical?h/6.:.5*h;
   vec3 halfV=v+kick*acceleration;
   vec3 next;
   if(critical){
    vec3 mid=x+.5*h*halfV;
    vec3 force=accel(mid,L2);
    float gradient=-dot(force,mid)/dot(mid,mid);
    halfV+=(2.*h/3.)*(1.+h*h*gradient/6.)*force;
    next=mid+.5*h*halfV;
   }else next=x+h*halfV;
   // Transport the orbit and tangent together, preserving |x cross v|.
   if(disk.z!=0.){
    mat2 drag=rot(-.56*disk.z*h/(r*r*r));
    next.xz=drag*next.xz;
    halfV.xz=drag*halfV.xz;
   }
   float ds=length(next-x);
   vec3 dir=(next-x)/max(ds,.000001),shade;
   float hit,cover=1.;
   bool solid=false;
   if(rho>3.&&rho<27.&&abs(x.y)<7.)solid=intersectRock(x,dir,ds,shade,hit,cover,range);
   // h is an affine interval with photon energy at infinity set to one.
   bool opaque=solid&&cover>=1.;
   float affine=opaque?h*hit/max(ds,.000001):h;
   if(opaque)ds=hit;
   vec3 p=x+dir*ds*(.46+.08*jitterStep);
   float interval=physical>.5?affine/max(.006,1.-2./(r+length(next))):ds/max(.006,1.-1./r);
   if(rho<14.6&&abs(p.y)<4.*height)plasma(light,p,dir,physical>.5?affine:ds,path+.5*interval,observer);
   if(disk.w>0.&&rho<4.&&abs(p.y)>1.6){
    vec3 center=x+dir*ds*.5;
    float along=clamp(-dot(center.xz,dir.xz)/max(.001,dot(dir.xz,dir.xz)),-ds*.5,ds*.5);
    p=center+.56*along*dir;
    float width=.12+.057*abs(p.y);
    float jet=smoothstep(1.65,3.5,abs(p.y))*exp(-dot(p.xz,p.xz)/(width*width)-abs(p.y)*.16);
    // Optically thin illustrative bipolar flow. Measure emission in the
    // local outflow frame and account for the approaching/receding lobe.
    float jetClock=clock*2.,column=ds;
    if(physical>.5){
     float A=sqrt(1.-1./length(p));
     vec3 radial=normalize(p);
     vec3 localRay=normalize(dir+radial*dot(dir,radial)*(1./A-1.));
     const float beta=.72;
     float D=sqrt(1.-beta*beta)/(1.+beta*sign(p.y)*localRay.y);
     float shift=observer*A*D;
     column=affine*shift*shift*shift*shift/(A*D);
     jetClock=beta*(activity.y-path-.5*interval);
    }
    light.rgb+=light.a*column*vec3(.051,.14,.34)*jet*(.24+.7*noise3(vec3(p.xz*2.,abs(p.y)-jetClock)));
   }
   if(solid){light.rgb+=light.a*shade*cover;light.a*=1.-cover;}
   if(depth==55.&&light.a<.75){
    blocker=opaque;
    depth=range+(solid?hit:ds*.5);
   }
   range+=ds;path+=interval;
   acceleration=accel(next,L2);
   v=halfV+kick*acceleration;x=next;
  }
  vec3 stars=sky(normalize(v));
  if(escaped)light.rgb+=light.a*stars*pow(observer,physical>.5?4.:3.);
  // Negative range marks an opaque foreground hit for the local particle pass.
  color=vec4(min(light.rgb,vec3(180)),blocker?-depth:depth);
 }`;
 const resolve=common+`
 uniform sampler2D frame,previous;
 uniform mat3 basis,oldBasis;
 uniform vec3 displacement;
 uniform vec4 params;
 uniform float parity,upscale;
 // Each packed texel represents one horizontal pair. The missing pixel
 // uses its four measured neighbours, then the depth-tested prior frame.
 vec4 sampleFrame(vec2 point){
  if(parity<0.)return abs(texture(frame,point));
  vec2 pixel=clamp(point*res,vec2(.5),res-.5);
  float side=mod(floor(pixel.y)+parity,2.);
  pixel.x=clamp((pixel.x-side+.5)*.5,.5,ceil(res.x*.5)-.5);
  return abs(texture(frame,pixel/res));
 }
 void main(){
  vec2 pixel=floor(gl_FragCoord.xy);
  bool missing=parity>=0.&&mod(pixel.x+pixel.y+parity,2.)!=0.;
  vec4 cur=sampleFrame(uv);
  vec3 lo=cur.rgb,hi=lo;
  vec4 neighbours=vec4(0.);
  for(int i=0;i<4;i++){
   vec2 offset=i<2?vec2(1,0):vec2(0,1);
   vec4 tap=sampleFrame(uv+offset*(i%2==0?1.:-1.)/res);
   lo=min(lo,tap.rgb);hi=max(hi,tap.rgb);
   neighbours+=tap;
  }
  if(missing)cur=.25*neighbours;
  else if(upscale>0.){
   // Reuse the temporal clamp taps for subpixel AA before linear enlargement.
   // Smooth isolated steps while retaining the centre of a resolved edge.
   const vec3 luma=vec3(.2126,.7152,.0722);
   vec3 mean=.25*neighbours.rgb;
   float contrast=dot(hi-lo,luma);
   float subpixel=abs(dot(cur.rgb-mean,luma))/max(.001,contrast);
   float weight=smoothstep(.18,.8,subpixel)*smoothstep(.005,.08,contrast);
   cur.rgb=mix(cur.rgb,mean,.46*upscale*weight);
  }
  vec3 world=basis*normalize(vec3((uv-.5)*2.*res/res.y*params.x,1.))*cur.a+displacement;
  vec3 prior=transpose(oldBasis)*world;
  vec2 old=.5+.5*prior.xy/max(.01,prior.z)/params.y*res.y/res;
  vec4 prev=textureLod(previous,old,0.);
  float weight=params.z*(1.-smoothstep(.025,.22,abs(prev.a-cur.a)/max(.1,cur.a)));
  if(any(greaterThan(abs(old-.5),vec2(.5)))||prior.z<=0.)weight=0.;
  vec2 blur=(old-uv)*min(.42*params.w,.024/max(.001,length(old-uv)));
  vec3 hdr=mix(cur.rgb,clamp(prev.rgb,lo,hi),weight);
  if(dot(blur*res,blur*res)>.04)for(int i=1;i<=3;i++){
   vec4 tap=sampleFrame(uv+blur*float(i)/3.);
   hdr=mix(hdr,tap.rgb,.18*(1.-smoothstep(.05,.35,abs(tap.a-cur.a)/max(.1,cur.a))));
  }
  color=vec4(hdr,cur.a);
 }`;
 const meter=common+`
 uniform sampler2D frame,previous;
 uniform float dt;
 void main(){
  vec3 mean=textureLod(frame,vec2(.5),15.).rgb;
  float target=clamp(.43/sqrt(.025+dot(mean,vec3(.25,.65,.1))),.16,1.8);
  float old=texture(previous,vec2(.5)).r;
  color=vec4(mix(old,target,old==0.?1.:1.-exp(-dt*(target<old?2.:.7))));
 }`;
 // Persist only bright, diffuse light at 1/8 resolution. Peak decay is
 // independent of frame rate and a stationary highlight cannot accumulate.
 const halo=common+`
 uniform sampler2D frame,previous;
 uniform float decay;
 void main(){
  vec3 glow=vec3(0.);
  for(int j=0;j<3;j++){
   float level=3.+float(j)*1.5;
   vec2 off=.55*exp2(level)/res;
   glow+=.25*(textureLod(frame,uv+off,level)+textureLod(frame,uv-off,level)
    +textureLod(frame,uv+off*vec2(-1,1),level)+textureLod(frame,uv+off*vec2(1,-1),level)).rgb;
  }
  float retained=texture(previous,uv).a*decay;
  float peak=max(glow.r,max(glow.g,glow.b));
  color=vec4(glow,max(peak*smoothstep(.45,2.,peak),retained));
 }`;
 const finish=common+`
 uniform sampler2D frame,exposure,bloom;
 uniform vec4 optics;
 uniform float sensorNoise,replay,loss,vignetteStrength;
 uniform sampler2D receivedFrame;
 uniform vec3 burn;
 void main(){
  if(replay>.5){
   color=textureLod(frame,uv,0.);
   return;
  }
  if(loss>0.){
   // Lost slices retain the last decoded pixels, including their sensor grain.
   vec2 block=floor(uv*vec2(16.,9.));
   float seed=fract(clock*.73);
   float row=hash(vec2(block.y,seed));
   vec2 slice=vec2(floor((block.x+row*8.)/6.),block.y);
   if(hash(slice+vec2(seed,row))<loss){
    color=textureLod(receivedFrame,uv,0.);
    return;
   }
  }
  vec2 q=uv-.5;
  float vignette=1.-vignetteStrength*smoothstep(.055,.49,dot(q,q));
  if(physical>.5){
   // Neutral display mapping with fixed exposure for comparisons across views.
   vec3 hdr=textureLod(frame,uv,0.).rgb;
   hdr*=inversesqrt(1.+.55*max(0.,max(hdr.r,max(hdr.g,hdr.b))-.6));
   vec3 mapped=hdr/(1.+hdr);
   color=vec4(mix(12.92*mapped,1.055*pow(mapped,vec3(1./2.4))-.055,
    step(vec3(.0031308),mapped))*vignette,1.);
   return;
  }
  vec3 x=textureLod(frame,uv,0.).rgb;
  x.r=mix(x.r,textureLod(frame,uv+q/res,0.).r,.25);
  // Tangential spread increases off axis. Keep the focused core sharp.
  vec2 field=q*res/res.y;
  vec2 off=vec2(-field.y,field.x)*(1.+optics.z*16.*dot(field,field))/res;
  vec3 streak=.5*(textureLod(frame,uv+off,1.5).rgb+textureLod(frame,uv-off,1.5).rgb);
  vec4 halo=texture(bloom,uv);
  vec3 glow=halo.rgb+streak;
  float residual=max(0.,halo.a-max(halo.r,max(halo.g,halo.b)));
  x+=optics.x*glow*.048*smoothstep(0.,.008,x.r+glow.r*.014);
  x+=vec3(1.,.61,.32)*optics.w*.026*min(8.,residual);
  x*=texture(exposure,vec2(.5)).r;
  // A soft shoulder retains detail in the approaching, bright limb.
  float peak=max(x.r,max(x.g,x.b));
  x*=inversesqrt(1.+1.65*max(0.,peak-.36));
  x=x*(2.15*x+.05)/(x*(2.36*x+.64)+.15);
  x=mix(vec3(dot(x,vec3(.2126,.7152,.0722))),x,1.08);
  float grain=(hash(gl_FragCoord.xy+fract(clock))-.5)*(.0039+.033*optics.y+sensorNoise);
  vec3 display=pow(clamp(x,0.,1.),vec3(.4545))*vignette+grain;
  if(burn.z>0.){
   vec2 local=(uv-burn.xy)*vec2(4.,4.5);
   vec2 d=2.*local-1.;
   float mask=1.-smoothstep(.18,1.,dot(d,d));
   if(mask>0.){
    vec3 residualImage=textureLod(receivedFrame,local,0.).rgb;
    display=mix(display,residualImage*vec3(1.,.82,.61)+vec3(.17,.09,.035),mask*burn.z);
   }
  }
  color=vec4(display,1);
 }`;
 // Apply the pilot's loss of peripheral vision after compositing the visor.
 const vision=`#version 300 es
 precision highp float;
 in vec2 uv;
 uniform sampler2D composite;
 uniform vec2 tremor;
 uniform float blackout,aspect,vignetteStrength;
 out vec4 color;
 void main(){
  vec2 q=uv-.5;
  float load=blackout*smoothstep(.05,.56,length(q*vec2(aspect,1.)));
  vec2 st=.5+q*(1.-2.*max(abs(tremor.x),abs(tremor.y)))+tremor;
  vec3 rgb=texture(composite,st).rgb;
  if(load>.001){
   vec3 smear=vec3(0.);
   for(int i=1;i<=8;i++){
    float t=float(i)/8.;
    smear+=textureLod(composite,st-q*(.28*load*t*t),1.+2.8*load*t).rgb;
   }
   rgb=mix(rgb,smear/8.,.95*load);
   rgb=mix(rgb,vec3(dot(rgb,vec3(.2126,.7152,.0722))),.57*load);
  }
  float vignette=1.-vignetteStrength*smoothstep(.055,.49,dot(q,q));
  color=vec4(rgb*vignette*(1.-.94*load),1.);
 }`;
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false});
 if(!gl||!gl.getExtension('EXT_color_buffer_float'))throw Error('Odyssey requires WebGL2 and HDR framebuffers');
 const vertex=`#version 300 es
 out vec2 uv;
 void main(){
  uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(2.*uv-1.,0,1);
 }`;
 // Persistent polar cells. Each ring has its own co-rotating longitude grid.
 // Wrap cell IDs at the seam so a camera turn never reseeds the particles.
 const trailSegments=10;
 const emberVertex=sharedGLSL+`
 uniform float immersion,lens,gasTime,gasRate,thickness,abundance,physical;
 uniform vec3 eye,observerMotion;
 uniform mat3 basis;
 out vec3 radiance;
 out vec2 trail;
 out float particleRange;
 vec2 project(vec3 v){return v.xy/(lens*max(.035,v.z));}
 void main(){
  int id=gl_InstanceID;
  float stepR=.072;
  float ring=floor(length(eye.xz)/stepR)+float(id%41-20);
  float r=max(.6,(ring+.5)*stepR);
  float omega=r>=3.?inversesqrt(2.*r*r*r):sqrt(27./8.)*(1.-1./r)/(r*r);
  float cells=floor(6.2831853*r/.075+.5);
  float arc=6.2831853/cells;
  float origin=(atan(eye.z,eye.x)-gasTime*omega)/arc;
  float index=floor(origin)+float((id/41)%41-20);
  vec2 seed=vec2(ring,mod(index,cells));
  if(hash(seed+31.)>.12*abundance){gl_Position=vec4(2.,2.,2.,1.);return;}
  float a=(index+hash(seed))*arc+gasTime*omega;
  float y=(hash(seed+9.)-.5)*1.65*thickness*(.036+.021*r);
  vec3 radial=vec3(cos(a),0.,sin(a));
  vec3 tangent=vec3(-radial.z,0.,radial.x);
  vec3 offset=r*radial+vec3(0.,y,0.)-eye;
  vec3 head=offset*basis;
  float hot=pow(hash(seed+5.),4.);
  float fade=(1.-smoothstep(.52,1.25,length(offset)))*smoothstep(.055,.18,head.z);
  fade*=smoothstep(2.35,3.35,r)*(1.-smoothstep(8.,13.45,r));
  if(fade<.002){gl_Position=vec4(2.,2.,2.,1.);return;}
  trail=vec2(float(gl_VertexID/2)/${trailSegments}.,float(gl_VertexID%2)*2.-1.);
  float speed=r*omega*gasRate;
  float radius,sweep;
  vec3 drift=vec3(0.);
  if(physical>.5){
   float duration=min(.19+.14*hot,.33*head.z/max(.01,length(tangent*speed-observerMotion)));
   radius=r;
   sweep=duration*omega*gasRate;
   drift=duration*observerMotion;
  }else{
   float relative=speed-dot(observerMotion,tangent);
   // The moving head already carries parallax. Cinematic tails trace the
   // stream, with a wider angular sweep compressed into the local trail.
   // As the view becomes tangent to the ring, stop before its projected
   // turning point. Otherwise a foreshortened tail would fold over the head.
   vec3 tv=tangent*basis,rv=radial*basis;
   vec2 along=(tv.xy-head.xy*(tv.z/head.z))*sign(relative);
   vec2 outwards=rv.xy-head.xy*(rv.z/head.z);
   float turn=atan(max(.00001,dot(along,along)),-dot(along,outwards));
   sweep=min(.94+.22*hot,.70*turn)*sign(relative);
   // Edge-on arcs project onto a line. Keep these glints short.
   float tilt=abs(dot(along,vec2(-outwards.y,outwards.x)));
   float extent=min((.44+.32*hot)*abs(relative),.43*head.z)*mix(.45,1.,smoothstep(0.,.24,tilt));
   radius=extent/max(.001,abs(sweep));
  }
  float u=1.-trail.x,angle=u*sweep;
  float sn=sin(angle),cs=cos(angle);
  vec3 q=head+(radius*((cs-1.)*radial-sn*tangent)+u*drift)*basis;
  particleRange=length(q);
  // Differentiate the projected orbit at each sample, including foreshortening.
  vec3 velocity=(radius*sweep*(sn*radial+cs*tangent)-drift)*basis;
  vec2 motion=velocity.xy-q.xy*velocity.z/max(q.z,.035);
  vec2 dir=motion/max(.00001,length(motion));
  // Spread subpixel cores over adjacent pixels without adding energy.
  float footprint=max(3.2/res.y,.003+.004*hot)*(.42+.58*trail.x);
  float width=max(4.2/res.y,footprint);
  fade*=footprint/width;
  vec2 xy=project(q)+vec2(-dir.y,dir.x)*width*trail.y;
  gl_Position=vec4(xy*vec2(res.y/res.x,1.),0.,1.);
  radiance=vec3(1.,.48+.32*hot,.13+.34*hot)*fade*immersion*(.85+7.*hot);
 }`;
 const emberFragment=`#version 300 es
 precision highp float;
 in vec3 radiance;
 in vec2 trail;
 in float particleRange;
 uniform sampler2D sceneDepth;
 uniform float parity;
 out vec4 color;
 void main(){
  float d=trail.y*trail.y;
  float fade=smoothstep(0.,.78,trail.x)*(1.-smoothstep(.94,1.,trail.x));
  // Reuse the opacity depth in the packed ray buffer. This is a local
  // approximation along short sight lines, not a second trace per ember.
  ivec2 pixel=ivec2(gl_FragCoord.xy);
  if(parity>=0.)pixel.x/=2;
  float front=texelFetch(sceneDepth,pixel,0).a;
  // The volume range marks 75% transmission. Approximate the remaining
  // short column with the same local extinction rather than a hard clip.
  float visible=front<0.?step(particleRange,-front):exp(-.28768*particleRange/max(.035,front));
  float core=fade*(exp(-11.*d)+.21*exp(-3.*d))*visible;
  color=vec4(radiance*core,.19*core);
 }`;
 function link(source,vertexSource=vertex){
  const pr=gl.createProgram();
  for(const [type,code] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,source]]){
   const sh=gl.createShader(type);gl.shaderSource(sh,code);gl.compileShader(sh);
   gl.attachShader(pr,sh);gl.deleteShader(sh);
  }
  gl.linkProgram(pr);
  return pr;
 }
 function program(pr){
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getAttachedShaders(pr).map(sh=>gl.getShaderInfoLog(sh)).join(' ')+gl.getProgramInfoLog(pr));
  const loc={};
  for(let i=0;i<gl.getProgramParameter(pr,gl.ACTIVE_UNIFORMS);i++){
   const name=gl.getActiveUniform(pr,i).name.replace('[0]','');
   loc[name]=gl.getUniformLocation(pr,name);
  }
  return {pr,loc};
 }
 const parallel=gl.getExtension('KHR_parallel_shader_compile');
 const links=[scene,resolve,meter,finish,halo].map(source=>link(source));
 links.push(link(emberFragment,emberVertex));
 links.push(link(`#version 300 es
 precision highp float;
 in vec2 uv;
 uniform sampler2D panel,echoPanel,environment;
 uniform vec3 sway,lag;
 uniform float opacity,echoGain,reflectionLevel,astigmatism,glassHeight;
 out vec4 color;
 vec2 projectPanel(vec2 p,vec3 motion){
  p+=motion.xy+vec2(p.y*.5625,-p.x*1.77778)*motion.z;
  return (p*(.977+.066*dot(p,p))*vec2(1280.,720.)+vec2(400.,-120.))/vec2(800.,240.);
 }
 void main(){
  vec2 p=vec2(uv.x,1.-uv.y)-.5;
  vec2 st=projectPanel(p,sway);
  vec4 ink=texture(panel,st);
  // Projector bloom and the much fainter return from the outer glass.
  vec4 halo=textureLod(panel,st,2.4);
  vec2 shift=vec2(.003+.012*p.x,-.018)+sway.xy*.42;
  vec3 ghost=textureLod(panel,st+shift,1.25).rgb;
  vec3 after=textureLod(echoPanel,projectPanel(p,lag),1.35).rgb;
  vec2 glass=st*2.-1.;
  float mask=1.-smoothstep(.49,1.,dot(glass,glass));
  vec2 reflected=vec2(1.-uv.x,.76-uv.y)+sway.xy*3.+.036*glass*glass;
  vec3 light=textureLod(environment,reflected,reflectionLevel).rgb;
  light=light/(1.+light);
  float glint=1.-smoothstep(0.,.14,abs(glass.x+.46*glass.y+.52+7.*sway.x));
  mask*=glassHeight;
  vec3 sheen=mask*(light*.11+vec3(.18,.72,1.)*(.026+.064*glint));
  vec2 axis=vec2(p.y,-p.x)*vec2(.035,.065)*astigmatism;
  vec3 flare=.5*(textureLod(panel,st+axis,3.).rgb+textureLod(panel,st-axis,3.).rgb);
  vec3 glow=halo.rgb*.64+flare*.46+textureLod(panel,st,4.5).rgb*.38+ghost*vec3(.045,.095,.14)+max(after-ink.rgb,vec3(0.))*echoGain;
  glow*=1.-.84*ink.a;
  float edge=smoothstep(0.,.065,min(st.y,1.-st.y));
  color=vec4(1.12*ink.rgb+glow+sheen,.91*ink.a+.10*mask)*opacity*edge;
 }`));
 links.push(link(vision));
 s.linked={gl,parallel,program:links[0]};
 let programs;
 const T=gl.TEXTURE_2D,V=gl.TEXTURE_3D,F=gl.FRAMEBUFFER;
 const textures=[];
 function texture(target=T,filter=gl.LINEAR,repeat=false){
  const tex=gl.createTexture();textures.push(tex);gl.bindTexture(target,tex);
  gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,filter);
  gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,filter===gl.NEAREST?filter:gl.LINEAR);
  for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(target,axis,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);
  return tex;
 }
 const field=texture(T,gl.LINEAR,true),noise=new Uint8Array(256*256*2);
 for(let i=0;i<65536;i++)noise[i*2]=random()*256;
 for(let i=0;i<65536;i++)noise[i*2+1]=noise[2*(((i+37)&255)+(((i>>8)+17)&255)*256)];
 gl.texImage2D(T,0,gl.RG8,256,256,0,gl.RG,gl.UNSIGNED_BYTE,noise);
 const objects=texture(T,gl.NEAREST);
 gl.texImage2D(T,0,gl.RGBA32F,64,64,0,gl.RGBA,gl.FLOAT,null);
 const cells=texture(V,gl.NEAREST);
 gl.texImage3D(V,0,gl.RGBA16UI,32,10,32,0,gl.RGBA_INTEGER,gl.UNSIGNED_SHORT,null);
 const targets=Array.from({length:7},(_,i)=>({
  fbo:gl.createFramebuffer(),tex:texture(T,i===1||i===2?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR)
 }));
 s.dispose=()=>{
  gl.deleteFramebuffer(visorTarget.fbo);
  targets.forEach(x=>gl.deleteFramebuffer(x.fbo));
  links.forEach(pr=>gl.deleteProgram(pr));
  textures.forEach(x=>gl.deleteTexture(x));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
 };
 // Store only the last delivered, tone-mapped frame, including its sensor noise.
 const received=texture(T,gl.NEAREST),imprint=texture();
 let burnTime=0,burnX=0,burnY=0,burnPeak=0;
 // Render straight into the visor target. Keeping it off the default framebuffer
 // avoids a full-size read/copy before the pilot's final visual effects.
 const composite=texture(),visorTarget={fbo:gl.createFramebuffer(),tex:composite};
 const reducedMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;
 let hud,clearTime=0,alertAge=0,alarmPhase=0;
 // Cut-corner strokes keep the changing range readout a fixed width.
 function rangeDigits(c,value,tint){
  const strokes=[[3,0,21,0],[24,3,24,17],[24,23,24,37],[3,40,21,40],[0,23,0,37],[0,3,0,17],[3,20,21,20]];
  const masks=[63,6,91,79,102,109,125,7,127,111];
  c.save();c.translate(-85,217);c.strokeStyle=c.fillStyle=tint;
  c.shadowBlur=8;c.shadowColor='#79dfff';c.lineWidth=4.5;
  for(const digit of value.toFixed(3)){
   if(digit==='.'){c.fillRect(0,36,5,5);c.translate(13,0);continue;}
   c.beginPath();
   strokes.forEach(([x,y,u,v],i)=>{
    if(masks[+digit]&(1<<i)){c.moveTo(x,y);c.lineTo(u,v);}
   });
   c.stroke();c.translate(34,0);
  }
  c.restore();
 }
 function warning(cam,w,h,environment,physical,spin,astigmatism,opacity,reduced){
  const r=Math.hypot(...cam.eye);
  if(!opacity){if(hud)hud.stamp=null;return;}
  if(!hud){
   const sheet=document.createElement('canvas');
   sheet.width=800;sheet.height=240;
   hud={ctx:sheet.getContext('2d'),tex:texture(T,gl.LINEAR_MIPMAP_LINEAR),previous:texture(T,gl.LINEAR_MIPMAP_LINEAR),stamp:null};
  }
  const c=hud.ctx;
  const {safe,danger,entry,pulse,level}=annunciator(r,cam.outbound,alertAge,reduced,alarmPhase);
  const pt=!document.documentElement.lang||document.documentElement.lang.startsWith('pt');
  const red='#ff4935',ice='#83f6ff',white='#ffefe1',amber='#ffb55b';

  const green='#65ffa9';
  const emergency=!cam.outbound&&r<1.25;
  const accent=safe?green:cam.outbound?ice:r>=2?amber:red;
  const flash=level*pulse;
  const folding=safe&&clearTime>=1.85&&!reducedMotion;
  const blink=entry&&!reduced;
  const width=Math.round(.8*Math.min(w,h*16/9)),height=Math.round(width*9/16);
  if(hud.stamp===null||hud.tick!==Math.floor(alertAge*30)){
   hud.last=hud.stamp;
   hud.stamp=alertAge;
   hud.lag=hud.pose??{...visor};
   hud.pose={...visor};
   [hud.tex,hud.previous]=[hud.previous,hud.tex];
   hud.tick=Math.floor(alertAge*30);
   c.clearRect(0,0,800,240);
   c.save();c.translate(400,-120);
   const fold=foldVisor(clearTime);
   c.save();
   if(folding){
    c.translate(0,250);c.scale(1,fold.height);c.translate(0,-250);
   }
   const line=(pts,col,size=2)=>{
    c.strokeStyle=col;c.lineWidth=size;c.beginPath();
    for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
    c.stroke();
   };
   const label=(str,x,y,size,col,weight=600)=>{
    c.textAlign='center';c.fillStyle=col;c.font=weight+' '+size+'px Space, sans-serif';c.letterSpacing=size>=18?'1.7px':'.55px';
    c.shadowColor='#020711';c.shadowBlur=7;c.fillText(str,x,y);c.fillText(str,x,y);c.shadowBlur=0;
   };
   const glow=(x,y,rx,ry,col)=>{
    c.save();c.translate(x,y);c.scale(rx,ry);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,col);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
   };
   glow(0,258,390,116,'rgba(0,6,14,.84)');
   // Floating bevels catch the light without enclosing the scale in a box.
   const rim=c.createLinearGradient(-337,0,337,0);
   for(const [u,alpha] of [[0,0],[.1,.58],[.38,.05],[.62,.05],[.9,.58],[1,0]])
    rim.addColorStop(u,'rgba(122,231,255,'+alpha+')');
   line([-337,259,-309,259,-281,231,-103,231],rim,1.5);
   line([103,231,281,231,309,259,337,259],rim,1.5);
   glow(0,252,145,35,'rgba(115,220,255,.12)');
   const {boundary,end,unit,x:scale,weight}=rangeScale(r);
   const pos=scale(r),cut=scale(safetyRadius);
   glow(-228,292,145,65,'rgba(255,22,5,'+(.27+danger*(.19+.24*pulse))+')');
   c.shadowBlur=10;c.shadowColor=red;
   for(let x=-280;x<boundary-8;x+=10)line([x,293,x+8,279],red,4);
   line([-280,296,boundary,296],red,3);
   line([boundary,270,boundary,304],white,3);
   c.shadowColor=ice;
   line([boundary,288,end,288],ice,2);
   if(cut<end)line([cut,288,end,288],green,2);
   // Each layer is anchored to true radii. Introduce subdivisions only
   // once they have enough room, in a single stroke per layer.
   c.shadowBlur=0;
   for(const [step,height,skip] of [[.1,12,0],[.05,8,2],[.01,6,5]]){
    const strength=smooth(7,14,unit*step);
    if(!strength)continue;
    c.globalAlpha=strength;c.strokeStyle=ice;c.lineWidth=1.6;c.beginPath();
    for(let i=1;i*step*unit<=end-boundary;i++){
     if(skip&&i%skip===0)continue;
     const x=boundary+i*step*unit;
     c.moveTo(x,289);c.lineTo(x,289+height);
    }
    c.stroke();
   }
   c.globalAlpha=1;
   label(pt?'SEM RETORNO':'NO RETURN',-252,321,15,'#ff7660');
   label('1.000',boundary,321,17,white);
   // Crossfade intermediate numerals without ever moving a landmark.
   const stride=unit<265?10:unit<495?5:1;
   for(let i=stride;i*unit/20<=end-boundary;i+=stride){
    const mark=i%10===0;
    const alpha=weight(i);
    if(!alpha)continue;
    const radius=1+i/20,x=scale(radius);
    const title=radius===1.5?(pt?'FÓTONS':'PHOTONS'):radius===safetyRadius?(pt?'SEGURANÇA':'SAFETY'):radius===3?'ISCO':'';
    const color=radius===safetyRadius?green:radius===1.5?'#ffce85':radius===3?'#c5b0ff':ice;
    c.globalAlpha=alpha*smooth(0,20,end-x);
    if(title){
     c.shadowColor=color;c.shadowBlur=6;
     line([x,277,x,304],color,3);
     const ink=c.globalAlpha;
     c.globalAlpha*=radius===1.5?smooth(162,183,unit):smooth(75,100,unit);
     label(title,x,340,15,color);
     c.globalAlpha=ink;
    }else line([x,289,x,303],color,2);
    // The marginally bound orbit coincides with our fictional safety cut.
    if(radius===safetyRadius&&unit>=162)label('2.0 · IBCO',x,321,16,color);
    else label(radius.toFixed(mark?1:2),x,321,17,color);
   }
   c.globalAlpha=1;
   // The separate Kerr readout never redefines the simulated horizon.
   if(r<1.5){
    const band=ergoBand(spin,cam.eye[1]/r);
    c.globalAlpha=1-smooth(1.27,1.5,r);
    const ergo=pt?'ERGOSFERA':'ERGOSPHERE';
    label(band?'KERR  •  '+ergo+'   '+band[0].toFixed(3)+' – '+band[1].toFixed(3)+' Rs':
     (pt?'SEM ERGOSFERA':'NO ERGOSPHERE')+(spin?'':'   •   a* = 0'),-153,340,15,band?'#e6baff':'#99c8d7');
   }
   c.globalAlpha=1;
   c.shadowColor=safe?green:amber;c.shadowBlur=6;
   line([pos-7,264,pos,274,pos+7,264],safe?green:amber,4);
   line([pos,274,pos,292],safe?green:amber,2);
   c.shadowBlur=0;
   rangeDigits(c,r,safe?'#b0ffe0':white);
   label('Rs',84,255,20,ice);
   const msg=blink?(pt?'PERIGO  •  APROXIMAÇÃO':'WARNING  •  PROXIMITY'):
    safe?(pt?'SAÍDA CONFIRMADA':'ESCAPE CONFIRMED'):
    cam.outbound?(pt?'EM FUGA':'ESCAPING'):
    emergency?(pt?'INICIAR SAÍDA DE EMERGÊNCIA':'INITIATE EMERGENCY ESCAPE'):
    r<1.5?(pt?'MARGEM CRÍTICA':'CRITICAL CLEARANCE'):
    r<2?(pt?'LIMITE EXCEDIDO':'LIMIT EXCEEDED'):
    (pt?'ALERTA DE PROXIMIDADE':'PROXIMITY ALERT');
   glow(0,192,275,44,safe?'rgba(20,255,121,.45)':cam.outbound?'rgba(48,210,255,.22)':
    'rgba(255,40,5,'+(.19+.55*flash)+')');
   if(blink&&pulse>.5){
    c.save();
    c.shadowColor='#ff3900';c.shadowBlur=16;
    c.fillStyle='rgba(255,58,8,.75)';
    c.beginPath();
    for(const [x,y] of [[-192,173],[192,173],[176,211],[-176,211]])c.lineTo(x,y);
    c.closePath();c.fill();
    line([-188,173,188,173],amber,2);
    c.restore();
   }
   c.shadowBlur=6;c.shadowColor=accent;
   for(const side of [-1,1]){
    c.save();c.scale(side,1);
    // A short inward chase signals the boundary crossing without a screen flash.
    for(let j=0;j<3;j++){
     const x=202+17*j+(blink?44*(1-(alertAge*2)%1):13*(1-pulse));
     c.globalAlpha=safe?.28:.14+(.83-.19*j)*flash;
     line([x+9,182,x,192,x+9,202],accent,4);
    }
    c.globalAlpha=.4+.59*flash;
    line([108,248,138,248,151,235,263,235],accent,1.5);
    for(let j=0;j<9;j++){
     const x=164+11*j;
     c.globalAlpha=(j<Math.ceil(9*level)?.5+.48*pulse:.14);
     line([x,253,x+5,243],accent,4);
    }
    c.restore();
   }
   c.shadowBlur=0;
   c.globalAlpha=safe||cam.outbound?1:.65+.35*pulse;
   label(msg,0,199,emergency?19:21,flash>.6?white:accent,700);
   c.restore();
   if(folding){
    const extent=280*fold.width;
    const power=1-fold.height;
    c.shadowBlur=12;c.shadowColor=green;
    if(extent>0)line([-extent,250,extent,250],green,3*power+.01);
    for(const side of [-1,1]){
     const x=side*extent;
     glow(x,250,34,16,'rgba(52,255,172,'+power*.7+')');
     c.fillStyle='rgba(218,255,241,'+power+')';
     c.fillRect(x-3,247,6,6);
    }
   }
   c.restore();
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(T,hud.tex);
   gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
   gl.texImage2D(T,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c.canvas);
   gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
   gl.generateMipmap(T);
  }
  const bottom=Math.round(h*.025);
  gl.viewport((w-width)>>1,bottom,width,height);
  gl.enable(gl.SCISSOR_TEST);
  gl.scissor(Math.floor(w/2-width*.35),bottom,Math.ceil(width*.7),Math.ceil(height*.39));
  const {pr,loc}=programs[6];gl.useProgram(pr);
  for(const [unit,name,tex] of [[0,'panel',hud.tex],[1,'echoPanel',hud.last===null?hud.tex:hud.previous],[2,'environment',environment]]){
   gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(T,tex);gl.uniform1i(loc[name],unit);
  }
  gl.uniform1f(loc.reflectionLevel,physical?0:3.5);
  gl.uniform1f(loc.echoGain,folding||blink||hud.last===null?0:.32*exp(-(alertAge-hud.last)/.084));
  gl.uniform3f(loc.lag,hud.lag.x,hud.lag.y,hud.lag.roll);
  gl.uniform3f(loc.sway,visor.x,visor.y,visor.roll);
  gl.uniform1f(loc.opacity,opacity*(blink?.18+.82*pulse:1));
  gl.uniform1f(loc.astigmatism,astigmatism);
  gl.uniform1f(loc.glassHeight,folding?foldVisor(clearTime).height:1);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND);gl.disable(gl.SCISSOR_TEST);
 }
 let W=0,H=0,count=0,old,lastAdaptive;
 function pass(index,out,uniforms,inputs,points=0){
  const {pr,loc}=programs[index];gl.useProgram(pr);
  gl.bindFramebuffer(F,out?.fbo??null);
  const packed=index===0&&uniforms.parity>=0;
  gl.viewport(0,0,packed?Math.ceil(W/2):out?.width??canvas.width,out?.height??canvas.height);
  for(const [key,v] of Object.entries({res:[W,H],clock:time,...uniforms})){
   if(loc[key]==null)continue;
   if(typeof v==='number')gl.uniform1f(loc[key],v);
   else if(v.length===9)gl.uniformMatrix3fv(loc[key],false,v);
   else gl['uniform'+min(4,v.length)+'fv'](loc[key],v);
  }
  let i=0;
  for(const [key,tex] of Object.entries(inputs)){
   gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(tex===cells?V:T,tex);gl.uniform1i(loc[key],i++);
  }
  if(points){
   gl.enable(gl.BLEND);
   gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);
   gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,2*(trailSegments+1),points);
   gl.disable(gl.BLEND);
  }else gl.drawArrays(gl.TRIANGLES,0,3);
 }
 s.draw=(p,a)=>{
  programs??=links.map(program);
  const o=a.presetParams||{},m=o.model??0,q=[.59,.8,1,1.25,1.55][Math.round(o.quality??2)];
  const dt=min(.1,a.analysisDt??a.dt??.016),step=min(.25,a.dt??.016);
  if(model!==m){
   model=m;old=null;steering=null;previousEye=null;
   if(hud)hud.stamp=null;
   clearTime=alertAge=0;
   visor.x=visor.y=visor.roll=0;
   buffet.x=buffet.y=buffet.vx=buffet.vy=0;
   impactOrbit=null;burst[3]=0;nextBurst=time+1.2;
   sides.fill(0);travel=0;}
  const physical=o.opticalFilter===1?1:0;
  const priorFlow=flow;
  time+=step;
  const proximity=listen(a,dt,step,m,o,old?.eye);
  const cam=pose(travel,m,audio.dolly*proximity),prior=old||cam;
  if(physical){
   const predicted=flightFrame(cam.eye,add(cam.eye,prior.eye,-1),step*3);
   coordinateTime=old?.physical?coordinateTime+predicted.elapsed:time;
   cam.predictedDuration=predicted.elapsed;
  }else coordinateTime=time;
  const gain=beatGain(cam.eye);
  updateBurst(cam,o,gain);
  populate(o,m,cam.eye,step);
  const effects=interference(cam.eye,prior.eye,o);
  if(m===skim&&!physical){
   const stress=1-smooth(1.055,1.52,Math.hypot(...cam.eye));
   effects.noise+=.125*stress;
   effects.glitch=max(effects.glitch,.54*stress**5);
   effects.buffet=.34*stress+.84*cam.boost;
  }
  shakeCamera(cam,gain*(o.shake??1),max(effects.friction,effects.buffet??0),step);
  cam.basis=[...cam.right,...cam.up,...cam.forward];
  const delta=stabilize(cam,old,step);
  let sourceRate=(flow-priorFlow)/max(step,.00001);
  if(physical){
   const local=flightFrame(cam.eye,delta,step*3);
   if(old?.physical)coordinateTime+=local.elapsed-cam.predictedDuration;
   cam.velocity=local.velocity;
   sourceRate=local.elapsed/max(step,.00001);
  }
  const w=max(1,Math.round(p.width*(a.shaderScale??1))),h=max(1,Math.round(p.height*(a.shaderScale??1)));
  const distance=Math.hypot(...cam.eye);
  clearTime=cam.outbound&&distance>=safetyRadius?clearTime+dt:0;
  const opacity=m===skim&&o.visor!==0?warningOpacity(distance,cam.outbound,clearTime):0;
  alertAge=opacity?alertAge+dt:0;
  // Integrate cadence so changing radius never causes a burst of skipped beats.
  alarmPhase=alertAge<1.5?0:(alarmPhase+dt*(.82+.62*(1-smooth(1.055,2,distance))))%1;
  const reduced=reducedMotion||o.alertPulse===0;
  const vignetteStrength=o.vignette===0?0:.48;
  const throughVisor=m===skim&&!physical&&o.gForce!==0&&(opacity>0||cam.blackout>0);
  const resized=canvas.width!==w||canvas.height!==h;
  const reset=resized||old?.physical!==physical||physical;
  const diskDrop=diskLoss(physical?0:effects.density,dt,reset);
  const packet=receive(occasionalLoss(physical?0:max(effects.glitch,diskDrop)),dt,reset);
  if(reset||packet==='capture')burnTime=burnPeak=0;
  if(packet==='live'){
   burnTime=max(0,burnTime-dt);
   burnPeak=0;
  }
  if(resized){canvas.width=w;canvas.height=h;}
  const adaptive=o.adaptive!==0;
  const ceiling=min(1,(o.resolution??1)*sqrt(q));
  const ratio=sceneScale(w,h,ceiling,adaptive,dt,!old||lastAdaptive!==adaptive);
  lastAdaptive=adaptive;
  if(W!==Math.ceil(w*ratio)||H!==Math.ceil(h*ratio)){
   W=Math.ceil(w*ratio);H=Math.ceil(h*ratio);old=null;
   targets.forEach((target,i)=>{
    const {tex,fbo}=target;
    const meter=i===3||i===4;
    if(meter&&count)return;
    target.width=meter?1:i>=5?Math.ceil(W/8):W;
    target.height=meter?1:i>=5?Math.ceil(H/8):H;
    gl.bindTexture(T,tex);gl.texImage2D(T,0,gl.RGBA16F,target.width,target.height,0,gl.RGBA,gl.HALF_FLOAT,null);
    if(i===1||i===2)gl.generateMipmap(T);
    gl.bindFramebuffer(F,fbo);gl.framebufferTexture2D(F,gl.COLOR_ATTACHMENT0,T,tex,0);
    if(gl.checkFramebufferStatus(F)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete HDR buffer');
   });
  }
  gl.bindTexture(V,cells);gl.texSubImage3D(V,0,0,0,0,32,10,32,gl.RGBA_INTEGER,gl.UNSIGNED_SHORT,grid);
  gl.bindTexture(T,objects);gl.texSubImage2D(T,0,0,0,64,64,gl.RGBA,gl.FLOAT,bodies);
  const [raw,A,B,C,D,glowA,glowB]=targets,even=count%2===0,current=even?A:B,history=even?B:A,exposure=even?C:D;
  const music=(physical||o.diskMusic===0)?0:gain,taa=o.history??.65;
  const continuous=old?.physical===physical;
  cam.physical=physical;
  const b=audio.bands.map(level=>level*music);
  // Keep full samples on cuts, at small sizes and in Ultra/Cinematic.
  const parity=continuous&&taa>0&&q<=1&&h>=900&&H>=480?count%2:-1;
  const spin=physical?0:m===5?.84:(o.spin??0);
  pass(0,raw,{physical,parity,music,burst,eye:cam.eye,basis:cam.basis,lens:cam.lens,velocity:cam.velocity,
   bands:[b[0],b[1],b[2],(b[3]+b[4])*.5],activity:[b[5],physical?coordinateTime:flow,music?audio.shock:10,max(0,time-burst[2])],
   quality:[(o.integration??1)*q,(o.samples??6)*q,(o.detail??1)*q*(m===2?1.4:1),(o.ring??1)*(m===4?1.6:1)],
   disk:[o.thickness??1,o.heat??1,spin,o.jets??1],
   echo:[delay,music*(o.echo??1)*(m===4?2.5:1)],
   events:audio.events},{field,cells,objects});
  pass(1,current,{parity,upscale:clamp(2*(1-ratio)),basis:cam.basis,oldBasis:prior.basis,displacement:delta,
   params:[cam.lens,prior.lens,continuous?taa:0,continuous&&!physical?(o.blur??.6):0]},{frame:raw.tex,previous:history.tex});
  // Add light before bloom and exposure, preserving the depth in alpha.
  const dust=o.dust??1;
  if(effects.density>0&&dust>0){
   const gasRate=sourceRate;
   pass(5,current,{physical,eye:cam.eye,basis:cam.basis,observerMotion:mul(delta,1/max(step,.00001)),
    gasRate,gasTime:physical?coordinateTime:flow,thickness:o.thickness??1,immersion:sqrt(effects.density),
    lens:cam.lens,abundance:dust,parity},{sceneDepth:raw.tex},41*41);
  }
  if(!physical){
   gl.bindTexture(T,current.tex);gl.generateMipmap(T);
   pass(2,exposure,{dt},{frame:current.tex,previous:(even?D:C).tex});
   const bloom=even?glowA:glowB,retention=o.retention??.55;
   const decay=continuous&&retention>0?exp(-dt/(.24*retention)):0;
   pass(4,bloom,{decay},{frame:current.tex,previous:(even?glowB:glowA).tex});
   const destination=throughVisor?visorTarget:null;
   if(destination&&(destination.width!==w||destination.height!==h)){
    destination.width=w;destination.height=h;
    gl.bindTexture(T,composite);
    gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texImage2D(T,0,gl.RGB8,w,h,0,gl.RGB,gl.UNSIGNED_BYTE,null);
    gl.bindFramebuffer(F,destination.fbo);
    gl.framebufferTexture2D(F,gl.COLOR_ATTACHMENT0,T,composite,0);
    if(gl.checkFramebufferStatus(F)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete visor buffer');
   }
   if(packet==='repeat'){
    pass(3,destination,{physical,replay:1},{frame:received});
   }else{
    const fading=packet==='live'&&burnTime>0;
    const burn=[burnX,burnY,fading?.55*smooth(0,3.2,burnTime):0];
    pass(3,destination,{physical,replay:0,vignetteStrength:throughVisor?0:vignetteStrength,burn,loss:packet==='partial'?.91*missing:0,sensorNoise:effects.noise,optics:[o.bloom??.8,o.grain??.15,o.astigmatism??1.25,retention]},
     {frame:current.tex,exposure:exposure.tex,bloom:bloom.tex,receivedFrame:packet==='partial'?received:fading?imprint:current.tex});
    if(packet==='capture'||packet==='partial'){
     gl.bindTexture(T,received);
     if(received.width!==w||received.height!==h){
      gl.texImage2D(T,0,gl.RGB8,w,h,0,gl.RGB,gl.UNSIGNED_BYTE,null);
      received.width=w;received.height=h;
     }
     gl.copyTexSubImage2D(T,0,0,0,0,0,w,h);
     // Keep a small crop of the damaged transmission as the receiver recovers.
     if(effects.glitch>max(.55,burnPeak)){
      if(!burnPeak){
       burnX=.375+.22*Math.cos(time*3.);
       burnY=.39+.21*Math.sin(time*3.);
      }
      burnPeak=effects.glitch;
      burnTime=3.2;
      gl.bindTexture(T,imprint);
      gl.copyTexImage2D(T,0,gl.RGB,Math.floor(w*burnX),Math.floor(h*burnY),Math.ceil(w/4),Math.ceil(h/4.5),0);
     }
    }
   }
  }else{
   pass(3,null,{physical,replay:0,loss:0,vignetteStrength},{frame:current.tex});
  }
  if(m===skim)warning(cam,w,h,current.tex,physical,spin,o.astigmatism??1.25,opacity,reduced);
  if(throughVisor){
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(T,composite);
   gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,cam.blackout>.001?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
   if(cam.blackout>.001)gl.generateMipmap(T);
   pass(7,null,{aspect:w/h,vignetteStrength,blackout:cam.blackout,tremor:[cam.tremor[0]*h/w,cam.tremor[1]]},{composite});
  }
  old=cam;count++;
  if(a.directWebGL&&a.presentWebGL)a.presentWebGL(canvas);
  else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
 };
}
if(!s.preparing)s.draw(p,a);
