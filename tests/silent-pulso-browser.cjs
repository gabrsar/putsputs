// Run with ./dev.sh active. Exercise the real bundled analysis without playback.
const assert = require('node:assert/strict');
const {chromium} = require('../lab-src/node_modules/playwright');
const url = 'http://localhost:7777/?preset=fft-playground&preset-seed=1337';

(async () => {
  const browser = await chromium.launch({channel:'chrome', args:['--mute-audio']});
  try {
    const page = await browser.newPage({viewport:{width:800,height:480}});
    page.setDefaultTimeout(10000);
    const requests = [], errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => {
      if (r.url().includes('/assets/audio/')) requests.push(r.url().split('/').pop());
    });
    await page.addInitScript(() => {
      window.playAttempts = 0;
      HTMLMediaElement.prototype.play = () => { playAttempts++; return Promise.reject(Error('Unexpected audio')); };
    });
    const ready = () => page.waitForFunction(() => window.avsPlayer?.analysisTrack === PutsTracks[PutsOnboarding.track] &&
      a.audioMode === 'preview' && a.timbre && a.level > 0);
    await page.goto(url, {waitUntil:'domcontentloaded'});
    await ready();
    assert.deepEqual(requests, ['pulso-v11-analysis.bin.gz']);
    assert.ok(await page.evaluate(() => !context && !media && !stream && !source && !avsPlayer.currentTrack &&
      !avsPlayer.isPlaying && $('synthetic').ariaCurrent === 'true' && $('unmute-stage').hidden && $('music-mute').disabled));

    await page.evaluate(() => avsPlayer.toggle());
    const frozen = await page.evaluate(() => [avsPlayer.playbackTime, a.analysisSequence]);
    await page.waitForTimeout(300);
    assert.deepEqual(await page.evaluate(() => [avsPlayer.playbackTime, a.analysisSequence]), frozen);
    const resumed = await page.evaluate(async () => {
      await avsPlayer.toggle();
      return avsPlayer.playbackTime;
    });
    assert.ok(Math.abs(resumed - frozen[0]) < .05);
    await page.waitForFunction(t => avsPlayer.playbackTime > t + .05, frozen[0]);

    // Skip one exact cycle synchronously. Both the interpolated spectrum and wave must repeat.
    const [start, middle, loop] = await page.evaluate(() => {
      const now = performance.now();
      try {
        return [0, 31, PutsTracks[PutsOnboarding.track].duration].map(seconds => {
          performance.now = () => now + 1000 * seconds;
          const {bins,wave,rms} = avsPlayer.read();
          return [rms,...bins.slice(0,32),...wave.slice(0,32)];
        });
      } finally { delete performance.now; }
    });
    assert.ok(start.every((v,i) => Math.abs(v-loop[i]) < .01));
    assert.notDeepEqual(start, middle);

    await page.route('**/pulso-v11-analysis.bin.gz', r => r.fulfill({status:404}), {times:1});
    await page.evaluate(() => $('synthetic').click());
    await page.waitForFunction(() => !avsPlayer.analysisTrack && a.audioMode === 'demo' && a.level > 0 &&
      $('playback-status').textContent !== PutsI18n.t('Carregando…'));
    await page.evaluate(() => $('demo').click());
    await ready();
    assert.equal(await page.evaluate(() => playAttempts), 0);
    assert.deepEqual(errors, []);
    console.log('Silent Pulso, pause/resume, loop, fallback and manual retry passed');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
