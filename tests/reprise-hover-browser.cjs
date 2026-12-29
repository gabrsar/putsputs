// With the local server running, use node tests/reprise-hover-browser.cjs
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const url='http://localhost:7777/?preset=reprise&visual-speed=1&visual-brightness=1&render-quality=auto&preset-seed=1337&track=visual-huricane&stage-style=0&stage-palette=original&stage-lighting=normal&stage-tempo=1';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--mute-audio']});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:800},locale:'pt-BR',hasTouch:true,serviceWorkers:'block'});
  p.setDefaultTimeout(10000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/__putsputs__/audio',route=>route.abort());
  await p.addInitScript(()=>{
   localStorage.setItem('putsputs-analytics','no');
   localStorage.setItem('putsputs-quality-notices','off');
  });
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>state.reprise?.profile?.complete&&!visualTransition.active);
  const light=p.locator('.reprise-hover');
  const point=async(id,u=.5,t=.5)=>{
   await p.waitForFunction(id=>state.reprise.actions.some(a=>a.id===id),id);
   return p.evaluate(({id,u,t})=>{
    const v=state.reprise,o=v.actions.find(a=>a.id===id),r=shaderHost.canvas.getBoundingClientRect();
    return [r.left+(o.x+o.w*u)*r.width/v.width,r.top+(o.y+o.h*t)*r.height/v.height];
   },{id,u,t});
  };
  const expect=async(id,cue)=>{
   if(cue==='point'){
    await p.waitForFunction(id=>{
     const v=state.reprise,{nx,ny}=v.pointer;
     return shaderHost.canvas.dataset.reprisePoint&&v.actions.find(o=>o.hit(nx*v.width,ny*v.height))?.id===id;
    },id);
    assert(await light.isHidden(),'no overlay follows the pointer on a plot');
    return;
   }
   await p.locator('.reprise-hover[data-target="'+id+'"][data-cue="'+cue+'"]').waitFor({state:'visible'});
   assert.equal(await light.evaluate(e=>getComputedStyle(e).pointerEvents),'none');
  };
  const move=async(id,cue='button',u,t)=>{
   const xy=await point(id,u,t);
   await p.mouse.move(...xy);await expect(id,cue);
  };
  const click=async id=>{
   await p.mouse.click(...await point(id));
   await p.mouse.move(3,3);
   await light.waitFor({state:'hidden'});
  };
  const animation=()=>light.evaluate(e=>getComputedStyle(e,'::after').animationName);
  await move('playExample');
  assert.equal(await animation(),'reprise-light');
  assert.equal(await light.evaluate(e=>getComputedStyle(e,'::after').animationIterationCount),'1');
  await click('playExample');
  await p.waitForFunction(()=>avsPlayer.isPlaying&&!!state.reprise.doc.frame);
  await move('introBand1','point',.7);
  const tap=await p.evaluateHandle(()=>shaderHost.canvas.getAnimations().find(a=>a.animationName==='reprise-tap'));
  assert(await tap.evaluate(a=>{
   const {iterations,duration}=a.effect.getTiming();
   return iterations===1&&duration>0&&duration<500&&a.effect.getKeyframes().some(k=>k.cursor.includes('reprise-tap.svg'));
  }));
  await tap.evaluate(a=>a.finished.then(()=>true));
  await move('introBand0','point',.6);
  assert(await tap.evaluate(a=>a.playState==='finished'&&shaderHost.canvas.getAnimations().includes(a)&&
   getComputedStyle(shaderHost.canvas).cursor.includes('/hand.svg')),'crossing bands does not replay the tap');
  await tap.dispose();
  await move('introBand1','term',.06);
  await p.waitForFunction(()=>state.reprise.guide.box?.id==='mid');
  const card=await p.evaluate(()=>state.reprise.guide.box);
  await p.mouse.move(card.x+card.w/2,card.y+card.h/2);
  await light.waitFor({state:'hidden'});
  await move('introBand1','point',.7);
  assert.equal(await p.evaluate(()=>shaderHost.canvas.dataset.reprisePoint),'still','brief re-entry stays quiet');
  await click('chapter0');await move('range1','rule');
  await click('help');await p.waitForFunction(()=>state.reprise.help);
  const voice=await point('guide2');
  await p.mouse.move(...voice);await expect('term-voice','term');
  await p.waitForFunction(()=>state.reprise.guide.box?.id==='voice');
  await p.mouse.click(...voice);
  await p.waitForFunction(()=>state.reprise.guide.box?.linkY);
  const pin=await p.evaluate(()=>state.reprise.guide.box);
  await p.mouse.move(pin.x+pin.w/2,pin.linkY+8);await expect('relatedTerm','row');
  await p.mouse.move(pin.x+pin.w/2,pin.y+25);await expect('closeTerm','button');
  await p.keyboard.press('Escape');await p.waitForFunction(()=>!state.reprise.help);
  await click('chapter1');await move('speaker1','point');
  await click('route');await move('routePlot','point',.42,.88);
  await move('routeFull');await click('routeFull');
  await p.waitForFunction(()=>state.reprise.routeFull&&!state.reprise.actions.some(o=>o.id==='routePlot'));
  await move('routeFull');await click('routeFull');
  await click('chapter3');await move('lane12','point');
  await click('chapter4');await move('tempoScale0','rule');
  await click('info');await move('toneLens','point');
  await click('qualityDetail');await move('sweepSamples','point');
  await click('studio');await move('preset2');
  await click('studioEq');await move('eq4','handle');
  assert.equal(await p.evaluate(()=>shaderHost.canvas.style.cursor),'ns-resize');
  await p.mouse.down();await light.waitFor({state:'hidden'});await p.mouse.up();
  await click('studioPane');await move('echo');
  await click('stats');await move('stat3','row',.8);
  await p.emulateMedia({reducedMotion:'reduce'});
  assert.equal(await animation(),'none');
  await p.touchscreen.tap(...await point('stat2'));
  await p.waitForFunction(()=>state.reprise.stat===2);
  await light.waitFor({state:'hidden'});
  await click('intro');await move('introBand0','point',.65);
  assert.equal(await p.evaluate(()=>getComputedStyle(shaderHost.canvas).cursor),'pointer');
  await p.selectOption('#preset','file:presets/fft-playground.js',{force:true});
  await p.waitForFunction(()=>!document.body.dataset.repriseControls&&!visualTransition.active);
  assert.equal(await light.count(),0);
  assert.equal(await p.locator('[data-reprise-point]').count(),0);
  assert.deepEqual(errors,[]);
  assert.equal(await p.locator('#error').textContent(),'');
  console.log('OK · Reprise hover across nine tabs, guide, EQ, touch and reduced motion');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
