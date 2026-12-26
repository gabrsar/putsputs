// ./dev.sh, then node tests/preset-loading.cjs
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const url='http://localhost:7777/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720},locale:'pt-BR'});
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  const errors=[],sources=[],helpers=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{
   if(r.url().includes('/previews/')&&!r.ok())errors.push(r.url());
  });
  page.on('request',r=>{
   const path=new URL(r.url()).pathname;
   if(path.startsWith('/presets/')&&!path.includes('lab-catalog'))sources.push(path);
   if(/^\/(?:vfd-plates|vfd-output|vfd-optics|wireframe|mograph|chladni|ink-sheet)\.js$/.test(path))helpers.push(path);
  });
  await page.goto(url+'?preset=motion-study-01');
  const ready=name=>page.waitForFunction(n=>typeof drawCode==='function'&&drawCode.analyticsPreset?.includes('/'+n+'.')&&!visualTransition.active,name);
  await ready('motion-study-01');
  await page.evaluate(()=>{
   // Local live reload intentionally bypasses the navigation cache.
   const stopWatch=()=>{$('watch-script').checked=false;};
   stopWatch();document.addEventListener('avs-preset-loaded',stopWatch);$('demo').click();
  });
  assert.deepEqual(sources,['/presets/motion-study-01.frag']);
  assert.deepEqual(helpers,[]);
  assert.equal(await page.locator('.preset-card').count(),0);
  await page.evaluate(()=>presetLibrary.step(1));
  await ready('motion-study-02');
  await page.evaluate(()=>$('watch-script').checked=false);
  await page.waitForFunction(()=>presetLibrary.navigationStats().ahead.length>0&&presetLibrary.navigationStats().queued===0&&presetLibrary.navigationStats().pending===0);
  const stats=await page.evaluate(()=>presetLibrary.navigationStats());
  assert.ok(stats.ahead.length<=3&&stats.behind.length===1);
  assert.ok(!stats.ahead.includes('file:presets/motion-study-03.frag'),'preloaded a hidden alias');
  const count=sources.length;
  await page.evaluate(()=>presetLibrary.step(-1));
  await ready('motion-study-01');
  assert.ok(!sources.slice(count).includes('/presets/motion-study-01.frag'),'back navigation missed its snapshot');
  // The history is now empty. Continue backwards through the enabled
  // catalog instead of stopping or bouncing between the last two entries.
  await page.mouse.move(400,400);
  await page.click('#pin-ui');
  await page.evaluate(()=>presetLibrary.setEnabled('file:presets/motion-studies.frag',false));
  await page.click('#deck-prev');
  await ready('zen-line-atlas');
  await page.keyboard.press('ArrowLeft');
  await ready('zen-string-spiral');
  await page.click('#deck-next');
  await ready('zen-line-atlas');
  await page.click('#deck-prev');
  await ready('zen-string-spiral');
  await page.evaluate(()=>presetLibrary.setEnabled('file:presets/zen-harmonics.frag',false));
  const last=await page.evaluate(()=>presetLibrary.entries().filter(e=>e.enabled).at(-1).value);
  await page.click('#deck-prev');
  await page.waitForFunction(key=>drawCode.analyticsPreset===key&&!visualTransition.active,last);
  await page.click('#deck-next');
  await ready('zen-string-spiral');
  // Real asynchronous input with deliberately delayed responses.
  await page.route('**/presets/shader-menger.frag*',async route=>{
   await new Promise(resolve=>setTimeout(resolve,180));await route.continue().catch(()=>{});
  });
  await page.evaluate(async()=>{
   for(let i=0;i<50;i++){
    presetLibrary.load('file:presets/'+(i%2?'shader-menger.frag':'shader-opal.frag'));
    await new Promise(r=>setTimeout(r,7));
   }
   presetLibrary.load('file:presets/fft-playground.js');
  });
  await ready('fft-playground');
  await page.waitForTimeout(400);
  assert.equal(await page.evaluate(()=>drawCode.analyticsPreset),'file:presets/fft-playground.js');
  assert.equal(await page.evaluate(()=>presetLibrary.navigationStats().pending),0);
  for(const name of ['vfd','wireframe-peaks','vfd']){
   await page.evaluate(n=>presetLibrary.load('file:presets/'+n+'.js'),name);
   await ready(name);
  }
  assert.equal(helpers.filter(s=>s==='/vfd-plates.js').length,1);
  assert.ok(helpers.includes('/wireframe.js'));
  assert.equal(await page.evaluate(()=>$('error').textContent),'');
  assert.deepEqual(errors,[]);
  console.log({stats,helpers,rapidChanges:50});
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
