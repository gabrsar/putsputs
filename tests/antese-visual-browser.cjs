// Exercise the editable preset with deterministic PCM, independently of audio hardware.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('../lab-src/node_modules/playwright');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu', '--mute-audio'] });
  try {
    const page = await browser.newPage();
    const root = path.resolve(__dirname, '..');
    await page.addScriptTag({ path: path.join(root, 'antese-analysis.js') });
    const metrics = await page.evaluate(code => {
      const rate = 48000, hop = 512, period = rate * 4;
      let live;
      class Input {
        constructor() { this.beats = []; this.epoch = 1; }
        tick() { return live; }
        stop() {}
      }
      const render = new Function('p', 'a', 's', 'AnteseSource', code);
      const p = { width: 640, height: 360 };
      const a = { presentWebGL() {}, directWebGL: true, analysisDt: 1/60, presetParams: {}, seed: 1337 };
      const state = {};
      function draw(model) {
        a.presetParams.model = model;
        render(p, a, state, Input);
        return state.antese;
      }
      function feed(n, signal) {
        const start = live.end ?? -2048;
        const samples = Float32Array.from({ length: n }, (_, i) => signal(start + i));
        live.push({ samples, sampleRate: rate, start, source: 'known' });
      }
      live = new AnteseAnalysis();
      feed(4096, i => .2 * Math.sin(2 * Math.PI * 750 * i / rate));
      const v = draw(15), group = v.actions.find(z => z.id === 'fft-group3');
      const metrics = { peakBin: group.inspect().bin };
      group.fn();
      metrics.selected = v.bandHz;
      v.actions.find(z => z.id === 'hold').fn();
      const frozen = v.held.components.slice();
      feed(4096, i => .3 * Math.cos(2 * Math.PI * 3000 * i / rate));
      draw(15);
      metrics.stable = frozen.every((x,i) => x === v.held.components[i]);
      v.actions.find(z => z.id === 'hold').fn();
      draw(15);
      metrics.newPeak = v.actions.find(z => z.id === 'fft-group4').inspect().bin;
      // A high-frequency pixel spans many bins. A click on the painted
      // maximum must address that bin instead of the middle of the pixel.
      feed(4096, i => .4 * Math.sin(2*Math.PI*1479*i/4096));
      draw(15);
      const overview = v.actions.find(z => z.id === 'fft');
      const columns = Math.round(overview.w * p.height / 900);
      const column = Math.floor(columns * Math.log(1479*rate/4096/20)/Math.log(1000));
      metrics.zoomBin = overview.inspect(overview.x + overview.w*(column+.5)/columns).bin;
      live = new AnteseAnalysis();
      feed(2 * period + 4096, i => {
        const t = ((i % period) + period) % period / rate;
        return t < 2 ? .1 * Math.sin((t < 1 ? 750 : 3000) * 2 * Math.PI * t) : 0;
      });
      const { levels, start, vectors, n } = draw(8).rec;
      const similarity = (i, j) => levels[(i-start)*n+j-start] / 255;
      metrics.matrix = [similarity(5,5), similarity(5,45), similarity(5,15), vectors.has(30)];
      // Compare the middle of each swatch through the actual GL optics at both extremes.
      const { lens, sheet, ramp } = state.antese;
      const g = sheet.getContext('2d'); g.resetTransform();
      for (let i = 0; i < 16; i++) {
        g.fillStyle = ramp[i*17]; g.fillRect(40*i, 0, 40, sheet.height);
      }
      const copy = document.createElement('canvas'); copy.width = 640; copy.height = 360;
      const ctx = copy.getContext('2d');
      metrics.ordered = [0, 1.5].map(halo => {
        ctx.drawImage(lens.draw(sheet, halo, 1), 0, 0);
        const pixels = ctx.getImageData(0, 180, 640, 1).data;
        const luma = Array.from({ length: 16 }, (_, i) => {
          const [r,g,b] = pixels.subarray((40*i+20)*4, (40*i+20)*4+3);
          return .2126*r + .7152*g + .0722*b;
        });
        return luma.every((v, i) => !i || v > luma[i-1]);
      });
      // Identical zero and low-occupancy cells must survive both immediate
      // neighbours and the broad bloom. Exercise turning mipmaps on and off.
      metrics.protected = [1.5, 0, 1].every(halo => {
        g.fillStyle = '#040a0c'; g.fillRect(0, 0, 320, 360);
        g.fillStyle = ramp[255]; g.fillRect(320, 0, 320, 360);
        for (const k of [0, 3, 31, 127]) {
          g.fillStyle = ramp[k]; g.fillRect(0, 20 + 2*k, 640, 3);
        }
        ctx.drawImage(lens.draw(sheet, halo, 1), 0, 0);
        return [0, 3, 31, 127].every(k => [160, 480].every(x => {
          const rgb = ctx.getImageData(x, 21 + 2*k, 1, 1).data;
          return ramp[k].match(/\d+/g).every((v, j) => rgb[j] === +v);
        }));
      });
      state.dispose();
      return metrics;
    }, fs.readFileSync(path.join(root, 'presets/antese.js'), 'utf8'));
    assert.equal(metrics.peakBin, 64);
    assert.equal(metrics.selected, 750);
    assert.equal(metrics.newPeak, 256);
    assert.equal(metrics.zoomBin, 1479);
    assert.ok(metrics.stable);
    assert.deepEqual(metrics.matrix, [1, 1, 0, false]);
    assert.deepEqual(metrics.ordered, [true, true]);
    assert.ok(metrics.protected);
    console.log('Antese visual checks', metrics);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
