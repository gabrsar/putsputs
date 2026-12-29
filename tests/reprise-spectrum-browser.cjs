// With ./dev.sh running: node tests/reprise-spectrum-browser.cjs
const assert = require('node:assert/strict');
const { chromium } = require('../lab-src/node_modules/playwright');
const url = 'http://localhost:7777/?preset=reprise&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337&track=visual-huricane&stage-style=0&stage-palette=original&stage-lighting=normal&stage-tempo=1&reprise-tab=bpm';

(async () => {
  const browser = await chromium.launch({ channel:'chrome', headless:true, args:['--enable-gpu','--mute-audio'] });
  try {
    const page = await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2,locale:'pt-BR',serviceWorkers:'block'});
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
    await page.route('**/__putsputs__/audio',route=>route.abort());
    await page.addInitScript(()=>localStorage.setItem('putsputs-analytics','no'));
    await page.goto(url,{waitUntil:'domcontentloaded'});
    const wait = (fn,arg)=>page.waitForFunction(fn,arg,{timeout:12000});
    const press = id=>page.locator('.reprise-access [data-action="'+id+'"]').press('Enter');
    const complete = linear=>wait(expected=>{
      const v=state.reprise,s=v.spectrum;
      return s&&s.linear===expected&&v.tempoImage===s.canvas&&!v.spectrumPending;
    },linear);
    await wait(()=>state.reprise?.doc?.scene===4&&state.reprise.profile?.complete&&!visualTransition.active);
    await page.evaluate(()=>{document.getElementById('watch-script').checked=false;});
    await complete(false);
    if (!await page.evaluate(()=>avsPlayer.isPlaying)) await press('playExample');
    await wait(()=>avsPlayer.canAudition&&avsPlayer.playbackTime>.5);
    await page.evaluate(()=>avsPlayer.toggle());
    await wait(()=>avsPlayer.visualPaused);
    const seek = async time=>{
      await page.evaluate(t=>{avsPlayer.sequenceTrack.currentTime=t;},time);
      await wait(t=>Math.abs(state.reprise.doc.time-RepriseProfile.observedTime(state.reprise.profile,t))<.001,time);
    };
    // Straddle the six-second ring seam. Switching axes during a seek
    // must never paint stale results when playback is already stopped.
    await seek(33.5);
    await press('tempoScale1');
    await seek(20.75);
    await press('tempoScale0');
    await seek(33.5);
    await complete(false);
    const verify = async()=>page.evaluate(()=>{
      const v=state.reprise,s=v.spectrum,f=v.doc.frame;
      const from=Math.round(f.rows[0].start*s.columns),end=Math.round(f.end*s.columns);
      const offset=from%s.capacity;
      const data=s.g.getImageData(offset,0,end-from,s.height).data;
      let active=0;
      for(let x=0;x<end-from;x++){
        for(let i=4*x+3;i<data.length;i+=4*(end-from)){
          if(data[i]){active++;break;}
        }
      }
      return {covered:s.start<=from&&s.end>=end,wrap:offset+end-from>s.capacity,
        active,cols:end-from,rows:s.height,step:s.step,base:f.rows.length};
    });
    const log = await verify();
    assert.ok(log.covered&&log.wrap&&log.active>log.cols*.5);
    assert.ok(log.cols>=log.base*4&&log.rows>=576);
    await press('tempoScale1');
    await complete(true);
    const linear = await verify();
    assert.ok(linear.covered&&linear.active>linear.cols*.5&&linear.wrap);
    // Emulate a slow detail worker independently of transport or FPS.
    await page.evaluate(()=>{
      const v=state.reprise;
      window.previousTier=v.spectrum.level;
      const receive=v.worker.onmessage;
      v.worker.onmessage=e=>{
        if(e.data.detail&&v.spectrum?.level===window.previousTier)e.data.detail.ms=1000;
        receive(e);
      };
    });
    await seek(50);
    await wait(()=>state.reprise.spectrum?.level<window.previousTier);
    await complete(true);
    await page.evaluate(()=>{window.previousCanvas=state.reprise.spectrum.canvas;});
    await press('chapter0');
    await wait(()=>!state.reprise.spectrum&&window.previousCanvas.width===0);
    assert.equal(await page.locator('#error').textContent(),'');
    assert.deepEqual(errors,[]);
    console.log('BPM: direct link, paused seeks, ring seam, log/linear, automatic reduction and cleanup passed.',log);
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
