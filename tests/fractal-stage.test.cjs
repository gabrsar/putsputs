const {test}=require('node:test');
const assert=require('node:assert/strict');
const code=require('node:fs').readFileSync(require.resolve('../presets/fractal-julia.js'),'utf8');
const draw=new Function('p','a','s','window',code);

function stage({model=8,fps=60,speed=1,side=720}={}){
 const live={body:[.83,.78,.69],phrase:.82,attack:[0,0,0],spectrum:Array(12).fill(.5)};
 const a={dt:speed/fps,analysisDt:1/fps,shaderScale:1,shaderTier:2,seed:1337,
  presetParams:{model},rhythm:{speed,bpm:120,confidence:.8,onset:0}};
 const s={curves:{draw(){}}};
 function tick(flux=0){
  a.rhythm.onset=flux;
  draw({width:side*16/9,height:side},a,s,{avsShaderAudio:()=>live});
  return s;
 }
 return {a,s,live,tick};
}

test('the shared flux can cut through a held body without retriggering a sustained rise',()=>{
 for(const fps of [30,60,120]){
  const {tick,s,live}=stage({fps});
  live.attack[0]=.7;
  tick();
  for(let i=0;i<fps;i++)tick(.78);
  assert.equal(s.accent,1,'a rise inside the refractory interval must not fire later');
  tick();tick(.7);
  assert.equal(s.accent,2);
  for(let i=0;i<fps;i++)tick(.7);
  assert.equal(s.accent,2);
  live.body.fill(0);live.attack.fill(0);
  tick();tick(.95);
  assert.equal(s.accent,2,'ignore residual flux when the input is silent');
 }
});

test('analysis seconds govern rests and rare accents while the visual clock integrates speed once',()=>{
 const slow=stage({speed:.75}),fast=stage({speed:1.5});
 const peaks=[],sections=new Set();
 let dark=0;
 for(let i=0;i<44*60;i++){
  const hit=i%30===0?1:0;
  const a=slow.tick(hit),b=fast.tick(hit);
  assert.deepEqual(a.cue,b.cue);
  assert.equal(a.score.section,b.score.section);
  assert.ok(Math.abs(2*a.clock-b.clock)<1e-6);
  sections.add(a.score.section);
  if(a.cue[3]===1)peaks.push(i);
  if(a.score.section===3&&hit&&a.cue[0]===0)dark++;
 }
 assert.equal(sections.size,4);
 assert.ok(dark>1);
 assert.ok(peaks.length>=2);
 for(let i=1;i<peaks.length;i++)assert.ok(peaks[i]-peaks[i-1]>=17*60);
});

test('the focus passage unfolds one coarser Hilbert grid and gives the full path back',()=>{
 const {tick,s,a}=stage({model:66});
 const order=[];
 for(let i=0;i<18*60;i++){
  tick(i%30===0?.64:0);
  if([210,630,995].includes(i))order.push(s.order);
 }
 assert.equal(order[0],5);
 assert.ok(order[1]<order[0]);
 assert.equal(order[2],order[0]);
 const clock=s.clock;
 a.reducedMotion=true;
 tick(1);
 assert.equal(s.clock,clock);
 assert.equal(s.order,3);
 assert.ok(s.cue.every(v=>!v));
 assert.equal(s.lens,null);
});

test('Hilbert depth is still visible on a small target with only its own response enabled',()=>{
 const {s,tick,a}=stage({model:64|4096,fps:20,side:144});
 for(let i=0;i<40;i++)tick();
 assert.ok(s.order>3);
 a.presetParams.model=64|8192;
 for(let i=0;i<40;i++)tick(1);
 assert.equal(s.order,3);
 assert.ok(s.cue.every(v=>!v));
});
