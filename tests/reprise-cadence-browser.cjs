// With the dev server running: SIZE=3840x2160 MS=5000 node tests/reprise-cadence-browser.cjs
const assert = require('node:assert/strict');
const { chromium } = require('../lab-src/node_modules/playwright');
const url = 'http://localhost:7777/?preset=reprise&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337&stage-style=0&stage-palette=original&stage-lighting=normal&stage-tempo=1';
const [width, height] = (process.env.SIZE || '1920x1080').split('x').map(Number);

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu', '--mute-audio'] });
  try {
    const page = await browser.newPage({ viewport: { width, height }, locale: 'pt-BR', serviceWorkers: 'block' });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.context().addCookies([{ name: 'putsputs-intro-v1', value: 'done', url }]);
    await page.addInitScript(() => localStorage.setItem('putsputs-analytics', 'no'));
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => state.reprise?.profile?.complete && !visualTransition.active);
    const press = id => page.locator('.reprise-access [data-action="' + id + '"]').press('Enter');
    await press('playExample');
    await page.waitForFunction(() => avsPlayer.canAudition && avsPlayer.isPlaying && state.reprise.actions.some(o => o.id === 'introRidge'));

    // Count actual draws and texture uploads on the relief context alone.
    // A 60 Hz host can otherwise hide repeated frames between 46.875 Hz hops.
    await page.evaluate(() => {
      const renderer = state.reprise.gl, mountains = renderer.mountains;
      renderer.mountains = (...args) => {
        const canvas = mountains(...args), gl = canvas.getContext('webgl2');
        renderer.mountains = mountains;
        const meter = window.ridgeMeter = { draws: 0, uploads: 0 };
        const draw = gl.drawArraysInstanced.bind(gl), upload = gl.texSubImage2D.bind(gl);
        gl.drawArraysInstanced = (...args) => { meter.draws++; return draw(...args); };
        gl.texSubImage2D = (...args) => { meter.uploads++; return upload(...args); };
        return canvas;
      };
    });
    await page.waitForFunction(() => window.ridgeMeter?.draws > 0);
    for (const tab of ['intro', 'chapter0']) {
      if (tab === 'chapter0') {
        await press(tab);
        await page.waitForFunction(() => state.reprise.actions.some(o => o.id === 'probe'));
      }
      await page.evaluate(() => { avsPlayer.sequenceTrack.currentTime = 18; });
      await page.waitForFunction(() => avsPlayer.playbackTime > 19 && state.reprise.doc.frame?.end > 18.9);
      const result = await page.evaluate(async ms => {
        const start = performance.now(), meter = window.ridgeMeter;
        const { draws, uploads } = meter;
        let frames = 0, hops = 0, moving = 0, late = 0;
        let t = state.reprise.doc.time, end = state.reprise.doc.frame.end, previous = start;
        while (performance.now() - start < ms) {
          await new Promise(requestAnimationFrame);
          const now = performance.now(), doc = state.reprise.doc;
          if (now - previous > 21) late++;
          if (doc.time > t) moving++;
          if (doc.frame.end !== end) hops++;
          t = doc.time; end = doc.frame.end; previous = now; frames++;
        }
        const seconds = (performance.now() - start) / 1000;
        const fps = n => +(n / seconds).toFixed(1);
        return { fps: fps(frames), ridgeFps: fps(meter.draws - draws), late, moving,
          draws: meter.draws - draws, uploads: meter.uploads - uploads, hops,
          width: shaderHost.canvas.width, height: shaderHost.canvas.height };
      }, Number(process.env.MS || 2500));
      console.log(tab, result);
      assert.ok(result.moving > 0 && result.draws >= result.moving - 1, 'advancing audio moves the relief');
      assert.ok(Math.abs(result.uploads - result.hops) <= 1, 'only new measurements refresh the texture');
      assert.equal(await page.locator('#error').textContent(), '');
    }
    await page.evaluate(() => avsPlayer.toggle());
    await page.waitForFunction(() => avsPlayer.visualPaused);
    await page.waitForTimeout(150);
    const paused = await page.evaluate(() => window.ridgeMeter.draws);
    await page.waitForTimeout(250);
    assert.equal(await page.evaluate(() => window.ridgeMeter.draws), paused);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
