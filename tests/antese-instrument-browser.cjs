// Numeric checks at the drawing boundary. No server, audio device or test-specific preset.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('../lab-src/node_modules/playwright');

async function verify(code) {
  const rate = 48000, hop = 512;
  const render = new Function('p', 'a', 's', 'AnteseSource', code);
  const p = { width: 640, height: 360 };
  const a = { seed: 1337, presentWebGL() {}, directWebGL: true, analysisDt: 1 / 60, dt: 1 / 60,
    presetParams: { model: 1, historySec: 16, cutoffDb: -35 } };
  let live, state;
  class Input {
    constructor() { this.epoch = 1; this.beats = []; this.label = 'TESTE SINTÉTICO'; }
    tick() { return live; }
    stop() {}
  }
  function check(ok, why) { if (!ok) throw Error(why); }
  function reset(seconds = 16) {
    state?.dispose();
    state = {};
    live = new AnteseAnalysis({ seconds });
    a.presetParams.historySec = seconds;
  }
  function feed(n, signal, skip = 0) {
    const start = (live.end ?? -2048) + skip;
    const samples = Float32Array.from({ length: n }, (_, j) => signal((start + j) / rate));
    live.push({ samples, start, source: 'test', sampleRate: rate });
  }
  function draw(model) {
    a.presetParams.model = model;
    render(p, a, state, Input);
    return state.antese;
  }
  function trace(model) {
    const g = state.antese.sheet.getContext('2d'), rect = g.fillRect, label = g.fillText, arc = g.arc;
    const rects = [], labels = [], arcs = [], faces = new Set();
    // Trace each painted bitmap as well as native text. The same numeric
    // label may be reused many times without rasterising it again.
    const proto = CanvasRenderingContext2D.prototype, drawImage = g.drawImage;
    const put = proto.putImageData, stamps = new WeakMap();
    let run;
    if (a.presetParams.palette === 5) {
      state.antese.glyphs?.clear();
      proto.fillText = function (...args) { run = [args[0], this.font]; return label.apply(this,args); };
      proto.putImageData = function (...args) { stamps.set(this.canvas, run); return put.apply(this,args); };
      g.drawImage = function (...args) {
        const stamp = stamps.get(args[0]);
        if (stamp) { labels.push(stamp[0]); faces.add(stamp[1]); }
        return drawImage.apply(this,args);
      };
    }
    g.fillRect = function (...args) { rects.push([this.fillStyle, ...args]); return rect.apply(this, args); };
    g.fillText = function (...args) { labels.push(args[0]); faces.add(this.font); return label.apply(this, args); };
    g.arc = function (...args) { arcs.push(args); return arc.apply(this, args); };
    try { draw(model); } finally { g.fillRect = rect; g.fillText = label; g.arc = arc; g.drawImage = drawImage; proto.fillText = label; proto.putImageData = put; }
    return { rects, labels, arcs, faces: [...faces] };
  }

  const sine = (f, t) => Math.sin(2 * Math.PI * f * t);
  const proof = t => .1 * sine(750, t) + (t >= 8 && t < 9 ? .4 * sine(3000, t) : 0);
  reset();
  feed(4096 + 1499 * hop, proof);
  const v = draw(1);
  const votes = trace(5);
  const bars = votes.rects.filter(([col, , , , h]) => h > 0 && ['#6dffcc', '#29ae9d'].includes(col));
  check(bars.length === 2 && Math.abs(bars[0][4] / bars[1][4] - 1404 / 96) < 1e-8, 'vote heights');
  check(votes.labels.includes('93,6%'), 'printed winning share');
  const balance = trace(10), columns = v.strip;
  const reduced = balance.rects.filter(([color, x, , w]) => x < 1600 * .70 && ['#6dffcc', '#ffbf66', '#a193fc'].includes(color) && w < 10);
  const ordered = columns.bins.filter(b => b.count).sort((a, b) => a.k - b.k);
  check(columns.group > 1 && reduced.length === 3 * ordered.length, 'one stack per reduced interval');
  let maxShareError = 0, ratioTrap = 0;
  for (const [i, col] of ordered.entries()) {
    const frames = live.frames.filter(f => Math.floor(f.center / (512 * columns.group)) === col.k);
    const total = frames.reduce((s, f) => s + f.total, 0);
    const high = frames.reduce((s, f) => s + f.parts[2], 0) / total;
    const mean = frames.reduce((s, f) => s + f.parts[2] / f.total, 0) / frames.length;
    const stack = reduced.slice(i * 3, i * 3 + 3);
    ratioTrap = Math.max(ratioTrap, Math.abs(mean - high));
    maxShareError = Math.max(maxShareError, Math.abs(stack[2][4] / stack.reduce((s, r) => s + r[4], 0) - high));
    if (i) check(Math.abs(stack[0][1] - reduced[3*i-3][1] - reduced[3*i-3][3]) < 1e-6, 'neighbouring stacks meet');
  }
  check(maxShareError < 1e-12 && ratioTrap > .01, 'ratio of linear sums at attack');
  // Read one real centre in the attack, independently of the reduction
  // grouping and of the population used for the rightmost column.
  const pick = v.actions.find(a => a.id === 'time');
  const timeX = pick.x + pick.w * 790.5 / 1500;
  pick.fn(timeX, pick.y + .5 * pick.h);
  const attack = trace(10);
  check(v.cursor === live.frames[790].center, 'time cursor selected window 790');
  check(attack.labels.includes('t₁ = 8,427 s') && attack.labels.includes('94,1%') &&
    attack.labels.filter(t => t === '50,0%').length >= 2, 'instant power beside integrated energy');
  v.actions.find(a => a.id === 'time').fn(timeX, pick.y + .5 * pick.h);
  check(v.cursor == null, 'second touch releases the time cursor');
  trace(4);
  const peaks = v.actions.find(a => a.id === 'band');
  const highY = peaks.y + peaks.h * Math.log(20000/3000) / Math.log(20000/20);
  peaks.fn(peaks.x + peaks.w * 790.5 / 1500, highY);
  const dots = trace(4);
  const at = live.frames.find(f => f.center === v.cursor);
  check(at && at.peaks.some(([hz]) => hz === 3000) && dots.labels.includes('3000,0'), 'selected peak from the addressed group');
  const selected = v.cursor;
  const column = v.strip.bins.find(b => b.count && b.first.center <= selected && b.last.center >= selected);
  const dB = f => f.peaks.find(p => p[0] === 3000)?.[1] ?? -Infinity;
  check(dB(at) === Math.max(...live.frames.filter(f => f.center >= column.first.center &&
    f.center <= column.last.center).map(dB)), 'strongest contributor within a reduced column');
  const report = trace(11);
  const sectors = report.arcs.filter(row => row[2] > 30).map(row => (row[4] - row[3]) / (2 * Math.PI));
  check(sectors.length === 3 && sectors.every((q, i) => Math.abs(q - v.shares[i]) < 1e-12), 'pie angles');
  check(report.labels.includes('< 0,1%') && !report.labels.includes('0,0%'), 'tiny share has a bound');

  // A lost phase between beats 3 and 4 must not enter the period or MAD.
  Object.assign(v.input, { beatLog: [.4,.9,1.42,2.25,2.73], beatLinks: [false,true,true,false,true], beatTotal: 11 });
  const beatLabels = trace(12).labels;
  for (const value of ['120,0 BPM','5','11','20,0 ms','480,0 ms','520,0 ms']) {
    check(beatLabels.includes(value), 'expected beat statistic ' + value);
  }
  const pulse = v.actions.find(z => z.id === 'pulse');
  check(pulse.inspect(pulse.x + 2.25/16*pulse.w).value === 'Sem intervalo completo', 'missing interval is explicit');
  const checkMap = (model, cutoff) => {
    a.presetParams.cutoffDb = cutoff;
    const strip = draw(model).strip;
    const ctx = strip.canvas.getContext('2d');
    const data = ctx.getImageData(0, 0, strip.n, strip.canvas.height).data;
    const rgba = new Uint32Array(data.buffer);
    let observed = 0;
    strip.bins.forEach((bin, i) => {
      if (!bin.count) return;
      const subset = live.frames.filter(f => Math.floor(f.center / hop / strip.group) === bin.k);
      observed += subset.length;
      const total = subset.reduce((n, f) => n + f.chroma.reduce((a, b) => a + b, 0), 0);
      for (let row=0; row<strip.canvas.height; row++) {
        const expected = model === 13 ? Math.sqrt(subset.reduce((n, f) => n + f.chroma[row], 0) / total)
          : subset.filter(f => f.db[row] >= cutoff).length / subset.length;
        check(rgba[row*strip.n+i] === v.colors[Math.round(255 * expected)], 'map ' + model + ', cell ' + i + '/' + row);
      }
    });
    check(observed === live.frames.length, 'each valid centre contributes once');
  };
  checkMap(13, -35);
  checkMap(14, -35);
  checkMap(14, -15);
  a.presetParams.cutoffDb = -35;
  // Every chart, including the original pie, shares one workbook theme.
  // Use the ordinary actions to check that switching schemes keeps the
  // measured snapshot and the same interactive regions available.
  v.actions.find(z => z.id === 'hold').fn();
  const held = v.held;
  for (let model=1; model<=15; model++) {
    a.presetParams.comic = 0;
    a.presetParams.palette = 0;
    draw(model);
    const regions = v.actions.filter(z => z.inspect).map(z => z.id);
    a.presetParams.palette = 5;
    const office = trace(model);
    check(office.rects.some(([col]) => col === '#008080') && office.rects.some(([col]) => col === '#000080'),
      'Legacy Software desktop and title bar on ' + model);
    check(held === v.held && held.frames[0] === live.frames[0], 'same PCM in Legacy Software');
    check(regions.length && regions.every(id => v.actions.some(z => z.inspect && z.id === id)),
      'inspection still available on ' + model);
    const strip = v.strip, rec = v.rec;
    a.presetParams.comic = 1;
    const comic = trace(model);
    check(comic.faces.length && comic.faces.every(face => face.includes('Comic Sans MS')), 'all text in Comic Sans on ' + model);
    check(office.faces.length && office.faces.every(face => face.includes('MS Sans Serif')), 'Legacy Software keeps its typeface');
    check(JSON.stringify(office.labels) === JSON.stringify(comic.labels), 'same measurements and labels on ' + model);
    check(v.held === held && v.strip === strip && v.rec === rec, 'font switch keeps the analysis and chart cache');
    v.info = true;
    check(trace(model).faces.every(face => face.includes('Comic Sans MS')), 'Comic Sans method on ' + model);
    v.info = false;
    if (model === 13) {
      const area = draw(model).actions.find(z => z.id === 'pitch');
      a.mouse = { moved: true, inside: true, nx: (area.x+area.w/2)/1600, ny: (area.y+area.h/2)/900 };
      const tip = trace(model);
      check(tip.labels.some(label => label.includes('Clique para fixar')) && tip.faces.every(face => face.includes('Comic Sans MS')), 'Comic Sans tooltip');
      a.mouse = {};
    }
  }
  a.presetParams.palette = a.presetParams.comic = 0;
  reset();
  feed(4096, () => 0);
  draw(1);
  const empty = trace(11);
  check(empty.labels.includes('Sem energia medida') && !empty.arcs.some(row => row[2] > 30), 'no pie for silence');
  for (const [name, signal, skip] of [
    ['SILÊNCIO · PCM', () => 0, 0], ['TOTAL < −90 dB', t => 1e-6*sine(750,t), 0],
    ['FORA DA BANDA', () => .25, 0], ['LACUNA · PCM', t => .1*sine(750,t), 2048]
  ]) {
    reset(); feed(4096, signal); if (skip) feed(512, signal, skip);
    draw(1);
    for (let scene = 1; scene <= 15; scene++) check(trace(scene).labels.includes(name), name + ' in ' + scene);
  }
  reset(); feed(4096 + 1499*hop, t => .1*sine(750,t)); draw(1);
  check(trace(1).arcs.filter(a => a[2] === 2.55).length === 1, 'only the visible instantaneous band emits an ivory dot');
  check(draw(4).strip.bins.some(b => b.count), 'pure tone history');
  const { canvas } = state.antese.strip;
  const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
  const occupied = new Set();
  for (let k = 3; k < pixels.length; k += 4) if (pixels[k]) occupied.add(Math.floor(k / (4 * canvas.width)));
  check(occupied.size === 1, 'single row for one bin-centred tone at this resolution');
  // Two resolved maxima in the same band and time column. The quiet one
  // rises as the louder one decays, so their contributing centres differ.
  reset(); feed(4096 + 1499 * hop, t =>
    (.07 + .005 * t) * sine(3000, t) + (.45 - .01 * t) * sine(3187.5, t));
  const twins = draw(4), area = twins.actions.find(a => a.id === 'band');
  const group = twins.strip.group;
  const x = area.x + area.w * (100 * group + .5) / 1500;
  const y = hz => area.y + area.h * Math.log(20000/hz) / Math.log(20000/20);
  area.fn(x, y(3000));
  check(twins.cursor === live.frames[101*group - 1].center, 'quieter rising row has its own maximum');
  draw(4).actions.find(a => a.id === 'band').fn(x, y(3187.5));
  check(twins.cursor === live.frames[100*group].center, 'second row is selectable at the same time');
  draw(4).actions.find(a => a.id === 'band').fn(x, y(3187.5));
  check(twins.cursor == null, 'a repeated touch on the same peak releases the cursor');
  for (const hz of [120, 1350]) {
    draw(4).actions.find(a => a.id === 'band').fn(x, y(hz));
    check(twins.cursor === live.frames[100*group].center, 'different empty band keeps the addressed time');
  }
  draw(4).actions.find(a => a.id === 'band').fn(x, y(1350));
  check(twins.cursor == null, 'repeat on the same empty band releases the cursor');
  reset(); feed(4096 + 1499*hop, t => {
    const u = (t % 4 + 4) % 4;
    return .1*sine([750,3000,187.5,1500][Math.floor(u)],u);
  });
  check(draw(8).pairLag === 40, 'a repeated four-second profile suggests a four-second delay');

  // Verify rolling and cold 640 × 640 caches, also when the leftmost
  // block loses one observation without the rightmost block advancing.
  reset(64);
  const phrase = t => (t % 4 > 3 && t % 4 < 3.5) ? 0 : .13 * sine(t % 4 < 2 ? 750 : 3000, t);
  feed(4096 + 5999 * hop, phrase);
  let comparisons = 0;
  for (const [hops, gap] of [[0,0], [1,0], [10,0], [75,2], [10,0], [1,0]]) {
    if (hops) feed(hops * hop, phrase, gap * hop);
    const { n, start, end, vectors, levels, tile } = draw(8).rec;
    const data = tile.getContext('2d').getImageData(0, 0, n, n).data;
    const ref = new Map(), frames = new Map(live.frames.map(f => [f.center, f]));
    for (let b = start; b < end; b++) {
      const vec = new Float64Array(live.counts.length);
      let complete = true;
      for (let c = Math.ceil(b * 4800 / hop) * hop; c < (b + 1) * 4800; c += hop) {
        const f = frames.get(c);
        if (!f) { complete = false; break; }
        for (let j=0; j<vec.length; j++) vec[j] += f.power[j];
      }
      const norm = Math.hypot(...vec);
      if (norm && complete) ref.set(b, vec.map(x => x / norm));
      check(vectors.has(b) === ref.has(b), 'block mask at ' + b);
    }
    for (let i=0; i<n; i++) for (let j=0; j<=i; j++) {
      const x = ref.get(start+i), y = ref.get(start+j);
      const k = i*n+j, mirror = j*n+i;
      check(data[4*k+3] === (x && y ? 255 : 0) && data[4*k+3] === data[4*mirror+3], 'alpha mask');
      if (x && y) {
        let dot = 0;
        for (let z=0; z<x.length; z++) dot += x[z]*y[z];
        check(levels[k] === Math.round(255 * dot) && levels[k] === levels[mirror], 'cosine and symmetry');
        if (i === j || (i-j === 40 && (i+start)%10 !== 0)) check(levels[k] === 255, 'diagonals');
      }
      comparisons++;
    }
  }

  // After 16 seconds, N stays constant. Match *every* emitted cell against
  // the rolling distribution, including reversals near both endpoints.
  reset();
  const sweep = t => (.075 + .06 * Math.sin(t * 2.1)) * sine(750, t);
  feed(4096 + 1499 * hop, sweep);
  const flower = draw(1);
  flower.bandHz = 750;
  flower.autoBand = false;
  const g = flower.sheet.getContext('2d'), nativeFill = g.fill, nativeText = g.fillText;
  const scratch = document.createElement('canvas').getContext('2d');
  const palette = flower.ramp.map(col => { scratch.fillStyle = col; return scratch.fillStyle; });
  let cell, time, changes = 0, steps = 0, previous = '', previousOpen = 0;
  let hits = 0;
  const band = live.edges.findIndex(f => f > 750) - 1;
  g.fill = function (path) {
    if (path && path === flower.geometry.paths[cell]) {
      const count = live.counts[Math.floor(cell / 32)][cell % 32];
      const expected = Math.round(255 * Math.log1p(500 * count / 1500) / Math.log(501));
      check(this.fillStyle === palette[expected], 'live cell ' + cell);
      cell++;
    }
    return nativeFill.apply(this, arguments);
  };
  g.fillText = function (text) {
    if (text.startsWith('t = ')) time = text;
    return nativeText.apply(this, arguments);
  };
  for (const [model, length] of [[2,10],[1,12],[2,50],[1,52],[2,89],[1,91],[2,106],[1,106]]) {
    for (let i=0; i<length; i++) {
      feed((i%2 + 1) * hop, sweep);
      cell = 0; time = '';
      draw(model);
      const openness = Number(flower.geometry.sig.split('/').at(-1));
      check(Math.abs(openness - previousOpen) < .017, 'continuous reversible fold');
      previousOpen = openness;
      // Validate the inverse warp against the actual painted paths, including
      // reversal mid-transition. These are independent canvas hit tests.
      if (i % 6 === 0) {
        const target = flower.actions.find(z => z.id === 'band');
        const scale = p.width / 1600;
        for (let u=1; u<16; u++) for (let j=1; j<14; j++) {
          const x = target.x + u*target.w/16, y = target.y + j*target.h/14;
          const tip = target.inspect(x, y);
          if (!tip) continue;
          const path = flower.geometry.paths[tip.b * 32 + tip.j];
          if (!g.isPointInPath(path, scale*x, scale*y)) continue; // intentional spacing
          target.fn(x, y, true);
          check(flower.readClass === tip.j && flower.bandHz >= live.edges[tip.b] &&
            flower.bandHz < live.edges[tip.b+1], 'polar selection agrees with the deposit');
          hits++;
        }
      }
      check(cell === live.counts.length * 32 && live.frames.length === 1500, 'one deposit per cell');
      if (flower.turn) {
        const t = live.frames.at(-1).t.toFixed(2).replace('.', ',');
        check(time === 't = ' + t + ' s', 'current timestamp inside fold');
        const next = String(live.counts[band]);
        if (next !== previous) changes++;
        previous = next;
        steps++;
      }
    }
  }
  check(hits > 3200, 'inverse projection covers the moving field');
  check(changes > 200 && steps > 400 && previousOpen === 0, 'rolling classes changed during both directions');
  g.fill = nativeFill; g.fillText = nativeText;

  state.dispose();
  return { maxShareError, ratioTrap, sectors, comparisons, steps, changes, hits };
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu', '--mute-audio'] });
  try {
    const page = await browser.newPage();
    await page.addScriptTag({ path: path.resolve(__dirname, '../antese-analysis.js') });
    const metrics = await page.evaluate(verify, fs.readFileSync(path.resolve(__dirname, '../presets/antese.js'), 'utf8'));
    console.log('Antese drawing geometry', metrics);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
