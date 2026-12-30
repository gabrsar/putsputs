// Run with ./dev.sh active. The analyser reads the output before Chrome mutes it.
const assert = require('node:assert/strict');
const {chromium} = require('../lab-src/node_modules/playwright');
const url = 'http://localhost:7777/';

(async () => {
  const browser = await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
  try {
    const page = await browser.newPage({locale:'pt-BR',viewport:{width:800,height:480},reducedMotion:'reduce'});
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    await page.context().addCookies([{url,name:'putsputs-intro-v1',value:'done'}]);
    await page.addInitScript(()=>localStorage.setItem('putsputs-analytics','no'));
    await page.goto(url+'?preset=terrain-history&track=cipher');
    await page.waitForFunction(()=>typeof drawCode==='function' && (mode==='preview'||window.avsPlayer?.isPlaying));
    if (await page.isVisible('#unmute-stage')) await page.click('#unmute-stage');
    await page.waitForFunction(()=>avsPlayer.isPlaying);
    await page.evaluate(()=>{
      media.currentTime=15;
      const meter=context.createAnalyser();
      outputGain.connect(meter);
      const samples=new Float32Array(meter.fftSize);
      window.peak=()=>{
        meter.getFloatTimeDomainData(samples);
        return Math.max(...samples.map(Math.abs));
      };
    });
    await page.waitForFunction(()=>peak()>.005);
    const space=()=>page.keyboard.press('Space');
    const shuffle=()=>page.evaluate(()=>presetLibrary.shuffling);
    const before=await shuffle();
    async function checkPulse(action,label) {
      const pulse=page.locator('#playback-pulse');
      assert.equal(await pulse.getAttribute('data-action'),action);
      assert.equal(await page.getAttribute('#playback-pulse-icon','href'),'#i-'+action);
      assert.equal(await pulse.evaluate(el=>getComputedStyle(el).pointerEvents),'none');
      for (const id of ['#track-credit','#fullscreen-source-kind']) assert.equal(await page.textContent(id),label);
    }
    await page.keyboard.down('Space');
    await page.keyboard.down('Space');
    await page.keyboard.up('Space');
    assert(await page.evaluate(()=>avsPlayer.pausing),'Space after clicking play, including key repeat');
    assert.equal(await shuffle(),before);
    await checkPulse('pause','Pausado');
    assert(await page.isVisible('#track-credit'));
    for (const id of ['#track-source-icon','#fullscreen-source-icon']) assert.equal(await page.getAttribute(id,'href'),'#i-pause');
    await page.waitForFunction(()=>media.paused && avsPlayer.motionSpeed<.6);
    const tail=await page.evaluate(()=>[peak(),visualTime,media.currentTime,avsPlayer.motionSpeed]);
    assert(tail[0]>.0001 && tail[3]>0,'Audible reverb and motion after media stops');
    await page.waitForFunction(()=>avsPlayer.visualPaused);
    const frozen=()=>page.evaluate(()=>[visualTime,media.currentTime,a.analysisSequence,peak()]);
    // Let the analyser discard its final 2048 samples.
    await page.waitForTimeout(100);
    assert(await page.isHidden('#unmute-stage'),'Frozen artwork remains unobstructed');
    assert.equal(await page.getAttribute('#playback-pulse','data-action'),null);
    assert.equal(await page.getAttribute('#music-mute','aria-label'),'Reproduzir');
    const frame=await frozen();
    assert(frame[0]>tail[1] && frame[1]===tail[2] && frame[3]<.00001,JSON.stringify({frame,tail}));
    await page.waitForTimeout(240);
    assert.deepEqual(await frozen(),frame);
    await space();
    await page.waitForFunction(()=>avsPlayer.isPlaying && avsPlayer.motionSpeed>.1);
    await checkPulse('play','Tocando');
    assert.equal(await page.getAttribute('#track-source-icon','href'),'#i-audio-music');
    assert(await page.evaluate(()=>avsPlayer.motionSpeed<.9 && peak()>.0001));
    await page.waitForFunction(()=>avsPlayer.motionSpeed===1);
    assert(await page.evaluate(t=>visualTime>t && media.playbackRate===1,frame[0]));
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.setViewportSize({width:360,height:720});
    for (const delay of [150,850]) {
      await space();
      await page.waitForTimeout(delay);
      assert(await page.locator('#track-picker>.audio-source-icon').evaluate(el=>
        getComputedStyle(el).animationName==='paused-icon' && el.getBoundingClientRect().width>0));
      assert(await page.locator('#track-credit').evaluate(el=>el.scrollWidth<=el.clientWidth));
      await space();
      await page.waitForFunction(()=>avsPlayer.isPlaying && avsPlayer.motionSpeed===1);
    }
    await page.keyboard.press('Shift+Space');
    assert.equal(await shuffle(),!before);
    await page.keyboard.press('Shift+Space');
    await page.keyboard.press('Tab');
    await page.focus('#music-mute');
    await space();
    assert(await page.evaluate(()=>avsPlayer.isMuted && !avsPlayer.isPaused),'Keyboard-focused controls keep native Space');
    await space();
    await page.evaluate(()=>document.activeElement.blur());
    await space();
    await page.evaluate(()=>$('synthetic').click());
    await page.waitForTimeout(1900);
    assert(await page.evaluate(()=>mode==='demo' && avsPlayer.motionSpeed===1 && !avsPlayer.isPaused));
    await space();
    await page.waitForFunction(()=>avsPlayer.visualPaused);
    // A direct WebGL frame normally waits for the outgoing draw before
    // switching. In a pause that draw never arrives. Show the new image
    // once (including async renderers), then hold the clocks again.
    const clocks=()=>page.evaluate(()=>[avsPlayer.playbackTime,a.analysisSequence,visualTime,steadyTime]);
    const pausedClocks=await clocks();
    for (const key of ['vfd.js','reator.js','shader-opal.frag','terrain-history.js','pista-febre.js']) {
      const id='file:presets/'+key;
      await page.evaluate(id=>presetLibrary.load(id,{requestedModel:id.endsWith('/vfd.js')?37:0}),id);
      await page.waitForFunction(id=>displayedPreset===id&&drawCode?.analyticsPreset===id&&
        !pendingPresentation&&!visualTransition.active&&$('visual-loading').hidden,id);
      if (key==='vfd.js') assert.equal(await page.evaluate(()=>state.fenolite?.model),2);
      const completed=()=>page.evaluate(()=>state.stageShader?.completed??state.geometry?.completed);
      await page.waitForTimeout(250);
      const count=await completed();
      if (count!=null) assert(count>0,key);
      await page.waitForTimeout(250);
      assert.equal(await completed(),count,key);
      assert.deepEqual(await clocks(),pausedClocks,key);
      assert.equal(await page.textContent('#error'),'',key);
    }
    await space();
    await page.waitForFunction(()=>avsPlayer.motionSpeed===1);
    assert.equal(await page.textContent('#error'),'');
    assert.deepEqual(errors,[]);
    console.log('Space, stereo tail, freeze, resume, reversal, source change, silent mode and Shift+Space passed');
  } finally {
    await browser.close();
  }
})();
