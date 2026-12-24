// Run against make dev. No event leaves the isolated context.
const {chromium}=require('../lab-src/node_modules/playwright');
const assert=require('node:assert/strict');
const url='http://localhost:7777/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']});
 try{
  const page=await browser.newPage({viewport:{width:960,height:540}});
  const reports=[];
  await page.context().addCookies([{name:'putsputs-intro-v1',value:'done',url}]);
  await page.addInitScript(()=>localStorage.setItem('putsputs-analytics','yes'));
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.origin===new URL(url).origin){
    if(u.pathname==='/integrations.js'){
     const response=await route.fetch();
     const body=(await response.text()).replace('const production = ','const production = true || ');
     return route.fulfill({response,body});
    }
    return route.continue();
   }
   if(u.hostname==='o4512651570642944.ingest.us.sentry.io'&&u.pathname.endsWith('/envelope/')){
    const raw=route.request().postData();
    assert.doesNotMatch(raw,/secret_bad_input|private-query|#version 300|uniform vec4/);
    reports.push(JSON.parse(raw.split('\n')[2]));
    return route.fulfill({status:200,body:'{}'});
   }
   return route.abort();
  });
  await page.goto(url+'?preset=shader-space-grid&test=private-query',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof displayedPreset==='string'&&displayedPreset.length&&!visualTransition.active);
  const times=await page.evaluate(async()=>{
   const sample=enabled=>new Promise(resolve=>{
    putsErrors.consent(enabled);
    const samples=[];
    let previous;
    function tick(now){
     if(previous)samples.push(now-previous);
     previous=now;
     if(samples.length<90)requestAnimationFrame(tick);
     else resolve(samples);
    }
    requestAnimationFrame(tick);
   });
   const off=[],on=[];
   for(const enabled of [false,true,true,false])(enabled?on:off).push(...await sample(enabled));
   const median=values=>values.sort((a,b)=>a-b)[Math.floor(values.length/2)].toFixed(2);
   putsErrors.consent(true);
   return {off:median(off),on:median(on),loaded:!!window.Sentry};
  });
  console.log('Median rAF interval in ms',times);
  assert.equal(times.loaded,false);
  assert.equal(reports.length,0);
  await page.evaluate(()=>{
   document.dispatchEvent(new Event('avs-preset-model-change'));
   codeEditor.setValue(codeEditor.getValue()+'\nvoid bad(){ float n = secret_bad_input; }');
   $('run').click();
  });
  await page.waitForFunction(()=>window.Sentry?.getClient(),null,{timeout:10000});
  await page.evaluate(()=>Sentry.flush(5000));
  assert.equal(reports.length,1);
  const event=reports[0];
  console.log(event.event_id,event.tags,event.contexts.diagnosis,event.contexts.rendering);
  assert.equal(event.tags.error_code,'shader_compile');
  assert.equal(event.tags.visual_id,'custom');
  assert.equal(event.tags.recovery,'fallback');
  assert.equal(event.tags.reason,'undeclared_identifier');
  assert.ok(event.contexts.diagnosis.glsl_line>0);
  assert.equal(event.level,'warning');
  assert.equal(event.environment,'development');
  assert.ok(event.breadcrumbs.some(item=>item.message==='model_changed'));
  assert.equal(await page.evaluate(()=>displayedPreset),'file:presets/shader-space-grid.frag');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
