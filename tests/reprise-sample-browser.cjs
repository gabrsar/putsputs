// ./dev.sh && node tests/reprise-sample-browser.cjs
const assert = require('node:assert/strict');
const { chromium } = require('../lab-src/node_modules/playwright');

const base = 'http://localhost:7777/';

function close(actual, expected, tolerance, label) {
  assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance,
    `${label}: expected ${expected} ± ${tolerance}, got ${actual}`);
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
  try {
    const page = await browser.newPage({ serviceWorkers: 'block' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const blank = new URL('__reprise_audio_test__', base).href;
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Reprise audio test</title>' }));
    await page.goto(blank);
    await page.addScriptTag({ url: new URL('reprise-audio.js', base).href });
    const metrics = await page.evaluate(async () => {
      const { create, fresh } = window.RepriseAudio;
      const tau = 2 * Math.PI;
      const level = .5;
      const tone = hz => time => level * Math.sin(tau * hz * time);

      async function render(sampleRate, settings, signals) {
        const context = new OfflineAudioContext(2, Math.round(.5 * sampleRate), sampleRate);
        const start = Math.round(.1 * sampleRate);
        const rack = create(context);
        await rack.prepare();
        rack.apply({ ...fresh(), ...settings });
        const source = context.createBufferSource();
        const input = source.buffer = context.createBuffer(2, context.length - start, sampleRate);
        for (const [channel, signal] of signals.entries()) {
          const samples = input.getChannelData(channel);
          for (let i = 0; i < samples.length; i++) samples[i] = signal(i / sampleRate);
        }
        source.connect(rack.input);
        rack.output.connect(context.destination);
        source.start(start / sampleRate);
        const output = await context.startRendering();
        rack.dispose();
        return { output, input, start };
      }

      function measure(buffer, channel, hz) {
        const samples = buffer.getChannelData(channel);
        const { sampleRate } = buffer;
        const from = Math.round(.2 * sampleRate), to = Math.round(.4 * sampleRate);
        let sine = 0, cosine = 0, power = 0;
        for (let i = from; i < to; i++) {
          const value = samples[i], phase = tau * hz * i / sampleRate;
          sine += value * Math.sin(phase);
          cosine += value * Math.cos(phase);
          power += value * value;
        }
        return { amplitude: 2 * Math.hypot(sine, cosine) / (to - from), rms: Math.sqrt(power / (to - from)) };
      }

      const target24 = [];
      for (const sampleRate of [44100, 48000]) {
        const { output } = await render(sampleRate, { rate: 24000, bits: 16 }, [tone(1000), tone(16000)]);
        target24.push({
          sampleRate,
          low: measure(output, 0, 1000).amplitude,
          high: measure(output, 1, 16000).amplitude,
          alias: measure(output, 1, 8000).amplitude,
          rejectedRms: measure(output, 1, 16000).rms,
        });
      }

      const target8 = await render(48000, { rate: 8000, bits: 0 }, [tone(1000), tone(6000)]);
      const wider = await render(48000, { rate: 24000, bits: 0 }, [tone(1000), tone(6000)]);

      const ramp = time => -0.99 + 1.98 * (time / .4);
      const quantized = await render(48000, { rate: 0, bits: 8 }, [ramp, ramp]);
      const original = quantized.input.getChannelData(0);
      const samples = quantized.output.getChannelData(0).subarray(quantized.start);
      const levels = [...new Set(samples)].sort((a, b) => a - b);
      let maxError = 0, errorPower = 0;
      for (let i = 0; i < samples.length; i++) {
        const error = Math.abs(samples[i] - original[i]);
        maxError = Math.max(maxError, error);
        errorPower += error * error;
      }

      const bypass = await render(48000, {
        rate: 8000, bits: 8, bypass: true, eq: [0, 0, 0, 0, 0, -12, 0, 0, 0, 0], room: 2, pitch: 0,
      }, [tone(6000), ramp]);
      let bypassMismatches = 0;
      for (let channel = 0; channel < 2; channel++) {
        const expected = bypass.input.getChannelData(channel);
        const actual = bypass.output.getChannelData(channel);
        for (let i = 0; i < actual.length; i++) {
          if (actual[i] !== (i < bypass.start ? 0 : expected[i - bypass.start])) bypassMismatches++;
        }
      }

      return {
        target24, bypassMismatches,
        narrow: {
          low: measure(target8.output, 0, 1000).amplitude,
          high: measure(target8.output, 1, 6000).amplitude,
          alias: measure(target8.output, 1, 2000).amplitude,
          rejectedRms: measure(target8.output, 1, 6000).rms,
        },
        wide: { low: measure(wider.output, 0, 1000).amplitude, mid: measure(wider.output, 1, 6000).amplitude },
        quantization: {
          count: levels.length, maxError, rmsError: Math.sqrt(errorPower / samples.length),
          spacing: levels.slice(1).map((value, i) => value - levels[i]),
        },
      };
    });

    for (const result of metrics.target24) {
      const label = `${result.sampleRate} Hz → 24000 Hz`;
      close(result.low, .5, .04, label + ' preserves 1 kHz');
      close(result.high, 0, .005, label + ' rejects the original 16 kHz');
      close(result.alias, 0, .005, label + ' suppresses the 8 kHz alias');
      close(result.rejectedRms, 0, .008, label + ' leaves no meaningful out-of-band energy');
    }
    close(metrics.narrow.low, .5, .05, '8 kHz mode preserves 1 kHz');
    close(metrics.wide.low, .5, .04, '24 kHz mode preserves 1 kHz');
    close(metrics.wide.mid, .5, .07, '24 kHz mode passes 6 kHz');
    close(metrics.narrow.high, 0, .005, '8 kHz mode rejects 6 kHz');
    close(metrics.narrow.alias, 0, .005, '8 kHz mode suppresses the 2 kHz alias');
    close(metrics.narrow.rejectedRms, 0, .008, '8 kHz mode leaves no meaningful out-of-band energy');

    const { count, spacing, maxError, rmsError } = metrics.quantization;
    assert.ok(count >= 250 && count <= 256, `8-bit ramp used ${count} levels`);
    spacing.forEach(step => close(step, 1 / 128, 0.0001, '8-bit level spacing'));
    assert.ok(maxError < 1 / 128, `quantized sample exceeded one step of error: ${maxError}`);
    assert.ok(rmsError > .001 && rmsError < .004, `8-bit quantization error RMS was ${rmsError}`);
    assert.equal(metrics.bypassMismatches, 0, 'bypass changes no samples in either channel');
    assert.deepEqual(errors, []);
    console.log('Reprise sampling checks passed for 44.1/48 kHz input, anti-aliasing, 8-bit quantization and bit-exact bypass.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
