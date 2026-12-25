const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(require.resolve('../ink-sketches.js'), 'utf8');
const { inkIllustration, inkAnimalStance, inkPoseRandom } =
  vm.runInNewContext(`${source}\n({inkIllustration, inkAnimalStance, inkPoseRandom})`);
const animals = {
  pig: ['letters', 'piglet', 'boar'],
  horse: ['pony', 'stallion', 'gallop'],
  cow: ['calf', 'dairy', 'highland'],
  dog: ['hound', 'shepherd', 'dachshund', 'terrier'],
  cat: ['tabby', 'arched'],
};
const poses = ['dropped', 'swept', 'raised', 'hooked', 'flicked', 'curled'];

function draw(kind, variant, phase, options = {}) {
  let { seed = 314, ...artistOptions } = options;
  let draws = 0;
  const random = () => {
    draws++;
    return (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  };
  const parts = inkIllustration(kind, random, { variant, phase, skill: 0.5, ...artistOptions });
  const [body] = parts;
  return { parts, draws, body, tail: body.lines.slice(0, body.tailCount) };
}

function contains(polygon, [x, y]) {
  let inside = false;
  polygon.forEach(([a, b], i) => {
    const [c, d] = polygon[(i + 1) % polygon.length];
    if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) inside = !inside;
  });
  return inside;
}

test('Each full-bodied animal has six tail poses joined to the same rump', () => {
  for (const [kind, variants] of Object.entries(animals)) {
    for (const variant of variants) {
      const phase = 1.28;
      const regular = draw(kind, variant, phase);
      const shapes = new Set();
      for (const tailPose of poses) {
        const label = `${kind}/${variant}/${tailPose}`;
        const { parts, draws, body, tail } = draw(kind, variant, phase, { tailPose });
        const [[root, ...spine]] = tail;
        assert.equal(draws, regular.draws, label);
        assert.equal(parts.length, regular.parts.length, label);
        for (let i = 0; i < parts.length; i++) {
          assert.equal(parts[i].role, regular.parts[i].role, label);
          assert.deepEqual(parts[i].points, regular.parts[i].points, label);
          assert.deepEqual(parts[i].holes, regular.parts[i].holes, label);
        }
        assert.ok(body.points.some(([x, y]) => x === root[0] && y === root[1]), label);
        assert.ok(spine.every(point => point[0] > root[0] && !contains(body.points, point)), label);
        for (const line of tail.slice(1)) {
          assert.ok(spine.some(([x, y]) => x === line[0][0] && y === line[0][1]), label);
        }
        assert.ok(tail.flat(2).every(Number.isFinite), label);
        const low = Math.max(...parts.flatMap(part => part.points.map(([, y]) => y)));
        assert.ok(tail.every(line => line.every(([, y]) => y < low)), label);
        const fixed = draw(kind, variant, phase, { tailPose, error: 0.92 });
        assert.deepEqual(fixed.tail, tail, label);
        shapes.add(JSON.stringify(spine));
      }
      assert.equal(shapes.size, poses.length, variant);
    }
  }
});

test('Repeated stallions vary their tail strands, mane and face without changing the body', () => {
  const strandCounts = new Set();
  const tailLengths = new Set();
  const manes = new Set();
  const faces = new Set();
  const regular = draw('horse', 'stallion', 0);
  for (let i = 0; i < 40; i++) {
    const phase = i * 0.137;
    const render = () => draw('horse', 'stallion', phase, { tailPose: 'swept' });
    const { parts, tail, body, draws } = render();
    assert.equal(draws, regular.draws);
    assert.deepEqual(body.points, regular.body.points);
    assert.deepEqual(tail, render().tail);
    strandCounts.add(tail.length);
    tailLengths.add(tail[0].length);
    const mane = body.lines.slice(body.maneStart, body.maneStart + body.maneCount);
    const [[a, b], [c, d]] = body.points.slice(body.neckCount, body.neckCount + 2);
    assert.ok(mane.every(([[x, y]]) => x >= a && x <= c && Math.abs((x - a) * (d - b) - (y - b) * (c - a)) < 1e-8));
    manes.add(JSON.stringify(mane));
    faces.add(JSON.stringify(parts.find(part => part.role === 'head').lines));
  }
  assert.ok(strandCounts.size >= 4);
  assert.ok(tailLengths.size >= 2);
  assert.ok(manes.size >= 20);
  assert.ok(faces.size >= 20);
});

test('Short tufts stay on the coat and highland bangs clear both eyes', () => {
  for (const variant of ['highland', 'terrier', 'dachshund', 'shepherd', 'hound']) {
    for (let seed = 1; seed <= 44; seed++) {
      const { body, parts } = draw(variant === 'highland' ? 'cow' : 'dog', variant, seed * .13, { seed });
      for (const line of body.lines.slice(body.tailCount)) {
        assert.ok(line.every(point => contains(body.points, point)), variant);
      }
      if (variant !== 'highland') continue;
      const face = parts.find(p => p.role === 'head');
      const eyes = face.lines.slice(0, face.furFrom).filter(line => line.length > 30);
      assert.equal(eyes.length, 2);
      for (const tuft of face.lines.slice(face.furFrom)) {
        assert.ok(eyes.every(eye => tuft.every(point => !contains(eye, point))));
      }
    }
  }
});

function overlaps(first, second) {
  // Convex polygons overlap only if none of their edge normals separates them.
  return ![first, second].some(polygon => polygon.some(([x, y], i) => {
    const [nextX, nextY] = polygon[(i + 1) % polygon.length];
    const project = ([a, b]) => (nextY - y) * a - (nextX - x) * b;
    const a = first.map(project);
    const b = second.map(project);
    return Math.max(...a) <= Math.min(...b) || Math.max(...b) <= Math.min(...a);
  }));
}

test('Cow coats vary by drawing and retain their oval spots during corrections', () => {
  for (const [variant, max] of [['dairy', 7], ['calf', 5], ['highland', 0]]) {
    const counts = new Set();
    const centers = new Set();
    for (let i = 0; i < 40; i++) {
      const label = `${variant}/${i}`;
      const phase = i * 0.137;
      const seed = (314 + Math.imul(i, 0x9e3779b9)) >>> 0;
      const { parts, body } = draw('cow', variant, phase, { seed, error: 0.92 });
      const corrected = draw('cow', variant, phase, { seed, error: 0.92 * 0.27 });
      const spots = parts.filter(part => part.role === 'spot').map(part => part.points);
      assert.ok(spots.length >= Number(max > 0) && spots.length <= max, label);
      assert.deepEqual(Array.from(body.holes), Array.from(spots), label);
      assert.deepEqual(corrected.body.holes, body.holes, label);
      assert.deepEqual(corrected.parts.filter(part => part.role === 'spot').map(part => part.points), spots, label);
      inkAnimalStance('cow', parts, { headTilt: i % 2 ? 0.32 : -0.3 }, inkPoseRandom(seed));
      const face = parts.filter(p => ['head', 'muzzle'].includes(p.role));
      const jaw = Math.max(...face.flatMap(p => p.points.map(([x]) => x)));
      counts.add(spots.length);
      for (const [j, spot] of spots.entries()) {
        assert.deepEqual(spot, body.holes[j], label);
        assert.ok(spot.every(point => point[0] > jaw && contains(body.points, point)), label);
        assert.ok(spots.slice(0, j).every(previous => !overlaps(spot, previous)), label);
        // Recover the two axes even when the hand draws a tilted oval.
        const [x0, y0] = spot[0], [x1, y1] = spot[spot.length / 2];
        const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
        const [u, v] = spot[spot.length / 4];
        assert.ok(spot.every(([x, y], k) => {
          const t = k * Math.PI * 2 / spot.length;
          const dx = (x0 - cx) * Math.cos(t) + (u - cx) * Math.sin(t);
          const dy = (y0 - cy) * Math.cos(t) + (v - cy) * Math.sin(t);
          return Math.hypot(x - cx - dx, y - cy - dy) < 1e-8;
        }), label);
        centers.add([Math.round(cx / 8), Math.round(cy / 8)].join(','));
      }
    }
    if (max > 0) {
      assert.ok(counts.size >= 3, variant);
      assert.ok(centers.size >= 20, variant);
    }
  }
});
