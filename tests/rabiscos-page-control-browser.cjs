// Run with ./dev.sh active.
const assert=require('node:assert/strict');
const {chromium}=require('../lab-src/node_modules/playwright');

const base='http://localhost:7777/';
const zen='file:presets/zen-string-spiral.frag';

(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage({viewport:{width:360,height:640},locale:'pt-BR'});
  page.setDefaultTimeout(10000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url:base}]);
  await page.addInitScript(()=>localStorage.setItem('putsputs-analytics','no'));
  await page.goto(base+'?preset=zen-string-spiral&zen-model=4198400&preset-seed=1337');
  await page.waitForFunction(zen=>typeof drawCode==='function'&&drawCode.usagePreset===zen&&a.presetParams?.model===4198400,zen);

  const action=page.locator('#turn-ink-page');
  assert(await action.isVisible());
  // Seven actions plus the status marker share this narrow row.
  const row=await action.evaluate(b=>[...b.parentElement.querySelectorAll(':scope > button:not([hidden])')]
    .map(el=>el.getBoundingClientRect()).filter(r=>r.width).sort((a,b)=>a.left-b.left));
  assert.equal(row.length,7);
  assert.ok(row.every((r,i)=>r.width>=42&&r.height>=44&&r.left>=0&&r.right<=360&&(!i||r.left>=row[i-1].right)));
  await page.setViewportSize({width:400,height:640});
  await page.waitForFunction(()=>$('turn-ink-page').getBoundingClientRect().width===44);
  await page.setViewportSize({width:360,height:640});
  for(const [lang,label] of Object.entries({'pt-BR':'Virar a folha',en:'Turn the page','zh-CN':'翻页',hi:'पन्ना पलटें',es:'Pasar la página',ar:'اقلب الصفحة'})){
   await page.evaluate(lang=>{
    Object.defineProperty(navigator,'languages',{configurable:true,value:[lang]});
    window.dispatchEvent(new Event('languagechange'));
   },lang);
   assert.equal(await action.getAttribute('aria-label'),label);
   assert.equal(await action.getAttribute('title'),label);
  }
  await page.evaluate(()=>{
   $('demo').click();
   const shader=state.stageShader;
   const render=drawCode;
   const turn=shader.turnInkPage;
   window.pageControlProbe={accepted:0,pausedFrames:[]};
   shader.turnInkPage=()=>{
    const accepted=turn();
    if(accepted)pageControlProbe.accepted++;
    return accepted;
   };
   drawCode=Object.assign((host,frame,scene)=>{
    if(avsPlayer.visualPaused){
     pageControlProbe.pausedFrames.push([shader.manualPageTurning,frame.dt,frame.analysisDt,
      frame.bass,frame.mid,frame.treble,frame.level,frame.spectrum.length]);
    }
    return render(host,frame,scene);
   },render);
  });
  await page.waitForFunction(()=>a.level>0.01);
  await page.evaluate(()=>avsPlayer.toggle());
  assert(await page.evaluate(()=>avsPlayer.visualPaused));

  // Clicking from the compact deck must animate using wall time while the
  // player still holds a stale, nonzero audio analysis frame.
  await action.click();
  await page.waitForFunction(()=>pageControlProbe.pausedFrames.length>3&&!state.stageShader.manualPageTurning);
  const probe=await page.evaluate(()=>({
   ...pageControlProbe,paused:avsPlayer.visualPaused,staleLevel:a.level
  }));
  assert.equal(probe.accepted,1);
  assert(probe.paused&&probe.staleLevel>0.01);
  assert(probe.pausedFrames.every(([turning,dt,analysisDt,...audio])=>
   turning&&dt===0&&analysisDt>0&&audio.every(level=>level===0)));

  await page.keyboard.press('c');
  await page.waitForFunction(()=>pageControlProbe.accepted===2&&!state.stageShader.manualPageTurning);
  await page.evaluate(()=>avsPlayer.toggle());
  await page.evaluate(()=>ControlStudio.chooseVariant(document.querySelector('#quick-model .variant-choice')));
  await page.waitForFunction(()=>!ShaderStudio.isDoodleModel(a.presetParams?.model));
  assert.equal(await action.isVisible(),false);
  await page.keyboard.press('c');
  assert.equal(await page.evaluate(()=>pageControlProbe.accepted),2);
  assert.equal(await page.locator('#shortcut-status').innerText(),'تم مسح الخطوط');

  await page.setViewportSize({width:1120,height:720});
  await page.evaluate(()=>{
   const choice=[...document.querySelectorAll('#quick-model .variant-choice')]
    .find(button=>button.ariaLabel===PutsI18n.t('Rabiscos'));
   ControlStudio.chooseVariant(choice);
  });
  await action.waitFor({state:'visible'});
  const otherPreset='file:presets/zen-harmonics.frag';
  await page.evaluate(preset=>presetLibrary.load(preset),otherPreset);
  await page.waitForFunction(preset=>displayedPreset===preset,otherPreset);
  assert.equal(await action.isVisible(),false);
  assert.equal(await page.locator('#error').innerText(),'');
  assert.deepEqual(errors,[]);
  console.log('Rabiscos page control, six live languages, paused rendering and legacy clear shortcut passed');
 }finally{
  await browser.close();
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
