const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Analysis = require('../antese-analysis.js');
const host = {};
new Function('window', 'AnteseAnalysis', fs.readFileSync(require.resolve('../antese-source.js'), 'utf8'))(host, Analysis);

const rate = 8000, session = () => new host.AnteseSource(16);
const constant = (size, value) => new Float32Array(size).fill(value);
const near = (value, expected) => assert.ok(Math.abs(value - expected) < 1e-8, value + ' vs ' + expected);
function send(source, samples, {start = source.analysis.end ?? 0, sampleRate = rate, ...channels} = {}) {
  source.receive({source: 'fixture', start, sampleRate, samples, ...channels});
  return source.session.read();
}
function stereo(source, n, l, r, options) {
  return send(source, constant(n, (l+r)/2), {left:constant(n,l), right:constant(n,r), ...options});
}

test('mono silence, peak, RMS and hysteresis use measured samples', () => {
  const s = session();
  const silence = send(s, constant(4, 0));
  assert.equal(silence.peakDb, -Infinity);
  assert.equal(silence.rmsDb, -Infinity);
  assert.equal(silence.crest, null);
  // .50 is below −6 dB, .51 is above; .26 holds, .25 rearms below −12 dB.
  const samples = Float32Array.of(.50,.51,.26,.51,.25,-1,-1);
  const m = send(s, samples);
  assert.equal(m.events, 2);
  assert.equal(m.peakDb, 0);
  near(m.rmsDb, 10*Math.log10(samples.reduce((a,x)=>a+x*x,0)/11));
  near(m.crest, -m.rmsDb);
  near(m.fullScale, 2/rate);
  assert.deepEqual([m.stereo,m.left,m.energyL,m.peakR], [0,null,null,null]);
});

test('opposite channels retain energy; 50 ms power blocks distinguish L, R and balance', () => {
  const s = session();
  const opposed = stereo(s, 400, .5, -.5);
  near(opposed.rmsDb, 20*Math.log10(.5));
  assert.equal(opposed.equal, 100);
  stereo(s, 150, 1, 0);
  stereo(s, 250, 1, 0);
  const m = stereo(s, 400, 0, .5);
  near(m.seconds, .15); near(m.stereo, .15); near(m.classified, .15);
  for(const key of ['left','right','equal'])near(m[key], 100/3);
  near(m.energyL, 100*5/7); near(m.energyR, 100*2/7);
  assert.deepEqual([m.peakL,m.peakR], [1,.5]);
});

test('gaps, overlaps, and sample-rate changes preserve totals without joining partial blocks', () => {
  const s = session();
  stereo(s, 200, 1, 0);
  stereo(s, 200, 1, 0, {start:400});
  stereo(s, 200, 1, 0, {start:400});
  let m = stereo(s, 300, 1, 0, {start:500});
  near(m.seconds, .075); near(m.classified, .05); assert.equal(m.events, 2);
  stereo(s, 200, 1, 0);
  m = stereo(s, 400, 0, 1, {start:0, sampleRate:16000});
  near(m.classified, .05); near(m.seconds, .125);
  m = stereo(s, 400, 0, 1, {sampleRate:16000});
  near(m.classified, .1); near(m.right, 50); assert.equal(m.events, 3);
});

test('65 seconds of FFT measurements survive 16-second history eviction; reset keeps the graph', () => {
  const s = session(), tone = Float32Array.from({length:rate},(_,i)=>.5*Math.sin(2*Math.PI*750*i/rate));
  for(let i=0;i<65;i++)send(s,tone);
  const m = s.session.read(), length = 65*rate, {WINDOW_SIZE:win,HOP_SIZE:hop} = Analysis;
  near(m.seconds,65); assert.equal(m.windows,1+Math.floor((length-win)/hop));
  assert.ok(m.windows>s.analysis.frames.length && m.peaks>0);
  assert.ok(Math.abs(m.centroid-750)<1);
  const last = s.analysis.frames.at(-1), count = s.analysis.frames.length;
  s.resetSession();
  assert.equal(s.analysis.frames.length,count);assert.equal(s.analysis.frames.at(-1),last);
  const untilFull = Math.ceil((length+win)/hop)*hop-length;
  const before = send(s,constant(untilFull-1,0));
  assert.deepEqual([before.windows,before.peaks,before.centroid,before.events], [0,null,null,0]);
  const after = send(s,constant(1,0));
  assert.deepEqual([after.windows,after.peaks,after.centroid,after.peak], [1,0,null,0]);
});

test('session FFT totals also count windows that expire within one PCM packet', () => {
  const s = session(), samples = constant(65*rate, 0);
  const m = send(s,samples);
  near(m.seconds,65);
  assert.equal(m.windows,1+Math.floor((samples.length-Analysis.WINDOW_SIZE)/Analysis.HOP_SIZE));
});

test('FFT synthesis coefficients reconstruct the windowed samples including DC, phase and Nyquist', () => {
  const n = Analysis.WINDOW_SIZE;
  for (const constant of [false,true]) {
    const source = session();
    const x = Float32Array.from({length:n}, (_,i) =>
      .015 + (i%2?.02:-.02) + (constant?0:.32*Math.sin(2*Math.PI*64*i/n)+.13*Math.cos(2*Math.PI*116*i/n+.7)));
    send(source,x,{sampleRate:48000});
    const c=source.analysis.components;
    if(!constant){
      near(c[2*64],0);near(c[2*64+1],-.16);
      near(Math.atan2(c[2*116+1],c[2*116]),.7);
    }
    for(let i=0;i<n;i+=53){
      let sample=0;
      for(let k=0;k<=n/2;k++){
        const a=2*Math.PI*i*k/n;
        sample+=c[2*k]*Math.cos(a)-c[2*k+1]*Math.sin(a);
      }
      near(sample,x[i]*(.5-.5*Math.cos(2*Math.PI*i/n)));
    }
  }
});

test('positive spectral flux counts new attacks, distinguishes sustained bass and follows the sample clock',()=>{
  for(const sampleRate of [44100,48000]){
    for(const hz of [20,55,100,750,4500,8000]){
      const source=session();
      const pcm=Float32Array.from({length:sampleRate*2},(_,i)=>.3*Math.sin(2*Math.PI*hz*i/sampleRate));
      const steady=send(source,pcm,{sampleRate});
      assert.equal(steady.attacks,0,'steady '+hz+' Hz @ '+sampleRate);
      source.resetSession();
      const gates=pcm.map((x,i)=>i/sampleRate%.5>.25?x:0);
      for(let i=0;i<gates.length;i+=1031)send(source,gates.subarray(i,i+1031),{sampleRate});
      const result=source.session.read();
      assert.equal(result.attacks,4,'gated '+hz+' Hz @ '+sampleRate);
      near(result.attackRate,2);
      near(result.groups.reduce((a,b)=>a+b,0),100);
      near(result.byGroup.reduce((a,b)=>a+b,0),4);
      if(hz>=750)assert.equal(result.byGroup[Analysis.register(hz)],4);
      source.attackLog.forEach(({t},i)=>assert.ok(Math.abs(t-2.25-.5*i)<.012, 'time '+t));
    }
  }
});
test('replaying the same PCM or crossing a gap cannot introduce an onset',()=>{
 const s=session(), samples=constant(8000,.4);
 send(s,constant(8000,0));send(s,samples,{start:9000});send(s,samples,{start:9000});
 assert.equal(s.session.read().attacks,0);
 assert.equal(s.attackLog.length,0);
});
