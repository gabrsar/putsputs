const test=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const context=vm.createContext({window:{},Path2D:class{ellipse(){}}});
for(const file of ['core','plates','output'])vm.runInContext(fs.readFileSync(require.resolve('../vfd-'+file+'.js'),'utf8'),context);
const V=context.window.PutsVFD;
const options={age:.4,instability:1,vibration:1,persistence:1,calm:false};
function frames(f,n,level,rate=60){
 for(let i=0;i<n;i++)f.update({bass:level,mid:level*.5,treble:level*.3,level,dt:1/rate},1/rate,1,false);
}
test('VFD silence, quiet, attack, peak hold, release, then idle',()=>{
 const f=V.signals();
 frames(f,60,0);assert.equal(f.energy,0);
 frames(f,40,.03);assert.ok(f.energy>0&&f.energy<.03);
 frames(f,1,1);assert.equal(f.pulse,1);
 frames(f,40,1);const held=f.peak[0];assert.ok(held>.98);
 frames(f,24,0);assert.equal(f.peak[0],held);assert.ok(f.bass<.2);
 frames(f,360,0);assert.ok(f.energy<.001&&f.activity<.001&&f.peak[0]<.001);
});
test('VFD envelopes track elapsed time and stereo channels independently',()=>{
 const f=V.signals(),g=V.signals();
 frames(f,30,1,30);frames(g,120,1,120);
 assert.ok(Math.abs(f.bass-g.bass)<.001);
 for(let i=0;i<180;i++)f.update({stereo:{available:true,left:{rms:.3},right:{rms:.001},correlation:-.8}},1/60,1,false);
 assert.ok(f.bands[32]>.7&&f.bands[33]<.04&&f.correlation<-.79);
});
test('VFD contacts fail together, recover and repeat deterministically',()=>{
 function run(calm){
  const g=V.plate(30),f=V.signals();
  for(let i=0;i<12;i++)g.box(i,0,1,1,'ice',1,{group:i%2});
  const h=V.hardware(g.cells,30),trace=[];
  for(let i=0;i<2400;i++){
   frames(f,1,i===99?1:0);
   h.update(f,1/60,{...options,calm});
   trace.push(g.cells.filter(c=>c.contact<.84).length);
   if(i===100)assert.equal(h.springs[0][2]===0,calm);
  }
  assert.ok(Math.abs(h.springs[0][2])<1e-6);
  return trace;
 }
 const trace=run(false);assert.deepEqual(trace,run(false));
 assert.ok(trace.includes(6)&&trace.includes(1)&&trace.lastIndexOf(0)>trace.indexOf(6));
 assert.equal(Math.max(...run(true)),0);
});
test('All VFD plates have finite artwork and respond without changing geometry',()=>{
 for(const id of V.models){
  const g=V.makePlate(id,4);
  const h=V.hardware(g.cells,4),f=V.signals(),count=g.cells.length;
  assert.ok(count>30&&g.cells.every(c=>c.bounds.every(Number.isFinite)),id);
  f.useMatrix=id==='pixel-matrix';
  frames(f,60,0);h.update(f,.1,options);const dark=h.output.slice();
  frames(f,120,.95);h.update(f,.1,options);
  assert.equal(g.cells.length,count);
  assert.ok(h.output.every(Number.isFinite)&&h.output.some((x,i)=>Math.abs(x-dark[i])>.15),id);
 }
});
test('VFD has one library entry and compact variants, with a labeled FPS and date cycle',()=>{
 const library=fs.readFileSync(require.resolve('../preset-library.js'),'utf8');
 assert.equal(library.match(/"path": "presets\/vfd[^"]*\.js"/g).length,1);
 assert.equal(V.models.length,33);
 const f=V.signals(),a={clock:{hour:8,minute:9,day:4,month:3,year:2027},fps:60,sourceName:'Água'};
 const scan=()=>f.update(a,1/60,1,false);
 scan();assert.equal(f.digits,'08:09');assert.equal(f.caption,'AGUA');
 a.mouse={inside:true,clicked:true};
 scan();assert.equal(f.info,1);assert.equal(f.digits.trim(),'60');
 scan();assert.equal(f.digits,'08:09');
 scan();assert.equal(f.date,'04-03-2027');assert.equal(f.caption,'AGUA');assert.equal(f.digits,'08:09');
 scan();assert.equal(f.info,0);
});
test('VFD stays still through kick patterns and sustained bass, with a small isolated response',()=>{
 for(const rate of [30,60,120]){
  const f=V.signals(),g=V.plate(42);
  g.box(0,0,1,1);
  const hw=V.hardware(g.cells,42);
  function step(level){
   f.update({level,bass:1,mid:level,treble:level,rhythm:{beatPulse:1,onset:1}},1/rate,1,false);
   hw.update(f,1/rate,options);
   return Math.max(...hw.springs.map(s=>Math.abs(s[2])));
  }
  for(let i=0;i<rate*5;i++)assert.equal(step(i%(rate/2)<rate*.1?.36:.1),0);
  const displacement=step(.7);
  assert.ok(displacement>0&&displacement<.03);
  for(let i=1;i<rate*3;i++){
   assert.ok(step(i%(rate/2)===0?.7:.1)<.03);
   if(i>=rate)assert.ok(f.pulse<.00001);
  }
 }
});

test('Every VFD has a physical aperture and a valid stock finish',()=>{
 const ratios=new Set();
 for(const id of V.models){
  const [w,h,r,margin,material]=V.faces[id];
  assert.ok(w>0&&h>0&&r<=Math.min(w,h)/2&&margin>0,id);
  assert.ok(material>=1&&material<=5,id);
  ratios.add((w/h).toFixed(2));
 }
 assert.ok(ratios.size>=12);
});
test('Loose contact dims a lit bank promptly and releases it when disabled',()=>{
 const g=V.plate(1),f=V.signals();
 for(let i=0;i<12;i++)g.box(i,0,1,1,'mint',i<4?1:0,{group:Math.floor(i/4)});
 const hw=V.hardware(g.cells,1);
 function run(n,loose,calm=false){
  for(let i=0;i<n;i++){
   frames(f,1,0);
   hw.update(f,1/60,{...options,loose,calm,instability:loose?1.2:0});
  }
 }
 run(30,false);run(15,true);
 assert.ok(g.cells.slice(0,4).every(c=>c.contact<.6));
 assert.ok(g.cells.slice(4).every(c=>c.contact===1));
 run(30,false);run(30,true,true);
 assert.ok(g.cells.every(c=>c.contact>.99));
});
test('Moving coils settle at reference, stay independent and return to rest',()=>{
 for(const rate of [30,120]){
  const f=V.signals(),h=V.hardware(V.makePlate('studio',3).cells,3);
  const run=rms=>{
   let peakSweep=0;
   for(let i=0;i<rate*3;i++){
    f.update({stereo:{available:true,left:{rms},right:{rms:0},correlation:0}},1/rate,1,false);
    h.update(f,1/rate,{...options,instrument:1});
    const sweep=V.needleSweep(h.velocity[0]);
    if(Math.abs(sweep)>Math.abs(peakSweep))peakSweep=sweep;
   }
   assert.ok(V.needleSweep(h.velocity[0])===0&&V.needleSweep(h.velocity[1])===0);
   return peakSweep;
  };
  assert.ok(run(V.referenceLevel)>0);
  assert.ok(Math.abs(h.needles[0]-.75)<.001&&h.needles[1]===0);
  assert.ok(Math.abs(f.bar[0]-.75)<.001);
  assert.ok(run(0)<0);
  assert.ok(h.needles[0]<.001);
 }
});
test('Thermal memory changes emission, then cools under low load',()=>{
 const g=V.plate(5),f=V.signals();
 g.box(0,0,4,4,'ice',1);
 const h=V.hardware(g.cells,5);
 const run=n=>{for(let i=0;i<n;i++)h.update(f,.05,{...options,calm:true});};
 run(10);const cold=h.output[0]/h.output[2];
 run(500);const warm=h.temperature;
 assert.ok(warm>.9&&h.output[0]/h.output[2]>cold);
 g.cells[0].drive=0;run(400);
 assert.ok(h.temperature<warm&&g.cells[0].heat<.15);
});
test('Prism lamps latch per bank and ignore spectral peaks',()=>{
 const f=V.signals(),g=V.makePlate('prism',12);
 const lamps=g.cells.filter(c=>c.bounds[2]===11&&c.bounds[3]===11);
 assert.equal(lamps.length,8);
 const read=()=>lamps.map(c=>+(c.drive(f,c)>.5));
 frames(f,60,1);
 assert.deepEqual(Array.from(read()),[0,0,0,0,0,0,0,0]);
 assert.equal(V.prismSelect(f,600,270),false);
 V.prismSelect(f,144,244);V.prismSelect(f,1056,292);
 frames(f,90,0);
 assert.deepEqual(Array.from(read()),[1,1,0,0,1,0,1,0]);
 V.prismSelect(f,144,292);V.prismSelect(f,1056,196);
 frames(f,60,1);
 assert.deepEqual(Array.from(read()),[1,0,1,0,0,0,0,0]);
 V.prismSelect(f,1056,196);V.prismSelect(f,144,292);
 assert.deepEqual(Array.from(read()),[0,0,0,0,1,0,1,0]);
});
test('Glass area is measured against the complete chassis, independently of camera crop',()=>{
 const ranges={deck:[.12,.2],tuner:[.15,.25],receiver:[.15,.25],amber:[.15,.25],
  wide:[.15,.25],azure:[.2,.35],'pixel-matrix':[.25,.26],prism:[.30,.32],trilogy:[.35,.45]};
 for(const id of V.models){
  const [w,h,r,,,cut]=V.faces[id],box=V.cabinets[id];
  assert.ok(w+2*Math.abs(box.x)<box.w&&h+2*Math.abs(box.y)<box.h,id);
  const ratio=(w*h-(cut?2:4-Math.PI)*r*r)/(box.w*box.h-(4-Math.PI)*9*9);
  const [lo,hi]=ranges[id]||[.25,.4];
  assert.ok(ratio>=lo&&ratio<=hi,id+' '+ratio);
 }
});

test('Rithym parks on recurring peaks, releases on sustained change and never zooms to each beat',()=>{
 for(const hz of [30,60,120]){
  const c={point:V.cameraMap.prism[0]};
  let last=0,top=0;
  for(let i=0;i<8*hz;i++){
   const level=i<3*hz?(i%(hz/2)<hz*.1?.88:.15):.12;
   V.followMeter(c,level,1/hz,190);
   assert.ok(c.follow.open>=last);last=c.follow.open;
   if(i===3*hz-1)top=c.tracking;
   if(i<3*hz)assert.ok(c.tracking>.7);
  }
  assert.ok(top>.7&&last>.85&&c.tracking<.34&&c.follow.rest===0);
  const held=c.tracking;
  V.followMeter(c,.99,0,190);
  assert.equal(c.tracking,held);
 }
});

test('VFD control caps and their legends fit the opaque chassis without overlaps',()=>{
 assert.deepEqual(Object.keys(V.panels).sort(),['azure','deck','pixel-matrix','prism','prototype','receiver','stereo','tuner']);
 for(const [id,panel] of Object.entries(V.panels)){
  const [w,h]=V.faces[id],box=V.cabinets[id];
  const right=box.x+box.w/2,bottom=box.y+box.h/2;
  assert.ok(panel.groups.length<=V.panelSlots,id+' shader capacity');
  const caps=panel.groups.flatMap(k=>Array.from({length:k.count||1},(_,i)=>[
   k.x+i*Math.max(k.pitch||0,0),k.y-i*Math.min(k.pitch||0,0),k.w,k.h,k.icon,k.onCap
  ]));
  assert.deepEqual(caps,panel.parts.map(k=>[k.x,k.y,k.w,k.h,k.icon,k.onCap]),id+' row projection');
  const boxes=[];
  for(const [i,k] of panel.parts.entries()){
   const name=id+' '+k.label;
   const pad=k.ticks?16:0;
   const left=k.x-k.w/2-pad,top=k.y-k.h/2;
   const legend=k.onCap?top:top-(k.ticks?40:27);
   const x2=k.x+k.w/2+pad,y2=k.y+k.h/2+pad;
   assert.ok(left>box.x-box.w/2+25&&x2<right-25&&legend>box.y-box.h/2&&y2<bottom-31,name);
   assert.ok(left>w/2+5||x2< -w/2-5||legend>h/2+5,name+' over the glass');
   if(id==='deck')assert.ok(left> -730||legend>289,name+' in door');
   for(const b of boxes)assert.ok(x2<=b.left||left>=b.x2||y2<=b.legend||legend>=b.y2,name+' legend touches '+b.name);
   boxes.push({name,left,x2,legend,y2});
   for(const other of panel.parts.slice(0,i)){
    assert.ok(Math.abs(k.x-other.x)>=(k.w+other.w)/2+3||
     Math.abs(k.y-other.y)>=(k.h+other.h)/2+3,name+' overlaps '+other.label);
   }
  }
 }
 assert.equal(V.panelSlots,8);
 assert.equal(V.panels.trilogy,undefined);
 for(const [id,min] of Object.entries({'pixel-matrix':18,prism:20,receiver:15,deck:13})){
  const {parts,pilot}=V.panels[id];
  assert.ok(parts.length>=min,id+' missing keys');
  if(pilot){
   assert.ok(Math.abs(pilot[0])>V.faces[id][0]/2+8);
   for(const k of parts)assert.ok(Math.abs(k.x-pilot[0])>k.w/2+7||Math.abs(k.y-pilot[1])>k.h/2+7,id+' pilot');
  }
 }
 const volume=V.panels.receiver.parts.find(k=>k.label==='VOLUME');
 const ratio=volume.w/V.cabinets.receiver.w;
 assert.ok(ratio>.09&&ratio<.11&&volume.w===volume.h);
 const play=V.panels.deck.parts.find(k=>k.label==='PLAY');
 assert.ok(play.h/play.w>.55&&play.h/play.w<.8);
});

test('Every VFD camera route has five distinct, bounded regions and multiple pan directions',()=>{
 assert.deepEqual(Object.keys(V.cameraMap).sort(),Array.from(V.models).sort());
 for(const id of V.models){
  const points=V.cameraMap[id],[w,h]=V.faces[id];
  assert.equal(points.length,5,id);
  assert.equal(new Set(points.map(p=>[p.x,p.y,p.span].join())).size,5,id);
  assert.ok(new Set(points.map(p=>p.bearing)).size>=3,id);
  for(const p of points){
   assert.ok(p.span>0&&Number.isFinite(p.bearing),id);
   if(p.panel){
    assert.equal(id,'deck');
    const play=V.panels.deck.parts.find(k=>k.label==='PLAY');
    assert.equal(p.x,600+play.x);
    assert.equal(p.y,270+play.y);
    continue;
   }
   for(const t of [0,.25,.5,.75,1]){
    const x=p.x+(p.r?p.r*Math.cos(p.start+t*p.sweep):(p.dx||0)*t);
    const y=p.y+(p.r?p.r*Math.sin(p.start+t*p.sweep):(p.dy||0)*t);
    assert.ok(Math.abs(x-600)<w/2&&Math.abs(y-270)<h/2,id+' '+x+','+y);
   }
  }
 }
});

test('Rithym visits the five authored close-ups before returning to a wide shot on each instrument',()=>{
 const a={analysisDt:.1,dt:.1,reducedMotion:false,
  presetParams:{tubeCamera:1,tubeRoute:1,tubeShot:4}};
 for(const level of [.45,.01])for(const id of V.models){
  a.level=a.bass=a.mid=a.treble=level;
  const s={id,seed:1337,signals:V.signals(),hardware:V.hardware([],1337),
   renderer:{gl:{isContextLost:()=>false},render(){}}};
  const shots=[];
  for(let i=0;i<400&&shots.length<7;i++){
   V.draw({},a,s,id,1);
   if(s.camera.shot===shots.length)shots.push(s.camera.point);
  }
  assert.equal(shots.length,7,id);
  assert.equal(shots[0],null,id);
  assert.equal(shots[6],null,id);
  assert.deepEqual(new Set(shots.slice(1,6)),new Set(V.cameraMap[id]),id);
 }
});

test('Rithym keeps the cut cadence at low speed and respects each motion setting',()=>{
 const id='azure';
 function run(reducedMotion,system,dt,tubeCalm=0){
  const a={analysisDt:.1,dt,audioMode:'silence',reducedMotion,presetParams:{tubeCamera:1,tubeRoute:1,tubeShot:8,tubeCalm}};
  let optics;
  const s={id,seed:1337,signals:V.signals(),hardware:V.hardware([],1337),motion:{matches:system},
   renderer:{gl:{isContextLost:()=>false},render(p,a,f,o){optics=o;}}};
  for(let i=0;i<126;i++)V.draw({},a,s,id,1);
  assert.equal(optics.calm,reducedMotion||!!tubeCalm);
  return s.camera;
 }
 const normal=run(false,false,.1),slow=run(true,false,.00675),still=run(true,true,.045);
 for(const camera of [normal,slow,still]){
  assert.equal(camera.shot,1);
  assert.ok(camera.point);
  assert.equal(camera.age,normal.age);
 }
 assert.ok(slow.progress>0&&slow.progress<normal.progress);
 assert.equal(still.progress,0);
 const fixed=run(false,false,.1,1);
 assert.equal(fixed.shot,0);
 assert.equal(fixed.clock,0);
});

test('Rithym counts the new exposure from the cut and stays on the same beat',()=>{
 const id='trilogy',hz=30;
 const a={analysisDt:1/hz,dt:1/hz,audioMode:'silence',reducedMotion:false,
  rhythm:{bpm:120,confidence:1},presetParams:{tubeCamera:1,tubeRoute:1,tubeShot:6}};
 const s={id,seed:1337,signals:V.signals(),hardware:V.hardware([],1337),
  renderer:{gl:{isContextLost:()=>false},render(){}}};
 const cuts=[];
 for(let i=0;i<=49*hz;i++){
  a.rhythm.nextBeatIn=.5-(i%(hz/2))/hz;
  V.draw({},a,s,id,1);
  if(s.camera.shot>cuts.length)cuts.push(i/hz);
 }
 assert.deepEqual(cuts,[8,16,24,32,40,48]);
});

test('A monochrome plate receives spatial palette stops independent of audio and keeps original colors',()=>{
 const g=V.makePlate('azure',42),hw=V.hardware(g.cells,42),f=V.signals();
 const options={age:0,instability:0,calm:true,persistence:1,vibration:0,palette:V.palettes[6]};
 hw.update(f,.1,options);
 const cells=g.cells.filter(c=>c.role===0);
 assert.ok(cells.length>3);
 assert.ok(new Set(cells.map(c=>c.paletteRGB.join(','))).size>2);
 const left=cells.reduce((a,b)=>a.palettePosition<b.palettePosition?a:b);
 const right=cells.reduce((a,b)=>a.palettePosition>b.palettePosition?a:b);
 assert.ok(left.paletteRGB[2]>left.paletteRGB[0]);
 assert.ok(right.paletteRGB[0]>right.paletteRGB[2]);
 const before=cells.map(c=>c.paletteRGB);
 frames(f,50,1);hw.update(f,.1,options);
 assert.ok(cells.every((c,i)=>c.paletteRGB===before[i]));
 const colors=g.cells.map(c=>c.color.join(','));
 hw.update(f,.1,{...options,palette:V.palettes[1]});
 hw.update(f,.1,{...options,palette:null});
 assert.deepEqual(g.cells.map(c=>c.color.join(',')),colors);
});

test('Spatial palettes also cover monochrome phosphor assigned a secondary color role',()=>{
 let covered=0;
 for(const id of V.models){
  const g=V.makePlate(id,42),cells=g.cells.filter(c=>c.paletteSpatial&&c.role!==0);
  if(!cells.length)continue;
  const f=V.signals(),hw=V.hardware(g.cells,42);
  hw.update(f,.1,{...options,palette:V.palettes[5]});
  assert.ok(cells.every(c=>c.paletteRGB?.every(Number.isFinite)),id);
  covered++;
 }
 assert.ok(covered>0);
});

test('VFD only offers readouts, bars and peak hold that drive cells on the chosen plate',()=>{
 vm.runInContext('globalThis.PutsVFD=window.PutsVFD;',context);
 vm.runInContext(fs.readFileSync(require.resolve('../preset-details.js'),'utf8'),context);
 const {visible,vfdReadout}=context.PresetDetails;
 for(const id of V.models){
  const model=V.modelSlots.indexOf(id);
  const {cells}=V.makePlate(id,1337);
  function scan(values={}){
   const f=V.signals();
   f.useMatrix=id==='pixel-matrix';
   f.update({level:.7,dt:1/60,mid:.7,treble:.5,bass:1,
    clock:{day:21,month:8,hour:15,minute:37,year:2026},presetParams:values},1/60,1,false);
   f.bands.fill(.18);f.bar.fill(.19);f.peak.fill(values.peak??.96);f.barPeak.fill(values.peak??.96);
   f.peakDb.fill(-14);f.holdDb.fill(values.peak===undefined?5:-26);
   for(const bank of Object.values(f.panel))bank.peaks.fill(values.peak??.96);
   f.prismDSP=1;
   return cells.map(c=>typeof c.drive==='function'?Number(c.drive(f,c)):c.drive);
  }
  const initial=scan(),time=scan({tubeInfo:2});
  const changes=(values,reference=initial)=>scan(values).some((v,i)=>v!==reference[i]);
  assert.equal(visible('vfd','tubeInfo',{model}),changes({tubeInfo:1}),id+' display');
  assert.equal(vfdReadout(model,2)===2,changes({tubeInfo:2}),id+' clock');
  assert.equal(vfdReadout(model,3)===3,changes({tubeInfo:3},time),id+' date');
  assert.equal(visible('vfd','tubeBars',{model}),changes({tubeBars:1}),id+' bars');
  assert.equal(visible('vfd','tubePeakHold',{model}),changes({peak:.12}),id+' peak');
 }
});
