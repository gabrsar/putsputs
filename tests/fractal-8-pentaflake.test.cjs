const {test}=require('node:test'),assert=require('node:assert/strict');
const src=require('node:fs').readFileSync(require.resolve('../presets/fractal-julia.js'),'utf8');
const [cells,advance]=new Function(src.slice(src.indexOf('function constructCurve'))+
 ';return [pentaflakeCells,pentaflakeScore]')();

test('Pentaflake 8 · canonical radii, inverted centre and exposed sides',()=>{
 for(let n=1;n<=4;n++){
  const a=cells(n),counts=[0,0,0,0,0,0];
  let edges=0;
  for(let i=0;i<a.length;i+=5){
   assert.ok(Math.abs(Math.abs(a[i+2])-.9*.38196601125**n)<1e-6);
   counts[a[i+3]]++;
   for(let bit=1;bit<=16;bit*=2)if(a[i+4]&bit)edges++;
  }
  assert.deepEqual(counts,Array(6).fill(6**(n-1)));
  assert.equal(edges,[0,20,100,560,3280][n]);
  if(n===1){assert.ok(a[2]<0&&a[7]>0);assert.equal(a[4],0);}
 }
});

test('Pentaflake 8 · entries follow eighth notes, including star traversal',()=>{
 for(const bpm of [90,120,150])for(const step of [1,2]){
  const s={detail:.48},entries=[];
  for(let i=0;i<240;i++){
   advance(s,{rhythm:{bpm,confidence:.8}},{body:[.4,.5,.4]},.01,.01,720,4096,step===1?8:524296);
   for(let j=0;j<5;j++)if(s.penta.open[j+1]>2)entries[j]??=i*.01;
  }
  for(let k=0;k<5;k++)assert.ok(Math.abs(entries[k*step%5]-30*k/bpm)<.011);
  assert.ok(s.penta.open.every(x=>x===3));
 }
});

test('Pentaflake 8 · one attack per envelope, local cooling, peak and reduced motion',()=>{
 const s={detail:.94},a={rhythm:{confidence:.1,bpm:180}};
 const tick=(attack,body=.6)=>advance(s,a,{body:Array(3).fill(body),attack:[attack,0,0]},.05,.05,1080,32768|4096,10);
 for(let i=0;i<40;i++)tick(.8);
 const v=s.penta;
 assert.equal(v.note,1);assert.equal(v.peak,0);assert.equal(v.interval,.21);
 assert.ok(v.heat[0]>v.heat[2]&&v.heat[0]<.1);
 tick(0);tick(1,1);assert.equal(v.peak,1);assert.equal(v.note,2);
 for(let i=0;i<65;i++)tick(0,0);
 assert.ok(v.open.every(x=>x===2));
 a.reducedMotion=true;s.detail=0;tick(1);
 assert.equal(v.dive,0);assert.equal(v.peak,0);assert.ok(v.heat.every(x=>!x));
});
