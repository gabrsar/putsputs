// Verify echo and tone effects on actual Web Audio nodes with synthetic input.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('../lab-src/node_modules/playwright');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addScriptTag({ path: path.resolve(__dirname, '..', 'reprise-audio.js') });
    const metrics = await page.evaluate(async () => {
      const { create, fresh } = window.RepriseAudio;
      const rate = 48000;
      const toFrame = seconds => Math.round(seconds * rate);
      const allEffects = { echo: true, lowpass: true };
      const apply = settings => rack => rack.apply({ ...fresh(), ...settings });

      async function render(settings, samplesAt, schedule = []) {
        const context = new OfflineAudioContext(2, toFrame(1.1), rate);
        const rack = create(context);
        const source = context.createBufferSource();
        source.buffer = context.createBuffer(2, context.length, rate);
        for (let channel = 0; channel < 2; channel++) {
          const samples = source.buffer.getChannelData(channel);
          for (let i = 0; i < samples.length; i++) samples[i] = samplesAt(i, channel);
        }
        source.connect(rack.input);
        rack.output.connect(context.destination);
        const applied = apply(settings)(rack);
        const suspensions = schedule.map(([time]) => context.suspend(time));
        source.start();
        const rendering = context.startRendering();
        for (const [i, suspension] of suspensions.entries()) {
          await suspension;
          schedule[i][1](rack);
          await context.resume();
        }
        const output = await rendering;
        const input = [0, 1].map(channel => source.buffer.getChannelData(channel));
        rack.dispose();
        return { input, output: [0, 1].map(channel => output.getChannelData(channel)), applied };
      }

      function peak(samples, start, end) {
        let result = 0;
        for (let i = toFrame(start); i < toFrame(end); i++) result = Math.max(result, Math.abs(samples[i]));
        return result;
      }
      function difference(a, b, start, end) {
        let result = 0;
        for (let i = toFrame(start); i < toFrame(end); i++) result = Math.max(result, Math.abs(a[i] - b[i]));
        return result;
      }
      function amplitude(samples, hz) {
        const start = toFrame(.1), end = toFrame(.3);
        let real = 0, imaginary = 0;
        for (let i = start; i < end; i++) {
          const phase = 2 * Math.PI * hz * i / rate;
          real += samples[i] * Math.cos(phase);
          imaginary += samples[i] * Math.sin(phase);
        }
        return 2 * Math.hypot(real, imaginary) / (end - start);
      }
      const frequencies = [250, 1800, 7000];
      const toneFrequencies = [100, 350, 650, 1000, 3400, 7000];
      const toneSignal = i => toneFrequencies.reduce((sum, hz) => sum + .1 * Math.sin(2 * Math.PI * hz * i / rate), 0);
      const toneDb = output => toneFrequencies.map(hz => 20 * Math.log10(amplitude(output[0], hz) / .1));
      const allToneEffects = { ...allEffects, muffle: true, phone: true };
      const impulse = (i, channel) => i === toFrame(.1) && channel === 0 ? .5 : 0;
      const tones = i => frequencies.reduce((sum, hz) => sum + .15 * Math.sin(2 * Math.PI * hz * i / rate), 0);
      const compareOriginal = rack => rack.monitor(null, true);
      let meter = [];
      const [echo, filtered, muffled, phone, combined, bypass, monitored, disposed, rapid, limited] = await Promise.all([
        render({ echo: true }, impulse),
        render({ lowpass: true }, tones, [
          [.09, rack => rack.measure()],
          [.29, rack => { meter = rack.measure().map(bins => bins.reduce((sum, value) => sum + value, 0)); }],
        ]),
        render({ muffle: true }, toneSignal),
        render({ phone: true }, toneSignal),
        render(allToneEffects, impulse),
        render({ ...allToneEffects, bypass: true }, impulse),
        render(allToneEffects, tones, [
          [.12, compareOriginal], [.32, rack => rack.monitor('left')], [.52, rack => rack.monitor(null)],
        ]),
        render(allToneEffects, impulse, [
          [.45, rack => { rack.dispose(); rack.dispose(); apply(allToneEffects)(rack); }],
        ]),
        render(allToneEffects, i => .25 * Math.min(1, i / toFrame(.025)), [
          [.32, apply({ lowpass: true, phone: true })], [.328, apply({ echo: true, muffle: true })],
          [.336, apply(allToneEffects)], [.344, apply({ ...allToneEffects, bypass: true })],
          [.352, apply(allToneEffects)], [.62, apply({})],
        ]),
        render({ echo: true }, () => .9),
      ]);
      // Cross the threshold both ways, including a reversal during the fade.
      const full = { eq: fresh().eq.fill(12) }, allow = { ...full, preventClip: false };
      const switching = await render(full, i => .8 * Math.sin(2 * Math.PI * 1000 * i / rate), [
        [.2, apply(allow)], [.4, apply(full)], [.41, apply(allow)], [.6, apply(full)],
      ]);
      const reference = await render(allToneEffects, tones);
      let jump = 0;
      for (let i = toFrame(.315); i < toFrame(.66); i++) {
        jump = Math.max(jump, Math.abs(rapid.output[0][i] - rapid.output[0][i - 1]));
      }
      const repeatTimes = [.36, .62, .88];
      return {
        defaults: { echo: fresh().echo, lowpass: fresh().lowpass, muffle: fresh().muffle, phone: fresh().phone },
        echo: {
          active: echo.applied.active,
          direct: echo.output[0][toFrame(.1)],
          taps: repeatTimes.map(time => peak(echo.output[0], time - .001, time + .001)),
          tapOnsets: repeatTimes.map(time => {
            const start = toFrame(time - .005), end = toFrame(time + .005);
            return (start + echo.output[0].subarray(start, end).findIndex(value => Math.abs(value) > .01)) / rate;
          }),
          otherChannel: peak(echo.output[1], 0, 1.1),
          tail: peak(echo.output[0], .89, 1.1),
        },
        lowpass: {
          active: filtered.applied.active,
          db: frequencies.map(hz => 20 * Math.log10(amplitude(filtered.output[0], hz) / .15)),
        },
        muffle: { active: muffled.applied.active, db: toneDb(muffled.output) },
        phone: { active: phone.applied.active, db: toneDb(phone.output) },
        combined: {
          first: peak(combined.output[0], .1, .12),
          taps: repeatTimes.map(time => peak(combined.output[0], time - .001, time + .02)),
        },
        meter,
        bypassDifference: difference(bypass.output[0], bypass.input[0], 0, 1.1),
        compareDifference: difference(monitored.output[0], monitored.input[0], .15, .31),
        monitorDifference: difference(monitored.output[0], monitored.input[0], .35, .51),
        monitorRightPeak: peak(monitored.output[1], .35, .51),
        restoredDifference: difference(monitored.output[0], reference.output[0], .55, 1.1),
        disposedPeak: peak(disposed.output[0], .47, 1.1),
        rapidRestoredDifference: difference(rapid.output[0], rapid.input[0], .66, 1.1),
        jump,
        limitedPeak: peak(limited.output[0], .9, 1.1),
        switchingPeak: peak(switching.output[0], .15, 1.1),
        protectedAgain: difference(switching.output[0], switching.output[0].subarray(toFrame(.7)), .1, .16),
      };
    });

    function close(actual, expected, tolerance, label) {
      assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: expected ${expected} ± ${tolerance}, got ${actual}`);
    }
    assert.deepEqual(metrics.defaults, { echo: false, lowpass: false, muffle: false, phone: false });
    assert.equal(metrics.echo.active, true);
    close(metrics.echo.direct, .5, 1e-7, 'echo dry signal');
    for (const [i, level] of [.19, .10, .05].entries()) {
      close(metrics.echo.taps[i], level, 1e-5, `echo tap ${i + 1} peak`);
      close(metrics.echo.tapOnsets[i], [.36, .62, .88][i], 1 / 48000, `echo tap ${i + 1} onset`);
      close(metrics.combined.taps[i], metrics.combined.first * level / .5, 1e-5, `filtered tap ${i + 1}`);
    }
    assert.ok(metrics.combined.first > .005 && metrics.combined.first < .1, 'low-pass transforms the direct impulse');
    assert.equal(metrics.echo.otherChannel, 0);
    close(metrics.echo.tail, 0, 1e-10, 'echo has no audible tail after the third tap');
    assert.equal(metrics.lowpass.active, true);
    close(metrics.lowpass.db[0], 0, .03, '250 Hz passband');
    close(metrics.lowpass.db[1], -3.01, .05, '1.8 kHz cutoff');
    assert.ok(metrics.lowpass.db[2] < -24, `7 kHz attenuation: ${metrics.lowpass.db[2]} dB`);
    assert.equal(metrics.muffle.active, true);
    close(metrics.muffle.db[0], 0, .03, 'Abafado passes 100 Hz');
    close(metrics.muffle.db[2], -3.01, .05, 'Abafado cuts at 650 Hz');
    assert.ok(metrics.muffle.db[4] < -28, `3.4 kHz attenuation with Abafado: ${metrics.muffle.db[4]} dB`);
    assert.equal(metrics.phone.active, true);
    assert.ok(metrics.phone.db[0] < -20, `100 Hz attenuation with Telefone: ${metrics.phone.db[0]} dB`);
    close(metrics.phone.db[1], -3.01, .05, 'Telefone cuts at 350 Hz');
    close(metrics.phone.db[3], -.1, .05, 'Telefone passes 1 kHz');
    close(metrics.phone.db[4], -3.01, .05, 'Telefone cuts at 3.4 kHz');
    assert.ok(metrics.phone.db[5] < -12, `7 kHz attenuation with Telefone: ${metrics.phone.db[5]} dB`);
    close(metrics.meter[0], 3 * .15 ** 2 / 2, .00001, 'input meter');
    assert.ok(metrics.meter[1] > .015 && metrics.meter[1] < .018, `filtered output meter: ${metrics.meter[1]}`);
    assert.equal(metrics.bypassDifference, 0);
    assert.equal(metrics.compareDifference, 0);
    assert.equal(metrics.monitorDifference, 0);
    assert.equal(metrics.monitorRightPeak, 0);
    close(metrics.restoredDifference, 0, 1e-7, 'leaving stereo monitor restores the effects');
    assert.equal(metrics.disposedPeak, 0);
    assert.equal(metrics.rapidRestoredDifference, 0);
    assert.ok(metrics.jump < .001, `largest jump while switching effects: ${metrics.jump}`);
    assert.ok(metrics.limitedPeak > .94 && metrics.limitedPeak < 1, `guarded echo peak: ${metrics.limitedPeak}`);
    close(metrics.switchingPeak, 1, 1e-6, 'crossfading protection never adds the two peak levels');
    close(metrics.protectedAgain, 0, 1e-5, 're-enabling protection restores the compensated signal');
    assert.deepEqual(errors, []);
    console.log('Reprise echo and tone effects checks passed for timing, frequency response, routing, transitions and disposal.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
