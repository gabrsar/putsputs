const { test } = require('node:test');
const assert = require('node:assert/strict');
const { hannFFT } = require('../antese-analysis.js');
const { SpectrumDetail } = require('../reprise-profile.js');
const rate = 48000, step = 64, height = 1536;
const render = (s, first, count, linear = false) => s.render({first, count, step, height, linear});
const tone = (hz, size) => Float32Array.from({length:size}, (_,i) => .09*Math.sin(i*2*Math.PI*hz/rate));

test('BPM detail finds bass and treble on both scales and honours both channels', () => {
  for (const hz of [93.75, 6000]) {
    const signal = tone(hz, 16384);
    const s = new SpectrumDetail(rate, hannFFT, [new Float32Array(signal.length),signal]);
    for (const linear of [false,true]) {
      const pixels = render(s, 128, 1, linear);
      const peak = Math.max(...pixels);
      const expected = (linear ? (hz-32)/16352 : Math.log2(hz/32)/9)*height;
      assert.ok(peak>100 && Math.abs(pixels.indexOf(peak)+.5-expected)<2, hz+' Hz');
    }
  }
});

test('sub-hop attacks have distinct positions and are independent of strip boundaries', () => {
  const pcm = new Float32Array(rate);
  pcm[125*step+step/2] = 1;
  const s = new SpectrumDetail(rate,hannFFT,[pcm]);
  const frame = render(s,112,32);
  const energy = Array.from({length:32},(_,i)=>frame[i*height+1350]);
  assert.ok(energy[13] > energy[5] && energy[13] > energy[21]);
  const peak = Math.max(...energy);
  assert.equal((energy.indexOf(peak)+energy.lastIndexOf(peak))/2,13);
  assert.deepEqual(frame.subarray(0,13*height),render(s,112,13));
  assert.deepEqual(frame.subarray(13*height),render(s,125,19));
  assert.deepEqual(render(s,-638,32),frame, 'wrap uses the actual file tail');
});

test('live spectrum wraps the PCM ring and discards earlier audio across gaps', () => {
  const s = new SpectrumDetail(rate,hannFFT);
  const pos = 7*rate, x = tone(4500, 8192);
  s.append({start:pos-4096,samples:x.subarray(0,4096)});
  s.append({start:pos,samples:x.subarray(4096)});
  const reference = new SpectrumDetail(rate,hannFFT);
  reference.append({start:0,samples:x});
  assert.deepEqual(render(s,pos/step-4,8),render(reference,60,8));
  assert.ok(Math.max(...render(s,pos/step,1))>100);
  s.append({start:pos+5100,samples:new Float32Array(8192)});
  assert.equal(s.start,pos+5100);
  assert.equal(Math.max(...render(s,pos/step+80,2)),0);
  assert.equal(s.ring[0].length,7*rate);
});

test('silence and unavailable frequencies remain empty at low sample rates', () => {
  const s = new SpectrumDetail(16000,hannFFT,[tone(6000,16384)]);
  const pixels = render(s,128,1,true);
  assert.ok(pixels.some(p=>p>0));
  assert.ok(pixels.slice(height/2).every(p=>p===0));
  const quiet = new SpectrumDetail(rate,hannFFT,[new Float32Array(16384)]);
  assert.ok(render(quiet,128,2).every(p=>p===0));
});
