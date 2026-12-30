// ./dev.sh && node tests/reprise-start-browser.cjs
const assert = require('node:assert/strict');
const { chromium } = require('../lab-src/node_modules/playwright');
const origin = 'http://localhost:7777/';
const link = origin + '?preset=reprise&reprise-tab=intro&track=pulso-v11&reprise-exit=tutorial';

async function exercise(browser, { local = false, touch = false, muted } = {}) {
  const saved = muted !== undefined;
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 1200, height: 760 },
    hasTouch: touch, isMobile: touch, locale: 'pt-BR', serviceWorkers: 'block'
  });
  try {
    const errors = [], downloads = [];
    page.setDefaultTimeout(12000);
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => {
      if (request.url().endsWith('/pulso-v11.flac')) downloads.push(request.resourceType());
    });
    await page.route('**/__putsputs__/audio', route => route.abort());
    if (saved) await page.context().addCookies([{ url: origin, name: 'putsputs-intro-v1', value: 'done' }]);
    await page.addInitScript(({ saved, muted }) => {
      localStorage.setItem('putsputs-analytics', 'no');
      localStorage.setItem('putsputs-quality-notices', 'off');
      if (saved) localStorage.setItem('putsputs-playback-v1', JSON.stringify({
        kind: 'example', key: 'pulso-v11', paused: true, muted, volume: .45, time: 6
      }));
      const play = HTMLMediaElement.prototype.play;
      window.starts = [];
      HTMLMediaElement.prototype.play = function() {
        window.starts.push(this.readyState);
        return play.call(this);
      };
    }, { saved, muted });
    // audio=auto disables localhost's special first-gesture shortcut.
    await page.goto(link + (local ? '' : '&audio=auto'), { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => state.reprise?.profile?.complete && !visualTransition.active);
    const box = await page.evaluate(() => {
      const v = state.reprise, a = v.actions.find(item => item.id === 'playExample');
      if (!a) return;
      const r = shaderHost.canvas.getBoundingClientRect();
      return { x: r.left + (a.x + a.w / 2) * r.width / v.width,
        y: r.top + (a.y + a.h / 2) * r.height / v.height,
        width: a.w * r.width / v.width, height: a.h * r.height / v.height };
    });
    assert.ok(box && box.width >= 220 && box.height >= 50, 'large play target, even after restoring a paused track');
    assert.ok(await page.evaluate(() => !avsPlayer.isPlaying && !starts.length));
    if (touch) await page.touchscreen.tap(box.x, box.y);
    else await page.mouse.click(box.x, box.y);
    await page.waitForFunction(offset => avsPlayer.isPlaying && avsPlayer.playbackTime > offset + .2 &&
      !media.muted && outputGain.gain.value > .1 && !state.reprise.actions.some(a => a.id === 'playExample'), saved ? 6 : 0);
    const starts = await page.evaluate(() => window.starts);
    assert.equal(starts.length, 1, 'one gesture starts one media element');
    if (!saved) {
      assert.ok(starts[0] >= 2, 'audio already buffered at play()');
      assert.deepEqual(downloads, ['fetch'], 'the player reuses the spectrum download');
    }
    assert.ok(await page.evaluate(() => avsPlayer.currentTrack === PutsTracks['pulso-v11'] &&
      state.reprise.profile.complete && document.querySelector('#reprise-tools.tutorial-link')));
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
  try {
    await exercise(browser);
    await exercise(browser, { local: true });
    await exercise(browser, { touch: true });
    await exercise(browser, { muted: true });
    await exercise(browser, { muted: false, touch: true });
    console.log('Reprise: one gesture starts buffered audio, including paused and muted sessions.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
