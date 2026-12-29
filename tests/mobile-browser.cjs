const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const base='http://localhost:7777/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const errors=[],page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:3,locale:'pt-BR',reducedMotion:'reduce'});
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(8000);
  await page.goto(base+'?intro=1&audio=auto',{waitUntil:'domcontentloaded'});
  await page.waitForSelector('#intro-start');
  await page.waitForFunction(()=>typeof state!=='undefined'&&state.stage?.cols);
  assert.deepEqual(await page.evaluate(()=>[state.stage.cols,state.stage.rows]),[65,160]);
  const cdp=await page.context().newCDPSession(page);
  async function checkLayout(finished){
   for(const [w,h] of [[360,800],[375,667],[390,844],[430,932],[768,1024],[320,568]]){
    for(const [width,height] of [[w,h],[h,w]]){
     await page.setViewportSize({width,height});
     const notch=w===390||w===430;
     const insets=notch?(width>height?{left:47,right:47,top:0,bottom:21}:{left:0,right:0,top:47,bottom:34}):{top:0,right:0,bottom:0,left:0};
     await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets});
     await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
     const notes=new Set(),descriptions=new Set();
     for(const language of ['pt-BR','en','es','hi','zh-CN','ar']){
      const result=await page.evaluate(({language,insets,finished})=>{
       const select=document.getElementById('language-select');
       select.value=language;select.dispatchEvent(new Event('change'));
       const failures=[];
       const parts=finished?['#intro-done','#intro-big-screen','#intro-mobile-note','#intro-more']:
        ['.intro-mark','#intro-sound','#intro-start','#intro-question','#intro-skip'];
       const note=document.getElementById('intro-mobile-note');
       if(!finished&&note.getClientRects().length)failures.push('early notice');
       if(!finished&&document.querySelector('#intro-big-screen')?.getClientRects().length)failures.push('early image');
       const rects=parts.map(selector=>document.querySelector(selector).getBoundingClientRect());
       for(const [i,r] of rects.entries()){
        if(!r.width&&parts[i]==='#intro-sound')continue;
        if(!r.width||!r.height||r.left<insets.left-1||r.right>innerWidth-insets.right+1||r.top<insets.top-1||r.bottom>innerHeight-insets.bottom+1)failures.push('outside '+parts[i]);
        for(let j=0;j<i;j++){
         const s=rects[j];
         if(s.width&&r.left<s.right&&s.left<r.right&&r.top<s.bottom&&s.top<r.bottom)failures.push(parts[i]+' / '+parts[j]);
        }
       }
       return {failures,note:note.textContent,description:document.getElementById('intro-big-screen').alt};
      },{language,insets,finished});
      notes.add(result.note);
      if(result.description)descriptions.add(result.description);
      if(result.failures.length)errors.push([width,height,language,result.failures]);
     }
     if(finished){
      assert.equal(notes.size,6);
      assert.equal(descriptions.size,6);
     }
    }
   }
   assert.deepEqual(errors,[]);
  }
  await checkLayout(false);
  assert.equal(await page.getAttribute('#intro-big-screen','src'),null);
  await page.tap('#intro-skip');
  assert.equal(await page.locator('#intro-mobile-note').count(),0);
  await page.setViewportSize({width:390,height:844});
  await page.goto(base+'?intro=1&lang=pt-BR',{waitUntil:'domcontentloaded'});
  const step=name=>page.waitForFunction(name=>document.documentElement.dataset.intro===name,name);
  await page.tap('#intro-start');
  await step('listening');
  await page.touchscreen.tap(150,300);
  await step('visual');
  assert.equal(await page.isVisible('#intro-mobile-note'),false);
  await page.tap('#deck-next');
  await step('music');
  await page.tap('#track-picker');
  await step('choose');
  await page.tap('.intro-sample');
  await step(undefined);
  await page.evaluate(()=>{PutsOnboarding.notice.pause();PutsOnboarding.notice.currentTime=900});
  assert.match(await page.textContent('#intro-mobile-note'),/tela grande ou num projetor/);
  await page.waitForFunction(()=>{
   const image=document.getElementById('intro-big-screen');
   return image?.complete&&image.naturalWidth>0&&
    new URL(image.currentSrc).pathname==='/assets/intro-big-screen.webp';
  });
  await checkLayout(true);
  // A sustained rendering cut must wait for the large-screen invitation.
  await page.evaluate(()=>{state.internalResolutionCut=true;});
  await page.waitForFunction(()=>renderQuality.simplified&&!a.qualitySuspended);
  await page.waitForTimeout(2200);
  assert.equal(await page.isVisible('#quality-indicator'),false);
  await page.evaluate(()=>PutsOnboarding.notice.finish());
  await page.waitForSelector('#quality-advice');
  const advice=await page.innerText('#quality-advice');
  assert.ok(advice.length>0&&(await page.textContent('#quality-announcement')).includes(advice));
  await page.addInitScript(()=>{
   navigator.mediaDevices.getDisplayMedia=undefined;
   localStorage.setItem('putsputs-visual-recents',JSON.stringify(['file:presets/terrain-history.js']));
  });
  await page.goto(base+'?audio=auto&lang=pt-BR&preset=vfd',{waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('#intro-mobile-note').count(),0);
  await page.setViewportSize({width:390,height:844});
  await page.waitForFunction(()=>typeof sketch!=='undefined'&&sketch&&typeof avsPlayer!=='undefined');
  const library=page.locator('#library-toggle');
  await library.waitFor();
  assert.equal((await library.boundingBox()).width,44);
  assert.equal((await library.innerText()).trim(),'');
  assert.equal(await library.getAttribute('aria-describedby'),'visual-title');
  assert(await library.locator('svg').isVisible());
  assert.equal(await page.isVisible('#record-visual'),false);
  await page.tap('#deck-more');
  assert(await page.isVisible('#deck-actions #record-visual'));
  for(const active of [true,false]){
   if(!active)await page.tap('#deck-more');
   await page.tap('#full');
   await page.waitForFunction(active=>document.getElementById('full').getAttribute('aria-pressed')===String(active),active);
   assert.equal(await page.isVisible('#deck-actions'),false);
   assert.equal(await page.locator('#deck-actions #record-visual').count(),1);
   const player=active?'#fullscreen-audio':'#header-controls';
   assert.equal(await page.locator(player+' #record-stop').count(),1);
  }
  await page.setViewportSize({width:320,height:568});
  await library.tap();
  await page.waitForSelector('#library-dialog .preset-card');
  await page.waitForSelector('#resume-visual');
  assert(await page.evaluate(()=>{
   const list=document.getElementById('panel-explore');
   const bounds=list.getBoundingClientRect();
   const cards=[...list.querySelectorAll('.preset-card')].filter(el=>{
    const r=el.getBoundingClientRect();
    return r.width&&r.top>=bounds.top&&r.bottom<=bounds.bottom;
   });
   return list.scrollWidth<=list.clientWidth+1&&cards.length>=4;
  }),'two complete rows of visuals should fit on a small phone');
  await page.tap('#library-close');
  await page.tap('#track-picker');
  const sources=page.locator('#source-panel');
  assert((await sources.boundingBox()).height<350,'collapsed audio choices should leave the stage visible');
  await page.setViewportSize({width:568,height:320});
  await page.waitForFunction(()=>document.getElementById('source-panel').offsetWidth>450);
  assert(await sources.evaluate(el=>el.scrollHeight<=el.clientHeight+1));
  await page.tap('#sample-audio summary');
  assert(await page.locator('#sample-audio').evaluate(el=>el.clientWidth>450));
  await page.tap('#sample-audio summary');
  await page.setViewportSize({width:390,height:844});
  assert.equal(await page.textContent('#device-example'),'MP3 · Microfone');
  await page.tap('#system');
  assert.equal(await page.isVisible('#capture-start'),false);
  assert.equal(await page.textContent('#capture-guide-title'),'Meu som');
  await page.tap('#capture-guide-file');
  await page.evaluate(()=>{
   // Reject exactly the first local file play, as a browser can do when
   // the picker or IndexedDB has taken control away from the gesture.
   const play=HTMLMediaElement.prototype.play;
   HTMLMediaElement.prototype.play=function(){
    if(!this.src.startsWith('blob:'))return play.call(this);
    HTMLMediaElement.prototype.play=play;
    window.blockedElement=this;
    return Promise.reject(new DOMException('Gesture required','NotAllowedError'));
   };
  });
  await page.setInputFiles('#upload','assets/audio/bossa-antigua.mp3');
  await page.waitForFunction(()=>localPlayback?.retry);
  await page.tap('.local-track');
  await page.waitForFunction(()=>avsPlayer.isPlaying&&media===window.blockedElement);
  await page.setViewportSize({width:844,height:390});
  await page.waitForFunction(()=>sketch.width===844&&media.currentTime>.3);
  assert(await page.evaluate(()=>avsPlayer.isPlaying&&media===window.blockedElement));
  await page.evaluate(()=>media.pause());
  await page.tap('#resume-audio');
  await page.waitForFunction(()=>avsPlayer.isPlaying);
  await page.tap('#local-play');
  await page.waitForFunction(()=>avsPlayer.visualPaused);
  await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')));
  assert.equal(await page.isVisible('#resume-audio'),false);
  await page.evaluate(async()=>{
   // A second failure mode is a successful media play but a suspended
   // context that never resolves its promise, even inside an active gesture.
   await context.suspend();
   context.resume=()=>new Promise(()=>{});
   const play=HTMLMediaElement.prototype.play;
   HTMLMediaElement.prototype.play=function(){
    HTMLMediaElement.prototype.play=play;
    return Promise.resolve();
   };
   captureGuide.openFiles();
  });
  await page.setInputFiles('#upload','assets/audio/bossa-antigua.mp3');
  await page.waitForFunction(()=>localPlayback?.retry);
  await page.evaluate(()=>{delete context.resume;});
  await page.tap('.local-track');
  await page.waitForFunction(()=>avsPlayer.isPlaying);
  await page.evaluate(async()=>{
   window.micRequests=0;
   navigator.mediaDevices.getUserMedia=async()=>{
    window.micRequests++;
    return context.createMediaStreamDestination().stream;
   };
   await capture('mic');
   stream.getAudioTracks()[0].dispatchEvent(new Event('ended'));
  });
  await page.waitForSelector('#resume-audio');
  await page.evaluate(()=>{const button=document.getElementById('resume-audio');button.click();button.click();});
  await page.waitForFunction(()=>mode==='live'&&stream?.active);
  assert.equal(await page.evaluate(()=>window.micRequests),2);
  await page.context().clearCookies();
  await page.goto(base+'?audio=auto&preset=shader-saturn',{waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('#intro-mobile-note').count(),0);
  const desktop=await browser.newPage({viewport:{width:1280,height:720}});
  await desktop.goto(base+'?intro=1',{waitUntil:'domcontentloaded'});
  await desktop.waitForSelector('#intro-start');
  assert.equal(await desktop.isVisible('#intro-mobile-note'),false);
  await desktop.waitForFunction(()=>typeof state!=='undefined'&&state.stage?.cols);
  assert.deepEqual(await desktop.evaluate(()=>[state.stage.cols,state.stage.rows]),[129,160]);
  assert.equal(await desktop.isVisible('#intro-big-screen'),false);
  await desktop.click('#intro-start');
  await desktop.waitForFunction(()=>document.documentElement.dataset.intro==='listening');
  await desktop.mouse.click(150,300);
  await desktop.waitForFunction(()=>document.documentElement.dataset.intro==='visual');
  await desktop.click('#deck-next');
  await desktop.waitForFunction(()=>document.documentElement.dataset.intro==='music');
  await desktop.click('#track-picker');
  await desktop.waitForFunction(()=>document.documentElement.dataset.intro==='choose');
  await desktop.click('.intro-sample');
  await desktop.waitForFunction(()=>PutsOnboarding.notice);
  assert.equal(await desktop.isVisible('#intro-big-screen'),false);
  assert.equal(await desktop.getAttribute('#intro-big-screen','src'),null);
  assert.deepEqual(errors,[]);
  console.log('Mobile welcome, closing message, compact controls, rotation, audio recovery and desktop passed');

 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
