// Compare independent and shared GL draws, including alternating live scenes.
const assert=require('node:assert/strict');
const {chromium}=require('../lab-src/node_modules/playwright');
const url='http://localhost:7777/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage();
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  await page.goto(url+'?preset=terrain-history');
  await page.waitForFunction(()=>typeof drawCode==='function'&&drawCode.analyticsPreset.endsWith('terrain-history.js'));
  const stats=await page.evaluate(async()=>{
   const compile=source=>ShaderStudio.compile(source,{stage:true});
   const source=await Promise.all(['shader-menger','shader-opal','science-duet'].map(async name=>
    (await fetch('presets/'+name+'.frag')).text()));
   const input={shaderScale:1,dt:1/60,analysisDt:1/60,time:0,shaderTier:3,
    drawFinishedShader:window.drawFinishedShader,directWebGL:true,bass:.5,mid:.4,treble:.3,
    waveform:new Float32Array(1024),spectrum:new Float32Array(512).fill(.4)};
   const host={width:192,height:108};
   function pixels(shader){
    let result;
    input.presentWebGL=canvas=>{
     const gl=canvas.getContext('webgl2');
     result=new Uint8Array(canvas.width*canvas.height*4);
     gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,result);
     if(gl.getError()!==gl.NO_ERROR)throw Error('GL error');
    };
    shader.draw(host,input);
    return result;
   }
   const scenes=[...source,source[0]].map((code,i)=>{
    const plain=ShaderStudio.compile(code),shared=compile(code);
    for(const shader of [plain,shared]){
     shader.setUniform('iSceneSeed',[.1,.2,.3,.4]);
     if(i===3&&shader.sliders.length)shader.set(shader.sliders[0],shader.sliders[0].min);
    }
    return {plain,shared};
   });
   for(const tier of [3,3,2,0,3]){
    input.time+=input.dt;input.shaderTier=tier;
    for(const [i,{plain,shared}] of scenes.entries()){
     const original=pixels(plain),actual=pixels(shared);
     if(!original.some((v,j)=>j%4!==3&&v))throw Error('Empty scene '+i);
     if(actual.some((v,j)=>v!==original[j]))throw Error('Pixel mismatch in scene '+i+' at tier '+tier);
    }
   }
   for(const {plain,shared} of scenes){plain.dispose();shared.dispose();shared.dispose();}
   const cancelled=await ShaderStudio.compile(source[0],{stage:true,isCurrent:()=>false});
   if(cancelled!==null)throw Error('Stale selection');
   let rejected=false;
   try{compile('#version 300 es\ninvalid shader');}catch{rejected=true;}
   if(!rejected)throw Error('Invalid shader accepted');
   for(let i=0;i<12;i++)compile(ShaderStudio.template+'\n// '+i).dispose();
   compile(ShaderStudio.template+'\n// 11').dispose();
   return ShaderStudio.stageStats();
  });
  console.log(stats);
  assert.equal(stats.users,0);
  assert.equal(stats.idle,await page.evaluate(()=>(navigator.deviceMemory??8)<=4?2:5));
  assert.ok(stats.evictions>=7);
  assert.ok(stats.chars<=512*1024);
  assert.ok(stats.hits>=2);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
