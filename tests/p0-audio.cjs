// Run from tests/ with the local server already running on port 7777.
// Uses a generated tone routed only into a MediaStream, never the speakers.
const assert = require('node:assert/strict');
const {chromium} = require('../lab-src/node_modules/playwright');
const url = 'http://localhost:7777/';

(async () => {
  const browser = await chromium.launch({
    channel:'chrome',
    // Keep the Web Audio clock running when the host has no active output device.
    args:['--mute-audio','--disable-audio-output','--autoplay-policy=no-user-gesture-required']
  });
  try {
    for (const blockWorklet of [false,true]) {
      // Each case gets isolated storage and a disposable browser context.
      const context = await browser.newContext({serviceWorkers:'block'});
      try {
        await context.addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
        await context.addInitScript(() => {
          Object.defineProperty(navigator.mediaDevices,'getUserMedia',{
            configurable:true,
            value:async () => {
              const toneContext = new AudioContext();
              const tone = toneContext.createOscillator();
              const gain = toneContext.createGain();
              const destination = toneContext.createMediaStreamDestination();
              tone.frequency.value = 440;
              gain.gain.value = 0.12;
              tone.connect(gain).connect(destination);
              tone.start();
              await toneContext.resume();
              window.syntheticTone = {toneContext,tone};
              return destination.stream;
            }
          });
        });
        const page = await context.newPage();
        if (blockWorklet) await page.addInitScript(()=>{
          Worklet.prototype.addModule=async function(){
            window.blocked=true;
            throw new Error('Mock worklet failure');
          };
        });
        await page.goto(url+'?preset=fft-playground');
        await page.waitForFunction(() => typeof capture === 'function',null,{timeout:10000});
        await page.evaluate(() => capture('mic'));
        if(blockWorklet)await page.waitForFunction(()=>window.blocked);
        await page.waitForFunction(expected =>
          a.audioBackend===expected && a.level>0.01 &&
          (expected!=='worklet' || a.workletSequence>0),
          blockWorklet?'analyser':'worklet',{timeout:10000});
        if (blockWorklet) {
          assert.ok(await page.evaluate(()=>window.blocked),'Expected the worklet module request to be blocked');
          const level = await page.evaluate(() => a.level);
          assert.ok(level>0.01,'Analyser must continue to receive the synthetic signal');
        } else {
          for(const size of [512,8192,2048]){
            await page.evaluate(n=>{$('fft').value=String(n);resizeFFT();},size);
            await page.waitForFunction(n=>a.waveform.length===n&&a.audioBackend==='worklet'&&a.workletSequence>6&&a.level>.01,size);
          }
          const before = await page.evaluate(() => {
            const skipped = a.workletSkipped;
            const end = performance.now()+300;
            while (performance.now()<end) {}
            return skipped;
          });
          // Only two buffers can be queued. A gap in the producer's sequence
          // proves it kept sampling while the consumer was blocked.
          await page.waitForFunction(n=>a.workletSkipped>n+5&&a.workletAgeMs<50&&a.audioBackend==='worklet',before,{timeout:2500});
          console.log('Coalesced audio windows',await page.evaluate(()=>a.workletSkipped)-before);
        }
        const input = await page.evaluateHandle(() => stream.getAudioTracks()[0]);
        await page.click('#track-picker');
        await page.click('#synthetic');
        assert.equal(await input.evaluate(track=>track.readyState),'ended');
        const backendAfterDisconnect = await page.evaluate(() => {
          window.syntheticTone.tone.stop();
          window.syntheticTone.toneContext.close();
          return a.audioBackend;
        });
        assert.notEqual(backendAfterDisconnect,'worklet','Disconnect must reset the backend');
        assert.ok(await page.evaluate(()=>mode==='demo' && !stream && !source && !media &&
          $('source-panel').hidden && $('unmute-stage').hidden && $('music-mute').disabled &&
          $('synthetic').ariaCurrent==='true' && !avsPlayer.isPlaying && !avsPlayer.visualPaused));
        const level = await page.evaluate(()=>a.level);
        await page.waitForFunction(before=>a.level>0 && Math.abs(a.level-before)>.05,level,{timeout:3000});
        await page.reload({waitUntil:'domcontentloaded'});
        await page.waitForFunction(()=>$('synthetic').ariaCurrent==='true' && a.level>0,null,{timeout:5000});
        assert.ok(await page.evaluate(()=>mode==='demo' && !context && !media && !stream));
        console.log('Silent animation, capture release and reload passed');
        console.log(blockWorklet?'Analyser fallback passed':'Worklet stall recovery passed');
        if(!blockWorklet){
          const popup=page.waitForEvent('popup');
          await page.evaluate(()=>remoteAudio.open());
          const host=await popup;
          await host.waitForURL(url+'capture.html');
          await host.click('#pick-mic');
          await host.waitForFunction(()=>analysisStatus.audioBackend==='worklet'&&analysisStatus.workletSequence>4,null,{timeout:5000});
          await page.waitForFunction(()=>mode==='remote'&&a.audioBackend==='worklet'&&a.level>.01,null,{timeout:5000});
          assert.equal(await page.getAttribute('#synthetic','aria-current'),null);
          await host.evaluate(()=>stop());
          await host.close();
          console.log('Auxiliary capture passed');
        }
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
})().catch(error => {console.error(error);process.exitCode=1;});
