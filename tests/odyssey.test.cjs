const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../presets/relativistic-odyssey.js'),'utf8');
const simulation=()=>new Function('s',source.slice(0,source.indexOf(' const common='))+
  'return {pose,listen,audio,paths,routes,populate,stabilize,advance(dt){time+=dt},get travel(){return travel}}}')({});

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
