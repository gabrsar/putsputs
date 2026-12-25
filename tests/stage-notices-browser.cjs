// Run with ./dev.sh on localhost:7777. No media playback or device permissions.
const assert = require('node:assert/strict');
const {chromium} = require('../lab-src/node_modules/playwright');
const url = 'http://localhost:7777/?preset=fft-playground&controls=quick&track=';

(async () => {
  const browser = await chromium.launch({channel:'chrome',args:['--mute-audio']});
  try {
    const page = await browser.newPage({locale:'pt-BR',viewport:{width:1100,height:680},reducedMotion:'reduce'});
    page.setDefaultTimeout(10000);
    const errors = [], requests = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route(/^https:/, route => route.abort());
    await page.route('**/assets/audio/**', route => {
      if (route.request().url().endsWith('-analysis.bin.gz')) requests.push(route.request().url());
      return route.fulfill({status:404});
    });
    await page.addInitScript(() => {
      localStorage.setItem('putsputs-analytics','no');
      HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException('unavailable','NotSupportedError'));
      navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('denied','NotAllowedError'));
    });

    const alert = page.locator('#stage-alert');
    const status = page.locator('#status');
    const sound = page.locator('#unmute-stage');
    for (const key of ['funkorama','pulso-v11']) {
      await page.goto(url+key,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(key => window.avsPlayer?.currentTrack === window.PutsTracks?.[key] &&
        !$('unmute-stage').hidden && $('playback-status').textContent !== 'Carregando…', key);
      assert.equal(await page.locator('.status-line').count(),0);
      assert.equal(await status.textContent(),'');
      assert.equal(await alert.textContent(),'');
      assert.equal(await page.textContent('#stage-sound-title'),'Ouvir exemplo');
    }
    assert.equal(requests.length,1);
    assert.ok(requests[0].endsWith('/pulso-v11-analysis.bin.gz'));

    // A real playback error must survive the subsequent failed silent preview.
    await sound.click();
    await page.waitForFunction(() => $('playback-status').textContent === 'Sem som' && mode === 'demo');
    assert.match(await alert.textContent(),/Escolha outra música/);
    assert.equal(await alert.getAttribute('role'),'alert');
    assert.equal(await page.locator('#stage-notices #stage-alert').count(),1);
    const stage = page.locator('#visual-screen');
    const bounds = await stage.boundingBox();
    await page.click('#track-picker');
    assert.ok(await page.isVisible('#source-panel #stage-alert'));
    await page.evaluate(() => avsPlayer.selectRadio({name:'Teste',url:'https://example.invalid/station'}));
    assert.match(await alert.textContent(),/Tente outra estação/);
    await page.keyboard.press('Escape');
    assert.deepEqual(await stage.boundingBox(),bounds);

    await page.evaluate(() => captureGuide.openFiles());
    await page.setInputFiles('#upload',{name:'invalid.mp3',mimeType:'audio/mpeg',buffer:Buffer.from('invalid')});
    await page.waitForFunction(() => $('audio-list-status').textContent.includes('invalid.mp3'));
    assert.ok(await page.isVisible('#personal-audio #audio-list-status'));
    assert.equal(await alert.textContent(),'');
    await page.click('#capture-guide-close');

    await page.evaluate(() => capture('mic'));
    assert.match(await alert.textContent(),/microfone/);
    for (const [width,height] of [[1100,680],[360,680],[740,360]]) {
      await page.setViewportSize({width,height});
      const r = await alert.boundingBox();
      assert.ok(Math.abs(r.x + r.width / 2 - width / 2) < 1);
      assert.ok(r.x >= 0 && r.y > 0 && r.y + r.height <= (await sound.boundingBox()).y);
      assert.ok(await alert.evaluate(el => parseFloat(getComputedStyle(el).fontSize) >= 14 && el.scrollWidth <= el.clientWidth));
    }
    await page.keyboard.press('f');
    await page.waitForSelector('#fullscreen-track-picker');
    await page.keyboard.press('h');
    await page.waitForSelector('body.chrome-idle',{state:'attached'});
    assert.ok(await alert.evaluate(el => el.checkVisibility({checkOpacity:true})));
    await page.evaluate(() => message('Captura encerrada.'));
    assert.equal(await alert.textContent(),'');
    assert.equal(await status.textContent(),'Captura encerrada.');
    await page.waitForFunction(() => !$('status').textContent);
    assert.deepEqual(errors,[]);
    console.log('OK: silent fallback, playback and capture errors, audio panel, stage, fullscreen and expiry');
  } finally { await browser.close(); }
})();
