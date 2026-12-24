// Run against the local app with a fresh browser profile.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage({locale:'pt-BR',viewport:{width:1120,height:630}});
  const url='http://localhost:7777/';
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  await page.goto(url+'?preset=vfd&vfd-model=prototype&vfd-camera=macro');
  await page.waitForSelector('#stage canvas.direct-webgl-stage',{timeout:10000});
  await page.waitForFunction(()=>PresetSettings.tubeCamera===1&&PresetSettings.tubeRoute===1);
  assert.equal(await page.locator('button[title="Ultra Macro"]').count(),0);
  await page.evaluate(()=>document.querySelector('button[title="Variar"]').click());
  assert.match(page.url(),/vfd-camera=rithym/);
  assert.doesNotMatch(page.url(),/vfd-route=single/);
  await page.evaluate(()=>document.querySelector('button[title="Manter componente"]').click());
  assert.match(page.url(),/vfd-route=single/);
  const picker=page.locator('#model-picker');
  const click=selector=>page.locator(selector).first().click({timeout:3000});
  const current=page.locator('#segment-current strong');
  const notice=page.locator('#analytics-notice button[value=no]');
  if(await notice.isVisible())await notice.click();
  for(const [width,height] of [[844,390],[568,320],[320,568],[390,844]]){
   await page.setViewportSize({width,height});
   await page.waitForSelector('#settings-toggle',{timeout:3000});
   assert.ok(await page.locator('.preset-deck').evaluate(el=>el.offsetHeight<=56&&el.scrollWidth<=el.clientWidth));
   assert.equal(await picker.isVisible(),false);
   await click('#settings-toggle');
   assert.ok(await page.locator('#compact-bar').isVisible());
   await click('#segment-close');
  }
  await click('#settings-toggle');
  const initialValue=await current.textContent();
  await click('#segment-next');
  assert.notEqual(await current.textContent(),initialValue);
  await click('#segment-prev');
  assert.equal(await current.textContent(),initialValue);
  await click('#segment-current');
  assert.equal(await picker.locator('.model-options:visible').count(),1);
  assert.ok(await page.locator('#quick-model').isVisible());
  await page.keyboard.press('Escape');
  assert.ok(await page.locator('#compact-bar').isVisible());
  await click('#segment-list');
  await click('#segment-menu button:text-is("Zoom")');
  await click('#segment-current');
  const zoom=picker.locator('[data-vfd-zoom] button');
  assert.equal(await zoom.count(),6);
  assert.equal(await zoom.locator('svg').count(),0);
  assert.equal(await zoom.evaluateAll(buttons=>new Set(buttons.map(b=>b.offsetTop)).size),1);
  await click('[data-vfd-zoom] [title="150%"]');
  assert.equal(await current.textContent(),'150%');
  await click('#segment-close');
  await click('#settings-toggle');
  assert.equal(await current.textContent(),'150%');
  await click('#segment-list');
  await click('#segment-menu button:text-is("Efeitos")');
  assert.equal(await page.locator('#segment-next').isVisible(),false);
  const count=Number(await current.textContent());
  await click('.effect-switch[aria-label="HDR"]');
  assert.equal(Math.abs(Number(await current.textContent())-count),1);
  assert.equal(await picker.locator('.model-options:visible').count(),1);
  await click('#segment-close');
  await click('#settings-toggle');
  for(const id of ['quick-variation','quick-colors']){
   await click('#segment-list');
   const name=await page.locator('#'+id).getAttribute('aria-label');
   await click('#segment-menu button:text-is("'+name+'")');
   await click('#segment-current');
   assert.ok(await page.locator('#'+id+' button').first().isVisible());
  }
  await click('#segment-close');
  await click('#deck-more');
  assert.ok(await page.locator('#full').isVisible());
  await page.keyboard.press('Escape');
  await page.setViewportSize({width:1120,height:630});
  await page.waitForSelector('.visual-tools #full',{timeout:3000});
  await page.goto(url+'tests/vfd.html');
  const pan=await page.evaluate(()=>{
   p.width=640;p.height=360;
   a.presetParams.tubeCamera=0;
   plate('azure');
   function step(zoom,x,dt=1/60,inside=true){
    a.analysisDt=dt;a.presetParams.tubeZoom=zoom;
    a.mouse={nx:x,ny:.5,inside};
    draw();
    return s.renderer.pick(.5,.5)[0];
   }
   const initial=[0,1,2].map(z=>step(z,1));
   const response=[];
   for(const hz of [30,60,120]){
    step(0,.5);
    for(let i=0;i<hz/5;i++)step(5,1,1/hz);
    response.push(s.renderer.pick(.5,.5)[0]);
   }
   const end=step(5,1),left=[];
   for(let i=0;i<14;i++)left.push(step(5,0,.1));
   const held=step(5,.5,.1,false);
   const extents=[];
   for(const z of [3,4,5]){
    for(let i=0;i<14;i++)step(z,1,.1);
    extents.push(s.renderer.pick(.5,.5)[0]);
   }
   a.presetParams.tubeCalm=1;
   const calm=step(5,0);
   a.presetParams.tubeCalm=0;step(0,.5);a.mouse=null;
   return {initial,response,end,left,held,extents,calm};
  });
  assert(pan.initial.every(x=>Math.abs(x-600)<5));
  assert(Math.max(...pan.response)-Math.min(...pan.response)<3);
  assert(pan.response[0]>630&&pan.end<pan.extents[2]);
  assert(pan.left.every((x,i)=>!i||x<=pan.left[i-1]+1));
  assert(Math.abs(pan.held-pan.left.at(-1))<2);
  assert(pan.extents[0]>700&&pan.extents[0]<pan.extents[1]&&pan.extents[1]<pan.extents[2]);
  // Picking includes glass parallax (up to 3.5 units in each direction).
  assert(Math.abs(pan.calm-pan.held)<7);
  console.log('Zoom pan at 30/60/120 Hz',pan.response,'limits',pan.extents);
  const stats=await page.evaluate(async()=>{
   const gl=s.renderer.gl,seen=[],times=[];
   p.width=640;p.height=360;
   a.presetParams.tubeCamera=1;
   let i=0;
   function step(){
    sample(++i,1);draw();
    if(gl.getError()||gl.isContextLost())throw Error('Failed on '+s.id);
   }
   step();
   const sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
   for(let j=0;j<PutsVFD.models.length;j++){
    seen.push(s.id);
    s.camera.age=2.5;step();
    await new Promise(resolve=>requestIdleCallback(()=>resolve()));
    if(!s.next)throw Error('Next instrument missing '+JSON.stringify([j,s.pending,s.camera]));
    s.camera.age=30;step();
    s.camera.elapsed=s.camera.span;
    const start=performance.now();step();sync();times.push(performance.now()-start);
    s.camera.elapsed=s.camera.span;step();
   }
   if(s.id!==key||new Set(seen).size!==PutsVFD.models.length)throw Error('Incomplete tour');
   key='mirror';a.presetParams.tubeRoute=1;step();
   const info=s.signals.info;
   for(const [side,x] of [[0,144],[1,1056]]){
    for(const row of [1,2,3,0,0]){
     const [gw,gh,,rim]=PutsVFD.faces.mirror;
     const fit=Math.min(p.width/(gw+2*rim+44),p.height/(gh+2*rim+44));
     const fw=p.width/fit,fh=p.height/fit;
     a.mouse={clicked:true,inside:true,nx:.5+(x-600)/fw,ny:.5+(101+row*45-270)/fh};
     step();
     const value=s.signals[side?'mirrorDSP':'mirrorEQ'];
     if(row&&value!==row||s.signals.info!==info)throw Error('Selector missed');
    }
   }
   a.mouse=null;
   const macros=new Set();
   const hardware=s.hardware;
   for(let j=0;j<12;j++){
    s.camera.age=30;step();
    s.camera.elapsed=s.camera.span;step();
    s.camera.elapsed=s.camera.span;step();
    if(s.camera.point)macros.add(s.camera.point);
    if(s.id!==key||s.hardware!==hardware||s.next&&s.next.id!==key)throw Error('Single instrument escaped');
   }
   if(macros.size!==5)throw Error('Automatic close-ups missing');
   const age=s.camera.age,progress=s.camera.progress;
   a.level=0;s.signals.activity=0;a.detailMagnitude.fill(0);
   draw();
   if(s.camera.age!==age||s.camera.progress!==progress)throw Error('Motion during silence');
   if(s.signals.mirrorDSP!==3||s.signals.mirrorEQ!==3)throw Error('Mirror selection lost');
   a.presetParams.tubeCamera=1;a.presetParams.tubeCalm=1;
   step();s.camera.age=30;step();
   if(s.camera.pass||s.camera.clock)throw Error('Reduced motion');
   a.presetParams.tubeCamera=0;step();
   if(s.camera)throw Error('Fixed mode');
   times.sort((a,b)=>a-b);
   return {plates:seen.length,medianSwitchMs:times[Math.floor(times.length/2)],maxSwitchMs:times.at(-1)};
  });
  console.log(stats);
 }finally{await browser.close()}
})();
