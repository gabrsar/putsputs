const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');

for(const id of ['glass','silk']){
  test(id+' presents one still when selected while paused without building up ink',()=>{
    const draw=new Function('p','a','s','window',fs.readFileSync(require.resolve('../presets/kaleido-'+id+'.js'),'utf8'));
    let alpha=0;
    const noop=()=>{};
    const surface=o=>new Proxy({width:640,height:360,drawingContext:{save:noop,restore:noop,drawImage:noop},...o},
      {get:(target,key)=>target[key]??noop});
    const g=surface({canvas:{},fill:(_h,_s,_v,a)=>{alpha=Math.max(alpha,a)},
      resizeCanvas(w,h){this.width=w;this.height=h}});
    const p=surface({createGraphics:()=>g});
    const host={avsFoldPulse:()=>({}),avsNestedKaleido:(_g,_p,o)=>{alpha=Math.max(alpha,o.frameAlpha)}};
    const a={time:35,dt:0,analysisDt:0,pausedRedraw:true,groups:[{enabled:true,low:30,high:80,db:-22}]};
    const s={};
    const frame=()=>{alpha=0;draw(p,a,s,host);return alpha};
    assert.ok(frame()>0);
    assert.equal(frame(),0);
    p.width=360;p.height=640;
    assert.ok(frame()>0);
    assert.equal(frame(),0);
    assert.equal(s.glints?.length??s.symmetryHold,0);
  });
}
