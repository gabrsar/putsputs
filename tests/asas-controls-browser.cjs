// Run with ./dev.sh and an isolated browser profile. Simulate writes so tests
// never replace Gabriel's local reference or the tracked deployment script.
const assert=require('node:assert/strict');
const {chromium}=require('../lab-src/node_modules/playwright');
const url='http://localhost:7777/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-gpu']});
 try{
  const errors=[];
  const profiles={revision:0,gabriel:null,putsputs:null};
  async function open(){
   const page=await browser.newPage({viewport:{width:1270,height:850},locale:'pt-BR'});
   page.setDefaultTimeout(7000);
   page.on('pageerror',error=>errors.push(error.message));
   await page.context().addCookies([{url,name:'putsputs-intro-v1',value:'done'}]);
   await page.addInitScript(()=>{
    localStorage.setItem('putsputs-analytics','no');
    localStorage.setItem('putsputs-controls-intro','1');
   });
   await page.route('**/asas-defaults.js*',route=>route.fulfill({
    contentType:'application/javascript',body:'globalThis.PutsAsasDefaults='+JSON.stringify(profiles.putsputs)
   }));
   await page.route('**/__putsputs__/asas-defaults',route=>{
    if(route.request().method()==='POST'){
     const data=route.request().postDataJSON();
     if(data.revision!==profiles.revision)return route.fulfill({status:409,json:{}});
     if(data.action==='save')profiles.gabriel=data.values;
     else if(data.action==='promote')profiles.putsputs=profiles.gabriel;
     else if(data.action==='factory')profiles.putsputs=null;
     else throw Error(data.action);
     profiles.revision++;
    }
    return route.fulfill({json:profiles});
   });
   await page.goto(url+'?preset=asas-de-luz&controls=1');
   await page.waitForFunction(()=>state.stage?.config&&document.querySelector('[data-section="Padrões"]'));
   return page;
  }
  const page=await open();
  const section=async label=>{
   const box=page.locator('[data-section="'+label+'"]');
   if(!await box.evaluate(el=>el.open))await box.locator('summary').click();
  };
  const edit=async(name,v)=>{
   const input=page.locator('[data-param="'+name+'"] .cs-input');
   await input.fill(String(v));await input.press('Enter');
  };
  const check=(key,value)=>page.waitForFunction(([k,v])=>a.presetParams[k]===v,[key,value]);
  const action=async label=>page.locator('[data-section="Padrões"]').getByRole('button',{name:label,exact:true}).click();
  assert.equal(await page.locator('.cs-visual-section').count(),11);
  assert.equal(await page.locator('.cs-visual-section [data-param]').count(),68);
  const groups=page.locator('.cs-visual-section[open]');
  await page.locator('#control-studio .cs-section-actions button').last().click();
  assert.equal(await groups.count(),0);
  await page.locator('#control-studio .cs-section-actions button').first().click();
  assert.equal(await groups.count(),11);
  assert.equal(await page.locator('.cs-motion-mode').count(),68);
  await section('Asas');
  await edit('wingTwist',-12345.25);
  await check('wingTwist',-12345.25);
  assert.equal(await page.locator('[data-param="wingTwist"] .cs-zone').textContent(),'YOLO');
  await edit('wingStrands',1e6);
  await check('wingStrands',160);
  await section('Óptica das asas');
  const dial=page.locator('[data-param="wingAngle"] .cs-dial input');
  await dial.click({position:{x:62,y:35}});
  await check('wingAngle',90);
  await dial.press('ArrowLeft');
  await check('wingAngle',89);
  const motion=page.locator('[data-param=wingStretch]');
  const choose=mode=>motion.locator('select').selectOption(mode);
  const motionEdit=async(key,v)=>{
   const input=motion.locator('[data-motion='+key+'] .cs-input');
   await input.fill(String(v));await input.press('Enter');
  };
  await choose('sin');
  const sample=()=>page.evaluate(()=>state.stage.config.wingStretch);
  await page.waitForFunction(value=>state.stage.config.wingStretch!==value,await sample());
  async function pause(paused){
   await page.evaluate(()=>document.activeElement.blur());
   await page.keyboard.press('Space');
   await page.waitForFunction(v=>avsPlayer.visualPaused===v&&!avsPlayer.pausing,paused);
  }
  await pause(true);
  const frozen=await sample();
  await page.waitForTimeout(125);
  assert.equal(await sample(),frozen);
  await motionEdit('phase',180);
  await page.waitForFunction(v=>Math.abs(state.stage.config.wingStretch+v-2)<1e-7,frozen);
  await motionEdit('amplitude',.75);
  await motionEdit('period',3);
  await choose('fixed');
  await page.waitForFunction(()=>state.stage.config.wingStretch===1);
  await page.locator('#control-studio [aria-label=Desfazer]').click();
  assert.equal(await motion.locator('select').inputValue(),'sin');
  await pause(false);
  await section('Padrões');
  await action('Salvar Gabriel');
  await page.waitForFunction(()=>document.querySelector('.cs-profile-status').textContent.includes('Gabriel salvo'));
  assert.equal(Object.keys(profiles.gabriel).length,69);
  assert.equal(profiles.gabriel.wingStretch,1);
  assert.deepEqual(profiles.gabriel.modulations.wingStretch,{mode:'sin',phase:180,amplitude:.75,period:3});
  assert.equal(profiles.putsputs,null);
  await action('Fábrica');await check('wingTwist',1);
  assert.equal(await motion.locator('select').inputValue(),'fixed');
  await action('Gabriel');await check('wingTwist',-12345.25);
  await action('Usar Gabriel como padrão');
  await page.waitForFunction(()=>PutsAsasDefaults?.wingAngle===89);
  const clean=await open();
  assert.equal(await clean.evaluate(()=>a.presetParams.wingTwist),-12345.25);
  assert.equal(await clean.locator('[data-param=wingStretch] select').inputValue(),'sin');
  await clean.waitForFunction(()=>state.stage.config.wingStretch!==1);
  await clean.close();
  await action('Restaurar fábrica no projeto');
  await page.waitForFunction(()=>PutsAsasDefaults===null);
  assert.equal(profiles.gabriel.wingAngle,89);
  await action('Fábrica');await check('wingAngle',-12);
  assert.equal(await page.textContent('#error'),'');
  assert.deepEqual(errors,[]);
  console.log('YOLO, dial, grouping, motion, paused edits, undo and isolated save / promote / factory passed');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
