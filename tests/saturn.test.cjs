const test=require('node:test');
const assert=require('node:assert/strict');
const src=require('node:fs').readFileSync(require.resolve('../presets/shader-saturn.js'),'utf8');
const {pose,moonAt,satellites,approach,shot,pilot,pathAt,gate,local,orbitRate,polar,R,turn,catalog,unit,dot,cross,add,brightStars,composition,starTau,mission,reel,ringCraftScale,encounter,eventAt,pairAt,altitudeAt,cruiseTarget,createDrive,course,salvo,wonders}=
 new Function('s',src.split(' const canvas=document')[0]+
 'return {pose,moonAt,satellites,approach,shot,pilot,pathAt,gate,local,orbitRate,polar,R,turn,catalog,unit,dot,cross,add,brightStars,composition,starTau,mission,reel,ringCraftScale,encounter,eventAt,pairAt,altitudeAt,cruiseTarget,createDrive,course,salvo,wonders}}')({});

test('Saturn retains the JPL state at the epoch and differential orbital speed',()=>{
 satellites.forEach((body,i)=>{
  assert.ok(Math.hypot(...add(moonAt(i,0),body.position,-1))<1e-6,body.name);
  const delta=add(moonAt(i,.5),moonAt(i,-.5),-1);
  assert.ok(Math.hypot(...add(delta,body.velocity,-1))<1e-5,body.name);
 });
 assert.ok(orbitRate(92000)>orbitRate(136000));
 assert.ok(brightStars.length>=70);
 for(const star of brightStars)assert.ok(Math.abs(Math.hypot(...star.slice(0,3))-1)<1e-6);
});

test('A full hour of flight remains outside Saturn and visits all nine moons',()=>{
 const seen=new Set();
 for(let t=0;t<=3600;t+=.125){
  const cam=pose(t,0,1337);
  seen.add(cam.kind);
  assert.ok(Math.hypot(cam.eye[1]*R/polar,cam.eye[2])>1);
  assert.ok(Math.abs(Math.hypot(...cam.dir)-1)<1e-6);
  assert.ok(cam.lens>.01&&cam.lens<1);
  assert.ok(cam.f>=0&&cam.f<1);
  if(cam.info){
   assert.ok(cam.info.pos.every(Number.isFinite));
   assert.ok(Math.hypot(...add(cam.info.pos,cam.info.rock,-1))>4.12);
  }
 }
 for(const m of satellites)assert.ok(seen.has(m.name.toLowerCase()),m.name);
 for(const k of ['earth','crossing','dive','aurora','squall','eclipse'])assert.ok(seen.has(k),k);
 assert.notEqual(shot(3601,0,1337).kind,shot(1,0,1337).kind);
});

test('The Earth observation occurs inside the umbra with Earth outside the limb',()=>{
 const t=2388.75,c=pose(t,0,1337);
 assert.equal(c.kind,'earth');
 const earth=unit(turn(add(catalog[3].position,catalog[3].velocity,t),-c.angle));
 assert.ok(dot(c.dir,earth)>.999999);
 const scale=([x,y,z])=>[x,y*R/polar,z];
 const clearance=d=>Math.hypot(...cross(scale(c.eye),unit(scale(d))));
 assert.ok(clearance(c.sun)<1);
 assert.ok(clearance(earth)>1);
});

test('Relative motion discriminates approach, impact, flyby and departure',()=>{
 assert.equal(approach([5,0,0],[0,0,0],3).risk,0);
 assert.equal(approach([5,0,0],[1,0,0],3).risk,0);
 assert.equal(approach([5,0,0],[-1,0,0],3).contact,2);
 assert.equal(approach([5,0,0],[-1,0,0],3).risk,2);
 assert.equal(approach([5,3.5,0],[-1,0,0],3).risk,1);
 assert.equal(approach([5,9,0],[-1,0,0],3).risk,0);
 const motion=Array.from({length:480},(_,i)=>pose(i/10,0,1337,0,1).info);
 assert.ok(motion.some(m=>m.contact<4&&m.planned>0));
 assert.ok(motion.some(m=>m.risk===0));
});

const scanner=new Function('s',src.split(' const canvas=document')[0]+
 src.slice(src.indexOf(' function scanner('),src.indexOf(' const radar='))+'return scanner}')({});

test('Silence, sustained bass and a synthetic tempo alone cannot drive repeated scans',()=>{
 const radar=scanner(),origin=[0,8,0],events=[];
 for(let i=0;i<900;i++){
  const value=i<300?0:.52;
  const result=radar.tick(1/60,{beatPulse:i%20===0?1:0,onset:.8},
    {previous:[value,0,0],attack:[value,0,0]},origin);
  if(result!==undefined)events.push(i);
 }
 assert.deepEqual(events,[300]);
 assert.deepEqual([3,7,11].map(i=>radar.waves[i]),[0,0,0]);
});

test('Rapid beats produce spaced fronts, with deep scans reserved for outliers',()=>{
 const radar=scanner(),origin=[2,8,4],events=[];
 for(let i=0;i<2400;i++){
  const beat=i%15===0;
  const bass=beat?([300,600,1800].includes(i)?1:.32):0;
  const tier=radar.tick(1/60,{beatPulse:beat?1:0},{previous:[bass,bass,0],attack:[bass,0,0]},origin);
  if(tier!==undefined)events.push({i,tier});
 }
 assert.ok(events.length>12&&events.length<32);
 assert.ok(events.every(({i,tier},j)=>!j||i-events[j-1].i>=(tier===2?29:79)));
 assert.deepEqual(events.filter(e=>e.tier===2).map(e=>e.i),[300,1800]);
 radar.tick(.016,null,{previous:[0,0,0],attack:[0,0,0]},null);
 assert.deepEqual([3,7,11].map(i=>radar.waves[i]),[0,0,0]);
});

test('The ring approach resolves six decades before settling into the flight path',()=>{
 assert.equal(pose(110,2,1337).kind,'aurora');
 assert.equal(pose(1950,0,1337).kind,'aurora');
 const heights=Array.from({length:5701},(_,i)=>altitudeAt(i*.1));
 assert.ok(heights[0]>1e8&&heights[4200]>380&&heights[5100]>26&&heights.at(-1)===0);
 assert.ok(Math.abs(pose(570,0,1337).eyeM[1])<6);
 assert.ok(heights.every((v,i)=>!i||v<heights[i-1]));
});

test('The expedition follows the ship at cruising speed through extended ring passes',()=>{
 let seconds=0;
 for(let t=0;t<3600;t++){
  const c=pose(t,0,1337);
  if(t>=570&&t<1530)assert.ok(c.ring&&Math.abs(c.eyeM[1])<6);
  if(!c.ring||Math.abs(c.eyeM[1])>=6)continue;
  seconds++;
  const centre=Math.round(c.info.distance/384)*384;
  assert.ok(Math.abs(c.info.distance-centre)+180<512);
  const heading=unit(add(c.shipM,c.eyeM,-1));
  assert.ok(dot(c.dir,heading)>1/Math.hypot(1,c.lens),'ship leaves frame at '+t);
 }
 assert.ok(seconds>2100);
 assert.ok(pose(1460,0,1337).info.distance-pose(570,0,1337).info.distance>7900);
 for(const t of [25,81,145,207,354])assert.ok(pose(t,1,1337).ring);
 assert.equal(pose(1800,0,1337).kind,'dive');
});

test('Both paths clear the gate boulders and the camera has independent curvature',()=>{
 for(let key=0;key<6.28;key+=.34){
  for(let step=-1200;step<=1200;step++){
   const x=step*.5,rock=local(...gate(Math.round(x/36),key));
   for(const camera of [false,true]){
    const point=local(x,...pathAt(x,key,camera));
    const gap=Math.hypot(...add(point,rock,-1));
    assert.ok(gap>(camera?3.5:5.5),'gate clearance '+gap);
   }
  }
 }
 for(const trip of [0,1,3]){
  const offsets=[];
  for(let time=14;time<32;time+=.1){
   const cam=pose(time+(trip?0:550),0,1337,0,trip);
   offsets.push(Math.hypot(...add(cam.eyeM,cam.shipM,-1)));
   assert.ok(cam.info.frame.every(Number.isFinite));
   assert.ok(Math.abs(cam.shipM[1])<6.5&&Math.abs(cam.eyeM[1])<6);
  }
  assert.ok(Math.max(...offsets)-Math.min(...offsets)>.1);
 }
});

test('Cassini sweeps from distant orbits through the ring plane, revisits the pole and closes on the occultation',()=>{
 let t=0;
 const path=reel.map(([,len])=>{
  const c=pose(t+len/2,0,1337,0,2);
  t+=len;
  return c;
 });
 assert.equal(pose(t+.1,0,1337,0,2).kind,'grand');
 assert.equal(new Set(path.map(c=>c.study).filter(Boolean)).size,19);
 const edge=path.find(c=>c.kind==='edge');
 assert.ok(Math.abs(edge.eye[1])<1e-6&&edge.eye[2]>2.4);
 const kinds=new Set(path.map(c=>c.kind));
 assert.equal(path[0].kind,'grand');
 assert.equal(path.at(-1).kind,'farewell');
 for(const kind of ['edge','dive','titan','plume','hyperion','pandora','aurora','polar','earth','finale','streamers','janus','encke','seismic','equinox'])assert.ok(kinds.has(kind),kind);
 assert.ok(path.every(c=>Math.hypot(c.eye[1]*R/polar,c.eye[2])>1));
 const inner=path.find(c=>c.kind==='finale');
 assert.ok(inner.eye[2]>1&&inner.eye[2]*R<66900);
 for(let i=1;i<=19;i++){
  for(const t of [0,22,59.9,60,3599.9]){
   const c=pose(t,0,1337,0,2,i);
   assert.equal(c.study,i);
   assert.ok(composition(c).every(Number.isFinite));
   assert.ok(c.f>=0&&c.f<1);
  }
 }
 assert.equal(pose(10,0,1337,0,4).kind,'rider');
});
test('Telephoto framing reveals Daphnis only after the waves, and photometry remains finite',()=>{
 const frame=t=>composition(pose(t,0,1337,0,2,1));
 const [start,,half]=frame(0),[end,,h2]=frame(43);
 assert.ok(start>half*16/9+6&&Math.abs(end)<h2);
 const flux=Array.from({length:161},(_,k)=>Math.exp(-starTau((k/160-.5)*114.36)/.326));
 assert.ok(Math.min(...flux)>0&&Math.max(...flux)<1&&Math.max(...flux)-Math.min(...flux)>.4);
});
test('Racing rolls preserve an orthonormal frame and clearance at 24, 30 and 60 Hz',()=>{
 for(const fps of [24,30,60]){
  let upsideDown=0;
  for(let i=0;i<48*fps;i++){
   const c=pose(i/fps,0,1337,0,1),m=c.info;
   const u=m.frame.slice(0,3),v=m.frame.slice(3,6),z=m.frame.slice(6);
   assert.ok(Math.abs(dot(u,v))+Math.abs(dot(u,z))+Math.abs(dot(v,z))<1e-6);
   if(v[1]<-.6)upsideDown++;
   const rock=local(...gate(m.gate,m.key));
   for(const [direction,offset] of [[u,1.74],[u,-1.74],[z,2.19],[z,-1.63]]){
    const p=add(m.pos,direction,offset*ringCraftScale);
    assert.ok(Math.hypot(...add(p,rock,-1))>2.6);
   }
  }
  assert.ok(upsideDown>fps);
 }
});
test('All four PDS shapes retain their measured spans and valid triangle indices',()=>{
 const data=require('node:fs').readFileSync(require.resolve('../assets/saturn/iss-shapes.bin'));
 assert.equal(data.toString('ascii',0,4),'ISS1');
 let ptr=4;
 for(const maxWidth of [11.2,112.4,142.7,341.3]){
  const n=data.readUInt32LE(ptr),count=data.readUInt32LE(ptr+4),scale=data.readFloatLE(ptr+8);
  ptr+=12;
  assert.ok(n>13000&&count%3===0);
  const widths=[0,1,2].map(axis=>{
   const v=Array.from({length:n},(_,i)=>data.readInt16LE(ptr+6*i+axis*2));
   return (Math.max(...v)-Math.min(...v))*scale;
  });
  assert.ok(Math.abs(Math.max(...widths)-maxWidth)<.45);
  ptr+=6*n;
  for(let i=0;i<count;i++)assert.ok(data.readUInt16LE(ptr+2*i)<n);
  ptr=(ptr+count*2+3)&~3;
 }
 assert.equal(ptr,data.length);
});

test('Moving ice makes contact, conserves momentum and clears both flight paths',()=>{
 for(const key of [0,1.47,3.1,5.8,13.3]){
  for(let k=-4;k<17;k++){
   const p=encounter(k,key),{radii:r,before,after}=p;
   const mass=r.map(x=>x**3);
   const momentum=v=>v[0]*mass[0]+v[1]*mass[1];
   assert.ok(Math.abs(momentum(before)-momentum(after))<1e-8);
   assert.ok(Math.abs((after[1]-after[0])/(before[0]-before[1])-.58)<1e-7);
   for(const delta of [-.5,0,.5]){
    const x=p.at-10+delta;
    const gap=Math.hypot(...add(pairAt(p,x,1),pairAt(p,x,0),-1))-r[0]-r[1];
    assert.ok(delta?gap>0:Math.abs(gap)<1e-9);
   }
  }
 }
 for(const trip of [0,1,3]){
  for(let t=0;t<(trip?144:3600);t+=.25){
   const c=pose(t,0,1337,0,trip);
   if(!c.info||Math.abs(c.eyeM[1])>12)continue;
   const {distance,key}=c.info,p=encounter(eventAt(distance),key);
   for(let i=0;i<2;i++){
    const b=pairAt(p,distance,i);
    assert.ok(Math.hypot(...add(c.shipM,b,-1))>p.radii[i]+1.5);
    assert.ok(Math.hypot(...add(c.eyeM,b,-1))>p.radii[i]+.72);
   }
  }
 }
});

test('Polar skim crosses the equator inside the D ring, then opens onto aurora and storm',()=>{
 let prior=pose(0,5,1337),crossed=false;
 for(let t=.5;t<200;t+=.5){
  const c=pose(t,5,1337);
  assert.equal(c.kind,'dive');
  assert.ok(Math.hypot(c.eye[1]*R/polar,c.eye[2])>1.045);
  assert.ok(dot(c.dir,prior.dir)>.98);
  if(c.eye[1]*prior.eye[1]<0){
   assert.ok(c.eye[2]*R<66900);
   crossed=true;
  }
  prior=c;
 }
 assert.ok(crossed);
 assert.equal(pose(16,6,1337).kind,'aurora');
 assert.equal(pose(24,7,1337).kind,'squall');
});

test('The second long visit crosses the trailing shadow edge at orbital speed',()=>{
 const light=t=>{
  const c=pose(t,0,1337);
  assert.equal(c.kind,'drift');
  const dir=unit([c.sun[0],c.sun[1]*R/polar,c.sun[2]]);
  assert.ok(dot(dir,c.eye)<0);
  return Math.hypot(...cross(c.eye,dir));
 };
 assert.ok(light(2401)<.999&&light(2510)>1.001);
});

test('Ring throttle integrates position continuously across live edits and frame rates',()=>{
 const end=[];
 for(const fps of [24,30,60]){
  const drive=createDrive();
  let prev,frame;
  for(let i=0;i<=fps*48;i++){
   const t=i/fps,goal=t<9?2:t<26?22:11;
   frame=drive.update(shot(t,1,1337),goal);
   if(prev){
    const dx=frame.distance-prev.distance;
    assert.ok(dx>0&&dx<=22.001/fps);
    assert.ok(Math.abs(frame.rate-prev.rate)<20/fps);
    if(t>1)assert.ok(Math.abs(drive.sample(1/fps).distance-prev.distance)<1e-6);
   }
   prev=frame;
  }
  const x=frame.distance;
  assert.equal(drive.update(shot(48,1,1337),1).distance,x);
  end.push(x);
 }
 assert.ok(Math.max(...end)-Math.min(...end)<.3);
 assert.equal(cruiseTarget({ringDrive:0,ringSpeed:12},0,.5),12);
 const low=cruiseTarget({ringDrive:1,ringSpeed:12},0,.4);
 assert.ok(low>12&&low<17);
 assert.ok(cruiseTarget({ringDrive:1,ringSpeed:12},0,.8)>low+4);
 assert.equal(cruiseTarget({ringDrive:1,ringSpeed:24},0,1),26);
 assert.ok(Math.abs(cruiseTarget({},3,1)-2.43)<1e-6);
});

test('Drifting avoids barrel rolls, but a committed high-speed roll finishes on throttle release',()=>{
 for(const goal of [2,16]){
  const drive=createDrive();
  let inverted=0,bank=0;
  for(let i=0;i<60*52;i++){
   const t=i/60,cmd=goal===16&&t>=3.4?1:goal;
   const state=drive.update(shot(t,1,1337),cmd);
   const m=pose(t,1,1337,0,0,0,state).info;
   if(m.frame[4]<-.6)inverted++;
   bank=Math.max(bank,Math.abs(m.roll));
   if(goal===16&&state.distance>=24&&state.distance<59)assert.ok(state.rate>7);
  }
  if(goal===2)assert.ok(inverted===0&&bank<.25);
  else assert.ok(inverted>10&&bank>6.2);
 }
});

test('Successive corridor windows preserve the same two paths far beyond the old 2 km limit',()=>{
 const key=3.452;
 for(const centre of [0,2688,10368,30720]){
  const a=course(key,centre),b=course(key,centre+384);
  assert.deepEqual(a.slice(4*384),b.slice(0,4*(1024-384)));
 }
});

test('Amaze descends into the ice, visits the wakes and moons, and loops without invalid poses',()=>{
 let t=0;
 const tour=new Set();
 for(const [,len] of wonders){
  for(let s=0;s<len;s+=.5){
   const c=pose(t+s,0,1337,0,5);
   tour.add(c.kind);
   assert.ok([...c.eye,...c.dir,c.lens,c.bank,c.f,...composition(c)].every(Number.isFinite),c.kind);
   assert.ok(c.f>=0&&c.f<1);
  }
  t+=len;
 }
 for(const name of ['skim','keeler','plume','aurora','titan','pandora','eclipse','edge'])assert.ok(tour.has(name));
 assert.equal(pose(t,0,1337,0,5).kind,'arrival');
 assert.equal(pose(55,0,1337,0,5).blend,1);
});
test('Only chase adds a second ship and volleys, with misses, ice stops and shield impacts',()=>{
 const impacts=new Set();
 let misses=0;
 for(let t=0;t<55;t+=.05){
  const c=pose(t,0,1337,0,1),info=c.info;
  const gap=Math.hypot(...add(info.other.pos,info.pos,-1));
  assert.ok(gap>10&&gap<26,gap);
  const shots=salvo(info);
  assert.ok(shots.length<=4);
  for(const q of shots){
   assert.ok([...q.tip,...q.tail,...q.centre,q.flash].every(Number.isFinite));
   if(!q.contact&&q.live)misses++;
   if(q.flash>=0)impacts.add(q.contact);
  }
 }
 assert.ok(misses>0);
 assert.deepEqual(impacts,new Set([1,2]));
 for(const t of [0,49,93,179,470])assert.equal(pose(t,0,1337,0,3).info.other,undefined);
});
