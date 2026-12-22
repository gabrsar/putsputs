const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../visual-transition.js'),'utf8');

test('crossfades reuse texture storage and release it on completion or cancellation',()=>{
 const allocations=[],uploads=[];
 const gl=new Proxy({
  getProgramParameter:()=>true,
  isContextLost:()=>false,
  texImage2D(...args){allocations.push(args.length===9?args.slice(3,5):[args[5].width,args[5].height]);},
  texSubImage2D(...args){uploads.push(args.at(-1));},
 },{get:(target,key)=>target[key]??(()=>{})});
 const ctx={save(){},restore(){},setTransform(){},fillRect(){},drawImage(){}};
 const canvas=()=>({width:1280,height:720,getContext:type=>type==='webgl2'?gl:ctx});
 const window={};
 vm.runInNewContext(source,{window,document:{createElement:canvas},matchMedia:()=>({matches:true})});
 const transition=window.visualTransition;
 const stage=canvas(),host={deltaTime:100,push(){},pop(){}};
 let disposed=0;
 const begin=()=>transition.begin(stage,{fn(){},state:{dispose(){disposed++;}},mode:{nativeShader:false}});
 const render=()=>transition.render(host,{},()=>{});

 begin();
 render();render();
 assert.deepEqual(allocations,[[1280,720],[1280,720]]);
 assert.equal(uploads.length,2);
 render();render();
 assert.equal(transition.active,false);
 assert.equal(disposed,1);
 assert.deepEqual(allocations.slice(2),[[1,1],[1,1]]);

 begin();
 render();
 transition.cancel();
 assert.equal(disposed,2);
 assert.deepEqual(allocations.slice(4),[[1280,720],[1280,720],[1,1],[1,1]]);
});

test('a captured frame survives the first incoming draw and a rapid switch',()=>{
 const ctx={
  save(){},restore(){},setTransform(){},
  fillRect(){this.canvas.frame='black';},
  drawImage(source){this.canvas.frame=source.frame;},
 };
 const canvas=frame=>{
  const result={width:640,height:360,frame};
  const context=Object.assign({canvas:result},ctx);
  result.getContext=type=>type==='2d'?context:null;
  return result;
 };
 const window={};
 vm.runInNewContext(source,{window,document:{createElement:()=>canvas()},matchMedia:()=>({matches:false})});
 const transition=window.visualTransition;
 const old=canvas('last visible frame'),stage=canvas('empty host');
 const host={deltaTime:50,push(){},pop(){}};
 let disposed=0;
 const previous=()=>({fn(){assert.fail('snapshot should not redraw the old preset');},
  state:{dispose(){disposed++;}},mode:{nativeShader:true}});
 transition.begin(stage,previous(),transition.capture(old));
 assert.equal(stage.frame,'last visible frame');
 transition.render(host,{},()=>{stage.frame='first incoming frame';});
 assert.equal(stage.frame,'last visible frame');
 transition.begin(stage,previous(),transition.capture(stage));
 assert.equal(stage.frame,'last visible frame');
 assert.equal(disposed,1);
 assert.ok(transition.recover());
 assert.equal(stage.frame,'last visible frame');
 assert.equal(disposed,1);
});

test('both presets keep drawing until the outgoing renderer is released',()=>{
 const ctx={save(){},restore(){},setTransform(){},fillRect(){},drawImage(){}};
 const canvas=()=>({width:640,height:360,getContext:type=>type==='2d'?ctx:null});
 const window={};
 vm.runInNewContext(source,{window,document:{createElement:canvas},matchMedia:()=>({matches:false})});
 const transition=window.visualTransition;
 const stage=canvas(),host={deltaTime:16,push(){},pop(){}};
 const outgoingHost={...host,canvas:canvas()};
 let outgoingDraws=0,incomingDraws=0,released=0;
 transition.begin(stage,{
  fn(p){assert.equal(p,outgoingHost);outgoingDraws++;},host:outgoingHost,
  state:{},mode:{nativeShader:true},animateOutgoing:true,
  releaseHost(){released++;},
 },transition.capture(stage));
 const draw=()=>transition.render(host,{},()=>{incomingDraws++;});
 draw();
 host.deltaTime=80;
 for(let i=0;i<17;i++)draw();
 assert.equal(outgoingDraws,17);
 assert.equal(released,0);
 draw();
 assert.equal(outgoingDraws,18);
 assert.equal(incomingDraws,19);
 assert.equal(released,1);
 assert.equal(transition.active,false);
});

test('movement depends on both scenes, rhythm confidence and accessibility',()=>{
 const plan=new Function(source.slice(source.indexOf(' const clamp='),source.indexOf(' const vertex='))+';return direction;')();
 const terrain='file:presets/terrain-history.js',tunnel='file:presets/prism-tunnel.js';
 assert.equal(plan(terrain,tunnel).handoff,true);
 assert.equal(plan(tunnel,'kaleido-glass').iris,true);
 assert.equal(plan(terrain,'fft-playground').reveal,false);
 assert.equal(plan(terrain,tunnel,{},true).duration,.35);
 assert.equal(plan(terrain,tunnel,{},false,true).handoff,false);
 assert.equal(plan(terrain,tunnel,{bpm:120,confidence:.2}).duration,1.52);
 assert.equal(plan(terrain,tunnel,{bpm:120,confidence:.9}).duration,1.5);
});
