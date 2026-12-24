// Run from the project root with ./dev.sh already running.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');

const url='http://localhost:7777/';
const preset=name=>'file:presets/'+name+'.js';
const defaults=[preset('terrain-history'),preset('vfd')];
const firstFavorite=preset('analog-rhythm');
const latestFavorite=preset('perlin-current');
const retired=preset('couch-velvet-waves');
const stale=preset('permanent-points');

async function visit(browser,{favorites,lastPreset,seen=false,query='',reducedMotion='no-preference'}={},check){
 const context=await browser.newContext({viewport:{width:1000,height:700},locale:'pt-BR',reducedMotion});
 try{
  await context.route(/\.(?:mp3|ogg|m4a|wav|flac|aac)(?:[?#]|$)/i,route=>route.abort());
  if(seen)await context.addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  await context.addInitScript(({favorites,lastPreset})=>{
   if(favorites)localStorage.setItem('putsputs-visual-favorites',JSON.stringify(favorites));
   if(lastPreset)localStorage.setItem('avs-last-preset',lastPreset);
   window.loadedHomeVisuals=[];
   document.addEventListener('avs-preset-loaded',event=>window.loadedHomeVisuals.push(event.detail.value));
  },{favorites,lastPreset});
  const page=await context.newPage();
  page.setDefaultTimeout(12000);
  await page.goto(url+query,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.loadedHomeVisuals.length>0);
  await check(page);
 }finally{
  await context.close();
 }
}

const loaded=page=>page.evaluate(()=>window.loadedHomeVisuals);
const intro=page=>page.evaluate(()=>document.documentElement.dataset.intro);

async function expectDefault(page){
 const [initial]=await loaded(page);
 assert.ok(defaults.includes(initial),'unexpected initial visual: '+initial);
 return initial;
}

async function expectStableVisual(page,expected){
 await page.waitForFunction(value=>window.loadedHomeVisuals.at(-1)===value,expected);
 const stableAt=(await loaded(page)).length;
 // Observe through one full welcome rotation interval to catch a lingering timer.
 await page.waitForTimeout(3300);
 assert.ok((await loaded(page)).slice(stableAt).every(value=>value===expected),'visual rotated after it should have stopped');
 assert.equal(await page.inputValue('#preset'),expected);
}

(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  await visit(browser,{},async page=>{
   const initial=await expectDefault(page);
   assert.equal(await intro(page),'welcome');
   await page.waitForFunction(value=>window.loadedHomeVisuals.some(loaded=>loaded!==value),initial);
   await page.locator('#intro-skip').click();
   await page.waitForFunction(()=>document.documentElement.dataset.intro===undefined);
   await expectStableVisual(page,initial);
   assert.ok((await page.context().cookies()).some(cookie=>cookie.name==='putsputs-intro-v1'&&cookie.value==='done'));
  });
  await visit(browser,{reducedMotion:'reduce'},async page=>{
   const initial=await expectDefault(page);
   assert.equal(await intro(page),'welcome');
   await expectStableVisual(page,initial);
   assert.equal(await intro(page),'welcome');
  });
  await visit(browser,{seen:true,favorites:[firstFavorite,latestFavorite,retired],lastPreset:stale},async page=>{
   assert.equal(await intro(page),undefined);
   assert.equal((await loaded(page))[0],latestFavorite);
  });
  await visit(browser,{seen:true,lastPreset:stale},async page=>{
   assert.equal(await intro(page),undefined);
   await expectDefault(page);
  });
  await visit(browser,{seen:true,favorites:[latestFavorite],query:'?preset=analog-rhythm'},async page=>{
   assert.equal(await intro(page),undefined);
   assert.equal((await loaded(page))[0],firstFavorite);
  });
  console.log('home visuals passed');
 }finally{
  await browser.close();
 }
})().catch(error=>{
 console.error(error);
 process.exitCode=1;
});
