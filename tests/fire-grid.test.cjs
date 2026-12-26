// Exercise the actual preset without a GPU. Keep the renderer alive between
// calls to distinguish simulation steps from repeated presentations.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../presets/shader-fire.js'),'utf8');
const grid=source.slice(source.indexOf('const {heatTexture,heatUniform}'),source.indexOf('if (a.drawFinishedShader)'));
const draw=new Function('mode','a','s','gl','audio','program',grid);
function fixture(){
 let uploads=0,seed=1337;
 const s={surface:{heatTexture:{}}},a={time:0,rand:()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)};
 const audio={body:[.3,.4,.2],spectrum:new Float32Array(12).fill(.5)};
 const gl={uniform1i(){},uniform2f(){},getUniformLocation(){return 1},activeTexture(){},bindTexture(){},
  texParameteri(){},texImage2D(){},texSubImage2D(...args){
   uploads++;
   const bytes=args.at(-1);
   assert.equal(bytes.length,s.heatWidth*(s.heatWidth===240?144:72));
   assert.ok(bytes.some(x=>x!==0));
  }};
 return {s,frame(mode,dt){a.time+=dt;a.dt=dt;draw(mode,a,s,gl,audio,{});return uploads;}};
}
for(const mode of [1,2,64]){
 test('heat mode '+mode+' only uploads completed steps, independent of the refresh rate',()=>{
  const a=fixture(),b=fixture();
  for(let i=0;i<30;i++){
   a.frame(mode,1/60);a.frame(mode,1/60);
   b.frame(mode,1/30);
  }
  assert.equal(a.frame(mode,0),30);
  assert.equal(b.frame(mode,0),30);
  assert.deepEqual(a.s.fireGrid.bytes,b.s.fireGrid.bytes);
  a.s.surface.heatTexture={};
  assert.equal(a.frame(mode,0),31);
  assert.equal(a.frame(mode,0),31);
  assert.equal(a.frame(mode===64?1:64,0),32);
 });
}
