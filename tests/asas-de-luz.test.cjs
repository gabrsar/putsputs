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
  // The two loud frames at 7.667 and 7.750 sit between these packets.
  const start = 91 / 12;
  const end = 94 / 12;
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
  return (time, live, presetParams) => {
    media.currentTime = time;
    drawPreset(p, {time, dt: 1 / 60, level: live.rms, waveform: live.wave, presetParams}, s,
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
    return {mesh: mesh.slice(), recorded: recorded.slice(), stride, cols: stage.cols, rows: stage.rows, config: {...stage.config}};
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

test('spectrum slices recede, stitch from back to front and unfold into the wings', () => {
  const source = loadAnalysis(), draw = createDemo();
  const at = time => draw(time, source.read(time));
  const stack = at(5), transition = at(6.3), fabric = at(7.65);
  const index = j => 4 * (j * stack.cols + Math.floor(stack.cols / 2));
  const far = index(96), near = index(148);
  assert.ok(vertex(stack, far).position[2] > vertex(stack, near).position[2] + 1);
  for (const k of [far, near]) {
    assert.equal(vertex(stack, k).across + vertex(stack, k).along + vertex(stack, k).face, 0);
    assert.equal(vertex(fabric, k).face, 1);
  }
  assert.ok(vertex(transition, far).face > .5);
  assert.equal(vertex(transition, near).across, 0);
  const gathering = at(11.4), wings = at(13.4);
  assert.ok(vertex(gathering, index(6)).across > 0 && vertex(gathering, index(6)).across < 1);
  assert.equal(vertex(wings, index(6)).across, 0);
  assert.equal(vertex(wings, far).across, 1);
  assert.equal(vertex(wings, far).along + vertex(wings, far).face, 0);
  assert.notDeepEqual(vertex(wings, far).position, vertex(fabric, far).position);
});

test('the same electrode colors a new point before its row cools into the terrain', () => {
  const source = loadAnalysis(), draw = createDemo();
  const at = time => draw(time, source.read(time));
  const rgb = (frame, age) => {
    const row = frame.rows - 1 - age;
    const k = frame.stride + 4 * (frame.cols * row + 101);
    return frame.mesh.slice(k,k+3);
  };
  const spectrum = rgb(at(5),0);
  const fresh = rgb(at(7.5),0);
  assert.deepEqual(fresh,spectrum);
  const settled = at(7.5 + 6 / 16.8);
  assert.deepEqual(rgb(settled,6),spectrum);
  const cooled = at(7.5 + 36 / 16.8);
  const old = rgb(cooled,36);
  assert.ok(old[2] > old[0] && old[0] < fresh[0] * .5);
  assert.deepEqual(rgb(cooled,0),spectrum,'the next point still comes from the analyzer');
});

test('the wing threads shorten, then release their points into flight', () => {
  const source = loadAnalysis(), draw = createDemo();
  const at = time => draw(time, source.read(time));
  const wings = at(15.14), shortened = new Set();
  let releasedDuringPeel = false;
  for (let frame = 0; frame <= 10; frame++) {
    const transition = at(15.4 + 0.1 * frame);
    let retainsThreads = false, releasedPoints = false;
    for (let k = 0; k < wings.stride; k += 4) {
      const node = vertex(transition, k);
      assert.equal(node.along + node.face, 0);
      if (node.across === 1) retainsThreads = true;
      if (node.across > 0 && node.across < 1 && vertex(wings, k).across === 1) shortened.add(k);
      if (shortened.has(k) && node.across === 0 && node.light > .12) releasedPoints = true;
    }
    releasedDuringPeel ||= retainsThreads && releasedPoints;
  }
  assert.ok(releasedDuringPeel);
  const flight = at(17.8);
  for (let k = 0; k < flight.stride; k += 4) {
    const {across, along, face} = vertex(flight, k);
    assert.equal(across + along + face, 0, 'all connections have released');
  }
  assert.deepEqual(flight.recorded, wings.recorded, 'flight preserves the recorded material');
});

test('removing one Pulso attack changes the relief and its points in flight', () => {
  const source = loadAnalysis();
  const original = createDemo();
  const control = createDemo(withoutAttack(loadAnalysis()));
  const at = time => {
    const live = source.read(time);
    return [original(time, live), control(time, live)];
  };
  for (const time of [1.4, 5.4, 7.3, 7.7]) at(time);
  const [relief, controlRelief] = at(9);
  let target = 0;
  const heightDifference = k => relief.recorded[k] - controlRelief.recorded[k];
  for (let k = 4; k < relief.stride; k += 4) {
    if (heightDifference(k) > heightDifference(target)) target = k;
  }
  // Compare against the sample immediately before the edited audio window.
  const birth = 7.5, rate = relief.config.terrainRate;
  const prior = Math.floor((91 / 12 - birth) * rate);
  const last = Math.floor((9 - birth) * rate);
  const row = 4 * relief.cols;
  const neighbor = (relief.rows - 1 - last + prior) * row + target % row;
  assert.ok(neighbor < target);
  const ridge = vertex(relief, target);
  const controlRidge = vertex(controlRelief, target);
  assert.ok(neighbor >= 0 && heightDifference(target) > 0.01, 'the attack records a higher peak');
  assert.ok(ridge.face > 0.9 && controlRidge.face > 0.9, 'both peaks belong to the woven surface');
  assert.ok(ridge.position[1] < controlRidge.position[1] - 0.01, 'the peak rises in the mesh');
  assert.deepEqual(vertex(relief, neighbor), vertex(controlRelief, neighbor));

  const [archive, controlArchive] = at(15.14);
  const moved = (Math.floor((15.14 - birth) * rate) - last) * row;
  target -= moved;
  const [flight, controlFlight] = at(18);
  const point = vertex(flight, target);
  const controlPoint = vertex(controlFlight, target);
  const displacement = Math.hypot(...point.position.map((value, axis) => value - controlPoint.position[axis]));
  assert.ok(displacement > 0.01, 'the same vertex keeps a different trajectory after release');
  assert.ok(Math.abs(point.light - controlPoint.light) > 0.01, 'the same vertex has a different glow');
  for (const k of [neighbor - moved - 4, neighbor - moved, neighbor - moved + 4]) {
    assert.deepEqual(vertex(flight, k), vertex(controlFlight, k), 'neighboring samples from before the attack are preserved');
  }
  assert.deepEqual(flight.recorded, archive.recorded);
  assert.deepEqual(controlFlight.recorded, controlArchive.recorded);
});

test('a delayed attack moves the silk at the time of the sound and travels along it', () => {
  const source = loadAnalysis();
  const pulse = at => createDemo({
    fft: source.fft,
    read(time) {
      return {sampleRate: source.sampleRate, bins: new Float32Array(source.bins),
        rms: time >= at && time < at + .1 ? .48 : .08};
    }
  });
  const early = pulse(13), late = pulse(13.3), control = pulse(Infinity);
  for (const time of [12.94, 13.07, 13.24, 13.37, 14.5]) {
    const live = source.read(time);
    const {mesh, cols} = control(time, live);
    const distance = draw => {
      const hit = draw(time, live).mesh;
      let travel = 0;
      for (let k = 0; k < 4 * cols; k += 4) {
        const y = data => data[k + 1] / (1 + data[k + 2]);
        travel = Math.max(travel, Math.abs(y(hit) - y(mesh)));
      }
      return travel;
    };
    const a = distance(early), b = distance(late);
    if (time === 12.94 || time === 14.5) assert.equal(a + b, 0);
    if (time === 13.07 || time === 13.24) {
      assert.ok(a > .055, 'the fold moves and keeps travelling after the attack');
      assert.equal(b, 0);
    }
    if (time === 13.37) assert.ok(b > .055);
  }
});

test('a contracted bar ends at the exact terrain vertex, including its depth', () => {
  const source = loadAnalysis(), draw = createDemo();
  const before = draw(7.49999, source.read(7.49999));
  const after = draw(7.5, source.read(7.5));
  const row = before.cols * 4;
  assert.deepEqual(before.recorded.slice(row), after.recorded.slice(0, -row));
  for (let k = row; k < before.stride; k += 4) {
    if (!before.recorded[k+3]) continue;
    const a = vertex(before, k), b = vertex(after, k - row);
    for (let axis = 0; axis < 3; axis++) assert.ok(Math.abs(a.position[axis]-b.position[axis]) < .001);
    // Links already forming at the boundary advance by another 10 µs.
    for (const key of ['across','along','face','light']) assert.ok(Math.abs(a[key]-b[key]) < .001, key);
  }
});

test('rows born on both sides of the morph follow one uninterrupted generation front', () => {
  const source = loadAnalysis(), draw = createDemo(), rate = 16.8;
  const at = time => draw(time, source.read(time));
  // The last three slices of the analyzer are still arriving when
  // the first post-morph slice reaches the front.
  const first = at(7.5 + .06), row = 4 * first.cols;
  for (let n = 0; n < 4; n++) {
    const point = vertex(first, first.stride - (n+1)*row + 4*64);
    assert.equal(point.across + point.along + point.face, 0);
  }
  const later = at(7.5 + .06 + 10/rate);
  assert.deepEqual(later.recorded.slice(0,-10*row),first.recorded.slice(10*row));
  for (let n = 0; n < 4; n++) {
    const point = vertex(later, later.stride - (n+11)*row + 4*64);
    assert.equal(point.across + point.along + point.face, 3);
  }
  for (let k=0; k<first.stride; k+=row) {
    if (!first.recorded[k+3]) assert.equal(vertex(first,k+4*64).face,0,'no fabricated rows at the horizon');
  }
});

test('the same sparks rebuild the live analyzer, then the next lap records new audio', () => {
  const source = loadAnalysis(), draw = createDemo();
  const full = createDemo({fft:source.fft,read(time) {
    const packet=source.read(time);
    return {...packet,bins:new Float32Array(packet.bins.length).fill(196)};
  }});
  const live=source.read(29.8);
  const actual=draw(29.8,live), saturated=full(29.8,live);
  const cell = (f,i,j) => vertex(f,4*(j*f.cols+i));
  // Four by eight particles fill one fluorescent segment. The music
  // changes the current through it without moving the landed particles.
  const top = cell(actual,60,155), hot=cell(saturated,60,155);
  assert.deepEqual(top.position,hot.position);
  assert.ok(hot.light>top.light+.2);
  assert.ok(cell(actual,20,0).light>.2);
  assert.ok(cell(actual,20,0).position[0]<cell(actual,100,0).position[0]);
  const next=draw(36.5,source.read(36.5));
  const shifted=createDemo({fft:source.fft,read:t=>source.read(t+30)});
  assert.deepEqual(next.recorded,shifted(6.5,source.read(36.5)).recorded);
  assert.notDeepEqual(next.recorded,draw(6.5,source.read(6.5)).recorded);
});

test('different frequencies at equal level move the summit across the terrain', () => {
  const source = loadAnalysis();
  function summit(bin) {
    const bins = new Float32Array(source.bins);
    bins.fill(220, bin, bin + 6);
    const draw = createDemo({
      fft: source.fft,
      read: () => ({sampleRate: source.sampleRate, bins, rms: .36})
    });
    const {recorded, cols} = draw(10, source.read(10));
    let highest = 0;
    for (let i = 1; i < cols; i++) {
      if (recorded[i * 4] > recorded[highest * 4]) highest = i;
    }
    return highest / (cols - 1);
  }
  assert.ok(summit(86) - summit(9) > .25);
});

test('the analyzer captures real history at 16.8 Hz and the first ridge already has depth', () => {
  const source = loadAnalysis(), draw = createDemo();
  const at = time => draw(time, source.read(time));
  const count = ({recorded, cols}) => {
    let total = 0;
    for (let k = 3; k < recorded.length; k += 4 * cols) if (recorded[k]) total++;
    return total;
  };
  const stack = at(5.4), seam = at(7.5);
  assert.equal(count(stack), 91);
  assert.equal(count(seam), 127);
  assert.equal(count(at(7.5 + 1 / 16.8 - .001)), 127);
  const next = at(7.5 + 1 / 16.8);
  assert.equal(count(next), 128);
  const row = next.cols * 4;
  assert.deepEqual(next.recorded.slice(0, -row), seam.recorded.slice(row));
  const terrain = at(8);
  const center = Math.floor(terrain.cols / 2) * 4;
  const far = vertex(terrain, center + 64 * row);
  const near = vertex(terrain, center + 148 * row);
  assert.equal(far.face, 1);
  assert.equal(near.face, 1);
  assert.ok(far.position[2] - near.position[2] > 1.7);
  assert.equal(count(at(11)), 160);
});

test('free points travel toward the line and stay lit for three to six segments after landing', () => {
  const source = loadAnalysis(), draw = createDemo();
  const rate = 16.8, born = 7.5 + 36 / rate;
  function track(age, settings) {
    const time = born + age, frame = draw(time, source.read(time), settings);
    const row = frame.rows - 1 - Math.floor(age * rate);
    const at = 4 * (row * frame.cols + Math.floor(frame.cols / 2));
    return vertex(frame, at);
  }
  const wave = track(.10), point = track(.356), thread = track(.386), surface = track(.53);
  assert.equal(wave.across + wave.along + wave.face, 0);
  assert.ok(wave.light > .12);
  assert.ok(wave.position[1] > point.position[1]);
  assert.equal(point.across + point.along + point.face, 0);
  assert.ok(point.light > .5);
  assert.ok(thread.across > 0 && thread.along === 0 && thread.face === 0);
  assert.equal(surface.across + surface.along + surface.face, 3);
  const hot = n => ({nodeHoldMin:n,nodeHoldMax:n});
  for (const n of [3, 6]) {
    const lit = .356 + (n - 1.2) / rate, cold = .356 + n / rate;
    assert.ok(track(lit, hot(n)).light > track(lit, {nodeLight:0}).light + .2);
    assert.equal(track(cold, hot(n)).light, track(cold, {nodeLight:0}).light);
  }
});

test('the fog hides distant geometry without changing the recorded relief', () => {
  const source = loadAnalysis(), draw = createDemo();
  const at = strength => draw(10, source.read(10), {fogStrength:strength});
  const fog = at(1), clear = at(0);
  assert.deepEqual(fog.recorded, clear.recorded);
  const color = (frame, row) => frame.mesh[frame.stride + 4 * (row * frame.cols + 64) + 2];
  assert.equal(color(fog, 0), 0);
  assert.ok(color(clear, 0) > .3);
  assert.equal(color(fog, 135), color(clear, 135));
});

test('the inspector can change rate, spectral resolution and strand count without a new stage', () => {
  const source = loadAnalysis(), draw = createDemo();
  const at = opts => draw(12, source.read(12), opts);
  const base = at();
  assert.equal(base.config.terrainBands, 56);
  assert.equal(base.config.terrainRate, 16.8);
  for(const [terrainBands,terrainRate,wingStrands] of [[14,8.4,12],[96,25.2,80]]){
    const opts = {terrainBands,terrainRate,wingStrands};
    assert.notDeepEqual(at(opts).recorded,base.recorded);
    const silk = draw(13, source.read(13), opts);
    let lit = 0;
    for(let j=0;j<silk.rows;j++)if(silk.mesh[j*silk.cols*4+3])lit++;
    assert.equal(lit,wingStrands);
  }
  assert.deepEqual(at().recorded,base.recorded);
});

test('the release travels front to back and every row has a free luminous interval', () => {
  const source = loadAnalysis(), draw = createDemo();
  const at = time => draw(time, source.read(time));
  const frame = at(15.83), row = frame.cols * 4;
  const center = Math.floor(frame.cols / 2) * 4;
  const rear = vertex(frame, center + 4 * row);
  const front = vertex(frame, center + 144 * row);
  assert.equal(rear.across, 1);
  assert.equal(front.across + front.along + front.face, 0);
  const free = new Set();
  for (let step = 0; step < 40; step++) {
    const f = at(15.4 + step / 25);
    for (let k = 0; k < f.stride; k += 4) {
      const links = f.mesh[k+3] + f.mesh[f.stride+k+3] + f.mesh[2*f.stride+k+3];
      const next = k + row;
      if (links || (next < f.stride && (f.mesh[f.stride+next+3] || f.mesh[2*f.stride+next+3]))) continue;
      if (f.mesh[2*f.stride+k+2] > .12) free.add(k);
    }
  }
  assert.equal(free.size, frame.stride / 4);
  const end = at(17.2);
  assert.deepEqual(end.recorded, frame.recorded);
  for (let k = 3; k < end.mesh.length; k += 4) assert.equal(end.mesh[k], 0);
});

test('seeking backwards rebuilds the same captured rows and visible terrain', () => {
  const source = loadAnalysis(), draw = createDemo();
  const at = time => draw(time, source.read(time));
  for (let t = 0; t < 6.4; t += .08) at(t);
  const early = at(6.42);
  at(17.9);
  const replay = at(6.42);
  assert.deepEqual(replay.recorded, early.recorded);
  assert.deepEqual(replay.mesh, early.mesh);
});

test('the inspector and standalone preset agree, including zero settings and both limits', () => {
  require('../preset-details.js');
  const fields = PresetDetails.fieldsFor('file:presets/asas-de-luz.js');
  const source = loadAnalysis(), draw = createDemo();
  const {config} = draw(1, source.read(1));
  const defaults = Object.fromEntries(Object.entries(config).filter(([, v]) => typeof v === 'number'));
  const settings = key => Object.fromEntries(fields.map(field => [field.name, field[key]]));
  assert.deepEqual(settings('value'), defaults);
  for (const key of ['min', 'max']) {
    const options = settings(key);
    for (const time of [1.4, 6.4, 12, 15.91, 17.8]) {
      const frame = draw(time, source.read(time), options);
      for (const field of fields) assert.equal(frame.config[field.name], field[key]);
    }
  }
});
