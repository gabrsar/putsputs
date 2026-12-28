// Measure high-band audition, channel comparison and room headroom with Chrome's audio graph.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('../lab-src/node_modules/playwright');

function close(actual, expected, tolerance, label) {
  assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance,
    `${label}: expected ${expected} ± ${tolerance}, got ${actual}`);
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addScriptTag({ path: path.resolve(__dirname, '..', 'reprise-audio.js') });
    const metrics = await page.evaluate(async () => {
      const { create, fresh } = window.RepriseAudio;
      const band = { lo: 15024, hi: 16384 };

      async function render({ rate = 48000, hz = 1000, peak = .25, settings = {}, compare = false } = {}) {
        const context = new OfflineAudioContext(2, Math.round(rate * 1.2), rate);
        const rack = create(context);
        const source = context.createBufferSource();
        source.buffer = context.createBuffer(2, Math.round(rate * .8), rate);
        const left = source.buffer.getChannelData(0);
        for (let i = 0; i < left.length; i++) left[i] = peak * Math.sin(2 * Math.PI * hz * i / rate);
        source.buffer.copyToChannel(left, 1);
        source.connect(rack.input);
        rack.output.connect(context.destination);
        const applied = rack.apply({ ...fresh(), ...settings });
        source.start(.06);
        const schedule = [[.18, null, true], [.35, 'mono', true], [.52, null, false]];
        const suspensions = compare ? schedule.map(([time]) => context.suspend(time)) : [];
        const rendering = context.startRendering();
        const preservesSettings = [];
        for (const [i, suspension] of suspensions.entries()) {
          await suspension;
          const [, mode, comparison] = schedule[i];
          rack.monitor(mode, comparison);
          preservesSettings.push(rack.settings === applied);
          await context.resume();
        }
        const output = await rendering;
        rack.dispose();
        return { output, preservesSettings };
      }

      function level(output, from, to) {
        const start = Math.round(from * output.sampleRate), end = Math.round(to * output.sampleRate);
        return [0, 1].map(channel => {
          const samples = output.getChannelData(channel);
          let sum = 0;
          for (let i = start; i < end; i++) sum += samples[i] ** 2;
          return 10 * Math.log10(sum / (end - start));
        });
      }

      function difference(output, reference, from, to) {
        const start = Math.round(from * output.sampleRate), end = Math.round(to * output.sampleRate);
        let max = 0;
        for (let channel = 0; channel < 2; channel++) {
          const actual = output.getChannelData(channel), expected = reference.getChannelData(channel);
          for (let i = start; i < end; i++) max = Math.max(max, Math.abs(actual[i] - expected[i]));
        }
        return max;
      }

      const settings = { eq: [0, 0, 0, 0, 0, -12, 0, 0, 0, 0] };
      const dry = (await render()).output;
      const eq = (await render({ settings })).output;
      const comparison = await render({ settings, compare: true });
      const rates = [];
      for (const rate of [44100, 48000]) {
        const response = [];
        for (const hz of [12000, band.lo, Math.sqrt(band.lo * band.hi), band.hi, 18700]) {
          const solo = (await render({ rate, hz, settings: { band } })).output;
          const bypass = (await render({ rate, hz, settings: { band, bypass: true } })).output;
          const reference = level(bypass, .32, .72);
          response.push(level(solo, .32, .72).map((db, channel) => db - reference[channel]));
        }
        rates.push({ rate, response });
      }

      const rooms = [];
      for (const room of [2, 3]) {
        const output = (await render({ peak: .95, settings: { room } })).output;
        const peaks = [0, 1].map(channel => {
          const samples = output.getChannelData(channel);
          return samples.reduce((max, sample) => Math.max(max, Math.abs(sample)), 0);
        });
        rooms.push({ peaks, tail: level(output, .93, 1.16) });
      }

      return {
        stereo: difference(comparison.output, dry, .23, .32),
        mono: difference(comparison.output, dry, .4, .49),
        restored: difference(comparison.output, eq, .59, .79),
        originalVsEq: level(dry, .23, .32)[0] - level(eq, .23, .32)[0],
        preservesSettings: comparison.preservesSettings,
        rates,
        rooms,
      };
    });

    close(metrics.originalVsEq, 12, .08, 'active EQ cut');
    close(metrics.stereo, 0, 1e-7, 'original stereo during comparison');
    close(metrics.mono, 0, 1e-7, 'the same original level and samples in mono with identical channels');
    close(metrics.restored, 0, 1e-7, 'the unmodified EQ returns after comparison');
    assert.deepEqual(metrics.preservesSettings, [true, true, true]);

    for (const { rate, response } of metrics.rates) {
      const [below, lowerEdge, center, upperEdge, above] = response;
      for (const channel of [0, 1]) {
        close(lowerEdge[channel], -3.01, .1, `${rate} Hz sample rate, lower edge, channel ${channel}`);
        close(upperEdge[channel], -3.01, .1, `${rate} Hz sample rate, upper edge, channel ${channel}`);
        close(center[channel], 0, .1, `${rate} Hz sample rate, band center, channel ${channel}`);
        assert.ok(below[channel] < -15 && above[channel] < -15,
          `${rate} Hz sample rate, channel ${channel}: rejection ${below[channel]}, ${above[channel]} dB`);
      }
    }

    for (const [i, name] of ['Arena', 'Estádio'].entries()) {
      const { peaks, tail } = metrics.rooms[i];
      assert.ok(peaks.every(peak => peak > .5 && peak <= .996), `${name}: output peaks ${peaks}`);
      assert.ok(tail.every(db => Number.isFinite(db) && db > -70), `${name}: late output level ${tail} dBFS`);
    }
    assert.deepEqual(errors, []);
    console.log('Reprise audio checks passed for the original comparison, high-band edges and room output protection.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
