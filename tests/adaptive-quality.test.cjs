const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../app.js'),'utf8');
function simulate(mode='auto',shader=true){
 const sketch={width:1920,height:1080,drawingContext:{},pixelDensity(v){return v}};
 const context={sketch,qualityControl:{value:mode},libraryDialog:{},document:{},window:{devicePixelRatio:1},directWebGL:true,sharpCanvas:false,a:{},performance};
 vm.runInNewContext(source.slice(source.indexOf('let probeBase='),source.indexOf('function disposeCurrentState'))+
  'nativeShader='+shader+';resetAutoQuality();',context);
 return (fps,seconds)=>{
  sketch.deltaTime=1000/fps;
  for(let i=0;i<fps*seconds;i++)context.observeFrameTime(sketch);
  context.setRenderQuality(sketch);
  return {...context.a};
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
