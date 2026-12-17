const test=require('node:test');
const assert=require('node:assert/strict');
const src=require('node:fs').readFileSync(require.resolve('../presets/terrain-history.js'),'utf8');
const sample=new Function('a','s','p',src.slice(0,src.indexOf('s.liftEnergy??='))+'\nreturn values;');

test('Terrain keeps bass, mids and treble in order without wrapping or drifting',()=>{
  for(const active of [0,5,9]){
    const groups=Array.from({length:10},(_,i)=>({
      low:25*2**i,high:50*2**i,enabled:true,db:i===active?0:-120
    })).reverse();
    const state={g:{}};
    for(let frame=0;frame<200;frame++){
      const row=sample({groups,analysisDt:.1},state,{width:1280,height:720});
      assert.equal(row.indexOf(Math.max(...row)),Math.round(active*(row.length-1)/9));
      if(active!==0)assert.equal(row[0],0);
      if(active!==9)assert.equal(row.at(-1),0);
    }
  }
});
