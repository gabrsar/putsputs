// Run with bash dev.sh and a headless Chrome profile.
const assert=require('node:assert/strict');
const {chromium}=require('../lab-src/node_modules/playwright');
const url='http://localhost:7777/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--mute-audio']});
 try{
  const errors=[];
  const page=await browser.newPage({locale:'pt-BR',viewport:{width:1100,height:720}});
  page.setDefaultTimeout(10000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  await page.addInitScript(()=>{localStorage.setItem('putsputs-short-links','off');localStorage.setItem('putsputs-analytics','no')});
  const getParam=name=>new URL(page.url()).searchParams.get(name);
  const open=async (model,extra="",expectedModel=model)=>{
   await page.goto(url+'?preset=kaleido-pintura&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337&variant='+model+extra);
   await page.waitForFunction(()=>typeof drawCode==='function'&&state.paint&&$('visual-loading').hidden);
   assert.equal(await page.evaluate(()=>a.presetParams.model),expectedModel);
   assert.equal(getParam('variant'),String(expectedModel));
   assert.equal(await page.textContent('#error'),'');
  };
  const sampleGround=()=>page.evaluate(()=>new Promise(resolve=>{
   const {canvas,gl}=state.paint;
   const draw=gl.drawArrays;
   // Read the detached canvas before WebGL discards the drawing buffer.
   gl.drawArrays=function(...args){
    delete gl.drawArrays;
    draw.apply(this,args);
    const pixel=new Uint8Array(4);
    gl.readPixels(canvas.width-1,canvas.height-1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
    resolve(Array.from(pixel));
   };
  }));
  const checkShortcuts=async()=>{
   const initialUrl=page.url();
   await page.waitForFunction(()=>state.paint.score.count>10);
   const before=await page.evaluate(()=>state.paint.score.target);
   await page.mouse.move(550,360);
   await page.keyboard.press('s');
   await page.waitForFunction(n=>state.paint.score.target!==n,before);
   await page.waitForFunction(()=>state.paint.score.blend===1);
   const count=await page.evaluate(()=>state.paint.score.count);
   await page.keyboard.press('c');
   await page.waitForFunction(n=>(state.paint.score?.count??0)<n,count);
   assert.equal(page.url(),initialUrl);
  };
  await open(256,'&adjust-paintFinish=9');
  await page.waitForFunction(()=>{
   const active=state.paint.score.records.filter(r=>r?.progress<1);
   return active.length===3&&new Set(active.map(r=>r.progress)).size===3;
  });
  // The cached prefix may contain finished paths only.
  assert(await page.evaluate(()=>state.paint.score.records.every(r=>
   !r||!r.sealed||r.sealed<=Math.floor(r.progress*r.paths.length))));
  await open(256,'&adjust-mandalaPens=1');
  await page.waitForFunction(()=>state.paint.score.serial>=2);
  assert.equal(await page.evaluate(()=>state.paint.score.records.filter(r=>r?.progress<1).length),1);
  await open(128);
  await checkShortcuts();
  for(let i=0;i<19;i++){
   await open(64*2**i);
   assert.equal(await page.evaluate(()=>state.paint.style),i+1);
  }
  for(const [model,mood] of [[128,1],[32768,2],[0,2]]){
   await open(model,'&adjust-paintFinish=1&adjust-paintMood='+mood);
   assert.deepEqual(await page.evaluate(()=>[a.presetParams.paintFinish,a.presetParams.paintMood]),[1,mood]);
   await page.waitForFunction(()=>state.paint.time>.15);
   assert.equal(await page.evaluate(()=>state.paint.gl.getError()),0);
   assert.match(await page.innerText('#model-picker'),/Sólida/);
   // Clima stays mounted as a studio command when the compact deck hides it.
   const labels=await page.locator('#model-picker .model-summary').allTextContents();
   assert(labels.some(label=>label.endsWith(mood===1?'Zen':'Fritar')));
  }
  for(const memory of [9,10]){
   await open(16777216,'&adjust-mandalaMemory='+memory+'&adjust-mandalaLayers=3&adjust-paintFinish=9');
   await page.waitForFunction(()=>state.paint.score?.trail instanceof HTMLCanvasElement);
   assert.equal(await page.evaluate(()=>a.presetParams.mandalaMemory),memory);
   const trail=await page.evaluateHandle(()=>state.paint.score.trail);
   await page.waitForFunction(()=>state.paint.score.serial>=7);
   assert(await page.evaluate(sheet=>state.paint.score.trail===sheet&&
    state.paint.score.records.every(r=>!r.previous),trail));
   await page.keyboard.press('c');
   await page.waitForFunction(()=>!state.paint.score?.trail);
   await trail.dispose();
  }
  await open(65536,'&adjust-mandalaMemory=6&adjust-mandalaDuration=180&adjust-paintGround=1');
  await page.waitForFunction(()=>state.paint.score.records[0]?.progress>0);
  assert.equal(await page.evaluate(()=>a.presetParams.mandalaDuration),180);
  assert(await page.evaluate(()=>state.paint.score.records[0].progress<.2));
  await open(131,'',128);
  assert.equal(await page.evaluate(()=>state.paint.style),2);
  assert.doesNotMatch(await page.innerText('#model-picker'),/Reflexo interno|Prisma torcido/i);
  for(const ground of [1,0]){
   await open(128,'&adjust-paintGround='+ground+'&adjust-mandalaTool=1');
   assert.deepEqual(await page.evaluate(()=>[a.presetParams.paintGround,a.presetParams.mandalaTool]),[ground,1]);
   assert.equal(getParam('adjust-paintGround'),String(ground));
   assert.equal(getParam('adjust-mandalaTool'),'1');
   const pixel=await sampleGround();
   assert.equal(pixel[3],255);
   assert.ok(pixel.slice(0,3).every(channel=>ground?channel>=240:channel<=12),`ground ${ground} painted ${pixel}`);
   if(ground)await checkShortcuts();
  }
  // Switch in place. A full navigation hides stale WebGL layers.
  await open(32768,'&adjust-paintFinish=9&adjust-paintGround=0&adjust-paintMood=0');
  for(const slug of ['silk','glass','pintura','glass','silk','liquid']){
   const name={silk:'Seda',glass:'Vitral',pintura:'Pintura sonora',liquid:'Mandala líquida'}[slug];
   await page.mouse.move(180,590);
   await page.locator('#mandala-models button').filter({hasText:name}).click();
   await page.waitForFunction(slug=>drawCode?.analyticsPreset==='file:presets/kaleido-'+slug+'.js'&&!visualTransition.active,slug);
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   assert.equal(await page.locator('#stage .direct-webgl-stage').count(),slug==='pintura'?1:0,slug);
   assert.equal(await page.textContent('#error'),'');
  }
  await open(0);
  assert.equal(await page.evaluate(()=>state.paint.paper.width),768);
  assert.deepEqual(errors,[]);
  console.log('OK: 19 mandalas, URL normalization, black and white grounds, tools, shortcuts, Zen, Fritar and original');
 }finally{await browser.close();}
})();
