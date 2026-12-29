// Measure the playback insert from an offline Chrome audio graph.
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
      const rate = 48000;
      const start = rate / 10;
      const tau = 2 * Math.PI;
      const { create, fresh, centers } = window.RepriseAudio;
      const sine = (hz, sample) => Math.sin(tau * hz * sample / rate);

      async function render(settings, channels, { end = 0.55, impulse = false, dispose = false } = {}) {
        const context = new OfflineAudioContext(2, Math.round(end * rate), rate);
        const insert = create(context);
        const source = context.createBufferSource();
        source.buffer = context.createBuffer(2, impulse ? 1 : context.length - start, rate);
        for (const [channel, signal] of channels.entries()) {
          const samples = source.buffer.getChannelData(channel);
          for (let i = 0; i < samples.length; i++) samples[i] = signal(i);
        }
        source.connect(insert.input);
        insert.output.connect(context.destination);
        source.start(start / rate);
        const applied = insert.apply({ ...fresh(), ...settings });
        if (dispose) {
          // Create and retire both processing branches and attach metering
          // before disposal. Repeated disposal and apply must be harmless.
          insert.apply({ ...fresh(), pitch: 7, room: 2 });
          insert.measure();
          insert.dispose();
          insert.dispose();
          insert.apply({ ...fresh(), pitch: 0, room: 3 });
        }
        const result = await context.startRendering();
        insert.dispose();
        return { result, trimDb: applied.trimDb };
      }

      function amplitude(buffer, channel, hz) {
        const samples = buffer.getChannelData(channel);
        const from = Math.round(.25 * rate), to = Math.round(.45 * rate);
        let real = 0, imaginary = 0;
        for (let i = from; i < to; i++) {
          const phase = tau * hz * i / rate;
          real += samples[i] * Math.cos(phase);
          imaginary += samples[i] * Math.sin(phase);
        }
        return 2 * Math.hypot(real, imaginary) / (to - from);
      }

      function dbRatio(value, reference) {
        return 20 * Math.log10(value / reference);
      }

      function highestDifference(a, b) {
        let max = 0;
        for (let channel = 0; channel < 2; channel++) {
          const first = a.getChannelData(channel);
          const second = b?.getChannelData(channel);
          for (let i = 0; i < first.length; i++) {
            max = Math.max(max, Math.abs(first[i] - (second?.[i] ?? 0)));
          }
        }
        return max;
      }

      async function waveMetrics() {
        const context = new OfflineAudioContext(2, Math.round(rate * .55), rate);
        const rack = create(context);
        const source = context.createBufferSource();
        const signal = source.buffer = context.createBuffer(2, context.length, rate);
        for (let i = 0; i < context.length; i++) {
          const value = .12 * (sine(125, i) + sine(3000, i));
          signal.getChannelData(0)[i] = i < .4 * rate ? value : 0;
          signal.getChannelData(1)[i] = i < .28 * rate ? -value : 0;
        }
        source.connect(rack.input);
        rack.output.connect(context.destination);
        source.start();
        const neutral = rack.readWave() === null;
        rack.monitor('bass');
        const firstWarmup = rack.readWave() === null;
        const speakerReady = context.suspend(.24);
        const bandReady = context.suspend(.36);
        const silentReady = context.suspend(.50);
        const rendered = context.startRendering();
        const capture = wave => {
          const { source, filtered, ...rest } = wave;
          return { ...rest, source: source.map(ch => ch.slice()), filtered: filtered.map(ch => ch.slice()) };
        };

        await speakerReady;
        const speaker = rack.readWave();
        const speakerWave = capture(speaker);
        const sourceArrays = [...speaker.source], filteredArrays = [...speaker.filtered];
        const range = { lo: 2500, hi: 3500 };
        rack.apply({ ...fresh(), band: range });
        rack.monitor(null);
        const switchedWarmup = rack.readWave() === null;
        await context.resume();

        await bandReady;
        const band = rack.readWave();
        const bandWave = capture(band);
        const reused = speaker === band && sourceArrays.every((ch, i) => ch === band.source[i])
          && filteredArrays.every((ch, i) => ch === band.filtered[i]);
        await context.resume();

        await silentReady;
        const silent = rack.readWave();
        const quiet = Math.max(...[...silent.source, ...silent.filtered].map(ch => Math.max(...ch.map(Math.abs))));
        rack.monitor(null, true);
        const bypass = rack.readWave() === null;
        await context.resume();

        const output = await rendered;
        rack.dispose();
        function compare(wave) {
          const { source, filtered, endSample, mode, band } = wave;
          const size = source[0].length;
          let inputDiff = 0, outputDiff = 0;
          for (let ch = 0; ch < 2; ch++) {
            const before = signal.getChannelData(ch), after = output.getChannelData(ch);
            for (let i = 0; i < size; i++) {
              const j = endSample - size + i;
              inputDiff = Math.max(inputDiff, Math.abs(source[ch][i] - before[j]));
              outputDiff = Math.max(outputDiff, Math.abs(filtered[ch][i] - after[j]));
            }
          }
          const peak = (samples, hz) => {
            let real = 0, imaginary = 0;
            for (let i = 0; i < samples.length; i++) {
              // Window the finite excerpt before comparing the two tones.
              const weight = .5 - .5 * Math.cos(tau * i / (samples.length - 1));
              const phase = tau * hz * i / rate;
              real += samples[i] * weight * Math.cos(phase);
              imaginary += samples[i] * weight * Math.sin(phase);
            }
            return 4 * Math.hypot(real, imaginary) / samples.length;
          };
          return {
            mode, band, inputDiff, outputDiff,
            sizes: [...source, ...filtered].map(samples => samples.length),
            low: peak(filtered[0], 125),
            high: peak(filtered[0], 3000),
            side: Math.max(...filtered[1].map(Math.abs)),
            polarityError: Math.max(...filtered[0].map((v, i) => Math.abs(v + filtered[1][i]))),
          };
        }
        return { neutral, firstWarmup, switchedWarmup, reused, quiet, bypass, disposed: rack.readWave() === null,
          speaker: compare(speakerWave), band: compare(bandWave) };
      }

      const mono = new OfflineAudioContext(2, rate / 2, rate);
      const probe = create(mono), tone = mono.createOscillator();
      tone.frequency.value = 1500;
      tone.connect(probe.input);
      probe.output.connect(mono.destination);
      probe.apply({ ...fresh(), room: 3, bypass: true });
      probe.measure();
      tone.start();
      const paused = mono.suspend(.25);
      const done = mono.startRendering();
      await paused;
      const powers = probe.measure().map(bins => bins.reduce((s, p) => s + p, 0));
      await mono.resume();
      await done;
      probe.dispose();

      const dcContext = new OfflineAudioContext(2, rate / 2, rate);
      const dcProbe = create(dcContext), constant = dcContext.createConstantSource();
      constant.offset.value = .5;
      constant.connect(dcProbe.input);
      dcProbe.output.connect(dcContext.destination);
      dcProbe.measure(true);
      constant.start();
      const dcReady = dcContext.suspend(.25);
      const dcDone = dcContext.startRendering();
      await dcReady;
      const sumPower = bands => bands.reduce((sum, power) => sum + power, 0);
      const dc = dcProbe.measure(true).map(sumPower);
      const dcOctaves = dcProbe.measure().map(sumPower);
      await dcContext.resume();
      await dcDone;
      dcProbe.dispose();

      const eqTones = [i => .2 * sine(1000, i), i => .2 * sine(80, i)];
      const pitchTones = [i => .2 * sine(440, i), i => .2 * sine(520, i)];
      const impulseChannels = [() => 1, () => 1];
      const [
        flat, cut, boost, dryPitch, isolatedPitch, dryImpulse, arena, stadium, bypass, disposed,
      ] = await Promise.all([
        render({}, eqTones),
        render({ eq: [0, 0, 0, 0, 0, -12, 0, 0, 0, 0] }, eqTones),
        render({ eq: [0, 0, 0, 0, 0, 12, 0, 0, 0, 0] }, eqTones),
        render({}, pitchTones),
        render({ pitch: 0 }, pitchTones),
        render({}, impulseChannels, { impulse: true, end: 1.3 }),
        render({ room: 2 }, impulseChannels, { impulse: true, end: 1.3 }),
        render({ room: 3 }, impulseChannels, { impulse: true, end: 1.3 }),
        render({ eq: [0, 0, 0, 0, 0, -12, 0, 0, 0, 0], room: 3, pitch: 7, bypass: true }, pitchTones),
        render({ pitch: 0, room: 3 }, pitchTones, { dispose: true }),
      ]);

      const loud = [i => .8 * sine(1000, i), i => -.8 * sine(1000, i)];
      const boosted = { eq: centers.map(hz => hz === 1000 ? 12 : 0) };
      const allow = { ...boosted, preventClip: false };
      const [free, guarded, clipped, original, clean] = await Promise.all([
        render(allow, eqTones), render(boosted, loud), render(allow, loud),
        render({ ...allow, bypass: true }, loud), render({}, loud),
      ]);
      const plateau = buffer => buffer.getChannelData(0).slice(rate / 4, rate / 2)
        .filter(value => Math.abs(value) === 1).length;
      const shelfTones = [i => .1 * (sine(10, i) + sine(125, i)), i => .1 * (sine(4000, i) + sine(22000, i))];
      const [flatShelves, lowShelf, highShelf] = await Promise.all([
        render({}, shelfTones),
        render({ eq: centers.map((_, i) => i === 0 ? -20 : 0) }, shelfTones),
        render({ eq: centers.map((_, i) => i === centers.length - 1 ? -20 : 0) }, shelfTones),
      ]);

      function roomMetrics(result) {
        const left = result.getChannelData(0), right = result.getChannelData(1);
        let onset = null, early = 0, tail = 0;
        for (let i = start + 1; i < left.length; i++) {
          const elapsed = (i - start) / rate;
          const peak = Math.max(Math.abs(left[i]), Math.abs(right[i]));
          if (onset == null && peak > 1e-5) onset = elapsed;
          const energy = left[i] ** 2 + right[i] ** 2;
          if (elapsed < .035) early += energy;
          if (elapsed > .45 && elapsed < 1) tail += energy;
        }
        return { onset, early, tail, dry: left[start] };
      }

      const relative = (item, reference, channel, hz) =>
        dbRatio(amplitude(item.result, channel, hz), amplitude(reference.result, channel, hz));
      // Allow scheduled real-time branch retirements to run on the page.
      await new Promise(resolve => setTimeout(resolve, 100));
      return {
        centers, defaultEq: fresh().eq,
        shelves: {
          lows: relative(lowShelf, flatShelves, 0, 10),
          midsAfterLowCut: relative(lowShelf, flatShelves, 0, 125),
          highs: relative(highShelf, flatShelves, 1, 22000),
          midsAfterHighCut: relative(highShelf, flatShelves, 1, 4000),
        },
        wave: await waveMetrics(),
        powers, dc, dcOctaves, cut: { target: relative(cut, flat, 0, 1000), distant: relative(cut, flat, 1, 80), trim: cut.trimDb },
        boost: { target: relative(boost, flat, 0, 1000), distant: relative(boost, flat, 1, 80), trim: boost.trimDb },
        protection: {
          enabled: fresh().preventClip, trim: free.trimDb, target: relative(free, flat, 0, 1000),
          distant: relative(free, flat, 1, 80), protectedPeak: highestDifference(guarded.result),
          clippedPeak: highestDifference(clipped.result), flatSamples: plateau(clipped.result),
          bypass: highestDifference(original.result, clean.result),
        },
        pitch: { a: relative(isolatedPitch, dryPitch, 0, 440), distant: relative(isolatedPitch, dryPitch, 1, 520) },
        dry: roomMetrics(dryImpulse.result), arena: roomMetrics(arena.result), stadium: roomMetrics(stadium.result),
        bypassDifference: highestDifference(bypass.result, dryPitch.result),
        disposedPeak: highestDifference(disposed.result),
      };
    });

    const wave = metrics.wave;
    for (const key of ['neutral', 'firstWarmup', 'switchedWarmup', 'reused', 'bypass', 'disposed']) {
      assert.equal(wave[key], true, key);
    }
    for (const [label, capture] of [['speaker', wave.speaker], ['band', wave.band]]) {
      assert.deepEqual(capture.sizes, [1024, 1024, 1024, 1024]);
      close(capture.inputDiff, 0, 1e-7, label + ' input samples and timestamp');
      close(capture.outputDiff, 0, 1e-6, label + ' filtered samples match the audible graph');
    }
    assert.equal(wave.speaker.mode, 'bass');
    assert.equal(wave.speaker.band, null);
    close(wave.speaker.low, .12, .002, 'bass retains 125 Hz');
    close(wave.speaker.high, 0, .001, 'bass rejects 3 kHz');
    close(wave.speaker.polarityError, 0, 1e-7, 'opposite stereo channels remain separate');
    assert.equal(wave.band.mode, null);
    assert.deepEqual(wave.band.band, { lo: 2500, hi: 3500 });
    close(wave.band.high, .12, .003, 'band retains 3 kHz');
    close(wave.band.low, 0, .001, 'band rejects 125 Hz');
    close(wave.band.side, 0, 1e-7, 'silent right channel stays silent');
    close(wave.quiet, 0, 1e-7, 'silence stays silent');

    close(metrics.powers[0], .5, .001, 'mono meter reference');
    close(metrics.powers[1], metrics.powers[0], .00001, 'mono bypass after a stereo room');
    for (const [channel, label] of ['input', 'output'].entries()) {
      close(metrics.dc[channel], .25, 1e-6, `linear meter includes DC ${label} power once`);
      close(metrics.dcOctaves[channel], 0, 1e-10, `octaves meter excludes DC ${label} power`);
    }
    assert.deepEqual(metrics.centers, [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000]);
    assert.deepEqual(metrics.defaultEq, Array(10).fill(0));
    close(metrics.shelves.lows, -12, .25, '32 Hz shelf cuts the lows and clamps gain');
    close(metrics.shelves.midsAfterLowCut, 0, .12, 'low shelf leaves 125 Hz intact');
    close(metrics.shelves.highs, -12, .12, '16 kHz shelf cuts the highs and clamps gain');
    close(metrics.shelves.midsAfterHighCut, 0, .12, 'high shelf leaves 4 kHz intact');
    close(metrics.cut.target, -12, 0.08, '1000 Hz EQ cut');
    close(metrics.cut.distant, 0, 0.16, '80 Hz passes the cut');
    close(metrics.cut.trim, 0, 1e-6, 'no volume compensation for a cut');
    close(metrics.boost.trim, -12, 0.08, 'boost compensation');
    close(metrics.boost.target, 0, 0.08, 'compensated 1000 Hz peak');
    close(metrics.boost.distant, -12, 0.16, '80 Hz reflects the applied compensation');

    const guard = metrics.protection;
    assert.equal(guard.enabled, true);
    assert.equal(guard.trim, 0);
    close(guard.target, 12, .08, 'uncompensated 1 kHz boost below clipping');
    close(guard.distant, 0, .16, 'disabling protection leaves remote frequencies alone');
    close(guard.protectedPeak, .8, .02, 'the default trim prevents clipping');
    assert.equal(guard.clippedPeak, 1);
    assert.ok(guard.flatSamples > 6000, 'unprotected peaks are hard-clipped at full scale');
    assert.equal(guard.bypass, 0, 'the original bypasses the clipper');

    close(metrics.pitch.a, 20 * Math.log10(.88), 0.1, 'the A class passes 440 Hz');
    assert.ok(metrics.pitch.distant < -24, `520 Hz should be attenuated, got ${metrics.pitch.distant} dB`);

    assert.equal(metrics.dry.onset, null);
    assert.equal(metrics.dry.tail, 0);
    close(metrics.dry.dry, 1, 1e-7, 'dry impulse');
    for (const [name, room, preDelay, direct] of [
      ['Arena', metrics.arena, .038, .64],
      ['Estádio', metrics.stadium, .092, .56],
    ]) {
      close(room.onset, preDelay, .001, name + ' first reflection');
      close(room.early, 0, 1e-10, name + ' interval before reflections');
      close(room.dry, direct, 1e-6, name + ' direct signal');
      assert.ok(room.tail > 1e-5, `${name} retains a measurable tail after 450 ms`);
    }
    assert.ok(metrics.stadium.tail > metrics.arena.tail, 'Estádio keeps more late energy than Arena');

    close(metrics.bypassDifference, 0, 1e-7, 'bypass restores the original sample stream');
    close(metrics.disposedPeak, 0, 1e-7, 'disposal silences graph and prevents reconnection');
    assert.deepEqual(errors, []);
    console.log('Reprise offline audio checks passed');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
