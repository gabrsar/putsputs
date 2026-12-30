const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../presets/reprise.js'),'utf8');
// Exercise the actual cadence controller with a complete, precomputed window.
// No timers, real FFT worker or compositor in this test.
const draw=new Function('v','now','a','player','document',`
 const {min,max,round}=Math,window={devicePixelRatio:1},q={duration:20,rate:48000};
 function dropSpectrum(v){v.spectrum=null}
 function spectrumPalette(){return []}
 ${source.slice(source.indexOf('function detailedSpectrum('),source.indexOf('function tempoHistory('))}
 return detailedSpectrum([{start:0,end:1}],false,[],600,250);
`);
function chart(limit){
 const v={worker:{postMessage(){}},spectrumLimit:limit};
 const doc={createElement:()=>({getContext:()=>({})})};
 let now=0;
 function tick(n,ms,host={},player={}){
  for(let i=0;i<n;i++){
   draw(v,now+=ms,host,player,doc);
   if(v.spectrum)v.spectrum.end=v.spectrum.columns*2;
   v.spectrumPending=null;
  }
  return v.spectrum?.level??-1;
 }
 return {tick,v};
}

test('An imposed cadence cannot lower FFT detail or trigger an upgrade',()=>{
 for(const limit of [30,24]){
  const host={presentationLimit:limit};
  assert.equal(chart().tick(240,1000/limit,host),1);
  assert.equal(chart(-1).tick(400,16,host),-1);
 }
 const {tick}=chart();
 assert.equal(tick(140,32),-1);
 assert.equal(tick(180,32),-1);
 // The first four-second interval may still contain slow frames.
 assert.equal(tick(399,20),0);
 assert.equal(tick(200,20),1);
});

test('Spectrum waits for sustained headroom and backs off on a failed upgrade',()=>{
 const {tick,v}=chart(-1);
 tick(190,20);
 tick(1,20,{qualitySuspended:true});
 tick(190,20);
 tick(1,20,{}, {visualPaused:true});
 tick(190,20);
 tick(1,5000);
 assert.equal(tick(199,20),-1);
 assert.equal(tick(1,20),0);
 // The worker rejected the denser view. Retry after eight seconds.
 v.spectrumLimit=-1;
 assert.equal(tick(399,20),-1);
 assert.equal(tick(2,20),0);
});
