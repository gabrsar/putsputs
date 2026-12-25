const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(require.resolve('../ink-sketches.js'), 'utf8');
const { inkArtist, inkSketchShape, inkSketchFigure, inkSketchArea } = vm.runInNewContext(
  `${source}\n;({ inkArtist, inkSketchShape, inkSketchFigure, inkSketchArea })`
);

const animals = {
  bird: { variants: ['songbird', 'swallow', 'duck'], moving: [1], joins: [[1, 0]] },
  fish: { variants: ['perch', 'minnow', 'angelfish'], moving: [1], joins: [[1, 0], [2, 0]] },
  butterfly: { variants: ['roundwing', 'swallowtail', 'commas'], moving: [0], joins: [] },
  snail: { variants: ['dome', 'spire', 'flat-coil'], moving: [0, 1], joins: [[0, 2]] },
};

function rng(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

function artistFor(seed, variant, error) {
  return Object.assign(inkArtist(rng(seed ^ 23), 0.45, 0.6), { variant, error });
}

function contains(polygon, [x, y]) {
  let inside = false;
  polygon.forEach(([u, v], i) => {
    const [p, q] = polygon[(i + 1) % polygon.length];
    if ((v > y) !== (q > y) && x < u + (p - u) * (y - v) / (q - v)) inside = !inside;
  });
  return inside;
}

function touches(polygon, [x, y]) {
  return polygon.some(([u, v], i) => {
    const [p, q] = polygon[(i + 1) % polygon.length];
    const dx = p - u;
    const dy = q - v;
    const projection = (x - u) * dx + (y - v) * dy;
    return Math.abs((x - u) * dy - (y - v) * dx) < 1e-8 && projection >= -1e-8 &&
      projection <= dx * dx + dy * dy + 1e-8;
  });
}

test('Small animals have distinct seeded variants and connected inkable parts', () => {
  for (const [kind, { variants, joins }] of Object.entries(animals)) {
    const silhouettes = new Set();
    for (const variant of variants) {
      for (const seed of [7, 275, 2500, 2671]) {
        for (const error of [-1, 0, 1]) {
          const label = `${kind} ${variant} seed ${seed}, error ${error}`;
          const artist = artistFor(seed, variant, error);
          const parts = inkSketchShape(kind, rng(seed), artist);
          assert.equal(artist.variant, variant);
          for (const { points, holes } of parts) {
            assert.ok(inkSketchArea(points) > holes.reduce((sum, hole) => sum + inkSketchArea(hole), 0), label);
            assert.ok(holes.every(hole => hole.every(point => contains(points, point))), label);
            assert.ok(holes.every(hole => parts.some(p => JSON.stringify(p.points) === JSON.stringify(hole))), label);
          }
          for (const [feature, body] of joins) {
            const seam = parts[feature].points;
            assert.ok([seam[0], seam.at(-1)].every(point => touches(parts[body].points, point)), label);
          }
          if (kind === 'butterfly') {
            const body = parts.at(-1).points;
            for (const wing of parts.slice(0, -1)) {
              assert.ok([wing.points[0], wing.points.at(-1)].every(point => touches(body, point)), label);
            }
          }
          if (seed === 7 && error === 0) silhouettes.add(JSON.stringify(parts.map(part => part.points)));
          const figure = inkSketchFigure(kind, 84600, rng(seed), artistFor(seed, variant, error));
          assert.equal(figure.artist.variant, variant);
          assert.ok(Math.abs(figure.parts.reduce((sum, part) => sum + part.area, 0) - figure.area) < 1e-8, label);
        }
      }
    }
    assert.equal(silhouettes.size, variants.length, kind);
  }
});

test('Anatomical proportions move in two directions without shifting the other parts', () => {
  for (const [kind, { variants, moving }] of Object.entries(animals)) {
    for (const variant of variants) {
      const seed = 710;
      const draw = error => inkSketchShape(kind, rng(seed), artistFor(seed, variant, error));
      const regular = draw(0);
      const compact = draw(-1);
      const extended = draw(1);
      assert.deepEqual(regular, draw(0));
      assert.deepEqual(extended, draw(1));
      for (const [i, part] of regular.entries()) {
        if (moving.includes(i)) {
          assert.ok(inkSketchArea(compact[i].points) < inkSketchArea(part.points), variant);
          assert.ok(inkSketchArea(part.points) < inkSketchArea(extended[i].points), variant);
        } else {
          assert.deepEqual(compact[i], part, variant);
          assert.deepEqual(extended[i], part, variant);
        }
      }
    }
  }
});
