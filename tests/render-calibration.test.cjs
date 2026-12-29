const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../render-quality.js'),'utf8');
const workerUrl='./render-probe.js';

function setup({mode='auto',hidden=false,offscreen=true,mobile=false}={}){
 const a={},workers=[],timers=new Map(),listeners=new Map();
 const control={value:mode};
 const p={width:1920,height:1080,drawingContext:{},pixelDensity(value){return value;}};
 let timerId=0,now=0;
 const context={
  document:{
   hidden,
   addEventListener(type,listener){listeners.set(type,listener);},
   removeEventListener(type,listener){if(listeners.get(type)===listener)listeners.delete(type);}
  },
  window:{
   devicePixelRatio:mobile?3:1,matchMedia:()=>({matches:mobile}),
   OffscreenCanvas:offscreen?class {}:undefined,
   Worker:class {
    constructor(url){this.url=url;this.terminated=0;workers.push(this);}
    terminate(){this.terminated++;}
   }
  },
  performance:{now:()=>now},
  setTimeout(callback){timers.set(++timerId,callback);return timerId;},
  clearTimeout(id){timers.delete(id);}
 };
 vm.runInNewContext(source,context);
 const baseline=context.measureRenderBudget(workerUrl,mode);
 const quality=context.createRenderQuality(control,{},a,baseline);
 const flags={nativeShader:true,directWebGL:true,adaptiveBloom:true};
 function apply(){
  quality.apply(p,flags);
  return a.shaderScale;
 }
 function scene(key='shader'){
  quality.scene(key,'// @optics test',{},null,undefined,28,false,flags)(p);
  return apply();
 }
 function timeout(elapsed=0){
  now+=elapsed;
  const [id,callback]=timers.entries().next().value;
  timers.delete(id);
  callback();
 }
 return {a,quality,workers,timers,listeners,p,flags,apply,scene,timeout,advance:ms=>{now+=ms;}};
}

test('Auto runs one probe and starts a costly shader below native scale without an overload warning',()=>{
 const {a,quality,workers,timers,scene}=setup();
 assert.equal(workers.length,1);
 const [worker]=workers;
 assert.equal(worker.url,workerUrl);
 worker.onmessage({data:1.5});
 assert.equal(workers.length,1);
 assert.equal(worker.terminated,1);
 assert.equal(timers.size,0);
 assert.ok(scene()<1);
 assert.equal(a.qualityReason,'calibrated');
 assert.equal(quality.reduction,'');
});

test('a fast probe keeps native resolution and manual quality skips the probe',()=>{
 const fast=setup();
 fast.workers[0].onmessage({data:.15});
 assert.equal(fast.scene(),1);

 assert.equal(setup({mode:'invalid'}).workers.length,1);
 const manual=setup({mode:'ultra'});
 assert.equal(manual.workers.length,0);
 assert.equal(manual.scene(),2);
});

test('calibration applied after scene selection takes effect on the next scene',()=>{
 const {workers,scene,apply}=setup();
 const initialScale=scene();
 workers[0].onmessage({data:1.5});
 assert.equal(apply(),initialScale);
 assert.ok(scene('next-shader')<initialScale);
});

test('worker errors and timeouts clean up and ignore late results',()=>{
 for(const failure of ['error','timeout']){
  const {workers,timers,scene,timeout}=setup();
  const [worker]=workers;
  const lateMessage=worker.onmessage;
  if(failure==='error')worker.onerror({preventDefault(){}});
  else timeout();
  assert.equal(worker.terminated,1,failure);
  assert.equal(timers.size,0,failure);
  lateMessage({data:1.5});
  assert.equal(scene(),1,failure);
 }
});

test('calibration skips hidden or unsupported environments',()=>{
 for(const options of [{hidden:true},{offscreen:false}]){
  const {workers}=setup(options);
  assert.equal(workers.length,0);
 }
});

test('an unresponsive foreground tab starts gently without capping future scenes',()=>{
 const {p,timeout,scene,apply,advance}=setup({mobile:true});
 p.width=390;p.height=844;
 timeout(1600);
 assert.equal(scene(),.5);
 advance(6000);
 assert.equal(apply(),.5);
 assert.equal(scene('next'),1);
});

test('visibility changes cancel the worker and invalid measurements leave the estimate intact',()=>{
 const {workers,listeners,quality}=setup();
 listeners.get('visibilitychange')();
 assert.equal(workers[0].terminated,1);
 assert.equal(listeners.size,0);
 assert.equal(quality.baseline.source,'estimate');
 for(const data of [null,undefined,0,-1,Infinity,NaN]){
  const f=setup();
  f.workers[0].onmessage({data});
  assert.equal(f.quality.baseline.source,'estimate');
 }
});

test('a slow result respects readable canvases, ordinary 2D and stable per-scene quality',()=>{
 const {workers,quality,flags,p,scene,apply,a}=setup();
 workers[0].onmessage({data:1.5});
 quality.scene('2d','',{},null,undefined,12,false,{nativeShader:false})(p);
 assert.equal(apply(),1);
 quality.scene('meter','// @putsputs-readable-canvas',{},null,undefined,24,false,flags)(p);
 assert.equal(apply(),1);
 const cold=scene();
 p.deltaTime=1000/60;
 for(let i=0;i<300;i++)quality.observe(p,true);
 assert.ok(apply()>cold);
 scene('other');
 assert.ok(scene()>cold);
 assert.equal(a.qualityReason,'remembered');
});

test('a fast GPU cannot raise a preset-specific cold cap',()=>{
 const {workers,quality,p,apply,flags}=setup();
 workers[0].onmessage({data:.1});
 quality.scene('limited','',{},null,960*540,28,false,flags)(p);
 assert.equal(apply(),.5);
});

test('only sustained low measured shader detail triggers the lighter-version message',()=>{
 for(const sample of [1.4,.12,null,'busy']){
  const {workers,p,quality,scene,apply,timeout}=setup({mobile:true});
  p.width=390;p.height=844;p.deltaTime=1000/60;
  if(sample==='busy')timeout(1600);
  else workers[0].onmessage({data:sample});
  scene();
  assert.equal(quality.notice(0),false);
  assert.equal(quality.simplified,false);
  function run(start,end){
   let reported;
   for(let i=start;i<end;i++){
    quality.observe(p,true);
    apply();
    reported=quality.notice(i*p.deltaTime);
   }
   return reported;
  }
  assert.equal(run(0,120),false);
  const limited=sample==='busy'||sample===1.4;
  assert.equal(run(120,210),limited);
  assert.equal(quality.simplified,limited);
  assert.equal(run(210,1800),false);
  assert.equal(quality.simplified,false);
 }
});
