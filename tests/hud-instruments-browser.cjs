// ./dev.sh && node tests/hud-instruments-browser.cjs [--measure]
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const base='http://localhost:7777/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--mute-audio']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720},locale:'pt-BR'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400&&/overload|crossfire|black-box|hud-instruments/.test(r.url()))errors.push(r.url());});
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url:base}]);
  await page.addInitScript(()=>localStorage.setItem('putsputs-analytics','no'));
  page.setDefaultTimeout(10000);
  const ready=()=>page.waitForFunction(()=>typeof state!=='undefined'&&state.hud&&!visualTransition.active&&
   document.querySelectorAll('#stage .direct-webgl-stage').length===1);
  // Archived instrument sources are still exercised in this isolated test page.
  const fixture=name=>page.evaluate(name=>presetLibrary.loadArchive({
   name,value:'fixture:'+name,path:'presets/'+name+'.js',text:name
  }),name);
  for(const name of ['overload','black-box','crossfire']){
   await page.goto(base+'?preset='+name+'&visual-speed=1&visual-brightness=1&render-quality=detail&preset-seed=1337',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.PresetLinks&&window.presetLibrary);
   assert.equal(await page.evaluate(()=>PresetLinks.initialPreset),null);
   assert.equal(await page.locator('#preset option[value="file:presets/'+name+'.js"]').count(),0);
   await fixture(name);
   await ready();
   assert.equal(await page.inputValue('#preset'),'fixture:'+name);
   const sizes=[[390,844],[1720,640],[1280,720]];
   if(process.argv.includes('--measure'))sizes.push([1920,1080],[3840,2160]);
   for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    await page.waitForFunction(([w,h])=>state.hud?.canvas.width===w&&state.hud.canvas.height===h,[width,height]);
    if(width>=1920){
     const stats=await page.evaluate(async()=>{
      const samples=[];let prev=0;
      for(let i=0;i<155;i++){
       const now=await new Promise(requestAnimationFrame);
       if(i>=35)samples.push(now-prev);
       prev=now;
      }
      samples.sort((a,b)=>a-b);
      const {gl,canvas}=state.hud;
      return {resolution:[canvas.width,canvas.height],median:samples[60].toFixed(1),p95:samples[113].toFixed(1),
       fps:(120000/samples.reduce((a,b)=>a+b,0)).toFixed(1),error:gl.getError()};
     });
     assert.equal(stats.error,0);console.log(name,JSON.stringify(stats));
    }
   }
   assert.equal(await page.textContent('#error'),'');
   assert.equal(await page.evaluate(()=>state.hud.gl.getError()),0);
  }
  await fixture('overload');
  await page.waitForFunction(()=>state.instrument?.loads&&!visualTransition.active);
  await ready();
  assert.deepEqual(errors,[]);console.log('HUD instruments OK');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
