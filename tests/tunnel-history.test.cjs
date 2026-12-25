const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'..');
function renderer(file){
 const gl=new Proxy({TEXTURE0:0,TEXTURE1:1,TEXTURE2:2,
  createProgram:()=>({}),createShader:()=>({}),createTexture:()=>({}),
  getShaderParameter:()=>true,getProgramParameter:()=>true,getUniformLocation:(_,name)=>name,
  getExtension:()=>({loseContext(){}})
 },{get:(target,key)=>key in target?target[key]:(...args)=>{}});
 const context={window:{},document:{createElement:()=>({width:0,height:0,getContext:()=>gl,remove(){}})}};
 vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(root,'music-window.js'),'utf8'),context);
 const draw=vm.runInContext('(function(p,a,s){'+fs.readFileSync(path.join(root,'presets',file),'utf8')+'\n})',context);
 const p={width:960,height:540,drawingContext:{drawImage(){}}},state={};
 const step=(time,level,dt=1/60,visualHistory=[])=>draw(p,{time,dt,visualHistory,seed:1337,renderScale:.5,directWebGL:true,presentWebGL(){},groups:{low:{low:25,high:250,level,enabled:true,hit:time%1<dt},mid:{low:250,high:4000,level:level*.7,enabled:true},high:{low:4000,high:20000,level:level*.4,enabled:true}},music:{energy:level,spectralCenter:level,trend:level*.2}},state);
 return {state,p,step};
}
for(const [file,key,count]of [['prism-tunnel.js','prismHistory',96],['shader-tunnel.js','tunnel',64],['hyperdrive.js','hyper',128]]){
 test(file+': material and geometry snapshots survive music changes and resize unchanged',()=>{
  const f=renderer(file);f.step(0,.1);const record=f.state[key].records[0],snapshot=JSON.stringify(record);
  assert(Object.isFrozen(record));
  for(let i=1;i<=120;i++)f.step(i/60,.95);
  assert(f.state[key].records.includes(record));assert.equal(JSON.stringify(record),snapshot);
  assert.notEqual(JSON.stringify(f.state[key].records[0]),snapshot);
  f.p.width=390;f.p.height=844;f.step(121/60,.7);
  assert.equal(JSON.stringify(record),snapshot);assert.equal(f.state[key].records.length,count);
  for(let i=122;i<1200;i++)f.step(i/60,.5+.4*Math.sin(i*.1));
  assert.equal(f.state[key].records.length,count);
  assert(f.state[key].records.every(r=>Object.isFrozen(r)));
  assert(f.state[key].records.every(r=>Number.isFinite(r.born)&&Number.isFinite(r.serial)));
  f.state.dispose();
 });
}

test('Hyperdrive opens with relief, retains real history and leaves new silent rows dark',()=>{
 const f=renderer('hyperdrive.js');
 f.step(24,0,0,[{time:12,groups:[{low:25,high:13000,recordedLevel:.8}]}]);
 const levels=i=>f.state.hyper.records[i].colors.filter((_,k)=>k%4===3);
 assert.ok(Math.min(...levels(50))>.8);
 assert.ok(Math.max(...levels(80))-Math.min(...levels(80))>.25);
 const wall=levels(80);
 f.step(25,0,.1);
 f.step(0,0,0);
 assert.deepEqual(levels(80),wall);
 assert.ok(Math.max(...levels(50))<.8);
 for(let i=1;i<=310;i++)f.step(i/10,0,.1);
 assert.ok(f.state.hyper.records.every(row=>row.born>=0&&row.colors.every((v,k)=>k%4!==3||v===0)));
 f.state.dispose();
});

test('Hyperdrive wraps two mirrored spectra without a seam',()=>{
 const f=renderer('hyperdrive.js');f.step(0,.8);
 const colors=f.state.hyper.records[0].colors;
 for(let i=1;i<32;i++){
  assert.deepEqual(colors.slice(i*4,i*4+4),colors.slice((64-i)*4,(64-i)*4+4));
  assert.deepEqual(colors.slice(i*4,i*4+4),colors.slice((64+i)*4,(64+i)*4+4));
 }
 f.state.dispose();
});

test('Hyperdrive has one wall pass, retains rotation history and spawns no objects',()=>{
 const f=renderer('hyperdrive.js');f.step(0,.5);
 const record=f.state.hyper.records[0];
 for(let i=1;i<=120;i++)f.step(i/60,.8);
 assert.equal(f.state.surface.mesh,undefined);
 assert.equal(f.state.surface.needsDepth,undefined);
 assert(f.state.hyper.records[0].rotation>record.rotation);
 assert.equal(Math.abs(record.rotation),0);
 f.state.dispose();
});
