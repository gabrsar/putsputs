const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../shader-studio.js'),'utf8')+'\nShaderStudio';
const studio=vm.runInNewContext(source);

test('stereo traces keep signed channels, absolute sample peaks and a mono fallback',()=>{
  const run=studio.createStereoTrace();
  const left=new Float32Array(1024).fill(-.125),right=new Float32Array(1024).fill(.25);
  left[23]=-.875;right[34]=.625;
  const frame={analysisDt:1/60,stereo:{available:true,left:{waveform:left},right:{waveform:right}}};
  const row=run(frame);
  assert.deepEqual(Array.from(row.slice(0,4)),[-.125,.25,.875,.625]);
  const snapshot=row.slice();
  left.fill(0);right.fill(0);
  frame.analysisDt=0;
  assert.deepEqual(run(frame),snapshot);
  frame.analysisDt=1/60;
  for(let i=0;i<60;i++)run(frame);
  assert.ok(row[16*4+2]>.6 && row[16*4+3]>.4);
  for(let i=0;i<74;i++)run(frame);
  assert.ok(row.every(sample=>Math.abs(sample)<1e-6));
  frame.stereo.available=false;
  frame.waveform=Float32Array.from(left,(_,i)=>Math.sin(i*.032));
  const mono=studio.createStereoTrace()(frame);
  assert.ok(mono.some((x,i)=>i%4===0&&x<-.5));
  for(let i=0;i<mono.length;i+=2)assert.equal(mono[i],mono[i+1]);
});

test('dynamic hues follow element IDs or a private sequence for each scene',()=>{
  const palette=studio.createElementPalette();
  const frame={seed:1337,presetParams:{dynamicColor:false}};
  assert.equal(palette(frame),undefined);
  frame.presetParams.dynamicColor=true;
  const hue=palette(frame);
  assert.equal(hue(),hue(0));
  assert.ok(hue(-1)>=0&&hue(-1)<360);
  assert.equal(hue(43),studio.elementHue(1337,43));
  assert.equal(palette(frame)(),hue(1));
  assert.ok(Math.abs(hue(1)-hue(0))<=6);
  assert.notEqual(hue(1),hue(0));
  assert.equal(studio.createElementPalette()(frame)(),hue(0));
  assert.equal(palette({...frame,seed:42})(),studio.elementHue(42,0));
});

test('dynamic palettes keep close shades and reserve complements for explicit accents',()=>{
  const palette=studio.createElementPalette('// @element-color 356 167');
  const distance=(a,b)=>Math.abs((a-b+540)%360-180);
  for(const model of [0,1,97]){
    const hue=palette({seed:3881873095,presetParams:{dynamicColor:true,model}});
    assert.ok(distance(hue(0),model===1?167:356)<=20);
    for(let i=-64;i<64;i++){
      assert.ok(distance(hue(i),hue(0))<=24);
      assert.ok(distance(hue(i,true),hue(0))>=168);
      assert.ok(distance(hue(i),hue(i+1))<=6);
    }
  }
});

test('dynamic GLSL helpers are opt-in and preserve source line numbers',()=>{
  const original=studio.template;
  assert.equal(studio.elementShader(original),original);
  assert.equal(studio.supportsElementColors(original),false);
  assert.equal(studio.supportsElementColors('a.elementHue?.(id)'),true);
  const source='#version 300 es\r\nprecision highp float;\r\n // @element-color\r\nvoid main(){}';
  const expanded=studio.elementShader(source);
  assert.equal(studio.supportsElementColors(source),true);
  assert.match(expanded,/uniform float iElementHue;/);
  assert.equal(expanded.split('\n')[3],'void main(){}');
});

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
