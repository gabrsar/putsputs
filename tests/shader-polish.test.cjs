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
    uniform2f(key,...values){uniforms[key]=values},
    uniform3f(key,...values){uniforms[key]=values},
    uniform4f(key,...values){uniforms[key]=values},
    uniform4fv(key,values){uniforms[key]=Array.from(values)},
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

test('halo camera follows the accumulated distance and restarts on rewind',()=>{
  const {draw,a,audio,state,uniforms}=fixture('fractal-halo');
  draw();
  const start=uniforms.iCamera, origin=state.cloudDepth;
  audio.body[0]=1;
  for(let i=0;i<180;i++)draw();
  assert.notDeepEqual(uniforms.iCamera,start);
  assert.ok(state.cloudSpeed>.3);
  const depth=state.cloudDepth, speed=state.cloudSpeed;
  audio.body[0]=0;
  for(let i=0;i<180;i++)draw();
  assert.ok(state.cloudDepth>depth);
  assert.ok(state.cloudSpeed>0 && state.cloudSpeed<speed);
  a.time=0;draw();
  assert.equal(state.cloudDepth,origin);
  assert.deepEqual(uniforms.iCamera,start);
});

test('halo retains optical settings while reduced motion suppresses banking, jumps and echoes',()=>{
  const {draw,a,audio,uniforms}=fixture('fractal-halo');
  a.presetParams={model:12,gasPalette:2,stars:0,echo:1.4,core:.65,camera:.8};
  audio.attack[2]=1;
  draw();
  assert.equal(uniforms.iPalette,2);
  assert.equal(uniforms.iBungee,1);
  assert.deepEqual(uniforms.iOptics,[0,1.4,.65,.8]);
  a.reducedMotion=true;draw();
  assert.equal(uniforms.iBungee,0);
  assert.equal(uniforms.iRimAttack,0);
  assert.deepEqual(uniforms.iCamera,[0,0,1,0]);
  assert.deepEqual(uniforms.iOptics,[0,0,.65,0]);
  assert.equal(uniforms.iModel,12);
});

test('halo scales the gas independently of stars and folds at lower quality',()=>{
  const {draw,a,p,passes}=fixture('fractal-halo');
  p.width=1920;p.height=1080;
  a.shaderTier=3;draw();
  assert.deepEqual(passes.map(v=>v.iPass),[0]);
  a.shaderTier=1;draw();
  assert.deepEqual(passes.map(v=>v.iPass),[1,2]);
  assert.ok(passes[0].viewport[0]<p.width);
  assert.deepEqual(passes[1].viewport,[1920,1080]);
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

test('drift integrates flight speed, respects reduced motion and resets the seeded route',()=>{
  const {a,audio,draw,uniforms,state}=fixture('nebula-drift');
  a.seed=1337;
  a.presetParams={flight:1,camera:1,stars:.7,echo:1.4,dust:0,gasPalette:1,emission:1.2};
  draw();
  const positions=state.localStars.map(star=>star.position);
  assert.deepEqual(uniforms.iScene,[.7,0,1.2,1.4]);
  assert.equal(uniforms.iPalette,1);
  audio.body[0]=1;
  for(let i=0;i<120;i++)draw();
  const distance=state.travel;
  // Bass can accelerate the passage without bringing the backdrop forward.
  assert.ok(distance>2*.27 && distance<=2*.27*1.19);
  const passage=uniforms.iPassage;
  const clouds=uniforms.iCloudTravel;
  assert.equal(passage[2],distance);
  assert.equal(uniforms.iFlight,distance/72);
  assert.ok(uniforms.iShutter[2]>0);
  const lens=uniforms.iLens;
  a.presetParams.flight=0;
  draw();
  assert.equal(state.travel,distance);
  assert.deepEqual(uniforms.iPassage,passage);
  assert.deepEqual(uniforms.iCloudTravel,clouds);
  assert.equal(uniforms.iShutter[2],0);
  assert.deepEqual(uniforms.iLens,lens);
  a.reducedMotion=true;
  a.presetParams.flight=1;
  draw();
  assert.deepEqual(uniforms.iLens,[0,1]);
  assert.deepEqual(uniforms.iScene,[.7,0,1.2,0]);
  assert.ok(state.travel>distance&&state.travel-distance<.027/60);
  a.time=0;draw();
  assert.equal(state.travel,0);
  assert.deepEqual(state.localStars.map(star=>star.position),positions);
});

test('drift crosses multiple local clouds while the same distant sheets stay in view',()=>{
  const {draw,a,state,uniforms}=fixture('nebula-drift');
  a.seed=1337;
  a.analysisDt=.1;
  draw();
  const stars=state.localStars.map(star=>star.id);
  const origin=uniforms.iPassage;
  for(let i=0;i<240;i++)draw();
  const [x,y,z,seed]=uniforms.iPassage;
  assert.ok(z>6 && uniforms.iFlight<.10);
  const [near,mid]=uniforms.iCloudTravel;
  assert.ok(near>z && mid<z && mid>uniforms.iFlight);
  assert.ok(near>mid*1.5);
  assert.ok(Math.hypot(x-origin[0],y-origin[1])>.1);
  assert.equal(seed,origin[3]);
  assert.deepEqual(state.localStars.map(star=>star.id),stars);
  // Speed changes affect only the next displacement in both coordinate systems.
  a.presetParams={flight:2.5};
  draw();
  assert.ok(Math.abs(uniforms.iPassage[2]-z-.27*.1*2.5)<1e-9);
  assert.equal(uniforms.iFlight,uniforms.iPassage[2]/72);
  a.time=0;
  draw();
  assert.deepEqual(uniforms.iPassage,origin);
});

test('drift lets selected stars brighten gradually and fade with a stationary lens',()=>{
  const {draw,a,state,uniforms}=fixture('nebula-drift');
  a.presetParams={flight:0};
  draw();
  const camera=uniforms.iCamera, passage=uniforms.iPassage;
  const hit=(low,high,attack)=>({low,high,attack,hit:true,enabled:true});
  a.groups=[hit(50,70,.91),hit(130,180,.48),hit(8000,9400,.9),
    {...hit(500,600,1),enabled:false}];
  draw();
  const first=uniforms['iAccent[0]'];
  for(const i of [1,10])assert.ok(first[i]>0 && first[i]<.1);
  assert.equal(first.filter(value=>value>0).length,2);
  a.groups.forEach(g=>g.hit=false);
  for(let i=0;i<12;i++)draw();
  const bloom=uniforms['iAccent[0]'];
  for(const i of [1,10])assert.ok(bloom[i]>first[i] && bloom[i]>.25 && bloom[i]<.5);
  for(let i=0;i<30;i++)draw();
  const tail=uniforms['iAccent[0]'];
  assert.ok(tail[10]<tail[1] && tail[10]>0 && tail[1]<bloom[1]);
  for(let i=0;i<150;i++)draw();
  assert.ok(state.accents.every(value=>value<.01));
  assert.deepEqual(uniforms.iCamera,camera);
  assert.deepEqual(uniforms.iPassage,passage);
  a.groups[0].hit=true;
  a.reducedMotion=true;
  draw();
  assert.ok(state.accents.every(value=>value===0));
});

test('drift projects a clicked star through the banked lens and retires its echo',()=>{
  const {a,p,state,draw,uniforms}=fixture('nebula-drift');
  a.seed=1337;
  a.presetParams={flight:0};
  a.time=12;
  a.analysisDt=0;
  draw();
  const [roll,lens]=uniforms.iLens;
  const [,,yaw,pitch]=uniforms.iCamera;
  const x=state.starUniforms[0]-yaw,y=state.starUniforms[1]-pitch;
  a.mouse={clicked:true,inside:true,
    nx:.5+.5*(x*Math.cos(roll)+y*Math.sin(roll))*p.height/(lens*p.width),
    ny:.5-.5*(y*Math.cos(roll)-x*Math.sin(roll))/lens};
  draw();
  assert.equal(state.localStars[0].boostAt,12);
  assert.equal(state.heatParcels[0].starId,state.localStars[0].id);
  a.mouse.clicked=false;
  a.analysisDt=1/60;
  for(let i=0;i<20;i++)draw();
  assert.ok(state.pulses[1]>0);
  const radius=state.pulses[0];
  for(let i=0;i<105;i++)draw();
  assert.ok(state.pulses[0]>radius);
  assert.equal(state.pulses[1],0);
});

test('a shared bass onset excites one local star once, without a pointer',()=>{
  const {a,audio,draw,state}=fixture('nebula-drift');
  a.seed=1337;
  audio.events=new Float32Array([0,.85,0,0]);
  audio.spectrum[0]=.9;
  audio.eventCount=1;
  draw();
  assert.equal(state.heatParcels.length,1);
  assert.equal(state.localStars.filter(star=>star.pulse>0).length,1);
  const energy=state.heatParcels[0].energy;
  draw();
  assert.ok(state.heatParcels[0].energy<energy);
});

test('stellar pulses deepen a world-space cavity after the flash, then the gas slowly refills',()=>{
  const {a,audio,state,draw}=fixture('nebula-drift');
  a.seed=1337;
  a.presetParams={flight:0,camera:0};
  audio.spectrum[0]=.9;
  audio.events=new Float32Array(32);
  function beat(){
    audio.events.set([0,.85,0,0],4*audio.eventCount++);
    draw();
  }
  const advance=seconds=>{for(let i=0;i<seconds*60;i++)draw()};
  beat();
  const index=state.localStars.findIndex(star=>star.pressure>0);
  const star=state.localStars[index], position=[...star.position];
  assert.equal(star.cavity,0);
  advance(2);
  const first=star.cavity;
  assert.ok(first>0 && first<1);
  assert.equal(state.pulses[index*2+1],0);
  beat();
  advance(2);
  assert.ok(star.cavity>first);
  assert.equal(state.starLights[4*index+3],Math.fround(star.cavity));
  assert.deepEqual(star.position,position);
  advance(12);
  assert.ok(star.cavity>0 && star.cavity<first*2);
  const remaining=star.cavity;
  advance(8);
  assert.ok(star.cavity<remaining);
  audio.eventCount=0;
  a.time=0;draw();
  assert.ok(state.localStars.every(star=>star.pressure===0&&star.cavity===0));
});

test('drift allows frequent small pulses but only one large automatic flare per 30 real seconds',()=>{
  const {a,audio,state,draw}=fixture('nebula-drift');
  a.seed=1337;
  a.presetParams={flight:0,camera:0};
  audio.events=new Float32Array(32);
  audio.spectrum[0]=audio.spectrum[4]=1;
  function hit(clock,strength=1,group=0){
    a.analysisTime=clock;
    a.time=clock*2;
    audio.events.set([0,strength,group,0],4*(audio.eventCount++%8));
    draw();
    return state.localStars.find(star=>star.pulseAt===clock*2);
  }
  assert.ok(hit(0).pulse<=.31);
  assert.ok(hit(.5).pulse<=.31);
  assert.ok(hit(12,.55).pulse<=.31);
  assert.ok(hit(13).pulse>.7);
  assert.ok(hit(14,1,1).pulse<=.31);
  assert.ok(hit(42).pulse<=.31);
  assert.ok(hit(43).pulse>.7);
  a.reducedMotion=true;
  assert.ok(hit(74).pulse<=.31);
});

test('drift eases the camera control, freezes with the clock and forgets it on rewind',()=>{
  const {a,draw,state,uniforms}=fixture('nebula-drift');
  a.presetParams={camera:1};
  draw();
  a.presetParams.camera=0;
  draw();
  const gain=state.cameraGain;
  assert.ok(gain>0 && gain<1);
  a.analysisDt=0;
  draw();
  assert.equal(state.cameraGain,gain);
  a.time=0;
  draw();
  assert.deepEqual(uniforms.iLens,[0,1]);
});
