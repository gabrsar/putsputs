const { test } = require('node:test');
const assert = require('node:assert/strict');
const AnteseAnalysis = require('../antese-analysis.js');

const { WINDOW_SIZE: size, HOP_SIZE: hop, levelClass } = AnteseAnalysis;
const half = size / 2;
const chunks = [73, 1024, 2, 4609, 541];

function close(actual, expected, tolerance, detail) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${detail}: ${actual} vs ${expected}`);
}

function wave(length, start, sampleRate, sample) {
  return Float32Array.from({ length }, (_, i) => sample((start + i) / sampleRate, start + i));
}

function feed(history, samples, sampleRate, start, source, sizes = chunks) {
  for (let cursor = 0, chunk = 0; cursor < samples.length; chunk++) {
    const end = cursor + sizes[chunk % sizes.length];
    history.push({ samples: samples.subarray(cursor, end), sampleRate, start: start + cursor, source });
    cursor = end;
  }
  return history;
}

function dftReference(samples, sampleRate) {
  const weights = Float64Array.from({ length: size }, (_, i) => Math.sin(Math.PI * i / size) ** 2);
  const normalizer = weights.reduce((total, w) => total + w * w, 0);
  const input = weights.map((w, i) => w * samples[i]);
  const powers = new Float64Array(half + 1);
  for (let k = 0; k <= half; k++) {
    const angle = 2 * Math.PI * k / size;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    let re = 0;
    let im = 0;
    let baseRe = 1;
    let baseIm = 0;
    for (const value of input) {
      re += value * baseRe;
      im += value * baseIm;
      const nextRe = cos * baseRe - sin * baseIm;
      baseIm = cos * baseIm + sin * baseRe;
      baseRe = nextRe;
    }
    const sided = k === 0 || k === half ? 1 : 2;
    powers[k] = sided * (re * re + im * im) / (size * normalizer);
  }
  const parseval = input.reduce((energy, value) => energy + value * value, 0) / normalizer;
  const reference = { powers, parseval, sum: 0, weighted: 0 };
  powers.forEach((power, i) => {
    const hz = i * sampleRate / size;
    if (hz >= 20 && hz <= Math.min(sampleRate / 2, 20000)) {
      reference.sum += power;
      reference.weighted += power * hz;
    }
  });
  return reference;
}

const sine = (hz, t) => Math.sin(2 * Math.PI * hz * t);

function confirmCounts(history) {
  history.counts.forEach((actual, band) => {
    const reference = new Uint32Array(32);
    for (const frame of history.frames) reference[levelClass(frame.db[band])]++;
    assert.deepEqual(actual, reference);
    assert.equal(actual.reduce((sum, count) => sum + count, 0), history.frames.length);
  });
}

test('16-second proof keeps winners, attack shares and linear energy shares in agreement', t => {
  const rate = 48000;
  const count = 1500;
  const start = -half;
  const samples = wave((count - 1) * hop + size, start, rate,
    (time, index) => 0.1 * sine(750, time) + (index >= 8 * rate && index < 9 * rate ? 0.4 * sine(3000, time) : 0));
  const history = feed(new AnteseAnalysis(), samples, rate, start, 'proof');
  assert.equal(history.frames.length, count);
  history.frames.forEach((frame, i) => assert.equal(frame.t, i * hop / rate));
  const wins = history.frames.filter(frame => frame.peak === 750).length;
  assert.equal(wins, 1404);
  assert.equal(history.frames.filter(frame => frame.peak === 3000).length, 96);
  const attack = history.frames[790];
  const solo = history.frames[100];
  const attackShare = attack.parts[2] / attack.total;
  close(attackShare, 16 / 17, 0.0005, '3000 Hz share in the attack');
  const totals = history.frames.reduce((sums, frame) => sums.map((sum, i) => sum + frame.parts[i]), [0, 0, 0]);
  const all = totals.reduce((a, b) => a + b, 0);
  close(totals[1] / all, 0.5, 0.0005, 'middle share over 16 s');
  close(totals[2] / all, 0.5, 0.0005, 'high share over 16 s');
  assert.deepEqual(solo.peaks.map(([hz]) => hz), [750]);
  assert.deepEqual(attack.peaks.map(([hz]) => hz), [750, 3000]);
  confirmCounts(history);
  t.diagnostic(`750 Hz wins ${wins}/${count}, 3000 Hz wins ${count - wins}/${count}.`);
  t.diagnostic(`Attack highs ${(100 * attackShare).toFixed(4)}%. Whole excerpt mids ${(100 * totals[1] / all).toFixed(4)}%, highs ${(100 * totals[2] / all).toFixed(4)}%.`);
});

test('persistence retains both levels and the rare transition classes', t => {
  const rate = 48000;
  const start = -half;
  const samples = wave(1499 * hop + size, start, rate,
    (time, index) => (index < 8 * rate ? 0.1 : 0.01) * sine(750, time));
  const history = feed(new AnteseAnalysis(), samples, rate, start, 'persistence');
  const histogram = new Uint32Array(32);
  for (const frame of history.frames) histogram[levelClass(10 * Math.log10(frame.parts[1]))]++;
  const loud = histogram[levelClass(-23)] / history.frames.length;
  const quiet = histogram[levelClass(-43)] / history.frames.length;
  close(loud, 0.5, 0.01, 'loud class occupancy');
  close(quiet, 0.5, 0.01, 'quiet class occupancy');
  assert.ok(histogram.filter(count => count > 0).length > 2);
  assert.ok(histogram.filter(count => count === 0).length > 0);
  assert.deepEqual([histogram[23], histogram[16], histogram[19]], [750, 747, 0]);
  // The step spreads beyond the narrower flower band. One more frame
  // crosses the lower edge of the loud class than for the entire midrange.
  const narrow = history.counts[history.edges.findIndex(hz => hz > 750) - 1];
  assert.deepEqual([narrow[23], narrow[16], narrow[19]], [749, 747, 0]);
  confirmCounts(history);
  t.diagnostic(`[-24, -21) ${(100 * loud).toFixed(2)}%, [-45, -42) ${(100 * quiet).toFixed(2)}%.`);
});

test('FFT at 44.1 kHz matches independent DFT and Parseval with irregular live packets', () => {
  const rate = 44100;
  const start = 127;
  const samples = wave(size + 38 * hop, start, rate, (time, index) =>
    0.21 + 0.31 * sine(750, time) + 0.19 * sine(2020, time) + 0.16 * sine(19000, time) +
    0.28 * sine(20450, time) + 0.29 * (index % 2 === 0 ? 1 : -1));
  const whole = feed(new AnteseAnalysis(), samples, rate, start, 'whole', [samples.length]);
  const split = feed(new AnteseAnalysis(), samples, rate, start, 'split');
  assert.deepEqual(split.frames, whole.frames);
  assert.equal(split.frames.length, 39);
  assert.equal(split.binHz, rate / size);
  assert.equal(split.frames[38].t, (start + half + 38 * hop) / rate);
  assert.equal(split.latestCenter, split.frames[38].t);
  const reference = dftReference(samples, rate);
  const first = split.frames[0];
  close(first.fullPower, reference.parseval, 1e-12, 'weighted time-domain Parseval');
  close(first.total, reference.sum, 1e-12, 'power in required domain');
  close(first.centroid, reference.weighted / reference.sum, 1e-7, 'power centroid');
  for (let band = 0; band < first.power.length; band++) {
    const low = split.edges[band];
    const high = split.edges[band + 1];
    const domainEnd = band === first.power.length - 1;
    const sum = reference.powers.reduce((total, value, i) => {
      const hz = i * rate / size;
      return hz >= low && (domainEnd ? hz <= high : hz < high) ? total + value : total;
    }, 0);
    close(first.power[band], sum, 1e-12, `power in [${low}, ${high})`);
  }
  assert.ok(split.edges.length >= 49 && split.edges.length <= 65);
  assert.ok(split.edges.includes(250) && split.edges.includes(2000));
  assert.deepEqual([split.edges[0], split.edges.at(-1)], [20, 20000]);
  confirmCounts(split);
});

test('classes include silence, exact edges and the top, and peaks report their configured floor', () => {
  assert.deepEqual([-Infinity, -91, -90, -87, -24, -3, -0.1, 0, 3].map(levelClass),
    [0, 0, 1, 2, 23, 30, 30, 31, 31]);
  const rate = 48000;
  const history = new AnteseAnalysis();
  for (const amplitude of [0, 0.0001, 0.1, 0.2, 2]) {
    const samples = wave(size, 0, rate, time => amplitude * sine(750, time));
    feed(history, samples, rate, 0, amplitude);
    const [frame] = history.frames;
    if (amplitude === 0) {
      assert.equal(frame.centroid, null);
      assert.equal(frame.peak, null);
      assert.equal(frame.total, 0);
      assert.ok(frame.db.every(value => value === -Infinity));
      assert.ok(history.counts.every(column => column[0] === 1));
    } else {
      close(frame.total, amplitude ** 2 / 2, 1e-7, `total at amplitude ${amplitude}`);
      close(frame.centroid, 750, 1e-7, 'centroid of isolated bin-centered tone');
      assert.equal(frame.peak, 750);
      if (amplitude >= 0.1) {
        assert.equal(frame.peaks.length, 1);
        assert.equal(frame.peaks[0][0], 750);
        close(frame.peaks[0][1], 10 * Math.log10(amplitude ** 2 / 3), 1e-6, 'unaggregated bin level');
      } else {
        assert.equal(frame.peaks.length, 0);
      }
    }
    if (amplitude === 0.1) history.testLevel = Math.max(...frame.db);
    if (amplitude === 0.2) close(Math.max(...frame.db) - history.testLevel, 6.0206, 1e-6, 'doubling amplitude');
    if (amplitude === 2) assert.ok(history.counts.some(column => column[31] === 1));
  }
});

test('bin centers on inner boundaries enter the next band, with inclusive Nyquist', () => {
  const rate = 32000;
  for (const [hz, lowerPart] of [[250, 0], [2000, 1]]) {
    const history = feed(new AnteseAnalysis(), wave(size, 0, rate, t => 0.2 * sine(hz, t)), rate, 0);
    const [frame] = history.frames;
    const boundary = history.edges.indexOf(hz);
    close(frame.parts[lowerPart] / frame.total, 1 / 6, 1e-7, 'left Hann sidelobe');
    close(frame.parts[lowerPart + 1] / frame.total, 5 / 6, 1e-7, 'exact boundary bin and right side');
    close(frame.power[boundary - 1] / frame.total, 1 / 6, 1e-7, 'left boundary band');
    close(frame.power[boundary] / frame.total, 5 / 6, 1e-7, 'right boundary band');
  }
  const history = feed(new AnteseAnalysis(), wave(size, 0, rate, (_, i) => (i % 2 ? -0.25 : 0.25)), rate, 0);
  const [frame] = history.frames;
  assert.equal(history.edges.at(-1), rate / 2);
  assert.equal(frame.peak, rate / 2);
  assert.deepEqual(frame.peaks.map(([hz]) => hz), [rate / 2]);
  close(frame.total, 0.0625, 1e-12, 'Nyquist contribution and its Hann sidelobe');
});

test('republication, missing packets and seek preserve valid intervals and frozen frames', () => {
  const rate = 44100;
  const history = new AnteseAnalysis();
  const initial = wave(size + 2 * hop, 0, rate, t => 0.1 * sine(750, t));
  feed(history, initial, rate, 0, 'session:1');
  assert.equal(history.frames.length, 3);
  const frozen = history.frames.slice();
  const stored = Array.from(frozen[2].db);
  history.push({ samples: initial, sampleRate: rate, start: 0, source: 'session:1' });
  history.push({ samples: new Float32Array(100), sampleRate: rate, start: initial.length + 123, source: 'session:1' });
  assert.deepEqual(history.frames, frozen);

  const resumedAt = initial.length + 223;
  const resumed = new Float32Array(size + hop);
  history.push({ samples: resumed, sampleRate: rate, start: resumedAt, source: 'session:1' });
  assert.equal(history.frames.length, 4);
  const newCenter = Math.ceil(resumedAt / hop) * hop + half;
  assert.equal(history.frames[3].center, newCenter);
  assert.equal(history.frames[3].total, 0);
  assert.deepEqual(Array.from(frozen[2].db), stored);

  const overlapStart = resumedAt + resumed.length - 256;
  const overlap = new Float32Array(2 * hop + 256);
  history.push({ samples: overlap, sampleRate: rate, start: overlapStart, source: 'session:1' });
  assert.equal(history.frames[4].center, newCenter + hop);
  assert.equal(history.frames[5].center, newCenter + 2 * hop);
  const invalid = new Float32Array(hop);
  invalid[0] = NaN;
  feed(history, invalid, rate, overlapStart + overlap.length, 'session:1');
  assert.equal(history.frames.length, 6);
  assert.equal(history.latestCenter, (newCenter + 3 * hop) / rate);
  confirmCounts(history);

  feed(history, initial, rate, 40, 'session:2');
  assert.equal(history.frames.length, 3);
  assert.equal(history.frames[0].center, 40 + half);
  feed(history, initial, 48000, 70, 'session:2');
  assert.equal(history.frames.length, 3);
  assert.equal(history.frames[0].center, 70 + half);
  confirmCounts(history);
});

test('bounded history removes exact votes, including when time advances over a long gap', () => {
  const rate = 44100;
  const history = new AnteseAnalysis({ seconds: 24 });
  const samples = wave(size + 1520 * hop, -half, rate, time => (time < 1 ? 0.05 : 0.1) * sine(750, time));
  feed(history, samples, rate, -half, 'history', [128 * hop]);
  const before = history.frames.slice();
  assert.equal(before.length, 1521);
  history.setSeconds(16);
  const cutoff = history.latestCenter - 16;
  assert.deepEqual(history.frames, before.filter(frame => frame.t > cutoff));
  assert.equal(history.frames.length, Math.ceil(16 * rate / hop));
  confirmCounts(history);
  history.setSeconds(100);
  assert.equal(history.seconds, 64);
  assert.equal(history.frames.length, Math.ceil(16 * rate / hop));
  assert.equal(before.length, 1521);
  feed(history, new Float32Array(120), rate, 150 * rate, 'history');
  assert.equal(history.frames.length, 0);
  assert.ok(history.latestCenter > 149);
  confirmCounts(history);
});

test('the same PCM timeline at 30 and 60 FPS ignores visual speed and repeated draws', () => {
  const source = require('node:fs').readFileSync(require.resolve('../antese-source.js'), 'utf8');
  const host = {};
  new Function('window', 'AnteseAnalysis', source)(host, AnteseAnalysis);
  function render(fps, speed) {
    const tap = new host.AnteseSource(16);
    const draw = { audioMode: 'demo', presentWebGL() {}, dt: speed / fps, analysisDt: 1 / fps };
    const checkpoints = [];
    for (let i = 0; i <= fps; i++) {
      draw.time = i * draw.dt;
      draw.analysisTime = i / fps;
      const live = tap.tick(draw, 16);
      tap.tick(draw, 16);
      if (i % (fps / 10) === 0) checkpoints.push([live.frames.length, live.frames.at(-1)?.center]);
    }
    tap.stop();
    return { checkpoints, frames: tap.analysis.frames, counts: tap.analysis.counts };
  }
  const slow = render(30, 0.25);
  assert.ok(slow.frames.length > 90);
  assert.deepEqual(render(60, 2), slow);
});

test('a rising sweep stays ordered, and a 4 s pulse train repeats on the same sample grid', () => {
  const rate = 48000;
  const sweep = wave(rate, 0, rate, t => 0.25 * Math.sin(2 * Math.PI * (250 * t + 1500 * t * t)));
  const history = feed(new AnteseAnalysis(), sweep, rate, 0, 'sweep');
  for (const [i, frame] of history.frames.entries()) {
    close(frame.peak, 250 + 3000 * frame.t, rate / size, 'sweep peak');
    if (i) assert.ok(frame.peak > history.frames[i - 1].peak);
  }
  const period = rate * 4;
  const repeat = wave(period * 3, 0, rate, (_, index) => {
    const t = (index % period) / rate;
    return t < 0.5 ? 0.3 * Math.exp(-12 * t) * sine(750, t) : 0;
  });
  feed(history, repeat, rate, 0, 'pulses');
  const n = period / hop;
  for (let i = n; i < history.frames.length; i++) {
    assert.deepEqual(history.frames[i].power, history.frames[i - n].power);
  }
});

test('constant and alternating PCM cannot create phantom in-band energy from FFT roundoff', () => {
  for (const rate of [44100, 48000]) {
    for (const pair of [[.25, .25], [.25, -.25], [0, .25]]) {
      const history = feed(new AnteseAnalysis(), wave(size + hop, 129, rate, (_, i) => pair[i % 2]), rate, 129);
      for (const frame of history.frames) {
        close(frame.fullPower, (pair[0] ** 2 + pair[1] ** 2) / 2, 1e-15, 'DC and Nyquist retained outside domain');
        assert.equal(frame.total, 0);
        assert.equal(frame.peak, null);
        assert.equal(frame.centroid, null);
        assert.deepEqual(frame.parts, [0, 0, 0]);
      }
    }
    const tiny = feed(new AnteseAnalysis(), wave(size, 0, rate, t => 1e-19 * sine(64 * rate / size, t)), rate, 0);
    assert.ok(tiny.frames[0].total > 0 && tiny.frames[0].total < 1e-35);
    assert.equal(tiny.frames[0].peak, 64 * rate / size);
  }
});

test('missing centers at the edges and across a media pause remain absent after resizing', () => {
  const h = new AnteseAnalysis(), rate = 48000;
  const add = (start, length) => h.push({ sampleRate: rate, start, source: 'same', samples: new Float32Array(length) });
  add(0, size + hop);
  assert.equal(h.missing, 0);
  h.interrupt();
  add(h.end, size - 1);
  assert.equal(h.frames.length, 2);
  assert.equal(h.missing, 7);
  add(h.end, 1);
  assert.equal(h.frames.length, 3);
  assert.equal(h.missing, 7);
  add(h.end + rate * 20, hop);
  assert.equal(h.frames.length, 0);
  assert.equal(h.missing, 1500);
  h.setSeconds(64);
  assert.equal(h.missing, 1500);
  add(h.end, size);
  assert.equal(h.frames.length, 2);
  assert.equal(h.missing, 1506);
});

test('a browser-suspended player retains history without claiming that PCM is still live', () => {
  let send;
  const host = { AntesePCM: { status: { state: 'live' }, subscribe(fn) { send=fn; } } };
  const code = require('node:fs').readFileSync(require.resolve('../antese-source.js'), 'utf8');
  new Function('window', 'AnteseAnalysis', code)(host, AnteseAnalysis);
  const source = new host.AnteseSource(16);
  const draw = () => source.tick({ presentWebGL() {}, audioMode: 'live' }, 16);
  const h = draw();
  const block = { start: 0, samples: new Float32Array(size), sampleRate: 48000 };
  send({ ...block, source: 'first' });
  const first = h.frames[0];
  assert.equal(source.label, 'AO VIVO · PCM');
  for (const [state, label] of [['paused', 'PCM PAUSADO'], ['waiting', 'AGUARDANDO PCM']]) {
    host.AntesePCM.status.state = state;
    assert.equal(draw(), h);
    assert.equal(source.label, label);
    assert.equal(h.frames.at(-1), first);
  }
  host.AntesePCM.status.state = 'live';
  send({ ...block, source: 'next', resumeOf: 'first' });
  assert.equal(draw(), h);
  assert.equal(source.label, 'AO VIVO · PCM');
  assert.equal(h.frames.length, 2);
  assert.equal(h.missing, 7);
});

test('Voltas never dates a second beat from a stalled PCM window or changes a finished cycle', () => {
  const host = {};
  const code = require('node:fs').readFileSync(require.resolve('../antese-source.js'), 'utf8');
  new Function('window', 'AnteseAnalysis', code)(host, AnteseAnalysis);
  const source = new host.AnteseSource(16);
  source.switchTo('live', null);
  function phase(t, beatPhase, bpm = 120, phaseConfidence = .9) {
    source.analysis.frames = [{ t, center: Math.round(t * 48000) }];
    source.tick({ presentWebGL() {}, audioMode: 'live', rhythm: { beatPhase, bpm, confidence: .9, phaseConfidence } }, 16);
  }
  for (let i = 1; i <= 5; i++) {
    phase(i / 2 - .03, .94);
    phase(i / 2, 0);
  }
  const complete = [.5, 1, 1.5, 2, 2.5];
  assert.deepEqual(source.beats, complete);
  for (const angle of [.99, .1, .95, .3]) phase(2.5, angle);
  phase(2.51, .91);
  phase(2.52, .15);
  assert.deepEqual(source.beats, complete);
  phase(2.95, .9, 115);
  phase(3, .01, 115);
  assert.deepEqual(source.beats.slice(0, 5), complete);
  assert.ok(source.beats.at(-1) > 2.95);
  phase(3.1, .2, 115, 0);
  assert.deepEqual(source.beats, []);
});
