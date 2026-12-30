const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const context={window:{}};vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../rhythm-analysis.js'),'utf8'),context);
const Tracker=context.window.RollingRhythm;
function frame(time,level,dt=1/60){return {time,dt,features:{revision:1},groups:{all:{low:25,high:20000,level,enabled:true}}};}
function drive(tracker,seconds,bpm=120,fps=60,amplitude=.8,start=0){
 for(let i=0;i<seconds*fps;i++){const t=start+i/fps,phase=(t*bpm/60)%1;tracker.update(frame(t,phase<.09?amplitude:.03,1/fps));}
 return tracker.state;
}
test('steady pulses produce a causal tempo estimate at different render rates',()=>{
 for(const fps of [30,60,120]){const tracker=new Tracker(),s=drive(tracker,20,120,fps);assert(Math.abs(s.bpm-120)<5,JSON.stringify({fps,...s}));assert(s.confidence>.55);assert(Math.abs(s.tempoTrend)<.1);assert(tracker.rows.length<=362);}
});
test('sustained sound is not treated as beats and silence loses rhythm confidence',()=>{
 const tracker=new Tracker();for(let i=0;i<1000;i++)tracker.update(frame(i/60,.8));assert(tracker.state.confidence<.1);
 drive(tracker,20,120,60,.8,20);assert(tracker.state.confidence>.5);
 for(let i=0;i<900;i++)tracker.update(frame(40+i/60,0));assert(tracker.state.confidence<.1);assert.equal(tracker.state.direction,'unknown');
});
test('volume affects flow but does not invent a tempo increase',()=>{
 const quiet=new Tracker(),loud=new Tracker();const a=drive(quiet,22,120,60,.25),b=drive(loud,22,120,60,.9);
 assert(Math.abs(a.bpm-b.bpm)<4);assert(b.energy>a.energy);assert(b.speed>a.speed);assert(Math.abs(b.tempoTrend)<.12);
});
test('tempo acceleration is distinct from energy trend',()=>{
 const tracker=new Tracker();drive(tracker,20,100);let phase=20*100/60;
 for(let i=0;i<18*60;i++){const t=20+i/60;phase+=140/60/60;tracker.update(frame(t,phase%1<.09?.8:.03));}
 assert(tracker.state.bpm>128,JSON.stringify(tracker.state));
 // A new estimate settles after the finite window, without requiring future audio.
 assert(tracker.state.confidence>.4);assert(Number.isFinite(tracker.state.tempoTrend));
});
test('transport is continuous, bounded and recovers after seek, pauses and bad values',()=>{
 const tracker=new Tracker();let speed=1;
 for(let i=0;i<1800;i++){const s=tracker.update(frame(i/60,i%180<90?.9:0));assert(Math.abs(s.speed-speed)<.025);assert(s.speed>=.6&&s.speed<=1.55);speed=s.speed;}
 tracker.update(frame(0,NaN));assert(tracker.state.sampleCount<=1);tracker.update(frame(5,Infinity));
 assert(Object.values(tracker.state).filter(v=>typeof v==='number').every(Number.isFinite));
});

test('a rising then falling tempo produces opposite trend signs',()=>{
 const tracker=new Tracker();let phase=0,time=0;
 for(const [seconds,bpm,sign]of [[20,100,0],[18,140,1],[18,90,-1]]){
  let extreme=0;
  for(let i=0;i<seconds*60;i++){
   phase+=bpm/3600;const state=tracker.update(frame(time,phase%1<.09?.8:.03));time+=1/60;
   if(sign===1)extreme=Math.max(extreme,state.tempoTrend);
   if(sign===-1)extreme=Math.min(extreme,state.tempoTrend);
  }
  assert(Math.abs(tracker.state.bpm-bpm)<5);
  if(sign)assert(extreme*sign>.5);
 }
});

test('the BPM trace retains the dominant frequency of the pooled onset and gates the trend',()=>{
 const tracker=new Tracker();
 const input=(time,lo,hi)=>tracker.update({time,groups:{
  low:{low:25,high:250,enabled:true,level:lo},high:{low:250,high:20000,enabled:true,level:hi}
 }});
 input(0,0,0);input(.015,.4,0);input(.034,.4,.01);
 const bass=tracker.rows.at(-1);
 assert(bass.flux>0&&bass.peakHz<250);
 input(.067,.4,.5);
 assert(tracker.rows.at(-1).peakHz>250);
 input(.101,.4,.5);
 assert.equal(tracker.rows.at(-1).peakHz,null);
 assert.equal(tracker.state.trendReady,false);
 assert.equal(drive(tracker,20,120,60,.8,1).trendReady,true);
});

test('region weights follow live edges, toggles and reordered inputs without a revision',()=>{
 const tracker=new Tracker();
 const low={low:25,high:500,level:.4,enabled:true},high={low:260,high:20000,level:.9,enabled:true};
 const groups={low,high};
 const edits=[()=>{},()=>{low.high=900;},()=>{high.enabled=false;},()=>{low.level=.7;},
  ()=>{high.low=120;high.enabled=true;},()=>{delete groups.low;groups.low=low;},
  ()=>{low.high=20;},()=>{delete groups.high;},()=>{delete groups.low;}];
 for(const [i,edit] of edits.entries()){
  edit();
  const input={time:i/60,dt:1/60,features:{revision:9},groups,spectrum:new Float32Array(1024).fill(.2)};
  tracker.update(input);
  const fresh=new Tracker();
  fresh.update(input);
  assert.deepEqual(tracker.previous,fresh.previous);
 }
});

test('a delayed analyser tick advances the pulse by wall time without speeding the envelopes',()=>{
 for(const bpm of [90,120,150]){
  const tracker=new Tracker();
  drive(tracker,20,bpm);
  const {beatPhase,speed}=tracker.state;
  // A 200 ms stall between attacks, with the same 100 ms cap as app.js.
  const next=tracker.update(frame(tracker.lastTime+.2,.03,.1));
  const advanced=(next.beatPhase-beatPhase+1)%1*60/next.bpm;
  assert.ok(Math.abs(advanced-.2)<1e-9);
  assert.ok(Math.abs(next.speed-speed)<.05);
  const phase=next.beatPhase;
  const resumed=tracker.update(frame(tracker.lastTime+.65,.03,1/60));
  const step=(resumed.beatPhase-phase+1)%1*60/resumed.bpm;
  assert.ok(Math.abs(step-.1)<1e-9,'a restarted sample clock must not integrate the pause');
 }
});

test('alternating attack widths preserve the pulse without doubling quiet offbeats',()=>{
 for(const [strength,expected] of [[1,150],[.35,75]]){
  const tracker=new Tracker();
  // Equal-width FFT windows can straddle a bucket boundary on alternate beats.
  for(let i=0;i<192;i++){
   const offset=i%24;
   tracker.rows.push({time:i/30,flux:offset===0?1:offset===12||offset===13?strength:0});
  }
  tracker.estimate(191/30);
  assert.ok(Math.abs(tracker.targetBpm-expected)<2,tracker.targetBpm);
 }
});
