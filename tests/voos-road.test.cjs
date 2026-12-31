// Run with node --test tests/voos-road.test.cjs from the project root.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const engine=readFileSync('voos-3d.js','utf8');
const preset=readFileSync('presets/voos-road.js','utf8');
// Sample the real route and suspension without generating the scenery or WebGL mesh.
const world=engine.slice(engine.indexOf('function makeWorld('),engine.indexOf('function create(canvas)'));
const scene=preset.split('draw(p,a,s,')[1].split('const asphaltRGB=')[0];
const withAudio=new Function('a',world.replace('scene({','return scene({')+
 ';return makeWorld('+scene+'return {humps,roadLift,pull,flash,ride,suspension,encounters,lane,extra,tunnel,brake,signal,S,nitro,speed,smoke,skid,slowing,holds,exits,exitLane,offsetAt,divider,slipWidth,rightEdge,humpAt,diversion,onBranch,throughLane,elevation,departing,pools,sheltered,wheelContact,slide,plannedLane,tunnelStart,tunnelLength};})');
const simulate=withAudio({});
function at(station,mem={},reduced=false){
 return simulate({t:10,T:(station-33)/(reduced?18:39),dt:0,variant:0,energy:1,bass:1,mid:1,hi:1,hit:1,mem,reduced});
}

test('Humps are fixed, rounded and sampled by both axles without launching',()=>{
 const centers=new Set();
 for(let z=33;z<15000;z+=120)for(const c of at(z).humps)centers.add(c);
 assert.equal(centers.size,3);
 for(const c of centers)assert.ok(at(c).tunnel(c+48));
 for(const c of centers){
  const {roadLift,suspension}=at(c);
  assert.ok(Math.abs(roadLift(c)-.14)<1e-8);
  assert.equal(roadLift(c-3),0);
  assert.equal(roadLift(c+3),0);
  assert.ok(at(c-28).brake>.9);
  assert.ok(suspension(c-1).pitch>0&&suspension(c+1).pitch<0);
  for(let d=-6;d<6;d+=.1){
   const {lift,pitch}=suspension(c+d);
   assert.ok(lift>=0&&lift<=.14&&Math.abs(pitch)<.06);
  }
  assert.ok(Math.abs(at(c,{},true).ride.lift-at(c).ride.lift)<1e-8);
 }
});

test('Overdrive signals before passing and clears works and tapers',()=>{
 for(let variant=0;variant<6;variant++){
  const mem={},sides=new Set();
  let braking=false,wide=false,inside=false;
  for(let z=33;z<4700;z+=2){
   const f=simulate({t:z/33,T:(z-33)/33,dt:0,variant,energy:0,bass:0,mid:0,hi:0,hit:0,mem,reduced:false});
   wide||=f.extra(z)>3.7;
   inside||=f.tunnel(z);
   assert.ok(Math.abs(f.extra(z+1)-f.extra(z))<.07);
   assert.ok(Math.abs(f.throughLane(z+1)-f.throughLane(z))<.11);
   assert.ok(Math.abs(f.lane(z+1)-f.lane(z))<(f.diversion ? .31 : .11));
   for(const e of f.encounters){
    const gap=e.at-z;
    if(gap>87&&gap<100&&!f.diversion){
     if(f.holds.some(h=>h.to===e.at)){
      assert.equal(f.signal,0);
      assert.equal(f.lane(z),3.86*e.side);
     }else assert.equal(f.signal,e.side);
    }
    if(Math.abs(gap)<16&&!f.onBranch){
     assert.ok(f.lane(z)*e.side>3.7);
     sides.add(e.side);
    }
    if(e.works&&gap>35&&gap<60&&!f.onBranch){
     assert.ok(f.brake>.95);
     braking=true;
    }
   }

  }
  assert.ok(wide&&inside&&braking&&sides.size===2,JSON.stringify({variant,wide,inside,braking,sides:[...sides]}));
 }
});

test('Sustained music releases spaced boosts and braking keeps progress positive',()=>{
 for(const reduced of [false,true]){
  const mem={};let last=0,boosts=0,active=false,previous=0;
  for(let i=1;i<=1200;i++){
   const t=i/20,energy=i<100?0:.8;
   const f=simulate({t,T:t*(.75+.5*energy),dt:.05,variant:0,energy,bass:energy,mid:energy,hi:0,hit:i%20===0?energy:0,mem,reduced});
   assert.ok(f.S>previous);
   previous=f.S;
   if(f.nitro>0&&!active){
    assert.ok(energy>0&&t-last>9);
    boosts++;last=t;
   }
   active=f.nitro>0;
  }
  assert.ok(reduced?boosts===0:boosts>=2&&boosts<=6);
 }
});

for(const wait of [43,51])test('Slow traffic yields after a double flash at '+wait+' seconds',()=>{
 const rhythm={bpm:65,confidence:.2},frame=withAudio({rhythm}),mem={};
 let t=0,last=33;
 const tick=()=>{
  t+=.05;
  const f=frame({t,T:t,dt:.05,variant:0,energy:.5,bass:.6,mid:.4,hi:0,hit:1,mem,reduced:false});
  assert.ok(f.S>last&&f.S-last<=46*.05+1e-8);
  last=f.S;
  return f;
 };
 for(let i=0;i<1;i++)tick();
 assert.ok(!mem.slow);
 rhythm.confidence=.95;
 let f;
 for(let i=0;i<wait*20-101;i++)f=tick();
 assert.ok(mem.convoy&&mem.convoy.gap>=14&&mem.convoy.gap<15);
 const leader=mem.convoy.cars[0];
 for(let i=0;i<100;i++){
  rhythm.bpm=i%2?74:78;
  rhythm.confidence=i<60?.15:.9;
  f=tick();
  assert.equal(f.extra(f.S),-3.66);
  assert.equal(f.lane(f.S),0);
  assert.equal(f.nitro,0);
  assert.equal(mem.convoy.cars[0],leader);

 }
 rhythm.bpm=115;
 let passed=false,pulses=0,lit=false,shoulder,end;
 for(let i=0;i<850;i++){
  f=tick();
  if(f.flash>.1&&!lit)pulses++;
  lit=f.flash>.1;
  if(lit)assert.equal(f.signal,-1);
  const q=mem.convoy;
  if(q?.request==null)continue;
  shoulder=q.pullOver;
  end??=mem.single.end;
  assert.equal(mem.single.end,end);
  assert.equal(f.extra(end-1),-3.66);
  if(Math.abs(q.gap)<3){
   const x=f.pull(f.S+q.gap);
   if(shoulder)assert.ok(x>3.3&&x<4&&f.lane(f.S)===0);
   else assert.ok(f.lane(f.S)<-3&&f.extra(f.S)>=0);
   passed=true;
  }
 }
 assert.equal(shoulder,wait===51);
 assert.equal(pulses,2);
 assert.ok(passed&&!mem.convoy&&!mem.single);
});

test('Tyres stay clean at low speed and only hard braking stamps the road',()=>{
 let hard=0,fast=0,turbo=0;
 for(const energy of [.16,.95]){
  const mem={};
  for(let i=0;i<5500;i++){
   const t=i/30,T=t*(.75+.5*energy);
   const f=simulate({t,T,dt:1/30,variant:0,energy,bass:energy,mid:energy,hi:0,hit:i%30?0:energy,mem,reduced:false});
   if(f.speed<36&&!f.nitro)assert.equal(f.smoke,false);
   if(f.speed>=36&&f.smoke)fast++;
   if(f.nitro&&f.smoke)turbo++;
   if(f.skid){
    assert.ok(f.brake>.35&&f.slowing>9&&f.speed>19);
    hard++;
   }
  }
 }
 assert.ok(hard>0&&fast>0&&turbo>0);
});

test('Entering slow traffic during a held pass returns gradually to the centre',()=>{
 const rhythm={bpm:65,confidence:.95},frame=withAudio({rhythm});
 const held=Array.from({length:200},(_,i)=>at(33+i*30).holds).flat()
  .find(h=>h.to-h.from>210);
 assert.ok(held);
 const z=held.from+105,mem={slow:true,previousLane:held.side*3.86};
 const f=frame({t:1,T:(z-33)/33,dt:0,variant:0,energy:.5,bass:.6,mid:.4,hi:0,hit:0,mem,reduced:false});
 assert.ok(mem.convoy);
 assert.equal(f.lane(z),held.side*3.86);
 assert.equal(Math.abs(f.lane(z+73)),0);
});

test('Signed exits separate vertically and the other road continues out of view',()=>{
 for(let variant=0;variant<6;variant++){
  const seen=new Set();
  for(let z=33;z<12000;z+=500){
   const f=simulate({t:0,T:(z-33)/33,dt:0,variant,energy:0,bass:0,mid:0,hi:0,hit:0,mem:{},reduced:false});
   for(const e of f.exits){
    if(seen.has(e.id))continue;
    seen.add(e.id);
    assert.equal(e.start%3,0);
    assert.equal(e.end%3,0);
    const hump=f.humpAt(Math.round((e.start+180-f.humpAt(0))/5480));
    assert.ok(hump<e.start||hump>e.end);
    assert.ok(Math.abs(f.exitLane(e.start)-3.83-f.extra(e.start))<1e-8);
    assert.equal(f.exitLane(e.end),0);
    const g=simulate({t:0,T:(e.start+217)/33,dt:0,variant,energy:0,bass:0,mid:0,hi:0,hit:0,mem:{},reduced:false});
    const junction=g.exits.find(other=>other.id===e.id);
    assert.equal(g.elevation(e.start+260),e.chosen?11:0);
    assert.ok(Math.abs(g.departing(junction,e.end+150))>110);
    for(let q=e.start;q<=e.end;q++){
     assert.ok(!f.tunnel(q));
     assert.ok(Math.abs(f.exitLane(q+1)-f.exitLane(q))<.3);
     const d=f.offsetAt(e,q);
     if(d>=78&&d<=180){
      const inner=f.rightEdge(q)+f.divider(d),x=f.exitLane(q);
      assert.ok(x-inner>1.7&&inner+f.slipWidth(d)-x>1.7);
     }
     if(d>=129)assert.ok(f.divider(d)>=7.2-1e-8);
    }
   }
  }
  assert.ok(seen.size>=8);
 }
});

test('A route uses both roads, signals turns and keeps the slip road clear',()=>{
 for(let variant=0;variant<6;variant++){
  const mem={},taken=new Set(),skipped=new Set();
  let last=null;
  for(let z=33;z<6200;z+=2){
   const f=simulate({t:z/33,T:(z-33)/33,dt:0,variant,energy:0,bass:0,mid:0,hi:0,hit:0,mem,reduced:false});
   const x=f.lane(z);
   if(last!==null)assert.ok(Math.abs(last-x)<.62,JSON.stringify({variant,z,x,last}));
   last=x;
   for(const e of f.exits){
    if(z<e.start||z>=e.end)continue;
    if(!f.diversion){
     skipped.add(e.id);
     assert.equal(f.plannedLane(z),f.throughLane(z));
     continue;
    }
    taken.add(e.id);
    assert.equal(e.id,f.diversion.id);
    assert.ok(Math.abs(x-f.exitLane(z))<1e-6);
    if(z<e.start+65)assert.equal(f.signal,1);
    if(z>=e.end-80)assert.equal(f.signal,0);
    for(const car of f.encounters){
     const delta=.47*(car.at-z);
     if(delta>=-45&&delta<=5)assert.equal(car.side,1);
    }
   }
  }
  assert.ok(taken.size>0&&skipped.size>0);
 }
});

test('Signal first, then finish the branch even if the track slows down',()=>{
 const rhythm={bpm:110,confidence:.91},frame=withAudio({rhythm}),mem={};
 for(let i=0;i<740;i++){
  const t=i/60;
  if(t>2)rhythm.bpm=62;
  const f=frame({t,T:t,dt:1/60,variant:0,energy:.5,bass:.6,mid:.4,hi:0,hit:0,mem,reduced:false});
  if(f.S<49){assert.equal(f.signal,1);assert.equal(f.lane(f.S),0)}
  if(f.S>=90&&f.S<=450){
   assert.ok(Math.abs(f.lane(f.S)-f.exitLane(f.S))<1e-8);
   assert.ok(!mem.convoy);
  }
 }
 assert.ok(mem.slow);
});

test('Rain is excluded from the entire gallery and water produces a brief, bounded slip',()=>{
 const sample=(z,reduced=false)=>simulate({t:1,T:(z-33)/(reduced?18:33),dt:0,variant:4,
  energy:.5,bass:.4,mid:.3,hi:0,hit:0,mem:{speed:33},reduced});
 const f=sample(610);
 for(let z=630;z<690;z++)assert.ok(f.sheltered(z));
 assert.ok(!f.sheltered(696));
 assert.ok(f.pools.every(p=>p.z+p.length<630||p.z-p.length>690));
 let misses=0,hits=0,slips=0;
 for(let n=0;n<240;n++){
  const start=58+68*n;
  const p=sample(start).pools.find(p=>p.z>=start&&p.z<=start+18);
  if(!p)continue;
  const f=sample(p.z),x=f.plannedLane(p.z);
  const hit=[-1,1].some(side=>f.wheelContact(p,x+side*.965)>0);
  if(hit)hits++;else misses++;
  const z=p.z+10,offset=f.slide(z);
  assert.ok(Math.abs(offset)<=.068);
  if(offset){
   assert.ok(hit&&p.depth>.72);
   slips++;
  }
  assert.equal(f.slide(z+23),0);
  assert.equal(sample(z,true).slide(z),0);
 }
 assert.ok(misses>50&&hits>25&&slips>0&&slips<hits*.4);
 const z=50;
 assert.equal(at(z).pools.length,0);
});

test('Work zones leave long stretches clear and stay away from forks and tunnels',()=>{
 const seen=new Set();
 for(let z=33;z<30000;z+=220){
  const f=at(z);
  for(const e of f.encounters)if(e.works&&Math.abs(z-e.at)<150){
   assert.ok(!f.tunnel(e.at));
   assert.ok(!f.exits.some(exit=>e.at>=exit.start-110&&e.at<exit.end+145));
   seen.add(e.at);
  }
 }
 assert.ok(seen.size>1);
 const stations=[...seen];
 for(let i=1;i<stations.length;i++)assert.ok(stations[i]-stations[i-1]>2800);
});
