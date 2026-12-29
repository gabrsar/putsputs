// Run from the project root with ./dev.sh already running.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const url='http://localhost:7777/';

// Inspect the next rendered frame before WebGL discards its drawing buffer.
// Sampling a small copy avoids snapshots tied to one GPU or screen size.
async function sample(page,time){
 // The welcome may already have passed the first phases. Inspect a full loop
 // after the reveal so every seek uses the steady audio-to-visual mapping.
 time=await page.evaluate(t=>PutsOnboarding.openingDuration+t/PutsOnboarding.openingRate,time);
 await page.evaluate(at=>{avsPlayer.sequenceTrack.currentTime=at+PutsOnboarding.openingMedia.analysisOffset-.28},time);
 await page.waitForFunction(at=>PutsOnboarding.openingMedia.visualTime>=at,time);
 return page.evaluate(()=>new Promise((resolve,reject)=>{
  const present=a.presentWebGL;
  const timeout=setTimeout(()=>reject(Error('No opening frame')),2500);
  a.presentWebGL=canvas=>{
   a.presentWebGL=present;
   present(canvas);
   clearTimeout(timeout);
   const small=document.createElement('canvas');
   small.width=240;small.height=144;
   const ctx=small.getContext('2d');
   ctx.drawImage(canvas,0,0,240,144);
   const pixels=ctx.getImageData(0,0,240,144).data;
   let lit=0,outer=0,warm=0,mint=0,violet=0,horizon=0,foreground=0;
   for(let i=0;i<pixels.length;i+=4){
    const r=pixels[i],g=pixels[i+1],b=pixels[i+2];
    if(Math.max(r,g,b)<64)continue;
    lit++;
    const y=Math.floor(i/960);
    if(Math.abs(y-72)>8)outer++;
    if(y<53)horizon++;
    if(y>83)foreground++;
    if(r>b+20)warm++;
    if(g>r+45&&g>b)mint++;
    if(b>g+30)violet++;
   }
   resolve({lit,outer,warm,mint,violet,horizon,foreground,same:canvas===window.openingCanvas});
  };
 }));
}

async function welcome(browser){
 const page=await browser.newPage({viewport:{width:390,height:844},locale:'en-US',hasTouch:true});
 page.setDefaultTimeout(10000);
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>{
  const src=route.request().url();
  return src.startsWith(url)&&(!src.includes('/assets/audio/')||src.includes('/pulso-v11'))?route.continue():route.abort();
 });
 await page.goto(url+'?intro=1&audio=auto',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>PutsOnboarding.analysis&&typeof state!=='undefined'&&state.stage?.time>.15);
 assert.equal(await page.textContent('#intro-question'),'See your music.');
 assert.equal(await page.textContent('#intro-start small'),'Start');
 await page.touchscreen.tap(120,300);
 await page.waitForFunction(()=>{
  const c=document.querySelector('#intro-sparks');
  return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v>0);
 });
 assert.notEqual(await page.locator('#intro-question').evaluate(el=>getComputedStyle(el).textShadow),'none');
 await page.evaluate(()=>{
  const draw=PutsVFD.draw;
  PutsVFD.draw=(p,input,s,...args)=>{
   draw(p,input,s,...args);
   window.displayCaption=s.signals.caption;
   window.displayDigits=s.signals.digits;
  };
 });
 await page.waitForFunction(()=>window.displayCaption!==undefined&&state.stage.time>.25);
 assert.deepEqual(await page.evaluate(()=>[displayDigits,displayCaption]),['',''],'only the spectrum lights up before Start');
 assert.equal(await page.getAttribute('html','data-intro'),'welcome');
 await page.locator('#intro-start').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)));
 const before=await page.evaluate(()=>[state.stage.time,PutsOnboarding.openingMedia.currentTime]);
 assert.ok(Math.abs(before[0]-.8*before[1])<.03,'welcome moves at 80% of playback speed');
 const clickedAt=await page.evaluate(()=>performance.now());
 await page.tap('#intro-start small');
 await page.waitForFunction(()=>PutsOnboarding.demoMedia&&document.documentElement.dataset.intro==='listening');
 const after=await page.evaluate(()=>[state.stage.time,avsPlayer.playbackTime]);
 assert.ok(after.every((t,i)=>t>=before[i]-.05&&t<before[i]+1),'both clocks pick up the moving preview');
 await page.waitForFunction(()=>window.displayCaption==='PUTSPUTS'&&/^\d{2}:\d{2}$/.test(window.displayDigits));
 await page.mouse.move(130,310);
 await page.touchscreen.tap(120,300);
 assert.ok(await page.isHidden('#intro-guide'),'early input keeps the preview clear');
 await page.waitForFunction(()=>document.documentElement.dataset.intro==='visual',null,{timeout:30000});
 const delay=await page.evaluate(()=>performance.now())-clickedAt;
 assert.ok(delay>=2400,'the first tip waits even after pointer movement and a tap');
 await page.tap('#deck-prev');
 await page.waitForFunction(()=>document.documentElement.dataset.intro==='music'&&drawCode.analyticsPreset==='file:presets/zen-pond-garden.frag');
 assert.equal(await page.textContent('#error'),'');
 assert.deepEqual(errors,[]);
 await page.close();
}

async function pausedEdits(browser){
 const page=await browser.newPage({viewport:{width:1080,height:640},locale:'pt-BR'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(10000);
 await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
 await page.addInitScript(()=>localStorage.setItem('putsputs-analytics','no'));
 await page.goto(url+'?preset=asas-de-luz&visual-speed=1&visual-brightness=1&render-quality=detail&preset-seed=1337&controls=1');
 await page.waitForFunction(()=>state.stage?.time>0&&mode==='demo');
 async function edit(tab,name,value){
  await page.locator('#control-studio [data-tab="'+tab+'"]').click();
  if(tab==="sound")await page.locator("#control-studio [data-sound=response]").click();
  const field=page.locator('[data-param="'+name+'"] .cs-input');
  await field.fill(String(value));
  await field.blur();
  await page.waitForFunction(({name,value})=>state.stage.config[name]===value,{name,value});
 }
 const clocks=()=>page.evaluate(()=>[state.stage.time,visualTime,a.analysisSequence]);
 async function space(paused){
  await page.evaluate(()=>document.activeElement.blur());
  await page.keyboard.press('Space');
  await page.waitForFunction(p=>avsPlayer.visualPaused===p&&!avsPlayer.pausing,paused);
 }
 await edit('motion','animationSpan',5);
 const start=await clocks();
 await page.waitForFunction(t=>visualTime>t+.2,start[1]);
 const end=await clocks();
 assert.ok(Math.abs((end[0]-start[0])*5-(end[1]-start[1]))<.0001);
 await space(true);
 const held=await clocks();
 await edit('motion','animationSpan',.25);
 assert.deepEqual(await clocks(),held,'the multiplier changes only future deltas');
 await space(false);
 await page.waitForFunction(()=>state.stage.time>7);
 await space(true);
 const terrain=await clocks();
 assert.ok(terrain[0]>7&&terrain[0]<15);
 const relief=()=>page.evaluate(()=>state.stage.recorded.reduce((sum,x)=>sum+x,0));
 const height=await relief();
 await edit('sound','terrainBands',28);
 assert.notEqual(await relief(),height);
 await edit('sound','terrainBands',56);
 assert.equal(await relief(),height);
 assert.deepEqual(await clocks(),terrain);
 await space(false);
 await page.waitForFunction(()=>state.stage.time>12.6);
 await space(true);
 const wingTime=await clocks();
 await page.evaluate(()=>{
  const copy=document.createElement('canvas');
  copy.width=128;copy.height=72;
  const ctx=copy.getContext('2d'),present=a.presentWebGL;
  window.edits=[];
  a.presentWebGL=canvas=>{
   present(canvas);
   if(!avsPlayer.visualPaused)return;
   ctx.drawImage(canvas,0,0,128,72);
   const pixels=ctx.getImageData(0,0,128,72).data;
   edits.push(pixels.reduce((sum,part,i)=>i%4===3?sum:sum+part,0));
  };
 });
 await edit('shader','wingLight',1.5);
 await edit('shader','wingLight',.05);
 await edit('shader','wingLight',1.5);
 await page.waitForTimeout(150);
 const frames=await page.evaluate(()=>edits);
 assert.equal(frames.length,3,'only redraw when a control changes');
 assert.ok(frames[0]>frames[1]*1.2,'light edits reach the actual WebGL output');
 assert.equal(frames[0],frames[2],'no feedback accumulation on repeated edits');
 await space(false);
 await page.waitForFunction(t=>state.stage.time>t+.1,wingTime[0]);
 await page.waitForFunction(()=>state.stage.time>28);
 await page.waitForFunction(()=>state.stage.time<1);
 assert.equal(await page.locator('.direct-webgl-stage').count(),1,'one stage after returning to the VFD');
 assert.deepEqual(errors,[]);
 assert.equal(await page.textContent('#error'),'');
 await page.close();
}

(async()=>{
 // Keep the real FLAC and Web Audio clock running even without an output device.
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--disable-audio-output','--enable-gpu']});
 try{
  const page=await browser.newPage({viewport:{width:960,height:576},locale:'pt-BR'});
  const errors=[];
  let analysisRequests=0;
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(10000);
  await page.route('**/*',route=>{
   const src=route.request().url();
   if(src.endsWith('/pulso-v11-analysis.bin.gz'))analysisRequests++;
   return src.startsWith(url)&&(!src.includes('/assets/audio/')||src.includes('/pulso-v11'))?route.continue():route.abort();
  });
  await page.goto(url+'?intro=1&audio=auto',{waitUntil:'domcontentloaded'});
  await page.waitForSelector('.direct-webgl-stage');
  assert.equal(await page.getAttribute('#intro-start','aria-label'),'Veja sua música. Começar');
  await page.evaluate(()=>{window.openingCanvas=document.querySelector('.direct-webgl-stage')});
  await page.locator('#intro-start small').click();
  await page.waitForFunction(()=>document.documentElement.dataset.intro==='listening');
  await page.waitForFunction(()=>!!PutsOnboarding.analysis);
  assert.equal(analysisRequests,1,'an immediate tap should load the demo analysis exactly once');
  assert.equal(await page.evaluate(()=>mode),'live','the analysis must not replace live playback');
  await page.waitForFunction(()=>PutsOnboarding.openingMedia.visualSpeed===1);
  assert.equal(await page.evaluate(()=>PutsOnboarding.openingDuration),25*(60/126));
  const pure=await sample(page,.6);
  const gradient=await sample(page,1.65);
  const slices=await sample(page,3.85);
  const opening=await sample(page,7.65);
  const peaks=await sample(page,9.8);
  const wings=await sample(page,13.4);
  const flight=await sample(page,16.2);
  const school=await sample(page,17.8);
  const loop=await page.evaluate(()=>PutsOnboarding.openingDuration*PutsOnboarding.openingRate);
  const forming=await sample(page,loop-1.25);
  const rebuilt=await sample(page,loop-.15);
  for(const frame of [pure,gradient,slices,opening,peaks,wings,flight,school,forming,rebuilt]){
   assert.ok(frame.same,'one canvas through the entire demo');
   assert.ok(frame.lit>30,'the opening should never cut to black');
  }
  assert.ok(pure.mint>100&&pure.violet<10,'first second uses original mint phosphor');
  assert.ok(gradient.violet>pure.violet+30,'the bars gain color in place');
  assert.ok(slices.foreground>gradient.foreground&&slices.violet>gradient.violet,'the spectrum fills the foreground');
  assert.ok(opening.horizon>200&&opening.foreground>200,'the terrain spans foreground and horizon');
  assert.ok(peaks.outer>100&&wings.outer>100&&flight.outer>100,'keep the contours visible through release');
  assert.ok(school.warm>wings.warm+50,'particles turn warm after leaving the wings');
  assert.equal(await page.getAttribute('html','data-intro'),'visual');
  assert.ok(forming.mint>150&&forming.warm<school.warm*.2,'sparks form mint bars before the glass returns');
  assert.ok(rebuilt.mint>100&&rebuilt.violet<10,'the original instrument returns before the guide');
  await page.waitForFunction(()=>document.documentElement.dataset.intro==='visual');
  await page.waitForFunction(()=>state.stage.time<1);
  const second=await sample(page,loop+1.65);
  assert.ok(second.violet>30&&second.same,'new audio drives the next cycle on the same canvas');
  await page.evaluate(()=>{
   window.outgoing=state.stage;
   window.startTime=outgoing.time;
  });
  await page.click('#deck-next');
  await page.waitForFunction(()=>document.documentElement.dataset.intro==='music');
  assert.equal(await page.inputValue('#preset'),'file:presets/zen-harmonics.frag');
  await page.waitForFunction(()=>drawCode.analyticsPreset.endsWith('/zen-harmonics.frag')&&!visualTransition.active);
  assert.ok(await page.evaluate(()=>outgoing.time>startTime+.5),'the opening keeps moving during the fade');
  assert.equal(await page.evaluate(()=>!!(PutsOnboarding.demoMedia||PutsOnboarding.analysis)),false);
  assert.equal(await page.textContent('#error'),'');
  assert.deepEqual(errors,[]);
  await page.close();
  await welcome(browser);
  await pausedEdits(browser);
  console.log('Observatory, stack, terrain, wings, glitter, handoff, slow motion and paused edits passed.');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
