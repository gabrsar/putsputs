const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const source=name=>fs.readFileSync(require.resolve('../'+name),'utf8');
function scenes(){
 const run=new Function('window','p','a','s',source('presets/mograph.js'));
 const state={};
 run({drawMoGraph(){}},{},{shaderScale:.75},state);
 return state.scenes;
}
test('one MoGraph entry exposes nine editable parent geometries',()=>{
 assert.equal(source('preset-library.js').match(/path:'presets\/mograph[^']*'/g).length,1);
 assert.equal(scenes().length,9);
 for(const scene of scenes()){
  assert.ok(scene.formula.includes('pulse('));
  assert.ok(scene.formula.includes('alt'));
  const count=scene.count(scene.steps,scene.symmetry);
  assert.ok(count>100 && count<7000);
  assert.ok(scene.count(scene.steps+1,scene.symmetry)>count);
 }
});
test('heavy joints accelerate slowly, converge without overshoot and survive frame rate changes',()=>{
 const code=source('mograph.js');
 const spring=new Function(code.slice(code.indexOf('function spring('),code.indexOf('window.drawMoGraph='))+';return spring')();
 const sample=(mass,frames,dt)=>{
  const state=[0,0];
  for(let j=0;j<frames;j++)spring(state,0,1,3.6/Math.sqrt(mass),dt);
  return state[0];
 };
 assert.ok(sample(2,1,1/60)<.002);
 assert.ok(sample(2,20,1/60)<sample(.5,20,1/60));
 assert.ok(Math.abs(sample(2,60,1/60)-sample(2,30,1/30))<1e-8);
 assert.ok(sample(2,300,1/60)>.999&&sample(2,300,1/60)<=1);
});
test('beat travel uses analysis time independently of visual speed',()=>{
 const api={avsShaderAudio:()=>({body:[.4,.3,.2],attack:[0],pan:0,spectrum:new Float32Array(12)})};
 new Function('window',source('mograph.js'))(api);
 const gl=new Proxy({canvas:{}},{get:(obj,key)=>obj[key]??(()=>{})});
 const state={gl,u:{},silent:new Float32Array(16),time:0,energy:0,last:0,pan:0,ages:new Float32Array(16).fill(10),hits:new Float32Array(16)};
 const a={dt:.01,analysisDt:.05,presetParams:{propagation:2,mass:1},rhythm:{energy:.7,beatPulse:1},directWebGL:true,presentWebGL(){}};
 const draw=()=>api.drawMoGraph({width:800,height:600},a,state,scenes(),1);
 draw();
 assert.equal(state.hits[0],1);
 assert.equal(state.ages[0],0);
 a.rhythm.beatPulse=0;
 draw();
 assert.ok(Math.abs(state.ages[0]-.1)<1e-6);
 assert.ok(state.energy>0&&state.energy<.7);
 // A burst of closely spaced attacks must not evict the first wave mid-travel.
 for(let j=0;j<12;j++){
  a.rhythm.beatPulse=j%2;draw();
 }
 assert.ok([...state.ages].some(age=>Math.abs(age-1.3)<1e-5));
 const time=state.time;
 a.reducedMotion=true;
 draw();
 assert.equal(state.time,time);
});

test('spectral impulses stay local, ring after release and respect disabled groups',()=>{
 const code=source('mograph.js');
 const scoreFrame=new Function(code.slice(code.indexOf('function spring('),code.indexOf('window.drawMoGraph='))+';return scoreFrame')();
 const audio={spectrum:new Float32Array(12)};
 function run(enabled){
  const state={gl:{texSubImage2D(){}}};
  const a={detailMagnitude:new Float32Array(2048),detailBinHz:12,groups:{low:{low:25,high:220,enabled}}};
  a.detailMagnitude[8]=.18;
  for(let j=0;j<10;j++)scoreFrame(a,state,audio,1/60,1);
  const peak=Math.max(...state.score.levels);
  assert.equal(state.score.levels[32],0);
  a.detailMagnitude.fill(0);
  let reverse=false;
  for(let j=0;j<140;j++){
   scoreFrame(a,state,audio,1/60,1);
   reverse||=state.score.pendulums.some((v,i)=>i%2===0&&v<-.01);
  }
  assert.equal(reverse,enabled);
  assert.equal(state.score.head,22);
  return peak;
 }
 assert.ok(run(true)>.5);
 assert.equal(run(false),0);
});
