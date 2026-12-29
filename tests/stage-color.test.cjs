const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {window:{StageColor:color}}=vm.runInNewContext(
 fs.readFileSync('stage-color.js','utf8')+';({window})',
 {window:{},URLSearchParams,location:{search:''}});
test('editable shaders retain early returns, data passes and custom outputs',()=>{
 const source='#version 300 es\nprecision highp float; out vec4 pixel;\n// void main(){}\nvoid main(){pixel=vec4(0.);return;}';
 const result=color.fragment(source);
 assert.match(result,/void ppStageMain\(\).*return;/);
 assert.match(result,/if\(ppOutputMode!=0\)pixel=/);
 assert.equal(color.fragment(result),result);
 const multiple=source.replace('out vec4 pixel;', 'out vec4 pixel; out vec4 mask;');
 assert.equal(color.fragment(multiple),multiple);
});
test('avoid unsupported float allocations and only switch on capability or budget changes',()=>{
 const formats=[];
 let restored;
 const gl={RGBA16F:16,RGBA8:8,canvas:{addEventListener(_,cb){restored=cb}},
  getContextAttributes:()=>({alpha:true}),getExtension:()=>null,
  drawingBufferStorage(format){formats.push(format);this.drawingBufferFormat=format;}};
 const frame={colorOutput:3,shaderTier:3,directWebGL:true};
 const draw=()=>color.configure(gl,frame,640,360);
 assert.equal(draw(),1);
 assert.deepEqual(formats,[]);
 gl.getExtension=()=>({});restored();
 assert.equal(draw(),3);assert.equal(draw(),3);
 frame.colorOutput=2;assert.equal(draw(),2);
 frame.renderBudgetBytes=1024;assert.equal(draw(),1);
 assert.deepEqual(formats,[16,8]);
 gl.getContextAttributes=()=>({alpha:false});restored();
 frame.renderBudgetBytes=Infinity;
 assert.equal(draw(),1);assert.deepEqual(formats,[16,8]);
});
