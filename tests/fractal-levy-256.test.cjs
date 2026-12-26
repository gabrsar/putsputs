const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const api={};
new Function('window',readFileSync(require.resolve('../music-window.js'),'utf8'))(api);
const draw=new Function('p','a','s','window',readFileSync(require.resolve('../presets/fractal-julia.js'),'utf8'));
function simulate(fps){
 const group={low:25,high:240,enabled:true,level:.95};
 const a={dt:1/fps,analysisDt:1/fps,groups:[group],shaderScale:1,seed:1337,presetParams:{model:256}};
 const s={curves:{draw(){}}};
 let frame=0;
 return {a,s,tick(hit){
  group.hit=hit;
  a.time=frame++/fps;
  const index=s.levy?.index??0;
  draw({width:1280,height:720},a,s,api);
  return s.levy.index!==index;
 }};
}

test('256 keeps responding to closely spaced attacks above the common rearm threshold',()=>{
 for(const fps of [30,60,120]){
  const {tick}=simulate(fps);
  let hits=0;
  for(let i=0;i<fps*25;i++)if(tick(i%(fps/5)===0))hits++;
  assert.equal(hits,125);
 }
});
test('256 sustains motion without relaunching held attacks, then respects reduced motion',()=>{
 const {a,s,tick}=simulate(60);
 assert.ok(tick(true));
 for(let i=0;i<600;i++)assert.equal(tick(true),false);
 const b=s.levy,positions=b.lines.slice();
 for(let i=0;i<60;i++)assert.equal(tick(false),false);
 assert.notDeepEqual(positions,b.lines);
 assert.equal(b.lines[0],Math.fround(-.435));
 assert.equal(b.lines[12*b.count-10],Math.fround(.435));
 for(let i=0;i<b.count;i+=2){
  const j=12*i,p=b.lines;
  assert.equal(p[j+2],p[j+12]);assert.equal(p[j+3],p[j+13]);
  const first=Math.hypot(p[j]-p[j+2],p[j+1]-p[j+3]);
  const second=Math.hypot(p[j+2]-p[j+14],p[j+3]-p[j+15]);
  assert.ok(Math.abs(first-second)<1e-6);
 }
 a.reducedMotion=true;tick(false);
 const still=b.lines.slice();
 for(let i=0;i<60;i++)assert.equal(tick(i%12===0),false);
 assert.deepEqual(still,b.lines);
 assert.ok(b.fronts.every(v=>v===0));
});
