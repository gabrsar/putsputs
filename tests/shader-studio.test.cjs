const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const studio=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../shader-studio.js'),'utf8')+'\nShaderStudio');

test('GLSL controls survive portable source round trips',()=>{
  const code=studio.template.replace('1 24 1 8','1 24 1 15').replaceAll('\n','\r\n');
  const restored=JSON.parse(JSON.stringify({code})).code;
  assert.ok(studio.isShader(restored));
  assert.equal(studio.parameters(restored)[0].value,15);
  assert.equal(studio.parameters(restored)[1].name,'brilho');
  assert.equal(studio.isShader('// @putsputs-direct-webgl\np.background(0)'),false);
});
test('invalid slider declarations fail before allocating GPU resources',()=>{
  for(const declaration of ['0 2 0 1','0 2 .1 NaN','0 1 .1 3','0 1 .1','2 1 .1 1']){
    assert.throws(()=>studio.parameters('uniform float brilho; // @slider '+declaration));
  }
});

test('named GLSL choices preserve their labels and integer selection',()=>{
  const code='// @choices Ceu Poente | Alvorada | Lua\nuniform float Ceu; // @slider 0 2 1 2';
  const [choice]=studio.parameters(code);
  assert.equal(choice.value,2);
  assert.equal(choice.labels.join(','),'Poente,Alvorada,Lua');
  assert.throws(()=>studio.parameters(code.replace('0 2 1 2','0 2 .5 2')));
  assert.throws(()=>studio.parameters(code.replace(' | Lua','')));
});
