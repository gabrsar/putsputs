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
        powers, dc, dcOctaves, cut: { target: relative(cut, flat, 0, 1000), distant: relative(cut, flat, 1, 80), trim: cut.trimDb },
        boost: { target: relative(boost, flat, 0, 1000), distant: relative(boost, flat, 1, 80), trim: boost.trimDb },
        pitch: { a: relative(isolatedPitch, dryPitch, 0, 440), distant: relative(isolatedPitch, dryPitch, 1, 520) },
        dry: roomMetrics(dryImpulse.result), arena: roomMetrics(arena.result), stadium: roomMetrics(stadium.result),
        bypassDifference: highestDifference(bypass.result, dryPitch.result),
        disposedPeak: highestDifference(disposed.result),
      };
    });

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
