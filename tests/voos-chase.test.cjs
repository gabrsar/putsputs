// Run with node --test tests/voos-chase.test.cjs from the project root.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const engine=readFileSync('voos-3d.js','utf8');
const makeWorld=new Function(engine.slice(engine.indexOf('function makeWorld('),engine.indexOf('function create(canvas)'))+';return makeWorld')();
const run=new Function('p','a','s','window',readFileSync('presets/voos-chase.js','utf8'));

function flight(width,height,seed=547,observe){
 const p={width,height},mem={},state={};
 let frame,packet,t=0,T=0;
 const win={PutsVoos:{draw(p,a,s,scene){
  frame??=makeWorld(!observe?scene:ctx=>scene({...ctx,rigid(name,origin,axes,build){
   observe(axes,origin);
   ctx.rigid(name,origin,axes,build);
  }}));
  packet=frame({...a,mem,mk4Ready:!!state.mk4Ready});
 }}};
 function tick({variant=0,energy=.61,dt=1/16,reduced=false,onset}={}){
  t+=dt;T+=dt*(.75+.5*energy);
  run(p,{t,T,dt,seed,rhythm:{onset},bass:energy,mid:energy*.5,hi:energy*.37,energy,wide:.5,phase:.3,
   hit:energy&&t%.5<.125?.9:0,variant,reduced},state,win);
  return packet;
 }
 return {tick,mem,state};
}

test('Periapsis holds the flank pass, lets a pilot evade and retires old sector effects',()=>{
 const {tick,mem}=flight(390,844),beams=new Set(),pilots=new Set();
 let lastShot;
 for(let i=0;i<16*46;i++){
  const {params,skyEffect}=tick();
  assert.equal(skyEffect[0],3);
  assert.ok(params.every(Number.isFinite));
  const pass=mem.pass;
  if(pass){
   pilots.add(pass.pilot);
   if(mem.time-pass.begin>1.4&&pass.end-mem.time>1.55)assert.equal(mem.shot,lastShot);
  }
  lastShot=mem.shot;
  for(const pilot of mem.crew){
   if(pilot.beam)beams.add(pilot.beam);
   assert.ok(pilot.throttle>0&&pilot.throttle<=1);
  }
  assert.ok(mem.sectors.size<=114&&mem.fireballs.length<32&&mem.sparks.length<32);
 }
 assert.equal(pilots.size,2);
 assert.ok([...beams].some(b=>b.normal)&&[...beams].some(b=>!b.normal));
 const old=mem.crew;
 const islands=tick({variant:1,energy:0});
 assert.notEqual(mem.crew,old);
 assert.equal(mem.sectors,undefined);
 assert.ok(islands.air[0]>0&&islands.air.every(Number.isFinite));
 assert.equal(mem.fireballs.length+mem.sparks.length,0);
});

test('Quiet flight, paused clock and reduced motion preserve the route',()=>{
 const {tick,mem}=flight(960,540);
 for(let i=0;i<16*5;i++)tick({energy:0});
 assert.ok(mem.pass,'patrol continues without music');
 assert.ok(mem.crew.every(k=>!k.salvo));
 const before=mem.z;
 tick({dt:0,reduced:true});
 assert.equal(mem.z,before);
 for(let i=0;i<16*12;i++){
  const z=mem.z;
  tick({reduced:true});
  assert.ok(mem.z>z&&mem.z-z<2);
  assert.equal(mem.shot,0);
  assert.equal(mem.pass,undefined);
 }
 for(let model=2;model<=5;model++){
  const frame=tick({variant:model,energy:0});
  assert.equal(mem.shot,[0,3,2,4][model-2]);
  assert.ok(frame.params.every(Number.isFinite));
 }
});

test('Véspera follows the covered lane, clears the bridge and returns to orbit',()=>{
 // The UI hashes the text "1337" to this seed.
 const {tick,mem}=flight(1280,720,3881873095);
 let open,exit,lookBack=false,hit=false,maxBytes=0;
 const first=tick({variant:6}),old=first.chunks[5];
 assert.equal(first.skyEffect[0],4);
 assert.equal(first.skyEffect[1],0);
 const second=tick({variant:6});
 assert.ok(second.chunks.includes(old)&&old.shift<0);
 for(let i=0;i<680;i++){
  const {params,skyEffect,chunks,mesh}=tick({variant:6,dt:.08});
  const z=mem.z;
  assert.ok(params.every(Number.isFinite));
  assert.ok(chunks.length<=32);
  maxBytes=Math.max(maxBytes,chunks.reduce((n,x)=>n+x.mesh.byteLength,mesh.byteLength));
  if(z>=896&&open==null)open=z;
  if(z>=1728&&exit==null)exit=z;
  if(z>=896&&z<=1728)assert.ok(params[5]>.48,'forward tracking inside the gallery');
  if(z>2040&&params[5]<-.7)lookBack=true;
  if(z>1840&&z<1950)hit||=mem.outage===0&&mem.attack===0;
  assert.equal(skyEffect[1],z);
 }
 assert.ok(4*(exit-open)>2000&&hit&&lookBack);
 assert.ok(maxBytes<16*1024*1024);
 // Leaving Véspera must not carry a damaged battery into another environment.
 const oldCrew=mem.crew;
 assert.equal(tick({variant:0}).chunks.length,0);
 assert.notEqual(oldCrew,mem.crew);
 assert.equal(mem.outage,undefined);
 assert.equal(tick({variant:6}).skyEffect[1],0);
 assert.equal(tick({variant:1}).skyEffect[0],0);
});

test('Véspera geometry is seeded, independent of audio, and stable during a pause',()=>{
 const quiet=flight(390,844),loud=flight(390,844),other=flight(390,844,959);
 const frame=(scene,energy)=>scene.tick({variant:6,energy});
 const a=frame(quiet,0),b=frame(loud,1),c=frame(other,0);
 assert.deepEqual(a.chunks[13].mesh,b.chunks[13].mesh);
 assert.notDeepEqual(a.chunks[13].mesh,c.chunks[13].mesh);
 for(let i=0;i<70;i++)frame(quiet,0);
 const z=quiet.mem.z;
 const paused=quiet.tick({variant:6,dt:0,reduced:true,energy:0});
 assert.equal(paused.skyEffect[1],z);
 quiet.tick({variant:6,reduced:true,energy:0});
 assert.ok(quiet.mem.z>z&&quiet.mem.z-z<1.2);
 assert.equal(quiet.mem.attack,undefined);
 assert.ok(quiet.mem.crew.every(k=>!k.salvo));
});

test('Periapsis banks into pursuit without barrel rolls or whipping around on a target change',()=>{
 const unit=a=>a.map(x=>x/Math.hypot(...a));
 const turn=(a,b)=>Math.acos(Math.max(-1,Math.min(1,a.reduce((s,x,i)=>s+x*b[i],0))));
 for(const variant of [0,1,6]){
  // Observe rendered hulls, including bank about the nose. Forward vectors
  // alone cannot detect the old full rolls triggered on musical accents.
  let axes=[],previous,banked=false,crossed=false;
  const {tick,mem}=flight(960,540,3881873095,basis=>axes.push(basis.map(unit)));
  for(let i=0;i<400;i++){
   const dt=i%3===0?.025:.0625;
   axes=[];
   tick({variant,dt,energy:.88});
   assert.equal(axes.length,5);
   for(const [j,[right,up,nose]] of axes.entries()){
    assert.ok(up[1]>0&&nose[2]>0,'keep the horizon upright and fly forward');
    assert.ok(Math.abs(right[1])<.50,'bank stays below 30 degrees');
    if(previous)assert.ok(turn(previous[j][2],nose)<=dt+.00001,'combined pitch and yaw rate');
    banked||=Math.abs(right[1])>.09;
   }
   previous=axes;
   crossed||=!!mem.pass;
  }
  assert.ok(banked&&crossed,'keep the turn and the flank pass');
  assert.ok(mem.crew.filter(k=>k.salvo>0).length>=3,'pilots still trade fire');
  assert.ok(mem.crew.some(k=>k.dodge>0),'incoming fire still leads to evasion');
  axes=[];
  tick({variant,dt:0,energy:0});
  for(let j=0;j<axes.length;j++)assert.ok(turn(axes[j][1],previous[j][1])<1e-6,'pause freezes the bank');
 }
});

test('Belt pursuit, rescue flyby and interceptor leave bounded, persistent effects',()=>{
 const {tick,mem}=flight(1280,720);
 let chased=false,evaded=false,hot=false,launch=false,wreck=false;
 for(let i=0;i<16*29;i++){
  const {mesh}=tick({energy:.78});
  const [hero,hunter]=mem.crew;
  if(i%32===0)assert.ok(mesh.every(Number.isFinite));
  chased||=hunter.lock===0&&hunter.salvo>0;
  evaded||=hero.dodge>0&&hero.breakSide!=null;
  hot||=hero.hot.some(at=>at>0);
  launch||=mem.intercept===0&&mem.kill==null;
  wreck||=mem.kill===0&&mem.wreck?.at<=mem.time;
  assert.ok((hero.marks?.length||0)<=7);
  assert.equal(mem.shot,0);
 }
 assert.ok(chased&&evaded&&hot);
 assert.ok(launch&&wreck);
 const pos=mem.z;
 tick({dt:0,energy:.78});
 assert.equal(mem.z,pos);
 for(const opt of [{energy:0},{reduced:true}]){
  const quiet=flight(960,540);
  for(let i=0;i<16*28;i++)quiet.tick(opt);
  assert.equal(quiet.mem.kill,undefined);
 }
});


test('Mk4 swaps in without a duplicate hull or a camera cut and uses the GLB nose',()=>{
 const {tick,state}=flight(1280,720);
 const fallback=tick({energy:0});
 const pose=fallback.params.slice(0,13);
 state.mk4Ready=true;
 const ready=tick({energy:0,dt:0});
 assert.ok(ready.mesh.length<fallback.mesh.length);
 assert.deepEqual(ready.params.slice(0,13),pose);
 const {origin,axes}=ready.mk4;
 const lamps=ready.lamps;
 // The leader is first, before the four escorts, outside the launch zone.
 for(let i=0;i<3;i++){
  assert.ok(Math.abs(lamps[i]-origin[i]-axes[2][i]*5.84+axes[1][i]*.056)<1e-4);
 }
 for(const variant of [0,1,6]){
  const frame=tick({variant});
  assert.ok(frame.mk4.axes.flat().every(Number.isFinite));
  assert.ok(frame.mk4.hot.length===4);
 }
});


test('Belt camera eases through aim changes and passing traffic without a whip pan',()=>{
 for(const variant of [0,4]){
  const {tick,state,mem}=flight(1280,720);
  state.mk4Ready=true;
  let prev;
  for(let i=0;i<26*20;i++){
   const frame=tick({variant,dt:.05,energy:.69});
   const dir=frame.params.slice(3,6);
   if(prev){
    const delta=Math.hypot(...dir.map((v,k)=>v-prev[k]));
    assert.ok(delta<.05*(variant===0?.85:.62),'angular speed at '+mem.time);
   }
   prev=dir;
   assert.ok(frame.flares.length<8*1800);
  }
  const frozen=tick({variant,dt:0,energy:.69});
  const again=tick({variant,dt:0,energy:.69});
  assert.deepEqual(again.params,frozen.params);
  assert.deepEqual(again.flares,frozen.flares);
 }
});


test('Pyro cruises through platforms at the same speed across silence and attacks',()=>{
 const quiet=flight(1280,720),music=flight(1280,720);
 let fired=false,dodged=false;
 for(let i=0;i<480;i++){
  const dt=[.016,.05,.08,.033][i%4],energy=i%110<30?0:.95;
  const previous=music.mem.z||0;
  quiet.tick({dt,energy:0});
  music.tick({dt,energy});
  assert.equal(music.mem.z,quiet.mem.z);
  assert.ok(Math.abs(music.mem.z-previous-59*dt)<1e-8);
  assert.equal(music.mem.pass?.pilot,quiet.mem.pass?.pilot);
  fired||=music.mem.crew[1].salvo>0;
  dodged||=music.mem.crew[0].dodge>0;
 }
 assert.ok(fired&&dodged);
 assert.ok(quiet.mem.crew.every(p=>p.salvo===0));
});

test('Strong accents open firing lanes, bursts finish and sustained sound cannot retrigger',()=>{
 const {tick,mem}=flight(1280,720);
 const step=onset=>tick({variant:1,dt:.05,energy:.8,onset});
 for(let i=0;i<40;i++)step(i%5===0?.13:0);
 assert.ok(!mem.volleyCount);
 step(.91);
 assert.equal(mem.volleyCount,1);
 for(let i=0;i<50;i++)step(.91);
 assert.equal(mem.volleyCount,1);
 const pilots=new Set(),lengths=new Set();
 let last=1;
 for(let i=0;i<480;i++){
  const pulse=i%10===0?(i%30===0?.88:.48):i%5===0?.14:0;
  step(pulse);
  const active=mem.crew.slice(1).filter(k=>k.start!=null);
  assert.ok(active.length<=2);
  if(mem.volleyCount!==last){
   assert.ok(pulse>.17);
   const k=mem.crew[mem.lastShooter];
   assert.equal(k.target,0);
   pilots.add(mem.lastShooter);
   if(k.mode===1)lengths.add(k.rounds);
   last=mem.volleyCount;
  }
 }
 assert.ok(last>6&&last<35);
 assert.equal(pilots.size,4);
 assert.ok(lengths.size>1);
 assert.ok(mem.crew.some(k=>k.round>=4));
});

test('Only the overtaking pursuer crosses the nose and draws return fire, with room for both wings',()=>{
 const positions=[],{tick,mem}=flight(1280,720,547,(_,origin)=>positions.push(origin));
 const replies=new Set();
 let behind=0;
 for(let i=0;i<16*36;i++){
  positions.length=0;
  const {rocks}=tick(),[hero]=positions;
  const ahead=positions.slice(1).filter(p=>p[2]>hero[2]);
  if(!ahead.length)behind++;
  assert.ok(ahead.length<=1);
  for(let j=1;j<5;j++){
   if(j!==mem.pass?.pilot||mem.crew[j].start!=null)assert.ok(positions[j][2]<hero[2]);
  }
  const pilot=mem.crew[0];
  if(pilot.start!=null){
   assert.equal(pilot.target,mem.pass.pilot);
   assert.ok(positions[pilot.target][2]>hero[2]);
   replies.add(pilot.target);
  }
  // The rock vertex shader displaces the sphere by up to 26.5%.
  for(const batch of rocks)for(let k=0;k<batch.length;k+=8){
   const d=Math.hypot(hero[0]-batch[k],hero[1]-batch[k+1],hero[2]-batch[k+2]);
   assert.ok(d>6+1.265*batch[k+3], 'clear the entire Mk4 at '+mem.time);
  }
 }
 assert.ok(behind>16*24);
 assert.equal(replies.size,2);
});

test('A 20 cm shield follows faces, edges and gaps even across a long frame',()=>{
 let trace;
 const build=makeWorld(ctx=>{
  trace=ctx.hullTrace;
  ctx.camera([0,0,-1],[0,0,0]);
  ctx.sky('#000','#000','#000',[0,1,0],'#fff',100);
 });
 const vertices=new Float32Array([-1,-1,0,0,0,0,0,0,1,-1,0,0,0,0,0,0,0,1,0,0,0,0,0,0]);
 build({modelHull:{vertices,indices:[0,1,2]}});
 const cast=(x,y)=>trace(null,[x,y,-25],[x,y,25],.2/4);
 assert.ok(Math.abs(cast(0,0).p[2]+.05)<1e-6);
 assert.ok(cast(0,-1.049));
 assert.equal(cast(0,-1.051),null);
 assert.equal(cast(.9,.9),null);
});

test('Pyro follows thrust, breaks sight behind cover and misses cross the target plane',()=>{
 const {mem,tick}=flight(1280,720);
 let previous,blocked=0,passed=0,contacts=0;
 for(let i=0;i<16*16;i++){
  const {rocks}=tick(),pilot=mem.crew[0],{center,axes}=pilot.pose;
  if(previous){
   const delta=center.map((v,k)=>v-previous[k]);
   const forward=delta.reduce((n,v,k)=>n+v*axes[2][k],0);
   assert.ok(forward/Math.hypot(...delta)>.9999);
  }
  previous=center;
  if(pilot.contact?.at===mem.time){
   assert.ok(pilot.contact.point.every(Number.isFinite));
   contacts++;
  }
  for(const f of mem.fireballs)if(!f.missile&&mem.time>f.start+f.life+.1){
   assert.ok(f.previous[2]>f.aim[2]);
   passed++;
  }
  for(const batch of rocks)for(let k=0;k<batch.length;k+=8){
   const z=batch[k+2];
   if(z>=0||z< -40)continue;
   for(const enemy of mem.crew.slice(1)){
    const d=enemy.pose.center.map((v,i)=>v-center[i]),u=z/d[2];
    if(u<=0||u>=1)continue;
    const r=Math.hypot(center[0]+u*d[0]-batch[k],center[1]+u*d[1]-batch[k+1]);
    if(r<batch[k+3]*.85)blocked++;
   }
  }
 }
 assert.ok(blocked&&passed&&contacts,JSON.stringify({blocked,passed,contacts}));
});
