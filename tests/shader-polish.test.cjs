const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

function fixture(name,extensions=true){
  const source=fs.readFileSync(path.join(__dirname,'../presets/shader-'+name+'.js'),'utf8');
  const render=new Function('p','a','s','window','document',source);
  const state={}, passes=[], uniforms={},calls=[];
  const gl=new Proxy({
    getExtension:key=>extensions?{loseContext(){calls.push('release')}}:null,
    getParameter:()=>16384,createProgram:()=>({}),getUniformLocation:(_,key)=>key,
    getProgramParameter(){calls.push('link status');return true},
    getShaderParameter(){calls.push('compile status');return true},
    linkProgram(){calls.push('link')},
    uniform1i(key,value){uniforms[key]=value},
    uniform1f(key,value){uniforms[key]=value},
    viewport(x,y,w,h){uniforms.viewport=[w,h]},
    drawArrays(){passes.push({...uniforms})},
    FRAMEBUFFER_COMPLETE:1,checkFramebufferStatus:()=>1
  },{get:(target,key)=>target[key]??(()=>{})});
  const document={createElement:()=>({getContext:()=>gl,remove(){}})};
  const audio={eventCount:0,spectrum:new Float32Array(12),body:[0,0,0],attack:[0,0,0]};
  const window={avsShaderAudio:()=>audio,avsShaderUniforms:()=>audio};
  const p={width:3840,height:2160};
  const a={directWebGL:true,presentWebGL(){},time:0,analysisDt:1/60};
  function draw(){passes.length=0;render(p,a,state,window,document);a.time+=a.analysisDt}
  return {draw,p,a,audio,state,calls,passes,uniforms};
}

for(const name of ['neon-district','ruin-flight']){
  test(name+' queues linking without a synchronous status check and releases a cancelled scene',()=>{
    const {state,draw,calls}=fixture(name);
    state.preparing=true;
    draw();
    assert.deepEqual(calls,['link']);
    assert.ok(state.linked.program);
    state.dispose();
    assert.deepEqual(calls,['link','release']);
  });
}

test('afterglow follows the release of each band and clears on rewind',()=>{
  const {audio,state,a,draw}=fixture('nebular-afterglow');
  audio.body[1]=1;
  draw();
  assert.equal(state.tail[1],0);
  audio.body[1]=0;
  for(let i=0;i<60;i++)draw();
  assert.ok(Math.abs(state.tail[1]-Math.exp(-1/1.65))<1e-5);
  assert.equal(state.tail[0],0);
  a.time=0;draw();
  assert.equal(state.tail[1],0);
});

test('mandala alternates on separated hits and respects reduced motion',()=>{
  const {audio,state,a,draw}=fixture('nebula-mandala');
  audio.attack[1]=1;draw();
  const first=state.accent;
  assert.ok(first<0);
  draw();assert.ok(state.accent<0);
  audio.attack[1]=0;
  for(let i=0;i<24;i++)draw();
  audio.attack[1]=1;draw();
  assert.ok(state.accent>0);
  a.reducedMotion=true;a.time=0;draw();
  assert.equal(state.accent,0);
});

test('halo keeps full resolution output, handles resizing and float target fallback',()=>{
  const {draw,p,passes}=fixture('fractal-halo');
  draw();
  assert.deepEqual(passes.map(v=>v.iPass),[1,2]);
  assert.ok(passes[0].viewport[0]<p.width);
  assert.deepEqual(passes[1].viewport,[3840,2160]);
  p.width=1280;p.height=720;draw();
  assert.deepEqual(passes.at(-1).viewport,[1280,720]);
  const fallback=fixture('fractal-halo',false);
  fallback.draw();
  assert.deepEqual(fallback.passes.map(v=>v.iPass),[0]);
});

test('drift composites in 4K and switches back to a single pass below the volume budget',()=>{
  const {draw,p,passes,a}=fixture('nebula-drift');
  draw();
  assert.deepEqual(passes.map(v=>v.iVolumePass),[1,2]);
  assert.ok(passes[0].viewport[0]<3840);
  assert.deepEqual(passes[1].viewport,[3840,2160]);
  a.shaderTier=0;draw();
  assert.deepEqual(passes.map(v=>v.iVolumePass),[0]);
  a.shaderTier=3;p.width=1920;p.height=1080;draw();
  assert.deepEqual(passes.map(v=>v.iVolumePass),[0]);
  assert.deepEqual(passes[0].viewport,[1920,1080]);
});
