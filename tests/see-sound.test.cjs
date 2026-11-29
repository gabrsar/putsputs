const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../presets/see-sound.js'),'utf8');
function renderer(){
 const gl=new Proxy({}, {get:(_,key)=>key.startsWith('create')?()=>({}):key==='getShaderParameter'||key==='getProgramParameter'?()=>true:key==='getExtension'?()=>null:()=>{}});
 const element=()=>({style:{},setAttribute(){},append(){},remove(){},getContext:()=>gl});
 const document={createElement:element,getElementById:element,documentElement:{lang:'pt-BR',dataset:{}},addEventListener(){},removeEventListener(){}};
 const draw=vm.runInNewContext('(function(p,a,s){'+code+'})',{document,window:{},Float32Array,Math,Object,Error});
 const p={width:1200,height:800,drawingContext:{drawImage(){}}};
 const s={};
 return {s,frame(magnitude=0,hz=250,dt=1/60){draw(p,{dt,groups:{note:{enabled:true,low:hz*.95,high:hz*1.05,magnitude}}},s);return Math.max(...s.curve);}};
}
test('same pitch grows with measured magnitude; silence decays to a flat line',()=>{
 const r=renderer();assert.equal(r.frame(),0);
 for(let i=0;i<30;i++)r.frame(.01);
 const soft=Math.max(...r.s.curve),position=[...r.s.curve].indexOf(soft);
 for(let i=0;i<30;i++)r.frame(.06);
 const loud=Math.max(...r.s.curve);
 assert(loud>soft*2);assert.equal([...r.s.curve].indexOf(loud),position);
 for(let i=0;i<120;i++)r.frame();
 assert(Math.max(...r.s.curve)<1e-6);r.s.dispose();
});
test('higher frequencies move right; response is independent of frame rate',()=>{
 const measure=(hz,fps)=>{const r=renderer();for(let i=0;i<fps;i++)r.frame(.04,hz,1/fps);const peak=Math.max(...r.s.curve);return {peak,x:[...r.s.curve].indexOf(peak)};};
 const bass=measure(130,60),treble=measure(3100,60);
 assert(treble.x>bass.x+100);
 assert(Math.abs(bass.peak-measure(130,30).peak)<1e-5);
});
