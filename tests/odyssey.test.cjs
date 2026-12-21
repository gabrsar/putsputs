const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../presets/relativistic-odyssey.js'),'utf8');
const simulation=()=>new Function('s',source.slice(0,source.indexOf(' const common='))+
  'return {particleVelocity,sceneScale,pose,flightFrame,warningOpacity,rangeScale,ergoBand,advanceClearTime,annunciator,listen,audio,paths,routes,populate,stabilize,interference,receive,occasionalLoss,fallingRock,fallTime,beginFall(cam){model=6;updateBurst(cam,{},1)},advance(dt){time+=dt},get travel(){return travel}}}')({});

test('Observer aberration stays smooth across uneven frames, kicks and belt crossings',()=>{
 const sim=simulation();
 let old,peak=0;
 for(let i=0;i<7200;i++){
  const dt=[.016,.012,.022][i%3];
  sim.advance(dt);
  sim.listen({energy:()=>i%30<4?.8:.05,rhythm:{energy:i%120<60?.25:.58}},dt,dt,0,{});
  const cam=sim.pose(sim.travel,0,sim.audio.dolly);
  sim.populate({dust:0},0,cam.eye,dt);
  sim.stabilize(cam,old,dt);
  if(old)peak=Math.max(peak,Math.hypot(...cam.velocity.map((v,j)=>v-old.velocity[j])));
  old=cam;
 }
 assert.ok(peak<.002,'Peak frame-to-frame change '+peak);
});

test('Bank and vertical acceleration stay gentle over fifteen minutes of pulsed audio',()=>{
 const sim=simulation(),dt=1/30;
 let old,vy=0,peak=0;
 for(let i=0;i<27000;i++){
  sim.advance(dt);
  sim.listen({energy:()=>i%15<3?.8:.05,rhythm:{energy:i%120<60?.25:.58}},dt,dt,0,{});
  const cam=sim.pose(sim.travel,0,sim.audio.dolly);
  sim.populate({dust:0},0,cam.eye,dt);
  assert.ok(Math.abs(cam.right[1])<Math.sin(10*Math.PI/180));
  if(old){
   const next=(cam.eye[1]-old.eye[1])/dt;
   if(i>1)peak=Math.max(peak,Math.abs(next-vy)/dt);
   vy=next;
  }
  old=cam;
 }
 assert.ok(peak<3,'Peak vertical acceleration '+peak);
});

test('Flight frames stay orthonormal and clear of the photon sphere over multiple laps',()=>{
 const {pose,paths,routes}=simulation();
 for(const [m,path] of paths.entries()){
  routes.clear();
  let prev;
  for(let i=0;i<path.length*600;i++){
   const cam=pose(i/100,m,.5+.5*Math.sin(i*.01));
   assert.ok(Math.hypot(...cam.eye)>1.5);
   for(const axis of [cam.up,cam.right,cam.forward])assert.ok(Math.abs(Math.hypot(...axis)-1)<1e-6);
   const dot=(a,b)=>a.reduce((v,x,j)=>v+x*b[j],0);
   assert.ok(Math.abs(dot(cam.up,cam.right))<1e-6);
   if(prev)assert.ok(dot(cam.forward,prev.forward)>.995);
   prev=cam;
  }
  assert.ok(routes.size<=3);
 }
});

test('Silence keeps travelling, onsets emit once, and echo history stays bounded',()=>{
 const sim=simulation(),dt=1/60;
 function frame(volume){
  sim.advance(dt);
  sim.listen({energy:()=>volume,rhythm:{bpm:112,confidence:.8}},dt,dt,0,{});
 }
 for(let i=0;i<30;i++)frame(0);
 assert.ok(sim.travel>0);
 assert.equal(sim.audio.index,0);
 frame(.6);
 assert.equal(sim.audio.shock,0);
 for(let i=0;i<10;i++)frame(.6);
 assert.equal(sim.audio.index,1);
 const events=sim.audio.events;
 for(let i=0;i<54000;i++)frame(i%30===0?.7:0);
 assert.equal(sim.audio.events,events);
 assert.ok(events.every(Number.isFinite));
 assert.ok(sim.audio.index>100);
});

test('Juno crosses both poles without a camera flip and returns from the distant arc',()=>{
 const sim=simulation(),period=2*Math.PI;
 const start=sim.pose(0,7,0);
 let previous=start,near=Infinity,far=0,south=0,north=0;
 for(let i=1;i<=3600;i++){
  const cam=sim.pose(period*i/3600,7,0);
  const r=Math.hypot(...cam.eye);
  near=Math.min(near,r);
  far=Math.max(far,r);
  south=Math.min(south,cam.eye[1]/r);
  north=Math.max(north,cam.eye[1]/r);
  for(const axis of ['forward','right','up']){
   const alignment=cam[axis].reduce((sum,x,j)=>sum+x*previous[axis][j],0);
   assert.ok(alignment>.999);
  }
  previous=cam;
 }
 assert.ok(near>3 && near<4 && far>40);
 assert.ok(south<-.99 && north>.99);
 assert.ok(Math.hypot(...previous.eye.map((x,i)=>x-start.eye[i]))<1e-8);
});

test('Colossal follows the orbit, glances inward and builds speed across repeated beats',()=>{
 const sim=simulation(),dt=1/60;
 const forward=sim.pose(0,6,0),inward=sim.pose(2.85/2.3,6,0);
 assert.ok(forward.forward[0]>.97);
 const alignment=inward.forward.reduce((sum,x,i)=>sum+x*inward.eye[i],0);
 assert.ok(alignment<-.98*Math.hypot(...inward.eye));
 function tick(level){
  sim.advance(dt);
  sim.listen({energy:()=>level},dt,dt,6,{});
 }
 tick(.8);
 assert.ok(sim.audio.shake>0 && sim.audio.pace<1.02);
 for(let i=1;i<480;i++)tick(i%27===0?.8:.02);
 assert.ok(sim.audio.pace>1.6);
 for(let i=0;i<900;i++)tick(0);
 assert.ok(sim.audio.pace<1.1 && sim.audio.shake<.001);
});

test('Identical beats fade with 3D distance while preserving cruising speed',()=>{
 const sim=simulation(),dt=1/60;
 function tick(eye,level){
  sim.advance(dt);
  return sim.listen({energy:()=>level},dt,dt,7,{flight:1.5},eye);
 }
 const near=sim.pose(.36,7,0).eye,far=sim.pose(.36+Math.PI,7,0).eye;
 for(let i=0;i<600;i++)tick(near,i%27===0?.8:.02);
 assert.equal(tick(near,.8),1);
 assert.ok(sim.audio.pace>2);
 assert.equal(tick([0,13.5,0],.8),.5);
 assert.equal(tick(far,.8),0);
 assert.ok(Math.abs(sim.audio.pace-1.5)<.001);
});

test('Disk friction follows incidence and jet noise precedes signal loss',()=>{
 const {interference}=simulation();
 const grazing=interference([5,0,0],[4,0,0],{});
 const steep=interference([5,0,0],[5,1,0],{});
 assert.ok(steep.friction>grazing.friction && steep.noise>grazing.noise);
 assert.equal(interference([5,2,0],[5,1,0],{}).friction,0);
 const edge=interference([2,10,0],[2,9,0],{});
 assert.ok(edge.noise>0 && edge.glitch===0);
 const core=interference([.5,10,0],[.5,9,0],{});
 assert.equal(core.glitch,1);
 assert.equal(core.noise,.23*50);
 const shoulder=interference([1.2,10,0],[1.2,9,0],{});
 assert.equal(shoulder.noise,.23);
 assert.ok(shoulder.glitch>0 && shoulder.glitch<1);
 assert.deepEqual(interference([.5,10,0],[.5,9,0],{jets:0}),{density:0,friction:0,noise:0,glitch:0});
});

test('An impactor descends and disappears before the disk lights up',()=>{
 const sim=simulation();
 sim.advance(5);
 sim.beginFall(sim.pose(0,6,0));
 sim.advance(.2*sim.fallTime);
 const start=sim.fallingRock();
 sim.advance(.6*sim.fallTime);
 const end=sim.fallingRock();
 assert.ok(start[1]>end[1] && start[3]>end[3]);
 sim.advance(.15*sim.fallTime);
 assert.equal(sim.fallingRock()[3],0);
 sim.advance(.1*sim.fallTime);
 assert.equal(sim.fallingRock(),undefined);
});

test('Odyssey starts at 1080p, probes up to 4K and rolls back a slow upgrade',()=>{
 const {sceneScale}=simulation();
 const frame=(fps,reset=false)=>sceneScale(3840,2160,1,true,1/fps,reset);
 assert.equal(frame(60,true),.5);
 for(let i=0;i<110;i++)assert.equal(frame(60),.5);
 for(let i=0;i<30;i++)frame(60);
 assert.ok(frame(60)>.5);
 for(let i=0;i<18;i++)frame(30);
 assert.equal(frame(60),.5);
 for(let i=0;i<1800;i++)frame(60);
 assert.equal(frame(60),1);
 assert.equal(frame(30,true),.5);
 for(let i=0;i<30;i++)frame(30);
 assert.ok(frame(30)<.5);
 assert.equal(sceneScale(1280,720,1,true,1/60,true),1);
 assert.equal(sceneScale(2160,3840,1,true,1/60,true),.5);
 assert.equal(sceneScale(3840,2160,.8,false,1/30,false),.8);
});

test('The incoming rock follows one inclined orbit with conserved angular momentum',()=>{
 const sim=simulation();
 sim.advance(5);
 sim.beginFall(sim.pose(0,6,0));
 const dt=1/8;
 let previous=sim.fallingRock().slice(0,3),momentum,length=0;
 for(let i=1;i<sim.fallTime/dt;i++){
  sim.advance(dt);
  const current=sim.fallingRock().slice(0,3);
  const radius=Math.hypot(...current);
  assert.ok(radius<Math.hypot(...previous));
  assert.ok(current[1]*previous[1]>0);
  const mid=current.map((x,j)=>(x+previous[j])/2);
  const v=current.map((x,j)=>(x-previous[j])/dt);
  const lapseSquared=1-1/Math.hypot(...mid);
  const angular=mid.map((_,j)=>{
   const a=(j+1)%3,b=(j+2)%3;
   return (mid[a]*v[b]-mid[b]*v[a])/lapseSquared;
  });
  momentum??=angular;
  assert.ok(Math.hypot(...angular.map((x,j)=>x-momentum[j]))<.001);
  length+=Math.hypot(...v)*dt;
  previous=current;
 }
 assert.ok(length>6 && Math.abs(previous[1])<.05);
});

test('Disk particles follow the plasma tangent relative to the observer',()=>{
 const {particleVelocity}=simulation();
 const cam={eye:[0,0,8],right:[1,0,0],up:[0,1,0],forward:[0,0,-1]};
 const projected=dx=>particleVelocity(cam,[dx,0,0],1,1)[0];
 assert.equal(projected(0),-.25);
 assert.equal(projected(-.25),0);
 assert.equal(projected(-.5),.25);
 cam.eye=[8,0,0];
 assert.equal(particleVelocity(cam,[0,0,0],1,1)[2],-.25);
 cam.forward=[0,0,1];
 assert.equal(particleVelocity(cam,[0,0,0],1,1)[2],.25);
});

test('Jet reception freezes the decoded frame and resumes in partial updates',()=>{
 for(const fps of [24,60,120]){
  const {receive}=simulation(),step=loss=>receive(loss,1/fps);
  assert.equal(step(0),'live');
  assert.equal(step(.8),'capture');
  assert.equal(step(.8),'repeat');
  const core=Array.from({length:fps},()=>step(1));
  assert.ok(core.every(packet=>packet==='repeat'||packet==='partial'));
  assert.ok(core.filter(packet=>packet==='partial').length>=4);
  const recovery=Array.from({length:fps},()=>step(0));
  assert.ok(recovery.includes('partial'));
  assert.ok(recovery.indexOf('live')>=Math.floor(.5*fps));
  assert.equal(recovery.at(-1),'live');
  assert.equal(step(1),'capture');
  assert.equal(receive(0,1/fps,true),'live');
 }
});

test('Disk crossings and horizon skims keep live reception and disk friction',()=>{
 const {interference,pose,receive,occasionalLoss}=simulation();
 const disk=interference([5,0,0],[5,.1,0],{});
 assert.ok(disk.density>0 && disk.friction>0);
 assert.equal(disk.glitch,0);
 let prior=pose(0,8,0).eye;
 for(let i=1;i<=720;i++){
  const eye=pose(2*Math.PI*i/720,8,0).eye;
  const effects=interference(eye,prior,{});
  assert.equal(effects.glitch,0);
  assert.equal(receive(occasionalLoss(effects.glitch),1/60),'live');
  prior=eye;
 }
});

test('Powered horizon skim turns outside the horizon and escapes on a smooth loop',()=>{
 const sim=simulation();
 let previous=sim.pose(0,8,0),near=Infinity,far=0;
 for(let i=1;i<=3600;i++){
  const cam=sim.pose(2*Math.PI*i/3600,8,0);
  const r=Math.hypot(...cam.eye);
  near=Math.min(near,r);
  far=Math.max(far,r);
  for(const axis of ['right','up','forward']){
   assert.ok(cam[axis].reduce((sum,x,j)=>sum+x*previous[axis][j],0)>.999);
  }
  previous=cam;
 }
 assert.ok(near>=1.055&&near<1.056&&far>17);
 assert.ok(Math.hypot(...previous.eye.map((x,j)=>x-sim.pose(0,8,0).eye[j]))<1e-8);
});

test('Transmission fails on one encounter in ten, independent of frame count',()=>{
 const {occasionalLoss}=simulation();
 let failures=0;
 for(let i=0;i<30;i++){
  const loss=occasionalLoss(.8);
  if(loss)failures++;
  for(let j=0;j<i;j++)assert.equal(occasionalLoss(.8),loss);
  assert.equal(occasionalLoss(0),0);
 }
 assert.equal(failures,3);
});

test('Auxiliary thrust builds at closest approach and cuts out after escape',()=>{
 const {pose}=simulation();
 const inbound=pose(1.4,8,0),turn=pose(1.65,8,0),escape=pose(1.84,8,0);
 assert.equal(inbound.boost,0);
 assert.ok(turn.boost>0 && turn.boost<escape.boost);
 assert.ok(escape.outbound && escape.boost>.95);
 assert.equal(pose(3,8,0).boost,0);
});

test('Blackout builds only during escape and clears beyond the horizon pass',()=>{
 const {pose}=simulation();
 const levels=[1.4,1.65,1.84,2,3].map(u=>pose(u,8,0).blackout);
 assert.deepEqual(levels.slice(0,2),[0,0]);
 assert.ok(levels[2]>0 && levels[2]<levels[3]);
 assert.equal(levels[3],1);
 assert.equal(levels[4],0);
});

test('Visor zoom keeps the horizon fixed, expands close clearance and sheds detail on escape',()=>{
 const {rangeScale}=simulation();
 const close=rangeScale(1.055),far=rangeScale(2.6);
 assert.ok(close.x(1.5)>close.end && close.x(2)>close.end);
 assert.ok(far.x(3)<far.end);
 assert.equal(close.weight(1),1);
 assert.equal(far.weight(1),0);
 assert.equal(far.weight(10),1);
 assert.equal(far.weight(20),1);
 assert.equal(far.weight(40),1);
 let prev=close;
 for(let n=1056;n<=5000;n++){
  const r=n/1000,next=rangeScale(r);
  assert.equal(next.x(1),close.boundary);
  assert.ok(next.x(r)>prev.x(r-.001) && next.x(r)<next.end);
  assert.ok(next.unit<prev.unit);
  let last=next.boundary;
  for(let i=1;i*next.unit/20<=next.end-next.boundary;i++){
   if(!next.weight(i))continue;
   const x=next.x(1+i/20);
   assert.ok(x-last>45,'crowded labels at '+r+' Rs');
   last=x;
  }
  prev=next;
 }
});

test('Kerr comparison band vanishes at zero spin and on axis, and narrows with latitude',()=>{
 const {ergoBand}=simulation();
 assert.equal(ergoBand(0,0),null);
 assert.equal(ergoBand(.8,-1),null);
 assert.deepEqual(ergoBand(1,0),[.5,1]);
 const [horizon,limit]=ergoBand(.8,0);
 assert.ok(Math.abs(horizon-.8)<1e-10);
 assert.equal(limit,1);
 const inclined=ergoBand(.8,.5);
 assert.deepEqual(inclined,ergoBand(-.8,-.5));
 assert.equal(inclined[0],horizon);
 assert.ok(inclined[1]>horizon && inclined[1]<limit);
});

test('Visor holds outside the entire warning zone and blinks green three times before clearing',()=>{
 const {warningOpacity,advanceClearTime,annunciator}=simulation();
 assert.equal(warningOpacity(3,false,0),0);
 assert.equal(warningOpacity(2.2,false,0),1);
 assert.equal(warningOpacity(1.1,true,5),1);
 assert.equal(advanceClearTime(2.64,true,3.4,.1),0);
 assert.equal(advanceClearTime(3,false,3.4,.1),0);
 assert.equal(annunciator(2.3,true,6).safe,true);
 for(const fps of [24,60,120]){
  let elapsed=0,lit=false,flashes=0;
  for(let i=0;i<5*fps;i++){
   const {safe,blink,pulse}=annunciator(3,true,12+elapsed,false,0,elapsed);
   assert.ok(safe);
   if(elapsed<3)assert.ok(!blink && warningOpacity(3,true,elapsed));
   if(blink&&pulse>.5&&!lit)flashes++;
   lit=blink&&pulse>.5;
   assert.equal(annunciator(3,true,12+elapsed,true,0,elapsed).blink,false);
   elapsed=advanceClearTime(3,true,elapsed,1/fps);
  }
  assert.equal(flashes,3);
  assert.equal(warningOpacity(3,true,elapsed),0);
 }
});

test('Visor starts with three distinct pulses, then clears on outbound flight',()=>{
 const {annunciator,warningOpacity}=simulation();
 assert.equal(warningOpacity(2.64,false,0),1);
 for(const start of [0,.5,1]){
  assert.equal(annunciator(2.4,false,start).pulse,1);
  assert.equal(annunciator(2.4,false,start+.4).pulse,0);
  assert.equal(annunciator(2.4,false,start,true).pulse,annunciator(2.4,false,start+.4,true).pulse);
 }
 assert.equal(annunciator(1.06,false,5).entry,false);
 assert.equal(annunciator(2,true,7).level,0);
});

test('Proper time dilation, radial stretching and the timelike limit hold along the powered rail',()=>{
 const {pose,flightFrame}=simulation();
 const near=flightFrame([1.055,0,0],[0,0,0],1);
 assert.ok(Math.abs(near.elapsed-1/Math.sqrt(1-1/1.055))<1e-10);
 const radial=flightFrame([2,0,0],[.1,0,0],1);
 const tangent=flightFrame([2,0,0],[0,.1,0],1);
 assert.ok(radial.elapsed>tangent.elapsed);
 for(let i=1;i<=720;i++){
  const eye=pose(i/100,8,0).eye,prev=pose((i-1)/100,8,0).eye;
  const {elapsed,velocity}=flightFrame(eye,eye.map((v,j)=>v-prev[j]),.05);
  const beta=Math.hypot(...velocity);
  assert.ok(beta<1 && elapsed>0);
  assert.ok(Math.abs(elapsed**2*(1-1/Math.hypot(...eye))*(1-beta*beta)-.05**2)<1e-10);
 }
});
