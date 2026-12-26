const test=require('node:test'),assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('../presets/fractal-julia.js'),'utf8');
const draw=new Function('p','a','s','window','ShaderStudio',source);
function scene(){
 const s={},frame={},shader={setUniform(key,value){frame[key]=value;},draw(){}};
 return (model,body=[0,0,0],reducedMotion=false)=>{
  const params={dt:.05,analysisDt:.05,shaderScale:1,presetParams:{model},reducedMotion};
  draw({width:1280,height:720},params,s,{avsShaderAudio:()=>({body})},{compile:()=>shader});
  return frame;
 };
}
const iterate=([x,y],[a,b])=>[x*x-y*y+a,2*x*y+b];
function onBoundary({cameraCenter:p,juliaParameter:c}){
 const fixed=iterate(iterate(p,c),c),next=iterate(fixed,c);
 assert.ok(2*Math.hypot(...fixed)>1);
 assert.ok(Math.hypot(next[0]-fixed[0],next[1]-fixed[1])<1e-10);
}

test('Julia 0 crosses from the period-two bulb to an escaping critical orbit',()=>{
 const render=scene(),[x,y]=render(0).juliaParameter;
 assert.ok(Math.hypot(x+1,y)<.25);
 let c;
 for(let i=0;i<160;i++)c=render(0,[.62,.7,.3]).juliaParameter;
 let z=[0,0];
 for(let i=0;i<200&&Math.hypot(...z)<=2;i++)z=iterate(z,c);
 assert.ok(Math.hypot(...z)>2);
});

test('Julia 0 keeps all four moving preimages on the boundary, including Bungee release',()=>{
 const render=scene(),seen=new Set();
 for(let i=0;i<1300;i++){
  const frame=render(2,[.5,.6+.3*Math.sin(i*.02),.5]);
  if(frame.cameraZoom>17){
   onBoundary(frame);
   const x=frame.cameraCenter[0];
   seen.add(Math.sign(x)*(Math.abs(x)>1?2:1));
  }
 }
 assert.equal(seen.size,4);
 let peak;
 for(let i=0;i<400;i++){peak=render(2);if(peak.cameraZoom>=24)break;}
 assert.ok(peak.cameraZoom>=24);
 for(let i=0;i<100;i++){
  const frame=render(0);
  if(frame.cameraZoom>8)onBoundary(frame);
 }
 assert.deepEqual(render(2,[1,1,1],true).cameraCenter,[0,0]);
});
