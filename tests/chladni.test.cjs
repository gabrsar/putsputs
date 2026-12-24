const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const Chladni=Function(fs.readFileSync(require.resolve('../chladni.js'),'utf8')+';return Chladni')();
function chords(pitches){
 const spectrum=new Float32Array(1024);
 for(const [hz,volume] of Object.entries(pitches))spectrum[hz/10]=volume;
 return {spectrum,binHz:10,analysisDt:1/60,dt:1/60,seed:1337};
}
function run(ear,tones,mode=0,tune=0,n=1,fps=60){
 const audio=chords(tones);
 for(let i=0;i<n;i++)ear.update(audio,mode,tune,1/fps);
 return ear.state;
}
for(const fps of [30,60,120])test('Automatic focus at '+fps+' Hz resists short hits and lets a quieter melody enter',()=>{
 const ear=Chladni.listener();
 const hear=(tones,time)=>run(ear,tones,0,0,Math.round(time*fps),fps).hz;
 assert.equal(hear({110:.83},2),110);
 assert.equal(hear({110:.83,5100:1},.1),110);
 assert.equal(hear({110:.83,510:.62},.12),110);
 assert.equal(hear({110:.83,510:.62},.36),510);
 assert.equal(hear({110:.83,560:.62},.3),560);
 assert.equal(hear({110:.83},.5),110);
});
test('Follow keeps a moving line when the bass gets louder, then bridges masking',()=>{
 const ear=Chladni.listener();
 assert.equal(run(ear,{440:.66},1).hz,440);
 assert.equal(run(ear,{110:.94,490:.55},1,0,60).hz,490);
 assert.equal(run(ear,{110:.94},1,0,6).hz,490);
 assert.equal(run(ear,{110:.94,510:.55},1).hz,510);
});
test('Lock captures the selected tone, rests without it, and supports tuning and recapture',()=>{
 const ear=Chladni.listener();
 run(ear,{440:.75});
 assert.equal(run(ear,{440:.75,220:1},2).hz,440);
 const silent=run(ear,{220:1},2,0,80);
 assert.equal(silent.hz,440);assert.equal(silent.level,0);
 assert.ok(run(ear,{440:.75},2).level>0);
 assert.equal(run(ear,{220:.8},2,220).hz,220);
 assert.equal(run(ear,{550:.6},2,0).hz,550);
 const mix={440:.2};
 for(let i=0;i<60;i++)mix[900+i*40]=.8;
 assert.ok(run(ear,mix,2,440).level>0);
});
test('Local and worker spectra agree for linear magnitude data',()=>{
 const detailMagnitude=new Float32Array(2048);detailMagnitude[38]=.018;
 const a=Chladni.listener().update({detailBinHz:48000/4096,detailMagnitude},0,0,1/60);
 const b=Chladni.listener().update({binHz:48000/4096,spectrum:detailMagnitude,sandMagnitude:true},0,0,1/60);
 assert.deepEqual(a,b);assert.ok(a.level>.2&&a.hz>440&&a.hz<450);
});
test('Sand remembers grains, re-forms A after B, and stops in silence',()=>{
 const scene=Chladni.create();
 const opts={Escuta:0,Sintonia:0,Palco:0,model:0,escala:1,tensao:.24,harmonia:.32};
 const play=(tones,n)=>{
  const a=chords(tones);
  for(let i=0;i<n;i++)scene.update(a,opts,true);
 };
 const fine=()=>{
  const layer=new Uint8Array(129*129);
  for(let j=0;j<129;j++){
   const start=(512+j)*Chladni.width+640;
   layer.set(scene.pixels.subarray(start,start+129),j*129);
  }
  return layer;
 };
 const diff=(x,y)=>x.reduce((sum,v,i)=>sum+Math.abs(v-y[i]),0);
 play({220:.7},25);
 const A=fine();
 play({220:.95},12);
 const louder=fine();
 play({880:.74},70);
 const B=fine();
 // A louder note can dislodge grains, but preserves the same ridges.
 assert.ok(diff(A,B)>100000);
 assert.ok(diff(A,louder)<diff(A,B)*.1);
 play({220:.7},70);
 assert.ok(diff(A,fine())<diff(A,B)*.2);
 play({},100);
 const settled=scene.pixels.slice();
 play({},30);
 assert.equal(diff(scene.pixels,settled),0);
 opts.Palco=2;
 play({110:.8,680:.57},50);
 assert.equal(scene.levels[7],110);assert.equal(scene.levels[11],680);
 assert.ok(scene.levels.every(Number.isFinite));
});

test('The relief stays under the grains throughout a forced change of resonance',()=>{
 const scene=Chladni.create();
 const opts={Escuta:2,Sintonia:110,Palco:0,model:0,escala:1,tensao:.24,harmonia:.32};
 const audio=chords({110:.8,880:.8});
 scene.update(audio,opts,true);
 opts.Sintonia=880;
 for(let frame=0;frame<24;frame++){
  scene.update(audio,opts,true);
  if(![0,3,8,23].includes(frame))continue;
  const occupied=new Uint8Array(129*129),points=scene.grains(0);
  for(let i=0;i<points.length;i+=Chladni.grainStride){
   if(points[i+2]>.004)continue;
   const x=Math.floor((points[i]+.5)*128),y=Math.floor((points[i+1]+.5)*128);
   const k=y*129+x;
   occupied[k]=occupied[k+1]=occupied[k+129]=occupied[k+130]=1;
  }
  let filled=0;
  for(let y=0;y<129;y++)for(let x=0;x<129;x++){
   if(!scene.pixels[(512+y)*Chladni.width+640+x])continue;
   assert.ok(occupied[y*129+x],'Powder appeared ahead of the grains');
   filled++;
  }
  assert.ok(filled>1000);
 }
});

test('The three plates do not double a single note and can take separate voices',()=>{
 const ear=Chladni.listener();
 const hear=tones=>ear.update(chords(tones),0,0,1/60,true);
 const single=hear({440:.8});
 assert.equal(single.hz,440);
 assert.equal(single.low+single.high,0);
 const trio=hear({110:.55,440:.8,730:.41});
 assert.deepEqual([trio.lowHz,trio.hz,trio.highHz],[110,440,730]);
});

function tour(stage=2,mode=1,aspect=16/9){
 const camera=Chladni.director();
 const options={Palco:stage,Camera:mode,Duracao:4,Ampliacao:1,aspect};
 const beds=Array.from({length:3},()=>({ridge:(x,y)=>[x,y]}));
 const levels=Float32Array.from([.8,0,0,440,.54,0,0,110,.64,0,0,700]);
 const input={seed:1337,rhythm:{confidence:.9,bpm:120,nextBeatIn:.25}};
 function tick(n,playing=true){
  for(let i=0;i<n;i++)camera.update(input,options,1/60,levels,beds,playing);
  return [...camera.view,...camera.lens];
 }
 return {options,levels,input,tick,optics:camera.optics};
}
test('Cinematic visits each active instrument, returns to wide, and holds on silence',()=>{
 for(const aspect of [16/9,9/16]){
  const {tick}=tour(2,1,aspect);
  const moving=tick(300);
  assert.ok(moving[5]>0);
  // Finish a dolly already in progress so silence never freezes a blurred frame.
  const shot=tick(90,false);
  assert.equal(shot[5],0);
  assert.ok(shot[2]>1.5);
  assert.deepEqual(tick(360,false),shot);
  const second=tick(244),wide=tick(244),third=tick(244);
  assert.ok(wide[2]<1.1);
  const axis=aspect>1?0:1;
  const subjects=new Set([shot,second,third].map(v=>Math.abs(v[axis])>.34?Math.sign(v[axis]):0));
  assert.equal(subjects.size,3);
 }
});
test('Inactive vessels are skipped, fixed and reduced motion are stable, macro works at rest',()=>{
 const {tick,options,levels,input}=tour();
 levels[4]=levels[8]=0;
 const close=tick(310);
 assert.ok(Math.abs(close[0])<.33);
 options.Camera=0;
 const fixed=tick(1);
 assert.deepEqual(fixed,[0,0,1,0,0,0,1,0]);
 assert.deepEqual(tick(420),fixed);
 options.Camera=2;
 assert.ok(tick(1,false)[2]>3);
 input.reducedMotion=true;
 assert.deepEqual(tick(300),fixed);
});
test('Solo keeps the entire plate framed throughout each wide orbit',()=>{
 for(const ratio of [9/16,1,1.33,16/9,32/9]){
  const {tick,optics}=tour(0,1,ratio);
  let low=false,high=false,wideFrames=0;
  for(let i=0;i<2300;i++){
   const [cx,cy,z,,pitch,travel,c,s]=tick(1);
   const [focal,bank,,height]=optics;
   const distance=focal/z;
   assert.ok(Math.abs(c*c+s*s-1)<1e-6);
   const eyeHeight=distance*Math.cos(pitch)+height;
   if(eyeHeight<=.01){
    // The driver shot descends lower than the plate, outside its rim.
    const reach=distance*Math.sin(pitch);
    assert.ok(Math.max(Math.abs(cx+s*reach),Math.abs(cy-c*reach))>.52);
    assert.ok(eyeHeight>-.52);
   }
   assert.ok(Math.abs(cx)<.49&&Math.abs(cy)<.49);
   low||=pitch>1.2;
   high||=pitch<.42;
   if(travel||z>=1)continue;
   wideFrames++;
   for(const x of [-.5,.5])for(const y of [-.5,.5]){
    const lateral=c*x+s*y,forward=c*y-s*x;
    const depth=distance+forward*Math.sin(pitch)+height*Math.cos(pitch);
    const vertical=forward*Math.cos(pitch)-height*Math.sin(pitch);
    const u=lateral*Math.cos(bank)+vertical*Math.sin(bank);
    const v=vertical*Math.cos(bank)-lateral*Math.sin(bank);
    assert.ok(Math.abs(u)*focal/depth<.5*Math.max(1,ratio));
    assert.ok(Math.abs(v)*focal/depth<.5*Math.max(1,1/ratio));
   }
  }
  assert.ok(low&&high&&wideFrames>360);
 }
});
test('Macro follows an orbit and racks focus without jumps during a move',()=>{
 const {tick,options,optics}=tour(0,2);
 options.Ampliacao=2;
 let old=tick(1),min=Infinity,max=-Infinity,near=false,far=false,turn=0;
 for(let i=0;i<60*20;i++){
  const view=tick(1);
  const [focal,bank,rack,height]=optics;
  const [x,y,z,azimuth,pitch]=view;
  assert.ok(focal*Math.cos(pitch)/z+height>.04);
  assert.ok(Math.abs(bank)<.16);
  assert.ok(Math.abs(Math.log(z/old[2]))<.06);
  assert.ok(z*Math.hypot(x-old[0],y-old[1])<.05);
  assert.ok(Math.abs(azimuth-old[3])<.035);
  min=Math.min(focal,min);max=Math.max(focal,max);
  near||=rack<-.07;far||=rack>.07;
  turn+=Math.abs(azimuth-old[3]);
  old=view;
 }
 assert.ok(near&&far&&max-min>.7&&turn>4);
});
test('A transient lifts grains, gravity settles them, and reduced motion prevents launch',()=>{
 const opts={Escuta:0,Sintonia:0,Palco:0,model:0,escala:1,tensao:.24,harmonia:.32};
 const scene=Chladni.create();
 function height(){
  const points=scene.grains(0);
  let top=0;
  for(let i=2;i<points.length;i+=Chladni.grainStride){
   const lift=points[i];
   if(!Number.isFinite(lift)||lift<-.000001)throw Error('Grain below support or still falling');
   if(lift>.000001)top=Math.max(top,lift);
  }
  return top;
 }
 const silence=chords({});
 scene.update(silence,opts,true);
 assert.equal(height(),0);
 scene.update(chords({440:1}),opts,true);
 assert.ok(height()>0);
 for(let i=0;i<100;i++)scene.update(silence,opts,true);
 assert.equal(height(),0);
 scene.update({...chords({440:1}),reducedMotion:true},opts,true);
 assert.equal(height(),0);
 assert.equal(scene.vibration[0],0);
});

test('A change of pitch at constant level shakes the bed before the new ridges settle',()=>{
 const scene=Chladni.create();
 const opts={Escuta:2,Sintonia:220,Palco:0,Camera:0,model:0,escala:1,tensao:.24,harmonia:.32};
 const audio=chords({220:.74,880:.74});
 function sample(frames){
  for(let n=0;n<frames;n++)scene.update(audio,opts,true);
  const points=scene.grains(0);
  let airborne=0,speed=0;
  for(let i=0;i<points.length;i+=Chladni.grainStride){
   if(points[i+2]>.00005)airborne++;
   speed+=Math.abs(points[i+4])+Math.abs(points[i+5]);
  }
  return {airborne:airborne*Chladni.grainStride/points.length,speed};
 }
 const held=sample(60);
 assert.ok(held.airborne>.01&&held.airborne<.25);
 opts.Sintonia=880;
 const start=sample(1),release=sample(4),settled=sample(55);
 assert.ok(release.airborne>held.airborne*2);
 assert.ok(release.speed>start.speed&&release.speed>settled.speed*3);
 assert.ok(settled.airborne>.01&&settled.airborne<release.airborne*.6);
});

test('The rim releases a small fraction and grains settle across the flat centre',()=>{
 const scene=Chladni.create(),stride=Chladni.grainStride;
 const options={Escuta:2,Palco:0,Camera:2,Duracao:4,aspect:16/9,model:0,escala:1,tensao:.24,harmonia:.32};
 let recycled=0,centre=0,peak=0;
 const prev=new Map();
 for(let i=0;i<300;i++){
  options.Sintonia=[220,880,220,330,440][Math.floor(i/60)];
  scene.update(chords({[options.Sintonia]:.7+.26*Math.exp(-15*(i/60%.5))}),options,true);
  const points=scene.grains(0);
  assert.equal(points.length,62000*stride);
  let outside=0;
  for(let k=0;k<points.length;k+=stride){
   const x=points[k],y=points[k+1],z=points[k+2],r=Math.max(Math.abs(x),Math.abs(y));
   if(!Number.isFinite(x+y+z))throw Error('Non-finite flight');
   if(z<0){
    if(r<=.5)throw Error('Fall started inside the rim');
    outside++;
    if(prev.has(k))assert.ok(z<prev.get(k));
    prev.set(k,z);
   }else if(prev.delete(k))recycled++;
   if(r<.009&&z===0)centre++;
  }
  peak=Math.max(peak,outside);
 }
 assert.ok(peak>0&&peak<100&&recycled>0);
 assert.ok(centre>100);
});

test('Residual powder survives a note change and stops evolving after release',()=>{
 const scene=Chladni.create();
 const options={Escuta:2,Palco:0,Camera:0,model:0,escala:1,tensao:.24,harmonia:.32};
 function hold(hz,n){
  options.Sintonia=hz;
  const input=chords(hz?{[hz]:.72}:{});
  while(n--)scene.update(input,options,true);
 }
 hold(220,30);
 const first=scene.pixels.slice();
 hold(880,55);
 let oldTrace=0;
 for(let y=0;y<129;y++)for(let x=0;x<129;x++){
  const pos=(256+y)*Chladni.width+512+x;
  const bed=(512+y)*Chladni.width+640+x;
  if(first[pos]>30&&scene.pixels[pos]>15&&!scene.pixels[bed])oldTrace++;
 }
 assert.ok(oldTrace>20);
 hold(0,120);
 const resting=scene.pixels.slice();
 hold(0,20);
 assert.ok(resting.every((v,i)=>scene.pixels[i]===v));
 assert.equal(scene.vibration[0],0);
});

test('The bass driver recoils after a hit, rests and respects reduced motion',()=>{
 const scene=Chladni.create();
 const options={Escuta:2,Sintonia:220,Palco:0,Camera:1,model:0,escala:1,tensao:.24,harmonia:.32};
 const hit={...chords({220:.9}),bass:.93,rhythm:{onset:1}};
 const silence=chords({});
 scene.update(silence,options,true);
 assert.equal(scene.cone[0],0);
 let min=0,max=0;
 for(let i=0;i<150;i++){
  scene.update(i<2?hit:silence,options,true);
  min=Math.min(min,scene.cone[0]);max=Math.max(max,scene.cone[0]);
 }
 assert.ok(max>.01&&max<.033&&min<-.001&&min>-.02);
 assert.equal(scene.cone[0],0);
 scene.update({...hit,reducedMotion:true},options,true);
 assert.equal(scene.cone[0],0);
});

test('Default Solo lingers on the whole plate before descending to the speaker',()=>{
 const {tick,options,optics}=tour(0,1);
 delete options.Duracao;
 const start=tick(1),wide=tick(60*8);
 assert.ok(start[2]<1&&wide[2]<1&&wide[4]<start[4]);
 let profile=0,largestStep=0,old=wide;
 for(let i=0;i<60*16;i++){
  const view=tick(1);
  if(optics[3]<-.22&&view[4]>1.24)profile++;
  largestStep=Math.max(largestStep,Math.abs(view[4]-old[4]));
  old=view;
 }
 assert.ok(profile>60*4);
 assert.ok(largestStep<.015);
});
