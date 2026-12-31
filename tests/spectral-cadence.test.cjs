const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');

function runner(name,stereo=false){
  const noop=()=>{};
  const ctx=new Proxy({createLinearGradient:()=>({addColorStop:noop})},{get:(obj,key)=>obj[key]??noop});
  const document={createElement:()=>({getContext:()=>ctx})};
  class Path2D {moveTo(){} lineTo(){} quadraticCurveTo(){}}
  const draw=new Function('p','a','s','document','Path2D',fs.readFileSync(require.resolve('../presets/spectral-'+name+'.js'),'utf8'));
  const state={},p={width:640,height:360,drawingContext:ctx};
  const signal={spectrum:new Float32Array(1024).fill(.15),level:.5};
  const audio={...signal,groups:[{low:50,high:120,enabled:true,db:-44,color:'white'}],
    stereo:{available:stereo,left:signal,right:{spectrum:new Float32Array(1024),level:0}}};
  return t=>{
    audio.analysisTime=t;
    draw(p,audio,state,document,Path2D);
    return state.rows??state.sides.map(side=>side.threads);
  };
}

for(const [name,rate] of [['weave',12],['stereo',24]]){
  test(name+' keeps its deposition rate at 30, 60 and 120 Hz and resets after a seek',()=>{
    for(const fps of [30,60,120]){
      const tick=runner(name),read=t=>name==='weave'?tick(t):tick(t)[0];
      const t0=8.42;
      for(let i=0;i<4*fps;i++)read(t0+i/fps);
      const rows=read(t0+(4*fps-1)/fps);
      assert.equal(rows.length,4*rate);
      assert.ok(rows.every(({born},i)=>Math.abs(born-t0-i/rate)<1e-6));
      assert.equal(read(t0+1).length,1);
      assert.equal(read(t0+21).length,1);
    }
  });
}
test('a silent right channel keeps its own empty history',()=>{
  const tick=runner('stereo',true);
  for(let i=0;i<360;i++)tick(i/30);
  const [left,right]=tick(12);
  assert.ok(left.length>=114&&left.length<=116);
  assert.equal(right.length,0);
});
