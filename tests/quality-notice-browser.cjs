// ./dev.sh then node tests/quality-notice-browser.cjs [optional evidence directory]
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root='http://localhost:7777/',output=process.argv[2];
if(output)fs.mkdirSync(output,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  for(const touch of [false,true]){
   const page=await browser.newPage({hasTouch:touch,locale:touch?'en-US':'pt-BR',viewport:touch?{width:390,height:844}:{width:1280,height:800},reducedMotion:touch?'reduce':'no-preference'});
   const name=touch?'phone':'desktop',errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.setDefaultTimeout(8500);
   await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url:root}]);
   await page.addInitScript(()=>{localStorage.setItem('putsputs-analytics','no');localStorage.setItem('putsputs-controls-intro','1');});
   const shot=async suffix=>{if(output)await page.screenshot({path:path.join(output,name+'-'+suffix+'.png')})};
   const badge=page.locator('#quality-indicator'),detail=page.locator('#quality-details');
   const ready=()=>page.waitForFunction(()=>typeof drawCode==='function'&&drawCode.analyticsPreset?.includes('fft-playground')&&!visualTransition.active);
   const force=()=>page.evaluate(()=>{state.internalResolutionCut=true;});
   const show=async()=>{
    try{await badge.waitFor({state:'visible'});}
    catch(e){
     console.error(await page.evaluate(()=>({reason:renderQuality.reduction,enabled:$('quality-notices').checked,
      suspended:a.qualitySuspended,paused:window.avsPlayer?.visualPaused,hidden:document.hidden})));
     throw e;
    }
   };
   const quiet=()=>badge.waitFor({state:'hidden'});
   await page.goto(root+'?preset=fft-playground&render-quality=performance&track=');
   await ready();await page.waitForTimeout(1800);await quiet();
   // Inject a scene-level cut, leaving the real render clock and chrome active.
   await force();await page.waitForTimeout(600);await quiet();await show();
   await detail.waitFor({state:'visible'});
   assert.equal(await badge.getAttribute('aria-expanded'),'true');
   assert.equal(await badge.evaluate(el=>el===document.activeElement),false);
   assert.match(await detail.innerText(),touch?/lighter version/:/versão mais leve/);
   assert.match(await detail.innerText(),touch?/graphics card.*processor/:/placa de vídeo.*processador/);
   await shot('warning');
   if(touch)await detail.tap();
   else await badge.click();
   await detail.waitFor({state:'hidden'});
   await page.waitForTimeout(500);
   assert.equal(await badge.getAttribute('aria-expanded'),'false');
   await shot('badge');
   const animation=await badge.locator('svg').evaluate(el=>getComputedStyle(el).animationName);
   assert.equal(animation,touch?'none':'quality-pulse');
   if(touch)await badge.tap();
   else{await badge.focus();await badge.press('Enter');}
   await detail.waitFor({state:'visible'});
   assert.match(await detail.innerText(),/Resolução|Resolution/);
   const box=await detail.boundingBox();
   assert.ok(box.x>=0&&box.x+box.width<=page.viewportSize().width);
   await shot('details');
   if(!touch){
    await badge.press('Escape');
    await page.locator('#full').click();
    await page.waitForFunction(()=>document.fullscreenElement||document.querySelector('#visual-screen.immersive'));
    await show();await shot('fullscreen');
    await page.evaluate(()=>document.exitFullscreen?.()).catch(()=>{});
   }
   await page.evaluate(()=>{state.internalResolutionCut=false;});
   await page.waitForTimeout(1500);await show();
   if(touch)assert.equal(await detail.isVisible(),true);
   await quiet();
   await force();await show();
   assert.equal(await badge.getAttribute('aria-expanded'),'false');
   await page.goto(root+'?preset=fft-playground&controls=1&track=');
   await ready();
   const tab=page.locator('#control-studio [data-tab=filter]');
   await tab.click();
   const toggle=page.locator('#control-studio .cs-toggle').filter({hasText:/aviso de qualidade|quality indicator/i});
   await toggle.waitFor();
   await force();await show();
   await toggle.click();await quiet();await shot('off');
   assert.ok(await page.locator('#quality-notices').isChecked()===false);
   await page.reload();await ready();
   await force();await page.waitForTimeout(2400);await quiet();
   assert.ok(!await page.locator('#quality-notices').isChecked());
   await tab.click();await toggle.click();assert.ok(await page.locator('#quality-notices').isChecked());await show();
   assert.deepEqual(errors,[]);
   console.log(name,'manual, cut, recovery, motion, details, hide, reload, re-enable OK');
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
