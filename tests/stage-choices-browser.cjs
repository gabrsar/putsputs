// Run against ./dev.sh. Use a fresh profile so defaults and saved edits are independent.
const assert=require('node:assert/strict');
const {chromium}=require('../lab-src/node_modules/playwright');
const url='http://localhost:7777/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage({locale:'pt-BR',viewport:{width:1180,height:720},reducedMotion:'reduce'});
  page.setDefaultTimeout(8000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.context().addCookies([{url,name:'putsputs-intro-v1',value:'done'}]);
  await page.addInitScript(()=>{
   localStorage.setItem('putsputs-analytics','no');
   localStorage.setItem('putsputs-ui-pinned','yes');
   localStorage.setItem('putsputs-controls-intro','true');
  });
  const reset=page.locator('#preset-reset'),settings=page.locator('#settings-toggle');
  const checkReset=async visible=>assert.equal(await reset.isVisible(),visible,'reset visible: '+visible);
  const open=async name=>{
   await page.goto(url+'?preset='+name,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>typeof drawCode==='function'&&$('visual-loading').hidden&&a.presetParams);
  };
  await open('shader-nebula-drift');
  const labels=['Original','Recife Estelar','Galáxias','Cinemática','Emissão','Violeta'];
  for(const level of ['0','1']){
   assert.equal(await settings.getAttribute('data-settings-level'),level);
   const icons=await page.locator('#model-picker .model-options button').evaluateAll(nodes=>nodes.map(node=>{
    const path=node.querySelector('svg path');
    return {label:node.ariaLabel,visible:!!path?.getBoundingClientRect().width&&
     path.getTotalLength()>0&&getComputedStyle(path).stroke!=='none'};
   }));
   for(const label of labels)assert(icons.some(icon=>icon.label===label&&icon.visible),label);
   await settings.click();
  }
  for(const label of labels){
   const button=page.locator('.cs-body button[aria-label="'+label+'"]').first();
   assert(await button.isVisible()&&await button.locator('svg,img').count(),label+' in studio');
  }
  await settings.click();
  await open('shader-opal');
  const effect=page.locator('#model-picker .effect-switch').first();
  await checkReset(false);
  await effect.hover();
  await page.waitForFunction(()=>a.presetParams.model!==0);
  await checkReset(false);
  await effect.click();
  await checkReset(true);
  await reset.click();
  await checkReset(false);
  assert.equal(await page.evaluate(()=>PresetSettings.model),0);
  await effect.click();
  await page.reload();
  await reset.waitFor();
  await reset.click();
  await settings.click();
  await page.locator('#filter-toggle').click();
  const light=page.locator('#preset-filters input[type=range]').first();
  await light.fill('0.6');
  await page.keyboard.press('Escape');
  await checkReset(true);
  await reset.click();
  assert.equal(await light.inputValue(),'1');
  await checkReset(false);
  await page.locator('#quick-variation button').nth(1).click();
  await page.locator('#quick-colors [data-palette=sepia]').click();
  await checkReset(true);
  await reset.click();
  assert.deepEqual(await page.evaluate(()=>[PresetSettings.styleIndex,$('stage-palette').value]),[0,'original']);
  await checkReset(false);
  await settings.click();
  await page.keyboard.press('Control+z');
  assert.deepEqual(await page.evaluate(()=>[PresetSettings.styleIndex,$('stage-palette').value]),[1,'sepia']);
  await page.keyboard.press('Control+Shift+z');
  await settings.click();
  await open('vfd');
  const summary=page.locator('.model-summary[aria-controls=quick-model]');
  await checkReset(false);
  await summary.click();
  assert.equal(await page.locator('#model-picker .model-summary:visible').count(),1);
  assert.equal(await page.locator('#model-picker .model-options:visible').count(),1);
  await page.locator('#quick-model [aria-label="Scope 76"]').click();
  assert.equal(new URL(page.url()).searchParams.get('vfd-model'),'scope');
  assert.equal(await summary.getAttribute('aria-expanded'),'false');
  await checkReset(true);
  // Measure rendered sizes, including browser layout zoom. The stage itself
  // must keep its full viewport and the deck must clear the audio controls.
  for(const [width,height,button,track] of [
   [1280,720,42,44],[1440,800,43,45],[1920,1080,45,47],[2560,1440,48,50],[1440,530,38,40]
  ]){
   await page.setViewportSize({width,height});
   await page.waitForFunction(([w,h])=>$('stage').clientWidth===w&&$('stage').clientHeight===h,[width,height]);
   const box=await page.evaluate(()=>{
    const rect=selector=>document.querySelector(selector).getBoundingClientRect();
    const choices=[...document.querySelectorAll('#model-picker .model-summary')].filter(el=>el.offsetWidth);
    return {
     next:rect('#deck-next').width,track:rect('#track-picker').height,
     rows:new Set(choices.map(el=>el.offsetTop)).size,
     stage:[rect('#stage').width,rect('#stage').height].map(Math.round),
     clear:rect('.visual-heading').top>rect('.app-header').bottom&&rect('.visual-controls').right<rect('.visual-tools').left
    };
   });
   assert.deepEqual(box.stage,[width,height]);
   assert(box.clear&&Math.abs(box.next-button)<=1&&Math.abs(box.track-track)<=1,JSON.stringify(box));
   if(height>=720)assert.equal(box.rows,1);
  }
  await page.setViewportSize({width:1200,height:684});
  await settings.click();
  await page.locator('#quick-colors [data-palette=dither]').hover();
  const patterns=page.locator('#quick-colors .dither-picker');
  await patterns.waitFor();
  assert(await patterns.evaluate(el=>{
   const bounds=el.getBoundingClientRect();
   return bounds.top>=0&&bounds.bottom<=innerHeight;
  }),'pattern picker fits the scaled stage');
  await settings.click();
  await settings.click();
  for(const [width,height] of [[320,568],[568,320],[390,844]]){
   await page.setViewportSize({width,height});
   await settings.click();
   await summary.click();
   assert.equal(await page.locator('#quick-look').isVisible(),false);
   assert.equal(await page.locator('#model-picker .model-summary:visible').count(),1);
   assert(await page.locator('.visual-heading').evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().top>=0));
   assert(await page.locator('.preset-deck').evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.offsetHeight<=56));
   await page.keyboard.press('Escape');
   assert(await summary.evaluate(el=>el===document.activeElement));
   await page.keyboard.press('Escape');
   await checkReset(true);
  }
  await reset.click();
  await checkReset(false);
  assert.equal(new URL(page.url()).searchParams.get('vfd-model'),'observatory');
  await page.setViewportSize({width:1100,height:700});
  await summary.click();
  await page.locator('#quick-model [aria-label="Scope 76"]').click();
  await checkReset(true);
  assert(await reset.evaluate(el=>el.parentElement.classList.contains('preset-title-row')));
  assert.deepEqual(errors,[]);
  console.log('OK: Opal, hover, persisted edits, filters, style, palette, undo, VFD disclosure, small screens and reset.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
