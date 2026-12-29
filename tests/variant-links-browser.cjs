const assert=require('node:assert/strict');
const {chromium}=require('../lab-src/node_modules/playwright');
const url='http://localhost:7777/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--mute-audio']});
 try{
  const errors=[];
  async function open(link){
   const page=await browser.newPage({locale:'pt-BR',viewport:{width:1200,height:800}});
   page.setDefaultTimeout(9000);
   page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
   await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
   await page.addInitScript(()=>{localStorage.setItem('putsputs-short-links','off');localStorage.setItem('putsputs-analytics','no');localStorage.setItem('putsputs-controls-intro','1')});
   await page.goto(link);
   await page.waitForFunction(()=>typeof drawCode==='function'&&a.presetParams&&$('visual-loading').hidden);
   return page;
  }
  const bridge=await open(url+'?preset=motion-study-15&bridge-model=4&variant=4&stage-style=2');
  const effects=()=>bridge.evaluate(()=>[PresetSettings.model,...['trackPeriod','trackPeriod2','trackCoil','trackWarm','trackGap']
   .map(key=>a.presetParams['uniform:'+key])]);
  assert.deepEqual(await effects(),[1,28,21,0,0,1]);
  assert.equal(await bridge.evaluate(()=>PresetSettings.cardVariants('file:presets/motion-study-15.frag').length),2);
  while(!await bridge.locator('#control-studio').isVisible())await bridge.locator('#settings-toggle').click();
  await bridge.locator('[data-tab=shader]').click();
  await bridge.locator('#control-studio [data-group="uniform:trackCoil"] [data-option="1"]').click();
  await bridge.waitForFunction(()=>a.presetParams['uniform:trackCoil']===1);
  const savedBridge=await open(bridge.url());
  assert.deepEqual(await savedBridge.evaluate(()=>[PresetSettings.model,a.presetParams['uniform:trackCoil'],
   a.presetParams['uniform:trackWarm'],a.presetParams['uniform:trackPeriod2']]),[1,1,0,21]);
  await savedBridge.close();
  await bridge.close();
  const page=await open(url+'?preset=motion-study-13&controls=1&preset-seed=1337');
  const params=()=>new URL(page.url()).searchParams;
  await page.keyboard.press('ArrowDown');
  assert.equal(params().get('uniform-Arranjo'),'1');
  const search=page.locator('#control-studio .cs-search');
  await search.fill('beamBurstFade');
  const input=page.locator('[data-param="uniform:beamBurstFade"] .cs-input').first();
  await input.fill('2.3');await input.press('Enter');
  await page.waitForFunction(()=>a.presetParams['uniform:beamBurstFade']===2.3);
  assert.equal(params().get('uniform-beamBurstFade'),'2.3');
  const fresh=await open(page.url());
  assert.deepEqual(await fresh.evaluate(()=>['Arranjo','beamBurstFade'].map(k=>a.presetParams['uniform:'+k])),[1,2.3]);
  await fresh.keyboard.press('ArrowUp');
  assert.equal(new URL(fresh.url()).searchParams.get('uniform-Arranjo'),'0');
  await fresh.reload();
  await fresh.waitForFunction(()=>typeof a!=='undefined'&&a.presetParams?.['uniform:Arranjo']===0);
  await page.evaluate(()=>presetLibrary.load('file:presets/cosmic-pop.frag'));
  await page.waitForFunction(()=>drawCode?.analyticsPreset?.endsWith('cosmic-pop.frag')&&$('visual-loading').hidden);
  assert(!params().has('uniform-Arranjo')&&!params().has('uniform-beamBurstFade'));
  assert.deepEqual(errors,[]);
  console.log('OK: variant, edit, clean context, reload and switch');
 }finally{await browser.close()}
})();
