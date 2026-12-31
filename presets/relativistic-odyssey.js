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
 const colossal=6,polar=7,skim=8,plunge=9;
 const ocean=10,eclipse=11,giant=12,sea=13,cabin=14,lastLight=15;
 const fallLengths=[72,120,180,300];
 let restartFall=0,previousPath=-1;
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
  const near=1.32,far=42,major=(far+near)/2,minor=sqrt(near*far);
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
 const safetyRadius=2,warningRadius=2.65;
 const clearHold=3,blinkDuration=1.5;
 function advanceClearTime(radius,outbound,elapsed,dt){
  // Hold until we have cleared both the alarm zone and the pilot blackout.
  return outbound&&radius>=warningRadius?elapsed+dt:0;
 }
 function warningOpacity(r,outbound,elapsed){
  return Number(outbound?r<warningRadius||elapsed<clearHold+blinkDuration:r<warningRadius);
 }
 // Keep 1 Rs registered to the no-return hatch. The visible interval grows
 // sublinearly with clearance, so the cursor still moves out as we zoom out.
 function rangeScale(radius,horizon=1,falling=false){
  const gap=max(0,radius-horizon);
  const span=.20+1.13*gap+.265*sqrt(gap);
  // On the one-way route, make room for the cursor inside the horizon.
  const boundary=falling?96-254*smooth(0,.48,gap):-158,end=280;
  const unit=falling&&radius<horizon?920/Math.hypot(1,(horizon-radius)*920/334):(end-boundary)/span;
  const x=value=>boundary+(value-horizon)*unit;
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
 // Boyer-Lindquist radii in Rs=2M units. Positive spin follows the disk.
 function ergoBand(spin,cosTheta,charge=0){
  const a2=clamp(spin*spin),mu2=clamp(cosTheta*cosTheta),q2=charge*charge;
  if(!a2||mu2===1)return null;
  return [.5*(1+sqrt(max(0,1-a2-q2))),.5*(1+sqrt(max(0,1-a2*mu2-q2)))];
 }
 function spacetime(o){
  const spin=max(-1,min(1,o.spin??(o.model===5?.84:0)));
  const charge=min(abs(o.charge??0),sqrt(max(0,1-spin*spin)));
  const a=spin/2,Q2=charge*charge/4,horizon=.5+sqrt(max(0,.25-a*a-Q2));
  const magnetism=clamp(o.magnetism??0);
  if(!a&&!Q2)return {spin,charge,a,Q2,horizon,magnetism,orbit:[3,sqrt(8/9),sqrt(3)]};
  // Marginal radial stability of a neutral equatorial orbit (M=1/2).
  // Follow the positive angular velocity branch for either sign of a.
  let lo=horizon,hi=5;
  for(let i=0;i<30;i++){
   const r=(lo+hi)/2;
   const stability=.5*r*(r*r-3*r+9*Q2-3*a*a)+4*Q2*(a*a-Q2)+8*a*(.5*r-Q2)**1.5;
   if(stability>0)hi=r;else lo=r;
  }
  // Sample the constants just outside the degenerate extremal orbit.
  const r=max(hi,horizon+.0001),b=sqrt(.5*r-Q2);
  const den=r*sqrt(max(1e-12,r*r-1.5*r+2*Q2+2*a*b));
  return {spin,charge,a,Q2,horizon,magnetism,orbit:[hi,
   (r*r-r+Q2+a*b)/den,(b*(r*r+a*a)-a*(r-Q2))/den]};
 }
 // Three localized pulses, red on approach and green on departure.
 function annunciator(r,outbound,age,reduced=false,alarmPhase=0,elapsed=0){
  const safe=outbound&&r>=safetyRadius;
  const danger=1-smooth(1.055,safetyRadius,r);
  const entry=!outbound&&age<blinkDuration;
  const exit=safe&&r>=warningRadius&&elapsed>=clearHold&&elapsed<clearHold+blinkDuration;
  const blink=(entry||exit)&&!reduced;
  // Start the departure sequence dim so the first pulse stands apart
  // from the steady green confirmation. End dim before switching off.
  const phase=entry?age*2:exit?(elapsed-clearHold)*2+.72:alarmPhase;
  const cycle=phase-Math.floor(phase);
  const beat=1-smooth(.16,.61,cycle);
  const pulse=blink?1-smooth(.39,.48,cycle):reduced||safe?.35:.22+.78*beat;
  const level=safe?0:outbound?.55*danger:entry?1:.48+.52*danger;
  return {safe,danger,entry,pulse,level,blink,cycle};
 }
 // Powered flyby, not a free orbit. Look toward the shrinking escape cone
 // inside the photon sphere, then bank back to watch the hole recede.
 function skimPose(u,closest=1.055){
  const phase=u-1.65;
  const offset=1-cos(phase);
  const r=closest+offset*(.42+8.86*offset/(offset+.22));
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
 // One-way fall with zero angular momentum. The playback slows near the
 // horizon. Integrate proper time, advanced time and ingoing azimuth in r.
 function plungePose(u,{horizon,a,Q2}){
  const lap=Math.floor(u),phase=u-lap,approach=clamp(phase*4),inside=clamp((phase-.25)/.75);
  const start=horizon+6.1,end=max(.32,min(horizon-.08,1-horizon+.04));
  // Match dr/dt at the crossing, then ease down to a slow final drift.
  const depth=horizon-end,remaining=1-approach;
  const descent=inside*(.6+inside*(1.6-1.2*inside));
  const r=horizon+depth*(.2*remaining-descent)+(6.1-.2*depth)*remaining**2.5;
  // Each replay starts on a different meridian and keeps its own latitude.
  const bearing=lap*2.39996323;
  const y=.32+.16*sin(bearing),s=sqrt(1-y*y),dr=(start-r)/32;
  let proper=0,advanced=0,angle=bearing;
  for(let i=0;i<32;i++){
   const x=r+(i+.5)*dr,B=x*x+a*a,S=B-a*a*s*s;
   const V=sqrt(B*(x-Q2));
   proper+=dr*S/V;
   advanced+=dr*(B*B/(B+V)-a*a*s*s)/V;
   angle-=dr*a/(B+V);
  }
  const outward=[s*cos(angle),y,s*sin(angle)],tangent=[-sin(angle),0,cos(angle)];
  const inward=mul(outward,-1),up=cross(tangent,inward);
  // Turn slowly back toward the sky. Open the lens into a stereographic
  // projection so the entire shrinking celestial image stays in view.
  const reveal=smooth(.02,.6,inside),projection=smooth(.1,.5,inside);
  // Tilt the final view toward the centre of the positive-energy sky
  // in the rotating frame. Otherwise its rim can cross the rear pole.
  const drag=Math.atan(a*s*sqrt((r-Q2)/((r*r+a*a*y*y)*(r*r+a*a))));
  const pan=.07+.92*smooth(.08,1,approach)+(PI+drag-.99)*reveal;
  const forward=turn(inward,tangent,pan),level=turn(tangent,inward,-pan);
  const roll=.2*sin(approach*2.1)+(.48+.29*sin(bearing))*smooth(0,.9,inside);
  const right=turn(level,up,roll);
  const lens=(.56+.42*smooth(0,1,approach)+3.1*reveal)*exp(3.8*smooth(.48,1,inside)**2);
  const B=r*r+a*a,D=(r-horizon)*(r-1+horizon);
  const rate=r>horizon?(B*B-D*a*a*s*s)/(D*(B-a*a*s*s)):null;
  return {phase,inside,proper,advanced,rate,eye:mul(outward,r),forward,right,up:cross(right,forward),
   lens,projection,fade:smooth(0,.045,phase)*(1-smooth(.87,.995,inside))};
 }
 // Long, continuous rails. Longitude drifts between passes so the next
 // approach catches a different part of the disk and foreground.
 function cinemaPose(u,m,o={}){
  const arc=tau*u,drift=sin(arc*.379),swell=sin(arc),low=.5-.5*cos(arc);
  let r,y,h,pan,tilt,bank,lens;
  if(m===ocean){
   r=(21.8+1.4*drift)*(o.oceanDistance??1);y=(.21+.088*swell)*r;h=.235*arc;
   pan=.166+.09*drift;tilt=-.153+.016*swell;bank=-.22+.075*drift;lens=.45+.026*low;
  }else if(m===eclipse){
   r=21-4*low;y=1.4+1.8*swell;h=.18*arc;
   pan=-.074+.115*drift;tilt=.03*swell;bank=.075+.12*drift;lens=.232-.064*low;
  }else if(m===giant){
   r=58-9*low;y=-6+12*swell;h=.19*arc;
   pan=-.125+.2*drift;tilt=-.057+.07*swell;bank=.18-.29*drift;lens=.46-.04*low;
  }else if(m===sea){
   r=8.6+2.6*cos(arc);y=.58+.28*cos(2*arc);h=arc*.87;
   pan=.92+.27*drift;tilt=-.085*swell;bank=-.085+.16*swell;lens=.57+.14*low;
  }else if(m===cabin){
   r=11.2-6.7*low;y=2.1*cos(arc)+.8*swell;h=.72*arc;
   pan=.18+.38*drift;tilt=-.06+.125*swell;bank=.24*cos(arc*.74);lens=.49+.18*low;
  }else{
   r=9.4+.6*drift;y=3.9+.38*swell;h=.08*arc;
   pan=.075-.09*drift;tilt=-.035;bank=-.16+.1*swell;lens=.382-.082*low;
  }
  const radial=[sin(h),0,cos(h)],east=[cos(h),0,-sin(h)],up=[0,1,0];
  const eye=add(mul(radial,r),up,y),heading=turn(mul(radial,-1),east,pan);
  const forward=turn(heading,up,tilt-Math.atan2(y,r)*cos(pan));
  const level=cross(heading,up),right=turn(level,cross(level,forward),bank);
  return {eye,forward,right,up:cross(right,forward),lens};
 }
 // Radial infall from rest at infinity, sampled at the arrival time of
 // outgoing signals. Exact in Schwarzschild, scaled by r+ for the other metrics.
 function signalAt(phase,horizon){
  const s0=2.2,F=x=>x*x*x/3+x*x/2+x+Math.log(x-1);
  const elapsed=phase*36*horizon;
  let lo=1,hi=s0;
  for(let j=0;j<38;j++){
   const mid=(lo+hi)/2;
   if(2*horizon*(F(s0)-F(mid))>elapsed)lo=mid;else hi=mid;
  }
  const x=(lo+hi)/2;
  return {elapsed,proper:2*horizon*(s0**3-x**3)/3,radius:horizon*x*x,shift:1-1/x};
 }
 function landmarks(cam,u,m,o,horizon,enabled){
  const off=[0,0,0,0],phase=u-Math.floor(u);
  const rad=Math.hypot(...cam.eye),arc=tau*u;
  const position=(d,x,y,size)=>{
   let center=add(cam.eye,cam.forward,d);
   center=add(center,cam.right,x*d*cam.lens);
   return [...add(center,cam.up,y*d*cam.lens),size];
  };
  let planet=off,moon=off,craft=off,signal=1;
  if(enabled(o.planets,m===eclipse)){
   const d=min(6,rad*.32),across=sin(arc+.38);
   planet=position(d,.36+1.36*across,.013+.22*across,.049*d);
   moon=position(d*.61,-.24+1.75*across,.23+.28*across,.006*d);
  }
  if(m===lastLight){
   cam.signal=signalAt(phase,horizon);
   const {radius,shift}=cam.signal;
   const normal=mul(cam.eye,1/rad),tangent=cross(normal,cam.up);
   const angle=.32*(radius/horizon-1)/3.84;
   const direction=turn(normal,mul(tangent,1/Math.hypot(...tangent)),angle);
   craft=[...mul(direction,radius),.195];
   signal=shift/.54545*smooth(0,.038,phase+.024);
  }else if(enabled(o.ship,m===giant||o.flightPath===4)){
   const d=min(4,rad*.36)*(1+.18*sin(arc*.87));
   const escort=o.flightPath===4;
   const close=escort?1:.5+.5*cos(arc);
   const size=escort?.128:.007+.028*close**5;
   craft=position(d,escort?.24+.13*sin(arc):-.29+1.33*sin(arc),escort?-.19:-.14+.26*sin(arc+.28),d*cam.lens*size*2.2);
  }
  if(o.ship===1)craft=off;
  // A light ray cannot reach any sphere before covering this distance.
  let nearObject=Infinity;
  for(const body of [planet,moon,craft]){
   if(body[3])nearObject=min(nearObject,Math.hypot(...add(cam.eye,body,-1))-body[3]);
  }
  return {planet,moon,craft,signal,nearObject:min(1000,nearObject)};
 }
 // Tangent to the staged pass, in camera coordinates. Shorten the dust
 // wake before a reversal instead of flipping a full trail across the hull.
 function dustWake(m,u,o,signal){
  const off=[0,0,0,0];
  if((m!==giant&&m!==lastLight)||o.flightPath||o.ship===1||o.opticalFilter===1||o.dust===0)return off;
  const arc=tau*u;
  const x=m===giant?1.33*cos(arc):1,y=m===giant?.26*cos(arc+.28):-.12;
  const speed=Math.hypot(x,y),weight=smooth(.08,.9,speed);
  return [x/speed,y/speed,weight*(m===giant?3.7:2.6),weight*(o.dust??1)*smooth(.01,.3,signal)];
 }
 function pose(u,m,intensity,metric){
  if(m>=ocean)return cinemaPose(u,m);
  if(m===plunge)return plungePose(u,metric??spacetime({}));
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
 // Keep independent fronts so a second kick never snaps the first one back.
 const fronts=Array.from({length:4},()=>({start:-2,level:0}));
 const waveRadii=new Float32Array(4),wavePower=new Float32Array(4);
 let frontIndex=0;
 function advanceFronts(gain){
  for(let i=0;i<fronts.length;i++){
   const {start,level}=fronts[i],age=time-start;
   waveRadii[i]=2.65+6.8*age;
   wavePower[i]=gain*level*smooth(0,.12,age)*(1-smooth(.25,1.22,age));
  }
 }
 const audio={envelope:Array(6).fill(0),bands:Array(6).fill(0),peak:Array(6).fill(.1),last:Array(6).fill(0),
  beats:0,shake:0,slow:0,fast:0,drive:0,dolly:0,cruise:1,acceleration:0,pace:1,shock:10,cool:0,release:0,events:new Float32Array(32),index:0};
 const hz=[20,65,160,420,1800,5000,16000];
 // Each pass is decided once, at the far side of the orbit.
 let passNumber=0,captured=false,closest=1.18;
 function nextPass(roll){
  passNumber++;
  captured=roll<.14;
  closest=roll<.55?1.012:1.18;
 }
 let time=0,flow=0,travel=0,model=-1,delay=.026,coordinateTime=0;
 // Full beat response inside the Colossal orbit, fading to zero at 20 Rs.
 function beatGain(eye){
  const t=clamp((20-Math.hypot(...eye))/13);
  return t*t*(3-2*t);
 }
 const flightRates=[.099,.044,.135,.09,.056,.12,.085,tau/68,tau/49,1/72,...Array(6).fill(1/90)];
 function listen(a,dt,step,m,opt,eye,metric){
  eye??=pose(travel,m,audio.dolly,metric).eye;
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
  // Measure the attack rate on the audio clock. Visual speed affects only
  // the propagation once launched. Shared rhythm can reinforce a weak bass hit.
  const attack=kick/max(.008,dt);
  const accent=max(attack/5.,(r.beatPulse||0)*2.);
  if(opt.diskMusic!==0&&opt.opticalFilter!==1&&b.last[1]>.52&&accent>1.&&
     time-fronts[(frontIndex+3)%4].start>.30){
   const front=fronts[frontIndex];
   front.start=time;front.level=sqrt(clamp(accent*.45)*clamp(sum*6));
   frontIndex=(frontIndex+1)%4;
  }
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
  flow+=step*(m===colossal?.055:1)*(1+(opt.diskMusic===0?0:(opt.plasmaResponse??1)*(m>=ocean?.1*b.envelope[1]:.4*gain*b.bands[1]))+(m===2?.55:0));
  const boost=4*b.release*(1-b.release);
  // Accumulate repeated beats over several seconds, independent of frame rate.
  b.dolly=ease(b.dolly,b.drive,2.2);
  const flight=opt.flight??1;
  b.cruise=ease(b.cruise,flight,1.35);
  b.acceleration=ease(b.acceleration,flight*(.46*b.dolly+.92*b.beats+.22*boost),1.35);
  // Stretch the crossing, keeping plasma and particle clocks independent.
  const radius=Math.hypot(eye[0],eye[2]);
  const altitude=abs(eye[1])/diskHeight(radius,opt);
  const approach=diskEdge(radius,metric)*(1-smooth(.8,3.4,altitude));
  b.pace=(b.cruise+gain*b.acceleration)/(1+3*approach);
  if(m===skim){
   const d=Math.hypot(...eye);
   const brake=smooth(1.08,1.8,d)*(1-smooth(7,16,d));
   const escape=smooth(0,.25,sin(travel-1.65))*(1-smooth(2,5,d));
   const cruise=.62+.38*smooth(8,17,d);
   b.pace=cruise*(b.cruise+.18*gain*b.acceleration)*(1+.36*escape)/(1+1.75*brake+.7*approach);
  }
  if(m===plunge)b.pace=flight*72/(fallLengths[opt.fallDuration]??72);
  if(m>=ocean)b.pace=b.cruise*90/(opt.shotDuration??90);
  const limit=m===plunge&&(captured||opt.holdEnd)?Math.floor(travel)+.999999:Infinity;
  travel=min(limit,travel+step*flightRates[m]*b.pace);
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
 function diskEdge(radius,metric){
  const isco=metric?.orbit[0]??3;
  return smooth(max((metric?.horizon??1)+.04,.45*isco),isco+.35,radius)*(1-smooth(7,13.45,radius));
 }
 function interference(eye,prior,o,metric){
  const [x,y,z]=eye,r=Math.hypot(x,z),altitude=abs(y);
  const density=diskEdge(r,metric)*(1-smooth(.2,1.8,altitude/diskHeight(r,o)));
  const delta=add(eye,prior,-1);
  const incidence=Math.asin(clamp(abs(delta[1])/max(.000001,Math.hypot(...delta))))*2/PI;
  const friction=density*(.15+.85*incidence);
  const jetWidth=(.12+.057*altitude*(1-.56*clamp(o.magnetism??0)))/(o.collimation??1);
  const jet=o.jets===0||o.jetLight===0?0:smooth(1.65,3.5,altitude);
  const staticNoise=jet*(1-smooth(1.8,4.2,r/jetWidth));
  const glitch=jet*(1-smooth(1.15,2.05,r/jetWidth));
  // Keep the outer static subtle. Only the jet core reaches 50x gain.
  const peak=jet*(1-smooth(.85,1.55,r/jetWidth));
  return {density,friction,noise:.024*friction+.23*staticNoise*(1+49*peak*peak),glitch};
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
  if(model>=plunge||o.explosions===0||o.opticalFilter===1){burst[3]=0;return;}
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
  // Grid IDs are the only way the shader can reach the object table.
  // Keep stable IDs, but skip the unused tail of the 64×64 upload.
  let highestId=0;
  const rockScale=m===colossal?.026:.055;
  // Limit apparent size on fast flybys. A slow neighbour can fill more of the view.
  const observer=previousEye??eye;
  const [vx,vy,vz]=mul(add(eye,observer,-1),1/max(.001,step));
  previousEye=eye.slice();
  function put(id,x,y,z,size){
   if(size<.001)return;
   highestId=max(highestId,id);
   const index=id*4;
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
  const rockCount=min(800,Math.ceil((m===3?400:220)*(o.rocks??1)));
  const dustEnd=min(belt.length,800+Math.ceil((m===colossal?240:1500)*(o.dust??1)));
  for(let i=0;i<dustEnd;i++){
   if(i===rockCount){
    i=800;
    if(i>=dustEnd)break;
   }
   const fine=i>=800;
   const {r,h,y,size,speed}=belt[i];
   // The belt uses (sin q, cos q), the reverse of the plasma angle.
   const q=fine?h-speed*diskTime:h+speed*(o.opticalFilter===1?diskTime:time);
   const sine=sin(q),x=r*sine,z=r*cos(q),alt=y+.42*sin(q*2)+.7*sine;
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
   if(m>=plunge||distance>approach){sides[i]=0;continue;}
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
  return highestId?(highestId>>6)+1:0;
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
 // the displacement in a locally nonrotating frame from proper time.
 function flightFrame(eye,delta,proper,{a=0,Q2=0}={}){
  const r=Math.hypot(...eye),normal=mul(eye,1/r);
  if(a){
   const [x,y,z]=normal,s=Math.hypot(x,z),sigma=r*r+a*a*y*y;
   const D=r*r-r+a*a+Q2,A=(r*r+a*a)**2-D*(a*s)**2;
   const alpha=sqrt(D*sigma/A),azimuth=sqrt(A/sigma);
   const tangent=s?[ -z/s,0,x/s ]:[0,0,1];
   const dot=u=>u.reduce((sum,v,i)=>sum+v*delta[i],0);
   let local=mul(delta,sqrt(sigma)/r);
   local=add(local,normal,dot(normal)*(sqrt(sigma/D)-sqrt(sigma)/r));
   local=add(local,tangent,dot(tangent)*(azimuth-sqrt(sigma))/r);
   // The scripted camera stays outside the static limit. Solve the
   // timelike normalization for dt including the azimuthal shift.
   const shift=a*(r-Q2)/A*azimuth*s;
   const B=shift*dot(tangent)*azimuth/r,C=proper*proper+Math.hypot(...local)**2;
   const elapsed=C/max(1e-12,B+sqrt(B*B+(alpha*alpha-shift*shift)*C));
   return {velocity:mul(add(local,tangent,-shift*elapsed),1/max(.00001,alpha*elapsed)),elapsed};
  }
  const lapse=sqrt(1-1/r+Q2/(r*r));
  const radial=normal.reduce((sum,x,i)=>sum+x*delta[i],0);
  const local=add(delta,normal,radial*(1/lapse-1));
  const duration=Math.hypot(max(proper,.00001),...local);
  return {velocity:mul(local,1/duration),elapsed:duration/lapse};
 }
 // Keep a pixel budget independent of the host's changing presentation scale.
 const budget={limit:1,elapsed:0,frames:0,stable:0,retry:0,probe:0,restore:0,regular50:true};
 function samplePolicy(o,tier,q){
  const ss=[1,1.25,1.5][o.supersample??0]??1;
  return {ss,adaptive:o.adaptive!==0&&tier!==4&&ss===1,
   ceiling:(o.resolution??1)*min(1,sqrt(q))*ss};
 }
 function sceneScale(w,h,ceiling,adaptive,dt,reset,suspended=false){
  const fullHD=min(1920/max(w,h),1080/min(w,h));
  const maximum=min(2,ceiling/fullHD);
  if(reset||!adaptive){
   budget.limit=min(1,maximum);
   budget.elapsed=budget.frames=budget.stable=budget.retry=budget.probe=budget.restore=0;
   budget.regular50=true;
   return adaptive?min(ceiling,fullHD):ceiling;
  }
  // A smaller host surface or manual cap invalidates a pending upgrade.
  if(maximum<budget.limit){
   budget.limit=maximum;
   budget.probe=budget.stable=0;
  }
  // Library, transition and emergency frame caps do not estimate GPU cost.
  if(suspended){
   budget.elapsed=budget.frames=budget.stable=0;
   budget.regular50=true;
   return min(ceiling,budget.limit*fullHD);
  }
  budget.elapsed+=dt;
  budget.frames++;
  budget.regular50&&=dt>.019&&dt<.021;
  // Average complete frames to ignore single missed refreshes.
  if(budget.elapsed>=.45&&budget.frames>=5){
   const fps=budget.frames/budget.elapsed;
   const steady50=budget.regular50&&fps>=49&&fps<=51;
   budget.regular50=true;
   budget.retry=max(0,budget.retry-budget.elapsed);
   budget.stable=fps>=58||steady50?budget.stable+budget.elapsed:0;
   if(!steady50&&(fps<54||(budget.probe&&fps<57))){
    if(!budget.probe)budget.restore=max(budget.restore,budget.limit);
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
 const orbitalFlow=`
 uniform vec4 disk;
 uniform float Q2,horizon,magnetism;
 uniform vec3 orbit; // ISCO radius, energy and angular momentum
 // Lapse, azimuthal scale per sin(theta), frame rate, radial potential.
 vec4 frameAt(float r,float y){
  float a=disk.z,a2=a*a,S=r*r+a2*y*y,D=r*r-r+a2+Q2;
  float A=(r*r+a2)*(r*r+a2)-D*a2*(1.-y*y);
  return vec4(sqrt(max(.000001,D*S/A)),sqrt(A/S),a*(r-Q2)/A,D);
 }
 // Equatorial circular motion or a plunge at the ISCO constants.
 // The volume and nearby particles must share a single angular speed.
 vec4 gasFlow(float r){
  float fMetric=1.-1./r,vPhi,vIn,omega;
  if(disk.z==0.&&Q2==0.){
   vPhi=r>=3.?inversesqrt(2.*(r-1.)):sqrt(27./8.*fMetric)/r;
   float drop=max(0.,3./r-1.);
   vIn=sqrt(drop*drop*drop/8.);
   omega=vPhi*sqrt(fMetric)/r;
  }else{
   vec4 frame=frameAt(r,0.);
   fMetric=frame.x*sqrt(frame.w)/r;
   if(r>=orbit.x){
    float b=sqrt(.5*r-Q2);
    omega=b/(r*r+disk.z*b);
    vPhi=(omega-frame.z)*frame.y/frame.x;
    vIn=0.;
   }else{
    float inverseGamma=frame.x/(orbit.y-frame.z*orbit.z);
    vPhi=orbit.z*inverseGamma/frame.y;
    vIn=sqrt(max(0.,1.-vPhi*vPhi-inverseGamma*inverseGamma));
    omega=frame.z+vPhi*frame.x/frame.y;
   }
  }
  return vec4(omega,vPhi,vIn,fMetric);
 }
 `;
 const cameraGLSL=`
 // A continuous family of lenses from rectilinear to stereographic.
 vec3 sightline(vec2 screen,float lens,float projection){
  vec2 p=screen*lens;
  return normalize(vec3(p,1.-.25*projection*dot(p,p)));
 }
 `;
 const scene=common+orbitalFlow+cameraGLSL+`
 uniform vec3 eye,velocity;
 uniform mat3 basis;
 uniform vec4 bands,activity,quality,events[8],burst,material;
 uniform float cinematic,signal,waterline,nearObject,shipBloom;
 uniform vec3 fieldShape;
 uniform vec4 planet,moon,craft,wake,waveRadii,wavePower;
 uniform vec2 echo;
 uniform float lens,parity,music,falling,projection,timeStretch;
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
 // Cross sections through the blade are ellipses. Moving their widest point
 // towards the observation sphere gives a round crown and a long, fine tail.
 const vec3 hullScale=vec3(.299,.974,.088);
 const vec3 cabinCenter=vec3(0.,.426,0.);
 const float cabinRadius=.205, taper=.68;
 float hullField(vec3 p){
  return dot(p.xz,p.xz)-(1.-p.y*p.y)/(1.-taper*p.y);
 }
 vec3 hullGradient(vec3 p){
  float d=1.-taper*p.y;
  return vec3(2.*p.x,(2.*p.y-taper*(1.+p.y*p.y))/(d*d),2.*p.z);
 }
 // The field is convex along a ray. Bracket its minimum, then solve only
 // the near face. The exact gradient keeps the chrome smooth at grazing angles.
 float bladeHit(vec3 p,vec3 v,float end){
  p/=hullScale;v/=hullScale;
  if(hullField(p)<=0.)return 0.;
  float lo=0.,hi=end;
  for(int i=0;i<9;i++){
   float mid=.5*(lo+hi);
   if(dot(hullGradient(p+v*mid),v)<0.)lo=mid;else hi=mid;
  }
  if(hullField(p+v*hi)>0.)return 3.;
  lo=0.;
  for(int i=0;i<15;i++){
   float mid=.5*(lo+hi);
   if(hullField(p+v*mid)>0.)lo=mid;else hi=mid;
  }
  return hi;
 }
 // A small polished object sees the disk edge-on in the wide shot and
 // across a much larger solid angle on the final descent.
 vec3 chrome(vec3 ray,float rim,float footprint){
  vec3 center=normalize(-craft.xyz);
  float distanceToCore=length(craft.xyz);
  float facing=dot(center,ray);
  float latitude=ray.y-center.y*max(0.,facing);
  float belt=abs(latitude)*distanceToCore;
  float arc=length(cross(ray,center))*distanceToCore;
  float spread=.16+min(1.8,footprint*distanceToCore);
  float diskLight=smoothstep(.12,.91,facing)*exp(-.006*arc*arc);
  float stream=.58+.42*noise3(ray*17.+vec3(0.,clock*.033,0.));
  float ring=abs(arc-2.65);
  vec3 tint=mix(vec3(1.,.48,.14),vec3(.1,.43,1.),material.w);
  vec3 white=vec3(.92,.96,1.);
  vec3 reflection=mix(tint,white,.69*exp(-belt/spread));
  reflection*=diskLight*stream*(6.*exp(-belt/spread)+1.2*exp(-belt*.66)
                              +2.2*exp(-ring/spread))*material.z;
  // Cool sky above the horizon, with two narrow reflected sweeps of light.
  vec3 viewRay=transpose(basis)*ray;
  float skyLine=viewRay.y+.045*viewRay.x+.034*(stream-.79);
  float skyLight=smoothstep(-.014,.125,skyLine);
  float strip=abs(viewRay.z+.54*skyLine-.37);
  vec3 skyColor=vec3(.002,.003,.006)+vec3(.096,.162,.257)*skyLight*skyLight;
  skyColor+=white*(1.7*smoothstep(.105,.53,skyLine)+.2*rim);
  skyColor+=mix(tint,white,.73)*(.24*exp(-strip*13.)+1.3*exp(-strip*44.));
  float equator=abs(skyLine+.018);
  skyColor+=mix(tint,white,.54)*(.026*exp(-equator*26.)+.24*exp(-equator*173.));
  // The far limb curls across the dome and stretches along the blade.
  float fold=abs(viewRay.y+.096-.093*viewRay.z+.016*(stream-.8));
  float detail=1.-smoothstep(.012,.08,footprint);
  float filaments=.5+.5*sin(490.*fold+7.*stream);
  skyColor+=mix(tint,white,.21)*exp(-fold*77.)*(.29+detail*filaments)*stream;
  return skyColor+reflection;
 }
 // A reflection from the bright limb slides over the curved glass. Widen
 // its footprint as the chamber recedes so the highlight cannot blink out
 // between two pixels, and conserve its integrated light.
 vec3 glint(vec3 n,vec3 halfVector,float px,float power,vec3 hue){
  float variance=.014+4.*px*px;
  vec3 delta=n-halfVector;
  float spot=exp(-dot(delta,delta)/variance);
  return hue*power*(.014/variance)*spot;
 }
 vec3 receivedLight(vec3 body){
  float red=1.-smoothstep(.08,.84,signal);
  return mix(body,vec3(1.45,.068,.008)*dot(body,vec3(.24,.62,.14)),red)*signal*signal;
 }
 bool spacecraft(vec3 start,vec3 dir,float radius,float extent,inout float t,out vec3 radiance,inout float coverage,inout vec4 beam){
  // Keep the original orbit and bounding sphere. Only the hull turns.
  mat3 frame=transpose(basis);
  mat2 yaw=rot(.75+.28*cos(clock*.084)),roll=rot(.056*sin(clock*.127));
  for(int i=0;i<3;i++){
   frame[i].xy=roll*frame[i].xy;
   frame[i].xz=yaw*frame[i].xz;
  }
  vec3 p=frame*(start+t*dir)/radius,v=frame*dir;
  float end=(extent-t)/radius;
  float px=clamp(2.*lens*length(eye-craft.xyz)/(radius*res.y),.001,.19);
  vec3 accent=mix(vec3(1.,.45,.12),vec3(.14,.57,1.),material.w);
  vec3 silver=mix(accent,vec3(1.),.61);
  vec3 source=normalize(basis*vec3(-.74,.52+.19*sin(clock*.46),-.38));
  vec3 key=frame*(source-dir);
  key*=inversesqrt(max(.000001,dot(key,key)));
  float lightGain=(1.+.54*sat(bands.y)+.26*sat(bands.w))*material.z;
  float sweep=.5+.5*cos(clock*.74+1.8*v.x);

  // Centre the optical streak on the specular point of the sphere.
  // Only its own ray segment contributes, even along a bent path.
  vec3 toSpot=cabinCenter+cabinRadius*key-p;
  float alongSpot=dot(toSpot,v);
  if(shipBloom>0.&&alongSpot>=0.&&alongSpot<end){
   vec2 d=(transpose(basis)*(transpose(frame)*(toSpot-v*alongSpot))).xy;
   float r2=dot(d,d);
   float width=sqrt(.000064+.28*px*px);
   float core=exp(-abs(d.x)*5.4-d.y*d.y/(width*width))*.013/width;
   float glow=.27*exp(-r2*58.)+.081*exp(-r2*9.);
   // Keep the sphere dark below its horizon, especially in distant views.
   float resolved=1.-smoothstep(.045,.15,px);
   glow*=.32+.68*resolved;
   float power=(.30+1.54*sweep*sweep)*lightGain*shipBloom;
   vec3 flare=accent*glow+mix(silver,accent,smoothstep(.0,.38,abs(d.x)))*core;
   float crossRay=exp(-abs(d.y)*14.-d.x*d.x/(width*width))*.003/width;
   flare+=silver*crossRay*sweep*resolved;
   beam.rgb+=beam.a*receivedLight(flare)*power*(1.-smoothstep(.25,.52,r2));
  }
  // Reject rays outside the widest cross section before tracing subpixels.
  float closest=clamp(-dot(p.xz,v.xz)/max(.000001,dot(v.xz,v.xz)),0.,end);
  if(length(p.xz+closest*v.xz)>.325+.36*px)return false;
  vec3 dx=frame*basis[0]*px,dy=frame*basis[1]*px;
  vec3 body=vec3(0.);
  float hits=0.,nearest=end;
  // Sample only pixels within the craft's bounding sphere, so the tiny
  // silhouette survives motion without supersampling the rest of the scene.
  for(int i=0;i<4;i++){
   vec2 offset=vec2(i<2?-.25:.25,i%2==0?-.25:.25);
   vec3 origin=p+dx*offset.x+dy*offset.y;
   vec3 rel=origin-cabinCenter;
   float along=-dot(rel,v),disc=along*along-dot(rel,rel)+cabinRadius*cabinRadius;
   float globe=disc>=0.&&along>=0.?max(0.,along-sqrt(disc)):3.;
   float shell=bladeHit(origin,v,end);
   float hit=min(globe,shell);
   if(hit>end)continue;
   vec3 point=origin+v*hit;
   vec3 n=globe<shell?normalize(point-cabinCenter):normalize(hullGradient(point/hullScale)/hullScale);
   vec3 ray=transpose(frame)*reflect(v,n);
   float rim=pow(sat(1.+dot(v,n)),3.);
   vec3 light=chrome(ray,rim,px);
   if(shell<=globe){
    // Rounded edge, recessed joint and polished lip around the chamber.
    float edge=abs(n.x);
    light+=silver*smoothstep(.39,.99,edge)*(.12+.32*edge);
    // A grazing reflection follows the actual change of curvature at the tip.
    float edgeLight=exp(-abs(n.x-.63)*15.)*smoothstep(-1.,-.81,point.y);
    float band=exp(-abs(point.y+.89-.44*sweep)*26.);
    light+=lightGain*(.22*accent+band*mix(accent,silver,.44)*8.)*edgeLight;
    light+=glint(n,key,px,(2.+7.*sweep)*lightGain,silver);

    float seam=length(point-cabinCenter)-cabinRadius;
    float blur=max(.002,px*.32);
    light*=.055+.945*smoothstep(.005-blur,.009+blur,seam);
    light+=silver*exp(-abs(seam-.013)/blur)*(.003/blur);
   }else{
    light+=glint(n,key,px,(9.+33.*sweep*sweep)*lightGain,silver);
    light+=accent*lightGain*(.22+1.8*sweep)*rim;
   }
   body+=light;
   hits+=1.;
   nearest=min(nearest,hit);
  }
  if(hits==0.)return false;
  coverage=.25*hits;
  t+=nearest*radius;
  body/=hits;
  radiance=receivedLight(body);
  return true;
 }
 // Test against each segment of the bent ray, interleaving occultation
 // with the same front-to-back extinction as the emitting plasma.
 bool landmark(vec4 body,vec3 x,vec3 ray,float ds,bool vessel,inout float hit,inout vec3 shade,inout float cover,inout vec4 beam){
  vec3 d=body.xyz-x;
  float along=dot(ray,d);
  if(along< -body.w||along>ds+body.w)return false;
  vec3 offset=along*ray-d;
  float h=body.w*body.w-dot(offset,offset);
  if(h<0.)return false;
  float t=max(0.,along-sqrt(h));
  if(along+sqrt(h)<0.||t>ds||t>=hit)return false;
  if(vessel){
   vec3 hullLight;
   if(!spacecraft(-d,ray,body.w,min(min(ds,hit),along+sqrt(h)),t,hullLight,cover,beam))return false;
   shade=hullLight;
  }else{
   vec3 sun=normalize(-body.xyz+basis[0]*.85+basis[1]*.25);
   vec3 n=(ray*t-d)/body.w;
   float limb=pow(sat(1.+dot(n,ray)),3.);
   float direct=max(0.,dot(n,sun));
   float cloud=.38+.62*noise3(n*vec3(4.,21.,4.)+vec3(clock*.013,0.,0.));
   vec3 rim=mix(vec3(1.,.58,.28),vec3(.19,.55,1.),material.w);
   shade=rim*(.13*cloud*direct+.72*limb*(.07+max(0.,dot(sun,n)+.32)));
  }
  hit=t;return true;
 }
 // Fine grains and two curling filaments suspended behind the ship.
 // Sample the wake once where the bent ray crosses the craft's local plane.
 vec3 dustTrail(vec2 pos){
  float d=-dot(pos,wake.xy);
  float y=dot(pos,vec2(-wake.y,wake.x));
  if(d<.12||d>wake.z||abs(y)>1.3)return vec3(0.);
  float f=d/wake.z,phase=clock*1.46-d*2.2;
  float px=clamp(2.*lens*length(eye-craft.xyz)/(craft.w*res.y),.002,.26);
  float flow=clock*.91-d;
  float fade=smoothstep(.12,.36,d)*(1.-smoothstep(.12,1.,f));
  float eddy=noise3(vec3(flow*1.9,y*3.,clock*.26))-.5;
  float center=y+.22*sin(phase)*f+.46*eddy*f;
  float spread=.23+.14*sin(phase*.61)+.15*f;
  float gap=abs(center)-spread;
  float width=.012+.058*f+.44*px;
  float silk=exp(-gap*gap/(width*width))*.018/width;
  float strand=gap+.06+.078*sin(phase*1.4+center*5.);
  silk+=.22*exp(-abs(strand)/width);
  float mist=exp(-center*center*4.2)*(.48+eddy)*(.6+.4*cos(19.*gap+.7*sin(phase)));
  float sparks=0.;
  for(int j=0;j<2;j++){
   float layer=float(j);
   vec2 grid=vec2((flow+clock*layer*.35)*2.7,center*3.6)+layer*24.;
   vec2 id=floor(grid);
   float seed=hash(id);
   vec2 offset=fract(grid)-.25-.5*vec2(hash(id+6.),hash(id+19.));
   vec2 sigma=sqrt(vec2(.004,.0013)+px*px*1.35);
   vec2 q=offset/sigma;
   sparks+=exp(-dot(q,q))*.0017/(sigma.x*sigma.y)*smoothstep(.56,.94,seed);
  }
  vec3 hue=mix(vec3(1.,.34,.08),vec3(.065,.39,1.),material.w);
  hue=mix(hue,material.w>.5?vec3(.29,.14,.95):vec3(.91,.094,.025),f);
  vec3 dust=mix(hue,vec3(1.),.58)*sparks*exp(-center*center*4.9)*1.52;
  vec3 plume=hue*(.21*silk*(.92+eddy)+.067*mist);
  return receivedLight(dust+plume)*wake.w*fade*(.78+bands.y+.64*bands.w);
 }
 // Advected polar octaves. Periodic angular coordinates avoid a longitude seam.
 void plasma(inout vec4 light,vec3 p,vec3 ray,float ds,float distance,float observer,float redshift,float inner){
  float r=max(.1,length(p.xz)),height=disk.x*(.036+.021*r);
  float z=p.y/height;
  if(r<inner||r>13.45||abs(z)>3.8)return;
  float lag=distance*echo.x;
  vec4 gas=gasFlow(r);
  float omega=gas.x,vPhi=gas.y,vIn=gas.z,fMetric=gas.w;
  // Cinematic time shear builds with each ray's travel time. Keep the
  // physically timed mode on the integrated advanced clock.
  float t=activity.y-(physical>.5||falling>.5||cinematic>0.?distance:lag);
  if(timeStretch>0.)t-=timeStretch*12.*log(1.+max(0.,distance)*.24);
  vec2 axis=p.xz/r;
  float plunge=1.-smoothstep(inner+.15,orbit.x+.2,r);
  float radial=r+.05*sin(3.*r-t*.42)+.12*bands.x*sin(r*2.-t*.87);
  vec2 stream=rot(-.057*t+2.7*log(r))*axis;
  // Bound accumulated shear at small scales with alternating, crossfaded flow maps.
  float phase=t/14.;
  float f=fract(phase);
  vec3 coord=vec3(stream*2.,radial*1.4+z*.42);
  if(cinematic>0.)coord+=cinematic*vec3(stream*(r*.47)+z*.27,-z*.23);
  float macro=noise3(coord);
  vec2 a=rot(-omega*(14.*f)+3.*log(r))*axis;
  vec2 b=rot(-omega*(14.*fract(phase+.5))+3.*log(r))*axis;
  float w=smoothstep(0.,1.,abs(f*2.-1.));
  float vortex=mix(noise3(vec3(a*6.,r*3.+z)),noise3(vec3(b*6.,r*3.+z)),w);
  float warp=(macro-.5)*(.48+.37*bands.z)+(vortex-.5)*(.14+.15*bands.w);
  // A stronger field stretches the turbulent lanes along the disk.
  float lane=radial+warp*(1.-.7*magnetism)+.033*z+.024*t+.14*plunge*sin(5.*r+t);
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
  // Tangential sheets share the advected radial displacement with the
  // fine lanes. Their folds are coherent through the column, not billboards.
  float sheet=macro;
  if(cinematic>0.){
   vec3 fold=vec3(stream*(3.1+.49*r)+z*.33,1.65*lane+.41*z+.65*vortex);
   sheet=noise3(fold);
   float strand=noise3(vec3(stream*(5.5+r)+warp,7.2*lane+2.2*sheet+.67*z));
   if(detail>.38){
    float ribbon=noise3(vec3(stream*8.+.28*z,22.*lane+3.*sheet+strand));
    strand+=.34*(ribbon-.5)*min(1.,detail);
   }
   ridge=mix(ridge,.58*strand+.42*sheet,.68*cinematic);
   fil=mix(fil,smoothstep(.24,.98,strand+.3*(sheet-.5)),cinematic);
  }
  float structure=.36*macro+.32*vortex+.32*ridge+(.24-.17*cinematic)*(grain-.5)*detail;
  float crest=smoothstep(.32,.81,ridge);
  float heat=smoothstep(.24,.78,structure+.12*(grain-.5));
  float gaps=smoothstep(.13,.64,macro+.25*vortex);
  float thread=pow(fil,9.-5.*cinematic)*(.52+bands.y*.22);
  if(magnetism>0.){
   float winding=dot(rot(4.*log(r)-.075*t)*axis,vec2(1.,0.));
   float strand=sin(16.*lane+3.*winding+2.5*vortex);
   float flux=fieldShape.z*magnetism*smoothstep(.55,1.,strand)*(.24+.85*fil)*(.28+.72*gaps);
   thread+=1.35*flux;
   heat+=.6*flux;
  }
  float density=exp(6.6*(structure-.56))*(.18+thread+.58*fil*fil)*(.14+.86*gaps);
  density*=mix(1.,.55+1.22*sheet,cinematic);
  float pulse=music>0.?music*(1.-cinematic)*exp(-pow(abs(r-2.6-activity.z*2.6)*3.,2.)):0.;
  // Follow the local warped plasma lanes rather than drawing screen circles.
  vec4 gap=(r+.42*warp+.16*(sheet-.5)-waveRadii)*1.72;
  vec4 front=max(vec4(0.),1.-gap*gap);
  float wave=dot(front*front,wavePower)*(.33+.67*crest);
  float layer=z+1.16*warp+cinematic*1.65*(sheet-.5);
  // Pressure variations puff up the dense fronts. Normalize the column
  // so changing local thickness does not conjure extra material.
  float thickness=.83+.34*macro+.23*(vortex-.5);
  float scaled=layer/thickness;
  float profile=exp(-scaled*scaled*2.65)/thickness+.022*exp(-.31*z*z);
  float edge=smoothstep(inner,orbit.x+.35,r)*(1.-smoothstep(7.,13.45,r));
  float tau=ds/height*profile*density*edge*(1.65+.8*bands.x+.48*cinematic*bands.y+1.7*pulse);
  tau*=material.x*material.y;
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
  float lapse=redshift;
  vec3 localRay=ray;
  if(disk.z==0.){
   float radius=length(p);
   lapse=sqrt(max(.001,1.-1./radius+Q2/(radius*radius)));
   vec3 radialDir=normalize(p);
   localRay=normalize(ray+radialDir*dot(ray,radialDir)*(1./lapse-1.));
  }
  float doppler=sqrt(max(.001,1.-dot(vel,vel)))/(1.+dot(vel,localRay));
  float g=observer*lapse*doppler;
  if(physical>.5){
   // Three Planck samples at 650, 550 and 450 nm, white-balanced at 6500 K.
   // Evaluating at g*T already includes the specific-intensity transformation.
   // Thin-disk temperature proxy with a zero-torque taper and a faint
   // plunging component. The normalization is a visual choice.
   float flux=.012+max(0.,1.-sqrt(orbit.x/r));
   float temperature=7600.*disk.y*pow(3.5/r,.75)*sqrt(sqrt(flux/.15))*(.72+.24*structure+.29*heat+.1*thread+.05*crest);
   const vec3 c2OverLambda=vec3(22135.,26160.,31973.);
   vec3 thermal=(exp(c2OverLambda/6500.)-1.)/(exp(c2OverLambda/max(450.,g*temperature))-1.);
   float opacity=1.-exp(-tau/(lapse*doppler));
   light.rgb+=light.a*opacity*thermal*material.z;
   light.a*=1.-opacity;
   return;
  }
  float temp=disk.y*pow(3.5/r,.76)*(.58+.21*structure+.43*heat+.14*thread+.45*music*flare)*sqrt(g);
  vec3 spectrum=mix(vec3(1.,.34,.095),vec3(1.,.61,.27),smoothstep(.32,.81,temp));
  spectrum=mix(spectrum,vec3(1.,.89,.69),smoothstep(.72,1.35,temp));
  spectrum=mix(spectrum,vec3(1.,.97,.91),smoothstep(1.25,1.85,temp));
  if(material.w>.5){
   float ion=temp*(.68+.49*heat+.31*thread);
   spectrum=mix(vec3(.002,.014,.105),vec3(.037,.21,.78),smoothstep(.27,.85,ion));
   spectrum=mix(spectrum,vec3(.35,.66,1.),smoothstep(.67,1.25,ion));
   spectrum=mix(spectrum,vec3(.94,.99,1.),smoothstep(1.04,1.77,ion));
  }
  float emission=pow(4.35/r,1.9)*(.12+.30*density+.19*fil+.78*thread+.16*crest+.2*ridge*activity.x+flare*echo.y*16.+pulse*.75);
  emission*=1.+2.7*wave;
  spectrum=mix(spectrum,vec3(.91,.98,1.),min(.38,.35*wave));
  float opacity=1.-exp(-tau);
  // Limit very bright disk samples before they spread into the bloom buffer.
  float radiance=emission*g*g*g*g*material.z;
  if(material.w>.5)radiance*=.48+1.4*heat*heat;
  light.rgb+=light.a*opacity*spectrum*radiance*inversesqrt(1.+.28*radiance);
  light.a*=1.-opacity;
 }
 // Kerr-Newman null potentials, Wang et al. (arXiv:2208.11906).
 // Use x=r*n, dλ=r² dλ_Mino and split off azimuthal frame dragging.
 // K=η+(ℓ+a)² and C=a²η+Q²K for a past-directed ray of unit energy.
 // This Cartesian form avoids polar coordinate singularities at the jets.
 vec3 accel(vec3 x,float K,float C,float correction){
  float u=inversesqrt(max(.0625,dot(x,x)));
  float u2=u*u,a2=disk.z*disk.z;
  vec3 base=-1.5*K*x*u*u*u*u*u;
  if(a2+Q2==0.)return base*(1.+correction*6.*K*u2*u2*u);
  float c=a2*u2*u2,b5=-1.5*K*u2*u2*u,b6=2.*(C-a2*x.y*x.y)*u2*u2*u2;
  float b=b5+b6-c;
  vec3 force=b*x+vec3(0,c*x.y,0);
  if(correction>0.){
   // Middle kick of the fourth-order step, including the force gradient.
   float m=dot(x,force)*u2;
   float db=(-5.*b5-6.*b6+4.*c)*m-4.*c*x.y*force.y*u2;
   force+=correction*(b*force+db*x+vec3(0,c*(force.y-4.*m*x.y),0));
  }
  return force;
 }
 vec3 azimuth(vec3 n){return vec3(-n.z,0.,n.x)/max(.000001,length(n.xz));}
 void main(){
  // Pack alternating checkerboard samples into the left half of the target.
  vec2 pixel=gl_FragCoord.xy;
  if(parity>=0.)pixel.x=2.*pixel.x-.5+mod(floor(pixel.y)+parity,2.);
  if(pixel.y<waterline*res.y){color=vec4(0.,0.,0.,55.);return;}
  vec2 screen=(pixel-.5*res)*2./res.y;
  vec3 view=projection>0.?basis*sightline(screen,lens,projection):normalize(basis*vec3(screen*lens,1));
  float gamma=inversesqrt(1.-dot(velocity,velocity)),mu=dot(view,velocity);
  vec3 ray=normalize(view+velocity*gamma*(mu*gamma/(1.+gamma)-1.));
  float R=length(eye),lapse=sqrt(max(.000001,1.-1./R+Q2/(R*R)));
  vec3 x=eye,n=x/R;
  float a=disk.z,a2=a*a;
  bool neutral=a==0.&&Q2==0.;
  float energy=lapse,ell=0.;
  vec3 v=n*dot(ray,n)+(ray-n*dot(ray,n))/lapse;
  bool infall=falling>.5;
  if(infall){
   // Boost from a freely falling frame and cancel the singular lapse.
   float B=R*R+a2,S=R*R+a2*n.y*n.y,D=B-R+Q2;
   float A=B*B-D*a2*(1.-n.y*n.y),speed=sqrt((R-Q2)*B/A);
   vec3 tangent=azimuth(n);
   float radial=dot(view,n),phi=dot(view,tangent);
   float angular=phi*sqrt(A/S)*length(n.xz);
   energy=1.+speed*radial-a*(R-Q2)*angular/A;
   ell=angular/max(.0001,energy);
   v=(n*(radial+speed)*sqrt(A)/(R*R)+
      ((view-n*radial)*sqrt(S)+tangent*phi*(sqrt(A/S)-sqrt(S)))/R)/max(.0001,energy);
  }else if(a!=0.){
   vec4 frame=frameAt(R,n.y);
   vec3 tangent=azimuth(n);
   float radial=dot(ray,n),phi=dot(ray,tangent),sigma=R*R+a2*n.y*n.y;
   float angular=phi*frame.y*length(n.xz);
   energy=frame.x-frame.z*angular;
   ell=angular/energy;
   v=(n*radial*sqrt(frame.w*sigma)/(R*R)+
      ((ray-n*radial)*sqrt(sigma)+tangent*phi*(frame.y-sqrt(sigma)))/R)/energy;
  }
  float observer=1./(gamma*(1.-mu)*max(.0001,energy));
  vec3 L=cross(x,v);
  float L2=dot(L,L),path=0.,depth=55.,range=0.;
  float eta=L2-ell*ell-a2*n.y*n.y,K=eta+(ell+a)*(ell+a),C=a2*eta+Q2*K;
  bool blocker=false;
  // At b²=27/4 the ray can orbit indefinitely. Use a fourth-order
  // force-gradient step near the separatrix to resolve the narrow images.
  bool critical=abs(L2-6.75)<.24;
  float inner=max(horizon+.04,.45*orbit.x);
  vec4 light=vec4(0,0,0,1);
  bool escaped=false;
  // Interleaved gradient noise decorrelates integration boundaries while
  // keeping the same pixel phase across frames.
  float jitterStep=mix(hash(pixel),fract(52.982*fract(dot(pixel,vec2(.06711056,.00583715)))),cinematic);
  vec3 acceleration=accel(x,K,C,0.);
  for(int i=0;i<640;i++){
   float r=length(x);
   if(light.a<.006||energy<=.0001)break;
   // Follow light back out to its source, even for an observer inside.
   if(infall){
    if(r<.29||(r<=horizon&&dot(x,v)<=0.))break;
   }else if(r<horizon+.006)break;
   // No sources inside 1.35 Rs. An outgoing ray with b² > 1.35³/.35
   // turns back before reaching the emitting region.
   if(neutral&&r<1.35&&(dot(x,v)<=0.||L2>7.03))break;
   if(r>27.&&dot(x,v)>0.){escaped=true;break;}
   float rho=length(x.xz),height=disk.x*(.036+.021*rho);
   float h=min(1.,r*(r<3.5?.062/quality.w:.155)/quality.x);
   if(critical&&r<2.7)h*=.64;
   // The polar arc extends beyond the debris field.
   if(r>30.)h=min(4.,r-28.);
   if(disk.w>0.&&rho<2.&&abs(x.y)>1.5)h=min(h,max(.13,.36*rho));
   if(rho<14.6&&rho>inner-.1){
    // Skip empty space above the midplane in affine units. Include curvature
    // in the bound so a grazing ray cannot step across the whole layer.
    float gap=max(0.,abs(x.y)-height*2.15);
    float vertical=abs(v.y)+.5*h*abs(acceleration.y)+.05;
    float stride=height*2./(quality.y*(.19+.47*cinematic+abs(v.y)));
    // Stagger integration boundaries without changing the covered length.
    stride*=1.+.125*cinematic*(jitterStep-.5);
    if(path<2.)stride*=.58+.42*smoothstep(.0,2.,path);
    h=min(h,max(stride,gap*.88/vertical));
   }
   bool accurate=infall||!neutral||critical;
   if(infall||!neutral){
    // The rapidly changing azimuth near a spinning horizon needs a
    // smaller displacement bound in the freely falling frame.
    float scale=infall&&a!=0.&&r<2.2?.031:.09;
    h=min(h,scale*r/max(1.,length(v)));
   }
   float kick=accurate?h/6.:.5*h;
   vec3 halfV=v+kick*acceleration;
   vec3 next;
   if(accurate){
    vec3 mid=x+.5*h*halfV;
    halfV+=(2.*h/3.)*accel(mid,K,C,h*h/24.);
    next=mid+.5*h*halfV;
   }else next=x+h*halfV;
   // Past-directed azimuthal shift and coordinate time at the midpoint.
   float rm=.5*(r+length(next)),delay=1./max(.006,1.-1./rm+Q2/(rm*rm));
   vec3 localDir=vec3(0);
   float redshift=1.,affineScale=1.;
   if(a!=0.||infall){
    vec3 normal=normalize(x+next);
    float D=max(.0001,rm*rm-rm+a2+Q2),sigma=rm*rm+a2*normal.y*normal.y;
    float shift=(rm-Q2+a*ell)/(D*rm*rm);
    if(infall){
     // Ingoing Kerr coordinates, rationalizing (P - dr/dλ_Mino)/Δ.
     float P=rm*rm+a2+a*ell,U=dot(halfV,normal)*rm*rm;
     float ratio=U>0.?K/max(.00001,P+U):(P-U)/D;
     shift=(ratio-1.)/(rm*rm);
    }
    float angle=-a*shift*h;
    mat2 drag=rot(angle);
    next.xz=drag*next.xz;
    affineScale=sigma/(rm*rm);
    delay=affineScale+(rm*rm+a2)*shift;
    // Only emitting segments need a local direction and frequency.
    if(rm>horizon&&((rho<14.6&&abs(x.y+next.y)<8.*height+.08*abs(next.y-x.y))||
       (physical>.5&&disk.w>0.&&rho<4.))){
     vec4 frame=frameAt(rm,normal.y);
     float radial=dot(halfV,normal);
     vec3 tangent=azimuth(normal);
     localDir=normalize(normal*radial*rm*rm/sqrt(sigma*D)+
       (halfV-normal*radial)*rm/sqrt(sigma)+
       tangent*dot(halfV,tangent)*rm*(1./frame.y-1./sqrt(sigma)));
     localDir.xz=rot(.5*angle)*localDir.xz;
     redshift=frame.x/max(.00001,1.+frame.z*ell);
    }
    halfV.xz=drag*halfV.xz;
   }
   float ds=length(next-x);
   vec3 dir=(next-x)/max(ds,.000001),shade;
   float hit,cover=1.;
   bool solid=false;
   if(rho>3.&&rho<27.&&abs(x.y)<7.)solid=intersectRock(x,dir,ds,shade,hit,cover,range);
   if((planet.w>0.||craft.w>0.)&&range+ds>=nearObject){
    if(!solid){hit=ds+.01;shade=vec3(0.);}
    if(planet.w>0.){
     if(landmark(planet,x,dir,ds,false,hit,shade,cover,light)){solid=true;cover=1.;}
     if(landmark(moon,x,dir,ds,false,hit,shade,cover,light)){solid=true;cover=1.;}
    }
    if(craft.w>0.&&signal>.008&&landmark(craft,x,dir,ds,true,hit,shade,cover,light))solid=true;
   }
   // h is an affine interval with photon energy at infinity set to one.
   bool opaque=solid&&cover>=1.;
   float affine=opaque?h*hit/max(ds,.000001):h;
   if(opaque)ds=hit;
   vec3 p=x+dir*ds*(.5+(.06+.074*cinematic)*(jitterStep-.5));
   float interval=physical>.5||infall||cinematic>0.?affine*delay:ds/max(.006,1.-1./r+Q2/(r*r));
   if(rho<14.6&&abs(p.y)<4.*height)plasma(light,p,a!=0.?localDir:dir,physical>.5?affine*affineScale:ds,path+.5*interval,observer,redshift,inner);
   if(disk.w>0.&&rho<4.&&abs(p.y)>1.6){
    vec3 center=x+dir*ds*.5;
    float along=clamp(-dot(center.xz,dir.xz)/max(.001,dot(dir.xz,dir.xz)),-ds*.5,ds*.5);
    p=center+.56*along*dir;
    float width=(.12+.057*abs(p.y)*(1.-.56*magnetism))/fieldShape.x;
    float jet=fieldShape.y*(1.-.90*cinematic)*smoothstep(1.65,3.5,abs(p.y))*exp(-dot(p.xz,p.xz)/(width*width)-abs(p.y)*.16);
    // Optically thin illustrative bipolar flow. Measure emission in the
    // local outflow frame and account for the approaching/receding lobe.
    float jetClock=infall?.72*(activity.y-path-.5*interval):clock*2.,column=ds;
    if(physical>.5){
     float A=a!=0.?redshift:sqrt(1.-1./length(p)+Q2/dot(p,p));
     vec3 radial=normalize(p);
     vec3 localRay=a!=0.?localDir:normalize(dir+radial*dot(dir,radial)*(1./A-1.));
     const float beta=.72;
     float D=sqrt(1.-beta*beta)/(1.+beta*sign(p.y)*localRay.y);
     float shift=observer*A*D;
     column=affine*affineScale*shift*shift*shift*shift/(A*D);
     jetClock=beta*(activity.y-path-.5*interval);
    }
    if(magnetism>0.){
     // Twin helical plasma strands inside the collimated outflow.
     float phase=(1.7+abs(a)*2.)*(abs(p.y)-jetClock);
     vec2 axis=rot((a<0.?-1.:1.)*phase)*p.xz/width;
     vec2 strand=vec2(abs(axis.x)-.82,axis.y);
     float sheath=exp(-9.*dot(strand,strand));
     jet*=1.+magnetism*(1.6+12.*sheath)*(1.+4.*a*a);
    }
    light.rgb+=light.a*column*vec3(.051,.14,.34)*jet*(.24+.7*noise3(vec3(p.xz*2.,abs(p.y)-jetClock)));
   }
   if(wake.w>0.&&range+ds>=nearObject){
    float dz=dot(dir,basis[2]),offset=dot(craft.xyz-x,basis[2]);
    if(offset>=0.&&offset<ds*dz){
     vec3 pos=transpose(basis)*(x+dir*(offset/dz)-craft.xyz);
     light.rgb+=light.a*dustTrail(pos.xy/craft.w);
    }
   }
   if(solid){light.rgb+=light.a*shade*cover;light.a*=1.-cover;}
   if(depth==55.&&light.a<.75){
    blocker=opaque;
    depth=range+(solid?hit:ds*.5);
   }
   range+=ds;path+=interval;
   acceleration=accel(next,K,C,0.);
   v=halfV+kick*acceleration;x=next;
  }
  vec3 stars=sky(normalize(v))*(1.-.965*material.w);
  if(escaped)light.rgb+=light.a*stars*pow(observer,physical>.5?4.:3.);
  if(timeStretch>0.){
   float shift=timeStretch*smoothstep(.35,1.4,observer);
   light.rgb*=mix(vec3(1.),vec3(.54,.84,1.28),shift);
  }
  // Negative range marks an opaque foreground hit for the local particle pass.
  color=vec4(min(light.rgb,vec3(180)),blocker?-depth:depth);
 }`;
 const resolve=common+cameraGLSL+`
 uniform vec2 projection;
 uniform sampler2D frame,previous;
 uniform mat3 basis,oldBasis;
 uniform vec3 displacement;
 uniform vec4 params;
 uniform float parity,upscale,denoise;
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
  else if(upscale>0.||denoise>0.){
   // Reuse the temporal clamp taps for subpixel AA before linear enlargement.
   // Smooth isolated steps while retaining the centre of a resolved edge.
   const vec3 luma=vec3(.2126,.7152,.0722);
   vec3 mean=.25*neighbours.rgb;
   float contrast=dot(hi-lo,luma);
   float subpixel=abs(dot(cur.rgb-mean,luma))/max(.001,contrast);
   float weight=smoothstep(.18,.8,subpixel)*smoothstep(.005,.08,contrast);
   float edge=contrast/(.012+dot(mean,luma));
   float smoothGas=denoise*(1.-smoothstep(1.1,3.4,edge));
   cur.rgb=mix(cur.rgb,mean,max(.46*upscale*weight,.61*smoothGas));
  }
  vec3 world=basis*sightline((uv-.5)*2.*res/res.y,params.x,projection.x)*cur.a+displacement;
  vec3 prior=transpose(oldBasis)*world;
  float z=prior.z;
  if(projection.y>0.)z=.5*(z+sqrt(z*z+projection.y*dot(prior.xy,prior.xy)));
  vec2 old=.5+.5*prior.xy/max(.00001,z)/params.y*res.y/res;
  vec4 prev=textureLod(previous,old,0.);
  float weight=params.z*(1.-smoothstep(.025,.22,abs(prev.a-cur.a)/max(.1,cur.a)));
  if(!missing)weight*=1.-.63*smoothstep(.12,.85,length(hi-lo)/(.08+length(cur.rgb)));
  if(any(greaterThan(abs(old-.5),vec2(.5)))||z<=0.)weight=0.;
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
 uniform float decay,skyWindow;
 void main(){
  vec3 glow=vec3(0.);
  for(int j=0;j<3;j++){
   float level=3.+float(j)*1.5;
   vec2 off=.55*exp2(level)/res;
   glow+=.25*(textureLod(frame,uv+off,level)+textureLod(frame,uv-off,level)
    +textureLod(frame,uv+off*vec2(-1,1),level)+textureLod(frame,uv+off*vec2(1,-1),level)).rgb;
  }
  // The last bright arc is surrounded by black. A circular kernel keeps
  // coarse square mip footprints from showing up around the shrinking sky.
  if(skyWindow>0.){
   vec3 halo=vec3(0.);
   vec2 direction=vec2(1.,0.);
   for(int i=0;i<32;i++){
    float t=(float(i)+.5)/32.;
    float radius=3.+40.*t*t;
    halo+=textureLod(frame,uv+direction*radius/res,log2(radius)*.93).rgb;
    direction=mat2(-.737369,.67549,-.67549,-.737369)*direction;
   }
   glow=mix(glow,halo*.046,skyWindow);
  }
  float retained=texture(previous,uv).a*decay;
  float peak=max(glow.r,max(glow.g,glow.b));
  color=vec4(glow,max(peak*smoothstep(.45,2.,peak),retained));
 }`;
 const finish=common+`
 uniform sampler2D frame,exposure,bloom;
 uniform vec4 optics;
 uniform float sensorNoise,replay,loss,vignetteStrength,fadeOut,exposureGain,cold;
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
  float vignette=(1.-fadeOut)*(1.-vignetteStrength*smoothstep(.055,.49,dot(q,q)));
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
  vec2 tap=.85/res;
  vec3 around=.25*(textureLod(frame,uv+tap.xy,0.).rgb+textureLod(frame,uv-tap.xy,0.).rgb+
     textureLod(frame,uv+vec2(tap.x,-tap.y),0.).rgb+textureLod(frame,uv-vec2(tap.x,-tap.y),0.).rgb);
  x+=clamp((x-around)*.34,-.18*x,.21*x);
  x.r=mix(x.r,textureLod(frame,uv+q/res,0.).r,.25);
  // Tangential spread increases off axis. Keep the focused core sharp.
  vec2 field=q*res/res.y;
  vec2 off=vec2(-field.y,field.x)*(1.+optics.z*16.*dot(field,field))/res;
  vec3 streak=.5*(textureLod(frame,uv+off,1.5).rgb+textureLod(frame,uv-off,1.5).rgb);
  vec4 halo=texture(bloom,uv);
  vec3 glow=halo.rgb+streak;
  float residual=max(0.,halo.a-max(halo.r,max(halo.g,halo.b)));
  x+=optics.x*glow*.048*smoothstep(0.,.008,x.r+glow.r*.014);
  x+=mix(vec3(1.,.61,.32),vec3(.12,.4,1.),cold)*optics.w*.026*min(8.,residual);
  x*=texture(exposure,vec2(.5)).r*exposureGain;
  // A soft shoulder retains detail in the approaching, bright limb.
  float peak=max(x.r,max(x.g,x.b));
  x*=inversesqrt(1.+1.65*max(0.,peak-.36));
  x=x*(2.15*x+.05)/(x*(2.36*x+.64)+.15);
  x=mix(vec3(dot(x,vec3(.2126,.7152,.0722))),x,1.08);
  float grain=(hash(gl_FragCoord.xy+fract(clock))-.5)*(.0039+.018*optics.y+sensorNoise);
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
 const emberVertex=sharedGLSL+orbitalFlow+`
 uniform float cold,immersion,lens,gasTime,gasRate,thickness,abundance,physical;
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
  if(r<=horizon+.04){gl_Position=vec4(2.,2.,2.,1.);return;}
  float omega=gasFlow(r).x;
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
  fade*=smoothstep(max(horizon+.04,orbit.x-.65),orbit.x+.35,r)*(1.-smoothstep(8.,13.45,r));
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
  radiance=mix(vec3(1.,.48+.32*hot,.13+.34*hot),vec3(.09,.35,.92)*.28,cold)*fade*immersion*(.85+7.*hot);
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
 // Near-field optics at output resolution. The sea reflects the actual
 // lensed image, including moving silhouettes and the exposure history.
 links.push(link(common+`
 uniform sampler2D composite,field;
 uniform float waves,glass,seaView,canopy,visibility;
 uniform sampler2D panel;
 uniform vec3 projector;
 uniform vec2 headMotion,tremor;
 uniform float blackout,vignetteStrength;
 vec3 instruments(vec3 scene){
  if(projector.x<=0.)return scene;
  vec2 screen=uv-.5;
  vec2 q=screen*(1.+canopy*projector.z*(.107*dot(screen,screen)-.031));
  q+=headMotion*vec2(.57,.43);
  vec2 st=vec2(q.x,-q.y)+.5;
  vec4 ink=textureLod(panel,st,0.);
  vec4 blur=textureLod(panel,st,2.15);
  vec3 echo=textureLod(panel,st+vec2(.004*q.x,.006)+.12*headMotion,1.1).rgb;
  float light=dot(scene,vec3(.21,.72,.07));
  vec3 glyph=ink.rgb*(1.06+.33*light)+blur.rgb*.38;
  glyph+=projector.z*canopy*glass*(.084*echo+textureLod(panel,st,4.).rgb*.29);
  float gain=projector.x*projector.y;
  return scene*(1.-sat((ink.a+.67*blur.a)*gain))+gain*glyph;
 }
 vec3 pilotView(){
  vec2 q=uv-.5;
  float load=blackout*smoothstep(.05,.56,length(q*vec2(res.x/res.y,1.)));
  vec2 st=.5+q*(1.-2.*max(abs(tremor.x),abs(tremor.y)))+tremor;
  vec3 rgb=textureLod(composite,st,0.).rgb;
  if(load>.001){
   vec3 smear=vec3(0.);
   for(int i=1;i<=8;i++){
    float t=float(i)/8.;
    smear+=textureLod(composite,st-q*(.28*load*t*t),1.+2.8*load*t).rgb;
   }
   rgb=mix(rgb,smear/8.,.95*load);
   rgb=mix(rgb,vec3(dot(rgb,vec3(.2126,.7152,.0722))),.57*load);
  }
  return rgb*(1.-vignetteStrength*smoothstep(.055,.49,dot(q,q)));
 }
 float valueAt(vec2 p){
  vec2 f=fract(p);
  return textureLod(field,(floor(p)+f*f*(3.-2.*f)+.5)/256.,0.).r;
 }
 float swell(vec2 p,float time){
  float v=0.,amp=.49;
  for(int j=0;j<5;j++){
   v+=amp*valueAt(p+vec2(time*.31,time));
   p=mat2(1.94,.67,-.67,1.94)*p+11.7;
   amp*=.54;time*=-1.27;
  }
  return v;
 }
 vec3 seaSurface(vec3 sky){
  float horizon=.356+.004*sin(clock*.16);
  float gap=horizon-uv.y,side=(uv.x-.5)*res.x/res.y;
  vec3 air=vec3(.065,.19,.36);
  if(gap<0.)return sky;
  float range=1./(gap+.012);
  vec2 p=vec2(side*range*4.6,range*3.6);
  float t=clock*.48;
  float chop=swell(p,t),slope=swell(p+vec2(.1,.23),t)-chop;
  float ripple=swell(p*2.4+chop,-t*.93)-.47;
  float rough=waves*smoothstep(.0,.14,gap);
  vec2 st=vec2(uv.x,horizon+gap*1.23);
  float heave=sin(1.7*p.y+.3*p.x+t*1.8+chop*3.);
  st+=rough*vec2(.044*ripple,.33*slope+.11*ripple+.028*heave);
  st.y=horizon+abs(st.y-horizon);
  vec3 reflectance=texture(composite,clamp(st,vec2(0.,horizon),vec2(1.))).rgb;
  vec3 surface=vec3(.005,.024,.051)*(.5+chop)+air*.065;
  float fresnel=pow(1.-gap,4.);
  surface+=reflectance*(.24+.52*fresnel+rough*(.18*ripple+.53*max(0.,slope)));
  surface+=rough*.45*reflectance*reflectance*smoothstep(.05,.22,slope);
  surface+=vec3(.14,.3,.5)*smoothstep(.72,.93,chop+.14*heave)*rough*.35;
  return mix(surface,air*.64,exp(-gap*68.));
 }
 float spar(vec2 p,vec2 a,vec2 b){
  vec2 edge=b-a;
  return length(p-a-edge*sat(dot(p-a,edge)/dot(edge,edge)));
 }
 // Layered structural ribs. Different projection depths give the pilot
 // a small parallax cue between the glass seal and the forward sill.
 vec3 flightDeck(vec3 scene){
  vec2 q=uv+headMotion*.36;
  vec2 p=vec2(abs(q.x*2.-1.),q.y);
  vec2 top=vec2(.49,1.06),joint=vec2(.885,.736),foot=vec2(.837,.165);
  float seam=min(spar(p,top,joint),spar(p,joint,foot));
  float width=.024+.022*pow(abs(2.*p.y-1.),2.);
  float Y=uv.y+headMotion.y*1.35,X=abs((uv.x+headMotion.x)*2.-1.);
  float sill=.068+.04*X+.097*smoothstep(.5,.93,X);
  float rib=seam-width;
  float d=min(min(rib,Y-sill),1.023-p.y-.074*p.x*p.x);
  d=min(d,spar(p,joint,vec2(1.045,.82))-.026);
  d=min(d,spar(p,foot,vec2(1.1,.34))-.042);
  d=min(d,spar(p,vec2(.51,1.04),vec2(.76,.997))-.036);
  float collar=min(length((p-joint)*vec2(1.,.84)),length(p-foot))-.057;
  d=min(d,collar);
  vec3 key=textureLod(composite,vec2(mix(.5,uv.x,.72),.57),0.).rgb;
  vec3 trim=vec3(.12,.25,.35)+key*.79+scene*.32;
  vec2 tilt=vec2(dFdx(d),dFdy(d))*res;
  vec3 normal=normalize(vec3(tilt*exp(-abs(d+.006)*77.),1.));
  float brushed=dot(normal,normalize(vec3(-.52,.81,.29)));
  float bevel=.49*exp(-abs(d+.003)*590.)+.18*exp(-abs(d+.014)*680.);
  bevel*=.64+.45*brushed;
  float seal=exp(-abs(d-.009)*570.);
  vec3 reflections=textureLod(composite,vec2(1.-uv.x,.98-uv.y)*.79+.097,0.).rgb;
  float edge=smoothstep(.61,.99,p.x);
  scene+=glass*(reflections*(.009+.081*edge)+.22*seal*trim);
  vec3 metal=vec3(.004,.008,.013)+trim*(bevel+.135*exp(-abs(d)*31.));
  metal+=trim*(.12*max(0.,brushed)+.09*exp(-abs(d+.027)*250.));
  metal+=textureLod(composite,clamp(uv-.24*normal.xy,vec2(.01),vec2(.99)),0.).rgb*.065;
  metal*=.9+.1*valueAt(p*vec2(1200.,395.));
  float groove=abs(rib+.019);
  metal*=1.-.8*exp(-420.*groove);
  if(collar<0.){
   float mount=abs(collar+.021);
   vec2 fix=length(p-foot)<.06?p-foot:(p-joint)*vec2(1.,.84);
   float bolt=length(abs(fix)-vec2(.026,.027));
   metal*=.48+.52*smoothstep(.003,.007,bolt);
   metal+=trim*.37*exp(-abs(bolt-.005)*1100.);
   metal+=trim*(.34*exp(-mount*470.)+.14*exp(-abs(mount-.004)*640.));
  }
  if(Y<sill){
   float y=sill-Y;
   float dock=abs(y-.031);
   float cell=fract(X*35.);
   float id=floor(X*35.);
   float stitch=1.-smoothstep(.25,.29,abs(cell-.5));
   float signal=(1.-smoothstep(.0015,.005,dock))*stitch;
   float strip=(1.-smoothstep(.0004,.0023,abs(y-.016)))*step(.5,X);
   vec3 tint=mix(vec3(.073,.61,.82),vec3(1.,.42,.09),step(.86,hash(vec2(id,1.))));
   float brightness=.25+.6*hash(vec2(id,2.));
   metal+=tint*brightness*(signal+.47*strip+.09*exp(-dock*83.))*smoothstep(.3,.5,X);
   metal+=vec3(.09,.47,.68)*projector.x*.085*exp(-y*27.);
   if(projector.x>0.)metal+=textureLod(panel,vec2(uv.x,.83-y),4.).rgb*.27*projector.x*glass;
   float screen=abs(y-.067);
   if(X>.55&&X<.9&&screen<.015){
    float bar=step(.23,fract(X*110.))*step(screen,.014*hash(vec2(floor(X*110.),1.)));
    metal+=vec3(.03,.27,.34)*bar*(.42+.56*key.b);
   }
  }
  return mix(metal,scene,smoothstep(-.0012,.0012,d));
 }
 void main(){
  vec3 rgb=pilotView();
  if(seaView>.5)rgb=seaSurface(rgb);
  rgb=instruments(rgb);
  if(canopy>.5)rgb=flightDeck(rgb);
  vec2 q=(uv-.5)*vec2(res.x/res.y,1.);
  rgb*=1.-.94*blackout*smoothstep(.05,.56,length(q));
  color=vec4(rgb*visibility,1.);
  }`));
 // Perspective height field with three separated massifs. The shoreline
 // and reflected sky share this render, so ridges really occlude the disk.
 links.push(link(common+`
 uniform sampler2D composite,field;
 uniform float relief,horizonLine;
 uniform vec2 sunPoint;
 float noiseAt(vec2 p){
  vec2 f=fract(p);
  return textureLod(field,(floor(p)+f*f*(3.-2.*f)+.5)/256.,0.).r;
 }
 float ridges(vec2 p){
  float n=0.,amp=.52;
  for(int j=0;j<6;j++){
   n+=amp*(1.-abs(noiseAt(p)*2.-1.));
   p=mat2(1.69,1.35,-1.35,1.69)*p+4.75;amp*=.495;
  }
  return n;
 }
 float ground(vec2 p){
  float z=p.y;
  float spine=1.-smoothstep(.0,1.22,abs(z-3.15-.29*sin(p.x*3.)));
  float second=1.-smoothstep(0.,1.68,abs(z-5.52+.43*sin(p.x*1.74)));
  float far=1.-smoothstep(0.,1.91,abs(z-8.5+.32*cos(p.x*1.56)));
  float coast=smoothstep(.46,1.96,abs(p.x+.32));
  float mass=max(.69*spine*coast,max(1.18*second*(.21+.79*coast),.84*far));
  float crags=ridges(p*vec2(1.28,1.46)+9.2);
  return relief*(mass*(.3+.94*crags)*(.5+.68*noiseAt(.95*p+2.53))-.15);
 }
 void main(){
  vec3 sky=texture(composite,uv).rgb;
  float y=uv.y-horizonLine;
  if(y<-.005){color=vec4(0,0,0,1);return;}
  float x=(uv.x-.5)*res.x/res.y;
  vec2 wind=vec2(x*4.6+clock*.016,y*28.);
  float cloud=ridges(wind*.69+noiseAt(wind)*.33);
  float haze=exp(-max(0.,y)*10.);
  float mist=smoothstep(.32,.82,cloud)*haze;
  float glow=exp(-5.*abs(x-sunPoint.x));
  vec3 air=mix(vec3(.062,.146,.29),vec3(.38,.63,.85),glow);
  vec3 light=texture(composite,vec2(.53,.64)).rgb;
  air+=.06*light;
  sky=mix(sky,air,.62*mist)+air*(.57*haze+.35*mist);
  if(y<.34*relief&&relief>0.){
   vec2 eye=vec2(.36*sin(clock*.046),.12*cos(clock*.055));
   vec2 ray=vec2(x*1.35,1.);
   float t=1.56;
   for(int j=0;j<76;j++){
    vec2 p=eye+t*ray;
    float gap=.048+1.4*y*t-ground(p);
    if(gap<0.){
     float lo=t-.218,hi=t;
     for(int k=0;k<6;k++){
      float test=.5*(lo+hi);
      if(.048+1.4*y*test<ground(eye+ray*test))hi=test;else lo=test;
     }
     t=hi;p=eye+t*ray;
     vec2 e=vec2(.004*t,0.);
     float g=ground(p);
     vec3 normal=normalize(vec3(g-ground(p+e),e.x,g-ground(p+e.yx)));
     vec3 sun=normalize(vec3(sunPoint.x*5.-p.x,1.55,3.3));
     float key=max(0.,dot(normal,sun));
     float granite=ridges(p*22.);
     float ice=smoothstep(.35,.73,g+granite*.23+.08*normal.y);
     float back=pow(max(0.,1.-abs(dot(normal,normalize(vec3(ray.x,y*1.4,1.))))),4.);
     vec3 rock=vec3(.009,.022,.048)*(.6+.65*granite)+vec3(.29,.55,.89)*
       ((.15+.83*ice)*key*key*(.28+.72*granite)+.13*back*key);
     float fog=(.04+.56*smoothstep(1.8,9.,t)+.28*exp(-g*7.))*(.8+.52*cloud);
     sky=mix(rock,air,fog);
     break;
    }
    if(t>10.3)break;
    t+=min(.21,.063+gap*.6);
   }
  }
  color=vec4(sky,1.);
 }`));
 s.linked={gl,parallel,program:links[0],programs:links};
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
  gl.deleteFramebuffer(visorTarget.fbo);gl.deleteFramebuffer(landTarget.fbo);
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
 const shoreline=texture(),landTarget={fbo:gl.createFramebuffer(),tex:shoreline};
 function allocateView(target,w,h){
  if(target.width===w&&target.height===h)return;
  target.width=w;target.height=h;
  gl.bindTexture(T,target.tex);
  gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texImage2D(T,0,gl.RGB8,w,h,0,gl.RGB,gl.UNSIGNED_BYTE,null);
  gl.bindFramebuffer(F,target.fbo);
  gl.framebufferTexture2D(F,gl.COLOR_ATTACHMENT0,T,target.tex,0);
  if(gl.checkFramebufferStatus(F)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete visor buffer');
 }
 const touch=globalThis.matchMedia?.('(pointer: coarse)');
 const reducedPreference=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
 let hud,clearTime=0,alertAge=0,alarmPhase=0;
 // The navigation projector draws into a transparent, resolution-independent
 // optical layer. Glass and structural occlusion are applied in the final pass.
 function instruments(cam,w,h,metric,o,alarm,reduced){
  const mode=o.hudMode||2,science=mode>=3,full=mode===4,minimal=mode===1;
  const {spin,charge,horizon,magnetism}=metric;
  const falling=cam.inside!==undefined,signal=cam.signal;
  const r=signal?.radius??Math.hypot(...cam.eye),inside=falling&&cam.rate===null;
  const tr=globalThis.PutsI18n?.t??(value=>value);
  const bearing=(Math.atan2(cam.forward[0],-cam.forward[2])*180/PI+360)%360;
  const roll=Math.atan2(cam.right[1],cam.up[1]);
  const pitch=Math.asin(max(-1,min(1,cam.forward[1])));
  const {pulse,blink,safe}=annunciator(r,cam.outbound,alertAge,reduced,alarmPhase,clearTime);
  const tick=Math.floor(alertAge*24);
  if(!hud){
   const sheet=document.createElement('canvas');
   hud={ctx:sheet.getContext('2d'),tex:texture(T,gl.LINEAR_MIPMAP_LINEAR)};
  }
  const stamp=[tick,w,h,mode,cam.cockpit,spin,charge,magnetism,document.documentElement.lang].join('/');
  if(stamp===hud.stamp)return hud.tex;
  hud.stamp=stamp;
  const c=hud.ctx,aspect=w/h,tall=aspect<1.25;
  const scale=min(2560/w,1440/h,max(1,1440/w));
  const W=Math.round(w*scale),H=Math.round(h*scale);
  if(c.canvas.width!==W||c.canvas.height!==H){c.canvas.width=W;c.canvas.height=H;}
  else c.clearRect(0,0,W,H);
  const unit=min(W/(tall?880:1480),H/850),half=W/(2*unit),high=H/(2*unit);
  c.save();c.translate(W/2,H/2);c.scale(unit,unit);
  const ice='#8bdeef',white='#e4fbff',gold='#ffb86e',sea='#66ffcf';
  const accent=inside?gold:alarm?safe?sea:'#ff926b':signal?gold:ice;
  function stroke(x,y,X,Y,ink=ice,alpha=.8,size=1.3){
   c.globalAlpha=alpha;c.strokeStyle=ink;c.lineWidth=size;
   c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
  }
  function arc(x,y,r,a,b,ink=ice,alpha=.64,width=1.2){
   c.globalAlpha=alpha;c.strokeStyle=ink;c.lineWidth=width;
   c.beginPath();c.arc(x,y,r,a,b);c.stroke();
  }
  function label(str,x,y,size=14,ink=white,align='center',alpha=1){
   c.globalAlpha=alpha;c.textAlign=align;c.textBaseline='middle';
   c.font='500 '+size+'px ui-monospace, Menlo, monospace';
   c.lineJoin='round';c.lineWidth=2.6;c.strokeStyle='rgba(0,10,21,.7)';
   c.strokeText(str,x,y);c.fillStyle=ink;c.fillText(str,x,y);
  }
  const seat=cam.cockpit;
  const bottom=high*(seat?.685:.785),top=-high*(seat?.78:.86);
  const msg=signal?tr('SINAL RECEBIDO'):inside?tr('ALÉM DO HORIZONTE'):
   falling?tr('QUEDA LIVRE'):alarm?(safe?tr('ÓRBITA SEGURA'):cam.outbound?tr('EM FUGA'):
    r<1.25?tr('TRAÇÃO DE EMERGÊNCIA'):tr('PROXIMIDADE')):
   tr('NAVEGAÇÃO');
  const statusAlpha=alarm&&blink?.38+.62*pulse:1;
  // Bearing scale slides behind a stationary course pointer.
  if(!minimal){
   for(let i=-23;i<=23;i++){
    const k=Math.floor(bearing)+i,x=(k-bearing)*10;
    const a=1-smooth(125,223,abs(x));
    if(a<=0)continue;
    stroke(x,top,x,top+(k%5?4:10),ice,a*.72,k%5?1:1.8);
    if(k%10===0)label(String((k+360)%360).padStart(3,'0'),x,top-12,13,ice,'center',a);
   }
   stroke(-6,top+19,0,top+12,gold,1,2);stroke(6,top+19,0,top+12,gold,1,2);
   label(bearing.toFixed(1)+'°',0,top+34,16);
   // Local attitude indication, with roll and pitch in the camera basis.
   c.save();c.rotate(-roll);
   for(const sign of [-1,1]){
    stroke(sign*23,0,sign*55,0,white,.74);
    stroke(sign*55,0,sign*63,sign*5,white,.74);
    stroke(sign*72,-pitch*35,sign*102,-pitch*35,ice,.52);
   }
   arc(0,0,7,0,tau,white,.68);
   c.restore();
  }
  const xAxis=half*(tall?.54:seat?.635:.765),sideY=tall?high*.18:high*.27;
  const ratio=cam.rate==null?'—':(cam.rate>9999?'>9999':cam.rate.toFixed(3))+'×';
  const first=signal?signal.proper:cam.proper;
  const left=signal?tr('TEMPO A BORDO'):tr('RAIO ORBITAL');
  const right=signal?tr('TEMPO DISTANTE'):(inside?tr('HORIZONTE'):tr('DILATAÇÃO'));
  const values=signal?[first.toFixed(3),signal.elapsed.toFixed(2)]:[r.toFixed(3),inside?horizon.toFixed(3):ratio];
  if(!minimal)for(const s of [-1,1]){
   const x=s*xAxis,y=sideY,k=s<0?0:1;
   const angle=k?0:PI,amount=k?(signal?signal.shift:inside?0:clamp(1-1/cam.rate)):clamp(horizon/r);
   const start=angle-1.04,end=angle+1.04;
   arc(x,y,88,start,end,ice,.62);
   arc(x,y,95,start,start+.43,ice,.88,2);
   arc(x,y,95,end-.17,end,ice,.8,2);
   arc(x,y,82,start,start+2.08*amount,accent,.95,3);
   for(let i=0;i<=40;i++){
    const a=start+2.08*i/40,dx=cos(a),dy=sin(a),len=i%5?4:10;
    stroke(x+dx*89,y+dy*89,x+dx*(89+len),y+dy*(89+len),ice,i%5?.48:.95,i%5?1:1.6);
   }
   const indicator=start+2.08*amount;
   stroke(x+74*cos(indicator),y+74*sin(indicator),x+103*cos(indicator),y+103*sin(indicator),gold,1,2);
   const align=k?'right':'left',tx=x+s*60;
   label(k?right:left,tx,y-23,14,ice,align);
   label(values[k],tx,y+4,30,white,align);
   label(signal?'Rs / c':k&&!inside?'dt / dτ':'Rs',tx,y+30,14,ice,align);
   if(science){
    label(k?'Q / M   '+charge.toFixed(2):'a*   '+spin.toFixed(2),tx,y+120,17,white,align);
    label(k?'B    '+magnetism.toFixed(2):'ISCO   '+metric.orbit[0].toFixed(3)+' Rs',tx,y+146,15,ice,align);
   }
  }
  // A single continuous ruler, with an amber cursor and a marked horizon.
  const span=tall?218:273;
  label(msg,0,bottom-48,16,accent,'center',statusAlpha);
  const center=signal?'ν / ν₀   '+signal.shift.toFixed(4):minimal?r.toFixed(3)+' Rs   ·   '+ratio:
    'τ  '+first.toFixed(3)+' Rs/c';
  label(center,0,bottom-22,19);
  const gauge=rangeScale(r,horizon,falling||!!signal);
  const at=v=>gauge.x(v)*span/280;
  const edge=at(horizon),cursor=at(r);
  stroke(-span,bottom,edge,bottom,gold,.76,1.6);
  stroke(edge,bottom,span,bottom,ice,.86,1.6);
  for(let x=-span;x<edge-6;x+=8)stroke(x,bottom+8,x+5,bottom+2,gold,.64);
  for(let i=0;i<=50;i++){
   const x=edge+(span-edge)*i/50;
   stroke(x,bottom,x,bottom+(i%5?4:10),ice,.64,i%5?1:1.6);
  }
  stroke(cursor,bottom-10,cursor,bottom+13,white,1,2.6);
  stroke(edge,bottom-8,edge,bottom+15,gold,1,2);
  label('r+ '+horizon.toFixed(3),edge,bottom+28,14,gold);
  if(!tall)label('R  '+r.toFixed(3)+' Rs',span,bottom+28,14,ice,'right');
  if(full){
   // A projected orbital plane and the measured signal transfer curve.
   const x=xAxis,y=-high*(tall?.38:.49);
   for(const s of [-1,1]){
    const a=s*x;
    stroke(a-66,y+57,a+66,y+57,ice,.64);
    for(let i=-6;i<=6;i++)stroke(a+i*11,y+57,a+i*11,y+61,ice,.65);
   }
   c.save();c.translate(-x,y);c.rotate(-roll);
   for(const radius of [21,37,57]){
    c.beginPath();c.ellipse(0,0,radius,radius*(.24+.55*abs(sin(pitch))),0,0,tau);
    c.strokeStyle=ice;c.globalAlpha=.62;c.stroke();
   }
   arc(0,0,7,0,tau,gold,1,2);
   const phi=Math.atan2(cam.eye[2],cam.eye[0]);
   arc(57*cos(phi),57*(.24+.55*abs(sin(pitch)))*sin(phi),3,0,tau,white,1,3);
   c.restore();
   const trace=signal?signal.shift:cam.rate?1/cam.rate:0;
   const samples=hud.samples??=Array(72).fill(clamp(trace));
   samples.push(clamp(trace));if(samples.length>72)samples.shift();
   for(let j=1;j<samples.length;j++)stroke(x+64+(j-1-samples.length)*1.8,y+42-72*samples[j-1],x+64+(j-samples.length)*1.8,y+42-72*samples[j],accent,.9,1.5);
   label(signal?'ν / ν₀':'dτ / dt',x,y-49,14,ice);
   const ergo=ergoBand(spin,cam.eye[1]/Math.hypot(...cam.eye),charge);
   const detail=signal?'z   '+(1/signal.shift-1).toFixed(2):
    ergo?'rₑ   '+ergo[1].toFixed(3)+' Rs':'Δr   '+(r-horizon).toFixed(3)+' Rs';
   label(detail,x,y+80,14,ice);
   label((spin?charge?'KERR–NEWMAN':'KERR':charge?'REISSNER–NORDSTRÖM':'SCHWARZSCHILD'),-x,y+80,13);
  }
  c.restore();
  gl.bindTexture(T,hud.tex);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  gl.texImage2D(T,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c.canvas);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  gl.generateMipmap(T);
  return hud.tex;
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
  const o=a.presetParams||{},m=o.model??0,tier=Math.round(o.quality??2),q=[.59,.8,1,1.25,1.55][tier];
  const bear=m===plunge&&!o.flightPath;
  const reducedMotion=!!(a.reducedMotion||reducedPreference?.matches);
  const dt=min(.1,a.analysisDt??a.dt??.016),step=min(.25,a.dt??.016);
  if(model!==m||previousPath!==o.flightPath||restartFall!==(o.restartFall??0)){
   previousPath=o.flightPath;
   restartFall=o.restartFall??0;
   model=m;old=null;steering=null;previousEye=null;
   if(hud)hud.stamp=null;
   if(hud)hud.samples=null;
   clearTime=alertAge=0;
   visor.x=visor.y=visor.roll=0;
   buffet.x=buffet.y=buffet.vx=buffet.vy=0;
   impactOrbit=null;burst[3]=0;nextBurst=time+1.2;
   passNumber=0;captured=false;closest=1.18;
   for(const front of fronts){front.start=-2;front.level=0;}
   sides.fill(0);travel=0;}
  if(step>0&&bear&&!captured&&travel>=1.65+PI+passNumber*tau){
   // Decide once at apoapsis. Texture generation and frame count
   // must not change the sequence of skims for a shared seed.
   let draw=(a.seed??1337)^Math.imul(passNumber+1,0x9e3779b1);
   draw=Math.imul(draw^(draw>>>16),0x45d9f3b);
   nextPass(((draw^(draw>>>16))>>>0)/4294967296);
   if(captured){
    travel=0;old=null;previousEye=null;steering=null;
    clearTime=alertAge=0;
   }
  }
  const path=bear&&!captured?skim:[m,cabin,polar,cabin,giant,eclipse,plunge][o.flightPath??0]??m;
  const falling=path===plunge,skimFlight=path===skim;
  const physical=o.opticalFilter===1?1:0;
  const metric=spacetime(o);
  const priorFlow=flow;
  time+=step;
  const proximity=listen(a,dt,step,path,o,old?.eye,metric);
  const dilation=o.dilation??1;
  const cam=bear&&!captured?skimPose(travel,closest):path>=ocean?cinemaPose(travel,path,o):pose(travel,path,audio.dolly*proximity,metric);
  if(o.flightPath===3)cam.lens*=.83+.21*cos(tau*travel);
  if(o.flightPath===5)cam.lens*=(a.presetParams?.odysseyEclipseMagnification??1.45);
  const scenePhase=path===polar?travel/tau:path>=plunge?travel:time/(o.shotDuration??90);
  const cinema=m>=ocean,style=physical?0:o.cinematic??1;
  const enabled=(value,defaultOn)=>value===2||!value&&defaultOn;
  const cockpit=enabled(o.cockpit,m===cabin);
  const blue=!physical&&((o.diskPalette??0)===0?cinema:o.diskPalette===2);
  cam.cockpit=cockpit;
  if(falling){
   const rectilinear=.56+.42*smooth(0,.25,cam.phase);
   cam.lens=rectilinear*(cam.lens/rectilinear)**style;
   cam.projection*=style;
  }
  // The horizontal field shrinks in portrait. Keep the ring in frame
  // during lateral passes, leaving the scripted dives and HUD optics alone.
  if(touch?.matches&&p.height>p.width&&!falling&&!skimFlight&&!cockpit)
   cam.lens*=min(1.45,sqrt(p.height/p.width));
  cam.lens*=o.fov??1;
  if(falling&&old&&cam.phase<old.phase){
   old=null;previousEye=null;steering=null;
   if(hud)hud.stamp=null;
  }
  const prior=old||cam,properStep=max(.00001,step*3);
  const priorClock=coordinateTime;
  if(falling){
   coordinateTime=dilation?cam.advanced:cam.proper;
   flow=coordinateTime;
  }else{
   const predicted=flightFrame(cam.eye,add(cam.eye,prior.eye,-1),properStep,metric);
   cam.rate=predicted.elapsed/properStep;
   cam.proper=(old?.proper??0)+step*3;
   coordinateTime=old?.physical?priorClock+(dilation?predicted.elapsed:properStep):time;
   if(!physical&&dilation)flow=priorFlow+(flow-priorFlow)*cam.rate;
  }
  const gain=beatGain(cam.eye);
  if(o.flightPath)burst[3]=0;else updateBurst(cam,o,gain);
  const bodyRows=populate(o,path,cam.eye,step);
  const effects=interference(cam.eye,prior.eye,cinema?{...o,thickness:(o.thickness??1)*1.24}:o,metric);
  if(skimFlight&&!physical){
   const stress=1-smooth(1.055,1.52,Math.hypot(...cam.eye));
   effects.buffet=.34*stress+.84*cam.boost;
  }
  const calm=cinema?.045:falling?1-smooth(.12,.35,cam.phase):1;
  shakeCamera(cam,calm*gain*(o.shake??1),calm*max(effects.friction,effects.buffet??0),step);
  cam.basis=[...cam.right,...cam.up,...cam.forward];
  const delta=stabilize(cam,old,step);
  let sourceRate=(flow-priorFlow)/max(step,.00001);
  if(falling){
   cam.velocity=[0,0,0]; // The shader initializes rays in the falling frame.
   sourceRate=old?(coordinateTime-priorClock)/max(step,.00001):0;
  }else if(physical){
   const local=flightFrame(cam.eye,delta,properStep,metric);
   cam.rate=local.elapsed/properStep;
   const elapsed=dilation?local.elapsed:properStep;
   if(old?.physical)coordinateTime=priorClock+elapsed;
   cam.velocity=local.velocity;
   sourceRate=elapsed/max(step,.00001);
  }
  // One adaptive budget. Keep text and glass at presentation resolution.
  const {ss,adaptive,ceiling}=samplePolicy(o,tier,q);
  const host=a.shaderScale??1,hostAuto=a.renderBudgetBytes!=null;
  const output=hostAuto?max(host,adaptive?1:(globalThis.devicePixelRatio||1)):host;
  const w=max(1,Math.round(p.width*output)),h=max(1,Math.round(p.height*output));
  const distance=Math.hypot(...cam.eye);
  clearTime=advanceClearTime(distance,cam.outbound,clearTime,dt);
  const objectsInView=landmarks(cam,scenePhase,m,o,metric.horizon,enabled);
  const showClocks=dilation===2||falling||cockpit||m===lastLight||o.hudMode>0;
  const alarm=skimFlight&&warningOpacity(distance,cam.outbound,clearTime);
  const opacity=o.visor===0?0:falling?cam.fade*(1-smooth(.26,.52,cam.inside)):showClocks||alarm?1:0;
  cam.clockPanel=showClocks&&!falling&&!alarm&&!cockpit;
  cam.dilation=dilation;
  if(old?.clockPanel!==cam.clockPanel){
   alertAge=0;
   if(hud)hud.stamp=null;
  }
  alertAge=opacity?alertAge+dt:0;
  // Integrate cadence so changing radius never causes a burst of skipped beats.
  alarmPhase=alertAge<blinkDuration?0:(alarmPhase+dt*(.82+.62*(1-smooth(1.055,2,distance))))%1;
  const reduced=reducedMotion||o.alertPulse===0;
  const vignetteStrength=o.vignette===0?0:.48;
  const throughVisor=skimFlight&&!physical&&o.gForce!==0&&(alarm||cam.blackout>0);
  const resized=canvas.width!==w||canvas.height!==h;
  // Only jet encounters interrupt reception. Clear any leftover freeze or
  // afterimage immediately on entering the disk or switching to the skim.
  const cleanSignal=cinema||physical||skimFlight||falling||effects.density>0;
  const reset=resized||old?.physical!==physical||cleanSignal;
  const packet=receive(occasionalLoss(cleanSignal?0:effects.glitch),dt,reset);
  if(reset||packet==='capture')burnTime=burnPeak=0;
  if(packet==='live'){
   burnTime=max(0,burnTime-dt);
   burnPeak=0;
  }
  if(resized){canvas.width=w;canvas.height=h;}
  if(falling&&(captured||o.holdEnd)&&cam.phase>=.999998){
   s.internalResolutionCut=false;
   gl.bindFramebuffer(F,null);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);
   if(a.directWebGL&&a.presentWebGL)a.presentWebGL(canvas);
   else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
   old=cam;return;
  }
  const automatic=sceneScale(w,h,ceiling,adaptive,dt,!old||lastAdaptive!==adaptive,a.qualitySuspended||a.presentationLimit);
  const floor=min(ceiling,[400,540,864,1080,1440][tier]/min(w,h));
  const ratio=adaptive?max(floor,automatic):ceiling;
  s.internalResolutionCut=adaptive&&ratio<min(ceiling,budget.restore*min(1920/max(w,h),1080/min(w,h)))*.999;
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
    // Both history buffers are blank after resize. The first resolve
    // only reads LOD 0. Build each pyramid once it contains real light.
    if(i===1||i===2){
     gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
     target.mipmapped=false;
    }
    // The attachment is always level zero of the same RGBA16F texture.
    // Revalidate a growing extent, without a GPU round trip on every
    // return to a previously supported budget.
    if(!target.checkedWidth||target.width>target.checkedWidth||target.height>target.checkedHeight){
     gl.bindFramebuffer(F,fbo);
     if(!target.checkedWidth)gl.framebufferTexture2D(F,gl.COLOR_ATTACHMENT0,T,tex,0);
     if(gl.checkFramebufferStatus(F)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete HDR buffer');
     target.checkedWidth=target.width;target.checkedHeight=target.height;
    }
   });
  }
  gl.bindTexture(V,cells);gl.texSubImage3D(V,0,0,0,0,32,10,32,gl.RGBA_INTEGER,gl.UNSIGNED_SHORT,grid);
  if(bodyRows){
   gl.bindTexture(T,objects);
   gl.texSubImage2D(T,0,0,0,64,bodyRows,gl.RGBA,gl.FLOAT,bodies);
  }
  const [raw,A,B,C,D,glowA,glowB]=targets,even=count%2===0,current=even?A:B,history=even?B:A,exposure=even?C:D;
  const music=(physical||o.diskMusic===0)?0:(o.plasmaResponse??1)*(cinema?.46:gain*(.12+.88*calm)),taa=o.history??.65;
  const {spin,Q2,horizon,magnetism,orbit}=metric;
  cam.blue=blue;
  const continuous=old?.physical===physical&&old.blue===blue&&old.dilation===dilation&&old.spin===spin&&old.Q2===Q2&&old.magnetism===magnetism;
  Object.assign(cam,{spin,Q2,magnetism});
  cam.physical=physical;
  const b=audio.bands.map((level,i)=>{
   if(cinema){
    const k=1-exp(-dt/(i<2?.64:i<5?.38:.19));
    level=audio.envelope[i]+(level-audio.envelope[i])*k;
   }
   audio.envelope[i]=level;
   return level*music;
  });
  // Keep full samples on cuts, at small sizes and in Ultra/Cinematic.
  const parity=continuous&&taa>0&&q<=1&&ss===1&&H>=(tier<2?540:840)?count%2:-1;
  const geometry={fieldShape:[o.collimation??1,o.jetLight??1,o.strands??1],disk:[(o.thickness??1)*(cinema?1.24:1),o.heat??1,metric.a,o.jets??1],Q2,horizon,magnetism,orbit};
  const shipBloom=physical?0:(o.bloom??.8);
  const wake=objectsInView.craft[3]&&!reducedMotion?dustWake(m,scenePhase,o,objectsInView.signal):[0,0,0,0];
  advanceFronts(reducedMotion?0:min(1,music)*(cinema?1.57:.6));

  const material=[o.density??1,2*(1-(o.transparency??.5)),o.illumination??1,Number(blue)];
  pass(0,raw,{...geometry,...objectsInView,material,shipBloom,wake,waveRadii,wavePower,waterline:m===ocean&&!cockpit?.34:0,cinematic:(cinema||blue)?style:0,falling:Number(falling),projection:cam.projection??0,timeStretch:falling&&dilation&&!physical?style*smooth(0,.85,cam.inside):0,physical,parity,music,burst,eye:cam.eye,basis:cam.basis,lens:cam.lens,velocity:cam.velocity,
   bands:[b[0],b[1],b[2],(b[3]+b[4])*.5],activity:[b[5],physical?coordinateTime:flow,music?audio.shock:10,max(0,time-burst[2])],
   quality:[(o.integration??1)*q,(o.samples??6)*q,(o.detail??1)*q*(m===2?1.4:1),(o.ring??1)*(m===4?1.6:1)],
   echo:[delay,music*(o.echo??1)*(m===4?2.5:cinema?.06*audio.drive:1)],
   events:audio.events},{field,cells,objects});
  pass(1,current,{parity,denoise:cinema||blue?min(1,1/q):0,projection:[cam.projection??0,prior.projection??0],upscale:clamp(2*(1-ratio)),basis:cam.basis,oldBasis:prior.basis,displacement:delta,
   params:[cam.lens,prior.lens,continuous?taa:0,continuous&&!physical?(o.blur??.6):0]},{frame:raw.tex,previous:history.tex});
  // Add light before bloom and exposure, preserving the depth in alpha.
  const dust=(o.dust??1)*(cinema?.22:1);
  if(effects.density>0&&dust>0){
   const gasRate=sourceRate;
   pass(5,current,{...geometry,physical,eye:cam.eye,basis:cam.basis,observerMotion:mul(delta,1/max(step,.00001)),
    cold:Number(blue),gasRate,gasTime:physical?coordinateTime:flow,thickness:geometry.disk[0],immersion:sqrt(effects.density),
    lens:cam.lens,abundance:dust,parity},{sceneDepth:raw.tex},41*41);
  }
  const landscape=m===ocean||cockpit||opacity>0;
  const destination=throughVisor||landscape?visorTarget:null;
  if(destination)allocateView(destination,w,h);
  if(!physical){
   gl.bindTexture(T,current.tex);
   if(!current.mipmapped){
    gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    current.mipmapped=true;
   }
   gl.generateMipmap(T);
   pass(2,exposure,{dt:dt/(o.adaptation??2)},{frame:current.tex,previous:(even?D:C).tex});
   const bloom=even?glowA:glowB,retention=o.retention??.55;
   const decay=continuous&&retention>0?exp(-dt/(.24*retention)):0;
   pass(4,bloom,{decay,skyWindow:cam.projection??0},{frame:current.tex,previous:(even?glowB:glowA).tex});
   if(packet==='repeat'){
    pass(3,destination,{physical,replay:1},{frame:received,exposure:received,bloom:received,receivedFrame:received});
   }else{
    const fading=packet==='live'&&burnTime>0;
    const burn=[burnX,burnY,fading?.55*smooth(0,3.2,burnTime):0];
    pass(3,destination,{physical,exposureGain:(o.exposure??1)*(1+.14*music*audio.drive),cold:Number(blue),fadeOut:1-(cam.fade??1),replay:0,vignetteStrength:throughVisor?0:vignetteStrength,burn,loss:packet==='partial'?.91*missing:0,sensorNoise:cinema?0:effects.noise,optics:[o.bloom??.8,o.grain??.15,o.astigmatism??1.25,retention]},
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
   // Even samplers bypassed by the physical branch must not reference
   // the draw target left bound by the previous cockpit or ocean pass.
   pass(3,destination,{physical,fadeOut:1-(cam.fade??1),replay:0,loss:0,vignetteStrength},
    {frame:current.tex,exposure:current.tex,bloom:current.tex,receivedFrame:current.tex});
  }
  if(m===ocean){
   allocateView(landTarget,w,h);
   pass(7,landTarget,{res:[w,h],relief:o.mountains??1,horizonLine:.356+.004*sin(time*.16),
    sunPoint:[-.04-.13*sin(scenePhase*tau*.379),.7]},{composite,field});
  }
  if(throughVisor||landscape){
   if(throughVisor){
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(T,composite);
    gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,cam.blackout>.001?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
    if(cam.blackout>.001)gl.generateMipmap(T);
   }
   const panel=opacity?instruments(cam,w,h,metric,o,alarm,reduced):field;
   const drift=reduced?0:Number(cockpit);
   const motion=[visor.x+drift*(.0032*sin(time*.59)+.11*buffet.x),visor.y+drift*(.0026*sin(time*.74)+.11*buffet.y)];
   pass(6,null,{res:[w,h],seaView:Number(m===ocean),canopy:Number(cockpit),waves:o.waves??1,glass:o.glass??1,
    headMotion:motion,projector:[opacity,o.hudLight??1,o.projectionLevel??1],
    visibility:cam.fade??1,vignetteStrength:throughVisor?vignetteStrength:0,blackout:throughVisor?cam.blackout:0,
    tremor:throughVisor?[cam.tremor[0]*h/w,cam.tremor[1]]:[0,0]},
    {composite:m===ocean?shoreline:composite,field,panel});
  }
  old=cam;count++;
  if(a.directWebGL&&a.presentWebGL)a.presentWebGL(canvas);
  else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
 };
}
if(!s.preparing)s.draw(p,a);
