// Chrome, real 4K stage. Check remembered quality, delivery, prewarming and
// that a MilkDrop handoff never advances both feedback simulations.
const assert=require('node:assert/strict');
const {chromium}=require('../lab-src/node_modules/playwright');
const url='http://localhost:7777/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage({viewport:{width:3840,height:2160}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  await page.goto(url+'?preset=terrain-history');
  await page.waitForFunction(()=>typeof state!=='undefined'&&state.rows?.length);
  await page.evaluate(()=>{$('demo').click();qualityControl.value='auto';});
  const load=async name=>{
   const key='file:presets/'+name;
   await page.evaluate(k=>presetLibrary.load(k),key);
   await page.waitForFunction(k=>drawCode?.analyticsPreset===k&&!visualTransition.active&&
    (state.stageShader?.completed>3||state.milkdrop?.ready),key,{timeout:16000});
   assert.equal(await page.evaluate(()=>$('error').textContent),'');
  };
  await load('zen-pond-garden.frag');
  await page.waitForFunction(()=>state.stageShader.qualityProfile.scale>=.47,null,{timeout:20000});
  const stable=await page.evaluate(()=>{
   window.gardenProfile=state.stageShader.qualityProfile;
   return gardenProfile.scale;
  });
  await load('shader-menger.frag');
  await load('zen-pond-garden.frag');
  await page.waitForFunction(()=>Number.isFinite(a.workerDeliveryMs));
  const result=await page.evaluate(()=>({
   same:state.stageShader.qualityProfile===gardenProfile,scale:a.shaderScale,remembered:gardenProfile.scale,
   reason:a.qualityReason,latency:a.audioToImageMs,delivery:a.workerDeliveryMs,
   lag:a.analysisSequence-a.deliveredAnalysisSequence
  }));
  console.log({stable,...result});
  assert.ok(result.same&&result.scale===result.remembered&&result.scale>1/3);
  assert.equal(result.reason,'remembered');
  assert.ok(result.latency>=result.delivery&&result.delivery>=0&&result.lag>=0);
  await page.setViewportSize({width:1280,height:720});
  for(const name of ['wireframe-peaks','wireframe-orbital']){
   const key='file:presets/'+name+'.js';
   await page.evaluate(k=>presetLibrary.load(k),key);
   await page.waitForFunction(k=>drawCode.analyticsPreset===k&&!visualTransition.active&&
    state.geometry?.completed>5&&document.querySelector('#stage canvas[data-renderer=worker]'),key,{timeout:12000});
   assert.ok(await page.evaluate(()=>{
    const layer=document.querySelector('#stage canvas[data-renderer=worker]');
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    ctx.drawImage(layer,0,0,300,150);
    return ctx.getImageData(0,0,300,150).data.some((v,i)=>i%4!==3&&v>10);
   }),name+' has no visible pixels');
  }
  await load('milkdrop-sawtooth-grin-roam.js');
  await page.evaluate(()=>{
   const old=state.milkdrop.visualizer,render=old.render;
   window.outgoingFrames=0;
   old.render=function(...args){
    if(visualTransition.active)outgoingFrames++;
    return render.apply(this,args);
   };
  });
  await load('milkdrop-witchcraft-reloaded.js');
  assert.equal(await page.evaluate(()=>outgoingFrames),0);
  await page.evaluate(()=>{
   const sequence=['file:presets/shader-opal.frag','file:presets/shader-menger.frag'];
   const warm=StageRenderer.warm;
   window.hints=[];
   StageRenderer.warm=code=>{hints.push({code,current:drawCode.analyticsPreset});return warm(code);};
   presetLibrary.startSequence(sequence);
   const picker=$('shuffle-interval');
   picker.value='dynamic';picker.dispatchEvent(new Event('change'));
  });
  await page.waitForFunction(()=>hints.length>0,null,{timeout:12000});
  const warm=await page.evaluate(async()=>{
   presetLibrary.hold();
   const other=hints[0].current.endsWith('opal.frag')?'menger':'opal';
   return hints.length===1&&hints[0].code===await presetLibrary.getCode('file:presets/shader-'+other+'.frag');
  });
  assert.ok(warm);
  assert.deepEqual(errors,[]);
  console.log('MilkDrop handoff and shuffle candidate passed');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
