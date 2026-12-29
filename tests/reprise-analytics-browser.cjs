// ./dev.sh && node tests/reprise-analytics-browser.cjs
// Replace the origin gates only in this context. Never run the remote tag.
const {chromium}=require('../lab-src/node_modules/playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const root='http://localhost:7777/';
const reprise='file:presets/reprise.js';
const locales=['pt-BR','en','zh-CN','hi','es','ar'];

async function isolated(browser,locale,reducedMotion='reduce'){
 const page=await browser.newPage({locale,viewport:{width:1280,height:800},reducedMotion,hasTouch:reducedMotion==='no-preference',serviceWorkers:'block'});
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
 await page.addInitScript(()=>{localStorage.setItem('putsputs-short-links','off');
  localStorage.setItem('putsputs-analytics','yes');
  localStorage.setItem('putsputs-quality-notices','off');
 });
 return {page,errors,external};
}
const direct=root+'?preset=reprise&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337&track=pulso-v11&reprise-tab=pista&reprise-view=full&stage-style=0&stage-palette=original&stage-lighting=normal&stage-tempo=1';
async function checkRoute(browser){
 const {page,errors,external}=await isolated(browser,'pt-BR','no-preference');
 const wait=fn=>page.waitForFunction(fn);
 const read=()=>page.evaluate(()=>dataLayer.filter(x=>x[1]?.startsWith?.('reprise_')).map(x=>({name:x[1].slice(8),...x[2]})));
 const control=id=>page.locator('.reprise-access [data-action="'+id+'"]');
 const press=id=>control(id).press('Enter');
 const tap=async fraction=>{
  const xy=await page.evaluate(fraction=>{
   const v=state.reprise,r=shaderHost.canvas.getBoundingClientRect(),o=v.actions.find(x=>x.id==='routePlot');
   return [r.left+(o.x+o.w*fraction)*r.width/v.width,r.top+(o.y+o.h*.88)*r.height/v.height];
  },fraction);
  await page.touchscreen.tap(...xy);
 };
 try{
  await page.goto(direct,{waitUntil:'domcontentloaded'});
  await wait(()=>state.reprise?.route?.full&&!visualTransition.active);
  await wait(()=>dataLayer.some(x=>x[1]==='reprise_ready'));
  let log=await read();
  assert.deepEqual(log.filter(e=>e.name==='chapter').map(e=>e.chapter_id),['route']);
  assert.deepEqual(log.filter(e=>e.name==='mode').map(e=>[e.route_mode,e.action_kind]),[['full','automatic']]);
  assert(!log.some(e=>e.name==='action'||e.name==='step'));
  await press('routePlay');
  await wait(()=>dataLayer.some(x=>x[1]==='reprise_playback'&&x[2].result==='started'));
  await wait(()=>dataLayer.some(x=>x[1]==='reprise_step'&&x[2].result==='motion'));
  await press('routeFull');
  await wait(()=>state.reprise.route.split);
  await tap(.304);
  await wait(()=>state.reprise.route.pin!=null);
  await press('routePlay');
  await wait(()=>dataLayer.some(x=>x[1]==='reprise_playback'&&x[2].result==='seeked'));
  await wait(()=>state.reprise.route.pin==null);
  await tap(.65);
  await wait(()=>state.reprise.route.pin!=null);
  await press('routeFollow');
  await wait(()=>state.reprise.route.pin==null);
  await control('routePlot').press('ArrowRight');
  await wait(()=>state.reprise.route.keyTime!=null);
  await press('routeRide');
  await wait(()=>!state.reprise.route.split);
  await press('routeFull');
  await wait(()=>state.reprise.route.full);
  await control('routeFull').press('Escape');
  await wait(()=>!state.reprise.route.full);
  await page.evaluate(()=>avsPlayer.toggle());
  await wait(()=>avsPlayer.visualPaused&&dataLayer.some(x=>x[1]==='reprise_transport'&&x[2].result==='paused'));
  await page.evaluate(()=>avsPlayer.toggle());
  await wait(()=>avsPlayer.isPlaying);
  await press('chapter1');
  await wait(()=>dataLayer.some(x=>x[1]==='reprise_chapter'&&x[2].chapter_id==='attacks'));
  await press('route');
  await wait(()=>state.reprise.route?.art&&dataLayer.some(x=>x[1]==='reprise_chapter'&&x[2].result==='revisit'));
  await page.evaluate(()=>presetLibrary.load('file:presets/terrain-history.js',{selectionKind:'manual',randomizeLook:false}));
  await wait(()=>dataLayer.some(x=>x[1]==='reprise_end'));
  log=await read();
  const rows=name=>log.filter(e=>e.name===name);
  assert.equal(rows('open').length,1);
  assert.equal(rows('end').length,1);
  assert.equal(rows('chapter_end').length,3);
  assert.equal(rows('mode_end').length,rows('mode').length);
  assert.deepEqual(rows('chapter').map(x=>[x.chapter_id,x.result]),[['route','first'],['attacks','first'],['route','revisit']]);
  assert.deepEqual(rows('step').map(x=>x.result),['motion','graph','pin','played','other_chapter']);
  assert.deepEqual(rows('playback').map(x=>x.result),['started','seeked']);
  assert.deepEqual(rows('action').filter(x=>x.feature_id==='route_mode').map(x=>x.result),['back','graph','full','escape']);
  assert(rows('action').every(x=>x.chapter_id!=='loading'));
  assert(log.every(x=>x.entry_view==='pulse_full'));
  assert(rows('transport').some(x=>x.result==='paused'));
  assert(rows('transport').some(x=>x.result==='resume'));
  assert(!/pulso-v11|\.flac|localhost|currentTime/.test(JSON.stringify(log)));
  assert.deepEqual(errors,[]);
  assert(!external.some(host=>host.endsWith('google-analytics.com')));
  console.log('OK route',log.length,'events',rows('step').map(x=>x.result).join(' > '));
 }catch(error){
  console.error((await read()).map(e=>[e.name,e.chapter_id,e.route_mode,e.feature_id,e.result].filter(Boolean).join('/')).slice(-48),errors.slice(0,2));
  throw error;
 }finally{await page.close();}
}

async function blockedRoute(browser){
 const {page,errors,external}=await isolated(browser,'pt-BR');
 try{
  await page.goto(direct,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>state.reprise?.route?.full&&!visualTransition.active);
  await page.waitForFunction(()=>dataLayer.some(x=>x[1]==='reprise_ready'));
  await page.evaluate(()=>{
   // The first gesture can also trigger the player's automatic invitation.
   // Block every attempt for this track, including the explicit route action.
   const original=HTMLMediaElement.prototype.play;
   HTMLMediaElement.prototype.play=function(){
    if(!this.src.includes('pulso-v11'))return original.call(this);
    return Promise.reject(new DOMException('Test playback policy','NotAllowedError'));
   };
  });
  await page.locator('.reprise-access [data-action="routePlay"]').press('Enter');
  await page.waitForFunction(()=>dataLayer.some(x=>x[1]==='reprise_playback'&&x[2].result==='failed'));
  const log=await page.evaluate(()=>dataLayer.filter(x=>x[1]?.startsWith?.('reprise_')).map(x=>[x[1],x[2].result]));
  assert.equal(log.filter(([name])=>name==='reprise_playback').length,1);
  assert(!log.some(([name])=>name==='reprise_step'));
  assert.deepEqual(errors,[]);
  assert(!external.some(host=>host.endsWith('google-analytics.com')));
  console.log('OK blocked playback does not advance the funnel');
 }finally{await page.close();}
}

async function check(browser,locale){
 const {page,errors,external}=await isolated(browser,locale);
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
   const destination=({chapter0:'spectrum',chapter3:'stereo',chapter4:'tempo',stats:'stats',studio:'studio',info:'info'})[id];
   if(locale==='pt-BR'&&!destination)await page.mouse.click(...await point(id));
   else await page.locator('.reprise-access [data-action="'+id+'"]').press('Enter');
   await page.waitForFunction(([key,n])=>dataLayer.filter(e=>e[1]==='reprise_action'&&e[2].feature_id===key).length>n,[feature,before]);
   if(destination)await page.waitForFunction(ch=>dataLayer.some(x=>x[1]==='reprise_chapter'&&x[2].chapter_id===ch&&x[2].action_kind==='manual'),destination);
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
  await click('chapter3','chapter');
  await click('chapter4','chapter');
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
  await page.waitForFunction(()=>document.body.dataset.repriseControls==='shown');
  await page.locator('#reprise-exit').press('Enter');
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
   failure:window.dataLayer?.filter(x=>x[1]==='app_error').map(x=>x[2].error_code),page:state.reprise?.page,pointer:state.reprise?.pointer?.nx,analytics:window.dataLayer?.filter(e=>e[1]?.startsWith?.('reprise_')).map(e=>e[1]+'/'+(e[2].feature_id||e[2].result)).slice(-10)})),errors.slice(0,2));
  throw error;
 }finally{await page.close();}
}

(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--mute-audio']});
 try{
  await checkRoute(browser);
  await blockedRoute(browser);
  if(process.argv.includes('--route'))return;
  for(const locale of locales){
   await check(browser,locale);
   console.log('OK',locale,'keyboard tutorial, preserved player, controls, actions, return');
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error.stack.slice(0,850));process.exitCode=1;});
