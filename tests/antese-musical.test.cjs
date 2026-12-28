const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Analysis = require('../antese-analysis.js');

function measure(rate, tones) {
  const samples = Float32Array.from({ length: Analysis.WINDOW_SIZE }, (_, i) =>
    tones.reduce((x, [hz, amplitude]) => x + amplitude * Math.sin(2 * Math.PI * hz * i / rate), 0));
  const analysis = new Analysis();
  analysis.push({ samples, sampleRate: rate, start: 0, source: 'fixture' });
  return analysis;
}

test('chroma conserves admitted FFT power, with C=0 and A=9 across octaves', () => {
  const analysis = measure(48000, [[1046.5, .2], [880, .4], [1760, .1]]);
  const { chroma } = analysis.frames[0];
  assert.ok(chroma instanceof Float64Array && chroma.length === 12);
  assert.ok(Math.abs(chroma[0] - .02) < .001);
  assert.ok(Math.abs(chroma[9] - .085) < .001);
  let admitted = 0;
  analysis.powers.forEach((power, bin) => {
    const hz = bin * analysis.binHz;
    if (hz >= 260 && hz < 4186) admitted += power;
  });
  assert.ok(Math.abs(chroma.reduce((sum, power) => sum + power, 0) - admitted) < 1e-12);
});

test('silence has zero chroma and high-rate bins respect the frequency resolution floor', () => {
  assert.deepEqual(measure(44100, []).frames[0].chroma, new Float64Array(12));
  const analysis = measure(96000, [[281.25, .7], [4500, .2]]);
  assert.ok(analysis.chromaFloorHz > 393 && analysis.chromaFloorHz < 395);
  assert.ok(analysis.frames[0].chroma.every(power => power < 1e-14));
});

test('sustain counts inclusive measured hop slots and starts separate runs after gaps', () => {
  const frames = [[0,-21],[512,-20],[1024,-12],[2560,-14],[3072,-Infinity]]
    .map(([center, level]) => ({center, db: [level]}));
  assert.deepEqual(Analysis.sustain(frames, 0, -20, 32768),
    { total: 3/64, longest: 2/64, current: 0, runs: 2 });
  assert.equal(Analysis.sustain(frames.slice(0,-1), 0, -20, 32768).current, 1/64);
});

test('observed beat history survives lost confidence, rejects stalls/gaps and expires on PCM time', () => {
  const host = {};
  new Function('window', 'AnteseAnalysis', fs.readFileSync(require.resolve('../antese-source.js'), 'utf8'))(host, Analysis);
  const source = new host.AnteseSource(16);
  source.switchTo('live', null);
  function tick(t, phase, confidence = .9, contiguousSince = 0) {
    source.analysis.frames = [{t, center: Math.round(t*48000), contiguousSince}];
    source.tick({ presentWebGL() {}, audioMode: 'live',
      rhythm: { beatPhase: phase, confidence, phaseConfidence: confidence, bpm: 120 } }, 16);
  }
  tick(.46,.92); tick(.51,.02);
  assert.ok(source.beatLog[0] >= .46 && source.beatLog[0] <= .51);
  tick(.52,.98,0); tick(.53,.99); tick(.54,.02);
  tick(.96,.92); tick(1.01,.02); tick(1.01,.95); tick(1.01,.01);
  assert.equal(source.beatTotal, 2);
  tick(1.46,.92); tick(1.51,.02,.9,72000);
  tick(2.46,.92); tick(3.51,.02);
  assert.equal(source.beatLog.length, 2);
  tick(65.2,.03,0);
  assert.deepEqual(source.beatLog, []);
  assert.equal(source.beatTotal, 2);
  source.switchTo('demo', null);
  assert.equal(source.beatTotal, 0);
});

test('beat intervals require uninterrupted phase evidence and retain alignment through eviction', () => {
  const host = {AntesePCM: {status: {state: 'live'}, subscribe() {}}};
  new Function('window', 'AnteseAnalysis', fs.readFileSync(require.resolve('../antese-source.js'), 'utf8'))(host, Analysis);
  const source = new host.AnteseSource(16);
  source.switchTo('live', null);
  let contiguousSince = 0;
  // 120 BPM observed at 10 Hz. Each beat wraps between two measured frames.
  for (let step = 1; step <= 45; step++) {
    const t = step / 10;
    if (step === 12) contiguousSince = Math.round(t * 48000);
    host.AntesePCM.status.state = step === 22 ? 'paused' : 'live';
    const confidence = step === 32 ? 0 : .95;
    source.analysis.frames = [{t, center: Math.round(t * 48000), contiguousSince}];
    const phase = step >= 36 && step <= 40 ? .4 : (step % 5) / 5;
    source.tick({presentWebGL() {}, audioMode: 'live',
      rhythm: {beatPhase: phase, confidence, phaseConfidence: confidence, bpm: 120}}, 16);
  }
  assert.deepEqual(source.beatLog, [.5, 1, 1.5, 2, 2.5, 3, 3.5, 4.5]);
  assert.deepEqual(source.beatLinks, [false, true, false, true, false, true, false, false]);
  source.analysis.latestCenter = 65.2;
  source.tick({presentWebGL() {}, audioMode: 'live'}, 16);
  assert.deepEqual(source.beatLog, [1.5, 2, 2.5, 3, 3.5, 4.5]);
  assert.deepEqual(source.beatLinks, [false, true, false, true, false, false]);
  assert.equal(source.beatTotal, 8);
  source.analysis.latestCenter = 65.6;
  source.tick({presentWebGL() {}, audioMode: 'live'}, 16);
  assert.deepEqual(source.beatLinks, [false, false, true, false, false]);
  source.reset();
  assert.deepEqual(source.beatLinks, []);
  assert.deepEqual(source.beatLog, []);
  assert.equal(source.beatTotal, 0);
});
