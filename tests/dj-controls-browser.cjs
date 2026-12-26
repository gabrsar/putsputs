// ./dev.sh && node tests/dj-controls-browser.cjs
// All imports, profiles, saves and gestures are private to this browser context.
const assert=require('node:assert/strict');
const {chromium}=require('../lab-src/node_modules/playwright');
const url='http://localhost:7777/?preset=shader-opal&controls=1';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage({locale:'pt-BR',viewport:{width:1220,height:835},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(11000);
  await page.addInitScript(()=>{
   localStorage.setItem('putsputs-analytics','no');
   localStorage.setItem('putsputs-controls-intro','1');
  });
  const panel=page.locator('#control-studio');
  const box=key=>panel.locator('[data-param="'+key+'"]');
  const edit=async(key,v)=>{
   const input=box(key).locator('.cs-input').first();
   await input.fill(String(v));await input.press('Enter');
  };
  const check=(k,v)=>page.waitForFunction(([k,v])=>a.presetParams?.[k]===v,[k,v]);
  const fixtures=async()=>{
   await page.goto(url);
   await panel.locator('.cs-cue').first().waitFor();
   await page.evaluate(async()=>{
    const attach=ControlStudio.attach;
    ControlStudio.attach=look=>{window.probe=look;attach(look)};
    const frag=`#version 300 es
precision highp float;
uniform float tinta; // @slider 0 1 0.01 0.2
uniform vec3 iResolution;
out vec4 cor;
void main(){cor=vec4(tinta,gl_FragCoord.x/iResolution.x,0.17,1.);}`;
    const milk=await MilkDrop.importFile(new File([`[preset00]
fDecay=0.96
fGammaAdj=1.5
fWaveAlpha=0.8
fWaveScale=1
zoom=1.01
rot=0.01
per_frame_1=rot=0.01*sin(time*2);
`],'prisma.milk'));
    const js='p.background(0);p.circle(120,120,30*a.presetParams.radius);';
    PutsPerformance.register('local:test-milk',{lead:['milk:rot','milk:zoom'],accent:{'milk:rot':{delta:.012},'milk:zoom':{delta:.01}}});
    PutsPerformance.register('local:test-js',{lead:['radius'],fields:[
     {name:'radius',label:'Raio',min:0,max:3,step:.05,value:1,group:'shader',hint:'Abre o círculo.'}
    ]});
    presetLibrary.setLocals([{id:'test-frag',name:'Faixa',code:frag},{id:'test-milk',name:'Prisma',code:milk},{id:'test-js',name:'Círculo',code:js}]);
   });
  };
  const open=async key=>{
   await page.evaluate(key=>presetLibrary.load(key),key);
   await page.waitForFunction(key=>window.probe?.key===key&&drawCode?.analyticsPreset===key,key);
   await page.waitForSelector('#control-studio [data-section="Ao vivo"] [data-param]');
  };
  const milk='local:test-milk',frag='local:test-frag';
  await fixtures();
  await open(frag);
  const ink='uniform:tinta';
  await check(ink,.2);
  const cue=panel.locator('.cs-cue');
  await cue.focus();await page.keyboard.down('Enter');
  await page.waitForFunction(k=>a.presetParams[k]>.2,ink);
  await page.keyboard.up('Enter');await check(ink,.2);
  assert.equal(await panel.locator('[aria-label=Desfazer]').isDisabled(),true);
  await edit(ink,.42);await check(ink,.42);
  await box(ink).locator('.cs-motion-mode').selectOption('sin');
  await page.waitForFunction(k=>a.presetParams[k]!==.42,ink);
  assert.equal(await page.evaluate(k=>probe.values[k],ink),.42);
  await open('local:test-js');await edit('radius',1.6);await check('radius',1.6);
  await open(milk);
  const rot=box('milk:rot'),mode=rot.locator('select');
  await mode.selectOption('delta');await edit('milk:rot',.04);
  const delta=()=>page.waitForFunction(()=>{
   const info=MilkDrop.liveControls.get(probe.values);
   return info?.frame&&Math.abs(info.frame.rot-info.computed.rot-.04)<1e-6;
  });
  await delta();
  const rotation=panel.locator('[data-cue="milk:rot"]');
  await rotation.focus();
  await page.keyboard.down('Space');
  await page.waitForFunction(()=>{
   const info=MilkDrop.liveControls.get(probe.values);
   return info?.cue&&Math.abs(info.frame.rot-info.computed.rot-.052)<1e-6;
  });
  const first=await page.evaluate(()=>MilkDrop.liveControls.get(probe.values).frame.rot);
  await page.waitForFunction(v=>MilkDrop.liveControls.get(probe.values).frame.rot!==v,first);
  await page.keyboard.up('Space');await delta();
  assert.deepEqual(await page.evaluate(()=>probe.values.milkAdjustments),{'offset:rot':.04});
  await fixtures();
  await open(milk);await delta();
  await mode.selectOption('factor');await edit('milk:rot',3.5);
  await page.waitForFunction(()=>{
   const info=MilkDrop.liveControls.get(probe.values);
   return info?.frame&&Math.abs(info.computed.rot)>.002&&Math.abs(info.frame.rot-info.computed.rot*3.5)<1e-6;
  });
  await rot.evaluate(el=>{
   const info=MilkDrop.liveControls.get(probe.values),mode=el.querySelector('select');
   const before=info.frame.rot-info.computed.rot;
   mode.value='delta';mode.dispatchEvent(new Event('change'));
   if(Math.abs(probe.values.milkAdjustments['offset:rot']-before)>1e-7)throw Error('lost product');
  });
  await mode.selectOption('fixed');await edit('milk:rot',-1.25);
  await page.waitForFunction(()=>MilkDrop.liveControls.get(probe.values).frame.rot===-1.25);
  await mode.selectOption('delta');
  assert.ok(await page.evaluate(()=>probe.values.milkAdjustments['offset:rot']<-1.2));
  await mode.selectOption('fixed');await edit('milk:rot',-.05);
  await page.waitForFunction(()=>MilkDrop.liveControls.get(probe.values).frame.rot===-.05);
  await mode.selectOption('auto');
  assert.deepEqual(await page.evaluate(()=>probe.values.milkAdjustments),{});
  await panel.locator('[aria-label=Desfazer]').click();
  assert.equal(await mode.inputValue(),'fixed');
  await panel.locator('#studio-reset').click();
  assert.deepEqual(await page.evaluate(()=>probe.values.milkAdjustments),{});
  await open(frag);
  assert.equal(await box(ink).locator('.cs-motion-mode').inputValue(),'sin');
  await box(ink).locator('.cs-motion-mode').selectOption('fixed');await check(ink,.42);
  await panel.locator('#studio-reset').click();await check(ink,.2);
  await open('local:test-js');await check('radius',1.6);
  const phone=await browser.newPage({locale:'pt-BR',hasTouch:true,
   viewport:{width:390,height:844},reducedMotion:'reduce'});
  phone.on('pageerror',e=>errors.push(e.message));
  await phone.addInitScript(()=>{
   localStorage.setItem('putsputs-analytics','no');
   localStorage.setItem('putsputs-controls-intro','1');
  });
  await phone.goto(url);
  const pad=phone.locator('[data-cue="uniform:dobra"]');
  await pad.waitFor();
  const rect=await pad.boundingBox();
  assert.ok(rect.height>=44);
  assert.equal(await phone.locator('.cs-cue').count(),4);
  assert.ok(await phone.evaluate(()=>{
   const {top}=document.querySelector('#control-studio .cs-footer').getBoundingClientRect();
   return [...document.querySelectorAll('.cs-cue')].every(b=>b.getBoundingClientRect().bottom<=top);
  }),'All Opala pads should fit above the phone footer');
  const touch=await phone.context().newCDPSession(phone);
  const point={x:rect.x+rect.width/2,y:rect.y+rect.height/2};
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
  await phone.waitForFunction(()=>a.presetParams?.['uniform:dobra']===.46);
  await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await phone.waitForFunction(()=>a.presetParams?.['uniform:dobra']===.24);
  const second=await phone.locator('[data-cue="uniform:cintilancia"]').boundingBox();
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:second.x+12,y:second.y+15}]});
  await phone.waitForFunction(()=>a.presetParams?.['uniform:cintilancia']===1.4);
  await touch.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
  await phone.waitForFunction(()=>a.presetParams?.['uniform:cintilancia']===1);
  for(const lang of ['pt-BR','en','zh-CN','hi','es','ar']){
   await phone.evaluate(lang=>localStorage.setItem('putsputs-language',lang),lang);
   await phone.reload();
   await pad.waitFor();
   const state=await phone.evaluate(()=>{
    const studio=document.querySelector('#control-studio');
    return [PutsI18n.language,studio.querySelector('.cs-gesture').textContent,
     studio.scrollWidth<=studio.clientWidth+1];
   });
   assert.equal(state[0],lang);
   assert.equal(state[1],await phone.evaluate(i=>PutsPerformance.profileFor('shader-opal').tip[i],
    ['pt-BR','en','zh-CN','hi','es','ar'].indexOf(lang)));
   assert.ok(state[2],'Mobile overflow '+lang);
  }
  await phone.close();
  assert.deepEqual(errors,[]);
  console.log('Local GLSL, JS and .milk, hold/release, modulation, offsets, undo, reload and reset passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
