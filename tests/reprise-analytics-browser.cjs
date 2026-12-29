// ./dev.sh && node tests/reprise-analytics-browser.cjs
// Replace the origin gates only in this context. Never run the remote tag.
const {chromium}=require('../lab-src/node_modules/playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const root='http://localhost:7777/';
const reprise='file:presets/reprise.js';
const locales=['pt-BR','en','zh-CN','hi','es','ar'];

async function check(browser,locale){
 const page=await browser.newPage({locale,viewport:{width:1280,height:800},reducedMotion:'reduce',serviceWorkers:'block'});
 page.setDefaultTimeout(15000);
 const errors=[],external=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.context().route('**/*',route=>{
  const u=new URL(route.request().url());
  if(u.pathname==='/__putsputs__/audio')return route.abort();
  if(u.origin!==new URL(root).origin){
   external.push(u.hostname);
   if(u.hostname==='www.googletagmanager.com'&&u.pathname==='/gtm.js')return route.fulfill({contentType:'application/javascript',body:''});
   return route.abort();
  }
  if(u.pathname==='/integrations.js'||u.pathname==='/preset-library.js'){
   const body=fs.readFileSync(u.pathname.slice(1),'utf8')
    .replace('const production = ','const production = true || ')
    .replace('const development=[','const development=false&&[');
   return route.fulfill({contentType:'application/javascript',body});
  }
  return route.continue();
 });
 await page.addInitScript(()=>{
  localStorage.setItem('putsputs-analytics','yes');
  localStorage.setItem('putsputs-quality-notices','off');
 });
 const phase=step=>page.waitForFunction(s=>document.documentElement.dataset.intro===s,step);
 const events=name=>page.evaluate(name=>dataLayer.filter(a=>a[1]===name).map(a=>a[2]),name);
 const open=()=>page.waitForFunction(()=>state.reprise?.doc&&!visualTransition.active&&document.body.dataset.repriseControls==='hidden');
 const press=()=>page.keyboard.press('Enter');
 try{
  await page.goto(root+'?intro=1',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.activeElement?.id==='intro-start');
  await press();await phase('listening');
  await page.keyboard.press('Tab');await phase('visual');await press();await phase('music');await press();await phase('choose');
  await page.waitForFunction(()=>document.activeElement?.classList.contains('intro-sample'));
  await press();await phase(undefined);
  await page.waitForFunction(()=>document.activeElement?.id==='intro-more'&&PutsOnboarding.notice?.playState==='paused');
  assert.equal(await page.getAttribute('html','lang'),locale);
  assert.equal(await page.textContent('#intro-more'),await page.evaluate(()=>PutsI18n.t('Como o som vira imagem?')));
  await page.evaluate(()=>{
   window.originalTrack=avsPlayer.sequenceTrack;
   window.originalTime=originalTrack.currentTime;
   window.originalVisual=$('preset').value;
  });
  await press();
  await page.waitForSelector('#about-dialog[open] [data-about-panel=sound]');
  assert.equal(await page.inputValue('#preset'),await page.evaluate(()=>originalVisual));
  assert.equal((await events('reprise_open')).length,0);
  await page.keyboard.press('Escape');
  await page.evaluate(id=>presetLibrary.load(id,{selectionKind:'manual',randomizeLook:false}),reprise);
  await open();
  assert.equal(await page.inputValue('#preset'),reprise);
  assert.equal(new URL(page.url()).searchParams.get('preset'),'reprise');
  assert(await page.evaluate(()=>!presetLibrary.development&&presetLibrary.isPublished($('preset').value)&&
   !$('about-dialog').open&&avsPlayer.isPlaying&&avsPlayer.sequenceTrack===originalTrack&&originalTrack.currentTime>originalTime));
  assert.deepEqual((await events('tutorial_reprise')).map(e=>e.result),[]);
  assert.deepEqual((await events('reprise_open')).map(e=>[e.selection_kind,e.result]),[['manual','first']]);
  await page.click('#reprise-toggle');
  await page.waitForFunction(()=>document.body.dataset.repriseControls==='shown');
  assert.equal(await page.textContent('#reprise-toggle-label'),await page.evaluate(()=>PutsI18n.t('Ocultar controles')));
  if(locale==='pt-BR'){
   await page.waitForTimeout(6250);
   assert.equal(await page.getAttribute('body','data-reprise-controls'),'shown');
  }
  await page.click('#reprise-toggle');
  assert.equal(await page.textContent('#reprise-toggle-label'),await page.evaluate(()=>PutsI18n.t('Mostrar controles')));
  await page.waitForFunction(()=>state.reprise?.controls==='hidden');
  const point=async id=>{
   await page.waitForFunction(id=>state.reprise.actions.some(a=>a.id===id),id);
   return page.evaluate(id=>{
    const v=state.reprise,b=v.actions.find(a=>a.id===id),r=shaderHost.canvas.getBoundingClientRect();
    return [r.left+(b.x+b.w/2)*r.width/v.width,r.top+(b.y+b.h/2)*r.height/v.height];
   },id);
  };
  const count=async feature=>(await events('reprise_action')).filter(e=>e.feature_id===feature).length;
  const click=async(id,feature=id)=>{
   const before=await count(feature);
   await page.mouse.click(...await point(id));
   await page.waitForFunction(([key,n])=>dataLayer.filter(e=>e[1]==='reprise_action'&&e[2].feature_id===key).length>n,[feature,before]);
  };
  assert.equal(await page.evaluate(()=>state.reprise.page),'intro');
  await click('chapter0','chapter');
  if(locale==='pt-BR'){
   await click('probe','zoom');await click('probe','zoom');
   assert.deepEqual((await events('reprise_action')).filter(e=>e.feature_id==='zoom').map(e=>e.result),['focus','context']);
   await click('isolate');await click('isolate');
   await click('help');await page.keyboard.press('ArrowDown');
   await page.waitForFunction(()=>state.reprise.guide.box?.id);
   await page.keyboard.press('Escape');
   await page.waitForFunction(()=>!state.reprise.help&&!state.reprise.guide.box);
   assert((await count('term'))>0);
  }
  await click('stats');
  if(locale==='pt-BR'){
   await click('stat2','metric');await click('window30','window');await click('windowTotal','window');
  }
  await click('studio');
  if(locale==='pt-BR'){
   await page.mouse.click(...await point('studioEq'));
   const [x,y]=await point('eq5');
   await page.mouse.move(x,y);await page.mouse.down();
   await page.mouse.move(x,y-52,{steps:12});await page.mouse.up();
   await page.waitForFunction(()=>!state.reprise.drag&&state.reprise.fx.eq[5]>0);
   await page.mouse.click(...await point('studioPane'));
   await click('echo');await click('bypass');
   await click('applyStudio','bypass');
   assert.equal(await count('eq_1000'),1,'one event per EQ gesture');
   await click('reset','effects');await click('info');
   await page.mouse.click(...await point('qualityDetail'));
   await click('rate2','rate');await click('bits2','bits');
   assert.deepEqual((await events('reprise_action')).filter(e=>e.feature_id==='isolate').map(e=>e.result),['isolate','restore']);
  }
  await page.click('#reprise-toggle');
  await page.click('#reprise-exit');
  await page.waitForFunction(()=>$('preset').value===originalVisual&&!document.body.dataset.repriseControls&&!visualTransition.active);
  assert(await page.evaluate(()=>avsPlayer.sequenceTrack===originalTrack&&avsPlayer.isPlaying));
  assert.deepEqual((await events('reprise_action')).filter(e=>e.feature_id==='controls').map(e=>e.result),['show','hide','show']);
  assert.equal((await events('reprise_end')).length,1);
  if(locale==='pt-BR')assert.equal((await events('reprise_end'))[0].effect_use,'compared');
  assert((await events('reprise_chapter')).some(e=>e.chapter_id==='intro'&&e.action_kind==='automatic'));
  assert((await events('reprise_chapter')).some(e=>e.chapter_id==='spectrum'&&e.action_kind==='manual'));
  assert((await events('reprise_chapter')).some(e=>e.chapter_id==='studio'&&e.action_kind==='manual'));
  assert.deepEqual(errors,[]);
  assert.equal(external.filter(host=>host==='www.googletagmanager.com').length,1);
  assert(!external.some(host=>host.endsWith('google-analytics.com')));
 }catch(error){
  console.error(locale,await page.evaluate(()=>({step:document.documentElement.dataset.intro,focus:document.activeElement?.id,
   visual:$('preset').value,error:$('error').textContent.slice(0,160),notice:PutsOnboarding.notice?.playState,
   page:state.reprise?.page,pointer:state.reprise?.pointer?.nx,analytics:window.dataLayer?.filter(e=>e[1]?.startsWith?.('reprise_')).map(e=>e[1]+'/'+(e[2].feature_id||e[2].result)).slice(-10)})),errors.slice(0,2));
  throw error;
 }finally{await page.close();}
}

(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--mute-audio']});
 try{
  for(const locale of locales){
   await check(browser,locale);
   console.log('OK',locale,'keyboard tutorial, preserved player, controls, actions, return');
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error.stack.slice(0,850));process.exitCode=1;});
