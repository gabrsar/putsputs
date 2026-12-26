const test=require('node:test'),assert=require('node:assert/strict');
const src=require('node:fs').readFileSync(require.resolve('../presets/fractal-julia.js'),'utf8');
const draw=new Function('p','a','s','window',src);
function scene(width=1280,height=720,model=16){
 const s={curves:{draw(){}}},a={seed:1337,dt:1/60,analysisDt:1/60,shaderScale:1,presetParams:{model}};
 return {s,a,tick(level=0,hit=0){
  const live={body:[level,level,level],phrase:level,attack:[hit,0,0]};
  draw({width,height},a,s,{avsShaderAudio:()=>live});
  return s.koch;
 }};
}
function perimeter(k){
 const line=k.lines;
 assert.ok(k.count*12<=line.length);
 let length=0,start=-1,last=-1,count=0,sides=0;
 for(let j=0;j<k.count*12;j+=12){
  if(line[j+7])continue; // The triangular facet is not part of the path.
  if(start===-1)start=j;
  else{
   assert.equal(line[last+2],line[j]);
   assert.equal(line[last+3],line[j+1]);
   assert.equal(line[last+9]%1,line[j+8]);
  }
  if(line[j+8]===0)sides++;
  assert.ok(line[j+9]>line[j+8]);
  length+=Math.hypot(line[j+2]-line[j],line[j+3]-line[j+1]);
  last=j;count++;
 }
 assert.equal(sides,3);
 assert.equal(line[last+2],line[start]);
 assert.equal(line[last+3],line[start+1]);
 return {length,count};
}
test('Koch 16 keeps the three parametrized shores closed through growth, inversion and retreat',()=>{
 for(const [width,height,model] of [[390,844,16],[1280,720,524304],[3840,2160,18]]){
  const {tick}=scene(width,height,model);
  const buffer=tick().lines;
  let most=0;
  for(let i=0;i<600;i+=1){
   const k=tick(i<295?.9:0,i<295&&i%30===0?.65:0);
   assert.equal(k.lines,buffer);
   most=Math.max(most,perimeter(k).count);
  }
  assert.ok(most>48);
 }
});
test('Koch 16 reserves a complete 4/3 refinement for a rare strike, never a held envelope',()=>{
 const {tick}=scene();
 let k;
 for(let i=0;i<180;i++)k=tick(.72,.83);
 assert.equal(k.strikes,1);
 for(let i=0;i<240;i++)k=tick(.72,i%30===0?.83:0);
 assert.equal(k.ice,0);
 tick(.72,1);
 for(let i=0;i<14;i++)k=tick(.72);
 assert.equal(k.ice,1);
 const {length,count}=perimeter(k);
 assert.equal(count,3*4**k.crystal);
 assert.ok(Math.abs(length-3*.84*Math.sqrt(3)*(4/3)**k.crystal)<1e-5);
 for(let i=0;i<600;i++)k=tick();
 assert.equal(k.ice,0);
 assert.equal(perimeter(k).count,12);
});
test('Koch 16 freezes the lens in reduced motion and releases its geometry on a model switch',()=>{
 const {a,tick}=scene(1280,720,18);
 a.reducedMotion=true;
 for(let i=0;i<90;i++){
  const k=tick(.8,i%20?0:.95);
  assert.equal(k.zoom,1);assert.equal(k.strikes,0);
 }
 a.presetParams.model=128;
 assert.equal(tick(),null);
});
