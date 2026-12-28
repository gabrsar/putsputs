const {test}=require('node:test');
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('../presets/travessia.js'),'utf8');
const clock=new Function('p','a','s',source.slice(0,source.indexOf('const view='))+
 'return {position,id,edit,pulse,energy,near,far,hipX,hipY,hipTurn,front,pack,pull,push,free,stepRate,step:walk.index,start:walk.start??(walk.rear+walk.front)/2,end:walk.end??(walk.front+walk.next)/2};');
const tick=(s,dt,extras={})=>clock({width:1280,height:720},{dt,...extras},s);

test('All twelve landscapes run for their specified wall-clock durations at 24 and 60 fps',()=>{
 for(const fps of [24,60]){
  const s={};tick(s,0);
  for(const [index,name] of ['bruma','bosque','forja','dunas','jade','frente','orbita','neon','fabrica','salina','abissal','dobras'].entries()){
   const start=s.world;
   assert.equal(s.chapters[start][0],name);
   if(index>=9)assert.ok(s.chapters[start][8]>=48&&s.chapters[start][8]<=55, `${name}: nominal duration`);
   let n=0;
   while(start===s.world&&n<61*fps){
    const f=tick(s,.75/fps,{analysisDt:1/fps});
    assert.equal(f.pack+f.pull+f.push+f.free,1);
    n++;
   }
   assert.ok(index<9 ? n/fps>=45 && n/fps<60 : n/fps>=48 && n/fps<=56, `${name}: ${n/fps}s`);
  }
  assert.equal(s.world,0);
 }
});

test('Music can cue an early cut only in the final window of a shot',()=>{
 const s={age:44.5},drop={rhythm:{onset:1,energyTrend:.3}};
 tick(s,.02,drop);
 assert.ok(!s.cut);
 s.age=45;tick(s,.02,drop);
 assert.equal(s.cut.mode,0);
});

test('Both heels and toes stay on or above the road and planted boots do not slide',()=>{
 const s={};
 let last;
 for(let i=0;i<705*60;i++){
  const k=tick(s,1/60,{bass:.5+.5*Math.sin(i*.2)});
  for(const [foot,side] of [[k.near,1],[k.far,-1]]){
   const length=Math.hypot(k.hipX+side*k.hipTurn-foot.x,k.hipY-foot.y);
   assert.ok(length<=115.001);
   for(const pivot of [-9,23]){
    const bottom=foot.y+pivot*Math.sin(foot.angle)+12*Math.cos(foot.angle);
    assert.ok(bottom<=1e-6);
    if(foot===k.front&&Math.abs(bottom)<1e-6){
     const contact=k.position+foot.x+pivot*Math.cos(foot.angle)-12*Math.sin(foot.angle);
     assert.ok(Math.abs(contact-s.walk.front-pivot)<1e-6);
    }
   }
  }
  if(last!=null)assert.ok(k.position>=last&&k.position-last<4*(k.id==='fabrica'?Math.max(1,s.traction):1));
  last=k.position;
 }
});

test('Clicking during an edit cannot interrupt the cut or double the subject',()=>{
 for(let world=0;world<12;world++){
  const s={world};
  const click={mouse:{clicked:true}};
  const start=tick(s,.1).position;
  assert.equal(tick(s,0,click).position,start);
  const duration=s.cut.duration;
  assert.ok(duration>=.5 && duration<=2);
  for(let i=1;i<=20;i++){
   const frame=tick(s,duration/20,click);
   assert.ok(frame.position>start);
   if(i!==10)assert.equal(s.world,i<10?world:(world+1)%12);
  }
  tick(s,.001);
  assert.ok(!s.cut);
 }
});

test('The deliberate slow walk still stops to look up and resumes without a jump',()=>{
 const s={world:4,age:12},advance=dt=>tick(s,dt,{presetParams:{journey:{pace:'slow'}}});
 for(let i=0;i<420;i++)advance(1/60);
 const frozen=advance(0).position;
 for(let i=0;i<120;i++)assert.equal(advance(1/60).position,frozen);
 assert.ok(s.look>.95);
 for(let i=0;i<180;i++)advance(1/60);
 assert.ok(advance(0).position>frozen);
});

test('A musical attack leaves a single wake and sustained bass settles',()=>{
 const s={};
 const hit=tick(s,.04,{bass:.8,rhythm:{beatPulse:.8}});
 assert.ok(hit.pulse>.7);
 for(let i=0;i<78;i++)tick(s,1/60,{bass:.8});
 assert.equal(s.marks.filter(m=>m.accent).length,1);
 assert.ok(s.pulse<.2&&s.energy>.3);
});

test('Cadence follows reliable BPM, ignores low confidence and never applies speed twice',()=>{
 const run=(confidence,speed)=>{
  const s={};
  for(let i=0;i<120;i++)tick(s,1/60,{rhythm:{bpm:120,confidence,speed}});
  return s.walk.cadence;
 };
 assert.ok(Math.abs(run(.95,1)-2)<.01);
 assert.ok(run(.1,1)<1.8);
 assert.equal(run(.1,1.5),run(.1,1));
});

// Exercise the same world-space generators as the canvas, independent of a DOM.
const route=new Function('p','a','s',source.slice(0,source.indexOf('const mode=cut?.mode'))+
 'return {ridge,track,productionLine,raid};');

test('Terrain is continuous at strip edges and changes with seed and lap',()=>{
 const sample=(seed,lap)=>{
  const {ridge}=route({width:1600,height:900},{dt:0,seed},{world:4,lap});
  const heights=[];
  for(let x=-3072;x<=3072;x+=768){
   assert.ok(Math.abs(ridge(x-.001,1)-ridge(x+.001,1))<.1);
   heights.push(ridge(x,1));
  }
  return heights;
 };
 const heights=sample(1337,0);
 assert.deepEqual(heights,sample(1337,0));
 assert.notDeepEqual(heights,sample(1338,0));
 assert.notDeepEqual(heights,sample(1337,1));
 assert.equal(new Set(heights).size,heights.length);
});

test('A long walk keeps nearby road sections and releases old ones',()=>{
 const p={width:1600,height:900,drawingContext:{drawImage(){}}};
 const cache=new Map();
 const build=index=>({index,height:250});
 const s={};
 for(let j=0;j<140;j++){
  const r=route(p,{dt:.5},s);
  r.track(cache,build,1.67,657);
  assert.ok(cache.size>0&&cache.size<=2);
  const entries=Array.from(cache.values());
  r.track(cache,build,1.67,657);
  entries.forEach(item=>assert.equal(item,cache.get(item.index)));
 }
 assert.ok(Math.min(...cache.keys())>1);
});

test('Factory engineer walks hands-free and neon keeps its cart',()=>{
 const engineer=tick({world:8},0);
 assert.equal(engineer.free,1);
 assert.equal(engineer.pack+engineer.pull+engineer.push,0);
 assert.equal(tick({world:7},0).push,1);
});

test('Ore keeps position and material across both belt slots and the claw pickup',()=>{
 const inspect=new Function('p','a','s',source.slice(0,source.indexOf('const mode=cut?.mode'))+
  'return {feed};');
 const {feed}=inspect({width:1600,height:900},{dt:0},{world:8});
 const epsilon=1e-7;
 for(const index of [-9,-2,0,1,6]){
  for(const cycle of [1,2,3,137,10000]){
   for(const slot of [0,1]){
    const before=feed(index,cycle-epsilon,slot);
    const after=feed(index,cycle,slot+1);
    assert.equal(before.iron,after.iron);
    assert.ok(Math.abs(before.x-after.x)<.00001);
   }
   assert.equal(feed(index,cycle,2).x,-99);
   assert.notEqual(feed(index,cycle,2).iron,feed(index,cycle+1,2).iron);
  }
 }
});

test('Standalone smelters send the previous load to the output arm',()=>{
 const {district,product,feed}=factoryStep({},0);
 const seen=new Set();
 for(let i=0;i<56;i++){
  if(district(i)!=='smelter')continue;
  for(let cycle=1;cycle<=4;cycle++){
   const item=product(i,cycle);
   seen.add(item);
   assert.equal(item,feed(i,cycle-1,2).iron?'iron':'copper');
  }
 }
 assert.deepEqual(seen,new Set(['iron','copper']));
});

test('Workshops alternate recipes in complete pairs, even after changing the route origin',()=>{
 const expected={gear:['iron',2,1],stick:['iron',1,2],cable:['copper',1,2]};
 for(const origin of [0,13,-7]){
  const {lane}=factoryStep({},0);
  const {district,recipeAt}=factoryStep({edits:1,distance:origin*lane},0);
  const seen=new Set();
  for(let i=origin-1;i<origin+55;i+=4){
   assert.notEqual(district(i),'space');
   if(!['machining','construction','assembly'].includes(district(i))){
    assert.equal(recipeAt(i),null);continue;
   }
   assert.notEqual(recipeAt(i).recipe.item,recipeAt(i+2).recipe.item);
   for(const x of [i,i+2]){
    const left=recipeAt(x),right=recipeAt(x+1);
    assert.equal(left.assembling,false);assert.equal(right.assembling,true);
    assert.equal(left.first,x);assert.equal(right.first,x);
    assert.equal(left.recipe,right.recipe);
    const {plate,cost,item,count}=left.recipe;
    assert.deepEqual([plate,cost,count],expected[item]);
    seen.add(item);
   }
  }
  assert.deepEqual(seen,new Set(Object.keys(expected)));
 }
});

test('Plate pickup follows one full belt turn and the press waits for the last input',()=>{
 const {batchTiming,recipeAt,outputPose}=factoryStep({},0);
 const release=outputPose(.5);
 assert.ok(outputPose(.49999).carrying&&!release.carrying);
 assert.equal(release.x,-99);
 assert.equal(release.y+26,600);
 for(let i=-1;i<55;i++){
  const cell=recipeAt(i);
  if(!cell?.assembling)continue;
  const {recipe}=cell;
  for(let n=0;n<8;n++){
   const pickup=n+1.5;
   assert.equal(batchTiming(pickup,recipe).intake,n);
   assert.equal(batchTiming(pickup+.51,recipe).loaded,1+n%recipe.cost);
   const before=batchTiming(pickup+.84,recipe),after=batchTiming(pickup+.86,recipe);
   const complete=(n+1)%recipe.cost===0;
   assert.equal(Math.floor(after.batch)>Math.floor(before.batch),complete);
   assert.equal(after.loaded===0,complete);
  }
 }
});

test('Roof defenses acquire an approaching crawler and release it on impact',()=>{
 const {roofTarget}=factoryStep({},0);
 for(const i of [0,1,17]){
  const at=age=>roofTarget(i,age-i*1.43);
  assert.equal(at(.3).alive,false);
  assert.ok(at(1).alive&&at(3).alive&&at(1).x>at(3).x);
  assert.equal(at(3.41).alive,false);
  assert.equal(at(4.2).x,at(3.41).x);
 }
});

test('Perimeter lasers track continuously until impact',()=>{
 const {raid}=route({width:1600,height:900},{dt:0},{world:8});
 assert.ok(raid(2).x>raid(3).x);
 for(let frame=0;frame<=48;frame++)assert.equal(raid(2.9+frame/60).beam,1);
 assert.ok(raid(3.26).burstAge<0);
 assert.equal(raid(3.72).beam,1);
 assert.equal(raid(3.73).beam,0);
 assert.equal(raid(3.72).burstAge,0);
 assert.equal(raid(3.72).x,raid(5).x);
 assert.ok(raid(5.35).burstAge>1.55);
});

test('Factory machinery responds to a beat and holds still when paused',()=>{
 const noop=()=>{};
 const g={addColorStop:noop};
 const ctx=new Proxy({createLinearGradient:()=>g,createRadialGradient:()=>g},
  {get:(target,key)=>target[key]??noop});
 const p={width:800,height:600,drawingContext:ctx};
 const quiet={world:8},loud={world:8};
 route(p,{dt:.04},quiet).productionLine();
 route(p,{dt:.04,bass:.9,rhythm:{beatPulse:1}},loud).productionLine();
 assert.ok(loud.drive>quiet.drive);
 const subOnly={world:8};
 route(p,{dt:.04,spectrum:[0,0,1]},subOnly).productionLine();
 assert.ok(subOnly.drive>quiet.drive);
 const held=loud.drive;
 route(p,{dt:0},loud).productionLine();
 assert.equal(loud.drive,held);
});

const journeyTick=(s,journey,dt=1/30,extra={})=>tick(s,dt,{presetParams:{journey},...extra});

test('Landscape mode keeps moving without footprints, pauses or timed cuts when held',()=>{
 const s={age:16},trip={world:'jade',traveler:'0',travel:'hold'};
 journeyTick(s,trip);
 const x=s.distance;
 for(let i=0;i<740;i++)journeyTick(s,trip,.1,{bass:i%4===0?.9:.01});
 assert.equal(s.world,4);
 assert.ok(s.distance>x+5500);
 assert.equal(s.marks.length,0);
 assert.ok(!s.walk.rest&&!s.cut);
 trip.world='orbita';
 for(let i=0;i<22;i++)journeyTick(s,trip,.1);
 assert.equal(s.world,6);
});

test('Timed, indefinite, manual, custom and shuffled routes keep their world order',()=>{
 const trip={world:'jade',travel:'custom',stay:'30','journey-route':'jade,fabrica,bruma'};
 const s={age:29.8};journeyTick(s,trip,.1);assert.ok(!s.cut);
 for(let i=0;i<24;i++)journeyTick(s,trip,.1);
 assert.equal(s.world,8);
 trip.stay='infinite';s.age=3600;
 journeyTick(s,trip);assert.ok(!s.cut);
 journeyTick(s,trip,.1,{mouse:{clicked:true}});
 assert.equal(s.cut.target,0);
 const other={travel:'shuffle',stay:'60'};
 const random={};
 for(let j=0;j<25;j++){
  random.age=60;journeyTick(random,other);
  assert.notEqual(random.world,random.cut.target);
  for(let k=0;k<22;k++)journeyTick(random,other,.1);
 }
});

test('Music writes new terrain, leaving old ridges intact with bounded spatial and audio history',()=>{
 const p={width:1600,height:900},s={world:4};
 const world=new Function('p','a','s',source.slice(0,source.indexOf('const mode=cut?.mode'))+
  'pruneNotes();return {ridge,note,archive,distance};');
 const draw=bass=>world(p,{dt:.1,analysisDt:.1,seed:1337,bass,presetParams:{journey:{stay:'infinite'}}},s);
 const first=draw(0);
 const reference=first.ridge(0,1);
 for(let j=0;j<50;j++)draw(j%4===0?.98:.77);
 const after=draw(.82);
 assert.equal(after.ridge(0,1),reference);
 const quiet=world(p,{dt:.1,seed:1337},{world:4});
 assert.notEqual(after.ridge(1900,1),quiet.ridge(1900,1));
 assert.ok(after.note(12,4).growth>.4);
 for(let j=0;j<2700;j++){
  const w=draw(.17);
  w.note(Math.floor(w.distance*.91/226),4);
  w.ridge(w.distance*.191,1);
 }
 assert.equal(s.score.count,720);
 assert.ok(s.layers.notes.every(map=>map.size<34));
});

test('Pace follows sustained intensity in real audio time, ignoring isolated attacks and brief dips',()=>{
 for(const fps of [24,60,120]){
  const s={},journey={world:'jade',travel:'hold'};
  function play(seconds,level){
   for(let i=0;i<Math.round(fps*seconds);i++){
    tick(s,.75/fps,{analysisDt:1/fps,bass:level,mid:level,rhythm:{energy:level},presetParams:{journey}});
   }
   return s.walk.pace.mode;
  }
  assert.equal(play(4,0),'walk');
  assert.ok(s.look>.35);
  assert.equal(play(.25,1),'walk');
  assert.equal(play(3,.5),'walk');
  assert.equal(play(.25,1),'walk');
  assert.equal(play(3,.94),'run');
  assert.equal(play(.25,.62),'run');
  assert.equal(play(3,.45),'walk');
  assert.equal(play(4,.07),'walk');
  assert.equal(s.walk.pace.calm,true);
  const before={...s.walk.pace};
  tick(s,0,{analysisDt:2,bass:1,mid:1});
  assert.deepEqual(s.walk.pace,before);
 }
});

test('The player music multiplier cannot slow down a walk or a manual run',()=>{
 // The host has already scaled dt by both rhythm.speed and visual speed.
 // Compare elapsed steps and displacement, not just the selected mode.
 const measure=(world,pace,speed,visual=1,bpm=0)=>{
  const s={},journey={world,pace,travel:'hold'},rhythm={speed,bpm,confidence:bpm?1:0};
  let step,start;
  for(let i=1;i<=8*30;i++){
   const frame=tick(s,visual*speed/30,{analysisDt:1/30,rhythm,presetParams:{journey}});
   if(i===4*30){step=s.walk.index+s.walk.u;start=frame.position;}
  }
  return {mode:s.walk.pace.mode,cadence:(s.walk.index+s.walk.u-step)/4,speed:(s.lastPosition-start)/4};
 };
 for(const world of ['salina','bruma','bosque','forja','dunas','jade','frente','orbita','neon','abissal','dobras']){
  for(const pace of ['music','run']){
   const normal=measure(world,pace,1);
   assert.equal(normal.mode,pace==='music'?'walk':'run');
   for(const speed of [.68,1.55]){
    const actual=measure(world,pace,speed);
    assert.ok(Math.abs(actual.cadence-normal.cadence)<.001,world);
    assert.ok(Math.abs(actual.speed-normal.speed)<.01,world);
   }
  }
 }
 assert.ok(measure('salina','music',.68).cadence>1.7);
 assert.ok(measure('salina','run',.68).cadence>3.3);
 assert.ok(measure('salina','run',.68,.5).cadence<1.71);
 assert.ok(measure('salina','run',.68,1.5).cadence>5);
 assert.ok(measure('salina','music',.85,1,156).cadence>1.7);
 assert.ok(Math.abs(measure('salina','music',1.25,1,120).cadence-2)<.01);
 assert.ok(measure('salina','slow',.68).cadence<1.2);
});

test('Automatic travel keeps moving through every scheduled rest and load shift',()=>{
 const fps=30;
 for(let world=0;world<12;world++){
  const s={world},journey={travel:'hold',pace:'music',action:'auto'};
  const presetParams=world===8?{journey,factory:{events:0}}:{journey};
  const a={analysisDt:1/fps,rhythm:{speed:.68},presetParams};
  let last=0;
  for(let i=0;i<42*fps;i++){
   const k=tick(s,.68/fps,a);
   if(i>fps){
    assert.ok(!s.walk.rest&&k.position>last,k.id+' at '+s.age);
    if(world!==8)assert.ok(k.stepRate>=1.34,k.id+' at '+s.age);
   }
   last=k.position;
  }
  assert.ok(Math.abs(s.time-42)<1e-7);
 }
});

test('Scene motion keeps manual speed through quiet and loud passages, even without the traveler',()=>{
 for(const traveler of ['0','1'])for(const visual of [.45,1,1.5]){
  const s={},journey={world:'salina',travel:'hold',traveler};
  for(let i=0;i<900;i++){
   const speed=i<240?.68:i<600?1.55:.71;
   const rhythm={speed,energy:speed>1?1:.05};
   const k=tick(s,visual*speed/30,{analysisDt:1/30,rhythm,bass:rhythm.energy,mid:rhythm.energy,presetParams:{journey}});
   assert.ok(Math.abs(s.time-(i+1)*visual/30)<1e-7);
   assert.ok(!s.walk.rest&&k.stepRate>1.45);
  }
  const before=[s.distance,s.time,s.wave,s.wind];
  tick(s,0,{analysisDt:.1,rhythm:{speed:.68},presetParams:{journey}});
  assert.deepEqual([s.distance,s.time,s.wave,s.wind],before);
 }
});

test('Manual gait changes preserve stance, joint reach and the airborne phase across loads',()=>{
 for(const world of ['jade','dunas','orbita','fabrica']){
  const s={age:13},journey={world,travel:'hold'};
  let previous;
  for(const pace of ['slow','walk','run','slow']){
   journey.pace=pace;
   let air=0;
   for(let i=0;i<480;i++){
    const k=tick(s,1/120,{bass:pace==='run'?0:1,mid:1,presetParams:{journey}});
    assert.equal(s.walk.pace.mode,pace);
    for(const [foot,side] of [[k.near,1],[k.far,-1]]){
     assert.ok(Math.hypot(k.hipX+side*k.hipTurn-foot.x,k.hipY-foot.y)<=115.001);
     const pivot=foot.angle<0?-9:23;
     const bottom=foot.y+pivot*Math.sin(foot.angle)+12*Math.cos(foot.angle);
     assert.ok(Math.abs(bottom+foot.clearance)<1e-6&&bottom<1e-6);
     if(foot===k.front&&Math.abs(bottom)<1e-7){
      const contact=k.position+foot.x+pivot*Math.cos(foot.angle)-12*Math.sin(foot.angle);
      assert.ok(Math.abs(contact-s.walk.front-pivot)<1e-5);
     }
    }
    if(previous){
     // A frame spanning heel strike can cover parts of two different strides.
     // Check the shared boundary and the physical limit for this frame's rate.
     if(k.step!==previous.step)assert.equal(k.start,previous.end);
     const span=Math.max(k.end-k.start,previous.end-previous.start);
     const delta=k.position-previous.position;
     assert.ok(delta>=0&&delta<=span*k.stepRate/120+1e-7);
     assert.ok(k.stepRate<=3.5*Math.max(1,s.traction)**.83);
     for(const side of ['near','far']){
      assert.ok(Math.hypot(k[side].x-previous[side].x,k[side].y-previous[side].y)<14);
     }
    }
    if(i>300&&Math.min(k.near.clearance,k.far.clearance)>2)air++;
    previous=k;
   }
   assert.equal(air>0,pace==='run');
   if(pace==='run')assert.ok(s.walk.cadence>2.1&&!s.walk.rest);
   if(pace==='slow')assert.ok(s.walk.cadence<1.2);
  }
 }
});

test('Journey options reject invalid links and keep selected route order',()=>{
 const settings=require('node:fs').readFileSync(require.resolve('../preset-settings.js'),'utf8');
 const options=new Function(settings.slice(settings.indexOf(' const worlds={bruma:'),settings.indexOf(' function journeyControls'))+'return journeyOptions;')();
 assert.equal(options({pace:'run'}).pace,'run');
 assert.equal(options({pace:'run'},new URLSearchParams('pace=slow')).pace,'slow');
 assert.equal(options({},new URLSearchParams('pace=unknown')).pace,'music');
 const current=options({world:'frente'},new URLSearchParams('stay=999&travel=custom&traveler=0&journey-route=jade,fabrica,jade,nope'));
 assert.deepEqual(current,{world:'frente',travel:'custom',stay:'music',pace:'music',traveler:'0',character:'male',action:'auto','journey-route':'jade,fabrica'});
});

const terrain=new Function('p','a','s',source.slice(0,source.indexOf('const mode=cut?.mode'))+
 'return {ridge,footprint,estuaryPlan,planeX,planes,contact,audit,wet};');

test('Every chapter can pull back and track close without shifting a road contact',()=>{
 const view=new Function('p','a','s',source.slice(0,source.indexOf('const mode=cut?.mode'))+
  'return {camera,center,W,ground,roadU,scale};');
 for(let world=0;world<12;world++)for(const [width,height] of [[1600,900],[390,844]]){
  const s={world,distance:721},p={width,height};
  const render=(age,reducedMotion=false)=>{
   s.age=age;
   return view(p,{dt:0,reducedMotion},s);
  };
  const first=render(0);
  let previous=first.camera.road;
  for(let age=0;age<=40;age+=.25){
   const {camera,center,W,ground,roadU,scale}=render(age);
   const {road,land}=camera;
   const x=road.tx+center*road.z,y=road.ty+ground*road.z;
   assert.equal(roadU,first.roadU);
   assert.ok(Math.abs(road.tx+(roadU-s.distance+W*.5)*road.z-x)<1e-6);
   assert.ok(x>70*scale*road.z&&x<W-70*scale*road.z);
   assert.ok(y>255*road.z*scale&&y<850);
   assert.ok(land.tx<=.001&&land.tx+land.z*W>=W-.001&&land.ty<=.001);
   assert.ok(Math.abs(road.z-previous.z)<.12);
   previous=road;
  }
  const close=render(16).camera;
  assert.ok(close.road.z>first.camera.road.z*(width>height?2:1.25));
  assert.ok(close.land.z<close.road.z||width<height);
  assert.deepEqual(render(0,true).camera,render(16,true).camera);
 }
});

test('Every plane joins across strips and remains registered while the camera moves',()=>{
 for(const seed of [1337,797,567])for(let world=0;world<9;world++){
  const s={world,distance:-814},p={width:1600,height:900},a={dt:0,seed};
  const start=terrain(p,a,s);
  s.distance+=42;
  const end=terrain(p,a,s);
  assert.equal(end.wet,[0,1,4,5,7].includes(world));
  for(let level=0;level<5;level++){
   assert.ok(Math.abs(end.planeX(level)-start.planeX(level)-42*start.planes[level])<1e-8);
   for(let x=-3072;x<=3072;x+=768){
    const y=end.ridge(x,level);
    assert.ok(Number.isFinite(y)&&y<700);
    assert.ok(Math.abs(end.ridge(x-.0001,level)-end.ridge(x+.0001,level))<.05);
    const base=end.footprint(x,130,level);
    for(let u=x-65;u<=x+65;u+=5){
     const h=end.ridge(u,level);
     assert.ok(h>=base.high-1e-7&&h<=base.low+1e-7);
    }
   }
  }
 }
});

test('Bridge spans end on both approaches and the whole crossing fits its tile',()=>{
 for(const seed of [0,1337,98765]){
  const {estuaryPlan}=terrain({width:1280,height:720},{seed,dt:0},{world:4});
  for(let i=-20;i<=20;i++){
   const plan=estuaryPlan(i);
   if(plan.kind==='shrine')continue;
   assert.equal(plan.arches*plan.span,plan.half*2);
   assert.ok(plan.road>plan.half+300&&plan.road+37<750);
   assert.ok(estuaryPlan(i+1).u-plan.u>1500);
  }
 }
});

test('Terrain diagnostics flag bad contacts and incompatible scenery only when enabled',()=>{
 const p={width:1600,height:900},s={world:3};
 assert.equal(terrain(p,{dt:0},s).audit,null);
 const {contact,audit}=terrain(p,{dt:0,debugTerrain:true},s);
 contact('rock',0,4,670,35,675);
 assert.equal(audit.errors.length,0);
 contact('rock',10,4,670,35,658);
 contact('pier',20,3,620,27,629,['jade']);
 contact('rock',30,4,NaN,35,675);
 assert.deepEqual(audit.errors.map(e=>e.message),['gap below base','wrong biome','invalid geometry']);
});


test('New worlds are free journeys and support direct selection, manual and custom travel',()=>{
 const names=['salina','abissal','dobras'];
 for(const [i,name] of names.entries()){
  const s={};
  const trip={world:name,travel:'hold',traveler:'0'};
  const first=journeyTick(s,trip);
  assert.equal(s.world,9+i);
  assert.equal(first.free,1);
  assert.equal(first.pack+first.pull+first.push,0);
  const initial=s.distance;
  for(let j=0;j<100;j++)journeyTick(s,trip,.1);
  assert.equal(s.world,9+i);
  assert.ok(s.distance>initial);
  assert.ok(!s.cut);
 }
 const s={},trip={world:'salina',travel:'custom',stay:'30','journey-route':'salina,abissal,dobras'};
 journeyTick(s,trip);
 for(const target of [10,11,9]){
  journeyTick(s,trip,.1,{mouse:{clicked:true}});
  assert.equal(s.cut.target,target);
  for(let j=0;j<25;j++)journeyTick(s,trip,.1);
  assert.equal(s.world,target);
 }
});

test('Journey controls accept the three new world names in selections and routes',()=>{
 const settings=require('node:fs').readFileSync(require.resolve('../preset-settings.js'),'utf8');
 const options=new Function(settings.slice(settings.indexOf(' const worlds={bruma:'),settings.indexOf(' function journeyControls'))+'return journeyOptions;')();
 for(const world of ['salina','abissal','dobras']){
  const current=options({},new URLSearchParams(`world=${world}&travel=custom&stay=30&traveler=0&journey-route=salina,abissal,dobras`));
  assert.equal(current.world,world);
  assert.equal(current.travel,'custom');
  assert.equal(current.traveler,'0');
  assert.equal(current['journey-route'],'salina,abissal,dobras');
 }
});

const expeditionGeometry=new Function('p','a','s',source.slice(0,source.indexOf('const mode=cut?.mode'))+
 'return {tailSpine,whalePass,saltProfile,paperPlot,districts,saltWaves,position,center,scale,front};');

test('A swimming stroke bends the tail without stretching it, and the glide reduces amplitude',()=>{
 const {tailSpine}=expeditionGeometry({width:1600,height:900},{dt:0},{world:10});
 const excursion=drive=>{
  let peak=0;
  for(let i=0;i<100;i++){
   const chain=tailSpine(i*Math.PI/50,drive);
   for(let j=1;j<chain.length;j++){
    const a=chain[j-1],b=chain[j];
    assert.ok(Math.abs(Math.hypot(a.x-b.x,a.y-b.y)-22)<1e-6);
    assert.ok(b.x<a.x&&b.half<=a.half);
   }
   peak=Math.max(peak,Math.abs(chain.at(-1).y));
  }
  return peak;
 };
 assert.ok(excursion(1)>2*excursion(.28));
});

test('Whale passes reverse only beyond the frame and freeze on pause',()=>{
 for(const width of [414,1600,2100]){
  const p={width,height:900},s={world:10},journey={travel:'hold'};
  const draw=dt=>expeditionGeometry(p,{dt,presetParams:{journey}},s).whalePass();
  let last=draw(0),changes=0;
  for(let i=0;i<1500;i++){
   const pose=draw(.1);
   if(last.direction!==pose.direction){
    changes++;
    assert.ok([last,pose].every(q=>q.x+700*q.z<0||q.x-700*q.z>width));
   }else assert.ok(Math.abs(last.x-pose.x)<14);
   last=pose;
  }
  assert.ok(changes>=2);
  assert.deepEqual(draw(0),last);
 }
});

test('Salina ripples follow heel strikes, stay in the lake and settle at rest',()=>{
 for(const fps of [24,60,120]){
  const s={world:9},p={width:1280,height:720};
  const journey={world:'salina',travel:'hold',pace:'music'};
  const tick=(dt=1/fps,signal={})=>expeditionGeometry(p,{dt,...signal,presetParams:{journey}},s);
  let frame=tick();
  while(s.walk.index<1)frame=tick();
  const heel=frame.front.heel;
  const hit=frame.saltWaves().at(-1);
  assert.ok(hit.age>=0&&hit.age<1/fps);
  assert.equal(hit.echo,0);
  assert.equal(hit.x,frame.center+(heel-frame.position)*frame.scale);
  // A musical accent between steps must not send another wave.
  frame=tick(1/fps,{bass:1});
  for(let i=0;i<fps*.22;i++)frame=tick();
  const waves=frame.saltWaves(),[main,echo]=waves.slice(-2);
  assert.equal(waves.filter(w=>!w.echo).length,2);
  assert.equal(main.x,frame.center+(heel-frame.position)*frame.scale);
  assert.ok(main.x<hit.x&&main.radius>hit.radius);
  assert.ok(echo.echo&&echo.radius<main.radius&&echo.alpha<main.alpha);
  assert.deepEqual(tick(0).saltWaves(),waves);
  while(s.walk.index<2)frame=tick();
  assert.equal(frame.saltWaves().at(-1).side,-hit.side);
  journey.pace='slow';s.age=24.1;
  for(let i=0;i<fps*4.6;i++)frame=tick();
  assert.ok(s.walk.rest);
  assert.deepEqual(frame.saltWaves(),[]);
  journey.traveler='0';
  assert.deepEqual(tick(1/fps,{bass:1}).saltWaves(),[]);
 }
});

test('Salt formations keep a continuous roof above every opening and stay within their plate',()=>{
 for(const seed of [1,1337,797,567,19381]){
  const {saltProfile}=expeditionGeometry({width:1600,height:900},{dt:0,seed},{world:9});
  const families=new Set();
  for(let i=-12;i<12;i++){
   const {family,profile,width,windows,opening}=saltProfile(i*3+1,{mass:i%2===0?1:0});
   families.add(family);
   assert.equal(profile(width),0);assert.equal(profile(-width),0);
   for(let u=-320;u<=320;u+=2)assert.ok(profile(u)>=0&&profile(u)<432);
   for(const a of windows)for(let j=0;j<=100;j++){
    const [u,v]=opening(a,j);
    assert.ok(profile(u)+v>8);
   }
  }
  assert.equal(families.size,4);
 }
});

test('Roof clearances use the actual seeded lot centres, including across block boundaries',()=>{
 const styles=new Set();
 for(const seed of [1,1337,567,797]){
  const geometry=expeditionGeometry({width:1920,height:900},{dt:0,seed},{world:11});
  let previous;
  geometry.districts(3,138,3600,2261,(x,u,r,m,k,i)=>{
   const plot=geometry.paperPlot(i,m);
   if(!plot.tree&&!plot.park)styles.add(plot.type);
   if(previous)assert.ok(u-previous.u>=(plot.w+previous.w)/2+21.99);
   previous={u,w:plot.w};
  });
 }
 assert.equal(styles.size,6);
});
// The old per-frame limits are expressed in dirt-road units. Only the factory
// has a surface multiplier, with a hard ceiling of 1.5 on refined concrete.
const factoryFrame=new Function('p','a','s',source.slice(0,source.indexOf('const mode=cut?.mode'))+
 'return {id,roadU,night,position,strideBoost,lane,pavement,district,fight,collision,crossingAt,scale,center,W,camera,feed,product,recipeAt,batchTiming,outputPose,roofTarget,inserterPose,transferFlight,provider,requester,pavementSpeed,seam,spill,hillY,nearPass,crossingView};');
function factoryStep(s,dt=1/60,options={},extra={}){
 return factoryFrame({width:1280,height:720},{dt,presetParams:{factory:options},...extra},s);
}

test('Direct factory stays on its own route and uses the paving under the boots',()=>{
 const s={},first=factoryStep(s,0);
 assert.equal(first.id,'fabrica');
 assert.equal(first.roadU,0);
 const terrain=new Set(),regions=new Set();
 for(let i=0;i<64;i++){
  terrain.add(first.pavement(i*first.lane));regions.add(first.district(i));
 }
 assert.equal(terrain.size,7);
 assert.equal(regions.size,13);
 const speeds=[.7,.85,1,1.3,1.4,1.5,1.5];
 const sampled=new Set();
 for(let i=0;i<64;i++){
  const u=i*first.lane,kind=first.pavement(u);
  if(sampled.has(kind))continue;
  sampled.add(kind);
  const state={distance:u+first.W*.5-first.center,lastPosition:0};
  let k;
  for(let j=0;j<60;j++)k=factoryStep(state,1/60,{},{mouse:{clicked:true}});
  assert.equal(k.id,'fabrica');assert.ok(!state.cut);
  assert.equal(k.pavement(k.roadU),kind);
  assert.ok(Math.abs(k.strideBoost-speeds[kind])<.004);
  assert.ok(Math.abs(k.roadU-u-k.scale*k.position)<1e-7);
 }
 assert.equal(factoryStep({},0,{density:0}).district(0),'forest');
});

test('Held factory visits vary the route once on entry, including after another landscape',()=>{
 const openings=[],orders=new Set();
 let visits=0;
 const journey={world:'fabrica',travel:'hold',pace:'music'};
 const a={seed:1337,presetParams:{journey,nextFactoryTrip:()=>visits++}};
 for(let visit=0;visit<6;visit++){
  const s=visit<3?{}:{edits:2,distance:31700};
  const frame=factoryStep(s,0,{},a);
  const origin=Math.round(frame.roadU/frame.lane);
  const order=k=>Array.from({length:14},(_,i)=>k.district(origin+4*i));
  const districts=order(frame);
  openings.push(districts[0]);orders.add(districts.join());
  assert.equal(new Set(districts).size,13);
  for(const dt of [.1,0,.07])assert.deepEqual(order(factoryStep(s,dt,{},a)),districts);
  assert.equal(visits,visit+1);
 }
 assert.equal(orders.size,6);
 for(let i=0;i<=3;i++)assert.deepEqual(new Set(openings.slice(i,i+3)),new Set(['assembly','mine','forest']));
});

test('Every active crossing has a rail yard, with no drills on either side or train in a mine',()=>{
 for(const visit of [0,1,2,7,97,12801])for(const density of [0,.45,1,3]){
  const s={},a={seed:1337,presetParams:{factory:{density},nextFactoryTrip:()=>visit}};
  const {lane,district,crossingAt,center,W}=factoryStep(s,0,{},a);
  const tracks=new Set();
  let mines=0;
  // Five whole stretches. The opening block spans lots -1 through 2.
  for(let i=-113;i<167;i++){
   const u=crossingAt(i*lane);
   if(Number.isFinite(u))tracks.add(Math.round(u/lane));
   if(district(i)!=='mine')continue;
   mines++;
   s.distance=i*lane+W*.5-center;
   assert.equal(factoryStep(s,0,{},a).crossingView(),null);
   assert.ok(!s.works.danger);
  }
  for(const i of tracks){
   for(let j=-1;j<=2;j++)assert.equal(district(i+j),'rail');
   for(let j=-5;j<=6;j++)assert.notEqual(district(i+j),'mine');
  }
  if(density===0)assert.equal(tracks.size,0);
  if(density===1){
   assert.ok(tracks.size>=10);
   assert.equal(mines,20);
  }
  assert.ok(s.works.route.stretches.size<=3);
 }
});

test('Inserter lifts a matching belt item, drops into the opposite hatch, returns empty',()=>{
 const {feed,inserterPose}=factoryStep({},0);
 for(const i of [-4,0,1,7,13])for(const n of [2,3,135]){
  const item=feed(i,n-1e-8,1),claw=inserterPose(i,n);
  assert.ok(Math.abs(item.x-claw.x)<1e-5&&claw.x<0);
  assert.equal(claw.y+26,600);
  assert.equal(claw.iron,item.iron);
  let releases=0,prev=claw;
  for(let j=1;j<500;j++){
   const pose=inserterPose(i,n+j/500);
   if(pose.carrying)assert.equal(pose.iron,item.iron);
   if(!pose.carrying&&prev.carrying){
    releases++;
    assert.ok(pose.x>0&&pose.drop===1&&pose.gap>claw.gap);
   }
   assert.ok(Math.hypot(pose.x-prev.x,pose.y-prev.y)<4);
   prev=pose;
  }
  assert.equal(releases,1);
  assert.ok(!prev.carrying&&Math.abs(prev.x-claw.x)<.1);
 }
});

test('Bot cargo can only change at the open provider and requester',()=>{
 const {transferFlight,provider,requester}=factoryStep({},0);
 assert.equal(provider.role,'provider');assert.equal(requester.role,'requester');
 for(const slot of [0,1,5]){
  let prev=transferFlight(0,slot),changes=0;
  for(let n=1;n<=1000;n++){
   const f=transferFlight(n/1000,slot);
   if(prev.loaded!==f.loaded){
    const chest=f.loaded?provider:requester;
    assert.equal(f.x,chest.x);assert.equal(f.y+26,chest.y);
    assert.equal(f.loaded?f.sourceOpen:f.targetOpen,1);
    changes++;
   }
   assert.ok(Math.hypot(f.x-prev.x,f.y-prev.y)<6);
   prev=f;
  }
  assert.equal(changes,2);assert.equal(prev.loaded,false);
 }
});

test('Pavement speed blends at the visible seam and spills leave uninterrupted stretches',()=>{
 const {pavementSpeed,pavement,lane,seam,spill,crossingAt,hillY}=factoryStep({},0);
 const speeds=[.7,.85,1,1.3,1.4,1.5,1.5];
 let previous=-Infinity,count=0;
 for(let i=-64;i<64;i++){
  const edge=(i+.5)*lane,left=speeds[pavement(i*lane)],right=speeds[pavement((i+1)*lane)];
  for(const [dx,expected] of [[-seam,left],[0,(left+right)/2],[seam,right]])
   assert.ok(Math.abs(pavementSpeed(edge+dx)-expected)<1e-8);
  assert.ok(Math.abs(hillY(i*900-.01)-hillY(i*900+.01))<.01);
  const pile=spill(i);
  if(!pile)continue;
  assert.ok(pile.u-previous>=lane*3.5);
  if(typeof pile.items[0]==='number')assert.ok(pile.items.length<=2);
  else assert.deepEqual(pile.items,['green','blue','red']);
  assert.ok(Math.abs(pile.u-crossingAt(pile.u))>=325);
  assert.deepEqual(spill(i),pile);previous=pile.u;count++;
 }
 assert.ok(count>0&&count<128);
});

test('Three circuit colors stay together at construction and science sites',()=>{
 const s={},options={seed:1337};
 const {lane,spill,district}=factoryStep(s,0,{},options);
 const zones=new Set();
 for(let i=0;i<64;i++){
  const pile=spill(i);
  if(!pile)continue;
  const zone=district(Math.round(pile.u/lane));
  if(!['construction','science'].includes(zone)){
   assert.ok(pile.items.every(Number.isInteger));
   continue;
  }
  zones.add(zone);
  assert.deepEqual(pile.items,['green','blue','red']);
  assert.deepEqual(factoryStep(s,.07,{},options).spill(i),pile);
 }
 assert.deepEqual(zones,new Set(['construction','science']));
 assert.equal(factoryStep({},0,{density:0},options).spill(0),null);
});

test('Close passes enter and leave offscreen, pause and respect reduced motion',()=>{
 const s={},k=factoryStep(s,0);
 const samples=Array.from({length:2900},(_,i)=>k.nearPass(i/100)).filter(Boolean);
 assert.ok(samples.length>0&&samples.length<200);
 assert.ok(samples[0].x>k.W&&samples.at(-1).x<0);
 for(let j=1;j<samples.length;j++)assert.ok(samples[j].x<samples[j-1].x);
 s.works.nearTime=8.8;
 factoryStep(s,0);assert.equal(s.works.nearTime,8.8);
 assert.equal(factoryStep({},0,{}, {reducedMotion:true}).nearPass(8.8),null);
 assert.equal(factoryStep({},0,{attacks:0}).nearPass(8.8),null);
});


test('Both weapons are used, pause freezes attacks, remains stay at the kill site',()=>{
 const s={},weapons=[],seen=new Set();
 for(let i=0;i<1100;i++){
  const k=factoryStep(s,1/30,{attacks:3});
  if(k.fight&&!seen.has(s.works.shots)){
   seen.add(s.works.shots);weapons.push(k.fight.laser);
   const held=factoryStep(s,0,{attacks:3});
   assert.equal(held.fight.age,k.fight.age);
   assert.equal(held.fight.range,k.fight.range);
  }
  const corpse=s.works.remains[0];
  if(corpse){
   const u=corpse.u;factoryStep(s,0,{attacks:3});assert.equal(corpse.u,u);
  }
  assert.ok(s.works.remains.length<=5);
 }
 assert.deepEqual(weapons.slice(0,2),[false,true]);
 assert.equal(factoryStep(s,.03,{attacks:0}).fight,null);
});

test('Construction halls enter fully drawn and never acquire a camera-relative clip',()=>{
 const inspect=new Function('p','a','s','check',source.slice(0,source.indexOf('const mode=cut?.mode'))+
  'const draw=foundry; foundry=(i,...args)=>{check(i);draw(i,...args)};woodland=()=>{};productionLine();');
 const stack=[],noop=()=>{},g={addColorStop:noop};
 let clipped=false,halls=0;
 const ctx=new Proxy({createLinearGradient:()=>g,createRadialGradient:()=>g,
  save(){stack.push(clipped)},restore(){clipped=stack.pop()},clip(){clipped=true}},
  {get:(obj,key)=>obj[key]??noop});
 const {district}=factoryStep({},0);
 const station=Array.from({length:64},(_,i)=>i).find(i=>district(i)==='construction');
 assert.ok(Number.isInteger(station));
 for(const x of [1410,1150,805,400]){
  const distance=(station*440+800-x)/.62;
  inspect({width:1600,height:900,drawingContext:ctx},{dt:0,presetParams:{factory:{}}},{distance},i=>{
   if(i===station){assert.equal(clipped,false);halls++;}
  });
  assert.equal(stack.length,0);
 }
 assert.equal(halls,4);
});

test('Both weapons engage fully visible targets at long range and keep the next bug in motion',()=>{
 for(const [width,height] of [[1280,720],[1920,810],[390,844]]){
  for(const age of [0,8,16,28])for(const action of ['auto','push','pull'])for(const [kind,size] of [1,1.28,1.08,1.64].entries()){
   const s={age},frame=()=>factoryFrame({width,height},{dt:0,presetParams:{factory:{},journey:{action}}},s);
   frame();
   const wave=s.works.wave={age:.68,kind,size,count:kind===3?1:2,laser:!!(kind%2)};
   const {center,W,fight,scale,camera:{road}}=frame();
   assert.equal(fight.lift,1);
   assert.equal(fight.power,1);
   assert.ok(road.tx+road.z*(center+fight.range+96*fight.size)<W);
   assert.ok(center+fight.rangeAt(fight.first,0)-96*fight.size>road.right);
   if(wave.count>1)assert.ok(center+fight.rangeAt(fight.first+.64,1)-96*fight.size>road.right);
   const stop=fight.rangeAt(0,0);
   assert.ok(stop>=.6*(W-center));
   if(action==='auto')assert.ok(stop>.39*W&&stop*road.z>.39*W);
   if(action==='push')assert.ok(stop-96*fight.size>scale*249);
   if(width===1280&&kind===0)assert.ok(stop>3*185);
   assert.ok(fight.range>stop);
   if(wave.count===1)continue;
   wave.age=fight.first-.0001;
   const before=frame().fight;
   const next=before.rangeAt(before.left+.64,1);
   assert.ok(next-before.range>=183*before.size);
   wave.age=fight.first+.0001;
   const after=frame().fight;
   assert.equal(after.dead,1);
   assert.ok(after.range<next&&next-after.range<1);
   assert.ok(Math.abs(s.works.remains[0].u-frame().roadU-stop)<.001);
  }
 }
});

test('Each lethal hit starts one world-anchored burst and a pause preserves it',()=>{
 const s={};factoryStep(s,0);
 s.works.wave={age:2.01,kind:2,size:1.1,count:2,range:940,laser:true};
 const frame=factoryStep(s,.04);
 assert.equal(frame.fight.dead,1);
 const [first]=s.works.remains;
 assert.ok(Math.abs(s.time-first.time-.02)<1e-8);
 const snapshot={...first};
 for(let i=0;i<8;i++)factoryStep(s,0);
 assert.deepEqual(s.works.remains,[snapshot]);
 for(let i=0;i<40;i++)factoryStep(s);
 assert.equal(s.works.remains.length,2);
 assert.ok(Math.abs(s.works.remains[1].time-first.time-.64)<1e-8);
 for(let i=0;i<120;i++)factoryStep(s);
 assert.deepEqual(s.works.remains,[]);
});

test('First crossing puts the engineer on the rails before the cab reaches the road',()=>{
 for(const fps of [24,60,120]){
  const s={},k=factoryStep(s,0),u=k.crossingAt(0);
  s.distance=u+k.W*.5-k.center-305;
  let onTrack=false,contact=false;
  for(let i=0;i<fps*5;i++){
   const frame=factoryStep(s,1/fps),v=frame.crossingView();
   const depth=v.depth(v.clock);
   if(v.px(1,-65)<frame.center&&v.px(1,65)>frame.center){
    if(frame.collision){
     assert.equal(v.clock,0);assert.equal(depth,1);
     assert.ok(onTrack);contact=true;break;
    }
    assert.ok(v.clock<0&&depth<1);onTrack=true;
   }
  }
  assert.ok(contact);
 }
 const s={},k=factoryStep(s,0);
 s.distance=k.crossingAt(0)+k.W*.5-k.center-90;
 assert.equal(factoryStep(s,.01,{events:0}).crossingView().clock,null);
 s.works.nextCrash=500;
 assert.equal(factoryStep(s,.01).crossingView().clock,null);
});


test('A crash relocates once before rebuilding in the next district',()=>{
 const s={},k=factoryStep(s,0),rail=k.crossingAt(0);
 s.distance=rail+k.W*.5-k.center-1200;
 s.works.elapsed=600;
 let frame;
 for(let i=0;i<720&&!s.works.collision;i++)frame=factoryStep(s);
 assert.ok(s.works.collision);
 assert.ok(Math.abs(frame.roadU-rail)<8);
 const impact=frame.roadU;
 for(let i=0;i<90;i++)assert.equal(factoryStep(s).roadU,impact);
 for(let i=0;i<30;i++)frame=factoryStep(s);
 const spawn=frame.roadU;
 assert.ok(spawn-impact>3*k.lane);
 assert.notEqual(frame.district(Math.round(spawn/k.lane)),'rail');
 for(let i=0;i<90;i++)assert.equal(factoryStep(s).roadU,spawn);
 const age=s.works.collision.age;
 factoryStep(s,0);
 assert.equal(s.works.collision.age,age);
 for(let i=0;i<30;i++)frame=factoryStep(s);
 assert.ok(frame.roadU>spawn&&frame.roadU-spawn<130);
 assert.ok(!s.works.collision);
 assert.ok(s.works.nextCrash-s.works.elapsed>470);
});

test('Factory day uses wall time and disabled events never arm a crossing',()=>{
 const s={};
 factoryStep(s,0);
 s.works.elapsed=1000;s.works.day=.5;
 assert.equal(factoryStep(s,.04,{cycle:0,events:0}).night,1);
 assert.equal(s.works.day,.5);assert.equal(s.works.elapsed,1000);
 factoryStep(s,.01,{cycle:2,events:0},{analysisDt:.1});
 assert.ok(Math.abs(s.works.day-.5-.2/480)<1e-9);
 assert.equal(s.works.danger,null);
});
