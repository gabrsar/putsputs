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
