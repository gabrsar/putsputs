// Run with ./dev.sh active. All media, including radio, stays local to the test.
const assert=require('node:assert/strict');
const {chromium}=require('../lab-src/node_modules/playwright');
const url='http://localhost:7777/?intro=1';
const fixture='assets/audio/brown-noise.mp3';

(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
 const errors=[];
 try{
  for(const choice of ['sample','radio','file','mic']){
   const motion=choice==='radio';
   const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,
    locale:motion?'en':'pt-BR',reducedMotion:motion?'no-preference':'reduce'});
   page.on('pageerror',error=>errors.push(error.message));
   page.setDefaultTimeout(10000);
   await page.route('**/*',route=>{
    const request=route.request();
    if(request.resourceType()==='media')return route.fulfill({
     path:fixture,contentType:'audio/mpeg',headers:{'Access-Control-Allow-Origin':'*'}
    });
    return request.url().startsWith('http://localhost:7777/')?route.continue():route.abort();
   });
   const step=name=>page.waitForFunction(name=>document.documentElement.dataset.intro===name,name);
   const tap=selector=>page.tap(selector);
   await page.addInitScript(level=>localStorage.setItem('avs-palco-mode',level),choice==='sample'?'1':'2');
   await page.goto(url,{waitUntil:'domcontentloaded'});
   if(choice==='sample'){
    await page.waitForSelector('#intro-start');
    assert.equal(await page.isVisible('#intro-hint'),false);
    await page.locator('#intro-welcome').evaluate(el=>{
     for(const deltaY of [90,55,28,10,1])el.dispatchEvent(new WheelEvent('wheel',{deltaY}));
    });
    assert.ok(await page.isVisible('#intro-hint'));
    assert.equal(await page.textContent('#intro-start small'),'Começar');
    assert.equal(await page.locator('#intro-hint').evaluate(el=>el.getAnimations().length),0);
    await page.touchscreen.tap(120,210);
    assert.equal(await page.getAttribute('html','data-intro'),'welcome');
    assert.equal(await page.textContent('#intro-start small'),'Sim… é só tocar aqui.');
    assert.equal(await page.getAttribute('#intro-start','aria-label'),'Veja sua música. Sim… é só tocar aqui.');
    assert.equal(await page.locator('.intro-reply').count(),0);
   }else if(motion){
    await page.waitForSelector('#intro-start');
    await page.touchscreen.tap(120,210);
    await page.touchscreen.tap(120,210);
    await page.waitForSelector('.intro-reply');
    assert.equal(await page.textContent('#intro-start small'),'Yep… just tap here.');
    await page.waitForSelector('.intro-reply',{state:'detached'});
    assert.equal(await page.textContent('#intro-start small'),'Yep… just tap here.');
   }
   await tap('#intro-start');
   await step('listening');
   await page.touchscreen.tap(150,300);
   await step('visual');
   await tap('#deck-next');
   await step('music');
   await tap('#track-picker');
   await step('choose');
   await page.waitForSelector('.radio-station');
   assert.equal(await page.locator('.intro-note svg:visible').count(),3);
   if(choice==='sample'){
    for(const [width,height] of [[320,568],[844,390],[1366,768]]){
     await page.setViewportSize({width,height});
     const aligned=await page.evaluate(()=>[...document.querySelectorAll('.intro-note')].every(note=>{
      const text=note.querySelector('span').getBoundingClientRect();
      const target=note.nextElementSibling.getBoundingClientRect();
      const bounds=document.querySelector('#intro-sources').getBoundingClientRect();
      return !note.getAnimations({subtree:true}).length && text.top>=0 && text.left>=0 &&
       Math.max(text.bottom,target.bottom)<=bounds.bottom && target.right<=innerWidth &&
       (text.right<=target.left||text.bottom<=target.top);
     }));
     assert.ok(aligned,`Overlapping or clipped instructions at ${width} × ${height}`);
    }
    await page.keyboard.press('Escape');
    await step('music');
    assert.equal(await page.locator('.intro-note').count(),0);
    await tap('#track-picker');
    await step('choose');
    await tap('.intro-sample');
   }else if(choice==='radio'){
    assert.equal(await page.locator('.intro-note span').first().textContent(),'Try one of these tracks');
    await tap('.radio-station');
   }else{
    await tap('#system');
    await page.waitForSelector('#capture-guide[open]');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#capture-guide',{state:'hidden'});
    await step('choose');
    await tap('#system');
    if(choice==='file'){
     await tap('#capture-guide-file');
     await page.setInputFiles('#upload',fixture);
    }else{
     await page.evaluate(()=>{navigator.mediaDevices.getUserMedia=async()=>context.createMediaStreamDestination().stream;});
     await tap('#capture-guide-mic');
    }
   }
   await step(undefined);
   assert.equal(await page.getAttribute('#settings-toggle','data-settings-level'),'0');
   assert.equal(await page.getAttribute('#settings-toggle','aria-expanded'),'false');
   assert.equal(await page.locator('#play-panel:visible,#quick-look:visible,#model-picker:visible').count(),0);
   assert.equal(await page.evaluate(()=>localStorage.getItem('avs-palco-mode')),'0');
   for(const id of ['deck-prev','deck-next','track-picker']){
    await page.waitForSelector('#'+id,{timeout:1000});
   }
   const entrances=await page.evaluate(()=>Object.fromEntries(document.getAnimations()
    .filter(a=>a.id==='intro-control').map(a=>[a.effect.target.id,a.effect.getTiming().delay])));
   assert.equal(entrances['library-toggle'],4000);
   assert.equal(Math.min(...Object.values(entrances)),4000);
   assert(await page.evaluate(()=>PutsOnboarding.controlsEntering&&PutsOnboarding.notice&&
    document.getAnimations().filter(a=>a.id==='intro-control').every(a=>a.playState==='paused'&&a.currentTime===0)));
   assert.equal(await page.isVisible('#library-toggle'),false);
   assert.equal(await page.locator('.intro-embers').count(),0);
   assert(!('track-picker' in entrances||'deck-next' in entrances||'deck-prev' in entrances));
   if(motion){
    assert(entrances['music-mute']-entrances['library-toggle']>=1000);
    assert(entrances['settings-toggle']>entrances['music-mute']);
    assert(entrances.party>=8500);
   }else assert(Object.values(entrances).every(delay=>delay===4000));
   assert.equal(await page.locator('#intro-sources,.intro-note').count(),0);
   assert.equal(await page.isVisible('#source-panel'),false);
   await page.evaluate(()=>{
    window.beforeAbout={mode,media:avsPlayer.sequenceTrack,stream,playing:avsPlayer.isPlaying,track:avsPlayer.currentTrack};
   });
   await tap('#about-toggle');await tap('[data-about-tab=sound]');
   await page.waitForSelector('#about-dialog[open] [data-about-panel=sound]');
   assert(await page.evaluate(()=>mode===beforeAbout.mode&&avsPlayer.sequenceTrack===beforeAbout.media&&
    stream===beforeAbout.stream&&avsPlayer.isPlaying===beforeAbout.playing&&avsPlayer.currentTrack===beforeAbout.track),
    choice+' changed source on entry');
   await page.keyboard.press('Escape');
   await page.waitForFunction(()=>!$('about-dialog').open&&!visualTransition.active);
   assert(await page.evaluate(()=>mode===beforeAbout.mode&&avsPlayer.sequenceTrack===beforeAbout.media&&
    stream===beforeAbout.stream&&avsPlayer.isPlaying===beforeAbout.playing),choice+' changed source on exit');
   await tap('#track-picker');
   assert.ok(await page.isVisible('#system'));
   assert.equal(await page.getAttribute('#system','aria-describedby'),null);
   await page.close();
   console.log('Passed:',choice);
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
