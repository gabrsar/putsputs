// Run against ./dev.sh. Uses a fresh Chrome profile and the built-in demo signal.
const {chromium}=require('../lab-src/node_modules/playwright');
const url='http://localhost:7777/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage({viewport:{width:1920,height:1080},locale:'pt-BR'});
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  page.on('pageerror',e=>{console.error(e.message);process.exitCode=1});
  const workers=[];
  page.on('worker',w=>workers.push(new URL(w.url()).pathname));
  await page.addInitScript(()=>{
   performance.setResourceTimingBufferSize(5000);
   const start=()=>{
    if(typeof drawCode==='function'&&drawCode.analyticsPreset?.includes('motion-study-01')&&state.stageShader?.completed)
     window.firstDelivery=performance.now();
    else requestAnimationFrame(start);
   };
   requestAnimationFrame(start);
  });
  for(const cache of ['cold','warm']){
   workers.length=0;
   await page.goto(url+'?preset=motion-study-01');
   await page.waitForFunction(()=>window.firstDelivery);
   const stats=await page.evaluate(()=>{
    $('watch-script').checked=false;
    const list=performance.getEntriesByType('resource');
    return {first:Math.round(firstDelivery),requests:list.length,bytes:list.reduce((n,r)=>n+r.transferSize,0),
     cards:document.querySelectorAll('.preset-card').length,nodes:document.getElementsByTagName('*').length,
     sources:list.filter(r=>r.name.includes('/presets/')&&!r.name.includes('lab-catalog')).map(r=>new URL(r.name).pathname)};
   });
   console.log(JSON.stringify({cache,...stats,workers}));
  }
  await page.evaluate(()=>{$('demo').click();performance.clearResourceTimings()});
  const measure=async(mode,ms)=>page.evaluate(async({mode,ms})=>{
   const from=performance.now(),renderer=state.stageShader,start=renderer.completed,seq=a.analysisSequence;
   const long=[],observer=new PerformanceObserver(l=>long.push(...l.getEntries().map(e=>e.duration)));
   observer.observe({type:'longtask'});
   if(mode==='open')$('library-toggle').click();
   if(mode==='scroll'){
    const panel=$('panel-explore');
    for(let i=0;i<20;i++){panel.scrollTop=(panel.scrollHeight-panel.clientHeight)*i/19;await new Promise(r=>setTimeout(r,ms/20))}
   }else await new Promise(r=>setTimeout(r,ms));
   observer.disconnect();
   const list=performance.getEntriesByType('resource');performance.clearResourceTimings();
   return {mode,fps:+((renderer.completed-start)*1000/(performance.now()-from)).toFixed(1),analysis:a.analysisSequence-seq,
    long,bytes:list.reduce((n,r)=>n+r.transferSize,0),images:list.filter(r=>r.name.endsWith('.webp')).length,
    sources:list.filter(r=>r.name.includes('/presets/')).map(r=>new URL(r.name).pathname),heap:performance.memory.usedJSHeapSize};
  },{mode,ms});
  for(const mode of ['closed','open','scroll']){
   workers.length=0;
   console.log(JSON.stringify({...await measure(mode,mode==='open'?5100:2400),workers}));
  }
  await page.keyboard.press('Escape');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
