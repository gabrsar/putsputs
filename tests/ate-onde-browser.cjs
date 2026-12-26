// ./dev.sh && node tests/ate-onde-browser.cjs
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const base='http://localhost:7777/';
const scenes=[
 ['cais-de-uma-lasca','Cais de uma lasca','passage','milkdrop-mandelbox-explorer'],
 ['quinta-fundicao','A quinta fundição','delay','mandelbrot-dive'],
];
const key=id=>'file:presets/'+id+'.js';
// Compare the same stationary view from the air with and without the water
// surface's transmission pass. The copper outside the opening must stay dry.
async function checkWater(page){
 const result=await page.evaluate(()=>{
  const draw=new Function('p','a','s',codeEditor.getValue());
  const s={},p={width:480,height:270};
  const input={seed:1337,dt:0,presetParams:{descent:0},directWebGL:true,presentWebGL(){}};
  try{
   draw(p,input,s);
   s.root.world=29;
   draw(p,input,s);
   const gl=s.mesh.canvas.getContext('webgl2');
   const sample=()=>{
    const pixels=new Uint8Array(4*p.width*p.height);
    gl.readPixels(0,0,p.width,p.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    return pixels;
   };
   const wet=sample();
   s.mesh.batches[22].add=()=>{};
   draw(p,input,s);
   const dry=sample();
   let red=0,green=0,blue=0,edge=0;
   for(let i=0;i<wet.length;i+=4){
    const x=(i/4)%p.width;
    red+=dry[i]-wet[i];green+=dry[i+1]-wet[i+1];blue+=Math.abs(dry[i+2]-wet[i+2]);
    if(x<30||x>=p.width-30)edge+=Math.abs(dry[i]-wet[i]);
   }
   return {red,green,blue,edge,inside:s.waterSide,error:gl.getError()};
  }finally{s.dispose?.();}
 });
 assert.equal(result.error,0);
 assert.equal(result.inside,0);
 assert.ok(result.red>result.green&&result.green>0&&result.blue===0,JSON.stringify(result));
 assert.equal(result.edge,0);
}
// Exercise every recipe in a real GL context. The normal show stays shuffled.
// Inspect only test-local instance records, before the renderer clears them.
async function checkFoundry(page){
 const result=await page.evaluate(()=>{
  const draw=new Function('p','a','s',codeEditor.getValue());
  const s={},p={width:960,height:540};
  const input={seed:1337,dt:.04,bass:.16,mid:.21,treble:.08,directWebGL:true,presentWebGL(){}};
  try{
   draw(p,input,s);
   const gl=s.mesh.canvas.getContext('webgl2');
   let spirals=0;
   const seen=new Set(),programs=new Set();
   for(const batch of s.mesh.batches){
    const submit=batch.add;
    batch.add=(...record)=>{
     const type=record[8],world=record[9];
     if(type===17)spirals++;
     if(world===s.root.world){
      seen.add(type);
      if(type===31)programs.add(record[11]);
     }
     submit(...record);
    };
   }
   for(let world=1;world<=82;world++){
    s.root.world=world;
    seen.clear();programs.clear();
    for(const t of [.16,.51]){
     s.travel=t;draw(p,input,s);
     if(gl.getError())throw Error('WebGL error in world '+world);
    }
    if([33,81,82].includes(world)&&programs.size<3)throw Error('Repeated screen in '+world);
    if([35,36].includes(world)&&!seen.has(32))throw Error('Missing CD in '+world);
    if(world===67&&!seen.has(33))throw Error('Missing sail');
   }
   return {spirals,speed:a.presetParams.descent};
  }finally{s.dispose?.();}
 });
 assert.equal(result.spirals,0);
 assert.ok(Math.abs(result.speed-1/3)<1e-7);
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--mute-audio']});
 try{
  const page=await browser.newPage({locale:'pt-BR',viewport:{width:960,height:540}});
  const errors=[];
  page.setDefaultTimeout(16000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',e=>{if(e.type()==='error'||/GL_INVALID|shader error/i.test(e.text()))errors.push(e.text());});
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url:base}]);
  await page.addInitScript(()=>localStorage.setItem('putsputs-analytics','no'));
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.fulfill({contentType:'application/json',body:'[]'}));
  const ready=id=>page.waitForFunction(k=>typeof displayedPreset!=='undefined'&&displayedPreset===k&&
   !window.visualTransition.active&&$('preset').value===k&&!!document.querySelector('#stage canvas'),key(id));
  for(const [id,name,field,reference] of scenes){
   const url=base+'?preset='+id+'&visual-speed=1&visual-brightness=1&render-quality=detail&preset-seed=1337';
   await page.goto(url);
   await ready(id);
   await page.waitForFunction(f=>state.mesh&&Number.isFinite(a.presetParams[f]),field);
   assert.equal(await page.locator('#error').textContent(),'');
   assert.equal(await page.evaluate(()=>codeEditor.getValue().includes('function tideMesh')),true);
   if(id==='quinta-fundicao'){await checkWater(page);await checkFoundry(page);}
   for(const [width,height] of [[393,852],[1280,720]]){
    await page.setViewportSize({width,height});
    await page.waitForFunction(aspect=>Math.abs(state.mesh.canvas.width/state.mesh.canvas.height-aspect)<.012,width/height);
    assert.equal(await page.evaluate(()=>state.mesh.canvas.getContext('webgl2').getError()),0);
   }
   await page.evaluate(async value=>{
    window.oldTideGL=state.mesh.canvas.getContext('webgl2');
    await presetLibrary.load(value);
   },key(reference));
   await ready(reference);
   await page.waitForFunction(()=>window.oldTideGL.isContextLost());
   await page.evaluate(()=>$('library-toggle').click());
   await page.fill('#preset-search',name);
   const card=page.locator('.preset-card[data-preset="'+key(id)+'"]').first();
   await card.locator('.preset-art.has-preview').waitFor();
   await card.locator('.preview-pick').click();
   await ready(id);
   await page.waitForFunction(()=>!!state.mesh);
   assert.equal(await page.locator('#error').textContent(),'');
   console.log(url,reference,'OK');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
