const test=require('node:test');
const assert=require('node:assert/strict');
const src=require('node:fs').readFileSync(require.resolve('../presets/fractal-julia.js'),'utf8');
const [curve,ribbon]=new Function(src.slice(src.indexOf('function constructCurve'))+
 ';return [constructCurve,dragonRibbon]')();

test('128: quarter turns, a fixed hinge and a continuous ribbon across successive orders',()=>{
 for(let n=7;n<=12;n++){
  const path=curve(128,n),pair=ribbon(n),previous=ribbon(n-1);
  const pitch=1.14/Math.SQRT2**n;
  assert.equal(pair.length,24*2**n);
  assert(pair.every(Number.isFinite));
  for(let i=5;i<path.length;i+=5){
   const dot=(path[i]-path[i-5])*(path[i+2]-path[i])+
    (path[i+1]-path[i-4])*(path[i+3]-path[i+1]);
   assert(Math.abs(dot)<.00002*pitch*pitch);
  }
  for(let i=12;i<pair.length;i+=12){
   for(const k of [0,1,4,5])assert.equal(pair[i+k],pair[i+k-10]);
   assert.equal(pair[i+9],pair[i-1]);
  }
  for(const k of [0,4]){
   const mid=pair.length/2+k;
   assert(Math.hypot(pair[mid]-.1,pair[mid+1]+.38)<1e-6);
  }
  // A collapsed new corner lies on the previous leg. Both ends
  // of every existing bevel agree exactly at the handoff.
  for(let i=0;i<previous.length;i+=24){
   for(let k=0;k<4;k++)assert.equal(pair[2*i+4+k],previous[i+k]);
   for(let k=0;k<2;k++){
    const midpoint=(previous[i+12+k]+previous[i+14+k])/2;
    assert(Math.abs(pair[2*i+28+k]-midpoint)<1e-6);
   }
  }
 }
});

test('128: both visits to a contact turn away, with no shared vertex on the drawn path',()=>{
 const path=curve(128,8),pair=ribbon(8),seen=new Map();
 let seam=0,local=0;
 for(let i=0;i<256;i++){
  const x=path[5*i],y=path[5*i+1],key=[x.toFixed(5),y.toFixed(5)].join();
  if(!seen.has(key)){seen.set(key,i);continue;}
  const j=seen.get(key),opposite=j<128&&i>128;
  if(opposite)seam++;else local++;
  const center=(v,k)=>(pair[24*v+k]+pair[24*v+k+2])/2;
  for(const v of [i,j])assert.equal(pair[24*v+8],Math.fround(opposite?1:.42));
  assert(Math.hypot(center(i,0)-center(j,0),center(i,1)-center(j,1))>.03);
 }
 assert.deepEqual([seam,local],[11,56]);
});

test('128: held sound, stereo handoff, peak decay, reduced motion and silence',()=>{
 const draw=new Function('p','a','s','window',src);
 const live={body:[.9,.7,.65],attack:[.8,0,0],phrase:.9,pan:-1};
 const s={curves:{draw(){}}},a={dt:.05,analysisDt:.05,shaderScale:1,shaderTier:3,presetParams:{model:128}};
 const tick=()=>draw({width:1280,height:720},a,s,{avsShaderAudio:()=>live});
 for(let i=0;i<160;i++)tick();
 const d=s.dragon;
 assert.equal(d.pass,1);assert.equal(s.accent,1);assert.equal(d.peak,0);
 assert.equal(d.lead,-1);assert(s.order>7);
 live.pan=1;live.attack[0]=0;
 for(let i=0;i<60;i++)tick();
 live.attack[0]=1;tick();
 assert.deepEqual([d.previous,d.lead,d.peak],[-1,1,1]);
 tick();assert(d.peak>0&&d.peak<1);
 a.reducedMotion=true;tick();
 assert.deepEqual([s.order,d.focus,d.peak,s.waves[1]],[7,0,0,0]);
 a.reducedMotion=false;a.presetParams.model=128|8192;
 for(let i=0;i<80;i++)tick();
 assert.deepEqual([s.order,d.focus,d.peak,s.waves[1]],[7,0,0,0]);
});
