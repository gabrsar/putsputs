const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const draw=new Function('p','a','s','window','ShaderStudio',
 fs.readFileSync(require.resolve('../presets/fractal-julia.js'),'utf8'));

function camera(fps=60){
 const s={},u={},dt=1/fps;
 let released=0;
 const studio={compile:()=>({setUniform(k,v){u[k]=v},draw(){},dispose(){released++}})};
 function tick(level,{model=4,hit=0,calm=false,gain=.65,raw=level,height=1080}={}){
  const api={avsShaderAudio:()=>({body:[level,level,level],previous:[raw],phrase:level,attack:[hit,0,0]})};
  draw({width:height*16/9,height},{dt,analysisDt:dt,reducedMotion:calm,shaderScale:1,
   presetParams:{model,audioZoom:gain}},s,api,studio);
  return u;
 }
 return {s,tick,get released(){return released}};
}

test('Mandelbrot 4 · visits six distinct islands, with continuous scale and a silent return',()=>{
 const {tick,s}=camera(30),centres=new Set();
 let last=.98;
 for(let i=0;i<30*90;i++){
  const {cameraCenter,cameraZoom}=tick(.82);
  assert.ok(Math.abs(Math.log(cameraZoom/last))<.06);
  if(s.mandel4.leg>=1)centres.add(cameraCenter.join(','));
  last=cameraZoom;
 }
 assert.equal(centres.size,6);
 for(let i=0;i<240;i++)tick(0);
 assert.deepEqual(tick(0).cameraCenter,[-.69,0]);
 assert.equal(s.mandel4.leg,0);
});

test('Mandelbrot 4 · variation waits for the full view, and disabling audio zoom prevents travel',()=>{
 const {tick,s}=camera();
 for(let i=0;i<240;i++)tick(.9,{gain:0});
 assert.equal(s.mandel4.leg,0);
 for(let i=0;i<180;i++)tick(.9);
 const island=s.mandel4.island;
 assert.ok(s.mandel4.leg>0);
 tick(.9,{model:4|524288});
 assert.equal(s.mandel4.island,island);
 assert.deepEqual(tick(.9,{model:6,calm:true}).cameraCenter,[-.69,0]);
 assert.equal(s.mandel4.flare,0);
});

test('Mandelbrot 4 · use raw bass on a rare attack, never relaunch on a held note',()=>{
 for(const fps of [20,60,120]){
  const {tick}=camera(fps);
  assert.equal(tick(.2,{hit:1,raw:1}).flare,1);
  for(let i=0;i<fps*5;i++)assert.ok(tick(1,{hit:1}).flare<1);
  tick(0);
  assert.ok(tick(.6,{hit:1}).flare<.001);
  assert.equal(tick(.9,{model:8196,hit:1,raw:1}).flare,0);
 }
});

test('Mandelbrot 4 · preserve precision and release both shader contexts on round trip',()=>{
 const cam=camera(20);
 for(let i=0;i<600;i++){
  const {cameraZoom}=cam.tick(.9,{model:6,height:16384});
  assert.ok(2.7/(16384*cameraZoom)>=2**-20);
 }
 cam.tick(0,{model:0});
 assert.equal(cam.s.mandel4,null);
 assert.deepEqual(cam.tick(0).cameraCenter,[-.69,0]);
 assert.equal(cam.released,2);
});
