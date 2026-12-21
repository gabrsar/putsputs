const test=require('node:test'),assert=require('node:assert/strict');
const src=require('node:fs').readFileSync(require.resolve('../presets/fractal-julia.js'),'utf8');
const construct=new Function(src.slice(src.indexOf('function constructCurve'))+';return constructCurve')();
test('recursive curves have bounded orders and matching vertex counts across audio endpoints',()=>{
 for(const [shape,n,count] of [[8,4,6480],[16,5,3072],[32,12,4095],[64,6,4095],[128,13,8192],[256,12,4096],[512,5,16807]]){
  for(const bend of [0,1]){
   const path=construct(shape,n,bend);
   assert.equal(path.length,count*5);
   assert.ok(path.every(Number.isFinite));
   if(shape===16)assert.ok(Math.hypot(path[0]-path.at(-3),path[1]-path.at(-2))<1e-5);
  }
 }
});
const draw=new Function('p','a','s','window','ShaderStudio',src);
function frame(shape,response,level){
 const result={},state={curves:{draw(p,a,m,id,order,warp,palette,time,zoom){Object.assign(result,{order,warp,palette,time,zoom})},dispose(){}}};
 const shader={setUniform(k,v){result[k]=v},draw(){}};
 const api={avsShaderAudio:()=>({body:[level,level,level],spectrum:Array(12).fill(level)}),avsFractalBungee:(s,dt,v)=>v};
 for(let i=0;i<30;i++)draw({width:800,height:600},{dt:.01+level*.02,analysisDt:1/60,shaderScale:1,presetParams:{model:shape|response}},state,api,{compile:()=>shader});
 return result;
}
test('single-channel responses isolate color, formula, depth and independent animation',()=>{
 for(const shape of [0,4,64]){
  for(const mode of [1024,2048,4096,8192]){
   const a=frame(shape,mode,0),b=frame(shape,mode,.8);
   assert.equal(a.time,b.time);
   if(shape===64){
    for(const [key,id] of [['warp',1024],['palette',2048],['order',4096]])assert.equal(a[key]!==b[key],mode===id);
   }else{
    assert.equal(a.cameraZoom!==b.cameraZoom,mode===4096);
    assert.equal(a.reaction[0]!==b.reaction[0],mode===1024);
    assert.equal(a.reaction[1]!==b.reaction[1],mode===2048);
    if(mode!==1024)assert.deepEqual(a.juliaParameter,b.juliaParameter);
   }
   if(mode===8192)assert.deepEqual(a,b);
  }
 }
});

test('each array channel responds independently and variants survive silence',()=>{
 for(const shape of [0,4]){
  for(const [i,flag] of [65536,131072,262144].entries()){
   const {arrayMotion}=frame(shape,flag|524288,.8);
   assert.deepEqual(Array.from(arrayMotion,x=>x>0),[i===0,i===1,i===2,true]);
  }
  assert.deepEqual(Array.from(frame(shape,8192|524288,.8).arrayMotion),[0,0,0,1]);
 }
});
test('spin history replays the same gesture in seconds across frame rates and wraparound',()=>{
 const api={};
 const source=require('node:fs').readFileSync(require.resolve('../music-window.js'),'utf8');
 new Function('window',source.slice(source.indexOf('window.avsSpinTrail=')))(api);
 for(const fps of [30,60,120]){
  const state={},angles=[0];
  for(let i=1;i<=fps*5;i++){
   const sample=api.avsSpinTrail(state,{},.35,i%fps===0?1:0,1/fps);
   angles.push(sample(0));
   for(const delay of [.8,2]){
    assert.ok(Math.abs(sample(delay)-angles[Math.max(0,i-delay*fps)])<1e-6);
   }
  }
  assert.ok(angles.at(-1)>1);
  assert.equal(api.avsSpinTrail(state,{reducedMotion:true},1,1,1/fps)(0),0);
 }
});
