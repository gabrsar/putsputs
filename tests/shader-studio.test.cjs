const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../shader-studio.js'),'utf8')+'\nShaderStudio';
const studio=vm.runInNewContext(source);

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

test('background compilation skips browsers without parallel compilation',()=>{
  let released=false;
  const gl={
    getExtension:name=>name==='WEBGL_lose_context'?{loseContext(){released=true;}}:null,
    createProgram(){assert.fail('Background compilation would block the page');}
  };
  const {compile,template}=vm.runInNewContext(source,{document:{createElement:()=>({getContext:()=>gl,remove(){}})}});
  assert.equal(compile(template,{background:true}),null);
  assert.equal(released,true);
});

test('background compilation waits for completion before checking link status',async()=>{
  let poll,ready=false,linked=false;
  const gl={
    LINK_STATUS:1,
    getExtension:name=>name==='KHR_parallel_shader_compile'?{COMPLETION_STATUS_KHR:2}:null,
    createProgram(){},createShader(){},shaderSource(){},compileShader(){},attachShader(){},
    linkProgram(){linked=true;},isContextLost:()=>false,
    getProgramParameter(program,key){
      if(key===2)return ready;
      assert.equal(key,1);
      assert.equal(ready,true);
      return false;
    },
    getAttachedShaders:()=>[],getShaderInfoLog:()=>'',getProgramInfoLog:()=> 'link failed'
  };
  const {compile,template}=vm.runInNewContext(source,{
    document:{createElement:()=>({getContext:()=>gl,remove(){}})},setTimeout:fn=>{poll=fn;}
  });
  const result=compile(template,{background:true});
  assert.equal(linked,true);
  assert.equal(typeof poll,'function');
  ready=true;
  poll();
  await assert.rejects(result,/link failed/);
});
