// Run with the official development server. Playwright creates an isolated profile.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const url='http://localhost:7777/';
const errors=[];
const shots=process.env.SCORE_SHOTS;
const capture=async(page,name)=>{if(shots)await page.screenshot({path:shots+'/'+name+'.png'});};
const file=slug=>'file:presets/'+slug+(['zen-pond-garden','motion-studies'].includes(slug)?'.frag':'.js');
const ready=(page,slug)=>page.waitForFunction(value=>typeof drawCode==='function'&&drawCode.analyticsPreset===value&&!visualTransition.active,file(slug));
async function load(page,slug){
  await page.evaluate(value=>presetLibrary.load(value),file(slug));
  await ready(page,slug);
}
async function playing(page,slug){
  await page.waitForFunction(s=>avsPlayer.isPlaying&&avsPlayer.currentTrack?.score===s&&media.loop&&media.currentTime>0.05,slug);
  assert.equal(await page.evaluate(()=>PutsLinkCode.read().searchParams.get('track')),'suggested');
}
async function open(browser,query,small=false,blocked=false){
  const page=await browser.newPage({viewport:small?{width:345,height:635}:{width:960,height:600},hasTouch:small,locale:'pt-BR'});
  page.setDefaultTimeout(15000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400&&r.url().includes('/audio/score-'))errors.push(r.url());});
  await page.route(/^https:/,r=>r.request().url()==='https://cdn.jsdelivr.net/npm/p5@1.11.11/lib/p5.min.js'?r.continue():r.abort());
  await page.addInitScript(block=>{
    localStorage.setItem('putsputs-analytics','no');
    localStorage.setItem('putsputs-controls-intro','true');
    localStorage.setItem('putsputs-short-links','off');
    if(block){
      let waiting=true;
      addEventListener('pointerdown',()=>{waiting=false;},{once:true});
      const play=HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play=function(){
        if(waiting)return Promise.reject(new DOMException('Blocked','NotAllowedError'));
        return play.call(this);
      };
    }
  },blocked);
  // Exercise the regular website player, isolated from other local QA runs.
  // Cross-tab handoff has separate playback-session-browser coverage.
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  await page.goto(url+query+'&audio=auto',{waitUntil:'domcontentloaded'});
  return page;
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-gpu','--autoplay-policy=no-user-gesture-required']});
  let page;
  try{
    page=await open(browser,'?preset=terrain-history');
    await ready(page,'terrain-history');
    assert.equal(await page.evaluate(()=>avsPlayer.suggestedMusic),false);
    await page.click('#track-picker');
    if(shots)await page.waitForTimeout(350);
    await capture(page,'menu');
    await page.click('#suggested-music');
    await playing(page,'terrain-history');
    await page.waitForFunction(()=>a.bass>0||a.level>0);
    await page.evaluate(()=>{$('music-volume').value=27;$('music-volume').oninput();});
    await capture(page,'before');
    await page.evaluate(()=>presetLibrary.load('file:presets/travessia.js'));
    if(shots)for(let i=0;i<8;i++){await page.waitForTimeout(105);await capture(page,'move-'+i);}
    await ready(page,'travessia');
    await playing(page,'travessia');
    assert.equal(await page.inputValue('#music-volume'),'27');
    await page.click('#music-mute');
    await load(page,'shader-saturn');
    await page.waitForFunction(()=>avsPlayer.currentTrack?.score==='shader-saturn'&&avsPlayer.isMuted&&media.currentTime>.1);
    await page.click('#music-mute');
    await playing(page,'shader-saturn');
    await page.evaluate(()=>avsPlayer.toggle());
    await load(page,'voos-dragon');
    await page.waitForFunction(()=>avsPlayer.isPaused&&media.paused&&avsPlayer.currentTrack?.score==='voos-dragon');
    await page.evaluate(()=>avsPlayer.toggle());
    await playing(page,'voos-dragon');
    await page.evaluate(()=>['shader-fire','shader-laser','antese'].forEach(s=>presetLibrary.load('file:presets/'+s+'.js')));
    await ready(page,'antese');
    await playing(page,'antese');
    await page.click('#track-picker');
    assert.equal(await page.getAttribute('#suggested-music','aria-pressed'),'true');
    if(shots)await page.waitForTimeout(350);
    await capture(page,'active');
    await page.click('#suggested-music');
    assert.equal(await page.evaluate(()=>PutsLinkCode.read().searchParams.get('track')),'score-antese');
    await load(page,'terrain-history');
    assert(await page.evaluate(()=>!avsPlayer.suggestedMusic&&avsPlayer.isPlaying&&avsPlayer.currentTrack.score==='antese'));
    await page.click('#track-picker');
    await page.click('#suggested-music');
    await playing(page,'terrain-history');
    // A failed station discovery must release the pending visual change.
    await page.evaluate(()=>{
      window.stationAttempt=avsPlayer.selectRadio(()=>new Promise(resolve=>{window.finishStation=resolve;}));
    });
    await load(page,'travessia');
    await page.evaluate(()=>{finishStation([]);return stationAttempt;});
    await playing(page,'travessia');
    // A suggested track change must not trigger a cascade of random scenes.
    await page.evaluate(()=>{
      presetLibrary.startSequence(['file:presets/travessia.js','file:presets/terrain-history.js']);
      $('shuffle-interval').value='song';
      $('shuffle-interval').onchange();
    });
    await playing(page,'terrain-history');
    await page.waitForTimeout(1750);
    assert.equal(await page.evaluate(()=>$('preset').value),file('terrain-history'));
    await page.evaluate(()=>{media.currentTime=media.duration-1.4;});
    await playing(page,'travessia');
    await page.evaluate(()=>presetLibrary.hold());
    await page.evaluate(()=>avsPlayer.selectExample('cipher'));
    await load(page,'shader-saturn');
    assert(await page.evaluate(()=>!avsPlayer.suggestedMusic&&avsPlayer.currentTrack===PutsTracks.cipher));
    await page.close();
    page=await open(browser,'?preset=shader-club-fog&track=suggested',true,true);
    await ready(page,'shader-club-fog');
    await page.waitForFunction(()=>avsPlayer.isPaused&&avsPlayer.suggestedMusic);
    await page.tap('#music-mute');
    await playing(page,'shader-club-fog');
    await page.tap('#track-picker');
    if(shots)await page.waitForTimeout(350);
    await capture(page,'mobile');
    assert(await page.evaluate(()=>$('source-panel').scrollWidth<=$('source-panel').clientWidth+1));
    await page.tap('#source-close');
    await page.close();
    page=await open(browser,'?preset=travessia&track=suggested');
    await playing(page,'travessia');
    await page.reload({waitUntil:'domcontentloaded'});
    await playing(page,'travessia');
    const catalog=await page.evaluate(()=>Object.values(PutsTracks).filter(t=>t.score).map(t=>t.score));
    assert.equal(catalog.length,24);
    for(const slug of catalog){
      await load(page,slug);
      await playing(page,slug);
      await page.waitForFunction(()=>a.level>0||a.mid>0||a.bass>0);
      assert(await page.evaluate(()=>Math.abs(media.duration-avsPlayer.currentTrack.duration)<.1));
      if(shots)await capture(page,'score-'+slug);
    }
    await page.evaluate(()=>{media.currentTime=media.duration-.25;});
    await page.waitForFunction(()=>media.currentTime<1&&avsPlayer.isPlaying);
    await page.evaluate(()=>$('synthetic').click());
    await load(page,'travessia');
    assert(await page.evaluate(()=>!avsPlayer.suggestedMusic&&avsPlayer.audioKind==='synthetic'));
    assert.deepEqual(errors,[]);
    console.log('24 scores, transitions, mute, pause, rapid change, manual sources, reload, loop and autoplay recovery OK');
  }catch(error){
    if(page&&!page.isClosed()){
      await capture(page,'failed');
      console.error(await page.evaluate(()=>[location.href,window.avsPlayer?.currentTrack?.name,window.avsPlayer?.audioKind,window.avsPlayer?.isPaused,document.querySelector('#error')?.textContent.slice(0,350),document.querySelector('#preset-description')?.textContent]).catch(()=>null),errors.slice(0,4));
    }
    throw error;
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
