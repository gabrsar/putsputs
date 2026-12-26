const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../app.js'), 'utf8');
const start = source.indexOf('const syntheticKicks =');
const end = source.indexOf('function analyseAudio(', start);
assert.ok(start >= 0 && end > start);
const fill = vm.runInNewContext(source.slice(start, end) + '\nfillSyntheticSignal');
const beatSeconds = 60 / 124;
function sample(beat) {
  const spectrum = new Float32Array(1024);
  const waveform = new Float32Array(2048);
  fill(beat * beatSeconds, 48000 / 2048, spectrum, waveform);
  return { spectrum, waveform };
}
function energy(values, lo, hi) {
  return values.slice(lo, hi).reduce((sum, x) => sum + x * x, 0);
}
test('silent analysis produces finite deterministic arrays', () => {
  const a = sample(3.125), b = sample(3.125);
  assert.deepEqual(a, b);
  assert.ok([...a.spectrum, ...a.waveform].every(Number.isFinite));
});
test('kick, snare and hats vary across the phrase', () => {
  const kick = sample(.04), snare = sample(1.04), offbeat = sample(.54);
  assert.ok(energy(kick.spectrum, 0, 5) > energy(offbeat.spectrum, 0, 5));
  assert.ok(energy(snare.spectrum, 30, 150) > energy(kick.spectrum, 30, 150));
  assert.ok(energy(offbeat.spectrum, 180, 400) > 0);
  assert.notDeepEqual(sample(2.04).spectrum, sample(6.04).spectrum);
  assert.notDeepEqual(sample(12.8).spectrum, sample(13.05).spectrum);
});
test('successive four-bar sections change kick patterns and switch to half time', () => {
  const kicks = [0,16,32,48].map(first => Array.from({length:16},(_,i) =>
    energy(sample(first + i / 4 + .04).spectrum,0,5) > .13 ? 1 : 0).join(''));
  assert.equal(new Set(kicks).size,4);
  const mids = beat => energy(sample(beat).spectrum,30,150);
  assert.ok(mids(33.04) < mids(1.04) * .1);
  assert.ok(mids(34.04) > mids(33.04) * 5);
});
