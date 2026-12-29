const assert = require('node:assert/strict');
const { test } = require('node:test');

const { hannFFT } = require('../antese-analysis.js');
const { Analyzer, Profile, describe, statistics, B, H, N } = require('../reprise-profile.js');

const rate = 48000;
const tau = 2 * Math.PI;

function close(actual, expected, tolerance, label) {
  assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance,
    `${label}: expected ${expected} ± ${tolerance}, got ${actual}`);
}

function tone(length, bin, amplitude) {
  return Float32Array.from({ length }, (_, i) => amplitude * Math.cos(tau * bin * i / N));
}

function read(sampleRate, left, right) {
  const input = right ? { left, right, start: 0 } : { samples: left, start: 0 };
  const profile = new Profile(sampleRate, 'pcm', left.length / sampleRate);
  profile.append(new Analyzer(sampleRate, hannFFT).push(input, true));
  profile.complete = true;
  return profile;
}

test('drivers resolve simultaneous FFT peaks independently and rest in silence', () => {
  const bins = [6, 84, 720];
  const signals = bins.map((bin, i) => tone(12 * H, bin, .4 / (i + 1)));
  const mix = signals[0].map((x, i) => x + signals[1][i] + signals[2][i]);
  assert.deepEqual(read(rate, mix).rows[5].driverHz, bins.map(bin => bin * rate / N));
  assert.deepEqual(read(rate, new Float32Array(mix.length)).rows[5].driverHz, [0, 0, 0]);
});

function sum(values) {
  return values.reduce((total, value) => total + value, 0);
}

function bandFor(hz) {
  return Math.floor(8 * Math.log2(hz / 32));
}

function periodicHann(size, index) {
  return Math.sin(Math.PI * index / size) ** 2;
}

for (const sampleRate of [44100, 48000]) {
  test(`${sampleRate} Hz uses channel-power means, sample peaks, and centered one-sided bands`, () => {
    const bin = 16;
    const hz = bin * sampleRate / N;
    const amplitude = 0.4;
    const signal = tone(10 * H, bin, amplitude);
    const p = amplitude ** 2 / 2;
    const samples = [
      { label: 'mono', right: null, power: p, side: null, monoDb: null, correlation: null },
      { label: 'identical', right: signal, power: p, side: 0, monoDb: 0, correlation: 1 },
      { label: 'opposite', right: signal.map(x => -x), power: p, side: 1, monoDb: -Infinity, correlation: -1 },
      { label: 'silent right', right: new Float32Array(signal.length), power: p / 2,
        side: 0.5, monoDb: 10 * Math.log10(0.5), correlation: null },
      { label: 'silent left', left: new Float32Array(signal.length), right: signal, power: p / 2,
        side: 0.5, monoDb: 10 * Math.log10(0.5), correlation: null },
    ];
    for (const example of samples) {
      const profile = read(sampleRate, example.left ?? signal, example.right);
      const row = profile.rows[4];
      const metrics = describe(row);
      close(row.start, 4 * H / sampleRate, 1e-12, example.label + ' start');
      close(row.end, 5 * H / sampleRate, 1e-12, example.label + ' end');
      close(row.power, example.power, 1e-8, example.label + ' mean square');
      close(row.peak, amplitude, 1e-7, example.label + ' sample peak');
      close(row.spectral, example.power, 1e-8, example.label + ' spectral power');
      close(sum(row.bands), example.power, 1e-8, example.label + ' band power');
      close(metrics.rmsDb, 10 * Math.log10(example.power), 1e-6, example.label + ' RMS dBFS');
      close(metrics.peakDb, 20 * Math.log10(amplitude), 1e-6, example.label + ' peak dBFS');
      close(metrics.crest, 10 * Math.log10(amplitude ** 2 / example.power), 1e-6, example.label + ' crest');
      close(metrics.centroid, hz, 1e-6, example.label + ' centroid');
      close(metrics.bass, 1, 1e-9, example.label + ' bass share');
      assert.equal(metrics.side, example.side, example.label + ' side share');
      assert.equal(metrics.monoDb, example.monoDb, example.label + ' mono dB');
      assert.equal(metrics.correlation, example.correlation, example.label + ' correlation');
      const expectedBands = new Float64Array(B);
      for (const [offset, share] of [[-1, 1 / 6], [0, 2 / 3], [1, 1 / 6]]) {
        expectedBands[bandFor((bin + offset) * sampleRate / N)] += share * example.power;
      }
      row.bands.forEach((value, i) => close(value, expectedBands[i], 1e-8, `band ${i}`));
    }
  });
}

test('the 85 percent band ends at Nyquist when the sample rate cuts through it', () => {
  for (const sampleRate of [8000, 16000, 24000, 32000]) {
    const pcm = Float32Array.from({ length: 20 * H }, (_, i) => i % 2 ? -.5 : .5);
    const profile = read(sampleRate, pcm);
    const interior = profile.rows.slice(3, -3);
    assert.equal(statistics(interior).rolloff85, sampleRate / 2);
    assert.equal(anatomy(profile, interior.at(-1).end, 8 * H / sampleRate).rolloff85, sampleRate / 2);
  }
});

test('a gain change scales power and peak while preserving spectral shape and crest', () => {
  const input = tone(12 * H, 128, 0.2);
  const original = read(rate, input).rows[5];
  const louder = read(rate, input.map(x => x * 3)).rows[5];
  const a = describe(original), b = describe(louder);
  close(louder.power / original.power, 9, 1e-6, 'mean square ratio');
  close(louder.spectral / original.spectral, 9, 1e-6, 'spectral power ratio');
  close(louder.peak / original.peak, 3, 1e-6, 'sample peak ratio');
  close(b.rmsDb - a.rmsDb, 20 * Math.log10(3), 1e-6, 'RMS dB change');
  close(b.peakDb - a.peakDb, 20 * Math.log10(3), 1e-6, 'peak dB change');
  close(b.crest, a.crest, 1e-6, 'crest');
  close(b.centroid, a.centroid, 1e-6, 'centroid');
  assert.ok(b.bass < 1e-10);
});

test('periodic Hann obeys one-sided Parseval with DC, Nyquist and a bin-centered tone', () => {
  const fft = hannFFT(N);
  const real = new Float64Array(N / 2);
  const imag = new Float64Array(N / 2);
  const power = new Float64Array(N / 2 + 1);
  const dc = 1 / 4, nyquist = 1 / 8, amp = 3 / 8, bin = 40;
  const input = Float32Array.from({ length: N }, (_, i) =>
    dc + (i % 2 ? -nyquist : nyquist) + amp * Math.cos(tau * bin * i / N));
  const expected = new Float64Array(power.length);
  expected[0] = 2 * dc ** 2 / 3;
  expected[1] = dc ** 2 / 3;
  expected[N / 2] = 2 * nyquist ** 2 / 3;
  expected[N / 2 - 1] = nyquist ** 2 / 3;
  expected[bin] = amp ** 2 / 3;
  expected[bin - 1] = expected[bin + 1] = amp ** 2 / 12;
  assert.equal(fft(input, 0, real, imag, power), true);
  power.forEach((value, i) => close(value, expected[i], 1e-8, `FFT bin ${i}`));
  let windowedEnergy = 0, squaredWindow = 0;
  input.forEach((value, i) => {
    const weightSquared = periodicHann(N, i) ** 2;
    windowedEnergy += value ** 2 * weightSquared;
    squaredWindow += weightSquared;
  });
  close(sum(power), windowedEnergy / squaredWindow, 1e-12, 'Parseval');

  const periodTwo = Float32Array.from({ length: 10 * H }, (_, i) => dc + (i % 2 ? -nyquist : nyquist));
  expected[bin] = expected[bin - 1] = expected[bin + 1] = 0;
  assert.equal(fft(periodTwo.subarray(0, N), 13, real, imag, power), true);
  power.forEach((value, i) => close(value, expected[i], 1e-12, `period-two FFT bin ${i}`));
  const interior = read(rate, periodTwo).rows[4];
  close(interior.power, dc ** 2 + nyquist ** 2, 1e-12, 'full-band time power');
  assert.equal(interior.spectral, 0);
  assert.equal(describe(interior).centroid, null);
  assert.equal(describe(interior).bass, null);
});

test('a linear sweep moves centroid and strongest band with its instantaneous frequency', () => {
  const seconds = 3;
  const from = 145, to = 6200;
  const slope = (to - from) / seconds;
  const input = Float32Array.from({ length: seconds * rate }, (_, i) => {
    const t = i / rate;
    return 0.4 * Math.cos(tau * (from * t + slope * t * t / 2));
  });
  const profile = read(rate, input);
  let previous = 0;
  for (const row of profile.rows.filter((_, index) => index % 6 === 4).slice(0, -1)) {
    const expected = from + slope * (row.start + row.end) / 2;
    const centroid = describe(row).centroid;
    close(centroid, expected, 3, 'sweep centroid');
    assert.ok(centroid > previous);
    previous = centroid;
    const strongest = row.bands.indexOf(Math.max(...row.bands));
    close(strongest, bandFor(expected), 1, 'strongest logarithmic band');
  }
});

test('deterministic white noise follows frequency bandwidth and uniform-sample variance', () => {
  let state = 0x6d2b79f5;
  const amplitude = 0.5;
  const input = Float32Array.from({ length: rate * 3 }, () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return amplitude * (2 * state / 2 ** 32 - 1);
  });
  const profile = read(rate, input);
  const row = profile.query(0.25, 2.75).cells[0];
  const metrics = describe(row);
  const admittedBins = Array.from({ length: N / 2 + 1 }, (_, k) => k * rate / N)
    .filter(hz => hz >= 32 && hz < 16384);
  const expectedPower = amplitude ** 2 / 3;
  close(row.power, expectedPower, 0.001, 'uniform variance');
  close(row.spectral, expectedPower * admittedBins.length / (N / 2), 0.001, 'admitted spectral power');
  close(metrics.centroid, sum(admittedBins) / admittedBins.length, 100, 'white-noise centroid');
  close(metrics.bass, admittedBins.filter(hz => hz < 250).length / admittedBins.length, 0.003, 'bass share');
  close(sum(row.bands), row.spectral, 1e-7, 'sum of bands');
});

test('silence is covered PCM with no energy, centroid, correlation or events', () => {
  const signal = new Float32Array(8 * H + 27);
  const profile = read(rate, signal, signal);
  const query = profile.query(0, signal.length / rate, 3);
  close(query.coverage, 1, 1e-12, 'silence coverage');
  for (const row of query.cells) {
    assert.equal(row.power, 0);
    assert.equal(row.peak, 0);
    assert.equal(row.spectral, 0);
    assert.equal(row.flux, 0);
    assert.equal(row.events, 0);
    assert.ok(row.bands.every(value => value === 0));
    assert.deepEqual(describe(row), {
      rmsDb: -Infinity, peakDb: -Infinity, crest: null, centroid: null, bass: null,
      side: null, monoDb: null, correlation: null,
    });
  }
});

test('streamed rows match the causal prefix of either future and arbitrary chunk boundaries', () => {
  const prefix = tone(11 * H + 117, 32, 0.3);
  const count = prefix.length + 8 * H + 13;
  const alternatives = [tone(count, 192, 0.7), new Float32Array(count)];
  for (const signal of alternatives) signal.set(prefix);
  const expected = alternatives.map(signal => read(rate, signal).rows);
  const analyzer = new Analyzer(rate, hannFFT);
  const profile = new Profile(rate, 'pcm');
  let cursor = 0;
  const chunkSizes = [73, 3001, 5, 901, 4097];
  for (let iteration = 0; cursor < prefix.length; iteration++) {
    const end = Math.min(prefix.length, cursor + chunkSizes[iteration % chunkSizes.length]);
    const rows = analyzer.push({ samples: prefix.subarray(cursor, end), start: cursor });
    profile.append(rows);
    const query = profile.query(0, end / rate);
    assert.equal(query.provisional, true);
    close(query.lookahead, (N + H) / 2 / rate, 1e-12, 'announced lookahead');
    for (const row of profile.rows) {
      assert.ok(row.end + query.lookahead <= end / rate + 1e-12);
      close(row.start * rate / H, Math.round(row.start * rate / H), 1e-12, 'hop alignment');
    }
    for (const future of expected) assert.deepEqual(profile.rows, future.slice(0, profile.rows.length));
    cursor = end;
  }
  assert.equal(profile.rows.length, Math.floor((prefix.length - (N + H) / 2) / H));
  profile.append(analyzer.push({ samples: alternatives[0].subarray(cursor), start: cursor }, true));
  assert.deepEqual(profile.rows, expected[0]);
});

test('a discontinuity preserves both recorded regions and leaves an uncovered gap', () => {
  const first = tone(9 * H + 17, 32, 0.3);
  first[first.length - 1] = 0.875;
  const second = tone(8 * H + 93, 128, 0.5);
  const resume = 15 * H + 29;
  const profile = new Profile(rate, 'pcm');
  const analyzer = new Analyzer(rate, hannFFT);
  profile.append(analyzer.push({ samples: first, start: 0 }));
  profile.append(analyzer.push({ samples: second, start: resume }, true));
  const before = profile.query(0, first.length / rate);
  const gap = profile.query(first.length / rate, resume / rate);
  const after = profile.query(resume / rate, (resume + second.length) / rate);
  assert.deepEqual(gap.cells, [null]);
  assert.equal(gap.coverage, 0);
  close(after.coverage, 1, 1e-12, 'resumed PCM coverage');
  close(before.coverage, 1, 1e-12, 'PCM coverage through the last sample before the gap');
  const comparator = read(rate, first).query(0, first.length / rate).cells[0];
  close(before.cells[0].power, comparator.power, 1e-12, 'pre-gap mean square');
  assert.equal(before.cells[0].peak, 0.875, 'the last sample before the gap is analyzed');
});

test('resuming after a gap starts with the same spectral flux and onset history as fresh PCM', () => {
  const signal = tone(12 * H, 128, 0.5);
  const resume = signal.length + H;
  const analyzer = new Analyzer(rate, hannFFT);
  analyzer.push({ samples: signal, start: 0 });
  const after = analyzer.push({ samples: signal, start: resume }, true)
    .filter(row => row.start >= resume / rate);
  const fresh = read(rate, signal).rows;
  assert.equal(after.length, fresh.length);
  after.forEach((row, i) => {
    close(row.start - resume / rate, fresh[i].start, 1e-12, 'resumed row start');
    close(row.flux, fresh[i].flux, 1e-12, 'resumed flux');
    assert.equal(row.events, fresh[i].events);
  });
});

test('impulse power, peak and events stay in their PCM hop while Hann spectral energy overlaps', () => {
  const signal = new Float32Array(40 * H + 11);
  const impulses = [
    { index: 12 * H + H / 2, amplitude: 0.75 },
    { index: 29 * H + H / 2, amplitude: -0.5 },
  ];
  for (const { index, amplitude } of impulses) signal[index] = amplitude;
  const profile = read(rate, signal);
  const eventRows = profile.rows.filter(row => row.events);
  assert.deepEqual(eventRows, impulses.map(({ index }) => profile.rows[Math.floor(index / H)]));
  const admitted = Array.from({ length: N / 2 + 1 }, (_, k) => k * rate / N)
    .filter(hz => hz >= 32 && hz < 16384).length;
  for (const [i, row] of profile.rows.entries()) {
    const start = i * H;
    const length = Math.min(H, signal.length - start);
    const inHop = impulses.find(({ index }) => index >= start && index < start + length);
    const amplitude = inHop?.amplitude ?? 0;
    close(row.power, amplitude ** 2 / length, 1e-12, `hop ${i} power`);
    close(row.peak, Math.abs(amplitude), 1e-12, `hop ${i} peak`);
    const windowStart = start + H / 2 - N / 2;
    let spectral = 0;
    for (const impulse of impulses) {
      const offset = impulse.index - windowStart;
      if (offset >= 0 && offset < N) {
        const weight = periodicHann(N, offset);
        spectral += impulse.amplitude ** 2 * weight ** 2 * 2 * admitted / (N * N * 3 / 8);
      }
    }
    close(row.spectral, spectral, 1e-12, `hop ${i} spectral power`);
  }
});

test('Profile.query weights partially covered cells in seconds and returns explicit holes', () => {
  const profile = new Profile(rate, 'fixture');
  function row(start, end, power, peak) {
    const bands = new Float32Array(B);
    bands[0] = power;
    return {
      start, end, seconds: end - start, power, peak, bands, stereo: true,
      ll: power, lr: power, rr: power, bass: power, spectral: power,
      weighted: 100 * power, flux: 0, events: 0,
    };
  }
  profile.append([row(0, 1, 0.125, 0.5), row(1, 2, 0.5, 0.8), row(3, 4, 0.25, 0.7)]);
  const partial = profile.query(0.5, 2.5);
  assert.equal(partial.origin, 'fixture');
  assert.equal(partial.step, 2);
  assert.equal(partial.window, N);
  assert.equal(partial.hop, H);
  assert.equal(partial.provisional, true);
  assert.equal(partial.coverage, 0.75);
  const merged = partial.cells[0];
  close(merged.power, (0.5 * 0.125 + 0.5) / 1.5, 1e-12, 'duration-weighted mean square');
  close(merged.bands[0], merged.power, 1e-7, 'duration-weighted band');
  assert.equal(merged.peak, 0.8);
  assert.equal(merged.seconds, 1.5);
  const split = profile.query(0, 4, 4);
  assert.equal(split.coverage, 0.75);
  assert.deepEqual(split.cells.map(cell => cell?.power ?? null), [0.125, 0.5, null, 0.25]);
  profile.complete = true;
  assert.equal(profile.query(0, 4).provisional, false);
  assert.throws(() => profile.query(4, 4), RangeError);
  assert.throws(() => profile.query(0, 4, 1.5), RangeError);
});

test('onset detection survives the edges of a hop', () => {
  for (const offset of [0, 1, H / 4, H / 2, H - 1]) {
    const samples = new Float32Array(30 * H);
    samples[12 * H + offset] = .75;
    const rows = read(rate, samples).rows;
    assert.deepEqual(rows.filter(x => x.events), [rows[12]], 'impulse offset ' + offset);
  }
});

const { anatomy } = require('../reprise-profile.js');

test('anatomy divides admitted spectral power at 250 Hz and 2048 Hz and reports pitch and stereo', () => {
  // A bin-centered tone puts 2/3 of its Hann power in its center and
  // 1/6 in each neighbor. These bins straddle all three frequency cutoffs.
  const tones = [[21, 1 / 8], [75, 1 / 4], [175, 3 / 8], [1399, 1 / 8]];
  const left = Float32Array.from({ length: 20 * H }, (_, i) =>
    tones.reduce((value, [bin, amplitude]) => value + amplitude * Math.cos(tau * bin * i / N), 0));
  const right = left.map(value => -value / 2);
  const profile = read(rate, left, right);
  const first = 4 * H / rate;
  const last = 12 * H / rate;
  const actual = anatomy(profile, last, last - first);
  assert.equal(actual.start, first);
  assert.equal(actual.end, last);
  assert.equal(actual.rows.length, 8);
  assert.equal(actual.quiet, false);

  const [bassTone, aTone, cTone, aboveCutoffTone] = tones.map(([, amplitude]) => amplitude ** 2 / 2);
  const expectedPowers = [
    bassTone * 5 / 6,
    bassTone / 6 + aTone + cTone / 6,
    cTone * 5 / 6 + aboveCutoffTone / 6,
  ];
  const total = sum(expectedPowers);
  const stereoScale = (1 + 0.5 ** 2) / 2;
  close(actual.mix.spectral, total * stereoScale, 1e-8, 'admitted power averaged across channels');
  expectedPowers.forEach((power, index) => close(actual.shares[index], power / total, 1e-7, 'band share ' + index));
  close(sum(actual.shares), 1, 1e-12, 'frequency shares sum to one');
  assert.equal(actual.pitch.length, 12);
  actual.pitch.forEach((share, index) => {
    const expected = index === 0 ? aTone / (aTone + cTone) : index === 3 ? cTone / (aTone + cTone) : 0;
    close(share, expected, 1e-7, 'pitch-class share ' + index);
  });
  close(actual.mix.power, (bassTone + aTone + cTone + aboveCutoffTone) * stereoScale, 1e-8, 'full-band PCM power');
  close(actual.side, 0.9, 1e-12, 'side channel share');
  close(actual.monoDb, -10, 1e-12, 'mono fold-down level change');
  close(actual.correlation, -1, 1e-12, 'channel correlation');
});

test('anatomy reports detected attack centers and the median of consecutive intervals', () => {
  const input = new Float32Array(88 * H);
  const attackHops = [10, 18, 35, 46, 62, 80];
  for (const hop of attackHops) input[hop * H + H / 2] = 0.75;
  const profile = read(rate, input);
  const time = 70.5 * H / rate;
  const current = anatomy(profile, time, time);
  const expectedCenters = attackHops.slice(0, 5).map(hop => (hop * H + H / 2) / rate);
  assert.equal(current.end, 70 * H / rate);
  assert.equal(current.attacks.length, expectedCenters.length);
  current.attacks.forEach((center, index) => close(center, expectedCenters[index], 1e-12, 'attack center ' + index));
  // The first four intervals, in hops, are 8, 17, 11, 16.
  close(current.median, 13.5 * H / rate, 1e-12, 'even-count median');

  const cropped = anatomy(profile, time, 56 * H / rate);
  assert.equal(cropped.attacks.length, 4);
  // Cropping removes the first interval, leaving 17, 11, 16.
  close(cropped.median, 16 * H / rate, 1e-12, 'odd-count median');
  const oneAttack = anatomy(profile, time, 12 * H / rate);
  assert.equal(oneAttack.attacks.length, 1);
  assert.equal(oneAttack.median, null);
});

test('anatomy distinguishes observed silence from an uncovered gap and restarts after it', () => {
  const first = tone(12 * H, 75, 0.5);
  first[9 * H + H / 2] = 1;
  const silence = new Float32Array(10 * H);
  const resume = 30 * H;
  const profile = new Profile(rate, 'fixture');
  const analyzer = new Analyzer(rate, hannFFT);
  profile.append(analyzer.push({ samples: first, start: 0 }));
  profile.append(analyzer.push({ samples: silence, start: resume }, true));

  assert.equal(anatomy(profile, H / 2 / rate, 1), null);
  assert.equal(anatomy(profile, 20 * H / rate, 1), null);
  assert.equal(anatomy(profile, (resume + H / 2) / rate, 1), null);

  const observed = anatomy(profile, (resume + 5.5 * H) / rate, 1);
  assert.equal(observed.start, resume / rate);
  assert.equal(observed.end, (resume + 5 * H) / rate);
  assert.equal(observed.rows.length, 5);
  close(observed.seconds, 5 * H / rate, 1e-12, 'only the resumed PCM contributes');
  assert.equal(observed.quiet, true);
  assert.equal(observed.rmsDb, -Infinity);
  assert.equal(observed.peakDb, -Infinity);
  assert.equal(observed.centroid, null);
  assert.equal(observed.shares, null);
  assert.equal(observed.pitch, null);
  assert.equal(observed.side, null);
  assert.equal(observed.correlation, null);
  assert.deepEqual(observed.attacks, []);
  assert.equal(observed.median, null);
});

test('the guided view withholds centered spectral context and onset confirmation until observed', () => {
  const { observedTime } = require('../reprise-profile.js');
  const start = 12 * H, samples = new Float32Array(32 * H);
  samples.set(tone(20 * H, 38, .7), start);
  const file = read(rate, samples);
  const at = start / rate;
  const measured = anatomy(file, observedTime(file, at));
  assert.equal(measured.pitch, null);
  assert.equal(measured.mix.spectral, 0);
  assert.equal(measured.quiet, true);
  assert.ok(anatomy(file, observedTime(file, 28 * H / rate)).pitch);
  assert.equal(observedTime(new Profile(rate, 'live'), at), at);
});

test('statistics measures gained stereo PCM and finds the first band containing 85% of power', () => {
  const aBin = 75, cBin = 175;
  const aAmplitude = 1 / 4, cAmplitude = 1 / 8;
  const input = Float32Array.from({ length: 20 * H }, (_, i) =>
    aAmplitude * Math.cos(tau * aBin * i / N) + cAmplitude * Math.cos(tau * cBin * i / N));
  function measure(signal) {
    const profile = read(rate, signal, signal.map(value => -value / 2));
    return statistics(profile.rows.slice(4, 12));
  }
  const original = measure(input);
  const louder = measure(input.map(value => value * 2));
  const stereoPower = (aAmplitude ** 2 + cAmplitude ** 2) / 2 * (1 + 0.5 ** 2) / 2;
  const peak = aAmplitude + cAmplitude;
  const centroid = (4 * aBin + cBin) / 5 * rate / N;
  close(original.seconds, 8 * H / rate, 1e-12, 'measured duration');
  close(original.rmsDb, 10 * Math.log10(stereoPower), 1e-6, 'stereo RMS');
  close(original.peakDb, 20 * Math.log10(peak), 1e-6, 'sample peak');
  close(original.crest, 10 * Math.log10(peak ** 2 / stereoPower), 1e-6, 'crest');
  close(original.centroid, centroid, 1e-6, 'power-weighted centroid');
  close(original.side, 0.9, 1e-12, 'side energy share');
  close(original.monoDb, -10, 1e-12, 'mono fold-down change');
  close(original.correlation, -1, 1e-12, 'channel correlation');

  // The lower tone accounts for 80%. Only one Hann side bin of the
  // higher tone lands below 2048 Hz, bringing that cumulative share to 5/6.
  const rolloffBandUpperEdge = 2048 * 2 ** (1 / 8);
  close(original.rolloff85, rolloffBandUpperEdge, 1e-9, 'rolloff above the 5/6 cumulative share');
  const dominant = Float32Array.from({ length: input.length }, (_, i) =>
    (3 / 8) * Math.cos(tau * aBin * i / N) + cAmplitude * Math.cos(tau * cBin * i / N));
  const aBandUpperEdge = 32 * 2 ** (39 / 8);
  close(measure(dominant).rolloff85, aBandUpperEdge, 1e-9, 'rolloff in the band that alone contains 90%');

  const expectedShares = [0, 5 / 6, 1 / 6];
  assert.equal(original.shares.length, expectedShares.length);
  original.shares.forEach((share, index) => close(share, expectedShares[index], 1e-7, 'region share ' + index));
  assert.equal(original.pitch.length, 12);
  original.pitch.forEach((share, index) =>
    close(share, index === 0 ? 0.8 : index === 3 ? 0.2 : 0, 1e-7, 'chroma share ' + index));
  close(louder.rmsDb - original.rmsDb, 20 * Math.log10(2), 1e-6, 'RMS gain');
  close(louder.peakDb - original.peakDb, 20 * Math.log10(2), 1e-6, 'peak gain');
  for (const key of ['crest', 'centroid', 'rolloff85', 'side', 'monoDb', 'correlation']) {
    close(louder[key], original[key], 1e-9, 'gain-invariant ' + key);
  }
});

test('statistics counts attack centers per second of the supplied hops', () => {
  const input = new Float32Array(80 * H);
  const hops = [12, 28, 51];
  for (const hop of hops) input[hop * H + H / 2] = 0.75;
  const actual = statistics(read(rate, input).rows.slice(8, 60));
  close(actual.seconds, 52 * H / rate, 1e-12, 'selected duration');
  assert.equal(actual.attacks.length, hops.length);
  actual.attacks.forEach((center, index) => close(center, (hops[index] + 0.5) * H / rate, 1e-12, 'attack timestamp'));
  close(actual.rate, hops.length / (52 * H / rate), 1e-12, 'attacks per second');
});

test('statistics returns null for no hops and represents silence without power or pitch', () => {
  assert.equal(statistics([]), null);
  const input = new Float32Array(6 * H + 73);
  const actual = statistics(read(rate, input, input).rows);
  close(actual.seconds, input.length / rate, 1e-12, 'silence including a partial hop');
  assert.equal(actual.rmsDb, -Infinity);
  assert.equal(actual.peakDb, -Infinity);
  for (const key of ['crest', 'centroid', 'rolloff85', 'side', 'monoDb', 'correlation', 'shares', 'pitch']) {
    assert.equal(actual[key], null, key);
  }
  assert.deepEqual(actual.attacks, []);
  assert.equal(actual.rate, 0);
});

test('instrument landmarks use bin centers before display-band grouping', () => {
  // 117.1875 Hz is outside the 48–112 Hz band. Only its lower Hann lobe falls inside.
  const profile = read(rate, tone(12 * H, 10, .7));
  const s = statistics(profile.rows.slice(3, 9));
  close(s.portions[0], 1 / 6, .0005, 'low lobe');
  close(s.portions[2], 0, .00001, 'vocal presence band');
});

test('FFT sum and difference retain phase even with equal channel levels', () => {
  const left = tone(10 * H, 41, .6);
  for (const gain of [1, -1, 0, .5]) {
    const right = Float32Array.from(left, v => gain * v);
    const { spatial } = read(rate, left, right).rows[4];
    const channels = [0, 1, 2, 3].map(i => sum(spatial.subarray(i * B, (i + 1) * B)));
    close(channels[0], .18, 1e-6, 'left power');
    close(channels[1], .18 * ((1 - gain) / 2) ** 2, 1e-6, 'Side power');
    close(channels[2], .18 * gain ** 2, 1e-6, 'right power');
    close(channels[3], .18 * ((1 + gain) / 2) ** 2, 1e-6, 'Mono power');
  }
});

test('each frequency bar equals the FFT of the corresponding audio and counts every band once', () => {
  const { stereoSpectrum, stereoBands } = require('../reprise-profile.js');
  for (const hz of [44100, 48000, 96000]) {
    const n = 32 * H;
    const left = Float32Array.from({length:n}, (_,i) => .4 * Math.sin(tau*61*i/hz) + .2 * Math.cos(tau*1234*i/hz));
    const right = Float32Array.from({length:n}, (_,i) => .3 * Math.cos(tau*61*i/hz) + .2 * Math.cos(tau*1234*i/hz));
    const frame = statistics(read(hz, left, right).rows.slice(3, -3));
    const measured = stereoSpectrum(frame);
    const bars = stereoBands(hz);
    const visits = new Uint8Array(B);
    for (const {from,to} of bars) {
      for (let j=from; j<to; j++) visits[j]++;
    }
    assert.ok(visits.every(v => v === 1));
    const inputs = [left, left.map((v,i) => (v-right[i])/2), right, left.map((v,i) => (v+right[i])/2)];
    inputs.forEach((pcm,k) => {
      const expected = read(hz, pcm).rows.slice(3,-3);
      for (const {from,to} of bars) {
        let total = 0, duration = 0;
        for (const row of expected) {
          const dt = Math.max(0, row.end - Math.max(row.start, frame.end - .25));
          duration += dt;
          total += dt * sum(row.bands.subarray(from,to));
        }
        const value = sum(measured.subarray(k*B+from,k*B+to));
        close(value,total/duration,2e-8,hz+' Hz / channel '+k+' / band '+from);
      }
    });
    for (let i=0;i<B;i++) close(measured[B+i]+measured[3*B+i],
      (measured[i]+measured[2*B+i])/2,2e-8,'Mid + Side power budget');
  }
});

test('FFT power averaging weights the partial oldest hop and clears cached data on silence', () => {
  const { stereoSpectrum } = require('../reprise-profile.js');
  const make = (seconds, power) => ({ seconds, spatial: new Float32Array(4*B).fill(power) });
  const out = stereoSpectrum({ rows: [make(.12,1),make(.12,0),make(.12,0)] });
  close(out[3*B],.04,1e-8,'only 10 ms of the first hop');
  assert.ok(stereoSpectrum({ rows:[make(.02,0)] },out).every(x=>x===0));
});

test('the stereo guide separates changes of balance, changes of Side and phase cancellation', () => {
  const { stereoTrace } = require('../reprise-profile.js');
  const input = tone(128 * H, 40, .45);
  const map = fn => Float32Array.from(input, (value, i) => fn(value, i / rate));
  const quiet = map(() => 0);
  const observe = (l, r) => stereoTrace(statistics(read(rate, l, r).rows));
  assert.equal(observe(input).kind, 'mono');
  assert.equal(observe(quiet, quiet).kind, 'quiet');
  assert.equal(observe(input, input).kind, 'same');
  assert.equal(observe(input, quiet).kind, 'left');
  assert.equal(observe(quiet, input).kind, 'right');
  assert.equal(observe(input, map(v => -v)).kind, 'opposite');
  assert.equal(observe(input, map(v => -.5 * v)).kind, 'cancel');
  assert.equal(observe(input, map(v => .4 * v)).kind, 'leanLeft');
  const panned = observe(map((v,t) => t < 1 ? v : 0), map((v,t) => t < 1 ? 0 : v));
  assert.equal(panned.kind, 'moving');
  close(panned.spread, 0, 1e-6, 'a hard pan can change sides at constant Side fraction');
  const variable = observe(input, map((v,t) => t < 1.6 ? v : -v));
  assert.equal(variable.kind, 'variable');
  assert.ok(variable.spread > .8);
  const stop = map((v,t) => t < 1 ? v : 0);
  const gap = observe(stop, stop);
  assert.ok(gap.points.some(p => p.side === null), 'silent windows are gaps, never zero-width measurements');
  assert.equal(gap.kind, 'same');
});

test('catalog intervals admit only complete hops after the measurement boundary', () => {
  const profile = new Profile(rate, 'pcm', 45);
  const [template] = read(rate, tone(4 * H, 32, .5)).rows;
  for (let i = 0; i < 2000; i++) {
    profile.append([{ ...template, start: i * H / rate, end: (i + 1) * H / rate,
      events: i === 999 ? 1 : 0, peak: i < 1000 ? 1 : .5 }]);
  }
  const end = profile.end;
  const short = anatomy(profile, end, 5);
  const long = anatomy(profile, end, 30);
  assert.equal(short.rows.length, Math.floor(5 * rate / H));
  assert.equal(long.rows.length, Math.floor(30 * rate / H));
  assert.deepEqual([short.mix.peak, long.mix.peak], [.5, 1]);
  const since = 999.5 * H / rate;
  assert.equal(anatomy(profile, 1000 * H / rate, 30, since), null);
  for (const span of [30, 60, Infinity]) {
    const measured = anatomy(profile, end, span, since);
    assert.equal(measured.start, 1000 * H / rate);
    assert.equal(measured.mix.peak, .5);
    assert.deepEqual(measured.attacks, []);
  }
});

test('a live 96 kHz profile still has 60 seconds of fine history after compaction', () => {
  const hz = 96000, profile = new Profile(hz, 'live');
  const [template] = read(hz, tone(4 * H, 32, .5)).rows;
  const n = 4096 + Math.ceil(hz * 60 / H) + 1;
  profile.append(Array.from({length:n}, (_, i) => ({
    ...template, start:i * H / hz, end:(i + 1) * H / hz
  })));
  assert.ok(profile.rows.length < n);
  assert.equal(anatomy(profile, profile.end, 60).rows.length, Math.floor(60 * hz / H));
});

test('Hann peak estimates classify all 48 note centres from C4 to B7, including C4 below the old first bin', () => {
  for (const hz of [44100, 48000, 96000]) {
    for (let n = -9; n <= 38; n++) {
      const frequency = 440 * 2 ** (n / 12);
      const input = tone(16 * H, frequency * N / hz, .6);
      const frame = statistics(read(hz, input).rows.slice(3, -3));
      assert.ok(frame.pitch?.[(n + 12) % 12] > .99, hz + ' Hz / tone ' + frequency);
    }
  }
});

test('pitch classes describe the peaks, including a stronger overtone, and reject out-of-range centres', () => {
  const readPeaks = x => statistics(read(rate,x).rows.slice(3,-3)).pitch;
  for (const hz of [110, 246.94, 4186.01, 5000]) assert.equal(readPeaks(tone(16 * H,hz * N / rate,.5)), null);
  const x = Float32Array.from({length:16*H}, (_,i) => .1*Math.cos(tau*440*i/rate)+.5*Math.cos(tau*1320*i/rate));
  const shares = readPeaks(x);
  assert.ok(shares[7] > .95 && shares[0] > .03, 'E peak dominates even with A fundamental');
});

test('an out-of-band signal has an RMS level but no usable spectral location', () => {
  const p = read(rate, tone(32 * H, 1536, .5));
  const f = statistics(p.rows.slice(3, -3));
  close(f.rmsDb, -9.0309, .001, '18 kHz RMS');
  for (const key of ['centroid', 'bass', 'rolloff85', 'shares', 'portions', 'pitch'])
    assert.equal(f[key], null, key);
});

test('Reprise retains PCM peaks and the dominant FFT bin for the same analysis row', () => {
  const samples = tone(4*N, 50, .5);
  const row = read(rate, samples).rows[5];
  assert.equal(row.wave.length, H/8);
  assert.equal(row.peakHz, 50*rate/N);
  const start = Math.round(row.start*rate);
  // Half a millisecond of PCM plus the interpolation endpoint.
  assert.deepEqual(row.lens, samples.slice(start, start + Math.ceil(rate/2000) + 1));
  for (let i = 0; i < H; i += 8) {
    const loudest = samples.subarray(start+i, start+i+8).reduce((a,b) => Math.abs(a) >= Math.abs(b) ? a : b);
    assert.equal(row.wave[i/8], Math.round(127*loudest));
  }
  const quiet = read(rate, new Float32Array(4*N)).rows[5];
  assert.equal(quiet.peakHz, null);
  assert.ok(quiet.wave.every(x => x === 0));
});

test('BPM spectrogram maps the same FFT peak to octave and linear frequency axes', () => {
  for (const bin of [10, 85, 700]) {
    const row = read(rate, tone(4*N, bin, .05)).rows[5];
    const hz = bin*rate/N;
    for (const [pixels, fraction] of [[row.spectrogram, Math.log2(hz/32)/9],
                                     [row.linearSpectrogram, (hz-32)/16352]]) {
      assert.equal(pixels.length, 288);
      const peak = pixels.indexOf(Math.max(...pixels));
      close(peak+.5, fraction*pixels.length, 1, 'frequency row');
    }
  }
});

test('BPM triangles follow nearby attack columns and preserve unmatched pulses', () => {
  const {beatColumn} = require('../reprise-profile.js');
  const rows = Array.from({length:20}, (_,i) => ({
    start:i/50, end:(i+1)/50, events:Number(i===5||i===9), spectrogram:new Uint8Array(288)
  }));
  close(beatColumn(rows,.14,.055),.11,1e-9,'earlier attack');
  close(beatColumn(rows,.16,.055),.19,1e-9,'later attack');
  assert.equal(beatColumn(rows,.26,.055),.26);
  assert.equal(beatColumn(rows,.14,.02),.14);
});

test('a loop bridges the measured tail without changing the file or counting it twice',()=>{
  const profile=read(rate,tone(rate*7,32,.3));
  const {loopWindow,anatomy,observedTime}=require('../reprise-profile');
  const joined=loopWindow(profile), original=profile.rows.length;
  for(const t of [0,.018,.06,.08,1.5,4.99]){
    const frame=anatomy(joined,observedTime(profile,t),5,-5.1);
    assert.ok(frame?.seconds>4.9 && frame.seconds<=5.001);
    assert.ok(frame.rows.every((row,i)=>!i||row.start===frame.rows[i-1].end));
    assert.equal(frame.rows.at(-1).wave,profile.rows.find(r=>r.wave===frame.rows.at(-1).wave).wave);
  }
  assert.equal(profile.rows[0].start,0);
  assert.equal(profile.rows.length,original);
  assert.equal(loopWindow(new Profile(rate,'live')),null);
});
