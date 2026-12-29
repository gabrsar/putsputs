const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../render-quality.js'),'utf8');
function simulate(mode='auto',shader=true,recorder){
 const sketch={width:1920,height:1080,drawingContext:{},pixelDensity(v){return v}};
 const output={};
 const context={document:{},window:{devicePixelRatio:1,VisualRecorder:recorder},performance};
 vm.runInNewContext(source,context);
 const quality=context.createRenderQuality({value:mode},{},output);
 quality.reset(sketch);
 return (fps,seconds)=>{
  sketch.deltaTime=1000/fps;
  for(let i=0;i<fps*seconds;i++)quality.observe(sketch,shader);
  quality.apply(sketch,{nativeShader:shader,directWebGL:true});
  return {...output};
 };
}
test('sustained overload halves dimensions, then recovers in steps',()=>{
 const run=simulate();
 assert.equal(run(30,1.4).shaderScale,.5);
 assert.equal(run(30,1).shaderScale,.25);
 assert.equal(run(30,3).shaderTier,0);
 assert.equal(run(60,3).shaderScale,.3);
 assert.equal(run(60,40).shaderScale,2);
});
test('a failed probe returns to the stable scale and narrows the next step',()=>{
 const run=simulate();
 assert.equal(run(60,3).shaderScale,1.2);
 assert.equal(run(30,1).shaderScale,1);
 assert.equal(run(60,3).shaderScale,1.1);
});
test('canvas adapts to moderate load and manual resolution stays fixed',()=>{
 const run=simulate('auto',false);
 assert.equal(run(48,1.5).pixelDensity,.9);
 assert.equal(run(60,35).renderScale,2);
 assert.equal(simulate('detail')(25,5).shaderScale,1);
});

test('recording suspends supersampling in Auto but preserves load shedding and manual detail',()=>{
 const recorder={active:false};
 const run=simulate('auto',true,recorder);
 assert.equal(run(60,20).shaderScale,2);
 recorder.active=true;
 assert.equal(run(60,1/60).shaderScale,1);
 assert.equal(run(60,20).shaderScale,1);
 assert.ok(run(30,1).shaderScale<1);
 assert.equal(run(60,40).shaderScale,1);
 assert.equal(simulate('ultra',true,recorder)(60,3).shaderScale,2);
 recorder.active=false;
 assert.equal(run(60,20).shaderScale,2);
});

test('symbol rain probes live audio, backs off on missed worker frames and waits before retrying',()=>{
 const p={width:3840,height:2160,deltaTime:1000/60};
 const a={level:0},control={value:'auto'};
 const context={document:{},window:{devicePixelRatio:1},performance};
 vm.runInNewContext(source,context);
 const quality=context.createRenderQuality(control,{},a);
 const code=fs.readFileSync(require.resolve('../presets/motion-study-09.frag'),'utf8');
 const sync=quality.scene('09',code,{},null);
 sync(p);
 let completed=0;
 function run(seconds,rate=60){
  for(let i=0;i<seconds*60;i++){
   completed+=rate/60;
   quality.observe(p,true,true,false,false,Math.floor(completed));
  }
  return a.rainLimit;
 }
 assert.equal(run(5),120);
 a.level=.3;
 assert.equal(run(4),140);
 assert.equal(run(1,48),98);
 assert.equal(run(15),98);
 assert.ok(run(8)>98);
 assert.equal(run(30),200);
 control.value='detail';
 sync(p);
 assert.equal(run(5),undefined);
 control.value='auto';
 quality.scene('other','',{},null)(p);
 assert.equal(run(5),undefined);
});

test('readable canvas sheds supersampling, then cadence, keeping unrelated visuals adaptive',()=>{
 const script=fs.readFileSync(require.resolve('../presets/reprise.js'),'utf8');
 const p={width:390,height:844,deltaTime:1000/22,pixelDensity(v){return v},drawingContext:{}};
 const context={document:{},window:{devicePixelRatio:2},performance},a={};
 vm.runInNewContext(source,context);
 const quality=context.createRenderQuality({value:'auto'},{},a);
 function overload(code){
  quality.scene('file:local',code,{},null,Infinity,12)(p);
  for(let i=0;i<100;i++)quality.observe(p,false);
  quality.apply(p,{});
  return a.pixelDensity;
 }
 assert.equal(overload(script),1);
 assert.equal(a.presentationLimit,24);
 assert.equal(overload('// @putsputs-sharp-canvas'),.25);
});

test('Fenolite retains legible labels under load without changing fluorescent views',()=>{
 const code=fs.readFileSync(require.resolve('../presets/vfd.js'),'utf8');
 const context={document:{},window:{devicePixelRatio:1,PutsVFD:{
  variantSlots:['observatory','fenolite','fenolite-macro'],ledModels:['fenolite','fenolite-macro']
 }},performance};
 vm.runInNewContext(source,context);
 const a={},p={width:1920,height:1080,deltaTime:1000/30,pixelDensity(){},drawingContext:{}};
 const q=context.createRenderQuality({value:'auto'},{},a);
 const look={options:{value:1}},sync=q.scene('file:presets/vfd.js',code,look,null,Infinity,24);
 for(const [model,width,floor] of [[1,1920,1],[2,3840,.5],[0,1920,.25]]){
  p.width=width;p.height=width*9/16;look.options.value=model;sync(p);
  for(let i=0;i<150;i++)q.observe(p,true);
  q.apply(p,{nativeShader:true,directWebGL:true});
  assert.equal(a.shaderScale,floor);
 }
});

function phone({mode='auto',touch=true,memory=8,width=390,height=844}={}){
 const p={width,height,drawingContext:{},pixelDensity(){}},a={};
 const env={document:{},performance,window:{devicePixelRatio:3,
  navigator:{deviceMemory:memory},matchMedia:()=>({matches:touch})}};
 vm.runInNewContext(source,env);
 const q=env.createRenderQuality({value:mode},{},a);
 q.reset(p);
 let completed=0;
 return (hz=60,seconds=0,delivered=hz)=>{
  p.deltaTime=1000/hz;
  for(let i=0;i<seconds*hz;i++){
   completed+=delivered/hz;
   q.observe(p,true,true,false,false,Math.floor(completed));
  }
  q.apply(p,{nativeShader:true,directWebGL:true});
  return {...a,reduction:q.reduction,cadence:q.cadence};
 };
}
test('touch Auto opens cheaply, probes detail before DPR and bounds tablet fill rate',()=>{
 const run=phone(),first=run();
 assert.equal(first.shaderScale,1.35);
 assert.equal(first.cadence,0);
 assert.equal(phone()(120,2).cadence,60);
 assert.equal(phone({touch:false})(120,2).cadence,0);
 assert.equal(first.shaderTier,2);
 assert.equal(first.reduction,'');
 const stable=run(60,4);
 assert.equal(stable.shaderTier,3);
 assert.equal(stable.shaderScale,first.shaderScale);
 assert.equal(run(60,22).shaderScale,2);
 const small=phone({memory:4,width:844,height:390});
 assert.equal(small().shaderScale,1);
 assert.equal(small(60,30).shaderScale,1.5);
 const tablet=phone({width:768,height:1024});
 assert.ok(tablet(60,30).shaderScale**2*768*1024<=1600001);
});
test('a regular 30 Hz mobile host holds quality, a slow worker still triggers backoff',()=>{
 const run=phone();
 assert.equal(run(30,10).shaderScale,1.35);
 assert.equal(run(30,5,18).presentationLimit,24);
 assert.equal(run(60,36).shaderScale,2);
});
test('a small desktop window and explicit mobile quality choices keep their resolution',()=>{
 assert.equal(phone({touch:false})().shaderScale,3);
 assert.equal(phone({touch:false})().cadence,0);
 for(const mode of ['detail','ultra'])assert.equal(phone({mode})(20,5).shaderScale,3);
});
