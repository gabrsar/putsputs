// Run separately with the canonical server. The profile is temporary.
const assert=require('node:assert/strict');
const {chromium}=require('../lab-src/node_modules/playwright');
const url='http://localhost:7777/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage({locale:'pt-BR',reducedMotion:'reduce',viewport:{width:1280,height:720}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.context().addCookies([{url,name:'putsputs-intro-v1',value:'done'}]);
  await page.addInitScript(()=>{localStorage.setItem('putsputs-analytics','no');localStorage.setItem('putsputs-controls-intro','1');});
  await page.goto(url+'?preset=fft-playground&controls=quick');
  await page.waitForFunction(()=>typeof drawCode==='function'&&a.presetParams);
  const report=await page.evaluate(async()=>{
   const issues=[],entries=presetLibrary.entries({includeMerged:true});
   let variants=0,advanced=0,fields=0,buttons=0;
   sketch.noLoop();$('watch-script').checked=false;
   for(const {value:key} of entries){
    const id=PutsPerformance.slugOf(key),spec=QuickProfiles[id];
    if(spec==null){issues.push(id+' missing profile');continue;}
    const code=await presetLibrary.getCode(key);
    // The garden writes a new seed on scene selection. Do not write to the
    // unrelated WebGL canvas while inspecting the entire catalog in memory.
    const look=PresetSettings.bind(key,{setUniform(){},sliders:ShaderStudio.isShader(code)?ShaderStudio.parameters(code):[]});
    look.milkdrop=MilkDrop.isPreset(code);
    look.elementColors=ShaderStudio.supportsElementColors(code);
    PresetSettings.activate(look);
    const original=look.controls.capture();
    const check=(ok,msg)=>{if(!ok)issues.push(id+' '+msg);};
    const keys=spec.split(/[ /]/).filter(Boolean);
    const sources=new Set([...document.querySelectorAll('#model-picker [data-choice-key]')].map(el=>el.dataset.choiceKey));
    const names=new Set(look.fields.map(f=>f.name));
    fields+=names.size;
    check(spec.split(' ').length<=4,'too many slots');
    for(const k of keys)check(sources.has(k)||names.has(k)||k.startsWith('milk:')&&look.milkdrop||
     k==='pace'&&look.values.journey||k==='resetDrawing'&&look.drawingReset,'unbound '+k);
    const flag=$('advanced-flag');
    const clean=reason=>{
     if(!flag.hidden){
      flag.dispatchEvent(new FocusEvent('focus'));
      issues.push([id,reason,$('advanced-preview').innerText.slice(0,170)].join(' '));
      flag.dispatchEvent(new FocusEvent('blur'));
     }
    };
    await Promise.resolve();clean('default');
    const shown=()=>[...document.querySelectorAll('#quick-slots button')];
    for(const b of shown()){
     buttons++;
     check(keys.includes(b.dataset.quick),'unlisted '+b.dataset.quick);
     check(b.ariaLabel&&b.getClientRects().length,'invisible '+b.dataset.quick);
     if(b.hasAttribute('aria-controls')){
      b.click();
      check($('quick-editor').matches(':popover-open')&&$('quick-editor').querySelector('input,button'),'editor '+b.dataset.quick);
      ControlStudio.closeQuick();
     }
    }
    for(const c of look.controls.choices){
     if(c.button.hidden||c.row.hidden||c.field?.startsWith('journey_'))continue;
     const k=c.toggles?c.button.dataset.choiceKey:c.button.parentElement.dataset.choiceKey;
     if(keys.includes(k)){
      c.button.click();await Promise.resolve();variants++;
      clean('basic '+k+' '+c.id);
     }else{
      if(c.family||!c.toggles&&c.button.ariaPressed==='true'||!PresetDetails.visible(id,k,look.values))continue;
      c.button.click();await Promise.resolve();advanced++;
      check(!flag.hidden,'unmarked advanced option '+k+' '+c.id);
     }
     look.controls.restore(original,false);await Promise.resolve();
    }
    for(const [i,style] of look.variations.entries()){
     if(style.hidden||i===0)continue;
     look.controls.applyVariation(i,false);await Promise.resolve();
     clean('style '+style.label);
    }
    look.controls.restore(original,false);await Promise.resolve();
   }
   return {presets:entries.length,profiles:Object.keys(QuickProfiles).length,fields,variants,advanced,buttons,issues};
  });
  console.log(JSON.stringify(report));
  assert.equal(report.profiles,report.presets);
  assert.deepEqual(report.issues,[]);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

