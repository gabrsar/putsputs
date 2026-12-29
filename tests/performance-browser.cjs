// Run with make dev active. SIZE=1920x1080 MS=30000 WARM=5000 RUNS=3 QUALITY=auto node tests/performance-browser.cjs
const {chromium}=require('../lab-src/node_modules/playwright');
const url='http://localhost:7777/';
const [width,height]=(process.env.SIZE||'1280x720').split('x').map(Number);
const ms=Number(process.env.MS||3500), warm=Number(process.env.WARM||2200);
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
 const mobile=process.env.MOBILE==='1';
 const page=await browser.newPage({viewport:{width,height},locale:'pt-BR',
  ...(mobile?{isMobile:true,hasTouch:true,deviceScaleFactor:Number(process.env.DPR||3)}:{})});
 await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
 page.on('pageerror',e=>{console.error(e.message);process.exitCode=1});
 // Optional A/B mode holds the app and browser constant, swapping only
 // the specified preset sources and Wireframe helper from the local Git HEAD.
 if(process.env.BASE_PRESETS==='1'){
  const {execFileSync}=require('node:child_process');
  for(const name of process.argv.slice(2)){
   if(!/^[a-z0-9-]+$/.test(name))throw Error('Expected a JS preset name');
   for(const file of ['presets/'+name+'.js',...(name==='wireframe-orbital'?['wireframe.js']:[])]){
    const body=execFileSync('git',['show','HEAD:'+file]);
    await page.route(u=>u.origin==='http://localhost:7777'&&u.pathname==='/'+file,r=>r.fulfill({body,contentType:'application/javascript'}));
   }
  }
 }
 const quality=process.env.QUALITY||'auto',color=process.env.STAGE_COLOR||'auto';
 await page.goto(url+'?preset=terrain-history&color='+encodeURIComponent(color)+'&renderer='+encodeURIComponent(process.env.RENDERER||'')+'&render-quality='+encodeURIComponent(quality));
 await page.waitForFunction(()=>typeof state!=='undefined'&&state.rows?.length);
 const info=await (await browser.newBrowserCDPSession()).send('SystemInfo.getInfo');
 console.log(JSON.stringify({version:browser.version(),gpu:info.gpu.auxAttributes.glRenderer,color,width,height,ms,warm,mobile,dpr:await page.evaluate(()=>devicePixelRatio),baseline:await page.evaluate(()=>renderQuality.baseline)}));
 const keys=await page.evaluate(quality=>{
   $('demo').click();
   qualityControl.value=quality;
   return [...$('preset').options].map(o=>o.value).filter(k=>k.startsWith('file:presets/'));
 },quality);
 const names=process.argv.slice(2);
 const list=names[0]==='all'?keys:(names.length?names:['terrain-history','fft-playground','shader-menger','analog-rhythm','relativistic-odyssey','vfd','zen-string-spiral']).map(n=>keys.find(k=>k.split('/').pop().split('.')[0]===n)||'file:presets/'+n+'.js');
 for(let i=0;i<Number(process.env.RUNS||1);i++)for(const key of list){
 try{
 const start=Date.now();
 await page.evaluate(k=>{window.previousDraw=drawCode;presetLibrary.load(k)},key);
 await page.waitForFunction(k=>drawCode!==window.previousDraw&&drawCode?.analyticsPreset===k,key,{timeout:15000});
 const commit=Date.now()-start;
 await page.evaluate(()=>delete window.previousDraw);
 await page.waitForFunction(()=>!visualTransition.active,null,{timeout:10000});
 await page.waitForTimeout(warm);
 const stats=await page.evaluate(async ({ms,trace})=>{
  const host=sketch,draw=host.draw,interval=[],cpu=[],samples=[],scales=new Set(),seq=a.analysisSequence,completed=(state.stageShader??state.geometry)?.completed;
  const start=performance.now(),worker=[],analysisCpu=[];
  let prev;
  const age=[],uploads=[],longTasks=[],latency=[],delivery=[],limits=new Set(),tiers=new Set(),reductions=new Set();
  let measuredSequence,peakBytes=0;
  const qualityTimeline=[];
  const observer=new PerformanceObserver(list=>{for(const entry of list.getEntries())longTasks.push(entry.duration)});
  observer.observe({type:'longtask'});
  host.draw=function(){
   const t=performance.now();
   if(prev)interval.push(t-prev);
   prev=t;
   draw.call(this);
   cpu.push(performance.now()-t);
   if(Number.isFinite(a.workerCpuMs))worker.push(a.workerCpuMs);
   if(Number.isFinite(a.analysisCpuMs))analysisCpu.push(a.analysisCpuMs);
   if(Number.isFinite(a.gpuFrameMs))samples.push(a.gpuFrameMs);
   if(Number.isFinite(a.audioToImageMs)&&measuredSequence!==a.deliveredAnalysisSequence){
    measuredSequence=a.deliveredAnalysisSequence;latency.push(a.audioToImageMs);
    if(Number.isFinite(a.workerDeliveryMs))delivery.push(a.workerDeliveryMs);
   }
   if(a.renderBottleneck)limits.add(a.renderBottleneck);
   peakBytes=Math.max(peakBytes,a.estimatedRenderBytes||0);
   if(a.sampleTime!=null)age.push(performance.now()-1000*a.sampleTime);
   if(state.renderStats?.uploadBytes)uploads.push(state.renderStats.uploadBytes);
   scales.add(+a.shaderScale.toFixed(3));
   tiers.add(a.shaderTier);
   if(renderQuality.reduction)reductions.add(renderQuality.reduction);
   if(trace){
    const prev=qualityTimeline.at(-1);
    const scale=+a.shaderScale.toFixed(3),cut=renderQuality.reduction,cap=a.presentationLimit||0;
    if(!prev||prev.tier!==a.shaderTier||prev.scale!==scale||prev.cut!==cut||prev.cap!==cap){
     qualityTimeline.push({at:Math.round(t-start),tier:a.shaderTier,scale,cut,cap,frames:0});
    }
    qualityTimeline.at(-1).frames++;
   }
  };
  await new Promise(resolve=>setTimeout(resolve,ms));
  host.draw=draw;observer.disconnect();
  function stats(xs){
   xs.sort((a,b)=>a-b);
   return [.5,.95,.99,1].map(q=>+xs[Math.ceil(xs.length*q)-1]?.toFixed(2)||0);
  }
  const rendered=(state.stageShader??state.geometry)?.completed;
  return {backend:rendered==null?'main':'worker',workerFps:rendered==null?null:+(1000*(rendered-completed)/(performance.now()-start)).toFixed(1),
   ...(trace?{qualityTimeline,elapsedMs:Math.round(performance.now()-start)}:{}),
   audioToImageMs:latency.length?stats(latency):null,workerDeliveryMs:delivery.length?stats(delivery):null,
   bottlenecks:[...limits],tiers:[...tiers],reductions:[...reductions],estimatedPeakMiB:+(peakBytes/1048576).toFixed(1),
   worker:worker.length?stats(worker):null,analysisCpu:stats(analysisCpu),age:stats(age),uploadBytes:stats(uploads),longTasks:longTasks.length,
   late:interval.filter(dt=>dt>1250/60).length,frames:cpu.length,fps:+(interval.length*1000/interval.reduce((x,y)=>x+y,0)).toFixed(1),interval:stats(interval),cpu:stats(cpu),gpu:samples.length?stats(samples):null,scales:[...scales],tier:a.shaderTier,analysis:a.analysisSequence-seq,quality:qualityControl.value,error:$('error').textContent,canvases:[...$('stage').querySelectorAll('canvas')].map(c=>[c.width,c.height])};
 },{ms,trace:process.env.TRACE_QUALITY==='1'});
 console.log(JSON.stringify({key,run:i+1,base:process.env.BASE_PRESETS==='1',commit,...stats}));
 if(stats.error||!stats.frames)process.exitCode=1;
 }catch(e){
  const state=await page.evaluate(()=>({
   active:drawCode?.analyticsPreset,selected:$('preset').value,transition:visualTransition.active,
   error:$('error').textContent.slice(0,200),description:$('preset-description').textContent.slice(0,140),
   pending:presetLibrary.navigationStats().pending,hidden:document.hidden
  })).catch(()=>null);
  console.error(key,e.message,JSON.stringify(state));process.exitCode=1;
 }
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
