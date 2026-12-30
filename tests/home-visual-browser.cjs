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
const opening=preset('asas-de-luz');
const savedStage={palette:'dither',ditherPattern:'dots',style:3,lighting:'night',tempo:'0.55'};

async function expectOriginalStage(page){
 const stage=await page.evaluate(()=>({
  palette:$('stage-palette').value,style:PresetSettings.styleIndex,
  lighting:$('stage-lighting').value,tempo:$('stage-tempo').value,
  dither:$('stage').style.getPropertyValue('--stage-filter').includes('stage-dither')
 }));
 assert.deepEqual(stage,{palette:'original',style:0,lighting:'normal',tempo:'1',dither:false});
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('avs-stage-look-v1'))),savedStage);
}

async function visit(browser,{favorites,lastPreset,stage,seen=false,query='',reducedMotion='no-preference'}={},check){
 const context=await browser.newContext({viewport:{width:1000,height:700},locale:'pt-BR',reducedMotion});
 try{
  await context.route(/\.(?:mp3|ogg|m4a|wav|flac|aac)(?:[?#]|$)/i,route=>route.abort());
  if(seen)await context.addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  await context.addInitScript(({favorites,lastPreset,stage})=>{
   if(stage)localStorage.setItem('avs-stage-look-v1',JSON.stringify(stage));
    localStorage.setItem('putsputs-short-links','off');
   if(favorites)localStorage.setItem('putsputs-visual-favorites',JSON.stringify(favorites));
   if(lastPreset)localStorage.setItem('avs-last-preset',lastPreset);
   window.loadedHomeVisuals=[];
   document.addEventListener('avs-preset-loaded',event=>window.loadedHomeVisuals.push(event.detail.value));
  },{favorites,lastPreset,stage});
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
 // Observe beyond the former welcome rotation interval to catch a lingering timer.
 await page.waitForTimeout(3300);
 assert.ok((await loaded(page)).slice(stableAt).every(value=>value===expected),'visual rotated after it should have stopped');
 assert.equal(await page.inputValue('#preset'),expected);
}

async function expectWelcome(page){
 assert.equal(await intro(page),'welcome');
 assert.equal((await loaded(page))[0],opening);
 await expectStableVisual(page,opening);
}

async function skipToHome(page,expected){
 assert.equal(await page.evaluate(()=>window.PutsOnboarding.homeVisual),expected);
 await page.locator('#intro-skip').click();
 await page.waitForFunction(()=>document.documentElement.dataset.intro===undefined);
 await page.waitForFunction(value=>window.loadedHomeVisuals.at(-1)===value,expected);
 assert.equal(await page.inputValue('#preset'),expected);
 assert.ok((await page.context().cookies()).some(cookie=>cookie.name==='putsputs-intro-v1'&&cookie.value==='done'));
}

(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  await visit(browser,{},async page=>{
   await expectDefault(page);
   assert.equal(await intro(page),undefined);
   const synthetic=()=>page.waitForFunction(()=>mode==='demo'&&$('synthetic').ariaCurrent==='true'&&a.level>0&&!media&&!context);
   await synthetic();
   const saved=JSON.stringify({kind:'synthetic',volume:.23,paused:true});
   await page.evaluate(state=>{
    document.cookie='putsputs-intro-v1=done; Path=/';
    localStorage.setItem('putsputs-playback-v1',state);
   },saved);
   await page.goto(url+'?preset=fft-playground',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.avsPlayer?.visualPaused && $('synthetic').ariaCurrent==='true');
   assert.equal(await page.inputValue('#music-volume'),'23');
   assert.ok(await page.evaluate(()=>!context&&!media));
  });
  await visit(browser,{query:'?audio=auto',stage:savedStage},async page=>{
   await expectWelcome(page);
   await expectOriginalStage(page);
   const home=await page.evaluate(()=>window.PutsOnboarding.homeVisual);
   assert.ok(defaults.includes(home));
   await skipToHome(page,home);
   await expectStableVisual(page,home);
   await expectOriginalStage(page);
  });
  await visit(browser,{query:'?intro=1',reducedMotion:'reduce'},async page=>{
   await expectWelcome(page);
   const home=await page.evaluate(()=>window.PutsOnboarding.homeVisual);
   assert.ok(defaults.includes(home));
   await skipToHome(page,home);
  });
  await visit(browser,{query:'?intro=1',favorites:[firstFavorite,latestFavorite,retired],lastPreset:stale},async page=>{
   await expectWelcome(page);
   await skipToHome(page,latestFavorite);
  });
  await visit(browser,{query:'?intro=1&preset=analog-rhythm',favorites:[latestFavorite]},async page=>{
   await expectWelcome(page);
   await skipToHome(page,firstFavorite);
  });
  await visit(browser,{query:'?intro=1&preset=asas-de-luz&asas-model=2'},async page=>{
   await skipToHome(page,opening);
   await page.waitForFunction(()=>!new URL(location.href).searchParams.has('asas-model'));
   assert.equal(new URL(page.url()).searchParams.get('preset'),'asas-de-luz');
  });
  await visit(browser,{seen:true,favorites:[firstFavorite,latestFavorite,retired],lastPreset:stale,stage:savedStage},async page=>{
   assert.equal(await intro(page),undefined);
   assert.equal((await loaded(page))[0],latestFavorite);
   await expectOriginalStage(page);
   const params=new URL(page.url()).searchParams;
   assert.equal(params.get('stage-palette'),'original');
   assert.equal(params.get('stage-style'),'0');
   assert(!params.has('dither-pattern'));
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
