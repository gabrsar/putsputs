const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const read=file=>fs.readFileSync(require.resolve('../'+file),'utf8');
const context=vm.createContext({window:{}});
for(const file of ['audio-groups.js','stereo-analysis.js','rhythm-analysis.js'])vm.runInContext(read(file),context);
const {AudioGroups, StereoAnalysis, RollingRhythm}=context.window;
test('input crest and spectral moments have physical units',()=>{
 const sine=Float32Array.from({length:1024},(_,i)=>.5*Math.sin(i*Math.PI/16));
 const m=AudioGroups.measureInput(sine);
 assert.equal(m.peak,.5);
 assert.ok(Math.abs(m.crestDb-3.0103)<.001);
 const bins=new Float32Array(2048);
 assert.equal(AudioGroups.timbre(bins,10),null);
 bins[10]=bins[30]=.1;
 const t=AudioGroups.timbre(bins,10);
 assert.ok(Math.abs(t.centroidHz-200)<1e-6&&Math.abs(t.spreadHz-100)<1e-6);
});
test('mono, antiphase, pan and silence',()=>{
 const x=[1,-1],y=[-1,1],z=[0,0],measure=StereoAnalysis.spatial;
 assert.equal(measure(x,x).width,0);
 assert.equal(measure(x,y).width,1);
 assert.equal(measure(x,y).correlation,-1);
 assert.equal(measure(z,y).balance,1);
 assert.equal(measure(z,z).width,0);
});
test('phase follows offset pulses and expires after missed beats',()=>{
 for(const fps of [30,60,144]){
  const tracker=new RollingRhythm();
  const step=(time,level)=>tracker.update({time,dt:1/fps,groups:[{low:25,high:20000,enabled:true,level}]});
  for(let i=0;i<=12*fps;i++)step(i/fps,(i/fps+.3)%.5<.08?.8:0);
  assert.ok(Math.abs(tracker.state.nextBeatIn-.2)<.04,JSON.stringify(tracker.state));
  for(let i=1;i<=2*fps;i++)step(12+i/fps,0);
  assert.equal(tracker.state.beatPulse,0);
  assert.equal(tracker.state.nextBeatIn,null);
 }
});
test('terrain reuses band weights until an edit and preserves recorded rows',()=>{
 const src=read('presets/terrain-history.js');
 const run=new Function('a','s','p',src.slice(0,src.indexOf('const strongBeat=')));
 const s={g:{},rows:[],lastSample:-1},a={time:0,groups:[{low:25,high:200,enabled:true,db:-20}]};
 run(a,s,{width:800,height:600});
 const weights=s.bandWeights,row=JSON.stringify(s.rows[0]);
 a.time=.1;a.rhythm={beatPulse:1};a.input={crestDb:18};run(a,s,{width:800,height:600});
 assert.equal(s.bandWeights,weights);
 assert.ok(s.rows[1].lift>s.rows[0].lift);
 a.time=.2;a.groups[0].high=400;run(a,s,{width:800,height:600});
 assert.notEqual(s.bandWeights,weights);
 assert.equal(JSON.stringify(s.rows[0]),row);
});
