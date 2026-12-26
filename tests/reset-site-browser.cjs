// ./dev.sh && node tests/reset-site-browser.cjs
// Only use temporary isolated Chrome storage. Never attach to a user profile.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const home='http://localhost:7777/';
const preview=home+'?preset=fractal-julia&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337&fractal-model=66';
const endpoint=home+'__putsputs__/clear-cache';

(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-gpu']});
 try{
  const context=await browser.newContext({locale:'pt-BR',viewport:{width:1280,height:760}});
  context.setDefaultTimeout(10000);
  const errors=[],resets=[],loads=[];
  await context.route('**/*',route=>route.request().url().startsWith(home)?route.continue():
   route.fulfill({contentType:'application/json',body:'[]'}));
  context.on('response',r=>{
   if(r.url()===endpoint)resets.push(r);
   if(r.request().isNavigationRequest()&&r.url()===home)loads.push(r.url());
  });
  async function open(){
   const page=await context.newPage();
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(preview);
   await page.waitForFunction(()=>typeof state!=='undefined'&&state.hilbert&&!visualTransition.active);
   return page;
  }
  const other=await open(),page=await open();
  await other.evaluate(()=>{
   sessionStorage.setItem('avs-persistent-audio','old');
   document.dispatchEvent(new Event('avs-editor-user-edit'));
  });
  await page.evaluate(async()=>{
   for(const key of ['avs-local-presets-v1','avs-preset-looks-v1','putsputs-visual-favorites','putsputs-radio-favorites-v1',
     'puts-controls-v1:file:presets/fractal-julia.js','milkdrop-lab-v1','milkdrop-lab-v1/editor','putsputs-analytics',
     'putsputs-stage-motion','putsputs-language','avs-draft-v1','avs-code','putsputs-playback-v1']){
    localStorage.setItem(key,'old');
   }
   localStorage.setItem('putsputs-usage-v1',JSON.stringify({times:{old:9000},since:1,visits:900,changes:3,visible:3,listening:2}));
   sessionStorage.setItem('avs-persistent-audio','old');
   document.cookie='putsputs-intro-v1=done; Path=/';
   document.cookie='other-localhost-app=keep; Path=/';
   await (await caches.open('putsputs-old')).put('/old',new Response('old'));
   await window.PutsLocalMusic.add([new File(['test'],'old.mp3')]);
   document.dispatchEvent(new Event('avs-editor-user-edit'));
  });
  await page.mouse.move(50,35);
  await page.locator('#about-toggle').click();
  const button=page.locator('#reset-site');
  const confirm=page.locator('#reset-site-confirm');
  await button.click();
  assert.equal(await page.evaluate(()=>document.activeElement.id),'reset-site-cancel');
  await page.keyboard.press('Escape');
  await button.click();
  await page.locator('#reset-site-cancel').click();
  assert.equal(resets.length,0);
  assert.deepEqual(await page.evaluate(async()=>[localStorage.getItem('avs-local-presets-v1'),
   (await PutsLocalMusic.list()).length,await caches.has('putsputs-old')]),['old',1,true]);

  await button.click();
  await Promise.all([page.waitForEvent('load'),other.waitForEvent('load'),confirm.click()]);
  assert.equal(loads.length,2);
  assert.equal(resets.length,1);
  assert.equal(resets[0].status(),204);
  assert.equal(await resets[0].headerValue('Clear-Site-Data'),'"cache"');
  for(const tab of [other,page]){
   await tab.waitForFunction(()=>typeof PutsLocalMusic!=='undefined'&&document.querySelector('#reset-site'));
   const result=await tab.evaluate(async()=>({
    old:Object.keys(localStorage).filter(key=>localStorage.getItem(key)==='old'),
    draft:localStorage.getItem('avs-draft-v1'),
    audio:sessionStorage.getItem('avs-persistent-audio'),
    stats:JSON.parse(localStorage.getItem('putsputs-usage-v1')).times.old??null,
    cache:await caches.has('putsputs-old'),
    cookie:document.cookie,tracks:(await PutsLocalMusic.list()).length
   }));
   assert.deepEqual(result,{old:[],draft:null,audio:null,stats:null,cache:false,cookie:'other-localhost-app=keep',tracks:0});
  }
  assert.deepEqual(errors,[]);
  console.log('Reset OK · cancel, Escape, two tabs, drafts, settings, stats, presets, Lab, cookies, cache, local music and fresh URL');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
