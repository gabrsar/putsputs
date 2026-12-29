// Run with the local server up: node tests/reprise-scales-browser.cjs
const assert = require('node:assert/strict');
const { chromium } = require('../lab-src/node_modules/playwright');
const url = 'http://localhost:7777/?preset=reprise&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337';

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
  try {
    const page = await browser.newPage({ locale: 'pt-BR', viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('putsputs-analytics', 'no'));
    // Keep playback running even if a second local browser claims the player.
    await page.route('**/__putsputs__/audio', route => route.abort());
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => state.reprise?.profile?.complete && !visualTransition.active);
    page.setDefaultTimeout(7000);
    const press = id => page.locator('.reprise-access [data-action="' + id + '"]').press('Enter');
    const check = async (id, ...expected) => {
      if (id) await press(id);
      if (/^stat[0-9]+$/.test(id))
        await page.waitForFunction(i => state.reprise.reveal?.index === i, Number(id.slice(4)));
      // Wait for the destination graph, including its spoken equivalent.
      await page.waitForFunction(expected => {
        const v = state.reprise;
        const spoken = document.querySelector('.reprise-access [role="status"]')?.textContent;
        return v.doc?.outgoing == null && expected.every(s => v.scaleLabels.some(row => row.includes(s)) && spoken?.includes(s));
      }, expected);
    };
    if (await page.evaluate(() => state.reprise.actions.some(a => a.id === 'playExample'))) await press('playExample');
    const time = 'Tempo (linear)', log = 'Hz (log)', level = 'dBFS (log)', wave = 'Amplitude (linear)';
    await check(null, time, wave, log, level, 'Fase (linear)');
    await check('chapter0', time, log, level);
    await check('guide2', log, level);
    await page.waitForFunction(() => state.reprise.lens.span < .95);
    await check('chapter1', time, level, 'Anel · % (linear)');
    assert(!await page.evaluate(() => state.reprise.scaleLabels.some(row => row.includes('Fluxo'))));
    await check('route', time, 'Relevo acumulado', 'Cor relativa', 'Largura (log)');
    await check('chapter3', '↓ ' + time, '↑ ' + log, level, 'Balanço (linear)', 'Largura · Diferença (raiz quadrada)');
    await check('chapter4', time, log, 'Opacidade quadrática em dB');
    assert(!await page.evaluate(() => state.reprise.scaleLabels.some(row => row.includes('Fluxo'))));
    await check('tempoScale1', time, 'Hz (linear)');
    assert(!await page.evaluate(() => state.reprise.scaleLabels.join(' ').includes('Hz (log)')));
    await check('tempoScale0', log);
    await check('info', wave, time);
    // Record what was painted in both states, including the actual PCM slice.
    await page.evaluate(() => {
      window.lensTimes = {};
      for (const proto of [CanvasRenderingContext2D.prototype, OffscreenCanvasRenderingContext2D.prototype]) {
        const draw = proto.fillText;
        proto.fillText = function (label, ...args) {
          if (typeof label === 'string' && label.includes(' s → ')) {
            const locked = state.reprise.toneLens.locked;
            window.lensTimes[locked ? 'fixed' : 'moving'] = label;
            if (locked) proto.fillText = draw;
          }
          return draw.call(this, label, ...args);
        };
      }
    });
    await press('qualityDetail');
    await page.waitForFunction(() => state.reprise.qualityDetail);
    await check(null, wave, time);
    await page.waitForFunction(() => window.lensTimes.moving);
    assert.match(await page.evaluate(() => window.lensTimes.moving), /^\d+,\d{2} s → 0,5 ms$/);
    await page.evaluate(() => {
      const lens = state.reprise.actions.find(a => a.id === 'toneLens');
      lens.run(lens.x + lens.w * 15.88 / 30);
    });
    await page.waitForFunction(() => window.lensTimes.fixed);
    assert.equal(await page.evaluate(() => window.lensTimes.fixed), '15,87 s → 0,5 ms');
    await press('releaseLens');
    await press('studio');
    await check('studioEq', log, 'dB (log)');
    await check('measureIO', log, 'dB (log)', level);
    await check('stats', time, level, 'Analisado · s (linear)');
    // A label can be present in the accessible text yet entirely hidden by
    // the reveal animation. Check the first actual paint of the rolloff axis.
    await page.evaluate(() => {
      for (const proto of [CanvasRenderingContext2D.prototype, OffscreenCanvasRenderingContext2D.prototype]) {
        const draw = proto.fillText;
        proto.fillText = function (label, x, y, ...rest) {
          if (state.reprise.reveal?.index !== 4 || label !== '→ Hz (log)') return draw.apply(this, arguments);
          proto.fillText = draw;
          const center = this.getTransform().transformPoint({ x, y });
          const sample = () => this.getImageData(center.x - 32, center.y - 10, 64, 20).data;
          const before = sample();
          draw.call(this, label, x, y, ...rest);
          window.axisPainted = sample().some((v, i) => v !== before[i]);
        };
      }
    });
    for (let i = 0; i < 13; i++) {
      const labels = i < 3 ? [time, level] : i === 3 ? [log, level] : i === 4 ? [log, level, '% (linear)'] :
        i < 8 ? [time, 'Anel · % (linear)'] : i < 10 ? [time + ' · ms'] :
        [time, i === 10 ? 'Correlação (linear)' : '% (linear)'];
      await check('stat' + i, ...labels);
      if (i === 3 || i === 9) {
        const readout = await page.evaluate(() => state.reprise.readout);
        assert.match(readout, i === 3 ? /≈\d+0 Hz/ : /≈\d+0 ms/);
      }
      if (i === 4) assert.equal(await page.evaluate(() => window.axisPainted), true, 'Frequency key clipped on first paint');
    }
    await press('windowTotal');
    await page.waitForFunction(() => state.reprise.windowMode === 'total' && !state.reprise.scaleLabels.some(s => s.includes('Analisado')));
    await page.setViewportSize({ width: 320, height: 568 });
    await check('chapter3', 'Diferença (raiz quadrada)', log);
    await check('chapter4', time, log);
    await check('tempoScale1', time, 'Hz (linear)');
    assert.deepEqual(errors, []);
    console.log('Reprise scales passed all tabs, 13 statistics, zoom, I/O, mobile and both spectrogram axes.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
