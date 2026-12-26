const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const read=id=>fs.readFileSync(require.resolve('../presets/'+id+'.js'),'utf8');

// The score is exercised without a DOM. The browser suite checks the real
// compiled shaders and the GL limits of these same batches.
function scene(id,options={}){
 const draw=new Function('p','a','s',read(id)+'\n'+read('tide-mesh')+
  (id==='quinta-fundicao'?'\n'+read('foundry-realms')+'\n'+read('foundry-atlas')+'\n'+read('foundry-workshop')+'\n'+read('foundry-sound')+'\n'+read('foundry-home')+'\n'+read('foundry-outdoors'):''));
 let now=0;
 const poses=[];
 const s={mesh:{batches:Array.from({length:23},()=>({add(){}})),
  render(p,a,score,pose){poses.push(pose);}}};
 const step=(bass=0,mid=0,treble=0,extra={})=>{
  now+=.05;
  draw({width:640,height:360},{time:now,analysisTime:now,dt:.05,analysisDt:.05,
   level:Math.max(bass,mid,treble),bass,mid,treble,presetParams:options,
   rhythm:{speed:1,confidence:0,energy:.16},...extra},s);
 };
 return {s,poses,step};
}

test('Cais: equal-energy spectra choose different passages without a second tempo gain',()=>{
 const a=scene('cais-de-uma-lasca'),b=scene('cais-de-uma-lasca'),c=scene('cais-de-uma-lasca');
 for(let i=0;i<192;i++){
  a.step(.45,.09,.025);
  b.step(.025,.09,.45);
  c.step(.45,.09,.025,{rhythm:{speed:1.55,confidence:1,bpm:152,energy:.16}});
 }
 assert.equal(a.s.route[1].side,-1);
 assert.equal(b.s.route[1].side,1);
 assert.deepEqual(a.poses,c.poses);
 assert.equal(a.s.z,b.s.z);
});

test('Cais: reduced motion anchors the eye while a fragment continues',()=>{
 const {s,step,poses}=scene('cais-de-uma-lasca');
 for(let i=0;i<65;i++)step(.38,.12,.07,{reducedMotion:true});
 assert.ok(s.fall[0].life>1);
 assert.ok(poses.every(p=>p.every((v,i)=>v===poses[0][i])));
});

test('Fundição: anchored view, finite queue, sustain distinct from a flat bed',()=>{
 const a=scene('quinta-fundicao',{descent:0}),b=scene('quinta-fundicao');
 for(let i=0;i<310;i++){
  a.step(.039,.093,.025);
  b.step(.30,.31,.299);
 }
 assert.equal(a.s.depth,0);
 assert.ok(a.s.count>=3&&a.s.events.some(e=>e.clean));
 assert.ok(b.s.count<=1);
 // pose.y carries bass pressure. Bank, focal length and camera offset stay fixed.
 assert.ok(a.poses.every(p=>[0,2,3].every(i=>p[i]===a.poses[0][i])));
 assert.ok(a.poses.some(p=>p[1]>0));
 for(let i=0;i<315;i++)a.step();
 assert.equal(a.s.events.length,0);
});

test('Fundição: ten prepared mouths survive successive crossings',()=>{
 const {s,step}=scene('quinta-fundicao');
 let crossings=0;
 for(let i=0;i<4800&&crossings<12;i++){
  const root=s.root,depth=s.depth,route=s.route?.slice();
  step(.22,.12,.08);
  assert.equal(s.route.length,10);
  assert.equal(s.target,s.route[0]);
  assert.ok(s.route.every(q=>Array.isArray(q.children)&&q.children.length===q.n));
  if(root&&s.depth!==depth){
   assert.equal(s.root,route[0]);
   assert.deepEqual(s.route.slice(0,9),route.slice(1));
   crossings++;
  }
 }
 assert.equal(crossings,12);
});

test('Fundição: silence advances continuously and local zoom changes within each generation',()=>{
 const {s,step}=scene('quinta-fundicao');
 let previous=-1,local,depth,crossings=0;
 for(let i=0;i<1800;i++){
  step();
  const progress=s.depth+s.travel;
  assert.ok(progress>previous);
  if(i>0&&s.depth===depth)assert.ok(s.frame[3]<local);
  if(i>0&&s.depth!==depth)crossings++;
  previous=progress;local=s.frame[3];depth=s.depth;
 }
 assert.ok(crossings>=3);
});

test('Fundição: camera starts off axis, children have depth and rotor spins in reverse',()=>{
 const {s,step}=scene('quinta-fundicao');
 step(0,0,0,{reducedMotion:true});
 assert.equal(s.route.length,10);
 assert.ok(Math.hypot(s.frame[0],s.frame[1])>.08);
 for(const child of s.root.children){
  const z=child.z;
  assert.ok(z>=3.15-.12-1e-6&&z<=4.35+.12+1e-6);
 }
 const rotor=s.rotor;
 step(0,0,0,{reducedMotion:true});
 assert.ok(s.rotor<rotor&&Math.abs(s.rotor)>Math.abs(rotor));
});

test('Fundição: shuffle from the first world, ignoring old fixed selections',()=>{
 const first=new Set();
 const all=Array.from({length:82},(_,i)=>i+1);
 for(const seed of [1337,207,202]){
  const {s,step}=scene('quinta-fundicao',{world:17});
  const draw=()=>step(0,0,0,{reducedMotion:true,seed});
  draw();
  first.add(s.root.world);
  const destinations=[s.root.world,...s.route.map(q=>q.world)];
  while(destinations.length<2*all.length){
   s.travel=1;draw();
   assert.equal(s.route.length,10);
   destinations.push(s.route.at(-1).world);
  }
  assert.notEqual(destinations[all.length-1],destinations[all.length]);
  for(const start of [0,all.length]){
   assert.deepEqual(destinations.slice(start,start+all.length).sort((a,b)=>a-b),all);
  }
 }
 assert.ok(first.size>1);
});

test('Fundição: the marked child becomes the root without changing its descendants',()=>{
 const {step,s}=scene('quinta-fundicao',{descent:2,branches:8});
 const counts=new Set(),slots=new Set();
 for(let i=0;i<750;i++){
  const {target,depth}=s;
  step(.22,.12,.08);
  if(s.depth!==depth&&target){
   assert.equal(s.root,target);
   assert.equal(s.root.children.length,target.n);
   counts.add(s.root.n);
   slots.add(target.slot);
  }else if(target)assert.equal(s.target,target);
  assert.ok(s.parents.length<=2);
  assert.ok(s.frame.every(Number.isFinite));
 }
 assert.ok(s.depth>10);
 assert.ok(counts.size>=3&&slots.size>=3);
});

test('Fundição: stable seed, spectral choice, copy limit and reduced motion',()=>{
 const a=scene('quinta-fundicao'),b=scene('quinta-fundicao'),
  c=scene('quinta-fundicao'),d=scene('quinta-fundicao',{branches:3});
 for(let i=0;i<28;i++){
  a.step(.46,.12,.035);b.step(.46,.12,.035);
  c.step(.035,.12,.46);
 }
 assert.equal(a.s.target.id,b.s.target.id);
 assert.notEqual(a.s.target.id,c.s.target.id);
 for(let i=0;i<148;i++)d.step(.32,.12,.025,{reducedMotion:true});
 assert.equal(d.s.depth,0);
 assert.equal(d.s.travel,0);
 assert.equal(d.s.root.n,3);
 assert.ok(d.s.root.children.every(child=>child.n===3));
});

test('Fundição: the camera follows the moving carrier through the change of scale',()=>{
 const {s,step}=scene('quinta-fundicao');
 for(let i=0;i<40;i++)step(.25,.4,.14);
 const freeze=()=>step(.25,.4,.14,{dt:0,analysisDt:0});
 for(let i=0;i<12;i++){
  const next=s.target;
  s.travel=1-1e-9;
  freeze();
  const [x,y,z,zoom]=s.frame;
  const angle=s.gears*next.carrier;
  const centerX=next.x*Math.cos(angle)-next.y*Math.sin(angle);
  const centerY=next.x*Math.sin(angle)+next.y*Math.cos(angle);
  s.travel=1;
  freeze();
  assert.equal(s.root,next);
  const [u,v,w]=s.frame;
  if(s.target.axial)assert.ok(Math.hypot(u,v)<.08);
  else assert.ok(Math.hypot(u,v)>.08);
  assert.ok(Math.abs(x-(centerX+next.r*u))<1e-6);
  assert.ok(Math.abs(y-(centerY+next.r*v))<1e-6);
  assert.ok(Math.abs(z-(next.z+next.r*w))<1e-6);
  assert.ok(Math.abs(zoom-next.r)<1e-6);
 }
});

test('Fundição: optical speed stays continuous through small and full-size mouths',()=>{
 const {s,step}=scene('quinta-fundicao');
 let previous,unit=1,origin=0,small=0;
 for(let j=0;j<2850;j++){
  const target=s.target,depth=s.depth;
  step();
  if(target&&s.depth!==depth){
   origin+=unit*target.z;unit*=target.r;
   if(target.idler)small++;
  }
  const eye=origin+unit*(s.frame[2]-2.08*s.frame[3]);
  let end=origin,scale=unit;
  for(const q of s.route){end+=scale*q.z;scale*=q.r;}
  if(j){
   const rate=Math.log((end-previous)/(end-eye))/.05;
   assert.ok(Math.abs(rate-.344/3)<.001,rate);
  }
  previous=eye;
 }
 assert.ok(small>=2);
});

test('Fundição: spectral attacks travel in opposite directions and can leave the horizon level',()=>{
 const a=scene('quinta-fundicao'),b=scene('quinta-fundicao',{bank:0});
 a.step(.46,.055,.025);b.step(.025,.055,.46);
 assert.equal(a.s.broadcast.reverse,false);
 assert.equal(b.s.broadcast.reverse,true);
 for(let j=1;j<25;j++){
  a.step(.46,.055,.025);b.step(.025,.055,.46);
 }
 assert.ok(a.s.roll<0&&b.s.roll===0);
 assert.ok(Math.abs(a.s.pace-b.s.pace)<1e-6);
});

test('Fundição: station displays follow frequency, attack direction and silence',()=>{
 const low=scene('quinta-fundicao',{descent:0});
 const high=scene('quinta-fundicao',{descent:0});
 const sea=waterRoute(0);
 const treble=scene('quinta-fundicao',{descent:0});
 const bright=new Float32Array(1024);
 bright.fill(.8,440,480);
 treble.step(.5,0,0,{spectrum:bright,binHz:10});
 assert.equal(treble.s.broadcast.reverse,true);
 const spectrum=new Float32Array(1024);
 spectrum[44]=1;
 const panels=[];
 low.s.mesh.batches[21].add=(...v)=>panels.push(v);
 sea.s.mesh.batches[21].add=()=>assert.fail('underwater sign');
 for(let n=0;n<3;n++){
  low.step(.5,0,0,{spectrum,binHz:10,seed:207});
  high.step(0,0,.5);
  sea.step(.5,0,0);
 }
 assert.ok(panels.length>0&&panels.every(v=>v[8]===30));
 assert.ok(panels.some(v=>v[4]>0&&v[7]>0));
 assert.equal(low.s.broadcast.reverse,false);
 assert.equal(high.s.broadcast.reverse,true);
 // 440 Hz falls in the 340–490 Hz bin range at this FFT resolution.
 const expected=(1.24/Math.sqrt(15)-.07)*(1-Math.exp(-.15/.036));
 assert.ok(Math.abs(low.s.stationBands[6]-expected)<1e-6);
 assert.equal(low.s.stationBands[5],0);
 assert.equal(low.s.stationBands[7],0);
 for(let n=0;n<24;n++)low.step(0,0,0,{spectrum,binHz:10,audioMode:'silence'});
 assert.equal(low.s.broadcast,null);
 assert.ok(Math.max(...low.s.stationBands)<.001);
});

test('Fundição: sparse signs, four flybys per LED crossing and no travelling hoops',()=>{
 const {s,step}=scene('quinta-fundicao',{descent:2});
 let signs=[],crossings=0,batches=0;
 s.mesh.batches[21].add=(...v)=>{
  if(signs.at(-1)!==s.depth){
   signs.push(s.depth);
   if(Math.abs(v[9])===1)crossings++;
  }
 };
 s.mesh.batches[14].add=(...v)=>{if(v[8]===17)batches++;};
 for(let n=0;n<212;n++){
  step(0,0,0,{seed:207});
  s.travel=1;
 }
 assert.ok(signs.length>=10&&signs.length<=13);
 assert.equal(crossings,Math.ceil(signs.length/5));
 assert.ok(signs.slice(1).every((id,i)=>id-signs[i]>=17&&id-signs[i]<=23));
 assert.equal(batches,0);
});

test('Fundição: signs use player titles, actual depth, measured FPS and confident BPM',()=>{
 const run=new Function('globalThis',read('foundry-realms')+';return scheduleSign;');
 const player={sequenceTrack:{}};
 const sign=run({avsPlayer:player});
 const state={depth:0,root:{id:1,world:11},signCount:0,nextSign:0};
 const a={sourceName:'Dois sóis.mp3',rhythm:{confidence:.78,bpm:119.8}};
 const tick=()=>{sign(state,a,{dt:1/60},()=>0);return state.sign.label;};
 assert.equal(tick(),'DOIS SÓIS');
 player.currentStation={name:'Rádio Azul'};
 assert.equal(tick(),'RADIO  RÁDIO AZUL');
 state.depth=17;assert.equal(tick(),'FRACTAL LEVEL 018');
 state.depth=34;assert.equal(tick(),'120 BPM');
 state.depth=51;assert.equal(tick(),'TURN IT TO 11!');
 state.depth=68;assert.match(tick(),/AZUL/);
 state.depth=85;assert.equal(tick(),'60 FPS');
 a.rhythm.confidence=.08;state.depth=102;state.signCount=2;
 assert.equal(tick(),'USE HOTKEYS!');
});

// Stage a run of consecutive seas independently of the shuffled itinerary.
function waterRoute(descent){
 const run=scene('quinta-fundicao',{descent});
 run.step(0,0,0,{dt:0,analysisDt:0});
 run.s.travel=0;
 for(const q of [run.s.root,...run.s.route])q.world=29;
 return run;
}

test('Fundição: one water entry and one release for each continuous dive',()=>{
 const {s,step}=waterRoute(1/3);
 let previous=-9,events=[];
 for(let i=0;i<2400&&(s.depth??0)<6;i++){
  step(.23,.04,.14);
  if(s.waterTime!==previous){
   events.push(s.waterDirection);
   previous=s.waterTime;
  }
 }
 assert.equal(s.depth,6);
 assert.deepEqual(events,[1,-1,1,-1,1,-1,1,-1,1,-1,1,-1]);
});

test('Fundição: both water pulses start as the visible surface passes half brightness',()=>{
 for(const descent of [1/3,1,2]){
  const {s,step}=waterRoute(descent);
  let sea,previous,events=[];
  const lenses=[];
  s.mesh.batches[20].add=(...v)=>{if(v[8]===27)lenses.push(v);};
  s.mesh.render=(p,a,score,pose,water)=>{sea=water;};
  for(let i=0;i<280&&events.length<2;i++){
   lenses.length=0;
   const time=s.waterTime;
   step();
   const radius=10/s.frame[3];
   const view=lenses.filter(v=>Math.abs(v[3]-radius)<1e-6);
   if(i&&time!==s.waterTime){
    const direction=sea[3];
    const sheen=list=>list.find(v=>v[4]===direction)?.[5]??0;
    assert.ok(sheen(previous)>.61/2);
    assert.ok(sheen(view)>0&&sheen(view)<=.61/2);
    assert.ok(sea[1]>.98&&sea[2]>=0&&sea[2]<=.05/.68);
    events.push(direction);
   }
   previous=view;
  }
  assert.deepEqual(events,[1,-1]);
 }
});

test('Fundição: the pilot preserves the entrance and exit across the small aperture route',()=>{
 const guide=new Function(read('foundry-atlas')+';return guideBore;')();
 for(const idler of [true,false]){
  const next={z:4,r:idler?.115:.26,idler};
  const fly=z=>guide({id:173},next,.6,0,.57,.01,z,2.08);
  for(const z of [-2.08,4-2.08*next.r]){
   const [x,y]=fly(z);
   assert.ok(Math.hypot(x-.57,y-.01)<1e-9);
  }
  assert.ok(fly(.5)[0]<.4);
 }
});

test('Fundição: the block bed has one wide pillow and the double beds keep two',()=>{
 const fill=new Function(read('foundry-atlas')+'\n'+read('foundry-workshop')+';return fillAtlas;')();
 const beds=[];
 const batches=Array.from({length:23},()=>({add(x,y,z,r,l,w,d,b,tag,k,a,h){
  if((tag===21||tag===36)&&h===-1&&l>w)beds.push({x,y,top:z-r*d,l:r*l,w:r*w,single:tag===36,pillows:[]});
  if(tag===35)beds.at(-1).pillows.push({x,y,z,l:r*l,w:r*w,d:r*d,a});
 }}));
 const q={world:17,id:8,shaft:3.7,angle:.4};
 fill({mesh:{batches},embers:0,t:0,last:-8},{fire:0},q,0,0,0,1,1,600,()=>.5,x=>Math.max(0,Math.min(1,x)),false);
 assert.ok(beds.length>=4);
 for(let i=0;i+4<=beds.length;i+=4)assert.equal(beds.slice(i,i+4).filter(b=>b.single).length,1);
 for(const bed of beds){
  assert.equal(bed.pillows.length,bed.single?1:2);
  bed.pillows.forEach(({x,y,z,l,w,d,a},i)=>{
   const dx=x-bed.x,dy=y-bed.y;
   const along=-dx*Math.cos(a)-dy*Math.sin(a),across=dy*Math.cos(a)-dx*Math.sin(a);
   assert.ok(w>l&&l>d&&d>0);
   assert.ok(z<bed.top&&z+d>=bed.top);
   assert.ok(along>l&&along+l<=bed.l&&Math.abs(across)+w<=bed.w);
   if(bed.single)assert.ok(Math.abs(across)<1e-6&&w>.75*bed.w);
   else assert.ok((i?across:-across)>w);
  });
 }
});

test('Fundição: the hive keeps its cast, its wall clearance and its heading',()=>{
 const stage=new Function(['foundry-workshop','foundry-outdoors'].map(read).join('\n')+';return stageFigures;')();
 const q={world:76,id:717,shaft:3.15,angle:-.7};
 let heads=[];
 const s={root:q,bass:.4,stationBands:Array(17).fill(.6),ear:{fire:.72},
  mesh:{batches:Array.from({length:22},()=>({add(x,y,z,r,w,l,d,b,tag,k,a,h,roll,bank,yaw){
   if(tag!==20)return;
   assert.ok(Math.hypot(x,y)+r*Math.max(w,l)<.825);
   if(w!==.235)return;
   const c=Math.cos(a-.11),v=Math.sin(a-.11);
   // Undo the pitched and banked head offset to recover the flight path.
   const X=.30*Math.cos(yaw)+.047*Math.sin(yaw);
   const Z=.30*Math.sin(yaw)-.047*Math.cos(yaw);
   const Y=.032*Math.cos(bank)-Z*Math.sin(bank);
   heads.push({x:x-r*(X*c-Y*v),y:y-r*(X*v+Y*c),c,v,r});
  }}))}};
 const unit=i=>((i*16807)>>>0)/4294967296;
 const pose=t=>{
  heads=[];s.embers=t;
  stage(s,q,0,0,0,1,1,1300,unit,x=>Math.max(0,Math.min(1,x)),false);
  return heads;
 };
 for(let j=0;j<75;j++){
  const t=.183*j,prev=pose(t-.001),now=pose(t),next=pose(t+.001);
  assert.equal(now.length,9);
  const directions=new Set();
  for(const [i,{x,y,c,v,r}] of now.entries()){
   const dx=next[i].x-prev[i].x,dy=next[i].y-prev[i].y;
   assert.ok(c*dx+v*dy>.999*Math.hypot(dx,dy));
   assert.equal(prev[i].r,r);
   directions.add(Math.sign(x*v-y*c));
  }
  assert.equal(directions.size,2);
 }
});

test('Fundição: all gate racks clear before the eye reaches their seat',()=>{
 const realm=new Function(read('foundry-realms')+';return populateRealm;')();
 const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);};
 for(let door=1;door<=14;door++){
  const q={world:76,id:30,angle:.2,door,onPath:true,sealed:true};
  let progress,frame;
  const s={root:q,embers:0,mesh:{batches:Array.from({length:22},()=>({add(x,y,z,r,t,j,n,f,tag,kind,angle,layer){
   if(tag===19){frame++;return;}
   assert.equal(tag,10);
   if(kind===6||kind===7)assert.equal(n%2,0);
   progress.set(layer+':'+j,t);
  }}))}};
  let prev;
  for(let i=0;i<=116;i++){
   const eye=5.2-i*.05;
   progress=new Map();frame=0;
   realm(s,{fire:0},q,0,0,0,1,eye,28,()=>0,smooth,false);
   if(!i){
    assert.ok(progress.size>=2&&[...progress.values()].every(t=>t===0));
    assert.equal(progress.has('1:0'),[9,10,12,13,14].includes(door));
   }else for(const [key,v] of progress){
    assert.ok(v>=prev.get(key)&&v-prev.get(key)<.052);
   }
   if(eye<.86)assert.equal(progress.size,0);
   assert.equal(frame,eye>-.49?1:0);
   prev=progress;
  }
 }
});

test('Fundição: a failed seal draws the eye, jams and sends the pilot into the open neighbour',()=>{
 const {s,step}=scene('quinta-fundicao');
 let warned=false,swerved=false,entered=false,oldRoll=0,previous,arrivals=0;
 for(let i=0;i<660;i++){
  const depth=s.depth,target=s.target;
  step(.24,.12,.07);
  if(s.reject){
   assert.notEqual(s.reject,s.target);
   assert.ok(s.reject.sealed&&!s.reject.onPath);
   if(s.fault>.8&&s.commit===0){
    warned=true;
    assert.ok(Math.hypot(s.look[1],s.look[3])>.045);
   }
   if(warned&&s.commit>.83&&Math.abs(s.dodge)>.65)swerved=true;
  }
  if(previous&&s.depth!==depth){
   assert.equal(s.root,target);
   assert.notEqual(s.root,previous);
   assert.ok(swerved);
   entered=true;arrivals++;
  }
  assert.ok(Math.abs(s.roll-oldRoll)<.135);
  oldRoll=s.roll;previous=s.reject;
 }
 assert.ok(entered&&arrivals>=1);
});

test('Fundição: bank eases both ways, rests between turns and respects motion controls',()=>{
 const pilot=scene('quinta-fundicao'),level=scene('quinta-fundicao',{bank:0});
 let last=0,peak=0,rested=false;
 for(let i=0;i<215;i++){
  pilot.step();level.step();
  // Check the underlying slow bank separately from emergency manoeuvres.
  const roll=pilot.s.roll-pilot.s.dodge;
  assert.ok(Math.abs(roll-last)<.027);
  assert.equal(level.s.roll,0);
  assert.deepEqual(level.s.frame,pilot.s.frame);
  peak=Math.max(peak,Math.abs(roll));last=roll;
  if(peak>.4&&roll===0)rested=true;
 }
 assert.ok(peak>.4&&peak<.72&&rested);
 const still=scene('quinta-fundicao');
 for(let i=0;i<110;i++)still.step(.5,.2,.1,{reducedMotion:true});
 assert.equal(still.s.roll,0);
});

test('Fundição: one third of the same optical journey, independent animation clocks',()=>{
 const normal=scene('quinta-fundicao',{descent:1}),slow=scene('quinta-fundicao');
 const parked=scene('quinta-fundicao',{descent:0});
 for(let i=0;i<350;i++){
  normal.step();slow.step();parked.step();
  assert.equal(slow.s.rotor,normal.s.rotor);
  assert.equal(parked.s.embers,normal.s.embers);
  assert.equal(parked.s.travel,0);
 }
 for(let i=0;i<700;i++)slow.step();
 assert.equal(slow.s.root.id,normal.s.root.id);
 assert.equal(slow.s.depth,normal.s.depth);
 assert.ok(Math.abs(slow.s.travel-normal.s.travel)<1e-9);
});

test('Fundição: a central bore is real, continuous and never shared with a compressor',()=>{
 for(const seed of [1337,811,2468]){
  const {s,step}=scene('quinta-fundicao');
  const freeze=()=>step(0,0,0,{dt:0,analysisDt:0,seed});
  freeze();
  let axial=0,lateral=0,satellites=0,failed=0,sideMotors=0;
  for(let i=0;i<45;i++){
   const root=s.root,target=s.target;
   assert.ok(!target.compressor);
   if(target.axial){
    assert.equal(root.core,target);
    assert.ok(!root.diversion&&!target.door&&!target.x&&!target.y);
    assert.ok(root.children.some(q=>q.compressor));axial++;
   }else if(target.idler)satellites++;
   else lateral++;
   if(root.diversion){failed++;assert.ok(!root.diversion.reject.compressor);}
   sideMotors+=root.children.filter(q=>q.compressor).length;
   for(const t of [.02,.41,.77,1-1e-9]){
    s.travel=t;freeze();
    assert.ok(s.frame.every(Number.isFinite));
    if(target.axial)assert.ok(Math.hypot(...s.frame.slice(0,2))<.65*target.r);
   }
   const [x,y,z]=s.frame;
   s.travel=1;freeze();
   assert.equal(s.root,target);
   assert.ok(Math.hypot(x-target.x-target.r*s.frame[0],y-target.y-target.r*s.frame[1],
    z-target.z-target.r*s.frame[2])<1e-6);
  }
  assert.ok(axial&&lateral&&satellites&&sideMotors&&failed);
 }
});

test('Fundição: every workshop family has three distinct silhouettes with finite transforms',()=>{
 const render=new Function(['foundry-workshop','foundry-home','foundry-outdoors','foundry-sound'].map(read).join('\n')+
  ';return (k,ctx)=>{const build=k<47?soundFigures:k<63||k>80?homeFigures:outdoorFigures;build(k,ctx)}')();
 const frame=new Function(read('foundry-workshop')+';return figureFrame;')();
 for(let k=30;k<=82;k++){
  const models=new Set();
  for(let variant=0;variant<3;variant++){
   const shapes=[];
   const batches=Array.from({length:23},()=>({add(...v){
    assert.ok(v.every(Number.isFinite),'world '+k+' variant '+variant);
    shapes.push(v.slice(0,9));
   }}));
   render(k,frame(batches,0,0,0,1,.52,.21,-.6,k,2,variant,.56,1.7,.3,.07,.12,true));
   assert.ok(shapes.length,'empty world '+k);
   models.add(JSON.stringify(shapes));
  }
  assert.equal(models.size,3,'world '+k);
 }
});
