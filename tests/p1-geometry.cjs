// Compare the current library code on the local host and the worker.
const assert=require('node:assert/strict');
const {chromium}=require('../lab-src/node_modules/playwright');
const url='http://localhost:7777/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage({viewport:{width:960,height:540}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  await page.goto(url+'?preset=terrain-history');
  await page.waitForFunction(()=>typeof state!=='undefined'&&state.geometry?.completed>3);
  const compare=await page.evaluate(async()=>{
   sketch.noLoop();
   const width=640,height=360,canvas=document.createElement('canvas');
   canvas.width=width;canvas.height=height;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});
   const host={width,height,drawingContext:ctx};
   const read=()=>ctx.getImageData(0,0,width,height).data;
   const result=[];
   for(const name of ['terrain-history','wireframe-orbital']){
    const key='file:presets/'+name+'.js';
    const code=await presetLibrary.getCode(key);
    const draw=new Function('p','a','s',code);
    const s={},groups=Array.from({length:12},(_,i)=>({low:25*1.6**i,high:25*1.6**(i+1),enabled:true,db:-42+i}));
    const input={time:0,dt:1/60,analysisDt:1/60,seed:1337,groups,shaderTier:3,shaderScale:1,renderScale:1,pixelDensity:1,
     detailMagnitude:new Float32Array(2048).fill(.002),detailBinHz:48000/4096,
     visualHistory:[],visualLevel:db=>(db+60)/60,waveform:new Float32Array(2048),
     rhythm:{energy:.42,beatPulse:0,onset:0},stereo:{available:false},input:{crestDb:6}};
    GeometryStage.remember(key,code);
    if(GeometryStage.create(key,code+'\n// edit',draw,{}))throw Error('Editable JS routed to worker');
    const feed=GeometryStage.create(key,code,draw,{width,height,time:0,seed:1337,visualHistory:[]});
    const threaded=await StageRenderer.compile(code,{geometry:feed});
    if(!threaded?.offscreen)throw Error('Worker not active');
    let original,worst=0;
    const models=name==='terrain-history'?[0,8,2,0,0,0,0,0]:[0,0,1,4,256,512,2048,0];
    for(let i=0;i<=models.length;i++){
     const model=models[i]??0;
     input.presetParams={terrainMode:model,model};
     input.analysisTime=input.time=i/60;
     input.orbitDrag={x:i===3?.02:0,y:i===4?.01:0,zoom:1};
     const limit=performance.now()+5000;
     while(threaded.completed<i&&performance.now()<limit)await new Promise(requestAnimationFrame);
     if(threaded.completed!==i)throw Error('No worker frame for '+name);
     ctx.clearRect(0,0,width,height);
     threaded.draw(host,input);
     if(original){
      const pixels=read();
      let delta=0;
      for(let j=0;j<pixels.length;j++)delta+=Math.abs(original[j]-pixels[j]);
      worst=Math.max(worst,delta/(width*height*3));
     }
     ctx.clearRect(0,0,width,height);
     ctx.save();draw(host,{...input,terrainLegacy:true},s);ctx.restore();original=read();
    }
    result.push({name,frames:models.length,worst});
    s.dispose?.();threaded.dispose();
   }
   sketch.loop();
   return result;
  });
  console.log(compare);
  assert.ok(compare.every(x=>x.worst<1));
  await page.evaluate(async()=>{
   const code=await presetLibrary.getCode('file:presets/shader-opal.frag');
   await StageRenderer.warm(code);
   const shader=await StageRenderer.compile(code);
   if(!(shader.openStats.hits>0))throw Error('No cache reuse');
   shader.dispose();
  });
  await page.evaluate(()=>{$('demo').click();presetLibrary.load('file:presets/wireframe-orbital.js');});
  await page.waitForFunction(()=>state.mesh&&state.geometry?.completed>10&&!visualTransition.active);
  await page.setViewportSize({width:812,height:504});
  await page.evaluate(()=>presetLibrary.load('file:presets/terrain-history.js'));
  await page.waitForFunction(()=>state.rows?.length>3&&state.geometry?.completed>10&&!visualTransition.active);
  const initial=await page.evaluate(()=>JSON.stringify(state.rows[0]));
  await page.waitForTimeout(320);
  assert.equal(await page.evaluate(()=>JSON.stringify(state.rows[0])),initial);
  assert.equal(await page.evaluate(()=>$('error').textContent),'');
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
