// Run with ./dev.sh and an isolated Chrome profile.
const assert=require('node:assert/strict');
const {chromium}=require('../lab-src/node_modules/playwright');
const url='http://localhost:7777/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage({locale:'pt-BR',viewport:{width:1240,height:800},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(10000);
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  await page.addInitScript(()=>{localStorage.setItem('putsputs-short-links','off');localStorage.setItem('putsputs-analytics','no')});
  const key=k=>page.keyboard.press(k);
  const attr=(id,name)=>page.getAttribute('#'+id,name);
  const model=()=>page.evaluate(()=>PresetSettings.model);
  const speed=()=>page.inputValue('#visual-speed');
  const lighting=()=>attr('stage','data-lighting');
  const open=async name=>{
   await page.goto(url+'?preset='+name);
   await page.waitForFunction(()=>typeof drawCode==='function'&&document.querySelector('#quick-variation button'));
   assert.equal(await page.inputValue('#preset'),'file:presets/'+name.split('&')[0]+(name.startsWith('zen-string')?'.frag':'.js'));
  };
  await open('terrain-history&controls=quick');
  for(const [k,v] of [['Shift+=','1.05'],['+','1.1'],['-','1.05'],['NumpadAdd','1.1'],['NumpadSubtract','1.05'],['=','1.1']]){
   await key(k);assert.equal(await speed(),v,k);
   assert.equal(new URL(page.url()).searchParams.get('visual-speed'),v);
  }
  await page.keyboard.down('n');await page.keyboard.down('n');await page.keyboard.up('n');
  assert.equal(await lighting(),'night');
  await key('q');await key('w');assert.equal(await model(),3);
  await key('1');assert.equal(await model(),2);
  await key('c');assert.equal(await model(),2);
  await key('r');assert.equal(await model(),0);
  assert.equal(await speed(),'1.1');assert.equal(await lighting(),'night');
  await key('n');assert.equal(await lighting(),'normal');
  await key('Shift+2');assert.equal(await page.evaluate(()=>PresetSettings.styleIndex),1);
  await key('Shift+1');assert.equal(await page.evaluate(()=>PresetSettings.styleIndex),0);
  await key('Shift+f');assert.equal(await attr('stage-star','aria-pressed'),'true');
  await key('i');assert.equal(await attr('pin-ui','aria-pressed'),'true');
  await key('i');await key('h');assert.equal(await page.locator('body.chrome-idle').count(),1);
  await key('o');assert(await page.isVisible('#source-panel'));
  await key('n');assert.equal(await lighting(),'normal');
  await key('Escape');await key('l');
  await page.locator('#preset-search').pressSequentially('qrn-c');
  assert.equal(await page.inputValue('#preset-search'),'qrn-c');
  assert.equal(await model(),0);assert.equal(await speed(),'1.1');assert.equal(await lighting(),'normal');
  await page.click('#library-close');
  await key('k');assert(await page.isVisible('#control-studio'));
  await key('q');assert.equal(await model(),1);
  await key('r');assert.equal(await model(),0);
  await key('Control+z');assert.equal(await model(),1);
  await key('Control+Shift+z');assert.equal(await model(),0);
  await key('k');assert.equal(await attr('settings-toggle','data-settings-level'),'0');

  await open('fractal-julia');
  const keys='QWETASDGZXVB';
  const effects=page.locator('#model-picker .effect-switch[aria-keyshortcuts]');
  assert.equal(await effects.count(),keys.length);
  for(const [i,k] of [...keys].entries()){
   const button=effects.nth(i);
   assert.equal(await button.getAttribute('aria-keyshortcuts'),k+(i<10?' '+(i+1)%10:''));
   const prior=await button.getAttribute('aria-pressed');
   await key(k.toLowerCase());
   assert.notEqual(await button.getAttribute('aria-pressed'),prior,k);
   await key(i<10?String((i+1)%10):k.toLowerCase());
   assert.equal(await button.getAttribute('aria-pressed'),prior,k);
  }
  await key('Shift+/');
  assert(await page.isVisible('#shortcut-guide'));
  assert.deepEqual(await page.locator('.shortcut-effects dd').allTextContents(),
   await effects.evaluateAll(list=>list.map(b=>b.ariaLabel)));
  await key('PageDown');await page.waitForFunction(()=>document.querySelector('.about-body').scrollTop>0);
  const before=await model();await key('q');assert.equal(await model(),before);
  await page.setViewportSize({width:360,height:740});
  assert(await page.locator('.about-body').evaluate(el=>el.scrollWidth<=el.clientWidth));
  await key('Escape');
  await page.setViewportSize({width:1240,height:800});

  await open('retro-scope&controls=quick');
  const firstEffect=()=>page.locator('#model-picker .effect-switch[aria-keyshortcuts~="Q"]');
  assert.equal(await firstEffect().count(),0);
  await key('ArrowDown');assert.equal(await firstEffect().getAttribute('aria-label'),'Dois canais');
  await key('ArrowDown');assert.equal(await firstEffect().count(),0);
  await key('ArrowDown');assert.equal(await firstEffect().getAttribute('aria-label'),'Persistência longa');

  await open('handdrawn-garden');
  await page.waitForFunction(()=>state.seismograph?.points.length>40);
  await page.locator('#stage canvas:visible').first().focus();
  await key('p');await page.waitForFunction(()=>state.seismograph.paused);
  const count=await page.evaluate(()=>state.seismograph.points.length);
  await key('n');assert.equal(await lighting(),'night');
  assert.equal(await page.evaluate(()=>state.seismograph.points.length),count);
  await key('c');
  assert.deepEqual(await page.evaluate(()=>[state.seismograph.paused,state.seismograph.points.length]),[true,0]);
  await key('n');await key('p');await page.waitForFunction(()=>state.seismograph.points.length>5);

  for(const preset of ['kaleido-pintura','kaleido-silk','infinity-ribbon','permanent-points','organic-mycelium','embroidery-hoop','perlin-current','zen-string-spiral']){
   await open(preset);
   await page.waitForFunction(()=>!!(state.clearDrawing||state.stageShader?.clearDrawing));
   const original=await model();
   await key('c');
   assert.equal(await page.textContent('#shortcut-status'),'Traços apagados',preset);
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
   assert.equal(await model(),original,preset);
   assert.equal(await page.textContent('#error'),'',preset);
  }
  // Manual navigation follows the primary choices, including shader uniforms.
  const currentVariant=()=>page.locator('#quick-model .variant-choice').evaluateAll(
   buttons=>buttons.findIndex(button=>button.ariaPressed==='true'));
  const ready=value=>page.waitForFunction(value=>drawCode?.analyticsPreset===value&&$('visual-loading').hidden,value);
  const toggleVariants=async()=>{
   assert.equal(await page.locator('.preset-deck #variant-mode').count(),0);
   await page.click('#library-toggle');
   const button=page.locator('#library-dialog #variant-mode');
   assert(await button.innerText());
   await button.click();
   await page.click('#library-close');
  };
  const sea='file:presets/motion-study-11.frag',nest='file:presets/motion-study-13.frag';
  await open('fft-playground');
  assert.equal(await attr('variant-mode','aria-pressed'),'false');
  await page.evaluate(value=>presetLibrary.load(value),nest);
  await ready(nest);
  await key('ArrowDown');assert.equal(await currentVariant(),1);
  await toggleVariants();
  assert.equal(await currentVariant(),1);
  await page.reload();
  await ready(nest);
  assert.equal(await currentVariant(),1);
  assert.equal(await attr('variant-mode','aria-pressed'),'true');
  await page.evaluate(value=>presetLibrary.load(value),sea);
  await ready(sea);
  await page.click('#deck-next');assert.equal(await currentVariant(),1);
  await key('ArrowLeft');assert.equal(await currentVariant(),0);
  await key('>');assert.equal(await currentVariant(),1);
  await key('ArrowRight');await ready(nest);
  assert.equal(await currentVariant(),0);
  await page.click('#deck-prev');await ready(sea);
  assert.equal(await currentVariant(),1);
  await page.click('#deck-next');await ready(nest);
  await key('ArrowRight');assert.equal(await currentVariant(),1);
  await toggleVariants();
  await key('ArrowRight');await ready('file:presets/motion-study-14.frag');
  await open('fft-playground');
  assert.equal(await currentVariant(),-1);
  await page.setViewportSize({width:360,height:740});
  await toggleVariants();
  await page.click('#deck-next');
  await ready('file:presets/zen-harmonics.frag');
  assert.equal(await currentVariant(),0);
  assert.deepEqual(errors,[]);
  console.log('OK: variant navigation, speed, lighting, effects, guide, controls, undo, focus and drawing shortcuts');
 }finally{await browser.close();}
})();
