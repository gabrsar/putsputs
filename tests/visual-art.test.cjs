const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const source=id=>fs.readFileSync(require.resolve('../'+id+'.js'),'utf8');

test('Mandala propagates a single attack outward at the same audio time across frame rates',()=>{
 const draw=new Function('p','a','s','Path2D',source('presets/ink-mandala'));
 class Path {moveTo(x,y){this.radius=Math.hypot(x,y)}lineTo(){}closePath(){}addPath(){}}
 function render(fps,hit,reducedMotion=false){
  const rings=new Map(),s={};
  const ctx={fillRect(){},translate(){},save(){},rotate(){},restore(){},fill(){},
    stroke(path){if(path.radius)rings.set(path,path.radius)}};
  const p={width:700,height:700,drawingContext:ctx};
  for(let i=0;i<=fps*.5;i++){
   rings.clear();
   draw(p,{dt:1/fps,analysisDt:1/fps,presetParams:{model:128},rhythm:{onset:i?0:hit},reducedMotion},s,Path);
  }
  return Array.from(rings.values());
 }
 const delta=fps=>{
  const base=render(fps,0);
  assert.deepEqual(render(fps,1,true),base);
  return render(fps,1).map((x,i)=>x-base[i]);
 };
 const slow=delta(24),fast=delta(60);
 assert.equal(slow.length,12);
 assert.ok(slow[1]>10&&slow[11]<.01);
 slow.forEach((v,i)=>assert.ok(Math.abs(v-fast[i])<1e-6));
});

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
