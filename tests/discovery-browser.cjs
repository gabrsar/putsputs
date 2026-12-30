// Run with ./dev.sh on localhost:7777. Use isolated, disposable profiles.
const assert=require('node:assert/strict');
const {chromium}=require('../lab-src/node_modules/playwright');
const url='http://localhost:7777/';
const key='putsputs-discovery-v1';
async function staticVisit(browser){
 const page=await browser.newPage({locale:'pt-BR',viewport:{width:1000,height:640}});
 try{
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  await page.addInitScript(k=>{
   localStorage.setItem('putsputs-analytics','no');
   localStorage.setItem('avs-library-mode-v1','zen');
   localStorage.setItem(k,JSON.stringify({count:19,answered:true}));
   window.audioEvents=[];
   for(const type of ['loaded','presented'])document.addEventListener('avs-preset-'+type,e=>{
    if(e.detail.value==='file:presets/audio-only.js')audioEvents.push(type);
   });
  },key);
  await page.goto(url+'?preset=terrain-history');
  await page.waitForFunction(()=>typeof displayedPreset!=='undefined'&&displayedPreset==='file:presets/terrain-history.js');
  await page.evaluate(()=>presetLibrary.load('file:presets/audio-only.js',{selectionKind:'manual'}));
  await page.waitForFunction(()=>displayedPreset==='file:presets/audio-only.js');
  assert.deepEqual(await page.evaluate(()=>audioEvents),['loaded','presented']);
  assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).count,key),20);
  assert.ok(await page.isVisible('#settings-discovery'));
 }finally{await page.close()}
}
async function check(browser,accept){
 const page=await browser.newPage({locale:accept?'en-US':'pt-BR',viewport:accept?{width:1000,height:640}:{width:390,height:780}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(12000);
 await page.addInitScript(()=>localStorage.setItem('putsputs-analytics','no'));
 await page.goto(url+'?intro=1',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof state!=='undefined'&&state.stage?.time>.1);
 const progress=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 const mode=()=>page.evaluate(()=>presetLibrary.mode);
 await page.click('#intro-skip');
 await page.waitForFunction(()=>!PutsOnboarding.active&&displayedPreset===PutsOnboarding.homeVisual);
 assert.equal(await mode(),'zen');
 assert.equal((await progress()).count,0);
 const next=async()=>{
  const before=await page.evaluate(()=>displayedPreset);
  // Reprise reserves the stage for its charts until the viewer opens the controls.
  if(before==='file:presets/reprise.js'&&await page.isVisible('#reprise-toggle[aria-expanded=false]')){
   await page.click('#reprise-toggle');
  }
  await page.click('#deck-next');
  await page.waitForFunction(old=>displayedPreset&&displayedPreset!==old&&displayedPreset===$('preset').value,before);
 };
 for(let n=1;n<=10;n++){
  await next();
  assert.equal((await progress()).count,n);
  assert.equal(await page.isVisible('#mode-warning'),n===10);
 }
 assert.match(await page.innerText('#mode-message'),/MilkDrop/);
 assert.match(await page.innerText('#mode-alert'),accept?/strobe effects/:/efeitos estroboscópicos/);
 assert.equal(await page.evaluate(()=>document.activeElement.value),'cancel');
 assert.equal(await mode(),'zen');
 if(accept){
  await page.click('#mode-accept');
  await page.waitForFunction(()=>displayedPreset.includes('/milkdrop-')&&state.milkdrop?.ready);
  assert.equal(await mode(),'all');
  assert.equal((await progress()).count,10);
  await page.click('#library-toggle');
  await page.click('#variant-mode');
  await page.click('#variant-mode');
  await page.click('#library-close');
  assert.equal((await progress()).explored,true);
 }else{
  await page.click('#mode-warning [value=cancel]');
  assert.equal(await mode(),'zen');
  assert.ok(await page.evaluate(()=>presetLibrary.entries().filter(e=>e.milkdrop).every(e=>!e.enabled)));
 }
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof drawCode==='function'&&!!displayedPreset);
 assert.equal(await mode(),accept?'all':'zen');
 for(let n=1;n<=10;n++){
  await next();
  assert.equal(await page.isVisible('#mode-warning'),false);
  assert.equal(await page.isVisible('#settings-discovery'),!accept&&n===10);
 }
 if(!accept){
  const gear=await page.locator('#settings-toggle').boundingBox(),arrow=await page.locator('#settings-discovery svg').boundingBox();
  assert.ok(Math.abs(gear.x+gear.width/2-arrow.x-arrow.width/2)<5);
  await page.click('#settings-toggle');
  assert.equal(await page.isVisible('#settings-discovery'),false);
  assert.equal(await page.getAttribute('#settings-toggle','aria-expanded'),'true');
 }
 assert.equal(await page.textContent('#error'),'');
 assert.deepEqual(errors,[]);
 await page.close();
 console.log('Passed',accept?'MilkDrop and explored variants':'Zen and settings hint');
}
async function alreadyExplored(browser){
 const page=await browser.newPage({locale:'pt-BR',viewport:{width:960,height:560}});
 await page.addInitScript(key=>{
  localStorage.setItem('putsputs-analytics','no');
  localStorage.setItem('avs-library-mode-v1','zen');
  localStorage.setItem(key,JSON.stringify({count:19,answered:true}));
 },key);
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof drawCode==='function'&&!!displayedPreset);
 await page.click('#settings-toggle');
 await page.click('#settings-toggle');
 await page.click('#studio-close');
 const previous=await page.evaluate(()=>displayedPreset);
 await page.click('#deck-next');
 await page.waitForFunction(old=>displayedPreset!==old,previous);
 assert.equal(await page.isVisible('#settings-discovery'),false);
 assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).explored,key),true);
 await page.close();
 console.log('Passed previously explored settings');
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-gpu']});
 try{await staticVisit(browser);await check(browser,false);await check(browser,true);await alreadyExplored(browser);}finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
