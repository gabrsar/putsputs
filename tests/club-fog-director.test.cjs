const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');

const source = readFileSync(join(__dirname, '../presets/shader-club-fog.js'), 'utf8');
const start = source.indexOf('function programCue(');
const end = source.indexOf('// End of director', start);
assert.ok(start >= 0 && end > start, 'expected the production director in the shader');
const programCue = Function(source.slice(start, end) + '\nreturn programCue;')();

const step = 1 / 20;
const secondsPerWindow = 600;

function simulate(seed, selected) {
  const show = {
    selected, visits: {}, seconds: 0, scene: Math.max(0, selected), beat: 0,
    length: 16, count: 0, verse: 0, book: [], recent: [],
    nextText: 180 + seed % 73, nextFigure: 60 + seed % 34,
    nextContact: 42 + seed % 60, clearAfter: 0, exposure: 0,
    style: 0, palette: seed % 5, random: Math.imul(seed, 2654435761) >>> 0,
    mirror: 1,
  };
  const reservations = [];
  const wide = [];
  function cue(energy, trend) {
    programCue(show, energy, trend);
    if (show.exposure) {
      const row = show.book.at(-1);
      assert.ok(row && row.start === show.seconds, 'a graphic must reserve its exposure');
      assert.equal(row.kind, show.scene === 11 ? 'art' : 'text');
      assert.ok(row.end - row.start >= show.exposure + 0.8, 'reservation covers the fade');
      reservations.push(row);
    } else {
      assert.ok(show.scene >= 13 && show.scene <= 29, 'expected a wide scene');
      assert.ok(!wide.slice(-4).some(cue => cue.scene === show.scene),
        'a wide scene must not repeat within the previous four wide scenes');
      wide.push({ scene: show.scene, length: show.length, palette: show.palette });
    }
  }

  cue(0.4, 0);
  for (let tick = 1; tick <= 3600 / step; tick++) {
    show.seconds = tick * step;
    const bpm = [70, 110, 148, 185][Math.floor(show.seconds / 37) % 4];
    show.beat += show.exposure ? 16 * step / show.exposure : bpm * step / 60;
    if (show.beat >= show.length) {
      const wasGraphic = show.exposure > 0;
      const rest = show.beat - show.length;
      show.visits[show.scene] = (show.visits[show.scene] ?? 0) + 1;
      show.count++;
      const energy = 0.45 + 0.35 * Math.sin(show.seconds / 21);
      const trend = 0.2 * Math.cos(show.seconds / 21);
      cue(energy, trend);
      show.beat = wasGraphic || show.exposure ? 0 : rest;
    }
  }
  return { reservations, wide };
}

function checkRollingBudget(rows, budget) {
  // The total overlap is piecewise linear in the window start. Its maximum
  // occurs where either edge of the window crosses an exposure boundary.
  const starts = rows.flatMap(({ start, end }) =>
    [start, end, start - secondsPerWindow, end - secondsPerWindow]);
  for (const from of starts) {
    const to = from + secondsPerWindow;
    const exposure = rows.reduce((sum, row) =>
      sum + Math.max(0, Math.min(row.end, to) - Math.max(row.start, from)), 0);
    assert.ok(exposure <= budget + 1e-8,
      `exposure ${exposure} s exceeds ${budget} s in [${from}, ${to}]`);
  }
}

for (const seed of [1, 1337, 90210]) {
  for (const selected of [-1, 7]) {
    const mode = selected === 7 ? 'writing' : 'automatic';
    test(`${mode} director respects exposure limits and varies scenes (seed ${seed})`, () => {
      const { reservations, wide } = simulate(seed, selected);
      const figures = reservations.filter(row => row.kind === 'art');
      const text = reservations.filter(row => row.kind === 'text');
      assert.ok(figures.length > 1 && text.length > 1, 'both graphic types must recur');
      assert.ok(figures[0].start >= 60, 'figures must wait 60 playing seconds');
      if (selected === 7) assert.equal(text[0].start, 0, 'writing opens with text');
      assert.ok(text[selected === 7 ? 1 : 0].start >= 180,
        'scheduled text must wait 180 playing seconds');
      for (let i = 1; i < reservations.length; i++) {
        assert.ok(reservations[i].start - reservations[i - 1].end >= 75 - 1e-8,
          'graphics must have at least 75 clear playing seconds between reservations');
      }
      checkRollingBudget(text, 15);
      checkRollingBudget(figures, 40);

      assert.ok(new Set(wide.map(cue => cue.scene)).size >= 10, 'varied wide scenes');
      assert.ok(new Set(wide.map(cue => cue.length)).size >= 3, 'varied wide scene lengths');
      assert.ok(new Set(wide.map(cue => cue.palette)).size >= 3, 'varied wide scene palettes');
    });
  }
}
