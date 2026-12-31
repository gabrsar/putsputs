// Run from the project root with node --test tests/voos-dragon.test.cjs.
// Exercise the actual procedural scene without Chrome or a GPU.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const read=file=>readFileSync(file,'utf8');
const engine=read('voos-3d.js');
const makeWorld=new Function(engine.slice(engine.indexOf('function makeWorld('),engine.indexOf('function create(canvas)'))+';return makeWorld')();
const preset=new Function('p','a','s','window',read('presets/voos-dragon.js'));

function fixture(model=0,seed=547){
 const win={},state={},mem={};
 new Function('window',read('pista.js'))(win);
 let frame,packet,time=0;
 win.PutsVoos={draw(p,a,s,scene){
  frame??=makeWorld(scene);
  packet=frame({t:time,T:time,dt:a.analysisDt,bass:a.bass,mid:a.mid,hi:a.treble,
   energy:a.level,hit:a.bass,wide:.3,phase:0,reduced:a.reducedMotion,variant:model,mem});
 }};
 function tick(dt,level=.64,reducedMotion=false){
  time+=dt;
  const bass=level*((time*2)%1<.32?1:.48);
  preset({width:960,height:540},{analysisDt:dt,time,level,bass,mid:.35*level,
   treble:.7*level,seed,reducedMotion},state,win);
  return packet;
 }
 function move(position){
  // Skip the empty stretch between sites. Preserve learned decisions.
  mem.travel={time,position};
  delete mem.impactPose;
  return tick(0);
 }
 // Anchor scripted seeks to the generated world. A loop adds travel
 // distance while an extended valley also moves subsequent landmarks.
 function site(i){
  if(!mem.atlas)tick(0);
  return mem.atlas.sites[i-mem.atlas.first];
 }
 return {tick,move,mem,site,switchTo(value){model=value}};
}
test('Ryū splits, keeps his grip, remembers the fork and breaks individual supports',()=>{
 const {tick,move,mem,site}=fixture();
 const distances=[];
 move(55);
 let anchored,contactFrames=0;
 for(let i=0;i<60;i++){
  const {air,params}=tick(1/16);
  assert.ok(air.every(Number.isFinite)&&params.every(Number.isFinite));
  distances.push(Math.hypot(...air.slice(4,7).map((v,k)=>v-air[8+k])));
  const grip=mem.hunt.grip;
  if(grip?.weight>.55){
   anchored??=grip.at.slice();
   assert.deepEqual(grip.at,anchored);
   contactFrames++;
  }
 }
 assert.ok(contactFrames>=2);
 assert.ok(Math.max(...distances)>27&&Math.min(...distances)<10);
 assert.equal(mem.hunt.plans.get(0).ambush,false);
 move(490);
 assert.equal(mem.hunt.plans.get(2).route,'hide');
 move(site(3).q-24);
 assert.equal(mem.hunt.plans.get(3).ambush,true);
 move(site(7).q-40);
 assert.equal(mem.hunt.plans.get(7).route,'breach');
 for(let i=0;i<63;i++)tick(1/16);
 const debris=new Set([...mem.damage.values()].map(hit=>hit.material));
 for(const material of ['house','bronze','wall','bamboo'])assert.ok(debris.has(material),material);
 assert.ok([...mem.damage.values()].every(hit=>hit.force>0&&hit.force<=1&&hit.count<=31));
});
test('Magic consumes energy, respects pause and stays off in silence and reduced motion',()=>{
 for(const [level,reduced] of [[.72,false],[0,false],[.72,true]]){
  const {mem,tick,move}=fixture();
  move(192);
  for(let i=0;i<27;i++)tick(1/16,level,reduced);
  const h=mem.hunt;
  assert.equal(h.magic.serial,level&&!reduced?1:0);
  if(h.magic.serial)assert.ok(h.reserve<.65&&h.rest>0);
  const before=[h.reserve,h.magic.age,h.rest,mem.travel.position,mem.ryu.race];
  tick(0,level,reduced);
  assert.deepEqual([h.reserve,h.magic.age,h.rest,mem.travel.position,mem.ryu.race],before);
 }
});

test('The pearl dodges without a shield and only the guardian can raise a ward',()=>{
 for(const model of [0,1]){
  const {tick,move,mem,switchTo}=fixture(model);
  move(18);
  let visible=0;
  for(let j=0;j<48;j++){
   const {air}=tick(1/16,.8);
   if(!model){
    assert.equal(air[20],0);
    assert.equal(air[23],0);
    continue;
   }
   if(air[20]<6.5)continue;
   assert.equal(mem.hunt.magic.type,'ward');
   const to=offset=>Math.hypot(...air.slice(28,31).map((x,k)=>x-air[offset+k]));
   assert.ok(to(4)<1.8&&to(8)>3);
   visible++;
  }
  if(model)assert.ok(visible>=10,'Ward should hold for at least 625 ms');
  else assert.equal(mem.hunt.magic.type,'slip');
  const at=mem.travel.position;
  switchTo(1-model);tick(0);
  assert.equal(mem.travel.position,at);
  for(let i=0;i<18;i++)tick(1/16,.8);
  assert.ok(Math.abs(mem.hunt.protect-(1-model))<.03);
 }
});
test('The guardian waits for the hall to clear before casting',()=>{
 const {tick,move,mem}=fixture(1,19);
 move(483);
 for(let j=0;j<40;j++)tick(1/16,.8);
 assert.equal(mem.hunt.magic.serial,0);
 for(let j=0;j<18;j++)tick(1/16,.8);
 assert.equal(mem.hunt.magic.type,'ward');
});
test('A high-speed run more than doubles travel on open ground and yields to reduced motion',()=>{
 const {tick,move,mem}=fixture();
 move(214);
 mem.travel.jet={age:1,wait:10,heat:1};
 tick(1/16,.8);
 assert.ok(mem.travel.position-214>38/16);
 const at=mem.travel.position;
 tick(1/16,.8,true);
 assert.equal(mem.travel.position-at,10/16);
});
test('Landmarks reuse their buffers, match across roles and vary with the seed',()=>{
 function profile(model,seed){
  const {move,tick}=fixture(model,seed);
  const features=move(18).chunks.slice();
  assert.ok(features.length>5);
  const active=tick(1/16).chunks;
  assert.ok(active.some(f=>features.includes(f)));
  return features.map(f=>f.mesh.length);
 }
 assert.deepEqual(profile(0,547),profile(1,547));
 assert.notDeepEqual(profile(0,547),profile(0,1337));
});

test('Camera translation does not keep rebuilding distant roofs and islands',()=>{
 const {move,tick}=fixture();
 const features=new Set(move(18).chunks);
 // The incoming sky may add a cliff, but never invalidate existing
 // features because of submillimetre drift in the moving origin.
 for(let j=0;j<15;j++){
  const next=tick(1/30).chunks;
  assert.ok(next.filter(item=>!features.has(item)).length<=1);
  for(const item of next)features.add(item);
 }
});

test('A sprint into the bridge bounds pan and zoom without slowing the chase',()=>{
 const {tick,move,mem}=fixture(0,3265432257);
 let prev=move(204).params;
 mem.travel.jet={age:1,wait:10,heat:1};
 const fov=p=>2*Math.atan(1/p[12]);
 const dt=1/30;
 for(let i=0;i<95;i++){
  const {params}=tick(dt,.78);
  const dot=params.slice(3,6).reduce((sum,v,k)=>sum+v*prev[3+k],0);
  assert.ok(Math.acos(Math.min(1,dot))<=1.36*dt);
  assert.ok(Math.abs(fov(prev)-fov(params))<=.30*dt);
  if(i===12)assert.ok(mem.travel.position>221);
  prev=params;
 }
});

test('A full coil keeps its length around obstacles and grows after a catch',()=>{
 const {move,mem,tick}=fixture();
 // Collision samples follow the actual spine, starting after the snout.
 const length=()=>mem.impactPose.slice(2).reduce((distance,p,i)=>{
  const last=mem.impactPose[i+1];
  return distance+Math.hypot(...p.map((x,k)=>x-last[k]));
 },0);
 for(const at of [18,115,345,522,699]){
  move(at);
  assert.ok(length()>107&&length()<110);
 }
 mem.ryu.phrase.age=9;
 tick(1/30);
 assert.ok(length()>123&&length()<128);
 mem.ryu.phrase.age=18;
 tick(1/30);
 assert.ok(length()>107&&length()<110);
});

test('A musical phrase transforms the whole dragon, holds on pause and fades in silence',()=>{
 const {tick,mem}=fixture();
 const base=tick(1/16,0).air.slice(12,15);
 tick(1/16,.95);
 assert.equal(mem.ryu.spirit,0);
 let frame;
 for(let i=0;i<52;i++)frame=tick(1/16,.8);
 const light=frame.air.slice(12,15);
 const form=mem.ryu.spirit;
 assert.ok(form>.6);
 assert.ok(Math.hypot(...light.map((n,k)=>n-base[k]))>.2);
 assert.deepEqual(tick(0,0).air.slice(12,15),light);
 assert.equal(mem.ryu.spirit,form);
 for(let i=0;i<47;i++)frame=tick(1/16,0);
 assert.ok(mem.ryu.spirit<.03);
 assert.ok(Math.hypot(...frame.air.slice(12,15).map((n,k)=>n-base[k]))<.01);
});

test('Lake foam follows four distinct sources and stays in place on pause',()=>{
 const {tick,move,mem}=fixture();
 move(435);
 const sources=new Set();
 // Let the longer tail reach the water after the shoulders.
 for(let i=0;i<180;i++){
  tick(1/24);
  for(const sample of mem.foam){
   assert.ok(sample.at.every(Number.isFinite));
   sources.add(sample.source);
  }
  assert.ok(mem.foam.length<=144);
  if(i===22){
   const before=JSON.stringify(mem.foam);
   tick(0);
   assert.equal(JSON.stringify(mem.foam),before);
  }
 }
 assert.deepEqual([...sources].sort(),[0,1,2,3]);
 move(699);
 for(let i=0;i<26;i++)tick(1/16);
 assert.equal(mem.foam.length,0);
});

test('A storm needs sustained energy, spaces its bolts and clears in silence',()=>{
 const {tick,move,mem}=fixture();
 move(55);
 for(let i=0;i<12;i++)tick(1/16,i===2?.85:0);
 assert.ok(mem.front.cloud<.04);
 let last=-10;
 for(let i=0;i<224;i++){
  tick(1/16,.79);
  if(mem.front.last!==last){
   assert.ok(mem.front.last-last>=4.6);
   last=mem.front.last;
  }
 }
 assert.ok(mem.front.cloud>.33&&mem.front.serial>0);
 const prior={...mem.front};
 tick(0,0);
 assert.deepEqual(mem.front,prior);
 for(let i=0;i<48;i++)tick(1/16,.85,true);
 assert.equal(mem.front.serial,prior.serial);
 for(let i=0;i<130;i++)tick(1/16,0);
 assert.ok(mem.front.cloud<.09);
});

test('Aerial figures gain altitude or cross at different depths without shrinking the body',()=>{
 const {move,mem,site}=fixture(0,3265432257);
 const sample=position=>{
  const {air}=move(position);
  const length=mem.impactPose.slice(2).reduce((sum,p,i)=>
   sum+Math.hypot(...p.map((v,k)=>v-mem.impactPose[i+1][k])),0);
  assert.ok(length>107&&length<110);
  return air.slice(4,7);
 };
 const low=sample(site(5).q+15),high=sample(site(5).center);
 assert.equal(mem.hunt.plans.get(5).route,'climb');
 assert.ok(high[1]-low[1]>70);
 const a=sample(site(11).center-53),b=sample(site(11).center);
 assert.equal(mem.hunt.plans.get(11).route,'knot');
 assert.ok(Math.abs(a[0]-b[0])>12);
 assert.ok(Math.abs(a[1]-b[1])<3);
});

test('The orbit clears both crossings of the bridge deck at speed',()=>{
 const {move,mem,tick}=fixture(0,3265432257);
 move(216);
 mem.travel.jet={age:.3,heat:1,wait:20};
 const site=124,ox=13*Math.sin(.016*site)+5.4*Math.sin(.028*site);
 const oy=9*Math.sin(.021*site)+2.9*Math.sin(.043*site+.45);
 let approaches=0,inside=false;
 for(let i=0;i<260&&mem.travel.position<450;i++){
  const {params}=tick(1/24,.75);
  const d=mem.travel.position-345;
  const run=d-Math.max(-53,Math.min(53,d));
  const x=params[0]-ox,z=params[2]+run;
  if(Math.abs(z)>3){inside=false;continue}
  if(!inside)approaches++;
  inside=true;
  // The deck arches four metres above its supports. Include the
  // lanterns above it and the thickening beams below.
  const height=params[1]-oy+4*(x/32)**2;
  assert.ok(height>2.8||height < -1-4*(x/32)**4);
 }
 assert.ok(approaches>=2);
});

test('Moon gate has two opposite passes through the aperture in both roles',()=>{
 const gate=fixture(0,3265432257).site(15);
 const site=gate.z,ox=13*Math.sin(.016*site)+5.4*Math.sin(.028*site);
 const oy=9*Math.sin(.021*site)+2.9*Math.sin(.043*site+.45);
 for(const mode of [0,1]){
  const {move,tick,mem}=fixture(mode,3265432257);
  let previous=move(gate.center-62).air[4]-ox;
  const passes=[];
  for(let frame=0;frame<150&&mem.travel.position<gate.center+61;frame++){
   const {air,params}=tick(.05);
   assert.ok(params.every(Number.isFinite));
   for(const i of [4,8]){
    // Neck and pearl must clear the stone when they cross its plane.
    const axial=air[i]-ox,r=Math.hypot(air[i+1]-oy,air[i+2]+air[2]-site);
    if(Math.abs(axial)<1.2)assert.ok(r<10);
    if(i===4){
     if((axial>0)!==(previous>0)&&r<11)passes.push(Math.sign(axial));
     previous=axial;
    }
   }
  }
  assert.equal(mem.hunt.plans.get(15).route,'moon');
  assert.deepEqual(passes,[-1,1]);
 }
});

test('Daylight fades into a starry night and returns while nocturnal skies stay dark',()=>{
 const day=fixture(0,3265432257),night=fixture(0,547);
 const stars=(flight,q)=>flight.move(q).params[29];
 assert.equal(stars(day,18),0);
 assert.ok(stars(day,1120)>1);
 assert.equal(stars(day,3860),0);
 for(const position of [18,1120,3860])assert.ok(stars(night,position)>1);
});

test('Koi launch once per cue, pause in world space and skip reduced motion',()=>{
 const {move,tick,mem}=fixture();
 move(409);
 for(let i=0;i<90&&mem.travel.position<478;i++)tick(.05);
 assert.ok(mem.travel.position>=478);
 const fish=mem.shoal.fish;
 assert.ok(fish.length>=4&&fish.length<=6);
 for(let i=1;i<fish.length;i++)assert.ok(fish[i].born-fish[i-1].born>=.16);
 const snapshot=JSON.stringify(fish);
 tick(0);
 assert.equal(JSON.stringify(mem.shoal.fish),snapshot);
 tick(.05,.64,true);
 assert.equal(mem.shoal.fish.length,0);
 tick(.05);
 assert.equal(mem.shoal.fish.length,0);
 move(525);
 tick(.05);
 assert.equal(mem.shoal,undefined);
});

test('The skull stays inside the neck cone and paired links stay rounded on vertical turns',()=>{
 const {move,tick,mem}=fixture();
 move(272);
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 let prior;
 for(let i=0;i<188;i++){
  tick(1/30,.85);
  const axis=mem.ryu.snout;
  assert.ok(Math.acos(Math.min(1,axis[2]))<=.531);
  // Check the actual per-link temporal rate, including the tail.
  const current=mem.ryu.links;
  if(prior)for(let k=2;k<current.length;k++)assert.ok(dot(current[k],prior[k])>=Math.cos(.201));
  prior=current.slice();
  const joints=mem.impactPose.slice(1);
  let last;
  for(let j=1;j<joints.length;j++){
   const v=joints[j].map((x,k)=>x-joints[j-1][k]);
   const direction=v.map(x=>x/Math.hypot(...v));
   if(last)assert.ok(dot(direction,last)>Math.cos(.282));
   last=direction;
  }
 }
});

test('The catch pauses in satisfaction before the shock and recovery',()=>{
 const {move,mem,tick}=fixture();
 move(119);
 mem.ryu.phrase.age=1;
 tick(1/30);
 const before=mem.travel.position;
 for(let i=0;i<24;i++)tick(1/30);
 assert.ok(mem.travel.position-before<2);
 const resting=mem.travel.position;
 tick(0);
 assert.equal(mem.travel.position,resting);
 mem.ryu.phrase.age=10;
 tick(1/30);
 assert.ok(mem.travel.boost>.9);
});

test('At the ceiling the sky fills with stars and forward travel stalls',()=>{
 const {move,mem,tick,site}=fixture(0,3265432257);
 const {q,center}=site(5);
 const low=move(q).params[29],top=move(center).params[29];
 assert.ok(top>low+3);
 tick(.05);
 assert.ok(mem.travel.position-center<.7); // Residual horizontal velocity of 13 m/s.
 assert.ok(move(q+mem.jump.end.s).params[29]<top-3);
});

test('Downhill alignment charges mana once, with no charges on reduced motion',()=>{
 for(const reduced of [false,true]){
  const {move,mem,tick,site}=fixture(0,3265432257);
  const meadow=site(4);
  move(meadow.q+36);
  let peak=0;
  for(let j=0;j<420&&mem.travel.position<meadow.q+meadow.width-36;j++){
   tick(.05,.74,reduced);
   peak=Math.max(peak,mem.travel.mana);
  }
  if(reduced){assert.equal(peak,0);assert.equal(mem.ridge.points,0)}
  else{
   assert.ok(peak>.65);assert.ok(mem.ridge.points>=2&&mem.ridge.points<=meadow.vials.length);
   const snapshot=JSON.stringify(mem.ridge);
   tick(0);assert.equal(JSON.stringify(mem.ridge),snapshot);
  }
 }
});

test('Deep water lets the dragon submerge, overtake and resurface without a school of fish',()=>{
 const {move,tick,mem,site}=fixture(0,3265432257);
 const lake=site(7),center=lake.q+lake.width/2;
 move(center-41);
 const z=lake.z+lake.width/2;
 const water=9*Math.sin(.021*z)+2.9*Math.sin(.043*z+.45)-9;
 let submerged=false,breach=false;
 for(let j=0;j<90&&mem.travel.position<center+21;j++){
  const {air}=tick(.05);
  if(air[5]<water-3)submerged=true;
  if(submerged&&air[5]>water+3&&air[6]>air[10])breach=true;
  assert.equal(mem.shoal,undefined);
 }
 assert.ok(submerged&&breach);
});

test('Relief strips share world heights, lighting and normals across the scrolling origin',()=>{
 const {move}=fixture(0,3265432257);
 const stripEdges=position=>{
  const {chunks,air}=move(position),edges=new Map();
  for(const {mesh,shift} of chunks){
   // The broad grassland spans both walls. Ignore the peaked props.
   if(mesh[0]>-200||mesh[7]>-2097168)continue;
   const first=mesh[2],last=mesh[mesh.length-6];
   for(const z of [first,last]){
    const edge=new Map();
    for(let i=0;i<mesh.length;i+=8){
     if(mesh[i+2]===z)edge.set(mesh[i],Array.from(mesh.slice(i+1,i+8)).filter((_,j)=>j!==1&&j!==5));
    }
    assert.ok(edge.size>50);
    const key=Math.round(z+shift+air[2]);
    if(edges.has(key))assert.deepEqual(edge,edges.get(key));
    edges.set(key,edge);
   }
  }
  assert.ok(edges.size>=6);
  return edges;
 };
 const a=stripEdges(112),b=stripEdges(226);
 let common=0;
 for(const [z,edge] of b)if(a.has(z)){assert.deepEqual(edge,a.get(z));common++}
 assert.ok(common>3);
 const relief=[...b.values()].flatMap(edge=>[...edge.values()].map(row=>row[0]));
 assert.ok(Math.max(...relief)-Math.min(...relief)>90);
});

test('The close climb spans all three cloud decks before a faster return to the valley',()=>{
 const {move,tick,mem,site}=fixture(0,3265432257);
 const base=site(5).q;
 move(base-34);
 const decks=[55,145,239];
 const up=new Set(),down=new Set();
 let previous=0,entry,exit,apex=0,peakTime=0,highestSun=0,distance=Infinity;
 for(let j=0;j<640&&mem.travel.position<base+mem.jump.end.s;j++){
  const {air,params,skyEffect}=tick(.05,.73),height=air[5];
  if(height>30){entry??=j;exit=j}
  for(const level of decks){
   if(previous<level&&height>=level)up.add(level);
   if(previous>level&&height<=level)down.add(level);
  }
  if(height>apex){
   apex=height;peakTime=j;
   highestSun=Math.min(...params.slice(25,28));
   distance=Math.hypot(...params.slice(0,3).map((x,k)=>x-air[4+k]));
  }
  if(height>310)assert.ok(skyEffect[2]>.99&&skyEffect[3]>.96);
  previous=height;
 }
 assert.equal(up.size,3);
 assert.equal(down.size,3);
 assert.ok(apex>300&&distance<25&&highestSun>.95);
 assert.ok((peakTime-entry)*.05>9&&peakTime-entry>1.75*(exit-peakTime));
 assert.ok(exit<635&&previous<20);
});

test('The original rail and the pearl chase resume independently without advancing during pause',()=>{
 const {move,mem,tick,switchTo}=fixture(0,3265432257);
 move(416);
 const current=tick(.05),start=mem.travel.position,body=mem.ryu;
 assert.ok(current.air&&current.chunks.length);
 switchTo(7);
 const old=tick(0);
 assert.equal(old.air,null);
 assert.equal(old.chunks.length,0);
 assert.deepEqual(old.params.slice(13,16),[80/255,102/255,156/255]);
 assert.ok(old.mesh.length>0&&old.mesh.every(Number.isFinite));
 const origin=old.params.slice(0,3);
 for(let i=0;i<18;i++)tick(.05);
 const camera=tick(0).params.slice(0,3);
 assert.notDeepEqual(camera,origin);
 assert.deepEqual(tick(0).params.slice(0,3),camera);
 assert.equal(mem.travel.position,start);
 switchTo(1);
 assert.ok(tick(0).air);
 assert.equal(mem.ryu,body);
 assert.equal(mem.travel.position,start);
 tick(.05);
 assert.ok(mem.travel.position>start&&mem.travel.position<start+3);
 switchTo(7);
 assert.deepEqual(tick(0).params.slice(0,3),camera);
});

test('The pearl leads through the summit and both trajectories round the pull-out',()=>{
 const {move,tick,mem,site}=fixture(0,3881873095);
 const base=site(5).q,step=.04;
 move(base-10);
 const {end,peak,pull,level}=mem.jump;
 const norm=v=>Math.hypot(...v),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
 const diff=(a,b)=>a.map((x,i)=>x-b[i]);
 let previous,velocity,topSpeed=0,carry=0,cruise=0,maxGap=0,near=Infinity;
 for(let j=0;j<800&&mem.travel.position<base+end.s;j++){
  const {air}=tick(step,.82);
  const points=[4,8].map(i=>[air[i],air[i+1],air[2]+air[i+2]]);
  const time=j*step-10/19;
  if(previous){
   const speed=points.map((x,i)=>diff(x,previous[i]).map(v=>v/step));
   const forward=speed[0],gap=diff(points[1],points[0]),v=norm(forward);
   if(time>0&&time<end.time-.1){
    assert.ok(dot(forward,gap)/v>5,'the pearl must lead along the tangent');
    if(time<4)maxGap=Math.max(maxGap,norm(gap));
    if(time>peak-3&&time<peak)near=Math.min(near,norm(gap));
   }
   if(velocity&&time>pull-.5&&time<level+2){
    for(let i=0;i<2;i++){
     const angle=Math.acos(Math.min(1,dot(speed[i],velocity[i])/norm(speed[i])/norm(velocity[i])));
     assert.ok(angle/step<1.45,'no angular snap');
     assert.ok(norm(diff(speed[i],velocity[i]))/step<115,'bounded acceleration');
    }
    topSpeed=Math.max(topSpeed,v);
   }
   if(time>level+1&&time<level+1.4)carry=v;
   if(time>end.time-.2)cruise=v;
   velocity=speed;
  }
  previous=points;
 }
 assert.ok(maxGap>29&&near<10);
 assert.ok(topSpeed>65&&carry>.68*topSpeed&&cruise>5&&cruise<carry*.6);
});

test('Both roles clear the underground piers, break limestone and return to daylight',()=>{
 for(const role of [0,1]){
  const {move,tick,mem,site}=fixture(role,3881873095);
  const cave=site(2),center=cave.q+cave.width/2;
  const entrance=move(center-252).air;
  assert.equal(entrance[35],0);
  let low=0,reverse=false,prior=-Infinity,exit;
  for(let frame=0;frame<610&&mem.travel.position<center+252;frame++){
   const {air,params}=tick(.05);
   assert.ok(air.every(Number.isFinite)&&params.every(Number.isFinite));
   const z=air[2]+air[10];
   if(air[35]===1){
    low=Math.min(low,air[5]);
    if(z<prior-.02)reverse=true;
    for(const i of [4,8])for(const j of [32,36,40]){
     assert.ok(Math.hypot((air[i]-air[j])/6.5,(air[i+1]-air[j+1])/31,(air[i+2]-air[j+2])/10)>1);
    }
   }
   prior=z;exit=air;
  }
  assert.equal(reverse,!role);
  assert.ok([...mem.damage.values()].some(d=>d.material==='limestone'));
  assert.equal(exit[35],0);
  assert.ok(Math.min(exit[5],entrance[5])-low>40);
 }
});

test('Long districts and rolling passes retain their screen time at full boost',()=>{
 const {move,tick,mem,site}=fixture(0,3881873095);
 const start=site(4),half=start.width/2,dt=.05;
 assert.ok(start.type===2&&site(5).biome!==start.biome);
 for(let i=0;i<=10;i+=5){
  const group=Array.from({length:5},(_,j)=>site(i+j));
  assert.ok(group.every(v=>v.biome===group[0].biome));
  assert.ok(group.some(v=>v.type===5&&v.width>=552));
 }
 // Time an actual high-energy crossing, excluding both transition zones.
 move(site(0).q);
 let settled=0,seconds=0,transition=0;
 while(mem.travel.position<start.q+start.width-38&&seconds<18&&settled<150){
  mem.travel.jet={age:2,wait:12,heat:1};
  mem.travel.boost=1;
  const {air}=tick(dt,.98);
  if(air[2]<start.z+half-89)settled+=dt;
  if(air[2]>=start.z+38)seconds+=dt;
  if(Math.abs(air[2]-start.z-half)<89)transition+=dt;
 }
 assert.ok(settled>=30);
 assert.ok(seconds>=10&&seconds<=15);
 assert.ok(transition>=5);
});
