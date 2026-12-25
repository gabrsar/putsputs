const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = ['ink-sketches.js', 'ink-sheet.js']
  .map(file => fs.readFileSync(require.resolve('../' + file), 'utf8')).join('\n');
const { inkArtist, inkSketchFigure, inkSketchThemes, inkSceneLayout, inkSceneNames, inkSolid } =
  vm.runInNewContext(source + '\n;({inkArtist, inkSketchFigure, inkSketchThemes, inkSceneLayout, inkSceneNames, inkSolid})');

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let mixed = Math.imul(seed ^ (seed >>> 15), seed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

function contains(points, [x, y]) {
  let inside = false;
  for (let index = 0; index < points.length; index++) {
    const [u, v] = points[index];
    const [p, q] = points[(index + 1) % points.length];
    if ((v > y) !== (q > y) && x < u + (p - u) * (y - v) / (q - v)) inside = !inside;
  }
  return inside;
}

function heightsAt(points, x) {
  const heights = [];
  for (let index = 0; index < points.length; index++) {
    const [u, v] = points[index];
    const [p, q] = points[(index + 1) % points.length];
    if ((u > x) !== (p > x)) heights.push(v + (q - v) * (x - u) / (p - u));
  }
  return heights;
}

test('Deformed houses have internal windows, connected eaves and a door on the base', () => {
  for (const skill of [0, .5, 1]) {
    for (let seed = 0; seed < 40; seed++) {
      const note = `house with skill ${skill}, seed ${seed}`;
      const artist = inkArtist(rng(seed), skill, skill);
      artist.omission = false;
      const { parts, w } = inkSketchFigure('house', 96000, rng(seed), artist, true);
      const wall = parts.find(part => part.role === 'wall');
      const roof = parts.find(part => part.role === 'roof');
      const door = parts.find(part => part.role === 'door');
      const windows = parts.filter(part => part.role === 'window');
      assert.ok(wall && roof && door && windows.length, note);
      for (const window of windows) {
        assert.ok(parts.some(p => p.role === 'wall' && window.points.every(point => contains(p.points, point))), note + ' window');
      }
      for (const opening of wall.holes) {
        for (const point of opening) assert.ok(contains(wall.points, point), note + ' opening');
      }
      const wallXs = wall.points.map(([x]) => x);
      const left = Math.min(...wallXs);
      const right = Math.max(...wallXs);
      for (const fraction of [.15, .3, .5, .7, .85]) {
        const x = left + fraction * (right - left);
        const wallTop = Math.min(...heightsAt(wall.points, x));
        const roofBottom = Math.max(...heightsAt(roof.points, x));
        assert.ok(Number.isFinite(wallTop) && Number.isFinite(roofBottom), note + ' eaves span');
        // Adjacent parts approximate the same warped edge with different subdivisions.
        assert.ok(wallTop - roofBottom < w * .012, note + ' eaves meet wall');
      }
      const wallBase = Math.max(...wall.points.map(([, y]) => y));
      const doorBase = Math.max(...door.points.map(([, y]) => y));
      assert.ok(Math.abs(wallBase - doorBase) < 1e-6, note + ' door reaches base');
    }
  }
});

test('Requested figures have finite nonempty geometry and repeat with the same seed', () => {
  const requested = [
    'house', 'pig', 'cow', 'horse', 'dog', 'cat', 'bird', 'sun', 'person', 'smile', 'rainbow',
    'plane', 'car', 'planet', 'soccer', 'basketball', 'iceCream', 'cake', 'sneaker', 'chocolate',
  ];
  const kinds = new Set([...requested, ...Object.values(inkSketchThemes).flat()]);
  for (const kind of kinds) {
    for (const skill of [.05, .95]) {
      const make = seed => inkSketchFigure(kind, 90000, rng(seed), inkArtist(rng(seed), skill, skill));
      const figure = make(1847);
      assert.deepEqual(figure, make(1847), kind);
      assert.ok(figure.parts.length > 0 && figure.w > 0 && figure.h > 0, kind);
      for (const part of figure.parts) {
        assert.ok(Number.isFinite(part.area) && part.area > 0, kind);
        for (const path of [part.points, ...part.holes, ...part.lines]) {
          for (const point of path) assert.ok(point.every(Number.isFinite), kind);
        }
      }
    }
  }
});

test('The same hand draws and finishes by default, and turns can be exchanged in both directions', () => {
  for (const skill of [.1, .9]) {
    const sameHand = inkArtist(() => .5, skill);
    assert.equal(sameHand.skill, skill);
    assert.equal(sameHand.finish, skill);
    assert.equal(sameHand.exchange, false);
    const exchange = inkArtist(() => 0, skill);
    assert.equal(exchange.exchange, true);
    assert.ok(skill < .5 ? exchange.skill < .5 && exchange.finish > .5 :
      exchange.skill > .5 && exchange.finish < .5);
  }
});

test('Seeded scenes place ground figures at their drawn supports in both orientations', () => {
  const expectedSupports = {
    coast: ['water', 'land'], pasture: ['land'], street: ['land'], playground: ['land'],
    party: ['table'], village: ['land'], orbit: [], studio: ['table'],
  };
  for (const [width, height] of [[800, 1422], [1422, 800]]) {
    for (const theme of new Set([...Object.keys(expectedSupports), ...inkSceneNames])) {
      for (const seed of [3, 518, 74021]) {
        const note = `${theme}, ${width}×${height}, seed ${seed}`;
        const plan = () => inkSceneLayout(width, height, 0, rng(seed), theme);
        const slots = plan();
        assert.ok(slots.length, note);
        assert.deepEqual(slots, plan(), note);
        const supportRows = slots.filter(slot => slot.lineOnly && slot.figure.kind === 'ground');
        for (const anchor of expectedSupports[theme] ?? []) {
          assert.ok(supportRows.some(slot => slot.figure.anchor === anchor), note + ' missing ' + anchor);
        }
        for (const support of supportRows) {
          const bottom = Math.max(...support.lines.flat().map(([, y]) => y + support.y));
          assert.ok(bottom <= support.box[3] + 1e-6, note + ' eraser reaches the last ripple');
        }
        const figures = new Map();
        for (const slot of slots) {
          assert.equal(slot.figure.scene, theme, note);
          assert.ok(slot.box.every(Number.isFinite), note);
          if (!figures.has(slot.figure)) figures.set(slot.figure, []);
          figures.get(slot.figure).push(slot);
        }
        for (const anchor of expectedSupports[theme] ?? []) {
          assert.ok([...figures.keys()].some(figure => figure.kind !== 'ground' && figure.anchor === anchor),
            note + ' missing a figure on ' + anchor);
        }
        for (const [figure, parts] of figures) {
          if (figure.kind === 'ground' || figure.anchor === 'sky') continue;
          const label = note + ' ' + figure.kind;
          assert.ok(Number.isFinite(figure.baseline), label);
          assert.ok(supportRows.some(row =>
            row.figure.anchor === figure.anchor &&
            Math.abs(row.box[1] - figure.baseline) < 1e-6 &&
            row.lines.some(line => line.length > 1 && line.every(([, y]) => Math.abs(y + row.y - figure.baseline) < 6))
          ), label + ' has a drawn support');
          const bottom = Math.max(...parts.map(part => part.box[3]));
          assert.ok(Math.abs(bottom - figure.baseline) < 1e-6, label + ' meets its support');
        }
      }
    }
  }
});

test('Projected solid shadows have nonzero hatching outside the visible facets', () => {
  const artist = inkArtist(rng(940), .75, .75);
  for (const kind of inkSketchThemes.solids) {
    let exposedShadow = false;
    for (const seed of [3, 91, 287, 518, 621, 1041, 17142, 74021]) {
      const note = `${kind}, seed ${seed}`;
      const facets = inkSolid(kind, rng(seed));
      const hatches = facets.flatMap(facet => facet.lines ?? []);
      // Some views hide the entire projected shadow behind the solid.
      if (!hatches.length) continue;
      exposedShadow = true;
      for (const hatch of hatches) {
        const [x, y] = hatch[0];
        const [u, v] = hatch.at(-1);
        assert.ok(hatch.every(point => point.every(Number.isFinite)), note);
        assert.ok(Math.hypot(u - x, v - y) > 0, note);
        for (const fraction of [.2, .5, .8]) {
          const point = [x + (u - x) * fraction, y + (v - y) * fraction];
          assert.ok(!facets.some(facet => contains(facet.points, point)), note);
        }
      }
      const figure = inkSketchFigure(kind, 96000, rng(seed), artist);
      assert.ok(figure.parts.some(part => part.lines.length > 0), note + ' retains hatching');
    }
    assert.ok(exposedShadow, kind + ' projects a visible shadow in a sampled view');
  }
});
