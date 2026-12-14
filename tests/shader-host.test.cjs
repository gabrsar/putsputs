const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../shader-host.js'),'utf8');
for(const hz of [30,60,75,120,144]){
 test('shader pacing on a '+hz+' Hz display',()=>{
  let tick;
  const context={performance:{now:()=>0},document:{createElement:()=>({getContext:()=>({})})},
   requestAnimationFrame:fn=>{tick=fn;return 1;}};
  vm.runInNewContext(source,context);
  const host=context.createShaderHost({});
  let elapsed=0;
  host.draw=()=>{elapsed+=host.deltaTime;};
  host.frameRate(60);host.loop();
  for(let i=1;i<=hz*5;i++)tick(i*1000/hz);
  assert(Math.abs(host.frameCount-Math.min(60,hz)*5)<=1);
  assert(Math.abs(elapsed-5000)<17);
 });
}
