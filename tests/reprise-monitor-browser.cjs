// Verify stereo monitoring against exact sample matrices in Chrome.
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
      const sampleRate = 48000;
      const tau = 2 * Math.PI;
      const tones = [
        time => .31 * Math.cos(tau * 1000 * time) + .08 * Math.cos(tau * 440 * time),
        time => -.17 * Math.cos(tau * 1000 * time) + .11 * Math.sin(tau * 660 * time),
      ];
      const effects = { eq: [0, 0, 0, 0, 0, -12, 0, 0, 0, 0], room: 2, pitch: 0 };
      const show = mode => rack => rack.monitor(mode);

      async function render(settings, schedule = [], signals = tones) {
        const context = new OfflineAudioContext(2, sampleRate * .8, sampleRate);
        const rack = create(context);
        const source = context.createBufferSource();
        const input = source.buffer = context.createBuffer(signals.length, context.length, sampleRate);
        for (const [channel, signal] of signals.entries()) {
          const samples = input.getChannelData(channel);
          for (let i = 0; i < samples.length; i++) samples[i] = signal(i / sampleRate);
        }
        source.connect(rack.input);
        rack.output.connect(context.destination);
        source.start();
        const applied = rack.apply({ ...fresh(), ...settings });
        const states = [];
        const suspensions = schedule.map(([time]) => context.suspend(time));
        const rendering = context.startRendering();
        for (const [i, suspension] of suspensions.entries()) {
          await suspension;
          schedule[i][1](rack);
          states.push({ mode: rack.monitorMode, settingsUnchanged: rack.settings === applied });
          await context.resume();
        }
        const output = await rendering;
        rack.dispose();
        return { input, output, states };
      }

      function difference(output, from, to, expected) {
        const left = output.getChannelData(0), right = output.getChannelData(1);
        let max = 0, unequal = 0;
        for (let i = Math.round(from * sampleRate); i < Math.round(to * sampleRate); i++) {
          const [expectedLeft, expectedRight] = expected(i);
          max = Math.max(max, Math.abs(left[i] - expectedLeft), Math.abs(right[i] - expectedRight));
          if (left[i] !== expectedLeft || right[i] !== expectedRight) unequal++;
        }
        return { max, unequal };
      }

      const reference = await render(effects);
      const audition = await render(effects, [
        [.12, show('left')], [.23, show('right')], [.34, show('side')], [.45, show('mono')], [.56, show(null)],
      ]);
      const inputLeft = audition.input.getChannelData(0), inputRight = audition.input.getChannelData(1);
      const processedLeft = reference.output.getChannelData(0), processedRight = reference.output.getChannelData(1);
      const matrices = [
        difference(audition.output, .17, .21, i => [inputLeft[i], 0]),
        difference(audition.output, .28, .32, i => [0, inputRight[i]]),
        difference(audition.output, .39, .43, i => {
          const side = Math.fround((inputLeft[i] - inputRight[i]) / 2);
          return [side, side];
        }),
        difference(audition.output, .50, .54, i => {
          const mono = Math.fround((inputLeft[i] + inputRight[i]) / 2);
          return [mono, mono];
        }),
      ];
      const restored = difference(audition.output, .62, .75, i => [processedLeft[i], processedRight[i]]);
      const originalDiffersFromEffects = difference(reference.output, .62, .75, i => [inputLeft[i], inputRight[i]]);

      const bypass = await render({ ...effects, bypass: true }, [[.12, show('side')], [.26, show(null)]]);
      const dryLeft = bypass.input.getChannelData(0), dryRight = bypass.input.getChannelData(1);
      const strictBefore = difference(bypass.output, 0, .11, i => [dryLeft[i], dryRight[i]]);
      const strictAfter = difference(bypass.output, .31, .79, i => [dryLeft[i], dryRight[i]]);

      const rapidSchedule = [
        [.12, show('left')], [.128, show('right')], [.136, show('side')],
        [.144, rack => { rack.monitor('left'); rack.monitor('mono'); }],
        [.18, show(null)],
      ];
      const constantStereo = [() => .32, () => -.12];
      const rapid = await render({}, rapidSchedule, constantStereo);
      const hover = mode => rack => rack.monitor(mode, false, .165);
      const faded = await render({}, [[.1, hover('left')], [.3, hover('right')], [.5, hover(null)]], constantStereo);
      const interrupted = await render({}, [
        [.10, hover('left')], [.16, hover('right')], [.20, hover('left')], [.25, hover(null)],
      ], constantStereo);
      const fadeAt = t => [0, 1].map(ch => faded.output.getChannelData(ch)[Math.round(sampleRate*t)]);
      const fadeSamples = [.18, .28, .38, .48, .58, .69].map(fadeAt);
      const fadeRestored = difference(interrupted.output, .45, .78, () => [Math.fround(.32), Math.fround(-.12)]);
      const hold = AudioParam.prototype.cancelAndHoldAtTime;
      let fallback;
      try {
        AudioParam.prototype.cancelAndHoldAtTime = undefined;
        fallback = await render({}, rapidSchedule, constantStereo);
      } finally {
        AudioParam.prototype.cancelAndHoldAtTime = hold;
      }

      function largestJump(output) {
        let max = 0, time = 0;
        for (let channel = 0; channel < 2; channel++) {
          const samples = output.getChannelData(channel);
          for (let i = 1; i < samples.length; i++) {
            const jump = Math.abs(samples[i] - samples[i - 1]);
            if (jump > max) {
              max = jump;
              time = i / sampleRate;
            }
          }
        }
        return { max, time };
      }
      const rapidMono = difference(rapid.output, .174, .178, () => [Math.fround(.1), Math.fround(.1)]);
      const rapidRestored = difference(rapid.output, .22, .3, () => [Math.fround(.32), Math.fround(-.12)]);

      const monoInput = await render({}, [[.12, show('side')]], [tones[0]]);
      const monoCancels = difference(monoInput.output, .17, .3, () => [0, 0]);

      const frequencies = [100, 800, 6000];
      const mix = time => frequencies.reduce((sum, hz) => sum + .25 * Math.sin(tau * hz * time), 0);
      const bandTones = [mix, mix];
      const bandSchedule = [
        [.12, show('bass')], [.28, show('mid')], [.44, show('treble')], [.60, show(null)],
      ];
      const bandSettings = { ...effects, room: 0 };
      const bandReference = await render(bandSettings, [], bandTones);
      const bandMonitor = await render(bandSettings, bandSchedule, bandTones);
      function toneAmplitude(output, channel, from, to, frequency) {
        const samples = output.getChannelData(channel);
        let sine = 0, cosine = 0, count = 0;
        for (let i = Math.round(from * sampleRate); i < Math.round(to * sampleRate); i++) {
          const phase = tau * frequency * i / sampleRate;
          sine += samples[i] * Math.sin(phase);
          cosine += samples[i] * Math.cos(phase);
          count++;
        }
        return 2 * Math.hypot(sine, cosine) / count;
      }
      // Exercise the two endpoints and a rapid reversal on the same
      // oscillator. No playback samples should leak into the held tones.
      const sweep = await render({}, [
        [.10, rack => rack.sweep(240, .01)],
        [.25, rack => rack.sweep(360, .07)],
        [.26, rack => rack.sweep(260, .02)],
        [.27, rack => rack.sweep(440, .12)],
        [.44, rack => rack.sweep()],
      ], constantStereo);
      const sweepLevels = [0, 1].map(ch => [
        toneAmplitude(sweep.output, ch, .14, .24, 240),
        toneAmplitude(sweep.output, ch, .32, .42, 440),
      ]);
      const sweepRestored = difference(sweep.output, .49, .7, () => [Math.fround(.32), Math.fround(-.12)]);
      const bandLevels = [
        ['bass', .16, .24], ['mid', .32, .40], ['treble', .48, .56],
      ].flatMap(([mode, from, to]) => frequencies.flatMap(frequency => [0, 1].map(channel => {
        const amplitude = toneAmplitude(bandMonitor.output, channel, from, to, frequency);
        return { frequency, mode, attenuationDb: 20 * Math.log10(Math.max(amplitude, 1e-12) / .25) };
      })));
      const bandRestored = difference(bandMonitor.output, .64, .75, i => [
        bandReference.output.getChannelData(0)[i], bandReference.output.getChannelData(1)[i],
      ]);

      const disposed = await render(effects, [
        [.12, show('left')],
        [.26, rack => { rack.dispose(); rack.monitor('right'); rack.monitor(null); }],
      ]);
      const disposedSilence = difference(disposed.output, .28, .79, () => [0, 0]);
      return {
        fadeSamples, fadeRestored, fadeJump: largestJump(interrupted.output),
        sweepLevels, sweepRestored, sweepJump: largestJump(sweep.output),
        states: audition.states, matrices, restored, originalDiffersFromEffects, strictBefore, strictAfter,
        rapidJump: largestJump(rapid.output), fallbackJump: largestJump(fallback.output),
        rapidMono, rapidRestored, monoCancels, bandStates: bandMonitor.states, bandLevels, bandRestored, disposedMode: disposed.states.at(-1).mode, disposedSilence,
      };
    });

    const expected = [[.32,-.06],[.32,0],[.16,-.06],[0,-.12],[.16,-.12],[.32,-.12]];
    metrics.fadeSamples.forEach((channels, i) => channels.forEach((value, ch) => {
      assert.ok(Math.abs(value-expected[i][ch]) < .009, JSON.stringify(metrics.fadeSamples));
    }));
    assert.ok(metrics.fadeJump.max < .001, 'crossing speakers during a fade is continuous');
    assert.equal(metrics.fadeRestored.unequal, 0, 'interrupted fades restore the unmodified stereo signal');
    for (const [low, high] of metrics.sweepLevels) {
      assert.ok(Math.abs(low - .01) < .0001 && Math.abs(high - .12) < .0001, JSON.stringify({low, high}));
    }
    assert.ok(metrics.sweepJump.max < .008, JSON.stringify(metrics.sweepJump));
    assert.equal(metrics.sweepRestored.unequal, 0, 'sweep restores the direct path');
    assert.deepEqual(metrics.states.map(state => state.mode), ['left', 'right', 'side', 'mono', null]);
    assert.ok(metrics.states.every(state => state.settingsUnchanged), 'monitoring leaves the applied settings untouched');
    for (const [i, mode] of ['left', 'right', 'side', 'mono'].entries()) {
      assert.ok(metrics.matrices[i].max < 1e-7, `${mode} matrix error: ${metrics.matrices[i].max}`);
    }
    assert.ok(metrics.originalDiffersFromEffects.max > .2, 'the original and processed reference differ');
    assert.ok(metrics.restored.max < 1e-7, `restored effect path error: ${metrics.restored.max}`);
    assert.equal(metrics.strictBefore.unequal, 0, 'bypass is exact before monitoring');
    assert.equal(metrics.strictAfter.unequal, 0, 'bypass is exact after monitoring');
    for (const jump of [metrics.rapidJump, metrics.fallbackJump]) {
      assert.ok(jump.max < .001, `rapid changes produced a jump of ${jump.max} at ${jump.time}s`);
    }
    assert.ok(metrics.rapidMono.max < 1e-7, 'rapid changes settle on the last requested mode');
    assert.equal(metrics.rapidRestored.unequal, 0, 'rapid monitoring restores the direct path');
    assert.equal(metrics.monoCancels.unequal, 0, 'a mono input has no side component');
    assert.deepEqual(metrics.bandStates.map(state => state.mode), ['bass', 'mid', 'treble', null]);
    assert.ok(metrics.bandStates.every(state => state.settingsUnchanged), 'band monitoring leaves settings untouched');
    for (const level of metrics.bandLevels) {
      const inBand = level.mode === 'bass' ? level.frequency === 100 : level.mode === 'mid' ? level.frequency === 800 : level.frequency === 6000;
      assert.ok(inBand ? level.attenuationDb > -1 : level.attenuationDb < -24, `${level.mode} ${level.frequency} Hz attenuation: ${level.attenuationDb} dB`);
    }
    assert.ok(metrics.bandRestored.max < 1e-7, `band monitor restoration error: ${metrics.bandRestored.max}`);
    assert.equal(metrics.disposedMode, null);
    assert.equal(metrics.disposedSilence.unequal, 0, 'monitoring cannot reconnect a disposed rack');
    assert.deepEqual(errors, []);
    console.log('Reprise monitor checks passed for three speaker bands, four matrices, smooth switching, bypass, restoration and disposal.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
