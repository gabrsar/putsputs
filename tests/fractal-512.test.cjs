const test=require('node:test'), assert=require('node:assert/strict');
const src=require('node:fs').readFileSync(require.resolve('../presets/fractal-julia.js'),'utf8');
const [mesh,score,advance]=new Function(src.slice(src.indexOf('function constructCurve'))+
 ';return [gosperMesh,gosperScore,gosperAdvance]')();
const key=(x,y)=>Math.round(x*1e5)+','+Math.round(y*1e5);
for(const n of [2,3,4])test('512 order '+n+' has exactly six open gates and 42 child gates',()=>{
 const lines=mesh(n),points=[],walls=[],length=7**n,step=1.42/Math.sqrt(7)**n;
 for(let i=0;i<lines.length;i+=12){
  const [x,y,u,v,,,,,tag,t,zone]=lines.subarray(i,i+12);
  if(tag){
   walls.push([(x+u)/2,(y+v)/2]);
   continue;
  }
  assert.equal(zone,Math.floor(points.length*7/length));
  assert.ok(Math.abs(t-points.length*7/length)<1e-6);
  assert.ok(Math.abs(Math.hypot(u-x,v-y)-step)<1e-6);
  if(points.length)assert.deepEqual(points.at(-1).end,[x,y]);
  points.push({x,y,end:[u,v]});
 }
 assert.equal(points.length,length);
 const [x,y]=points.at(-1).end;points.push({x,y});
 assert.equal(new Set(points.map(p=>key(p.x,p.y))).size,length+1);
 // Independent Euclidean check of every pair, including neighbouring
 // cells which are separated by hundreds of steps along the path.
 const owner=i=>Math.min(48,Math.floor(49*i/length));
 let crossings=0,children=0,closed=0;
 for(let i=0;i<length;i++){
  const a=points[i];
  for(let j=i+1;j<=length;j++){
   const b=points[j];
   if(Math.abs(a.x-b.x)>step+.00001||Math.abs(Math.hypot(a.x-b.x,a.y-b.y)-step)>1e-6)continue;
   const same=owner(i)===owner(j),x=(a.x+b.x)/2,y=(a.y+b.y)/2;
   const wall=walls.some(([u,v])=>Math.abs(x-u)<1e-6&&Math.abs(y-v)<1e-6);
   assert.equal(wall,!same&&j!==i+1,'cells '+i+' / '+j);
   if(wall)closed++;
   if(!same&&j===i+1){
    if(Math.floor(owner(i)/7)===Math.floor(owner(j)/7))children++;
    else crossings++;
   }
  }
 }
 assert.equal(crossings,6);assert.equal(children,42);assert.ok(closed>0);
});
test('512 calls visit all seven voices, reverse at ends, keep their origin and settle',()=>{
 const live={body:[1,1,1],spectrum:Array.from({length:12},(_,i)=>i/11)};
 for(const reverse of [0,524288]){
  const g=score(.34),s={clock:0,detail:0};
  const tick=(hit,mute=false,calm=false)=>advance(g,s,live,.05,.05,mute?0:515072,512|reverse,calm,hit);
  for(let i=0;i<12;i++){
   const slot=g.next,dir=(i<6?1:-1)*(reverse?-1:1);
   tick(.7);const gate=g.calls[slot];
   assert.equal(gate,dir>0?i%6+1:6-i%6);assert.equal(g.calls[slot+3],dir);
   for(let j=0;j<9;j++)tick(0);
   assert.equal(g.calls[slot],gate);
  }
  assert.deepEqual(Array.from(g.levels,v=>Math.round(6*v)),[0,1,2,3,4,5,6]);
  s.detail=1;
  for(let i=0;i<180;i++)tick(0);
  assert.ok(g.zoom>3&&g.zoom<4);
  const slot=g.next;
  tick(1);assert.ok(g.calls[slot]>g.focus&&g.calls[slot]<g.focus+1);
  assert.ok(g.calls[slot+2]>2);
  tick(1,false,true);
  assert.equal(g.zoom,1);assert.equal(g.x,0);assert.ok(!g.calls.some((v,i)=>i%4===2&&v));
  tick(1,true);assert.ok(!g.levels.some(Boolean));
 }
});
