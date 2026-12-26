// Chrome integration. Compare actual transferred pixels, not RAF counters.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const url='http://localhost:7777/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage({viewport:{width:960,height:540}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  await page.addInitScript(()=>{
   window.Worker=class extends Worker{
    constructor(src,...rest){
     super(src,...rest);
     if(String(src).includes('stage-worker.js')){
      window.testStageWorker=this;
      this.addEventListener('message',event=>{
       if(event.data.bitmap)window.pendingDraws[event.data.id]--;
      });
     }
    }
    postMessage(message,...rest){
     if(message.op==='draw'){
      const n=(window.pendingDraws[message.id]??0)+1;
      window.pendingDraws[message.id]=n;
      window.maxDraws=Math.max(window.maxDraws,n);
      if(message.reuseAudio){
       if(message.frame.spectrum||message.frame.waveform||message.frame.stereo?.left||message.frame.stereo?.right)
        throw Error('Repeated audio block');
       window.reusedBlocks++;
      }
     }
     super.postMessage(message,...rest);
    }
   };
   window.pendingDraws={};window.maxDraws=0;window.reusedBlocks=0;
  });
  await page.goto(url+'?preset=terrain-history');
  await page.waitForFunction(()=>typeof drawCode==='function'&&state.rows?.length);
  const cases=require('node:fs').readdirSync(require('node:path').join(__dirname,'../presets'))
   .filter(x=>x.endsWith('.frag')&&!x.includes('zen-string-spiral'));
  const result=await page.evaluate(async names=>{
   const host={width:256,height:144};
   const surface=document.createElement('canvas');
   surface.width=host.width;surface.height=host.height;
   const ctx=surface.getContext('2d',{willReadFrequently:true});
   let pixels;
   const input={directWebGL:true,drawFinishedShader:window.drawFinishedShader,
    presentWebGL(canvas){
     ctx.drawImage(canvas,0,0);
     pixels=ctx.getImageData(0,0,host.width,host.height).data;
    },
    dt:1/60,analysisDt:1/60,shaderScale:1,shaderTier:3,time:2,seed:1337,
    bass:.7,mid:.35,treble:.2,level:.22,presetParams:{model:0},
    spectrum:new Float32Array(1024).fill(.4),waveform:new Float32Array(2048).fill(.2),
    stereo:{available:true,width:.5,left:{waveform:new Float32Array(1024).fill(.2),spectrum:new Uint8Array(512).fill(17)},
     right:{waveform:new Float32Array(1024).fill(.5),spectrum:new Uint8Array(512).fill(129)}}};
   let worst=0;
   for(const name of names){
    const code=await (await fetch('./presets/'+name)).text();
    await PresetDependencies.load(code);
    const local=ShaderStudio.compile(code,{stage:true});
    const threaded=await StageRenderer.compile(code,{stage:true});
    if(!threaded.offscreen)throw Error(name+' unexpectedly fell back');
    for(const shader of [local,threaded]){
     shader.setUniform('iSceneSeed',[.1,.2,.3,.4]);
     const slider=shader.sliders[0];
     if(slider)shader.set(slider,slider.min);
    }
    let original;
    for(let i=0;i<4;i++){
     input.time=2+i/60;
     input.analysisSequence=Math.floor(i/2)+1;
     input.shaderTier=[3,1,3,3][i];
     input.presetParams.model=i%2;
     input.presetParams.dynamicColor=i%2===1;
     input.spectrum.fill(.15+Math.floor(i/2)*.1);
     const until=performance.now()+6000;
     while(threaded.completed<i&&performance.now()<until)await new Promise(requestAnimationFrame);
     if(threaded.completed!==i)throw Error('No frame for '+name);
     pixels=null;
     // draw submits the present input and exposes the previous completed frame.
     threaded.draw(host,input);
     if(original){
      let diff=0;
      for(let j=0;j<pixels.length;j++)diff+=Math.abs(pixels[j]-original[j]);
      const mae=diff/(pixels.length*.75);
      worst=Math.max(worst,mae);
      if(mae>1)throw Error(name+' RGB MAE '+mae+' at '+i);
     }
     local.draw(host,input);
     original=pixels;
    }
    for(let i=0;i<20;i++)threaded.draw(host,input);
    const limit=performance.now()+3000;
    while(threaded.completed===3&&performance.now()<limit)await new Promise(requestAnimationFrame);
    local.dispose();threaded.dispose();threaded.dispose();
   }
   return {count:names.length,frames:3*names.length,worst,maxDraws};
  },cases);
  assert.equal(result.maxDraws,1);
  assert.ok(await page.evaluate(()=>window.reusedBlocks>0));
  console.log(result);
  await page.evaluate(()=>{$('demo').click();presetLibrary.load('file:presets/shader-menger.frag');});
  await page.waitForFunction(()=>!visualTransition.active&&state.stageShader?.completed>15&&document.querySelector('#stage canvas[data-renderer=worker]'));
  await page.evaluate(()=>presetLibrary.load('file:presets/shader-opal.frag'));
  await page.waitForFunction(()=>!visualTransition.active&&drawCode.analyticsPreset.endsWith('shader-opal.frag')&&state.stageShader?.completed>15);
  await page.evaluate(()=>presetLibrary.load('file:presets/shader-menger.frag'));
  await page.waitForFunction(()=>!visualTransition.active&&drawCode.analyticsPreset.endsWith('shader-menger.frag')&&state.stageShader?.completed>15);
  await page.waitForFunction(()=>Number.isFinite(a.workerCpuMs));
  const metrics=await page.evaluate(()=>({cacheHits:state.stageShader.openStats.hits,cpu:a.workerCpuMs,gpu:a.gpuFrameMs}));
  console.log(metrics);
  assert.ok(metrics.cacheHits>0&&Number.isFinite(metrics.cpu));
  assert.equal(await page.evaluate(async()=>{
   try{await StageRenderer.compile('#version 300 es\ninvalid shader');}catch{return state.stageShader.offscreen;}
   return false;
  }),true);
  for(const type of ['error','messageerror']){
   // Each failure disables the worker for this page's lifetime.
   if(type==='messageerror'){
    await page.goto(url+'?preset=shader-menger');
    await page.waitForFunction(()=>typeof state!=='undefined'&&state.stageShader?.completed>5);
   }
   await page.evaluate(type=>{
    codeEditor.setValue('// uncommitted draft');
    testStageWorker.dispatchEvent(type==='error'?new Event(type,{cancelable:true}):new MessageEvent(type));
   },type);
   await page.waitForFunction(()=>document.querySelector('#stage .direct-webgl-stage:not([data-renderer])')?.width>1,null,{timeout:5000});
   assert.deepEqual(await page.evaluate(()=>[codeEditor.getValue(),$('error').textContent,document.querySelectorAll('#stage .direct-webgl-stage').length]),
    ['// uncommitted draft','',1]);
   assert.deepEqual(errors,[]);
   console.log('Worker recovery and draft retained after',type);
  }
  const unsupported=await browser.newPage();
  await unsupported.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  await unsupported.addInitScript(()=>window.Worker=undefined);
  await unsupported.goto(url+'?preset=shader-opal');
  await unsupported.waitForFunction(()=>document.querySelector('#stage .direct-webgl-stage')?.width>1);
  assert.deepEqual(await unsupported.evaluate(()=>[Boolean(state.stageShader?.offscreen),$('error').textContent]),[false,'']);
  console.log('No Worker fallback passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
