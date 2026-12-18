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
