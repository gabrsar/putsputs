// ./dev.sh && node tests/fractal-family-browser.cjs
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const url='http://localhost:7777/?preset=fractal-julia&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337&fractal-model=66';
const shapes=[0,4,8,16,32,64,128,256,512];
const out=process.env.FRACTAL_SHOTS;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--mute-audio']});
 try{
  const page=await browser.newPage({locale:'pt-BR',viewport:{width:1280,height:720}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text());});
  await page.route('**/*',r=>r.request().url().startsWith('http://localhost:7777/')?r.continue():
   r.fulfill({status:200,contentType:'application/json',body:'[]'}));
  await page.addInitScript(()=>{localStorage.setItem('putsputs-short-links','off');localStorage.setItem('putsputs-analytics','no')});
  page.setDefaultTimeout(12000);
  async function ready(model){
   await page.waitForFunction(m=>typeof state!=='undefined'&&state.shape===(m&1020)&&PresetSettings.model===m&&
    !visualTransition.active&&document.querySelectorAll('#stage canvas.direct-webgl-stage').length===1,model);
   assert.equal(await page.textContent('#error'),'');
   assert.equal(new URL(page.url()).searchParams.get('fractal-model'),String(model));
  }
  await page.goto(url);await ready(66);
  if(out)fs.mkdirSync(out,{recursive:true});
  const capture=async name=>{
   if(!out)return;
   await page.waitForTimeout(name==='hilbert-66'?6700:2200);
   await page.locator('#stage canvas.direct-webgl-stage').screenshot({path:path.join(out,name+'.png')});
  };
  await capture('hilbert-66');
  await page.evaluate(()=>document.querySelector('.model-options button[title="Bungee Jump"]').click());
  await ready(64);
  for(const model of [...shapes,0,64]){
   await page.evaluate(i=>document.querySelector('.model-options:not([data-multiple])').children[i].click(),shapes.indexOf(model));
   await ready(model);
   await capture('desktop-'+model);
  }
  await page.reload();await ready(64);
  await page.evaluate(()=>document.querySelector('.model-options button[title="Bungee Jump"]').click());
  await ready(66);
  for(const [width,height] of [[390,844],[844,390],[1920,1080]]){
   await page.setViewportSize({width,height});
   await page.waitForFunction(r=>Math.abs(sketch.width/sketch.height-r)<.02,width/height);
   await ready(66);await capture('hilbert-'+width);
  }
  const report=await page.evaluate(async models=>{
   const draw=new Function('p','a','s',await presetLibrary.getCode('file:presets/fractal-julia.js'));
   const p={width:224,height:144};
   const flags=[1024,2048,4096,16384,32768,65536,131072,262144,8192];
   let canvas;
   const signal={...a,groups:{},dt:.05,analysisDt:.05,shaderScale:1,shaderTier:1,seed:1337,
    rhythm:{speed:1},directWebGL:true,presentWebGL(c){canvas=c;}};
   const failures=[];
   const compare=(a,b)=>a.some((v,i)=>v!==b[i]);
   for(const model of models){
    // Reuse only the GPU objects. Start independent audio and clock states.
    const gpu={};
    function run(bits,level,reducedMotion=false){
     const state={shader:gpu.shader,curves:gpu.curves};
     signal.presetParams={model:model|bits,delay:.4};
     signal.reducedMotion=reducedMotion;
     signal.music={energy:level,spectralCenter:.8};
     for(let i=0;i<40;i++){
      signal.bass=signal.mid=signal.treble=i>=32&&i<36?0:level;
      signal.time=signal.analysisTime=i/20;
      draw(p,signal,state);
     }
     gpu.shader=state.shader;gpu.curves=state.curves;
     const gl=canvas.getContext('webgl2'),pixels=new Uint8Array(canvas.width*canvas.height*4);
     gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
     if(gl.getError()||!pixels.some((v,i)=>i%4!==3&&v>65))failures.push([model,bits,'invalid frame']);
     if(reducedMotion&&(state.clock!==0||state.drive||state.detail||state.waves[1]))failures.push([model,bits,'motion']);
     return pixels;
    }
    const rest=run(8192,0);
    for(const flag of flags){
     const changed=compare(rest,run(flag,.85));
     if(changed===(flag===8192))failures.push([model,flag,'channel']);
    }
    for(const bit of [1,2,524288])if(!compare(rest,run(8192|bit,0)))failures.push([model,bit,'effect']);
    run(524288|3,.85,true);
    if(model===64){
     // Rendering straight to the canvas bypasses the optical pass that
     // normally combines the two monochrome layers of the image.
     signal.shaderTier=0;
     const direct=run(2,.85);
     for(let n=0;n<direct.length;n+=4){
      if(direct[n]!==direct[n+1]||direct[n]!==direct[n+2]){
       failures.push([model,'tinted fallback']);break;
      }
     }
     signal.shaderTier=1;
     run(2,.85);
    }
    (gpu.curves??gpu.shader).dispose();
   }
   return failures;
  },shapes);
  assert.deepEqual(report,[]);
  const panel=page.locator('#control-studio');
  const jitter=panel.locator('[data-param="hilbertJitter"] .cs-input');
  async function response(model){
   await page.goto(url.replace('fractal-model=66','fractal-model='+model)+'&controls=1');
   await panel.locator('[data-tab=sound]').click();
   await panel.locator('[data-sound=response]').click();
   await page.waitForFunction(m=>a.presetParams?.model===m,model);
  }
  await response(66);
  assert.equal(await jitter.inputValue(),'50');
  for(const n of [100,0]){
   await jitter.fill(String(n));await jitter.press('Enter');
   await page.waitForFunction(n=>a.presetParams.hilbertJitter===n,n);
  }
  await response(4);assert.equal(await jitter.count(),0);
  await response(64);assert.equal(await jitter.inputValue(),'0');
  assert.deepEqual(errors,[]);
  console.log('9 geometries · 81 channel checks · 27 effects · reduced motion · resize · model changes · saved Hilbert dispersion OK');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
