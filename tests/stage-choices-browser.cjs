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
  await page.addInitScript(()=>{localStorage.setItem('putsputs-short-links','off');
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
  assert.equal(await settings.getAttribute('data-settings-level'),'0');
  assert(await page.locator('#quick-model').isVisible());
  assert(!await page.locator('#quick-slots [data-quick=stars]').isVisible());
  await settings.click();
  assert.equal(await settings.getAttribute('data-settings-level'),'1');
  const icons=await page.locator('#quick-model button').evaluateAll(nodes=>nodes.map(node=>{
   const path=node.querySelector('svg path');
   return {label:node.ariaLabel,visible:!!path?.getBoundingClientRect().width&&
    path.getTotalLength()>0&&getComputedStyle(path).stroke!=='none'};
  }));
  assert(icons.length>0&&icons.every(icon=>icon.visible&&labels.includes(icon.label)));
  await page.locator('#quick-slots [data-quick=stars]').click();
  assert(await page.locator('#quick-range').isVisible());
  await page.keyboard.press('Escape');
  await settings.click();
  for(const label of labels){
   const button=page.locator('.cs-body button[aria-label="'+label+'"]').first();
   assert(await button.isVisible()&&await button.locator('svg,img').count(),label+' in studio');
  }
  await settings.click();
  await open('shader-opal');
  await settings.click();
  const effect=page.locator('#quick-slots [data-quick="effect:2"]');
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
  if(await settings.getAttribute('data-settings-level')==='2')await page.locator('#studio-basic').click();
  else if(await settings.getAttribute('data-settings-level')==='0')await settings.click();
  const lightSlot=page.locator('#quick-slots [data-quick="uniform:cintilancia"]');
  await lightSlot.click();
  const light=page.locator('#quick-range');
  const initial=await light.inputValue();
  await light.fill('0.6');
  await page.keyboard.press('Escape');
  await checkReset(true);
  await reset.click();
  await lightSlot.click();
  assert.equal(await light.inputValue(),initial);
  await page.keyboard.press('Escape');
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
  await page.locator('#studio-basic').click();
  await open('vfd');
  await checkReset(false);
  assert.equal(await page.locator('#model-picker .look-row[data-basic-row] .model-options:visible').count(),1);
  await page.locator('#quick-model [aria-label="Scope 76"]').click();
  assert.equal(new URL(page.url()).searchParams.get('vfd-model'),'scope');
  assert(await page.locator('#quick-model [aria-label="Scope 76"]').isVisible());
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
    const choices=[...document.querySelectorAll('#model-picker [data-basic-row] .model-options')].filter(el=>el.offsetWidth);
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
  if(await settings.getAttribute('data-settings-level')==='2')await page.locator('#studio-basic').click();
  else if(await settings.getAttribute('data-settings-level')==='0')await settings.click();
  await page.locator('#quick-colors [data-palette=dither]').hover();
  const patterns=page.locator('#quick-colors .dither-picker');
  await patterns.waitFor();
  assert(await patterns.evaluate(el=>{
   const bounds=el.getBoundingClientRect();
   return bounds.top>=0&&bounds.bottom<=innerHeight;
  }),'pattern picker fits the scaled stage');
  const summary=page.locator('.model-summary[aria-controls=quick-model]');
  for(const [width,height] of [[320,568],[568,320],[390,844]]){
   await page.setViewportSize({width,height});
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   if(await settings.getAttribute('data-settings-level')==='0')await settings.click();
   if(await summary.isVisible())await summary.click();
   assert.equal(await page.locator('#quick-look').isVisible(),false);
   assert(await page.locator('#quick-model').isVisible());
   assert(await page.locator('.visual-heading').evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().top>=0));
   const deck=await page.locator('.preset-deck').evaluate(el=>({scroll:el.scrollWidth,width:el.clientWidth,height:el.offsetHeight}));
   assert(deck.scroll<=deck.width+1&&deck.height<=56,JSON.stringify({width,height,deck}));
   await page.keyboard.press('Escape');
   if(await summary.isVisible())assert(await summary.evaluate(el=>el===document.activeElement));
   await page.keyboard.press('Escape');
   await checkReset(true);
  }
  await reset.click();
  await checkReset(false);
  assert.equal(new URL(page.url()).searchParams.get('vfd-model'),'observatory');
  await page.setViewportSize({width:1100,height:700});
  if(await summary.isVisible())await summary.click();
  await page.locator('#quick-model [aria-label="Scope 76"]').click();
  await checkReset(true);
  assert(await reset.evaluate(el=>el.parentElement.classList.contains('preset-title-row')));
  assert.equal(await page.locator('.model-step:visible').count(),0);

  // Old links must no longer pin the trip or expose a world picker.
  await open('quinta-fundicao&mundo=17');
  await page.waitForFunction(()=>state.route?.length===10);
  assert(!new URL(page.url()).searchParams.has('mundo'));
  assert.equal(await page.locator('#model-picker button:visible').count(),0);
  assert(await page.evaluate(()=>!Object.hasOwn(a.presetParams,'world')&&
   new Set([state.root,...state.route].map(q=>q.world)).size===11));

  // A long single selection stays compact, even when its label changes.
  await open('zen-line-atlas');
  const prev=page.locator('#variant-prev'),next=page.locator('#variant-next');
  const choice=()=>summary.locator('strong').textContent();
  assert.equal(await choice(),'Seda âmbar');
  const left=await prev.boundingBox(),right=await next.boundingBox();
  assert.equal(left.y,right.y);
  assert(right.x+right.width-left.x<340);
  for(const [button,key] of [[prev,'↑'],[summary,'↑ / ↓'],[next,'↓']]){
   await button.hover();
   await page.locator('#puts-control-hint:visible kbd').waitFor();
   assert.equal(await page.locator('#puts-control-hint kbd').textContent(),key);
  }
  await next.click();
  assert.equal(await choice(),'Cidade vertical');
  assert.equal((await next.boundingBox()).x,right.x);
  await page.keyboard.press('ArrowUp');
  assert.equal(await choice(),'Seda âmbar');
  await summary.click();
  const variants=page.locator('#quick-model .variant-choice');
  const silk=variants.first(),still=silk.locator('img');
  await still.evaluate(img=>img.decode());
  assert.equal(await silk.getAttribute('aria-label'),'Seda âmbar');
  assert.equal(await still.getAttribute('alt'),'');
  assert(!await silk.locator('span').isVisible());
  await still.dispatchEvent('error');
  assert(await silk.locator('span').isVisible(),'missing still restores the caption');
  await variants.first().click();
  await prev.click();
  assert.equal(await choice(),await variants.last().getAttribute('aria-label'));
  await page.keyboard.press('ArrowDown');
  assert.equal(await choice(),'Seda âmbar');
  assert.equal(await summary.getAttribute('aria-expanded'),'false');
  await page.setViewportSize({width:320,height:568});
  await open('motion-study-13&controls=quick');
  await summary.click();
  const mercury=page.locator('#quick-model [aria-label="Mercúrio"]');
  assert(await mercury.locator('svg[aria-hidden=true]').isVisible());
  assert(!await mercury.locator('span').isVisible());
  await mercury.click();
  assert.equal(await choice(),'Mercúrio');
  assert(await summary.locator('strong').evaluate(el=>el.clientWidth>=el.scrollWidth));
  const mobileRight=await next.boundingBox();
  assert.equal(mobileRight.y,(await prev.boundingBox()).y);
  assert(mobileRight.x+mobileRight.width<=320);
  assert.deepEqual(errors,[]);
  console.log('OK: Opal, hover, persisted edits, filters, style, palette, undo, VFD, variant arrows, small screens and reset.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
