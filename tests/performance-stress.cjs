// Fresh profile only. SOAK_MS=900000 node tests/performance-stress.cjs
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const url='http://localhost:7777/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
 const page=await browser.newPage({viewport:{width:800,height:450}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
 await page.goto(url+'?preset=terrain-history');
 await page.waitForFunction(()=>typeof state!=='undefined'&&state.rows?.length);
 await page.evaluate(()=>$('demo').click());
 const cdp=await page.context().newCDPSession(page);
 async function stats(label){
  await cdp.send('HeapProfiler.collectGarbage');
  const data=await page.evaluate(()=>({key:drawCode.analyticsPreset,history:visualHistory.length,
    canvases:$('stage').querySelectorAll('canvas').length,stages:$('stage').querySelectorAll('.direct-webgl-stage').length,
    seq:a.analysisSequence,error:$('error').textContent}));
  console.log(JSON.stringify({label,...data,...await cdp.send('Memory.getDOMCounters'),...await cdp.send('Runtime.getHeapUsage')}));
  assert.equal(data.error,'');assert.ok(data.history<=290);assert.deepEqual(errors,[]);
 }
 async function terrain(){
  await page.evaluate(()=>{window.beforeTerrain=drawCode;presetLibrary.load('file:presets/terrain-history.js')});
  await page.waitForFunction(()=>drawCode!==window.beforeTerrain&&drawCode.analyticsPreset==='file:presets/terrain-history.js'&&!visualTransition.active&&state.rows?.length>3&&document.querySelector('#stage .direct-webgl-stage'));
  await page.evaluate(()=>delete window.beforeTerrain);
  assert.equal(await page.locator('#stage .direct-webgl-stage').count(),1);
 }
 const keys=['shader-menger.frag','fft-playground.js','doom-fire.js','analog-rhythm.js','terrain-history.js'];
 for(let i=0;i<100;i++){
  await page.evaluate(({key,i})=>presetLibrary.load('file:presets/'+key,{requestedModel:i%4}),{key:keys[i%keys.length],i});
  await page.waitForTimeout(55+(i%3)*35);
  if(i%25===24){await terrain();await stats(i+1);}
 }
 await page.evaluate(()=>$('library-toggle').click());
 await page.waitForFunction(()=>libraryDialog.open);
 await page.waitForTimeout(500);
 const measure=()=>page.evaluate(()=>[a.analysisSequence,sketch.frameCount]);
 const start=await measure();
 await page.waitForTimeout(2200);
 const end=await measure();
 console.log('library',end[0]-start[0],'analysis samples,',end[1]-start[1],'presentations');
 assert.ok(end[0]-start[0]>90,'analysis stalled with library open');
 assert.ok(end[1]-start[1]>90,'stage throttled with library open');
 await page.keyboard.press('Escape');
 await page.evaluate(()=>avsPlayer.toggle());
 await page.waitForTimeout(300);
 const paused=await measure();
 await page.waitForTimeout(250);
 assert.equal((await measure())[0],paused[0]);
 await page.evaluate(()=>avsPlayer.toggle());
 await page.waitForFunction(seq=>a.analysisSequence>seq,paused[0]);
 let remaining=Number(process.env.SOAK_MS||0);
 for(let i=0;remaining>0;i++){
  await page.setViewportSize(i%2?{width:800,height:450}:{width:640,height:360});
  await page.evaluate(k=>presetLibrary.load('file:presets/'+k),keys[i%keys.length]);
  const interval=Math.min(30000,remaining);
  await page.waitForTimeout(interval);
  remaining-=interval;
  await stats('soak '+i);
 }
 await terrain();await stats('final');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
