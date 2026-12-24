const test=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const context=vm.createContext({window:{},Path2D:class{ellipse(){}}});
for(const file of ['core','plates'])vm.runInContext(fs.readFileSync(require.resolve('../vfd-'+file+'.js'),'utf8'),context);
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
 assert.ok(f.bands[32]>.8&&f.bands[33]<.04&&f.correlation<-.79);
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
 assert.equal(V.models.length,35);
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
   for(let i=0;i<rate*3;i++){
    f.update({stereo:{available:true,left:{rms},right:{rms:0},correlation:0}},1/rate,1,false);
    h.update(f,1/rate,{...options,instrument:1});
   }
  };
  run(.18);
  assert.ok(Math.abs(h.needles[0]-.75)<.001&&h.needles[1]===0);
  assert.ok(Math.abs(f.bar[0]-.75)<.001);
  run(0);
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
test('Mirror lamps latch per bank and ignore spectral peaks',()=>{
 const f=V.signals(),g=V.makePlate('mirror',12);
 const lamps=g.cells.filter(c=>c.bounds[2]===11&&c.bounds[3]===11);
 assert.equal(lamps.length,8);
 const read=()=>lamps.map(c=>+(c.drive(f,c)>.5));
 frames(f,60,1);
 assert.deepEqual(Array.from(read()),[0,0,0,0,0,0,0,0]);
 assert.equal(V.mirrorSelect(f,600,270),false);
 V.mirrorSelect(f,144,146);V.mirrorSelect(f,1056,191);
 frames(f,90,0);
 assert.deepEqual(Array.from(read()),[1,1,0,0,1,0,1,0]);
 V.mirrorSelect(f,144,191);V.mirrorSelect(f,1056,101);
 frames(f,60,1);
 assert.deepEqual(Array.from(read()),[1,0,1,0,0,0,0,0]);
 V.mirrorSelect(f,1056,101);V.mirrorSelect(f,144,191);
 assert.deepEqual(Array.from(read()),[0,0,0,0,1,0,1,0]);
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
   for(const t of [0,.25,.5,.75,1]){
    const x=p.x+(p.r?p.r*Math.cos(p.start+t*p.sweep):(p.dx||0)*t);
    const y=p.y+(p.r?p.r*Math.sin(p.start+t*p.sweep):(p.dy||0)*t);
    assert.ok(Math.abs(x-600)<w/2&&Math.abs(y-270)<h/2,id+' '+x+','+y);
   }
  }
 }
});

test('Usual camera fields retain neighbours; extreme detail is rare and requires an emitter',()=>{
 for(const id of V.models){
  const face=V.faces[id];
  for(const point of V.cameraMap[id]){
   let tight=0;
   for(let shot=1;shot<=18;shot++){
    if(shot%3===0)continue;
    const span=V.shotSpan(point,face,shot);
    assert.ok(span>=point.span);
    if(span<face[1]*.62)tight++;
    if(shot%18!==17||point.band===undefined||point.band>=40)
     assert.ok(span>=face[1]*.62,id);
   }
   assert.ok(tight<=1,id);
  }
 }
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
