const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const window={};
vm.runInNewContext(fs.readFileSync(require.resolve('../shader-finish.js'),'utf8'),{window});
function fixture(float=true,complete=true){
 const sizes=[],hdr=[],calls=[];
 const gl=new Proxy({
  TEXTURE0:100,FRAMEBUFFER_COMPLETE:1,
  getExtension:()=>float,getProgramParameter:()=>true,getUniformLocation:(_,name)=>name,
  createProgram:()=>({}),createTexture:()=>({}),createFramebuffer:()=>({}),
  checkFramebufferStatus:()=>Number(complete),
  texImage2D:(_,level,format,w,h)=>sizes.push([w,h]),
  uniform1i:(key,value)=>{if(key==='iLensHDR')hdr.push(value)},
  drawArrays:()=>calls.push('pass')
 },{get:(o,k)=>o[k]??(()=>{})});
 const surface={gl,program:{},renderScene:()=>calls.push('scene')};
 return {surface,sizes,hdr,calls,draw:(shaderTier,w=3840,name='shader-opal')=>window.drawFinishedShader(surface,w,2160,{shaderTier},name)};
}
test('optics reuse HDR targets and reset the scene uniform when quality changes',()=>{
 const f=fixture();
 f.draw(3);
 assert.deepEqual(f.sizes,[[3840,2160],[1920,1080],[960,540],[480,270],[240,135]]);
 assert.equal(f.calls.length,6);
 assert.deepEqual(f.hdr,[1,0]);
 f.draw(1);f.draw(0);f.draw(3);
 assert.equal(f.sizes.length,5);
 assert.deepEqual(f.hdr,[1,0,1,0]);
 f.draw(3,1920);
 assert.equal(f.sizes.length,10);
});
test('missing float targets and incomplete buffers preserve the original scene',()=>{
 for(const f of [fixture(false),fixture(true,false)]){
  f.draw(3);f.draw(3);
  assert.deepEqual(f.calls,['scene','scene']);
  assert.deepEqual(f.hdr,[]);
  assert.equal(f.surface.lens,null);
 }
});
test('new lens profiles leave the raw GLSL path intact when quality drops',()=>{
 for(const id of ['space-grid','space-planes','space-ring','bulb-atlas','club-fog','octogram']){
  const name='shader-'+id,f=fixture();
  f.draw(3,1920,name);
  assert.deepEqual(f.hdr,[1,0],name);
  f.draw(2,1920,name);
  assert.equal(f.calls.length,id.startsWith('space-')?7:8,name);
  f.draw(3,1920,name);
  assert.deepEqual(f.hdr,[1,0,1,0],name);
 }
});

test('temporal bloom reuses only far light for one frame and refreshes on cuts',()=>{
 const f=fixture();
 let time=0;
 const draw=(model=0,onset=0,width=960)=>{
  f.calls.length=0;
  window.drawFinishedShader(f.surface,width,540,{time:time+=1/60,analysisDt:1/60,
   temporalBloom:true,shaderTier:3,presetParams:{model},rhythm:{onset}},'shader-opal');
  return f.calls.length;
 };
 assert.deepEqual([draw(),draw(),draw(),draw(1),draw(1,1),draw(1,0,800)],[6,4,6,6,6,6]);
});

test('compact bloom keeps the original HDR scene and retires idle large targets',()=>{
 const f=fixture();
 const draw=(shaderTier,compactBloom)=>window.drawFinishedShader(f.surface,3840,2160,
  {shaderTier,compactBloom,renderBudgetBytes:256*1024*1024},'shader-opal');
 draw(3,false);draw(3,true);draw(3,true);
 assert.deepEqual(f.sizes.slice(5),[[960,540],[480,270],[240,135],[120,67]]);
 for(let i=0;i<60;i++)draw(0,false);
 assert.ok(f.surface.lens);
 draw(0,false);
 assert.equal(f.surface.lens,undefined);
 draw(3,false);
 assert.deepEqual(f.sizes.slice(-5),f.sizes.slice(0,5));
});
