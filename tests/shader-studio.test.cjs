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

test('high resolution traces preserve detail and two seconds of peak history',()=>{
  const run=studio.createStereoTrace(64);
  const waveform=Float32Array.from({length:780},(_,i)=>i%24<12?.7:-.7);
  const frame={waveform,sampleRate:48750,analysisDt:1/32};
  const row=run(frame);
  assert.equal(row.length,65*4);
  for(let j=0;j<=64;j++)assert.ok(Math.abs(row[4*j]-(j%2?-.7:.7))<1e-5);
  waveform.fill(0);
  for(let i=0;i<64;i++)run(frame);
  assert.ok(row[64*4+2]>.69);
  run(frame);
  assert.equal(row[64*4+2],0);
});

const bridgeSettings={audioAmount:.72,trackParticles:1,trackHeadOffset:0,trackHeadWobble:0,trackHeadRate:1};
test('only the tip writes new movement and the tail retains recorded positions',()=>{
  const flow=studio.createBridgeFlow();
  const tick=(steadyTime,level)=>flow({steadyTime,level,presetParams:{model:1}},bridgeSettings);
  tick(0,0);
  const {line}=tick(.1,1);
  const recorded=line.slice(4,8),tip=line.slice(0,4);
  tick(.15,0);
  assert.deepEqual(line.slice(4,8),recorded);
  assert.notDeepEqual(line.slice(0,4),tip);
  tick(.2,0);
  assert.deepEqual(line.slice(8,12),recorded);
  const frozen=line.slice();
  tick(.2,1);
  assert.deepEqual(line,frozen);
  for(let i=3;i<=100;i++)tick(i/10,0);
  assert.ok(line[96*4+3]<recorded[3]);
});

test('bridge effects are independent of count and period edits keep the tip in place',()=>{
  for(const model of [0,1]){
    const flow=studio.createBridgeFlow(),settings={...bridgeSettings,trackPeriod:28,trackPeriod2:21};
    const tick=t=>flow({steadyTime:t,presetParams:{model}},settings);
    const {dual,coil,line}=tick(0);
    assert.equal(dual,model===1);
    assert.equal(coil,false);
    const start=line.slice();
    for(let i=1;i<=28;i++){
      tick(i);
      if(i===21&&dual)assert.ok(Math.abs(line[388]-start[388])<1e-6);
    }
    assert.ok(Math.abs(line[0]-start[0])<1e-6);
    if(dual)assert.ok(Math.abs(line[388]-start[388])>.1);
    const before=line.slice();
    settings.trackPeriod=16;settings.trackPeriod2=32;settings.trackCoil=1;
    assert.equal(tick(28).coil,true);
    assert.deepEqual(line,before);
  }
});

test('bridge releases leave hot segments and keep moving after the attack',()=>{
  const flow=studio.createBridgeFlow();
  const tick=(time,level,model=0)=>flow({time,level,presetParams:{model}},bridgeSettings);
  const {drops,motion}=tick(0,.16);
  assert.ok(motion.every(x=>x===0));
  for(let j=1;j<=7;j++)tick(j*.14,1);
  const velocities=Array.from(motion).filter((_,i)=>i%4===1);
  assert.ok(velocities.some(v=>v<0)&&velocities.some(v=>v>0));
  const origin=drops.slice(0,4),drift=motion.slice(0,4);
  tick(1,0);
  assert.deepEqual(drops.slice(0,4),origin);
  assert.deepEqual(motion.slice(0,4),drift);
  tick(1,0,1);
  assert.ok(motion.every(x=>x===0));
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

test('flight history keeps recorded bends fixed through attacks, pauses and skipped frames',()=>{
  const sample=studio.createFlightHistory();
  sample(0,[0,0,0,0]);
  const before=sample(.174,[0,1,.4,.8]).slice();
  const after=sample(.273,[0,0,1,0]).slice();
  for(let j=1;j<=30;j++){
    const prev=j*4,next=(j+2)*4;
    assert.deepEqual(after.slice(next,next+3),before.slice(prev,prev+3));
    assert.ok(Math.abs((.273-after[next+3])-(.174-before[prev+3]))<1e-6);
  }
  assert.deepEqual(sample(.273,[0,1,0,1]),after);
  for(const time of [0,5]){
    const reset=sample(time,[0,0,0,0]);
    for(let j=0;j<=32;j++)assert.deepEqual(Array.from(reset.slice(4*j,4*j+3)),[0,0,0]);
  }
});

test('the flight orbit follows the recorded birth times across pauses, jumps and rewinds',()=>{
  const sample=studio.createFlightHistory(), orbit=new Float32Array(33*4);
  for(const time of [0,.174,.273,.273,3.5,30.42,1.17]){
    const history=sample(time,[0,.8,.4,.5]);
    const original=history.slice();
    assert.equal(studio.flightOrbit(time,history,orbit),orbit);
    assert.deepEqual(history,original);
    for(let i=0;i<orbit.length;i+=4){
      const birth=time-history[i+3],angle=1.56*birth+.17*Math.sin(1.37*birth);
      assert.ok(Math.abs(orbit[i]-Math.sin(angle))<1e-6);
      assert.ok(Math.abs(orbit[i+1]-Math.cos(angle))<1e-6);
      assert.ok(Math.abs(orbit[i+2]-Math.sin(3.68*birth+.69*Math.sin(1.23*birth)))<1e-6);
      assert.ok(Math.abs(orbit[i+3]-Math.sin(7.25*birth+.65*Math.sin(1.77*birth)))<1e-6);
    }
  }
});
