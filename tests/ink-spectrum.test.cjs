const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const create=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../ink-sheet.js'),'utf8')+'\ncreateInkSpectrum');

function play(sound,binHz,bin,fps=60){
  const spectrum=new Float32Array(Math.round(24000/binHz));
  if(bin)spectrum[bin]=.8;
  for(let n=0;n<fps/2;n++)sound.update({spectrum,binHz,analysisDt:1/fps});
  return sound.center;
}

test('a narrow sweep within the mids changes frequency at constant peak',()=>{
  const sound=create();
  let previous=0;
  for(const bin of [14,28,56,112]){
    const center=play(sound,24000/1024,bin);
    assert.ok(center>previous+.075);
    assert.ok(Math.abs(sound.level-.8)<.001);
    previous=center;
  }
});

test('the same frequency maps to the same octave across FFT sizes and frame rates',()=>{
  const sound=create();
  const first=play(sound,24000/512,32,30);
  assert.ok(Math.abs(first-play(sound,24000/2048,128,120))<.002);
});

test('bass and treble envelopes separate and release after silence',()=>{
  const sound=create();
  play(sound,24000/1024,4);
  assert.ok(sound.low>.79&&sound.high===0);
  play(sound,24000/1024,400);
  assert.ok(sound.low<.01&&sound.high>.79);
  play(sound,24000/1024,0);
  assert.ok(sound.level<.01&&sound.high<.01);
});

const selectBrush=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../ink-sheet.js'),'utf8')+'\ncreateInkBrushSelector');
test('dominant frequency switches brushes in both directions without volume changes',()=>{
  const sound=create(),select=selectBrush();
  const bins=[2,4,9,20,44,94,200];
  for(const index of [0,1,2,3,4,5,6,5,4,3,2,1,0]){
    const spectrum=new Float32Array(512);
    spectrum[bins[(index+3)%7]]=.45;
    spectrum[bins[index]]=.9;
    for(let n=0;n<12;n++)select(sound.update({spectrum,binHz:24000/512,analysisDt:1/60}).bands);
    assert.equal(select(sound.bands),index);
  }
});
test('a near tie holds the current brush until another register clearly wins',()=>{
  const select=selectBrush(),bands=new Float32Array(32);
  bands[16]=.8;
  assert.equal(select(bands),3);
  bands[27]=.82;
  assert.equal(select(bands),3);
  bands[27]=.93;
  assert.equal(select(bands),6);
  assert.equal(select(bands.fill(0)),1);
});
