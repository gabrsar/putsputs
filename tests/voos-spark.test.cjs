// Run from the project root with node --test tests/voos-spark.test.cjs.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const draw = new Function('p','a','s','window','document',readFileSync('presets/voos-spark.js','utf8'));

function flight(seed = 3265432257) {
 // The simulation runs independently of the canvas size and WebGL availability.
 const state = {}, p = {width:0, height:0};
 const document = {createElement:()=>({getContext:()=>null, addEventListener(){}})};
 let time = 0;
 function tick(signal = {}, dt = 1/60) {
  time += dt;
  draw(p, {time, analysisDt:dt, seed, ...signal}, state, {}, document);
  return state.voos;
 }
 tick({}, 0);
 return tick;
}

test('A bass attack launches once, coasts on a held note and preserves the trail', () => {
 const tick = flight(), f = tick();
 const old = f.trail[f.index], copy = structuredClone(old), idle = f.speed;
 const chord = {bass:1, mid:.8, level:.3};
 tick(chord);
 const launch = f.speed;
 assert.ok(launch > 2 * idle);
 assert.ok(f.dust.length >= 7);
 for (let i = 0; i < 45; i++) tick(chord);
 assert.equal(f.notes, 1);
 assert.ok(f.speed < launch * .6);
 for (let i = 0; i < 75; i++) tick();
 assert.deepEqual(old, copy);
 assert.ok(f.speed < idle + .05);
 tick(chord);
 assert.equal(f.notes, 2);
});

test('Mids steer, highs scatter and reduced motion softens a kick', () => {
 const flightMid = flight(), flightHigh = flight(), quiet = flight();
 const f = flightMid({mid:.7}), g = flightHigh({treble:.9, level:.22}), rest = quiet();
 for (let i = 0; i < 7; i++) { flightMid(); flightHigh(); quiet(); }
 assert.ok(Math.abs(f.heading - rest.heading) > .1);
 assert.equal(g.kick, 0);
 assert.ok(g.dust.length > f.dust.length);
 const reduced = flight()({bass:1, reducedMotion:true});
 assert.ok(reduced.speed < flight()({bass:1}).speed);
 assert.ok(reduced.dust.length < 4);
});

test('Rapid attacks stay in frame, pause freezes flight and silence releases the accent', () => {
 for (const seed of [1, 547, 1337, 3265432257]) {
  const run = flight(seed);
  for (let i = 0; i < 1200; i++) {
   const f = run({bass:i%11 < 3 ? .9 : .2, mid:.45, treble:i%7 === 0 ? .84 : .1}, 1/30);
   const row = f.trail[f.index];
   for (let j = 0; j < row.points.length; j += 2) {
    assert.ok(Math.abs(row.x * .465 + row.points[j]) < .5);
    assert.ok(Math.abs(row.y * .468 + row.points[j+1]) < .5);
   }
   assert.ok(f.dust.length <= 200);
  }
  const f = run();
  assert.ok(Number.isFinite(f.lastLoop));
  const before = [f.sequence, f.phase, f.sky, f.dustSequence];
  run({bass:1, pausedRedraw:true});
  assert.deepEqual([f.sequence, f.phase, f.sky, f.dustSequence], before);
  for (let i = 0; i < 60; i++) run();
  assert.ok(f.kick < .001 && f.sequence > before[0]);
 }
});
