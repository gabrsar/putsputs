// Run independently of the server, with a fresh profile and the real editor.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const url='http://localhost:7777/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const errors=[];
  for(const touch of [false,true]){
   const page=await browser.newPage({locale:'pt-BR',hasTouch:touch,reducedMotion:'reduce',
    viewport:touch?{width:390,height:844}:{width:1280,height:720}});
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(6500);
   await page.context().addCookies([{url,name:'putsputs-intro-v1',value:'done'}]);
   await page.addInitScript(()=>localStorage.setItem('putsputs-analytics','no'));
   const el=s=>page.locator(s).first();
   const click=s=>touch?el(s).tap():el(s).click();
   const flag=el('#advanced-flag'),toggle='#settings-toggle',basic='#studio-basic';
   const open=async id=>{
    await page.goto(url+'?preset='+id,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>typeof drawCode==='function'&&a.presetParams&&$('visual-loading').hidden);
   };
   const count=async n=>{
    assert.equal(await flag.isVisible(),n>0);
    if(n)assert.match(await flag.getAttribute('aria-label'),new RegExp('^'+n+' '));
   };
   const set=async(k,v)=>{
    const input=el('#control-studio [data-param="'+k+'"] .cs-input');
    await input.fill(v);await input.press('Enter');
   };
   await open('shader-opal&controls=quick&preset-seed=1337');
   assert.equal(await page.locator('#quick-filters,#filter-toggle').count(),0);
   await count(0);
   const glint='[data-quick="uniform:cintilancia"]',rings='[data-quick="effect:2"]';
   await click(glint);
   await el('#quick-range').fill('0.55');await el('#quick-range').press('Escape');
   await page.waitForFunction(()=>a.presetParams['uniform:cintilancia']===.55);
   await count(0);
   await click(rings);await count(0);
   await click(toggle);
   if(await el('#cs-welcome').isVisible())await click('#cs-welcome button');
   await click('[data-tab=shader]');
   await set('uniform:ringSpeed','1,3');await set('saturation','0,8');
   await click('[data-tab=sound]');await click('[data-sound=input]');await set('input-gain','1,5');
   await click(basic);await count(3);
   if(!touch){
    await flag.hover();
    const tip=el('#advanced-preview'),box=await tip.boundingBox();
    assert(box&&box.y>=0&&box.x>=0&&box.x+box.width<=1281&&box.y+box.height<=721);
    assert.match(await tip.innerText(),/Global[\s\S]*Ganho global[\s\S]*Saturação/);
    await page.keyboard.press('Escape');assert(!await tip.isVisible());
    await flag.focus();assert(await tip.isVisible());await flag.press('Enter');
   }else await click('#advanced-flag');
   assert.equal(await page.locator('.cs-difference-items button').count(),3);
   if(!touch)assert(await el('.cs-differences h3').evaluate(h=>h===document.activeElement));
   assert(!await flag.isVisible());
   await page.locator('.cs-difference-items button').filter({hasText:'Saturação'}).click();
   assert.equal(await page.evaluate(()=>document.activeElement.closest('[data-param]')?.dataset.param),'saturation');
   await set('saturation','1');
   await click(basic);await count(2);
   await click(rings);await count(1);
   await click('#advanced-flag');await click('.cs-difference-items button');
   assert.equal(await page.evaluate(()=>document.activeElement.closest('[data-param]')?.dataset.param),'input-gain');
   await click('#studio-reset-global');await click(basic);await count(0);
   await click(rings);await count(1);
   await click(toggle);await click('#studio-close');await count(1);
   await click('#advanced-flag');await click('#studio-reset');await click(basic);await count(0);
   await click(toggle);await click('.cs-header [aria-label=Desfazer]');await click(basic);await count(1);
   await click(toggle);await click('.cs-header [aria-label=Refazer]');await click(basic);await count(0);
   if(!touch){
    // A modulation is advanced even when its base value is editable on stage.
    await click(toggle);await click('[data-tab=shader]');
    const wave=el('[data-param="uniform:cintilancia"] select.cs-motion-mode');
    await wave.selectOption('sin');
    await click(basic);await count(1);
    await click('#advanced-flag');await click('.cs-difference-items button');
    assert(await wave.isVisible());await wave.selectOption('fixed');
    await click(basic);await count(0);
    await click(toggle);await click('[data-tab=shader]');
    for(const [id,v] of [['saturation','0,5'],['light','0,8'],['hue','30'],['motion','0,6'],['uniform:dobra','0,23']])await set(id,v);
    await click(basic);await count(5);
    await flag.hover();
    assert.equal(await page.locator('#advanced-preview div').count(),4);
    assert.match(await el('#advanced-preview small').innerText(),/1/);
    await page.mouse.move(640,400);
    await page.evaluate(()=>{const pick=$('language-select');pick.value='ar';pick.dispatchEvent(new Event('change',{bubbles:true}));});
    await page.waitForFunction(()=>document.documentElement.dir==='rtl');
    await flag.hover();
    const rtl=await el('#advanced-preview').boundingBox();
    assert(rtl&&rtl.x>=0&&rtl.x+rtl.width<=1281);
    await flag.press('Space');
    assert.equal(await page.locator('.cs-difference-items button').count(),5);
    await click('#studio-reset');await click(basic);await count(0);
    await page.evaluate(()=>{const pick=$('language-select');pick.value='pt-BR';pick.dispatchEvent(new Event('change',{bubbles:true}));});
   }
   await open('shader-opal&controls=quick&adjust-saturation=0.8');await count(1);
   await page.reload();await flag.waitFor();await count(1);
   await open('terrain-history&controls=quick');await count(0);
   await open('milkdrop-glass-eddy&controls=quick');
   await click('[data-quick="milk:rot"]');await el('#quick-range').fill('0.01');
   await el('#quick-range').press('Escape');await count(0);
   await click(toggle);await click('[data-tab=shader]');
   const mode=el('[data-param="milk:rot"] .cs-formula-mode');
   await mode.selectOption('fixed');await click(basic);await count(1);
   await click('[data-quick="milk:rot"]');
   assert(await mode.isVisible());await mode.selectOption('auto');
   await click(basic);await count(0);
   console.log(touch?'touch':'mouse and keyboard','OK');
   await page.close();
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

