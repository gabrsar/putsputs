const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../render-quality.js'),'utf8');
function simulate(mode='auto',shader=true){
 const sketch={width:1920,height:1080,drawingContext:{},pixelDensity(v){return v}};
 const output={};
 const context={document:{},window:{devicePixelRatio:1},performance};
 vm.runInNewContext(source,context);
 const quality=context.createRenderQuality({value:mode},{},output);
 quality.reset(sketch);
 return (fps,seconds)=>{
  sketch.deltaTime=1000/fps;
  for(let i=0;i<fps*seconds;i++)quality.observe(sketch,shader);
  quality.apply(sketch,{nativeShader:shader,directWebGL:true});
  return {...output};
 };
}
test('sustained overload halves dimensions, then recovers in steps',()=>{
 const run=simulate();
 assert.equal(run(30,1.4).shaderScale,.5);
 assert.equal(run(30,1).shaderScale,.25);
 assert.equal(run(30,3).shaderTier,0);
 assert.equal(run(60,3).shaderScale,.3);
 assert.equal(run(60,40).shaderScale,2);
});
test('a failed probe returns to the stable scale and narrows the next step',()=>{
 const run=simulate();
 assert.equal(run(60,3).shaderScale,1.2);
 assert.equal(run(30,1).shaderScale,1);
 assert.equal(run(60,3).shaderScale,1.1);
});
test('canvas adapts to moderate load and manual resolution stays fixed',()=>{
 const run=simulate('auto',false);
 assert.equal(run(48,1.5).pixelDensity,.9);
 assert.equal(run(60,35).renderScale,2);
 assert.equal(simulate('detail')(25,5).shaderScale,1);
});

test('symbol rain probes live audio, backs off on missed worker frames and waits before retrying',()=>{
 const p={width:3840,height:2160,deltaTime:1000/60};
 const a={level:0},control={value:'auto'};
 const context={document:{},window:{devicePixelRatio:1},performance};
 vm.runInNewContext(source,context);
 const quality=context.createRenderQuality(control,{},a);
 const code=fs.readFileSync(require.resolve('../presets/motion-study-09.frag'),'utf8');
 const sync=quality.scene('09',code,{},null);
 sync(p);
 let completed=0;
 function run(seconds,rate=60){
  for(let i=0;i<seconds*60;i++){
   completed+=rate/60;
   quality.observe(p,true,true,false,false,Math.floor(completed));
  }
  return a.rainLimit;
 }
 assert.equal(run(5),120);
 a.level=.3;
 assert.equal(run(4),140);
 assert.equal(run(1,48),98);
 assert.equal(run(15),98);
 assert.ok(run(8)>98);
 assert.equal(run(30),200);
 control.value='detail';
 sync(p);
 assert.equal(run(5),undefined);
 control.value='auto';
 quality.scene('other','',{},null)(p);
 assert.equal(run(5),undefined);
});
