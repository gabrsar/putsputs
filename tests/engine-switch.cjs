const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 const errors=[];
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  page.on('pageerror',e=>errors.push(e.message));
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url:'http://localhost:7777/'}]);
  await page.goto('http://localhost:7777/?renderer=webgl&preset=terrain-history');
  await page.waitForFunction(()=>typeof presetLibrary!=='undefined'&&typeof drawCode==='function');
  await page.evaluate(()=>{
   $('demo').click();
   window.engineProbe={};
   const transition=window.visualTransition;
   const render=transition.render;
   transition.render=function(p,a,drawCurrent){
    const rendered=render.call(this,p,a,()=>{
     const result=drawCurrent();
     const probe=window.engineProbe;
     if(probe.key&&drawCode?.analyticsPreset===probe.key&&probe.first==null)
      {probe.first=performance.now();probe.done=probe.first;}
     return result;
    });
    if(!visualTransition.active&&engineProbe.first!=null&&engineProbe.done==null)engineProbe.done=performance.now();
    return rendered;
   };
   const compile=ShaderStudio.compile;
   const instrument=shader=>{
    if(!shader)return shader;
    const draw=shader.draw;
    shader.draw=function(...args){
     const result=draw.apply(this,args);
     const probe=window.engineProbe;
     if(probe.key&&drawCode?.analyticsPreset===probe.key&&probe.first==null){
      probe.first=performance.now();
      if(!visualTransition.active)probe.done=probe.first;
     }
     return result;
    };
    return shader;
   };
   ShaderStudio.compile=function(...args){
    const result=compile.apply(this,args);
    return result?.then?result.then(instrument):instrument(result);
   };
  });
  const names=['shader-menger','shader-opal','shader-space-grid','shader-space-planes'];
  for(let cycle=0;cycle<4;cycle++)for(const name of names){
   const key='file:presets/'+name+'.frag';
   await page.evaluate(key=>{
    window.engineProbe={key,start:performance.now(),first:null};
    presetLibrary.load(key);
   },key);
   await page.waitForFunction(()=>window.engineProbe.first!=null,null,{timeout:30000});
   await page.waitForFunction(()=>!visualTransition.active,null,{timeout:30000});
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   const result=await page.evaluate(()=>({
    ms:+(engineProbe.first-engineProbe.start).toFixed(1),transitionMs:+((engineProbe.done??performance.now())-engineProbe.start).toFixed(1),
    active:drawCode?.analyticsPreset,
    stages:document.querySelectorAll('#stage .direct-webgl-stage').length,
    error:$('error').textContent
   }));
   console.log(JSON.stringify({cycle:cycle+1,cache:cycle?'warm':'cold',key,...result}));
   assert.equal(result.active,key);
   assert.equal(result.error,'');
   assert.equal(result.stages,1);
  }
  const stats=await page.evaluate(()=>ShaderStudio.stageStats());
  assert.equal(stats.users,1);
  assert.equal(stats.hits,12);
  assert.equal(stats.misses,4);
  await page.evaluate(()=>{
   const canvas=document.querySelector('#stage .direct-webgl-stage');
   window.lostCanvas=canvas;
   const gl=canvas.getContext('webgl2');
   if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL error during transitions');
   gl.getExtension('WEBGL_lose_context').loseContext();
  });
  await page.waitForFunction(()=>{
   const canvas=document.querySelector('#stage .direct-webgl-stage');
   return canvas&&canvas!==lostCanvas&&canvas.width>1&&!visualTransition.active;
  });
  assert.deepEqual(await page.evaluate(()=>[drawCode.analyticsPreset,$('error').textContent,ShaderStudio.stageStats().users]),
   ['file:presets/shader-space-planes.frag','',1]);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
