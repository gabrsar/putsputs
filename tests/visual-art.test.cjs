const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const source=id=>fs.readFileSync(require.resolve('../'+id+'.js'),'utf8');

test('Mirrors share one attack, ignore sustained energy and respect reduced motion',()=>{
 const api={};
 new Function('window',source('kaleido-folds'))(api);
 const s={},a={analysisDt:.05,rhythm:{onset:1}};
 const pulse=level=>api.avsFoldPulse(a,s,level);
 assert.deepEqual(pulse(.5),{front:0,pressure:1});
 a.rhythm.onset=0;
 for(let i=0;i<15;i++)pulse(.5);
 assert.ok(pulse(.5).front>1);
 assert.equal(pulse(.9).front,0);
 a.reducedMotion=true;
 assert.equal(pulse(1).pressure,0);
});

test('Terrain shading uses only recorded slopes and leaves positions untouched',()=>{
 const code=source('presets/terrain-history');
 const start=code.indexOf('function shadeSlice(');
 const shade=new Function('clamp',code.slice(start,code.indexOf('\n}',start)+2)+';return shadeSlice')(v=>Math.min(1,Math.max(0,v)));
 const row=[[0,20,0],[12,0,0],[24,20,0]];
 const before=row.map(p=>p.slice());
 const light=shade(row).map(p=>p[3]);
 assert.deepEqual(row.map(p=>p.slice(0,3)),before);
 assert.ok(light[1]>light[2]&&light[2]>light[0]);
 row.forEach(p=>p[2]-=4800);
 assert.deepEqual(shade(row).map(p=>p[3]),light);
});
