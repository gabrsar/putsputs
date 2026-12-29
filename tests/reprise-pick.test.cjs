const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const { B } = require('../reprise-profile.js');

// The preset runs inside a per-frame host function. Exercise its actual picker
// with a synthetic shadow of the RG8 texture and no browser or GPU dependency.
const source = readFileSync(require.resolve('../presets/reprise.js'), 'utf8');
const start = source.indexOf('function pick(');
const end = source.indexOf(' return {mountains,pick', start);
assert.ok(start >= 0 && end > start);
const picker = new Function('pixels', 'counts', 'fraction', 'measuredRows', 'B',
  'return ' + source.slice(start, end));

function relief(points, fraction = 0) {
  const pixels = new Uint8Array(64 * B * 2);
  const counts = new Uint8Array(64);
  for (const [row, bin, amplitude] of points) {
    pixels[2 * (B * row + bin)] = amplitude;
    counts[row] = 1;
  }
  return picker(pixels, counts, fraction, 64, B);
}

test('a smoothed foreground peak leaves the 235–256 Hz ridge visible behind it', () => {
  const pick = relief([[63, 30, 255], [31, 23, 170]]);
  const u = .028 + .83 * 30.5 / B;
  const age = pick(u, .5683320096385537, x => Math.floor(x * B));
  assert.equal(age, .5);
  assert.equal(Math.floor(B * (u - .028 - .212 * age) / (.83 * (1 - .16 * age))), 23);
  assert.equal(pick(u, .7), 0);
});

function checkEdge(pick, axis, x, height, age) {
  const scale = 1 - .16 * age;
  const u = .028 + .83 * x * scale + .212 * age;
  const y = .935 - .47 * age - .425 * height * scale;
  assert.equal(pick(u, y + 1e-7, axis), age, 'just below the visible edge');
  assert.equal(pick(u, y - 1e-7, axis), 0, 'just above the visible edge');
}

for (const [name, octaves, linear, offset = 0] of [
  ['octaves', 1, 0], ['linear', 0, 1], ['bass', 2.25, 0], ['transition', 1.125, .5],
  ['zoom centered on the selected band', 3, 0, .78], ['zoom on the linear scale', 0, 3, .04],
]) {
  test(name + ' interpolates between projected triangle vertices as rows move', () => {
    const pick = relief([[31, 30, 255]], .375);
    const project = k => octaves * k / 360 + linear * (2 ** (k / 40) - 1) / 511 - offset;
    // Column 150 samples bin 30 with weights .5, 0, .78. Column 151
    // uses .7, 0, .58. Filter each first, then interpolate in screen space.
    const x = .63 * project(150) + .37 * project(151);
    checkEdge(pick, { octaves, linear, offset }, x, .63 * .4516 + .37 * .5196, 32.375 / 64);
  });
}

test('picking follows the displayed phase until the next measured slice arrives', () => {
  const pick = relief([[31, 30, 255]], 1.125);
  checkEdge(pick, { octaves: 1, linear: 0 }, 150 / 360, .4516, 33.125 / 64);
});

test('texture taps clamp to the first and last bins and bass stops at 512 Hz', () => {
  const pick = relief([[31, 0, 255], [31, 71, 255], [31, 31, 255]]);
  for (const x of [0, 1]) checkEdge(pick, { octaves: 1, linear: 0 }, x, .9516, .5);
  checkEdge(pick, { octaves: 2.25, linear: 0 }, 1, .4516, .5);
});
