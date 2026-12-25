const test=require('node:test');
const assert=require('node:assert/strict');
const src=require('node:fs').readFileSync(require.resolve('../presets/terrain-history.js'),'utf8');
const sample=new Function('a','s','p',src.slice(0,src.indexOf('if(!s.rows.length'))+'\nreturn sampleStrip(a).values;');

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

const strip=new Function('a','s','p',src.slice(0,src.indexOf('const abnormal=')));
test('history replays only past samples, then stable foothills fill the missing distance',()=>{
 const frame=(time,level)=>({time,analysisDt:1/12,groups:[{low:25,high:200,enabled:true,recordedLevel:level}]});
 const state={g:{},rows:[],lastSample:-Infinity,noise:()=>.6,preparing:true};
 const a={...frame(8,.9),visualHistory:[frame(-17,.4),frame(7,.2),frame(7.5,.6),frame(8,.9)]};
 const p={width:960,height:540};
 strip(a,state,p);
 assert.deepEqual(state.rows.map(r=>r.born),[7,7.5]);
 assert.ok(state.rows[0].values[0]<state.rows[1].values[0]);
 state.preparing=false;
 strip(a,state,p);
 assert.equal(state.rows.length,3);
 assert.ok(state.foothills.length>80);
 assert.ok(state.foothills.at(-1).born<7);
 const first=JSON.stringify(state.rows[0]),ridge=JSON.stringify(state.foothills.at(-1));
 strip(frame(9,.1),state,p);
 assert.equal(JSON.stringify(state.rows[0]),first);
 assert.equal(JSON.stringify(state.foothills.at(-1)),ridge);
 strip(frame(33,.2),state,p);
 assert.equal(state.foothills.length,0);
});

test('tutorial terrain travels 50% faster and resumes normal speed without a jump',()=>{
 const state={g:{},rows:[],lastSample:-Infinity,noise:()=>.6};
 const render=(time,intro={})=>{
  strip({time,analysisDt:.1,groups:[],...intro},state,{width:960,height:540});
  return state.rows.at(-1).born;
 };
 assert.equal(render(10,{introHeat:0}),10);
 assert.equal(render(11,{introHeat:0}),11.5);
 assert.equal(render(12,{introActivated:true}),13);
 assert.equal(render(13),14);
});
