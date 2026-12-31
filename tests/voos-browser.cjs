// Run against the official dev.sh server on port 7777.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const url='http://localhost:7777/';
const scenes=[['chase',7,'contramao'],['road',6,'cipher'],['dragon',4,'contramao']];
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage({viewport:{width:1100,height:620},locale:'pt-BR'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',msg=>{if(/INVALID_OPERATION|INVALID_VALUE|too many active WebGL/i.test(msg.text()))errors.push(msg.text())});
  page.setDefaultTimeout(12000);
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  await page.addInitScript(()=>{
   localStorage.setItem('putsputs-short-links','off');
   localStorage.setItem('putsputs-controls-intro','true');
   localStorage.setItem('putsputs-analytics','no');
  });
  const ready=n=>page.waitForFunction(n=>typeof drawCode==='function'&&drawCode.analyticsPreset==='file:presets/voos-'+n+'.js'&&a.presetParams&&!visualTransition.active,n);
  const load=async n=>{
   await page.evaluate(n=>presetLibrary.load('file:presets/voos-'+n+'.js'),n);
   await ready(n);
  };
  for(const [name,count,track] of scenes){
   const models=name==='dragon'?[0,1,7,8]:Array.from({length:count},(_,i)=>i);
   const last=models.at(-1);
   await page.goto(url+'?intro=0&preset=voos-'+name+'&track='+track+'&voos-model='+last);
   await ready(name);
   assert.equal(await page.evaluate(()=>a.presetParams.model),last);
   await page.evaluate(key=>avsPlayer.selectExample(key),track);
   await page.waitForFunction(()=>avsPlayer.isPlaying&&a.bass>0);
   const options=page.locator('#quick-model button');
   assert.equal(await options.count(),count);
   if(name==='chase')assert.equal(await options.nth(6).getAttribute('aria-label'),'Cerco de Véspera');
   if(name==='dragon'){
    assert.deepEqual(await options.evaluateAll(buttons=>buttons.map(button=>[
     button.getAttribute('aria-label'),button.hasAttribute('data-choice-hint'),!!button.querySelector('svg')
    ])),[['Caçada',true,true],['Guardião',true,true],['Original',true,true],['Vertigem',true,true]]);
   }
   for(let i=0;i<count;i++){
    if(name==='dragon')await options.nth(i).evaluate(button=>button.click());
    else await page.evaluate(()=>document.getElementById('variant-next').click());
    await page.waitForFunction(id=>a.presetParams.model===id&&new URL(location).searchParams.get('voos-model')===String(id),models[i]);
    assert.ok(await page.evaluate(()=>avsPlayer.isPlaying));
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
   }
   await page.evaluate(()=>avsPlayer.toggle({smooth:true}));
   await page.waitForFunction(()=>avsPlayer.visualPaused);
   const paused=await page.evaluate(()=>a.time);
   await page.waitForTimeout(320);
   assert.equal(await page.evaluate(()=>a.time),paused);
   await page.evaluate(()=>avsPlayer.toggle({smooth:true}));
   await page.waitForFunction(before=>avsPlayer.isPlaying&&a.time>before,paused);
   await load('spark');
   assert.equal(new URL(page.url()).searchParams.has('voos-model'),false);
   await load(name);
   assert.equal(await page.evaluate(()=>a.presetParams.model),last);
   await page.reload();
   await ready(name);
   assert.equal(await page.evaluate(()=>a.presetParams.model),last);
   console.log(name,track,'OK');
  }
  const legacy=new URL('?intro=0&preset=voos-dragon&voos-model=6&variant=6&track=contramao&keep=1#stage',url);
  const short=await page.evaluate(href=>PutsLinkCode.compact(new URL(href)).href,legacy.href);
  assert(new URL(short).searchParams.has('p'));
  await page.goto(short);
  await ready('dragon');
  await page.waitForFunction(()=>a.presetParams.model===0&&PutsLinkCode.read().searchParams.get('voos-model')==='0');
  const restored=new URL(page.url());
  assert.equal(restored.searchParams.get('track'),'contramao');
  assert.equal(restored.searchParams.get('keep'),'1');
  assert.equal(restored.hash,'#stage');
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})();
