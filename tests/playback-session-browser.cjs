// Run with the project server on localhost:7777. Uses an isolated, silent Chrome.
const assert = require('node:assert/strict');
const {chromium} = require('../lab-src/node_modules/playwright');
const url = 'http://localhost:7777/';
const historyKey = 'putsputs-playback-v1';

(async () => {
  const browser = await chromium.launch({channel:'chrome', args:['--mute-audio','--autoplay-policy=no-user-gesture-required']});
  const errors = [];
  try {
    const context = await browser.newContext({reducedMotion:'reduce',viewport:{width:560,height:380}});
    await context.addCookies([{url,name:'putsputs-intro-v1',value:'done'}]);
    await context.addInitScript(()=>localStorage.setItem('putsputs-analytics','no'));
    await context.route(/^https:/, route => {
      if (route.request().url() === 'https://radio.example/test') {
        return route.fulfill({path:'assets/audio/cipher.mp3',contentType:'audio/mpeg',headers:{'Access-Control-Allow-Origin':'*'}});
      }
      return route.abort();
    });
    async function open(extra='', block=false) {
      const page = await context.newPage();
      page.setDefaultTimeout(10000);
      page.on('pageerror', e=>errors.push(e.stack));
      if (block) await page.addInitScript(() => {
        let blocked = true;
        addEventListener('pointerdown',()=>{ blocked=false; },{once:true});
        const play = HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play = function() {
          if (blocked) return Promise.reject(new DOMException('blocked','NotAllowedError'));
          return play.call(this);
        };
      });
      await page.goto(url+'?preset=fft-playground&audio=auto'+extra,{waitUntil:'domcontentloaded'});
      return page;
    }
    const playing = p => p.waitForFunction(()=>window.avsPlayer?.isPlaying);
    const paused = p => p.waitForFunction(()=>window.avsPlayer?.visualPaused && media?.paused);
    const read = p => p.evaluate(k=>JSON.parse(localStorage.getItem(k)),historyKey);
    const first = await open('&track=funkorama');
    await playing(first);
    await first.evaluate(()=>{
      $('music-volume').value=26;
      $('music-volume').oninput();
      media.currentTime=48;
    });
    const second = await open();
    await playing(second);
    assert.equal((await read(second)).key,'funkorama');
    assert.equal(await second.inputValue('#music-volume'),'26');
    const delta = Math.abs(await first.evaluate(()=>media.currentTime)-await second.evaluate(()=>media.currentTime));
    assert.ok(delta < .65,'Handoff drift '+delta);
    await paused(first);
    assert.equal(await first.evaluate(()=>outputGain.gain.value),0);
    await second.evaluate(()=>$('music-mute').click());
    await first.close();
    assert.equal((await read(second)).muted,true);
    await second.reload({waitUntil:'domcontentloaded'});
    await second.waitForFunction(()=>window.avsPlayer?.currentTrack===PutsTracks.funkorama && mode==='live' && !media.paused && !$('music-mute').disabled);
    assert.equal(await second.evaluate(()=>avsPlayer.isMuted),true);
    assert.ok(await second.evaluate(()=>media.currentTime>=48));
    await second.evaluate(()=>avsPlayer.unmute());
    await playing(second);
    console.log('Track, volume, mute, stale tab and reload passed. Drift (s)',delta.toFixed(3));

    const third = await open('',true);
    await paused(third);
    assert.equal(await second.evaluate(()=>avsPlayer.isPlaying),true);
    assert(await third.isHidden('#unmute-stage'));
    assert.equal(await third.getAttribute('#track-source-icon','href'),'#i-pause');
    await third.click('#music-mute');
    await playing(third);
    await paused(second);
    await second.close();
    await third.evaluate(()=>avsPlayer.toggle());
    const fourth = await open();
    await paused(fourth);
    assert.equal((await read(fourth)).paused,true);
    await third.close();
    await fourth.evaluate(()=>avsPlayer.toggle());
    await playing(fourth);
    console.log('Blocked autoplay, gesture and deliberate pause passed');

    await fourth.evaluate(async()=>{
      await avsPlayer.toggleSound('rain');
      await avsPlayer.toggleSound('birds');
    });
    const fifth = await open();
    await playing(fifth);
    await paused(fourth);
    assert.deepEqual((await read(fifth)).layers.map(l=>l.key),['rain','birds']);
    await fourth.close();
    await fifth.evaluate(()=>avsPlayer.selectRadio({name:'Test',url:'https://radio.example/test'}));
    assert.equal((await read(fifth)).kind,'radio');
    const sixth = await open();
    await playing(sixth);
    assert.equal(await sixth.evaluate(()=>avsPlayer.currentStation?.name),'Test');
    await paused(fifth);
    await fifth.close();
    console.log('Ambient layers and radio passed');

    await sixth.setInputFiles('#upload','assets/audio/cipher.mp3');
    await sixth.waitForFunction(()=>!$('local-player').hidden);
    const seventh = await open();
    await playing(seventh);
    assert.equal(await seventh.textContent('#track-title'),'cipher.mp3');
    await paused(sixth);
    await sixth.close();
    await seventh.evaluate(()=>{$('save-local-music').checked=true;});
    await seventh.setInputFiles('#upload','assets/audio/bossa-antigua.mp3');
    await seventh.waitForFunction(k=>JSON.parse(localStorage.getItem(k))?.id,historyKey);
    await seventh.reload({waitUntil:'domcontentloaded'});
    await playing(seventh);
    assert.equal(await seventh.textContent('#track-title'),'bossa-antigua.mp3');
    await seventh.evaluate(()=>$('local-stop').click());
    assert.equal(await read(seventh),null);
    assert.deepEqual(errors,[]);
    console.log('Temporary handoff, saved file and explicit stop passed');
  } finally {await browser.close();}
})().catch(error=>{console.error(error); process.exitCode=1;});
