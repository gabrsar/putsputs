const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {test} = require('node:test');
const {gunzipSync} = require('node:zlib');

const analysisWindow = {};
new Function('window', readFileSync(require.resolve('../preview-analysis.js'), 'utf8'))(analysisWindow);
const analysisBytes = gunzipSync(readFileSync(require.resolve('../assets/audio/pulso-v11-analysis.bin.gz')));
const analysisBuffer = Uint8Array.from(analysisBytes).buffer;
const loadAnalysis = () => new analysisWindow.PreviewAnalysis(analysisBuffer);
const drawPreset = new Function('p', 'a', 's', 'window', 'document', 'matchMedia',
  readFileSync(require.resolve('../presets/asas-de-luz.js'), 'utf8'));

function withoutAttack(analysis) {
  // The two loud frames at 14.333 and 14.417 sit between these packets.
  const start = 14.25;
  const end = 14.5;
  const before = analysis.read(start);
  const startBins = before.bins.slice();
  const startRms = before.rms;
  const after = analysis.read(end);
  const endBins = after.bins.slice();
  const endRms = after.rms;
  const lerp = (a, b, t) => a + (b - a) * t;
  return {
    fft: analysis.fft,
    read(time) {
      const packet = analysis.read(time);
      if (time <= start || time >= end) return packet;
      const progress = (time - start) / (end - start);
      return {
        ...packet,
        bins: startBins.map((value, bin) => lerp(value, endBins[bin], progress)),
        rms: lerp(startRms, endRms, progress)
      };
    }
  };
}

function createDemo(analysis = loadAnalysis()) {
  const s = {};
  const media = {currentTime: 0};
  const window = {PutsOnboarding: {active: true, demoMedia: media, analysis}};
  const document = {
    documentElement: {dataset: {intro: 'listening'}},
    createElement: () => ({getContext: () => null})
  };
  const noop = () => {};
  const p = {width: 960, height: 576, drawingContext: {
    save: noop, fillRect: noop, beginPath: noop, moveTo: noop, lineTo: noop,
    stroke: noop, arc: noop, fill: noop, restore: noop
  }};
  let stage, mesh, recorded;
  return (time, live) => {
    media.currentTime = time;
    drawPreset(p, {time, dt: 1 / 60, level: live.rms, waveform: live.wave}, s,
      window, document, () => ({matches: false}));
    if (!stage) {
      stage = s.stage;
      ({mesh, recorded} = stage);
      assert.ok(mesh instanceof Float32Array);
      assert.ok(recorded instanceof Float32Array);
    }
    const stride = stage.cols * stage.rows * 4;
    assert.strictEqual(s.stage, stage);
    assert.strictEqual(stage.mesh, mesh);
    assert.strictEqual(stage.recorded, recorded);
    assert.equal(mesh.length, 3 * stride);
    assert.equal(recorded.length, stride);
    assert.ok(mesh.every(Number.isFinite), `mesh at ${time}s`);
    assert.ok(recorded.every(Number.isFinite), `recorded attributes at ${time}s`);
    return {mesh: mesh.slice(), recorded: recorded.slice(), stride, cols: stage.cols};
  };
}

function vertex({mesh, stride}, index) {
  return {
    position: mesh.slice(index, index + 3),
    across: mesh[index + 3],
    along: mesh[stride + index + 3],
    light: mesh[2 * stride + index + 2],
    face: mesh[2 * stride + index + 3]
  };
}

test('the same vertices make the thread, peel from the mesh and take flight', () => {
  const source = loadAnalysis();
  const draw = createDemo();
  const at = time => draw(time, source.read(time));
  const wings = at(1.4);
  const thread = at(5.4);
  const fabric = at(15.1);
  const center = 4 * Math.floor(fabric.cols / 2);
  assert.equal(vertex(thread, center).across, 1, 'the first row is the thread');
  assert.equal(vertex(thread, center + 4 * fabric.cols).across, 0);
  assert.notDeepEqual(vertex(thread, center).position, vertex(wings, center).position);
  assert.notDeepEqual(vertex(fabric, center).position, vertex(thread, center).position);

  const shortened = new Set();
  let releasedDuringPeel = false;
  for (let frame = 0; frame <= 10; frame++) {
    const transition = at(15.4 + 0.1 * frame);
    let retainsFaces = false;
    let releasedPoints = false;
    for (let k = 4 * fabric.cols; k < fabric.stride - 4; k += 4) {
      const node = vertex(transition, k);
      const next = vertex(transition, k + 4);
      const column = (k / 4) % fabric.cols;
      if (column < fabric.cols - 1 && node.face > 0.5 && next.face > 0.5) {
        retainsFaces = true;
      }
      if (node.across > 0 && node.across < 1 && node.along > 0 && node.along < 1) {
        const woven = vertex(fabric, k);
        if (woven.across === 1 && woven.along === 1 && woven.face === 1) {
          shortened.add(k);
        }
      }
      const belowIndex = k + 4 * fabric.cols;
      const below = belowIndex < fabric.stride ? vertex(transition, belowIndex) : null;
      const connectedBelow = below && (below.along > 0 || below.face > 0);
      if (shortened.has(k) && node.across === 0 && node.along === 0 &&
          node.face === 0 && !connectedBelow && node.light > 0.12) {
        releasedPoints = true;
      }
    }
    releasedDuringPeel ||= retainsFaces && releasedPoints;
  }
  assert.ok(releasedDuringPeel, 'shortened bonds yield free, luminous vertices while faces remain elsewhere');

  const flight = at(17.8);
  for (let k = 0; k < flight.stride; k += 4) {
    const {across, along, face} = vertex(flight, k);
    assert.equal(across + along + face, 0, 'all connections have released');
  }
  assert.deepEqual(flight.recorded, fabric.recorded, 'flight preserves the recorded material');
});

test('removing one Pulso attack changes the relief and its points in flight', () => {
  const source = loadAnalysis();
  const original = createDemo();
  const control = createDemo(withoutAttack(loadAnalysis()));
  const at = time => {
    const live = source.read(time);
    return [original(time, live), control(time, live)];
  };
  for (const time of [1.4, 5.4, 13.9, 14.35]) at(time);
  const [relief, controlRelief] = at(15.1);
  let target = 0;
  const heightDifference = k => relief.recorded[k] - controlRelief.recorded[k];
  for (let k = 4; k < relief.stride; k += 4) {
    if (heightDifference(k) > heightDifference(target)) target = k;
  }
  const neighbor = target - 4 * relief.cols;
  const ridge = vertex(relief, target);
  const controlRidge = vertex(controlRelief, target);
  assert.ok(neighbor >= 0 && heightDifference(target) > 0.01, 'the attack records a higher peak');
  assert.ok(ridge.face > 0.9 && controlRidge.face > 0.9, 'both peaks belong to the woven surface');
  assert.ok(ridge.position[1] < controlRidge.position[1] - 0.01, 'the peak rises in the mesh');
  assert.deepEqual(vertex(relief, neighbor), vertex(controlRelief, neighbor));

  const [flight, controlFlight] = at(17.8);
  const point = vertex(flight, target);
  const controlPoint = vertex(controlFlight, target);
  const displacement = Math.hypot(...point.position.map((value, axis) => value - controlPoint.position[axis]));
  assert.ok(displacement > 0.01, 'the same vertex keeps a different trajectory after release');
  assert.ok(Math.abs(point.light - controlPoint.light) > 0.01, 'the same vertex has a different glow');
  for (const k of [neighbor - 4, neighbor, neighbor + 4]) {
    assert.deepEqual(vertex(flight, k), vertex(controlFlight, k), 'neighboring samples from before the attack are preserved');
  }
  assert.deepEqual(flight.recorded, relief.recorded);
  assert.deepEqual(controlFlight.recorded, controlRelief.recorded);
});
