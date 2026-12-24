const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const app=fs.readFileSync(require.resolve('../app.js'),'utf8');
const createClock=new Function(app.slice(app.indexOf('function createAnalysisClock'),app.indexOf('const analysisClock='))+'return createAnalysisClock;')();
const source=fs.readFileSync(require.resolve('../render-quality.js'),'utf8');
function controller(pixels,mode='auto'){
 const output={},dialog={open:false},p={width:3840,height:2160,drawingContext:{},pixelDensity(){}};
 const env={document:{},window:{devicePixelRatio:1},performance};
 vm.runInNewContext(source,env);
 const quality=env.createRenderQuality({value:mode},dialog,output);
 quality.reset(p,pixels);
 return {dialog,env,output,p,quality,run(hz,seconds,effects=false,model=false,geometry=false){
  p.deltaTime=1000/hz;
  for(let i=0;i<hz*seconds;i++)quality.observe(p,true,effects,model,geometry);
  quality.apply(p,{nativeShader:true,directWebGL:true});
  return {...output};
 }};
}
for(const hz of [15,24,30,50,60,90,120,144]){
 test('independent 60 Hz analysis, no dropped or repeated transients at '+hz+' Hz',()=>{
  const g={enabled:true,lastHit:-10},signal={groups:{low:g},rhythm:{}};
  let samples=0,hits=0,onsets=0;
  const clock=createClock(signal,t=>{
   if(samples%30===5){g.lastHit=t;signal.rhythm.onset=.75;}
   else signal.rhythm.onset=0;
   samples++;
  });
  // 720 ticks/s represents every test interval except 50 Hz, which
  // uses an independent deadline below.
  let next=0;
  for(let i=0;i<7200;i++){
   const now=i*1000/720;
   if(i%12===0)clock.sample(now,0);
   if(now>=next){
    next+=1000/hz;
    clock.sample(now,0);
    clock.consume();hits+=Number(g.hit);onsets+=Number(signal.rhythm.onset===.75);
   }
  }
  assert.equal(samples,600);
  assert.equal(hits,20);assert.equal(onsets,20);
 });
}
test('late ticks skip backlog and a source change discards pending attacks',()=>{
 const frames=[],signal={rhythm:{}};
 const clock=createClock(signal,(now,dt)=>{frames.push(dt);signal.rhythm.onset=now===0?1:0;});
 clock.sample(0,0);clock.sample(2,1);clock.consume();
 assert.equal(signal.rhythm.onset,0);
 clock.sample(210,1);clock.sample(210,1);clock.sample(12000,1);
 assert.equal(frames.length,4);assert.ok(frames.every(dt=>dt>0&&dt<=.1));
 assert.ok(clock.delay(12000)>=16);
});
test('an initial pixel cap sets detail before frame one',()=>{
 const result=controller(1280*720).run(60,0);
 assert.equal(result.shaderScale,1/3);assert.equal(result.shaderTier,0);
});
test('moderate overload on optical scenes trades effects first, then recovers',()=>{
 const q=controller(),low=q.run(48,1.4,true);
 assert.equal(low.shaderTier,2);assert.equal(low.shaderScale,1);
 assert.equal(q.run(60,8,true).shaderTier,3);
});
test('a real 50 Hz cadence and temporary caps never force downsizing',()=>{
 const q=controller();
 assert.equal(q.run(50,10).shaderScale,1);
 q.dialog.open=true;assert.equal(q.run(24,8).shaderScale,1);
 q.dialog.open=false;q.env.document.hidden=true;
 assert.equal(q.run(10,8).shaderScale,1);
 q.env.document.hidden=false;
 assert.equal(q.run(24,8,false,true).shaderScale,1);
 assert.equal(q.run(60,5).presentationLimit,0);
});
test('only Auto limits presentation at the pixel floor and probes for recovery',()=>{
 for(const [fps,target] of [[20,24],[30,30]]){
  const q=controller();
  const low=q.run(fps,4);
  assert.equal(low.shaderScale,.25);
  assert.equal(low.presentationLimit,target);
  assert.equal(q.run(target,3).presentationLimit,target);
  assert.equal(q.run(target,3.2).presentationLimit,0);
  assert.ok(q.run(60,4).shaderScale>.25);
 }
 assert.equal(controller(Infinity,'detail').run(20,8).presentationLimit,0);
});

test('CPU-heavy meshes reduce geometry before resolution and recover in stages',()=>{
 const q=controller();
 q.output.renderFrameMs=22;
 const first=q.run(30,1.4,false,false,true);
 assert.equal(first.shaderScale,1);
 assert.equal(first.shaderTier,1);
 assert.equal(first.qualityReason,'geometry');
 const second=q.run(30,1.2,false,false,true);
 assert.equal(second.shaderTier,0);
 assert.equal(second.shaderScale,1);
 q.output.renderFrameMs=3;
 assert.equal(q.run(60,10,false,false,true).shaderTier,1);
 assert.equal(q.run(60,10,false,false,true).shaderTier,3);
});

test('only stable Auto settings follow a shader on the same display',()=>{
 const q=controller(),profile={};
 q.quality.reset(q.p,Infinity,profile);
 q.run(30,1.4);
 assert.equal(profile.scale,undefined);
 q.run(60,1.6);
 assert.equal(profile.scale,.5);
 q.quality.reset(q.p,Infinity,profile);
 assert.equal(q.run(60,0).shaderScale,.5);
 assert.ok(q.run(60,3).shaderScale>.5);
 q.p.width=1440;
 q.quality.reset(q.p,Infinity,profile);
 assert.equal(q.run(60,0).shaderScale,1);
 q.p.width=3840;
 q.env.window.devicePixelRatio=2;
 q.quality.reset(q.p,Infinity,profile);
 assert.equal(q.run(60,0).shaderScale,1);
 q.env.window.devicePixelRatio=1;
 profile.at-=120001;
 q.quality.reset(q.p,Infinity,profile);
 assert.equal(q.run(60,0).shaderScale,1);
});
test('optical effects recover after an Auto warm start',()=>{
 const q=controller(),profile={};
 q.quality.reset(q.p,Infinity,profile);
 q.run(48,1.4,true);
 q.run(60,1.6,true);
 q.quality.reset(q.p,Infinity,profile);
 assert.equal(q.run(60,0,true).shaderTier,2);
 assert.equal(q.run(60,8,true).shaderTier,3);
});

test('scene profiles follow model and uniform choices above the cold pixel cap',()=>{
 const q=controller(),renderer={},look={options:{value:0},fields:[{name:'uniform:shape',options:['a','b']}],values:{'uniform:shape':0}};
 const sync=q.quality.scene('preset','source',look,renderer,1280*720,4,true);
 sync(q.p);
 const first=renderer.qualityProfile;
 Object.assign(first,{width:3840,height:2160,dpr:1,at:performance.now(),scale:.8,detail:2});
 look.options.value=1;sync(q.p);
 assert.notEqual(renderer.qualityProfile,first);
 assert.equal(q.run(60,0).shaderScale,1/3);
 look.options.value=0;sync(q.p);
 assert.equal(renderer.qualityProfile,first);
 assert.equal(q.run(60,0).shaderScale,.8);
 look.values['uniform:shape']=1;sync(q.p);
 assert.notEqual(renderer.qualityProfile,first);
 look.values['uniform:shape']=0;sync(q.p);
 assert.equal(renderer.qualityProfile,first);
 q.p.width=1920;sync(q.p,true);
 assert.equal(q.run(60,0).shaderScale,Math.sqrt(1280*720/(1920*2160)));
 const other=q.quality.scene('preset','changed source',look,renderer,1280*720,4,true);
 other(q.p);
 assert.notEqual(renderer.qualityProfile,first);
});

test('Auto budgets surface memory while manual quality remains explicit',()=>{
 const q=controller();
 const env={document:{},window:{devicePixelRatio:1,navigator:{deviceMemory:2}},performance};
 vm.runInNewContext(source,env);
 const control={value:'auto'},quality=env.createRenderQuality(control,{open:false},q.output);
 quality.reset(q.p,Infinity,undefined,16);
 quality.apply(q.p,{nativeShader:true,directWebGL:true});
 assert.equal(q.output.renderBudgetBytes,64*1024*1024);
 assert.ok(q.output.estimatedRenderBytes<=q.output.renderBudgetBytes+1);
 control.value='ultra';
 quality.apply(q.p,{nativeShader:true,directWebGL:true});
 assert.equal(q.output.renderBudgetBytes,undefined);
 assert.equal(q.output.shaderScale,2);
 assert.ok(q.output.estimatedRenderBytes>64*1024*1024);
});

test('CPU-bound geometry uses cadence at minimum detail while GPU load scales down',()=>{
 const cpu=controller();cpu.quality.reset(cpu.p,Infinity,undefined,0,true);cpu.output.renderFrameMs=30;cpu.output.gpuFrameMs=4;
 const reduced=cpu.run(24,5,false,false,true);
 assert.equal(reduced.shaderTier,0);
 assert.equal(reduced.shaderScale,1);
 assert.equal(reduced.presentationLimit,24);
 const gpu=controller();gpu.output.renderFrameMs=3;gpu.output.gpuFrameMs=30;
 const scaled=gpu.run(24,5,false,false,true);
 assert.ok(scaled.shaderScale<1);
 assert.equal(scaled.renderBottleneck,'gpu');
});

test('compact bloom uses separate entry and exit thresholds in Auto',()=>{
 const q=controller();
 function apply(){q.quality.apply(q.p,{nativeShader:true,directWebGL:true});return q.output.compactBloom;}
 q.output.gpuFrameMs=14;assert.equal(apply(),false);
 q.output.gpuFrameMs=16;assert.equal(apply(),true);
 q.output.gpuFrameMs=14;assert.equal(apply(),true);
 q.output.gpuFrameMs=11;assert.equal(apply(),false);
 q.output.gpuFrameMs=14;assert.equal(apply(),false);
});
